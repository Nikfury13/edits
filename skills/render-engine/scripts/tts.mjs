#!/usr/bin/env node
// Free local narrator voice (Kokoro v1.0, runs on your computer, no API key, no account).
// Usage: node tts.mjs <script.json> <outDir> [--voice am_michael] [--wps 2.7] [--polish 1] [--align auto]
//        [--speed 1] [--gap 0.3] [--fast] [--no-split]
// script.json = [{ "id": "l01", "text": "Six men ride up to the farm." }, ...]   (one sentence or idea per line)
//
// v1.2 - what makes it sound like a person and not a robot (tested Dec 2026):
//  - ONE speed for the whole script. Changing speed line by line is what makes AI voices sound robotic.
//  - Long sentences are cut at commas into breaths (<= 14 words): Kokoro loses its rhythm on very long inputs.
//  - Pauses follow the punctuation (full stop 1.0, question 1.2, comma-ending 0.55, "..." 1.5) and the AVERAGE pause is
//    set by the style's pace (--wps), so a line that ends a thought gets room and a mid-thought line doesn't.
//  - The text the voice reads is cleaned first (%, $, km/h, "vs.", your own library/pronounce.json), captions keep your words.
//  - A broadcast-style polish chain (rumble, body, presence, de-ess, gentle compression, limiter): --polish 0 off, 1 default, 2 strong.
//  - Word times come from listening to the finished audio (free Whisper model, ~75 MB, once) and matching it to the script;
//    if that can't load, it falls back to syllable timing. --align off forces the fallback.
// Writes one WAV per line, voice.wav (all lines joined), timing.json, words.json ({w,t,e,line}) and words.js.
// Voices (Kokoro grades): af_heart (A, US female), af_bella (A-, US female), bf_emma (B-, UK female),
//   am_michael / am_puck / am_fenrir (C+, US male), bm_george / bm_fable (C, UK male).
//   Not sure which one you like? node voice-audition.mjs "your line" renders/voice-test   (plays every good voice on YOUR sentence)
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { prepText, splitLine, pauseWeight, polish, dur } from './voice-fx.mjs';
import { alignScript, transcribe, syllables } from './align.mjs';

const argv = process.argv.slice(2);
const opt = { _: [] };
const FLAGS = new Set(['fast', 'no-split']);
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); if (FLAGS.has(k)) opt[k] = true; else { opt[k] = argv[i + 1]; i++; } } else opt._.push(a); }
const [scriptFile, outDir] = opt._;
if (!scriptFile || !outDir) { console.error('usage: node tts.mjs <script.json> <outDir> [--voice am_michael] [--wps 2.7] [--polish 1] [--align auto|off] [--fast]'); process.exit(1); }

let KokoroTTS;
try { ({ KokoroTTS } = await import('kokoro-js')); }
catch { console.error('Kokoro is not installed. Run:  npm i kokoro-js  (in the MD-Style-Lab folder), then try again.'); process.exit(1); }

const lines = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
if (!Array.isArray(lines) || !lines.length || lines.some(l => !l || !l.id || !String(l.text || '').trim())) { console.error('script.json must be a list like [{"id":"l01","text":"First line."}, ...] with no empty lines.'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const voice = opt.voice || 'am_michael';
const target = opt.wps ? +opt.wps : null;
const polishStrength = opt.polish === undefined ? 1 : +opt.polish;
console.log(`Loading Kokoro (${opt.fast ? 'q8' : 'full quality'}). The first run downloads the model once.`);
let tts;
try { tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: opt.fast ? 'q8' : 'fp32', device: 'cpu' }); }
catch (e) {
  console.error(`Could not load the free voice model: ${String(e && e.message || e).slice(0, 200)}
The first run downloads it once from huggingface.co (about ${opt.fast ? '90' : '330'} MB). Check the internet connection (turn off VPN or firewall blocks for huggingface.co), make sure there is 1 GB free, then run this again.`);
  process.exit(1);
}

