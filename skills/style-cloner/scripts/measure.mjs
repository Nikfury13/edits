#!/usr/bin/env node
// Measure a reference video so the style file is built on numbers, not guesses.
// Usage: node measure.mjs refs/zelva            (every video in the folder; output goes to refs/zelva/measure)
//        node measure.mjs refs/zelva/a.mp4 refs/zelva/b.mp4 --out refs/zelva/measure [--subs a.en.vtt] [--threshold 0.2] [--max 120 | --full 1]
// Writes: <out>/measure.json, <out>/measure.md, <out>/<name>_shots.jpg (one frame per shot),
//   <refs>/stills/<name>_NN_<t>.jpg (every shot as its own reference still) and <refs>/transcripts/<name>.txt (from the subtitles).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { probe, detectCuts, shotStats, palette, loudness, paceFromSubs, contactSheet, captionStats, motionProfile, args } from './lib.mjs';
import { transcribe } from '../../render-engine/scripts/align.mjs';

const a = args();
if (!a._.length) { console.error('usage: node measure.mjs refs/<style> [--out refs/<style>/measure] [--subs file.vtt] [--threshold 0.2] [--max 120 | --full 1]'); process.exit(1); }

// Inputs: a folder (every video in it), files, or a *.mp4 pattern. PowerShell does not expand * for node, so it is done here.
const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi)$/i;
const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const files = [];
for (const arg of a._) {
  if (isDir(arg)) {
    fs.readdirSync(arg).filter(f => VIDEO.test(f) && !f.startsWith('.')).sort().forEach(f => files.push(path.join(arg, f)));
  } else if (arg.includes('*')) {
    const dir = path.dirname(arg);
    const re = new RegExp('^' + path.basename(arg).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
    if (isDir(dir)) fs.readdirSync(dir).filter(f => re.test(f) && VIDEO.test(f)).sort().forEach(f => files.push(path.join(dir, f)));
  } else if (fs.existsSync(arg)) files.push(arg);
  else console.log(`skipped: ${arg} (not found)`);
}
if (!files.length) {
  console.error(`No videos found in: ${a._.join(' ')}\nPut 2-3 video files (mp4, mov, webm or mkv) into that folder and run this again.`);
  process.exit(1);
}
const refRoot = isDir(a._[0]) ? a._[0] : path.dirname(files[0]);
const out = a.out || path.join(refRoot, 'measure');
fs.mkdirSync(out, { recursive: true });
const thr = +(a.threshold || 0.2);
// Long references: measure the first 2 minutes only (same style, a fraction of the time). --full 1 measures everything.
const MAX = a.full ? 0 : +(a.max || 120);
const results = [];

for (const src of files) {
  let info0;
  try { info0 = probe(src); } catch (e) { console.log(`skipped: ${path.basename(src)} (${e.message})`); continue; }
  if (!info0.duration || !info0.width) { console.log(`skipped: ${path.basename(src)} (not a readable video)`); continue; }
  let file = src;
  if (MAX && info0.duration > MAX + 30) {
    const cut = path.join(out, path.basename(src).replace(/\.[^.]+$/, '') + `_first${MAX}s.mp4`);
    if (!fs.existsSync(cut)) spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-t', String(MAX), '-c', 'copy', cut]);
    if (fs.existsSync(cut) && fs.statSync(cut).size > 0) { file = cut; console.log(`${path.basename(src)}: ${Math.round(info0.duration)}s long, measuring the first ${MAX}s`); }
  }
  const name = path.basename(src).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40);
  const info = file === src ? info0 : probe(file);
  const cuts = detectCuts(file, thr);
  const st = shotStats(cuts, info.duration);
  const mids = st.edges.slice(1).map((t, i) => (st.edges[i] + t) / 2).slice(0, 48);
  const sheet = contactSheet(file, mids, path.join(out, `${name}_shots.jpg`), info.height > info.width ? 6 : 4);
  // the reference folder: one still per shot (up to 60) + a plain transcript, for the style file and the critic
  const refDir = a.out ? path.dirname(path.resolve(out)) : path.resolve(refRoot), stillDir = path.join(refDir, 'stills');
  fs.mkdirSync(stillDir, { recursive: true });
  const allMids = st.edges.slice(1).map((t, i) => (st.edges[i] + t) / 2).slice(0, 60);
  allMids.forEach((t, i) => spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(2), '-i', file, '-frames:v', '1', '-vf', "scale='min(1280,iw)':-2", '-q:v', '3',
    path.join(stillDir, `${name}_${String(i + 1).padStart(2, '0')}_${t.toFixed(1)}s.jpg`)]));
  const base = path.basename(src).replace(/\.[^.]+$/, '');
  const vtt = fs.readdirSync(path.dirname(src)).find(f => f.startsWith(base) && f.endsWith('.vtt'));
  if (vtt) {
    const seen = new Set(), txt = [];
    for (const raw of fs.readFileSync(path.join(path.dirname(src), vtt), 'utf8').split(/\r?\n/)) {
      const l = raw.replace(/<[^>]+>/g, '').trim();
      if (!l || l === 'WEBVTT' || /-->/.test(l) || /^(Kind|Language):/.test(l) || /^\d+$/.test(l) || seen.has(l)) continue;
      seen.add(l); txt.push(l);
    }
    fs.mkdirSync(path.join(refDir, 'transcripts'), { recursive: true });
    fs.writeFileSync(path.join(refDir, 'transcripts', `${name}.txt`), txt.join('\n') + '\n');
  }
  let subs = a.subs && results.length === 0 ? paceFromSubs(a.subs) : null;
  // v1.2: caption position + cadence and motion energy (styles with few hard cuts are paced by their captions, not by cuts)
  const cap = captionStats(file), motion = motionProfile(file);
  // v1.2: no subtitle file? listen to the narrator (free Whisper on this computer) for the transcript and the real pace
  let heard = null;
  if (info.hasAudio && !a['no-listen']) {
    console.log(`${path.basename(src)}: listening to the narrator for the transcript and pace (first run downloads a ~75 MB model)...`);
    heard = await transcribe(file, { seconds: MAX || 0 });
    if (heard && heard.length > 5) {
      const sp = heard.at(-1).e - heard[0].t, txt = heard.map(h => h.w).join(' ');
      if (!subs) subs = { words: heard.length, speechSeconds: +sp.toFixed(1), wps: sp ? +(heard.length / sp).toFixed(2) : null, source: 'heard' };
      if (!vtt) { fs.mkdirSync(path.join(refDir, 'transcripts'), { recursive: true }); fs.writeFileSync(path.join(refDir, 'transcripts', `${name}.txt`), txt.replace(/([.?!])\s/g, '$1\n') + '\n'); }
    }
  }
  const r = { file: src, measured: file === src ? 'full video' : `first ${MAX}s`, ...info, aspect: info.height > info.width ? '9:16 vertical' : '16:9 horizontal',
    cuts, shot: { count: st.shots, mean: st.mean, median: st.median, shortest: st.shortest, longest: st.longest },
    cutsPerMinute: +(st.shots / (info.duration / 60)).toFixed(1),
    captions: cap, motion: { mean: motion.mean, steadiness: motion.steadiness }, palette: palette(file), loudnessLUFS: info.hasAudio ? loudness(file) : null, pace: subs, sheet };
  results.push(r);
  console.log(`${name}: ${info.duration}s ${info.width}x${info.height} | ${st.shots} shots, mean ${st.mean}s, median ${st.median}s | palette ${r.palette.join(' ')}${subs ? ` | ${subs.wps} words/sec` : ''} | ${cap.found ? `captions at ${(cap.centerY * 100).toFixed(0)}% height, new chunk every ${cap.medianChunkSeconds}s` : 'no captions found'}`);
}

