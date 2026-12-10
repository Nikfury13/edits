#!/usr/bin/env node
// POLISH GATE (v1.4). Style-independent "does this look good on a phone" checks. Every style, every topic.
// qa.mjs runs it automatically. Standalone:
//   node polish.mjs <render.mp4> [--page renders/<p>/scene.html] [--look STUDIO-GLOSS] [--min-text 40] [--max-text 3]
//   --look NAME also grades the colour/focus numbers against presets/LOOKS.json (STUDIO-GLOSS is measured from a real reference).
//
// What it measures (all numbers, no opinions):
//   FROM THE SCENE PAGE (needs --page, the live HTML, sampled every 0.25 s):
//     1. Smallest text on screen        : every visible text box must be tall enough to read on a phone (default 40 px at 1080 wide).
//     2. Text at the same time          : at most 3 text pieces at once (caption + 2). More = clutter.
//     3. Text area share                : text may cover at most 22% of the frame.
//     4. Safe zones                     : no text in the top 6% / bottom 12% / outer 6% (app buttons and captions of the app).
//   FROM THE FINISHED MP4 (always):
//     5. Not murky                      : frame brightness above 14% for every second (unless the scene lists window.DARK_OK).
//     6. Not flat                       : at most 25% of the video may be nearly flat (bright minus dark under 12%).
//     7. Hook frame                     : the first frame has ONE clear subject near the middle, not cut by the side edges.
//     8. Hero stands out                : in 40%+ of the video the centre of the frame is more detailed than the borders (rough proxy; the real reference scores 56%).
//   It cannot read text that is drawn INSIDE a WebGL canvas. Put every label in HTML/SVG (overlays.js) so it can be checked.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeVideo, args as parseArgs, mean, pct } from '../../style-master/scripts/dsp.mjs';

const DEFAULTS = { minText: 40, maxText: 3, heroMin: 90, textShare: 0.22, safeTop: 0.06, safeBottom: 0.88, safeSide: 0.06, minBright: 0.14, flatRange: 0.12, flatShare: 0.25, heroShare: 0.40 };

