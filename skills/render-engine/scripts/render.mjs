#!/usr/bin/env node
// Frame-perfect renderer: HTML scene -> MP4. No screen recording, no dropped frames, no flicker.
// Usage: node render.mjs <scene.html> <out.mp4> [--preview 1] [--fps 30] [--w 1080 --h 1920] [--audio mix.wav]
//        [--from 0 --to 12] [--workers 4] [--crf 18] [--stills 0.5,3,7.2 --stills-dir renders/stills]
// v1.2: a worker that crashes is retried once; --from/--to cut the audio to the same range; frame count is verified;
//       temp files are cleaned up; JPEG quality 95 (final) / 80 (preview); scene errors are summarised at the end.
//
// Scene contract (see ../template/scene.html):
//   window.DUR        total seconds
//   window.READY      promise that resolves when fonts/images/models are loaded
//   window.seek(t)    draws the exact frame at time t (may return a promise). Never use real clocks.
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { findChrome } from './chrome.mjs';

const argv = process.argv.slice(2);
const opt = { _: [] };
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { opt[a.slice(2)] = argv[i + 1]; i++; } else opt._.push(a); }
const [page, out] = opt._;
if (!page || !out) { console.error('usage: node render.mjs <scene.html> <out.mp4> [--fps 30] [--w 1080 --h 1920] [--audio mix.wav] [--workers 4]'); process.exit(1); }
// --preview 1 : half size at 15 fps, about 4-8x faster. Use it for every check; full quality only for the final.
const PREVIEW = !!opt.preview;
const FPS = PREVIEW ? 15 : +(opt.fps || 30), CRF = String(opt.crf || (PREVIEW ? 26 : 18));
const DSF = PREVIEW ? 0.5 : 1, JPEG_Q = PREVIEW ? 80 : 95;
const sceneErrors = new Set();

// Copy local libraries next to the scene if it references them (keeps scenes self-contained).
function vendor(sceneFile) {
  const html = fs.readFileSync(sceneFile, 'utf8');
  const dir = path.dirname(sceneFile);
  const root = process.cwd();
  const libs = [['gsap.min.js', 'node_modules/gsap/dist/gsap.min.js'], ['three.module.min.js', 'node_modules/three/build/three.module.min.js'], ['three.core.min.js', 'node_modules/three/build/three.core.min.js'], ['characters.js', 'skills/render-engine/template/characters.js'], ['overlays.js', 'skills/render-engine/template/overlays.js']];
  for (const [name, src] of libs) {
    if ((html.includes(name) || (name === 'three.core.min.js' && html.includes('three.module.min.js'))) && !fs.existsSync(path.join(dir, name)) && fs.existsSync(path.join(root, src))) fs.copyFileSync(path.join(root, src), path.join(dir, name));
  }
  // Three.js add-ons (GLTFLoader, HDRLoader, post effects...). Scenes use an import map:
  // <script type="importmap">{"imports":{"three":"./three.module.min.js","three/addons/":"./addons/"}}</script>
  const addons = path.join(root, 'node_modules/three/examples/jsm');
  if (html.includes('three/addons/') && !fs.existsSync(path.join(dir, 'addons')) && fs.existsSync(addons)) fs.cpSync(addons, path.join(dir, 'addons'), { recursive: true });
}

async function openScene(browser, w, h) {
  const tab = await browser.newPage();
  tab.on('pageerror', e => { if (!sceneErrors.has(e.message)) console.error('[scene error]', e.message); sceneErrors.add(e.message); });
  tab.on('console', m => { if (m.type() === 'error' && !sceneErrors.has(m.text())) { console.error('[scene console]', m.text()); sceneErrors.add(m.text()); } });
  await tab.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await tab.goto(pathToFileURL(path.resolve(page)).href, { waitUntil: 'load', timeout: 120000 });
  await tab.waitForFunction(() => typeof window.seek === 'function' && window.DUR, { timeout: 60000 }).catch(() => {});
  await tab.evaluate(async () => { await document.fonts.ready; if (window.READY) await window.READY; });
  return tab;
}