if (!results.length) { console.error('None of the files could be read as video. Re-export them as normal MP4 files and try again.'); process.exit(1); }
const avg = k => +(results.reduce((s, r) => s + r.shot[k], 0) / results.length).toFixed(2);
const summary = { references: results.length, meanShotSeconds: avg('mean'), medianShotSeconds: avg('median'),
  targetShotRange: [+(avg('median') * 0.8).toFixed(2), +(avg('mean') * 1.2).toFixed(2)],
  wordsPerSecond: results.find(r => r.pace)?.pace?.wps ?? null };
// Pace mode: cut-based (shot length is the rhythm) or continuous (few hard cuts: the camera/animation never stops and the
// captions set the beat). A continuous style measured by shot length looks like "5-10 s per shot", which is wrong.
const capRes = results.filter(r => r.captions?.found);
const beat = capRes.length ? +(capRes.reduce((s, r) => s + r.captions.medianChunkSeconds, 0) / capRes.length).toFixed(2) : null;
const cutsMin = +(results.reduce((s, r) => s + r.cutsPerMinute, 0) / results.length).toFixed(1);
summary.cutsPerMinute = cutsMin;
summary.paceMode = (cutsMin < 18 && (!beat || summary.meanShotSeconds > beat * 2)) ? 'continuous' : 'cut-based';
if (beat) summary.captionBeatSeconds = beat;
if (capRes.length) summary.captions = { centerY: +(capRes.reduce((s, r) => s + r.captions.centerY, 0) / capRes.length).toFixed(3), heightPx1080: Math.round(capRes.reduce((s, r) => s + r.captions.heightPx1080, 0) / capRes.length), onScreen: +(capRes.reduce((s, r) => s + r.captions.onScreen, 0) / capRes.length).toFixed(2), foundIn: `${capRes.length}/${results.length} videos` };
const aspect0 = results[0].aspect.startsWith('9:16') ? '9:16' : '16:9';
const lufsList = results.map(r => r.loudnessLUFS).filter(x => x !== null && x !== undefined).sort((x, y) => x - y);
if (lufsList.length) summary.loudnessLUFS = lufsList[Math.floor(lufsList.length / 2)];
summary.suggestedTargets = `TARGETS: ${summary.paceMode === 'continuous' && beat ? `pace=continuous beat=${beat}` : `shot=${summary.meanShotSeconds}${beat ? ` beat=${beat}` : ''}`} wps=${summary.wordsPerSecond ?? '?'}${summary.captions ? ` capY=${summary.captions.centerY}` : ''}${summary.loudnessLUFS !== undefined ? ` lufs=${summary.loudnessLUFS}` : ''} aspect=${aspect0}`;
fs.writeFileSync(path.join(out, 'measure.json'), JSON.stringify({ summary, results }, null, 2));