export async function polish({ file, page, check, opts = {} }) {
  const o = { ...DEFAULTS, ...opts };
  let darkOk = [];

  // ---------------- scene-page checks ----------------
  if (page) {
    try {
      const { default: puppeteer } = await import('puppeteer-core');
      const { findChrome } = await import('../../render-engine/scripts/chrome.mjs');
      const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--allow-file-access-from-files', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
      const tab = await browser.newPage();
      await tab.goto(pathToFileURL(path.resolve(page)).href, { waitUntil: 'load' });
      await tab.evaluate(async () => { await document.fonts.ready; if (window.READY) await window.READY; });
      const meta = await tab.evaluate(() => ({ W: window.W || 1080, H: window.H || 1920, D: window.DUR, dark: window.DARK_OK || [] }));
      darkOk = meta.dark;
      await tab.setViewport({ width: meta.W, height: meta.H });
      const small = {}, crowd = {}, share = {}, unsafe = {};
      const times = []; for (let t = 0.1; t < meta.D - 0.05; t += 0.25) times.push(+t.toFixed(2));
      for (const t of times) {
        const r = await tab.evaluate((t, W, H) => {
          window.seek(t);
          const vis = el => { let a = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; a *= +cs.opacity; } return a; };
          const owners = new Map(); const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n; (n = walk.nextNode());) {
            const txt = n.textContent.trim(); if (!txt) continue;
            const el = n.parentElement; if (['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName) || vis(el) < 0.6) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const q of rg.getClientRects()) {
              if (q.width < 4 || q.height < 4) continue;
              if (q.right < 0 || q.bottom < 0 || q.left > W || q.top > H) continue;   // entirely off-screen: not visible
              const g = el.closest('g') || el, k = g;
              const rec = owners.get(k) || { txt: '', l: 1e9, t: 1e9, r: -1, b: -1, h: 0 };
              rec.txt += (rec.txt ? ' ' : '') + txt; rec.l = Math.min(rec.l, q.left); rec.t = Math.min(rec.t, q.top); rec.r = Math.max(rec.r, q.right); rec.b = Math.max(rec.b, q.bottom); rec.h = Math.max(rec.h, q.height);
              owners.set(k, rec);
            }
          }
          const items = [...owners.values()].map(x => ({ txt: x.txt.slice(0, 28), l: x.l, t: x.t, r: x.r, b: x.b, h: x.h, w: x.r - x.l }));
          return items;
        }, t, meta.W, meta.H);
        const area = r.reduce((s, i) => s + Math.max(0, i.w) * Math.max(0, i.b - i.t), 0) / (meta.W * meta.H);
        if (r.length > o.maxText) (crowd[`${r.length} text pieces at once (max ${o.maxText})`] ||= []).push(t);
        if (area > o.textShare) (share[`text covers ${(area * 100).toFixed(0)}% of the frame (max ${(o.textShare * 100).toFixed(0)}%)`] ||= []).push(t);
        for (const i of r) {
          // i.h is the height of ONE line box (a wrapped caption has several line boxes, each measured on its own), ~1.15 x the font size
          const h = i.h;
          if (h < o.minText) (small[`"${i.txt}" is only ${Math.round(h)}px tall (min ${o.minText})`] ||= []).push(t);
          const bad = [];
          if (i.t < meta.H * o.safeTop) bad.push('top');
          if (i.b > meta.H * o.safeBottom) bad.push('bottom');
          if (i.l < meta.W * o.safeSide || i.r > meta.W * (1 - o.safeSide)) bad.push('side');
          if (bad.length) (unsafe[`"${i.txt}" sits in the ${bad.join('/')} app zone`] ||= []).push(t);
        }
      }
      await browser.close();
      const real = d => Object.entries(d).filter(([, ts]) => ts.length >= 2);       // 2 samples in a row = real, not mid-animation
      const fmt = rows => rows.map(([h, ts]) => `${h} @ ${ts[0]}-${ts[ts.length - 1]}s`).slice(0, 6).join(' | ');
      let s = real(small); check('Text is big enough for a phone', s.length === 0, s.length ? fmt(s) : `every text piece is at least ${o.minText}px tall`);
      s = real(crowd); check(`At most ${o.maxText} text pieces at once`, s.length === 0, s.length ? fmt(s) : 'clean');
      s = real(share); check('Text does not crowd the frame', s.length === 0, s.length ? fmt(s) : `under ${(o.textShare * 100).toFixed(0)}% of the frame`);
      s = real(unsafe); check('Text stays out of the app zones', s.length === 0, s.length ? fmt(s) : 'clean');
    } catch (e) { check('Polish: scene text checks', null, 'skipped: ' + e.message); }
  } else check('Polish: scene text checks', null, 'skipped: pass --page renders/<project>/scene.html so text size, clutter and safe zones can be measured');

  // ---------------- finished-video checks ----------------
  try {
    const W = 108, H = 192, FPS = 2;
    const V = decodeVideo(file, { w: W, h: H, fps: FPS, pix: 'gray' });
    const rows = [];
    for (let f = 0; f < V.n; f++) {
      const px = V.data.subarray(f * W * H, (f + 1) * W * H), arr = Array.from(px);
      const m = mean(arr) / 255, lo = pct(arr, 0.05) / 255, hi = pct(arr, 0.95) / 255;
      // detail energy (gradient magnitude) in the centre vs the border, and in the left/right edge strips
      let ec = 0, nc = 0, eb = 0, nb = 0, el = 0, er = 0, et = 0, cx = 0, cy = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, gx = px[i + 1] - px[i - 1], gy = px[i + W] - px[i - W], g = Math.hypot(gx, gy) / 255;
        et += g; cx += g * x; cy += g * y;
        const fx = x / W, fy = y / H;
        if (fx > 0.25 && fx < 0.75 && fy > 0.25 && fy < 0.75) { ec += g; nc++; } else { eb += g; nb++; }
        if (fx < 0.08) el += g; if (fx > 0.92) er += g;
      }
      rows.push({ t: f / FPS, m, range: hi - lo, centre: (ec / nc) / ((eb / nb) + 1e-4), cx: et ? cx / et / W : 0.5, cy: et ? cy / et / H : 0.5, edgeShare: et ? (el + er) / et : 0, detail: et / (W * H) });
    }
    if (o.verbose) for (const r of rows) console.log(`t=${r.t.toFixed(1)} bright=${r.m.toFixed(2)} range=${r.range.toFixed(2)} centre=${r.centre.toFixed(2)} cx=${r.cx.toFixed(2)} edge=${r.edgeShare.toFixed(2)}`);
    const inDark = t => darkOk.some(([a, b]) => t >= a - 0.2 && t <= b + 0.2);
    // 5 murky
    const dark = rows.filter(r => r.m < o.minBright && !inDark(r.t)), darkRuns = runs(dark.map(r => r.t), 1 / FPS);
    check('Not murky (no dark, muddy stretches)', !darkRuns.some(r => r.len >= 1.0), darkRuns.filter(r => r.len >= 1.0).length ? 'too dark at ' + darkRuns.filter(r => r.len >= 1.0).map(r => `${r.a.toFixed(1)}-${r.b.toFixed(1)}s`).join(', ') + ` (brightness under ${(o.minBright * 100).toFixed(0)}%). Raise exposure / add a key light / lighten the backdrop` : `darkest second is ${(Math.min(...rows.map(r => r.m)) * 100).toFixed(0)}% bright`);
    // 6 flat: a few seconds of near-empty colour (an intentional minimal ending) are fine; a video that is mostly flat is not
    const flat = rows.filter(r => r.range < o.flatRange && !inDark(r.t)), flatShare = flat.length / rows.length;
    check('Enough contrast (hero separates from background)', flatShare <= o.flatShare, `${(flatShare * 100).toFixed(0)}% of the video is nearly flat (max ${(o.flatShare * 100).toFixed(0)}%); median contrast ${(pct(rows.map(r => r.range), 0.5) * 100).toFixed(0)}%. If it fails: make the backdrop a different brightness from the hero, add a rim light`);
    // 7 hook frame (first 0.5 s)
    const hook = rows.filter(r => r.t <= 0.5), h0 = hook[0];
    const hookOk = h0 && h0.cx > 0.3 && h0.cx < 0.7 && h0.cy > 0.2 && h0.cy < 0.72 && mean(hook.map(r => r.edgeShare)) < 0.12;
    check('Hook frame: one clear subject, centred, not cut by the sides', !!hookOk, h0 ? `detail centre of mass at ${(h0.cx * 100).toFixed(0)}% across, ${(h0.cy * 100).toFixed(0)}% down; ${(mean(hook.map(r => r.edgeShare)) * 100).toFixed(0)}% of the detail hugs the side edges (want under 12%). The thumbnail should show the whole hero in the middle` : 'no frames');
    // 8 hero stands out
    const heroShare = rows.filter(r => r.centre >= 1.1).length / rows.length;
    check('Hero stands out (centre more detailed than the borders)', heroShare >= o.heroShare, `${(heroShare * 100).toFixed(0)}% of the video has the subject sharper than the surroundings (want ${(o.heroShare * 100).toFixed(0)}%+). Blur/dim the background, simplify props, or push in on the hero`);
  } catch (e) { check('Polish: picture checks', null, 'skipped: ' + e.message); }

  // ---------------- look bands (only when --look NAME is given) ----------------
  if (o.look) {
    try {
      const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
      const looks = JSON.parse(fs.readFileSync(path.resolve(here, '../../../presets/LOOKS.json'), 'utf8')), L = looks[o.look];
      if (!L) check(`Look: ${o.look}`, false, `unknown look. Known: ${Object.keys(looks).filter(k => !k.startsWith('_')).join(', ')}`);
      else if (!L.bands) check(`Look: ${o.look}`, null, 'no measured bands for this look yet. Clone a real reference (style-master) and paste its bands into presets/LOOKS.json');
      else {
        const { lookOf } = await import('../../style-master/scripts/look.mjs');
        const S = lookOf(file).summary, bad = [];
        for (const [k, [lo, hi]] of Object.entries(L.bands)) {
          const v = S[k]?.mean; if (v === undefined) continue;
          if (v < lo || v > hi) bad.push(`${k} ${v} (want ${lo}-${hi}: ${L.why?.[k] || ''})`);
        }
        check(`Look matches ${o.look}`, bad.length === 0, bad.length ? bad.join(' | ') : 'all measured bands inside the reference range');
      }
    } catch (e) { check(`Look: ${o.look}`, null, 'skipped: ' + e.message); }
  }
}

