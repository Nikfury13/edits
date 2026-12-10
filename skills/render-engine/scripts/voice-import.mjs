// Use your OWN voiceover (your voice, ElevenLabs, anything) instead of the free voice.
// Usage: node voice-import.mjs <your-audio.mp3|wav|m4a> <script.json> <outDir> [--align auto|off] [--polish 0]
// script.json = [{ "id": "l01", "text": "First sentence." }, ...]  (the words in the audio, one sentence or idea per line)
// Writes the same files as tts.mjs (voice.wav, timing.json, words.json, words.js), so scenes, captions and QA work unchanged.
// v1.2: every word is timed by LISTENING to your audio (free Whisper model on this computer, ~75 MB once) and matching what it
// heard to your script, so captions land on the exact word even when the speaker rushes or stretches. If the model can't
// load, it falls back to the old way (lines found by the pauses, words spread by syllables).
// Your audio is never sped up or cut. --polish 1 adds the light broadcast clean-up chain (off by default for your own voice).
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { alignScript, transcribe, syllables as syl } from './align.mjs';
import { polish } from './voice-fx.mjs';
const argv = process.argv.slice(2), opt = { _: [] };
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[i + 1]; i++; } else opt._.push(argv[i]); }
const [audio, scriptFile, outDir] = opt._;
if (!audio || !scriptFile || !outDir) { console.error('usage: node voice-import.mjs <audio> <script.json> <outDir> [--align auto|off] [--polish 0|1|2]'); process.exit(1); }
if (!fs.existsSync(audio)) { console.error(`Audio file not found: ${audio}`); process.exit(1); }
const lines = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
if (!Array.isArray(lines) || !lines.length) { console.error('script.json must be a list like [{"id":"l01","text":"First line."}, ...]'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const wav = path.join(outDir, 'voice.wav');
const conv = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', audio, '-ar', '48000', '-ac', '1', wav], { stdio: 'inherit' });
if (conv.status !== 0) { console.error('Could not read the audio file.'); process.exit(1); }
if (+(opt.polish || 0) > 0) { const tmp = path.join(outDir, '_raw_import.wav'); fs.renameSync(wav, tmp); if (!polish(tmp, wav, +opt.polish)) fs.renameSync(tmp, wav); else fs.rmSync(tmp, { force: true }); }
const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], { encoding: 'utf8' }).stdout.trim();

