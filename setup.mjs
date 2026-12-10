// One-time setup check, run by Antigravity (the viewer never types it): node setup.mjs
// Checks Node, packages, ffmpeg/ffprobe (from npm), Chrome, disk space and the sound effects,
// makes the folders the prompts use, then prints a short report and saves it to SETUP_REPORT.txt.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './skills/render-engine/scripts/env.mjs';
import { chromePath } from './skills/render-engine/scripts/chrome.mjs';

const ok = [], bad = [], notes = [];
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' });
const works = (cmd, args = ['-version']) => { const r = run(cmd, args); return !r.error && r.status === 0; };
const here = p => path.join(ROOT, p);
const version = fs.existsSync(here('VERSION.txt')) ? fs.readFileSync(here('VERSION.txt'), 'utf8').trim().split(/\r?\n/)[0] : 'MD Style Lab';

// 1. Node + packages
const major = +process.versions.node.split('.')[0];
(major >= 18 ? ok : bad).push(`Node ${process.versions.node}${major >= 18 ? '' : ' (need 18 or newer: see AGENTS.md Setup step 1)'}`);
const pkgs = ['puppeteer-core', 'gsap', 'three', 'ffmpeg-static', 'ffprobe-static'].filter(p => !fs.existsSync(here(path.join('node_modules', p))));
(pkgs.length ? bad : ok).push(pkgs.length ? `packages missing: ${pkgs.join(', ')} (run: npm install, or npm.cmd install on Windows)` : 'packages installed');
const voice = fs.existsSync(here('node_modules/kokoro-js'));
(voice ? ok : bad).push(voice ? 'free voice (kokoro-js)' : 'free voice missing (run: npm install kokoro-js)');

// 2. ffmpeg + ffprobe (env.mjs finds the copies npm downloaded)
(works('ffmpeg') ? ok : bad).push('ffmpeg');
(works('ffprobe') ? ok : bad).push('ffprobe');
// the filters the voice polish, mix and QA need (a stripped-down ffmpeg build can lack them)
if (works('ffmpeg')) {
  const filt = run('ffmpeg', ['-hide_banner', '-filters']).stdout || '';
  const lack = ['silenceremove', 'sidechaincompress', 'loudnorm', 'ebur128', 'deesser', 'acompressor', 'alimiter', 'blackdetect', 'freezedetect', 'tile'].filter(f => !new RegExp(`\\s${f}\\s`).test(filt));
  if (lack.length) bad.push(`this ffmpeg lacks filters: ${lack.join(', ')} (delete node_modules/ffmpeg-static and run npm install again, or install a full ffmpeg)`);
}
// word-timing recogniser (optional: captions fall back to syllable timing without it)
const hf = fs.existsSync(here('node_modules/@huggingface/transformers'));
notes.push(hf ? 'word timing: speech recogniser available (downloads a ~75 MB model on first use)' : 'word timing: recogniser not installed, captions will use syllable timing (run: npm i @huggingface/transformers)');

// 3. Chrome (renders the videos, runs hidden in the background)
const chrome = chromePath();
(chrome ? ok : bad).push(chrome ? 'Chrome' : 'Chrome not found: install Google Chrome (or Microsoft Edge), then run this again');

// 4. Folders the prompts use (the user makes refs/<channel> folders himself, as the video shows)
for (const d of ['tools', 'refs', 'styles', 'library', 'renders', 'assets/images', 'assets/music', 'assets/sfx']) fs.mkdirSync(here(d), { recursive: true });

// 4b. Your own pronunciation list for the voice (add words the voice says wrong: "Flannan": "Flannen")
const pron = here('library/pronounce.json');
if (!fs.existsSync(pron)) fs.writeFileSync(pron, JSON.stringify({ _help: 'Words the voice says wrong -> how to spell them so it says them right. Example: "Flannan": "Flannen". Used by tts.mjs only; captions keep your spelling.' }, null, 2));

// 5. Sound effects (made from math, no downloads)
const sfx = here('assets/sfx');
if (!fs.existsSync(path.join(sfx, 'splash.wav'))) run(process.execPath, [here('skills/render-engine/scripts/sfx.mjs'), sfx]);
const n = fs.readdirSync(sfx).filter(f => f.endsWith('.wav')).length;
(n ? ok : bad).push(`${n} sound effects`);

// 6. Disk space (the free voice model + renders need a few GB)
try {
  const s = fs.statfsSync(ROOT), gb = s.bavail * s.bsize / 1e9;
  if (gb < 1.5) bad.push(`only ${gb.toFixed(1)} GB free on this drive (free up at least 3 GB)`);
  else if (gb < 5) notes.push(`${gb.toFixed(1)} GB free: enough for demos, free up more before long videos`);
} catch {}

// 7. Reference folders (info only: the user fills these with 2-3 videos per channel)
const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi)$/i;
const refs = fs.readdirSync(here('refs'), { withFileTypes: true }).filter(d => d.isDirectory())
  .map(d => `${d.name} (${fs.readdirSync(here(path.join('refs', d.name))).filter(f => VIDEO.test(f)).length} videos)`);
if (refs.length) notes.push('reference folders: ' + refs.join(', '));

const lines = [version, `READY:   ${ok.join(' · ')}`];
if (bad.length) lines.push(`MISSING: ${bad.join(' · ')}`);
for (const line of notes) lines.push(`NOTE:    ${line}`);
lines.push(bad.length ? 'SETUP NOT DONE' : 'SETUP DONE');
const report = lines.join('\n');
console.log('\n' + report);
try { fs.writeFileSync(here('SETUP_REPORT.txt'), report + `\nChecked: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}\n`); } catch {}
process.exit(bad.length ? 1 : 0);