const md = [`# Measured targets (${new Date().toISOString().slice(0, 10)})`, '',
  `- References: ${results.length}`,
  `- Shot length: mean ${summary.meanShotSeconds}s, median ${summary.medianShotSeconds}s, so aim for ${summary.targetShotRange[0]}-${summary.targetShotRange[1]}s per shot`,
  `- Voice pace: ${summary.wordsPerSecond ? summary.wordsPerSecond + ' words/sec' : 'not measured (the listening model was not available; pass --subs <file.vtt>)'}`,
  `- **Pace mode: ${summary.paceMode}** (${cutsMin} cuts/min).${summary.paceMode === 'continuous' ? ' Few hard cuts: the picture keeps moving and morphing, so DO NOT build this style from shot length. Pace it by the caption beat and by animation beats (something new happens on every caption chunk).' : ''}`,
  beat ? `- Caption beat: a new caption chunk every ${beat}s${summary.captions ? `; captions sit at ${(summary.captions.centerY * 100).toFixed(0)}% of the frame height, about ${summary.captions.heightPx1080}px tall at 1920 high, on screen ${(summary.captions.onScreen * 100).toFixed(0)}% of the time (found in ${summary.captions.foundIn})` : ''}` : '- Captions: none found by the pixel detector (look at the frames yourself).',
  `- Suggested TARGETS line for the style file: \`${summary.suggestedTargets}\``, '',
  ...results.map(r => `## ${path.basename(r.file)}\n- ${r.duration}s measured (${r.measured}), ${r.width}x${r.height} (${r.aspect}), ${r.fps} fps\n- ${r.shot.count} shots, ${r.cutsPerMinute}/min, mean ${r.shot.mean}s, shortest ${r.shot.shortest}s, longest ${r.shot.longest}s\n- Cut times: ${r.cuts.join(', ')}\n- Palette: ${r.palette.join(', ')}\n- Loudness: ${r.loudnessLUFS ?? 'n/a'} LUFS\n- Captions: ${r.captions?.found ? `centre ${(r.captions.centerY * 100).toFixed(0)}% height, ${r.captions.chunks} chunks, median ${r.captions.medianChunkSeconds}s, chunk times ${r.captions.changes.join(', ')}` : r.captions?.reason ?? 'n/a'}\n- Motion energy: mean ${r.motion.mean}, steadiness ${r.motion.steadiness} (1 = constant motion, 0 = bursts at cuts)\n- Shot sheet: ${path.basename(r.sheet)} (look at it)`)].join('\n');
fs.writeFileSync(path.join(out, 'measure.md'), md + '\n');
console.log(`\nWrote ${path.join(out, 'measure.md')} and measure.json. Open the *_shots.jpg sheets and look at every shot.`);