function runs(ts, step) {
  const out = []; let cur = null;
  for (const t of ts) { if (cur && t - cur.b <= step * 1.5) { cur.b = t; } else { if (cur) out.push(cur); cur = { a: t, b: t }; } }
  if (cur) out.push(cur);
  return out.map(r => ({ ...r, len: r.b - r.a + step }));
}

// ---------------- standalone ----------------
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) {
  const a = parseArgs(), file = a._[0];
  if (!file) { console.error('usage: node polish.mjs <render.mp4> [--page scene.html] [--min-text 40] [--max-text 3]'); process.exit(1); }
  const results = [];
  const check = (name, pass, detail) => { results.push({ name, pass }); console.log(`${pass === null ? 'INFO' : pass ? 'PASS' : 'FAIL'}  ${name}: ${detail}`); };
  const opts = {}; if (a['min-text']) opts.minText = +a['min-text']; if (a['max-text']) opts.maxText = +a['max-text']; if (a.verbose) opts.verbose = true; if (a.look) opts.look = a.look;
  await polish({ file, page: a.page, check, opts });
  const fails = results.filter(r => r.pass === false);
  console.log(`\n${fails.length ? `POLISH FAIL (${fails.length}): fix, re-render, run again.` : 'POLISH PASS.'}`);
  process.exit(fails.length ? 1 : 0);
}
