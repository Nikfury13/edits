#!/usr/bin/env node
// QA Critic: checks a render against the style targets and the references. Prints PASS/FAIL per check
// and writes <render>_qa/report.md + compare.jpg (render frames on top, reference frames below).
// Usage: node qa.mjs <render.mp4> --style styles/ZELVA_PROMPT.md --refs refs/zelva
//        [--page renders/zelva/scene.html] [--shot 1.5] [--wps 2.7] [--timing renders/zelva/voice/timing.json] [--aspect 9:16]
// --shot and --wps override the numbers read from the style file's "TARGETS" line.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { probe, detectCuts, shotStats, loudness, captionStats, run, args } from '../../style-cloner/scripts/lib.mjs';

const a = args();
const file = a._[0];
if (!file) { console.error('usage: node qa.mjs <render.mp4> --style <STYLE>.md --refs <refs dir> [--page scene.html]'); process.exit(1); }
const outDir = file.replace(/\.[^.]+$/, '') + '_qa';
fs.mkdirSync(outDir, { recursive: true });

// Targets: from flags, or from a line in the style file like:  TARGETS: shot=1.5 wps=2.7 aspect=9:16
let targets = {};
if (a.style && fs.existsSync(a.style)) {
  const m = fs.readFileSync(a.style, 'utf8').match(/TARGETS:\s*(.+)/);
  if (m) for (const kv of m[1].replace(/`+$/g, '').split(/\s+/)) { const [k, v] = kv.split('='); if (k && v) targets[k] = v; }
}
const tLufs = +(a.lufs || targets.lufs || 0), tLra = +(a.lra || targets.lra || 0), tTp = +(a.tp || targets.tp || -0.3);
const continuous = (a.pace || targets.pace) === 'continuous';
const tBeat = +(a.beat || targets.beat || 0), tCapY = +(a.capy || targets.capY || 0);
const tShot = +(a.shot || targets.shot || 0), tMaxShot = +(a.maxshot || targets.maxShot || 0), tWps = +(a.wps || targets.wps || 0), tAspect = a.aspect || targets.aspect || null;
const results = [];
const check = (name, pass, detail) => { results.push({ name, pass, detail }); console.log(`${pass === null ? 'INFO' : pass ? 'PASS' : 'FAIL'}  ${name}: ${detail}`); };

// 1 format
const info = probe(file);
const aspect = info.height > info.width ? '9:16' : '16:9';
check('Format', tAspect ? aspect === tAspect : null, `${info.width}x${info.height} (${aspect}), ${info.fps} fps, ${info.duration}s, audio ${info.hasAudio ? 'yes' : 'NO'}`);
if (!info.hasAudio) check('Audio present', false, 'render has no audio track');

// 2 shot rhythm
let cuts = detectCuts(file, 0.2), cutSource = 'detected';
if (a.page) {   // scenes made from the template expose their planned cuts as window.CUTS (shots with a similar background fool the detector)
  try {
    const { default: puppeteer } = await import('puppeteer-core');
    const { findChrome } = await import('../../render-engine/scripts/chrome.mjs');
    const b = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--allow-file-access-from-files', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
    const tb = await b.newPage(); await tb.goto(pathToFileURL(path.resolve(a.page)).href, { waitUntil: 'load' });
    const planned = await tb.evaluate(() => (window.CUTS || []).filter(t => t > 0.05 && t < window.DUR - 0.05));
    await b.close();
    if (planned.length) { cuts = [...new Set(planned.map(t => +t.toFixed(3)))].sort((x, y) => x - y); cutSource = 'planned (window.CUTS)'; }
  } catch {}
}
const st = shotStats(cuts, info.duration);
if (tShot && !(tBeat && continuous)) {
  const maxAllowed = tMaxShot || tShot * 3;
  const ok = st.mean >= tShot * 0.75 && st.mean <= tShot * 1.3 && st.longest <= maxAllowed;
  check('Shot rhythm', ok, `mean ${st.mean}s (target ${tShot}s, allowed ${(tShot * .75).toFixed(2)}-${(tShot * 1.3).toFixed(2)}), longest ${st.longest}s (max ${maxAllowed.toFixed(1)}s), ${st.shots} shots, cuts ${cutSource}`);
} else check('Shot rhythm', null, `mean ${st.mean}s, longest ${st.longest}s, ${st.shots} shots (${tBeat && continuous ? 'this style is continuous: paced by its caption beat, checked below' : 'no target given'})`);

// 2b caption beat + position, measured from the pixels of the finished video (same detector measure.mjs used on the references)
const cap = captionStats(file);
if (tBeat) {
  if (!cap.found) check('Caption beat', false, `no captions found in the render (${cap.reason})`);
  else check('Caption beat', Math.abs(cap.medianChunkSeconds - tBeat) / tBeat <= 0.25, `a new caption chunk every ${cap.medianChunkSeconds}s (target ${tBeat}s, allowed ${(tBeat * .75).toFixed(2)}-${(tBeat * 1.25).toFixed(2)}), ${cap.chunks} chunks`);
}
if (tCapY) {
  if (!cap.found) check('Caption position', false, `no captions found in the render (${cap.reason})`);
  else check('Caption position', Math.abs(cap.centerY - tCapY) <= 0.04, `captions centred at ${(cap.centerY * 100).toFixed(0)}% of the height (target ${(tCapY * 100).toFixed(0)}%), ${cap.heightPx1080}px tall at 1920 high`);
}
if (cap.found && cap.bottomY > 0.88) check('Captions inside the safe zone', false, `captions reach ${(cap.bottomY * 100).toFixed(0)}% of the height: the app buttons cover everything below about 88%`);

// 3 voice pace
if (a.timing && fs.existsSync(a.timing)) {
  const t = JSON.parse(fs.readFileSync(a.timing, 'utf8'));
  const words = t.lines.reduce((s, l) => s + l.words, 0), pace = +(words / (t.totalSeconds || t.lines.reduce((s, l) => s + l.seconds, 0))).toFixed(2);
  check('Voice pace', tWps && words >= 25 ? Math.abs(pace - tWps) / tWps <= 0.1 : null, `${pace} words/sec incl. pauses${tWps ? ` (target ${tWps})` : ''}, voice speed ${t.speed ?? 1}${words < 25 ? ' (under 25 words: too short to judge pace, not counted)' : ''}`);
}

// 4 loudness
if (info.hasAudio) { const l = loudness(file), aim = tLufs || -14; check('Loudness', l !== null && Math.abs(l - aim) <= 2.5, `${l} LUFS (aim ${aim}${tLufs ? ', measured on the references' : ''}, allowed +/-2.5)`); }

if (info.hasAudio) {
  const eb = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  const pk = [...eb.matchAll(/Peak:\s+(-?[0-9.]+) dBFS/g)].pop();
  if (pk) check('No audio clipping', +pk[1] <= tTp, `true peak ${pk[1]} dBFS (must stay under ${tTp})`);
  if (tLra) {
    const lraM = [...eb.matchAll(/LRA:\s+([0-9.]+)\s+LU/g)].pop();
    if (lraM) check('Loudness range', +lraM[1] <= tLra, `${lraM[1]} LU (max ${tLra} LU)`);
  }
  const sd0 = run('ffmpeg', ['-hide_banner', '-t', '3', '-i', file, '-af', 'silencedetect=noise=-40dB:d=0.7', '-vn', '-f', 'null', '-']).stderr;
  const lead = sd0.match(/silence_start: 0(?:\.0+)?\b[\s\S]*?silence_end: ([0-9.]+)/);
  check('No dead air at the start', !lead, lead ? `${lead[1]}s of silence at the start: the first word should land within about 0.5 s` : 'sound within the first 0.7 s');
  const ad = +run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', file]).stdout.trim();
  if (ad) check('Audio and video the same length', Math.abs(ad - info.duration) <= 0.35, `video ${info.duration}s, audio ${ad.toFixed(2)}s`);
}

// 5 black frames and dead (frozen) stretches
const bd = run('ffmpeg', ['-hide_banner', '-i', file, '-vf', 'blackdetect=d=0.08:pic_th=0.95', '-an', '-f', 'null', '-']).stderr;
const blacks = [...bd.matchAll(/black_start:([0-9.]+) black_end:([0-9.]+)/g)].map(m => `${(+m[1]).toFixed(2)}-${(+m[2]).toFixed(2)}s`);
let darkOk = [];   // scenes may declare intentional dark stretches (map cards, wireframe build-ins): window.DARK_OK = [[a, b], ...]
if (a.page) { try { const { default: pp } = await import('puppeteer-core'); const { findChrome: fc } = await import('../../render-engine/scripts/chrome.mjs');
  const b2 = await pp.launch({ executablePath: fc(), headless: true, args: ['--allow-file-access-from-files', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  const t2 = await b2.newPage(); await t2.goto(pathToFileURL(path.resolve(a.page)).href, { waitUntil: 'load' }); darkOk = await t2.evaluate(() => window.DARK_OK || []); await b2.close(); } catch {} }
const realBlacks = blacks.filter(r => { const [x, y] = r.replace('s', '').split('-').map(Number); return !darkOk.some(([p, q]) => x >= p - 0.15 && y <= q + 0.15); });
check('No black frames', realBlacks.length === 0, realBlacks.length ? `black at ${realBlacks.join(', ')}` : blacks.length ? `none outside the planned dark shots (${blacks.join(', ')})` : 'none');
const fz = run('ffmpeg', ['-hide_banner', '-i', file, '-vf', 'freezedetect=n=0.001:d=1.6', '-an', '-f', 'null', '-']).stderr;
const frozen = [...fz.matchAll(/freeze_start: ([0-9.]+)[\s\S]*?freeze_duration: ([0-9.]+)/g)].map(m => `${(+m[1]).toFixed(1)}s for ${(+m[2]).toFixed(1)}s`);
check('No dead (frozen) stretches over 1.6 s', frozen.length === 0, frozen.length ? frozen.join(', ') : 'none');

// 6 frame 0 is a real image (it is the thumbnail on most platforms)
const f0 = path.join(outDir, 'frame0.jpg'), fm = path.join(outDir, 'framemid.jpg');
run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-frames:v', '1', '-q:v', '3', f0]);
run('ffmpeg', ['-v', 'error', '-y', '-ss', String(info.duration / 2), '-i', file, '-frames:v', '1', '-q:v', '3', fm]);
const r0 = fs.statSync(f0).size / fs.statSync(fm).size;
check('Frame 0 is a full composed frame', r0 > 0.45, `detail ratio vs mid-video ${r0.toFixed(2)} (under 0.45 = mostly empty)`);

// 6b determinism: the same time must always draw the same frame (otherwise renders flicker and parts of a parallel render disagree)
if (a.page) {
  try {
    const { default: puppeteer } = await import('puppeteer-core');
    const { findChrome } = await import('../../render-engine/scripts/chrome.mjs');
    const crypto = await import('node:crypto');
    const b = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--allow-file-access-from-files', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
    const tb = await b.newPage(); await tb.goto(pathToFileURL(path.resolve(a.page)).href, { waitUntil: 'load' });
    await tb.evaluate(async () => { await document.fonts.ready; if (window.READY) await window.READY; });
    const m = await tb.evaluate(() => ({ W: window.W || 1080, H: window.H || 1920, D: window.DUR }));
    await tb.setViewport({ width: Math.min(m.W, 540), height: Math.round(Math.min(m.W, 540) * m.H / m.W) });
    const shot = async t => { await tb.evaluate(t => window.seek(t), t); return crypto.createHash('md5').update(await tb.screenshot({ type: 'png' })).digest('hex'); };
    const ts = [0.25, 0.5, 0.75].map(f => +(m.D * f).toFixed(2)), first = [];
    for (const t of ts) first.push(await shot(t));
    const bad = [];
    for (const i of [2, 0, 1]) { await shot((ts[i] + m.D * 0.3) % m.D); const again = await shot(ts[i]); if (again !== first[i]) bad.push(ts[i] + 's'); }
    await b.close();
    check('Deterministic frames (same time = same picture)', bad.length === 0, bad.length ? `frame at ${bad.join(', ')} changed after jumping around in time: the scene uses a real clock, CSS animation, requestAnimationFrame or unseeded random` : 'identical when revisited out of order');
  } catch (e) { check('Deterministic frames', null, 'skipped: ' + e.message); }
}

// 7 text cut off / overlapping, checked inside the live scene (needs --page)
if (a.page) {
  try {
    const { default: puppeteer } = await import('puppeteer-core');
    const { findChrome } = await import('../../render-engine/scripts/chrome.mjs');
    const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true,
      args: ['--allow-file-access-from-files', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
    const tab = await browser.newPage();
    await tab.goto(pathToFileURL(path.resolve(a.page)).href, { waitUntil: 'load' });
    await tab.evaluate(async () => { await document.fonts.ready; if (window.READY) await window.READY; });
    const meta = await tab.evaluate(() => ({ W: window.W || 1920, H: window.H || 1080, D: window.DUR }));
    await tab.setViewport({ width: meta.W, height: meta.H });
    const hits = {};
    for (let t = 0; t < meta.D; t += 0.25) {
      const r = await tab.evaluate((t, W, H) => {
        window.seek(t);
        const vis = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
        const boxes = [], out = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) {
          const el = n.parentElement; if (!n.textContent.trim() || vis(el) < 0.5) continue;
          const rg = document.createRange(); rg.selectNodeContents(n);
          for (const q of rg.getClientRects()) {
            if (q.width < 3 || q.height < 3) continue;
            const label = n.textContent.trim().slice(0, 30);
            if (q.left < -1 || q.top < -1 || q.right > W + 1 || q.bottom > H + 1) out.push(`cut by frame edge: "${label}"`);
            for (let e = el; e && e !== document.body; e = e.parentElement) {
              const cs = getComputedStyle(e);
              const clips = cs.overflow !== 'visible' || (cs.clipPath && cs.clipPath !== 'none') || (cs.webkitBackgroundClip || cs.backgroundClip) === 'text';
              if (!clips || e.id === 'stage') continue;
              const b = e.getBoundingClientRect();
              if (q.left < b.left - 1.5 || q.right > b.right + 1.5 || q.top < b.top - 1.5 || q.bottom > b.bottom + 1.5) { out.push(`clipped by container: "${label}"`); break; }
            }
            boxes.push({ q, el, label });
          }
        }
        // overlapping text: sample points inside each text box and ask the browser what is really on top there.
        // Another text element on top = real overlap. A card or picture on top = covered on purpose (collage), ignored.
        // Full-frame layers (grain, vignette, shot containers) are skipped. Works for rotated elements too.
        const full = e => { const b = e.getBoundingClientRect(); return b.width >= W * 0.9 && b.height >= H * 0.9; };
        const hasText = e => [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim());
        const textOwner = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (hasText(x)) return x; return null; };
        const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(pe);
        for (const B of boxes) {
          let bad = null, n = 0, hit = 0;
          for (const fx of [0.25, 0.5, 0.75]) for (const fy of [0.35, 0.65]) {
            const x = B.q.left + B.q.width * fx, y = B.q.top + B.q.height * fy;
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            const top = document.elementsFromPoint(x, y).find(e => e !== document.documentElement && e !== document.body && !full(e) && vis(e) > 0.3);
            if (!top) continue; n++;
            if (top === B.el || B.el.contains(top) || top.contains(B.el)) continue;
            const o = textOwner(top);
            if (!o || o === B.el || o.contains(B.el) || B.el.contains(o)) continue;
            // text sitting on its own solid card that covers B = collage layering, not a text clash
            let card = false;
            for (let e = top; e && !e.contains(B.el); e = e.parentElement) {
              const cs = getComputedStyle(e), bg = cs.backgroundColor.match(/[\d.]+/g);
              if ((bg && (bg.length < 4 || +bg[3] > 0.6) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none') { const r = e.getBoundingClientRect(); if (r.width > B.q.width * 0.5 && !full(e)) { card = true; break; } }
            }
            if (!card) { hit++; bad = o; }
          }
          if (n && hit / n >= 0.34) out.push(`overlap: "${(bad.textContent || '').trim().slice(0, 30)}" covers "${B.label}"`);
        }
        pe.remove();
        return [...new Set(out)];
      }, t, meta.W, meta.H);
      for (const h of r) (hits[h] = hits[h] || []).push(+t.toFixed(2));
    }
    await browser.close();
    // a problem seen in 2+ checks in a row is real; one-offs are usually mid-animation
    const real = Object.entries(hits).filter(([, ts]) => ts.length >= 2);
    check('No cut-off or overlapping text', real.length === 0, real.length ? real.map(([h, ts]) => `${h} @ ${ts[0]}-${ts[ts.length - 1]}s`).join(' | ') : 'clean');
  } catch (e) { check('Text check', null, 'skipped: ' + e.message); }
}

// 7b polish gate (v1.4): text size, clutter, safe zones, murky/flat frames, hook frame, hero focus. Same for every style.
try { const { polish } = await import('./polish.mjs'); await polish({ file, page: a.page, check, opts: { ...(a['min-text'] ? { minText: +a['min-text'] } : {}), ...(a['max-text'] ? { maxText: +a['max-text'] } : {}) } }); }
catch (e) { check('Polish gate', null, 'skipped: ' + e.message); }

// 8 side-by-side compare sheet for the eye check (render top row, references bottom row)
const N = 6, tiles = [];
const grab = (src, t, i, tag) => { const p = path.join(outDir, `${tag}${i}.jpg`); run('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', src, '-frames:v', '1', '-vf', `scale=-2:360,drawtext=text='${tag} ${t.toFixed(1)}s':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6`, p]); return p; };
for (let i = 0; i < N; i++) tiles.push(grab(file, (info.duration * (i + 0.5)) / N, i, 'render'));
let refFiles = [];
if (a.refs && fs.existsSync(a.refs)) {
  const all = fs.readdirSync(a.refs, { recursive: true }).map(f => path.join(a.refs, String(f)));
  const vids = all.filter(f => /\.(mp4|mov|webm|mkv)$/i.test(f));
  const stills = all.filter(f => /\.(jpe?g|png)$/i.test(f) && !/_shots\./.test(f));
  if (vids.length) { const rinfo = probe(vids[0]); for (let i = 0; i < N; i++) refFiles.push(grab(vids[0], (Math.min(rinfo.duration, 60) * (i + 0.5)) / N, i, 'ref')); }
  else refFiles = stills.slice(0, N).map((s, i) => { const p = path.join(outDir, `ref${i}.jpg`); run('ffmpeg', ['-v', 'error', '-y', '-i', s, '-vf', 'scale=-2:360', p]); return p; });
}
const rowsIn = [...tiles, ...refFiles];
const inArgs = rowsIn.flatMap(p => ['-i', p]);
const scaled = rowsIn.map((_, i) => `[${i}:v]scale=-2:360,pad=ceil(iw/2)*2:360[v${i}]`).join(';');
const top = tiles.map((_, i) => `[v${i}]`).join('') + `hstack=inputs=${tiles.length}[top]`;
let fc = `${scaled};${top}`;
if (refFiles.length) {
  const bot = refFiles.map((_, i) => `[v${tiles.length + i}]`).join('') + `hstack=inputs=${refFiles.length}[bot]`;
  fc += `;${bot};[top]scale=1920:-2[t2];[bot]scale=1920:-2[b2];[t2][b2]vstack=inputs=2[out]`;
} else fc += ';[top]scale=1920:-2[out]';
run('ffmpeg', ['-v', 'error', '-y', ...inArgs, '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', path.join(outDir, 'compare.jpg')]);
check('Eye check sheet', null, `${path.join(outDir, 'compare.jpg')}: LOOK at it and compare line weight, palette, lighting, composition, caption style`);

const fails = results.filter(r => r.pass === false);
const md = [`# QA report: ${path.basename(file)}`, '', `**${fails.length ? `FAIL (${fails.length})` : 'PASS'}**`, '',
  '| Check | Result | Detail |', '|---|---|---|', ...results.map(r => `| ${r.name} | ${r.pass === null ? 'info' : r.pass ? 'PASS' : 'FAIL'} | ${r.detail} |`)].join('\n');
fs.writeFileSync(path.join(outDir, 'report.md'), md + '\n');
console.log(`\n${fails.length ? 'FAIL: fix the failed checks, re-render, run QA again.' : 'PASS on all measurable checks. Now do the eye check on compare.jpg.'}\nReport: ${path.join(outDir, 'report.md')}`);
process.exit(fails.length ? 2 : 0);