// pauses in the audio
const sd = spawnSync('ffmpeg', ['-i', wav, '-af', 'silencedetect=noise=-35dB:d=0.18', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const starts = [...sd.matchAll(/silence_start: ([\d.]+)/g)].map(m => +m[1]);
const ends = [...sd.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
const sil = starts.map((s, i) => ({ s, e: ends[i] ?? dur })).filter(x => x.e > x.s);
const lead = sil.length && sil[0].s <= 0.05 ? sil.shift().e : 0;                     // silence at the very start
const tail = sil.length && sil.at(-1).e >= dur - 0.05 ? sil.pop().s : dur;           // silence at the very end

// the N-1 longest pauses become the line breaks (kept in time order)
const n = lines.length;
const breaks = [...sil].sort((a, b) => (b.e - b.s) - (a.e - a.s)).slice(0, n - 1).sort((a, b) => a.s - b.s);
const lineSyl = lines.map(l => l.text.split(/\s+/).filter(Boolean).reduce((s, w) => s + syl(w), 0));

// 1) best: listen to the audio and time every word
let heardAligned = null;
if (opt.align !== 'off') {
  console.log('Listening to your audio to time every word (first run downloads a ~75 MB model)...');
  const heard = await transcribe(wav);
  if (heard && heard.length) {
    const r = alignScript(lines, heard, { start: lead, end: tail });
    if (r.ratio >= 0.6) heardAligned = r;
    else console.log(`WARNING: only ${Math.round(r.ratio * 100)}% of the words in script.json were found in the audio. script.json must hold the exact words that are spoken (one line per sentence). Using the pause-based timing instead.`);
  }
}
let spans;
if (heardAligned) {
  const wt = heardAligned.words, byLine = heardAligned.lines;
  const timing = byLine.map(l => ({ id: l.id, text: l.text, words: l.words, start: +l.start.toFixed(3), seconds: +l.seconds.toFixed(3), file: 'voice.wav' }));
  const W = wt.length, first = byLine[0].start, last = byLine.at(-1).end, totalSeconds = +(last - first).toFixed(2);
  const gaps = byLine.slice(1).map((l, i) => l.start - byLine[i].end).filter(g => g > 0);
  fs.writeFileSync(path.join(outDir, 'timing.json'), JSON.stringify({ voice: 'imported', speed: 1, gap: +(gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length)).toFixed(3), totalSeconds, wps: +(W / Math.max(0.1, last - first)).toFixed(2), align: `speech recognition (${Math.round(heardAligned.ratio * 100)}% of words matched)`, lines: timing }, null, 2));
  fs.writeFileSync(path.join(outDir, 'words.json'), JSON.stringify(wt, null, 1));
  fs.writeFileSync(path.join(outDir, 'words.js'), 'window.WORDS = ' + JSON.stringify(wt) + ';\n');
  console.log(`Imported ${path.basename(audio)}: ${dur.toFixed(2)}s, speech ${first.toFixed(2)}-${last.toFixed(2)}s, ${n} lines, ${(W / (last - first)).toFixed(2)} words/sec, every word timed by listening.`);
  console.log('voice.wav, timing.json, words.json and words.js written: build the scene to this timing (the voice decides the cuts).');
  process.exit(0);
}
// 2) fallback: lines found by the pauses in the audio, words spread by syllables
if (breaks.length === n - 1) {
  spans = lines.map((_, i) => [i === 0 ? lead : breaks[i - 1].e, i === n - 1 ? tail : breaks[i].s]);
} else {   // not enough pauses: share the speech time by syllables
  const all = lineSyl.reduce((a, b) => a + b, 0); let t = lead;
  spans = lineSyl.map(s => { const a = t; t += (tail - lead) * s / all; return [a, t]; });
  console.log(`Note: found ${breaks.length} pauses for ${n} lines; line times are estimated from syllables.`);
}

const wordTimes = [], timing = []; let W = 0;
lines.forEach((l, i) => {
  const [a, b] = spans[i], ws = l.text.split(/\s+/).filter(Boolean), total = lineSyl[i]; let c = 0; W += ws.length;
  for (const w of ws) { wordTimes.push({ w, t: +(a + 0.03 + (c / total) * (b - a - 0.06)).toFixed(3), line: l.id }); c += syl(w); }
  timing.push({ id: l.id, text: l.text, words: ws.length, start: +a.toFixed(3), seconds: +(b - a).toFixed(3), file: 'voice.wav' });
});
const totalSeconds = +(tail - lead).toFixed(2);
const gap = n > 1 ? +((breaks.reduce((s, x) => s + (x.e - x.s), 0)) / Math.max(1, breaks.length)).toFixed(3) : 0;
fs.writeFileSync(path.join(outDir, 'timing.json'), JSON.stringify({ voice: 'imported', speed: 1, gap, totalSeconds, wps: +(W / totalSeconds).toFixed(2), lines: timing }, null, 2));
fs.writeFileSync(path.join(outDir, 'words.json'), JSON.stringify(wordTimes, null, 1));
fs.writeFileSync(path.join(outDir, 'words.js'), 'window.WORDS = ' + JSON.stringify(wordTimes) + ';\n');
console.log(`Imported ${path.basename(audio)}: ${dur.toFixed(2)}s, speech ${lead.toFixed(2)}-${tail.toFixed(2)}s, ${n} lines, ${(W / totalSeconds).toFixed(2)} words/sec.`);
console.log('voice.wav, timing.json, words.json and words.js written: build the scene to this timing (the voice decides the cuts).');