let done = 0, total = 0, t0 = Date.now();
async function renderRange(browser, w, h, f0, f1, file) {
  const tab = await openScene(browser, w, h);
  const cdp = await tab.createCDPSession();
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = f0; f < f1; f++) {
    await tab.evaluate(t => window.seek(t), f / FPS);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: JPEG_Q, captureBeyondViewport: false, ...(PREVIEW ? { clip: { x: 0, y: 0, width: w, height: h, scale: DSF } } : {}) });
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    done++; if (done % (FPS * 2) === 0 || done === total) { const el = (Date.now() - t0) / 1000, eta = done ? el * (total - done) / done : 0; process.stdout.write(`\r  ${Math.round(100 * done / total)}%  ${done}/${total} frames  about ${Math.max(0, Math.round(eta))}s left   `); }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg failed ' + c)))));
  await tab.close();
}

(async () => {
  vendor(page);
  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true,
    args: ['--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  const probe = await openScene(browser, 400, 400);
  const meta = await probe.evaluate(() => ({ dur: window.DUR, w: window.W || 0, h: window.H || 0 }));
  await probe.close();
  if (!meta.dur) { console.error('Scene must set window.DUR (seconds).'); process.exit(1); }
  const W = +(opt.w || meta.w || 1920), H = +(opt.h || meta.h || 1080);

  if (opt.stills) {
    const dir = opt['stills-dir'] || path.join(path.dirname(out), 'stills');
    fs.mkdirSync(dir, { recursive: true });
    const tab = await openScene(browser, W, H);
    for (const t of String(opt.stills).split(',').map(Number)) {
      await tab.evaluate(x => window.seek(x), t);
      await tab.screenshot({ path: path.join(dir, `still_${t.toFixed(2)}.png`) });
    }
    console.log(`stills written to ${dir}`);
    await browser.close();
    return;
  }

  const f0 = Math.round((+opt.from || 0) * FPS), f1 = Math.round((opt.to ? +opt.to : meta.dur) * FPS);
  const workers = Math.max(1, Math.min(+(opt.workers || Math.min(4, os.cpus().length)), 8));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'render-'));
  const per = Math.ceil((f1 - f0) / workers);
  const parts = [];
  t0 = Date.now(); total = f1 - f0;
  console.log(`Rendering ${page}: ${W}x${H} @ ${FPS}fps, ${(f1 - f0)} frames, ${workers} workers`);
  await Promise.all(Array.from({ length: workers }, (_, i) => {
    const a = f0 + i * per, b = Math.min(f1, a + per);
    if (a >= b) return null;
    const file = path.join(tmp, `part${i}.mp4`); parts[i] = file;
    // one retry if a worker's tab crashes (low memory, a GPU hiccup); its frames are redone from the start of its range
    return renderRange(browser, W, H, a, b, file).catch(async e => { console.error(`\n  worker ${i} failed (${String(e.message).slice(0, 80)}), retrying once`); done = Math.max(0, done - (b - a)); return renderRange(browser, W, H, a, b, file); });
  }));
  await browser.close();
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const muxArgs = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  if (opt.audio) muxArgs.push(...(f0 > 0 ? ['-ss', String(f0 / FPS)] : []), '-i', opt.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest');
  muxArgs.push('-c:v', 'copy', '-movflags', '+faststart', out);
  const r = spawnSync('ffmpeg', muxArgs, { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg could not join the parts.'); process.exit(1); }
  fs.rmSync(tmp, { recursive: true, force: true });
  const frames = +spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], { encoding: 'utf8' }).stdout.trim();
  if (frames && Math.abs(frames - (f1 - f0)) > 1) console.error(`WARNING: expected ${f1 - f0} frames but the file has ${frames}. Render again; if it repeats, use --workers 1.`);
  if (sceneErrors.size) console.error(`WARNING: the scene reported ${sceneErrors.size} error(s) above. The video may be missing things: fix them first.`);
  console.log(`\nDone: ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch(e => { console.error(e); process.exit(1); });