const nWords = t => t.split(/\s+/).filter(Boolean).length;
const raw = (id, k) => path.join(outDir, `_${id}_${k}_raw.wav`), part = (id, k) => path.join(outDir, `_${id}_${k}.wav`), clean = id => path.join(outDir, `${id}.wav`);
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse';
const BREATH = 0.13;   // pause between the pieces of one long sentence

function silenceFile(sec) {
  const f = path.join(outDir, `_gap_${Math.round(sec * 1000)}.wav`);
  if (!fs.existsSync(f)) spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(sec), '-ar', '48000', '-ac', '1', f]);
  return f;
}
function concat(files, out) {
  const list = path.join(outDir, `_list_${path.basename(out)}.txt`);
  fs.writeFileSync(list, files.map(f => `file '${path.resolve(f).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '48000', '-ac', '1', out], { stdio: 'inherit' });
  fs.rmSync(list, { force: true });
  if (r.status !== 0) { console.error('ffmpeg could not join the audio.'); process.exit(1); }
}

async function speakAll(speed) {
  let total = 0;
  for (const l of lines) {
    const pieces = opt['no-split'] ? [prepText(l.text)] : splitLine(prepText(l.text));
    const files = [];
    for (let k = 0; k < pieces.length; k++) {
      const audio = await tts.generate(pieces[k], { voice, speed });
      await audio.save(raw(l.id, k));
      spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', raw(l.id, k), '-af', TRIM, '-ar', '48000', '-ac', '1', part(l.id, k)]);
      fs.rmSync(raw(l.id, k), { force: true });
      if (k) files.push(silenceFile(BREATH));
      files.push(part(l.id, k));
    }
    if (files.length === 1) fs.copyFileSync(files[0], clean(l.id)); else concat(files, clean(l.id));
    for (let k = 0; k < pieces.length; k++) fs.rmSync(part(l.id, k), { force: true });
    l.seconds = dur(clean(l.id)); total += l.seconds;
  }
  return total;
}

const W = lines.reduce((s, l) => s + nWords(l.text), 0), n = lines.length;
const T = target ? W / target : null;                       // the length the style wants (words / pace)
const weights = lines.slice(0, -1).map(l => pauseWeight(l.text)), WSUM = weights.reduce((a, b) => a + b, 0) || 1;
const GMIN = 0.12, GMAX = 0.8;
let speed = +(opt.speed || 1), speech = await speakAll(speed);
if (T && n > 1 && speech + GMIN * WSUM > T * 1.03) {        // too slow even with short pauses: speed up once (max 1.15)
  speed = Math.min(1.15, speech / (T - GMIN * WSUM)); speech = await speakAll(speed);
}
let G = T && n > 1 ? Math.min(GMAX, Math.max(GMIN, (T - speech) / WSUM)) : 0.3;   // pause per unit of weight
if (T && n > 1 && G >= GMAX && speech + GMAX * WSUM < T * 0.97) {   // still too fast with long pauses: slow down a little (min 0.9)
  speed = Math.max(0.9, speech / (T - GMAX * WSUM)); speech = await speakAll(speed);
  G = Math.min(GMAX, Math.max(GMIN, (T - speech) / WSUM));
}
if (opt.gap) G = +opt.gap;
const gaps = weights.map(w => +(G * w).toFixed(3));

// join the lines with their own pauses, then polish the whole track
const seq = []; lines.forEach((l, i) => { seq.push(clean(l.id)); if (i < n - 1) seq.push(silenceFile(gaps[i])); });
const joined = path.join(outDir, '_joined.wav'); concat(seq, joined);
const voiceWav = path.join(outDir, 'voice.wav');
if (polishStrength > 0) { if (!polish(joined, voiceWav, polishStrength)) fs.copyFileSync(joined, voiceWav); } else fs.copyFileSync(joined, voiceWav);
fs.rmSync(joined, { force: true });
for (const f of fs.readdirSync(outDir)) if (f.startsWith('_gap_')) fs.rmSync(path.join(outDir, f), { force: true });

// line start times from the synthesis (exact), used as the fallback and as the check on the recogniser
let clock = 0; const lineStart = [];
lines.forEach((l, i) => { lineStart.push(clock); clock += l.seconds + (i < n - 1 ? gaps[i] : 0); });
const totalSeconds = +clock.toFixed(2);

let wordTimes = [], timing = [], alignMode = 'syllables';
if (opt.align !== 'off') {
  console.log('Listening to the finished audio to time every word (first run downloads a ~75 MB model)...');
  const heard = await transcribe(voiceWav);
  if (heard && heard.length) {
    const r = alignScript(lines, heard, { start: lineStart[0], end: totalSeconds });
    if (r.ratio >= 0.6) {
      // each line must start inside its own audio: keep a word inside its line's synthesis window (+/- 0.35 s)
      wordTimes = r.words.map(w => { const i = lines.findIndex(l => l.id === w.line), a = lineStart[i] - 0.35, b = lineStart[i] + lines[i].seconds + 0.35; return { ...w, t: +Math.min(Math.max(w.t, a), b).toFixed(3), e: +Math.min(Math.max(w.e, a), b + 0.2).toFixed(3) }; });
      alignMode = `speech recognition (${Math.round(r.ratio * 100)}% of words matched)`;
    } else console.log(`(word timing: only ${Math.round(r.ratio * 100)}% of the words were recognised; using syllable timing)`);
  }
}
if (!wordTimes.length) {
  for (const [i, l] of lines.entries()) {
    const ws = l.text.split(/\s+/).filter(Boolean), tot = ws.reduce((s, w) => s + syllables(w), 0); let c = 0;
    for (const w of ws) { const a = lineStart[i] + 0.03 + (c / tot) * (l.seconds - 0.06); c += syllables(w); wordTimes.push({ w, t: +a.toFixed(3), e: +(lineStart[i] + 0.03 + (c / tot) * (l.seconds - 0.06)).toFixed(3), line: l.id }); }
  }
}
for (const [i, l] of lines.entries()) { const ws = wordTimes.filter(x => x.line === l.id); timing.push({ id: l.id, text: l.text, words: ws.length, start: +lineStart[i].toFixed(3), seconds: +l.seconds.toFixed(3), firstWord: ws[0]?.t, lastWord: ws.at(-1)?.e, pauseAfter: gaps[i] ?? 0, file: clean(l.id) }); }
fs.writeFileSync(path.join(outDir, 'timing.json'), JSON.stringify({ voice, speed: +speed.toFixed(3), gap: +G.toFixed(3), pauses: gaps, polish: polishStrength, align: alignMode, totalSeconds, wps: +(W / totalSeconds).toFixed(2), lines: timing }, null, 2));
fs.writeFileSync(path.join(outDir, 'words.json'), JSON.stringify(wordTimes, null, 1));
// words.js: the same list for scenes (<script src="voice/words.js"></script> gives window.WORDS; fetch() can't read local files)
fs.writeFileSync(path.join(outDir, 'words.js'), 'window.WORDS = ' + JSON.stringify(wordTimes) + ';\n');
console.log(`voice.wav = ${totalSeconds}s, ${(W / totalSeconds).toFixed(2)} words/sec incl. pauses (target ${target ?? 'none'}), speed ${speed.toFixed(2)}, pauses ${gaps.length ? Math.min(...gaps).toFixed(2) + '-' + Math.max(...gaps).toFixed(2) : '0'}s, polish ${polishStrength}.`);
console.log(`Word timing: ${alignMode}. timing.json, words.json and words.js written (add <script src="voice/words.js"></script> to the scene and pass window.WORDS to captions()).`);
