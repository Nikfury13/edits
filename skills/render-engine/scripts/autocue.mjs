#!/usr/bin/env node
// Builds cues.json for mix.mjs from the scene itself, so sound effects sit on the exact frame of the picture event.
// Usage: node autocue.mjs <scene.html> <voiceDir> <out cues.json> [--music renders/x/music.wav] [--music-gain -17]
//        [--whoosh-cuts 1] [--lufs -14] [--voice-at 0.2]
// The scene lists its sounds with   window.SFX = [{ at: 1.2, name: 'splash', gain: -12 }, ...]   (see template/explainer.html: sfx()).
// With --whoosh-cuts, a quiet whoosh is added at every planned hard cut in window.CUTS.
// Rules enforced here: at most 4 sound effects in any 4 seconds (extra ones are dropped, quietest first), none in the first
// 0.3 s or the last 0.4 s, every name must exist in assets/sfx (a missing one is reported, never silently skipped).
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { findChrome } from './chrome.mjs';
import { ROOT } from './env.mjs';

const argv = process.argv.slice(2), opt = { _: [] };
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[i + 1]; i++; } else opt._.push(argv[i]); }
const [scene, voiceDir, out] = opt._;
if (!scene || !voiceDir || !out) { console.error('usage: node autocue.mjs <scene.html> <voiceDir> <out cues.json> [--music file.wav] [--whoosh-cuts 1] [--sfxdir renders/<p>/sfx]'); process.exit(1); }
const sfxDir = path.join(ROOT, 'assets', 'sfx'), extraSfx = opt.sfxdir ? path.resolve(opt.sfxdir) : null;
// sounds forged for THIS video (style-master) are looked up first, then the shared assets/sfx
const findSfx = n => [extraSfx, sfxDir].filter(Boolean).map(d => path.join(d, n + '.wav')).find(f => fs.existsSync(f));

const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const tab = await browser.newPage();
await tab.goto(pathToFileURL(path.resolve(scene)).href, { waitUntil: 'load' });
await tab.evaluate(async () => { await document.fonts.ready; if (window.READY) await window.READY; });
const meta = await tab.evaluate(() => ({ dur: window.DUR, sfx: window.SFX || [], cuts: window.CUTS || [] }));
await browser.close();
if (!meta.dur) { console.error('The scene must set window.DUR.'); process.exit(1); }

const timing = JSON.parse(fs.readFileSync(path.join(voiceDir, 'timing.json'), 'utf8'));
const D = +Math.max(meta.dur, 1).toFixed(2);
let list = meta.sfx.map(s => ({ at: +s.at, name: s.name, gain: s.gain ?? -14 }));
if (opt['whoosh-cuts']) for (const c of meta.cuts) if (c > 0.3 && c < D - 0.4) list.push({ at: Math.max(0.31, c - 0.08), name: 'whoosh', gain: -20 });
const missing = [...new Set(list.map(s => s.name))].filter(n => !findSfx(n));
if (missing.length) { console.error(`Missing sound effects: ${missing.join(', ')}. Available: ${[extraSfx, sfxDir].filter(d => d && fs.existsSync(d)).flatMap(d => fs.readdirSync(d)).filter(f => f.endsWith('.wav')).map(f => f.replace('.wav', '')).join(', ')}`); process.exit(1); }
list = list.filter(s => s.at >= 0.3 && s.at <= D - 0.4).sort((a, b) => a.at - b.at);
const kept = [], dropped = [];
for (const s of list) {
  const near = kept.filter(k => s.at - k.at < 4);
  if (near.length < 4) kept.push(s);
  else { const quiet = [...near, s].sort((a, b) => a.gain - b.gain)[0]; if (quiet === s) dropped.push(s); else { kept.splice(kept.indexOf(quiet), 1); dropped.push(quiet); kept.push(s); } }
}
kept.sort((a, b) => a.at - b.at);
const cues = { duration: D, voice: path.join(voiceDir, 'voice.wav'), voiceAt: +(opt['voice-at'] ?? 0.2), lufs: +(opt.lufs ?? -14),
  ...(opt.music ? { music: { file: opt.music, gain: +(opt['music-gain'] ?? -17), start: 0, fadeOut: 1.5 } } : {}),
  sfx: kept.map(s => ({ file: path.relative(ROOT, findSfx(s.name)), at: +s.at.toFixed(3), gain: s.gain })) };
if (timing.totalSeconds + cues.voiceAt > D + 0.05) console.log(`WARNING: the voice (${(timing.totalSeconds + cues.voiceAt).toFixed(1)}s) is longer than the scene (${D}s): the end of the voice would be cut. Make window.DUR longer.`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(cues, null, 2));
console.log(`cues.json: ${kept.length} sound effects${dropped.length ? ` (${dropped.length} dropped to keep at most 4 in any 4 s: ${dropped.map(s => s.name + '@' + s.at).join(', ')})` : ''}${opt.music ? ', music bed' : ''}, ${D}s, ${cues.lufs} LUFS.`);
