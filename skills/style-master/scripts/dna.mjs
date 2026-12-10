#!/usr/bin/env node
// STYLE DNA: one command to learn a style from reference videos, and one to grade a new video against it.
//   node skills/style-master/scripts/dna.mjs build refs/<style> --name MYSTYLE     runs ears + camera + look + voice (+ the pack's measure.mjs if present)
//        -> refs/<style>/dna/*  and  styles/MYSTYLE_DNA.json + styles/MYSTYLE_DNA.md  (target bands = what the references actually do)
//   node skills/style-master/scripts/dna.mjs compare renders/<p>/final.mp4 styles/MYSTYLE_DNA.json     grade a new video; prints PASS / LOW / HIGH per metric + fixes
// Every metric is measured, so the grade is the same no matter which AI model is driving.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, listVideos, mean, median, r2, r3, slug } from './dsp.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), a = args(), [cmd, ...rest] = a._;
const run = (script, targets, out) => { const r = spawnSync('node', [path.join(here, script), ...targets, '--out', out], { stdio: ['ignore', 'inherit', 'inherit'] }); return r.status === 0; };
const read = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);

// metric table: key, label, getter on {hear, cam, look, voice} (one video), fix hint when LOW / HIGH, weight
const METRICS = [
  ['loud', 'Loudness (LUFS)', m => m.hear?.loudness?.lufs, 'master louder with the limiter in mix.mjs', 'master quieter', 1],
  ['sfxDensity', 'SFX events per 10 s', m => m.hear?.events?.per10s, 'add sound events on every visible physical change (touch, release, slip, snap, flow)', 'remove decorative sounds; every sound needs a visible cause', 2],
  ['sfxLevel', 'SFX level vs voice (dB)', m => m.hear?.events?.levelVsVoiceDb?.median, 'raise SFX gain (hero sounds near the voice, accents a bit under)', 'lower SFX gain or duck them under the voice', 1.5],
  ['sfxBright', 'SFX centroid (Hz)', m => m.hear?.events?.medianCentroid, 'sounds too dull: raise hard/bright knobs, add an air/transient layer', 'sounds too harsh: lower bright, add a low body layer', 1],
  ['sfxAttack', 'SFX attack (ms)', m => m.hear?.events?.medianAttackMs, 'sounds too sluggish: shorten attack', 'sounds too abrupt: soften attack on whooshes', 0.5],
  ['bed', 'Bed level vs voice (dB)', m => m.hear?.bed?.levelVsVoiceDb, 'bed too quiet: raise ambience/music bed', 'bed too loud: lower it or duck harder under the voice', 1],
  ['moves', 'Camera moves per min', m => m.cam?.movesPerMin, 'camera too static: motivate a move on every beat', 'camera too busy: let moves finish, hold more', 2],
  ['moving', 'Camera moving share', m => m.cam?.movingShare, 'too much holding: keep slow drift or a push-in always running', 'too much motion: add settled holds', 1.5],
  ['moveLen', 'Median move length (s)', m => m.cam?.medianMoveSec, 'moves too short and twitchy: lengthen and ease', 'moves too long and lazy: tighten', 1],
  ['zoomFast', 'Fast zoom speed p90 (%/s)', m => m.cam?.zoomRatePctPerS?.p90, 'push-ins too timid: add one decisive push per beat', 'push-ins too violent: slow the ease', 1],
  ['shake', 'Handheld shake', m => m.cam?.shakeRms, 'too perfectly smooth: add seeded micro-drift (see camera doctrine)', 'too shaky: reduce noise amplitude', 0.5],
  ['complex', 'Visual complexity index', m => m.look?.complexityIndex?.mean, 'scene too empty: add props, surface detail, background layers, overlay graphics, post-FX', 'scene too cluttered: remove secondary props, simplify background', 2],
  ['edges', 'Edge density', m => m.look?.edgeDensity?.mean, 'needs more surface detail and linework', 'too much fine detail', 1],
  ['color', 'Colourfulness', m => m.look?.colorfulness?.mean, 'palette too flat: add accent colours', 'palette too loud: desaturate backgrounds', 1],
  ['accent', 'Overlay accent coverage', m => m.look?.accentCoverage?.mean, 'add arrows, brackets, labels, highlights like the references', 'overlays take too much of the frame', 1],
  ['dof', 'Depth-of-field ratio', m => m.look?.dofRatio?.mean, 'add depth of field: sharp subject, softer edges', 'too much blur at the edges', 1],
  ['change', 'Picture change per second', m => m.look?.change?.mean, 'frame too still: more motion in the scene', 'too hectic: slow the action', 1],
  ['artic', 'Narration pace (syll/s)', m => m.voice?.articulationRate, 'narration too slow: tighten phrasing', 'narration too fast: trim words or lengthen the video', 1.5],
  ['pauses', 'Pauses per min', m => m.voice?.pausesPerMin, 'too few breaths: add short pauses between ideas', 'too many pauses: join phrases', 1],
  ['pitchRange', 'Voice pitch range (semitones)', m => m.voice?.f0RangeSemitones, 'delivery too flat: raise expressiveness / emphasis', 'delivery too wild: calm the voice settings', 1],
];

function collect(dir) {
  const H = read(path.join(dir, 'hear.all.json')) || [], C = read(path.join(dir, 'camera.all.json')) || [], L = read(path.join(dir, 'look.all.json')) || [], V = (read(path.join(dir, 'voice.all.json')) || {}).perVideo || [];
  const names = [...new Set([...H, ...C, ...L, ...V].map(x => x.name))];
  return names.map(n => ({ name: n, hear: H.find(x => x.name === n)?.summary, cam: C.find(x => x.name === n)?.stats, look: L.find(x => x.name === n)?.summary, voice: V.find(x => x.name === n) }));
}

if (cmd === 'build') {
  const src = rest[0]; if (!src || !fs.existsSync(src)) { console.error('usage: dna.mjs build refs/<style> --name MYSTYLE'); process.exit(1); }
  const name = (a.name || path.basename(path.resolve(src))).toUpperCase().replace(/[^A-Z0-9_-]/g, '_'), out = path.join(src, 'dna');
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now(); console.log(`== Learning style ${name} from ${src}`);
  const ok = { ears: run('hear.mjs', [src], out), camera: run('camera.mjs', [src], out), look: run('look.mjs', [src], out), voice: run('voice-dna.mjs', [src], out) };
  const per = collect(out);
  const targets = {};
  for (const [key, label, get, , , w] of METRICS) {
    const v = per.map(m => get(m)).filter(x => Number.isFinite(x)); if (!v.length) continue;
    const lo = Math.min(...v), hi = Math.max(...v), span = Math.max(hi - lo, Math.abs(median(v)) * 0.12, 0.01), pad = per.length > 2 ? 0.2 : 0.35;
    targets[key] = { label, median: r3(median(v)), min: r3(lo), max: r3(hi), bandLow: r3(lo >= 0 ? Math.max(0, lo - span * pad) : lo - span * pad), bandHigh: r3(hi + span * pad), weight: w, n: v.length };
  }
  // pooled sound-type vocabulary and camera move vocabulary across references
  const sound = {}; for (const m of per) for (const [k, n] of Object.entries(m.hear?.events?.typeHistogram || {})) sound[k] = (sound[k] || 0) + n;
  const cam = {}; for (const m of per) for (const [k, t] of Object.entries(m.cam?.perType || {})) { cam[k] ||= { n: 0, seconds: 0 }; cam[k].n += t.n; cam[k].seconds = r2(cam[k].seconds + t.seconds); }
  const tones = {}; for (const m of per) for (const t of m.hear?.bed?.steadyTones || []) tones[t.hz] = (tones[t.hz] || 0) + 1;
  const dna = { name, createdAt: new Date().toISOString(), references: per.map(m => m.name), targets, soundTypes: sound, cameraMoves: cam, bedTones: tones, voice: (read(path.join(out, 'voice.all.json')) || {}).consensus || null, artifacts: out, toolsOk: ok };
  fs.mkdirSync('styles', { recursive: true });
  fs.writeFileSync(path.join('styles', `${name}_DNA.json`), JSON.stringify(dna, null, 1));
  const md = [`# ${name} DNA (measured from ${per.length} reference video${per.length > 1 ? 's' : ''})`, '', 'Target bands are what the references do. A new video should land inside the band for every row; `compare` grades it.', '',
    '| metric | reference median | reference min..max | target band |', '|---|---|---|---|', ...Object.values(targets).map(t => `| ${t.label} | ${t.median} | ${t.min}..${t.max} | ${t.bandLow}..${t.bandHigh} |`), '',
    `Sound types heard (pooled): ${Object.entries(sound).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} x${v}`).join(', ')}`, `Camera vocabulary (pooled): ${Object.entries(cam).map(([k, v]) => `${k} x${v.n} (${v.seconds}s)`).join(', ')}`,
    `Narrator: ${JSON.stringify(dna.voice)}`, '', `Per-video detail, spectrograms, event pictures and move pictures: ${out}`, ''].join('\n');
  fs.writeFileSync(path.join('styles', `${name}_DNA.md`), md);
  console.log(`\nDone in ${Math.round((Date.now() - t0) / 1000)}s. Wrote styles/${name}_DNA.json and styles/${name}_DNA.md\nNEXT (SKILL.md step A3-A5): look at ${out}/*_spectrogram.png, *_events.jpg, *_moves.jpg and write the meaning layer.`);
} else if (cmd === 'compare') {
  const [video, dnaFile] = rest; if (!video || !dnaFile) { console.error('usage: dna.mjs compare video.mp4 styles/X_DNA.json'); process.exit(1); }
  const dna = JSON.parse(fs.readFileSync(dnaFile, 'utf8')), tmp = path.join(path.dirname(path.resolve(video)), 'dna_check'), stage = path.join(tmp, 'in');
  fs.mkdirSync(stage, { recursive: true }); const link = path.join(stage, path.basename(video)); try { fs.rmSync(link, { force: true }); fs.symlinkSync(path.resolve(video), link); } catch { fs.copyFileSync(video, link); }
  console.log(`== Grading ${video} against ${dna.name}`);
  const quiet = (script) => spawnSync('node', [path.join(here, script), stage, '--out', tmp], { stdio: 'ignore' });
  for (const s of ['hear.mjs', 'camera.mjs', 'look.mjs', 'voice-dna.mjs']) quiet(s);
  const m = collect(tmp)[0]; if (!m) { console.error('could not analyse the video'); process.exit(1); }
  let got = 0, max = 0; const rows = [], fixes = [];
  for (const [key, label, get, low, high, w] of METRICS) {
    const t = dna.targets[key]; if (!t) continue; const v = get(m); if (!Number.isFinite(v)) continue;
    const st = v < t.bandLow ? 'LOW' : v > t.bandHigh ? 'HIGH' : 'PASS', near = st !== 'PASS' && (v >= t.bandLow - (t.bandHigh - t.bandLow) * 0.25 && v <= t.bandHigh + (t.bandHigh - t.bandLow) * 0.25);
    max += w; got += st === 'PASS' ? w : near ? w * 0.5 : 0;
    rows.push(`${st.padEnd(5)} ${label.padEnd(32)} yours ${String(r2(v)).padEnd(9)} band ${t.bandLow}..${t.bandHigh}  (refs median ${t.median})`);
    if (st !== 'PASS') fixes.push(`${label}: ${st === 'LOW' ? low : high}`);
  }
  const score = Math.round(got / max * 100);
  console.log(rows.join('\n') + `\n\nSTYLE MATCH SCORE: ${score}/100 ` + (score >= 85 ? '(ship it, after the eye/ear review)' : score >= 70 ? '(close: fix the items below, re-render, re-grade)' : '(not there yet: fix the items below)'));
  if (fixes.length) console.log('FIXES:\n- ' + fixes.join('\n- '));
  fs.writeFileSync(path.join(tmp, 'compare.json'), JSON.stringify({ score, rows, fixes }, null, 1));
  process.exitCode = score >= 70 ? 0 : 2;
} else console.error('commands: build | compare');
