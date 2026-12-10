#!/usr/bin/env node
// Pick the narrator by EAR, not by a table: reads YOUR sentence in many free voices, with the same polish tts.mjs uses.
// Usage: node voice-audition.mjs "<a sentence or two from your script>" <outDir> [--voices af_heart,am_michael,...] [--speed 1] [--polish 1]
// Writes <outDir>/<voice>.wav for each voice, <outDir>/all_voices.wav (every voice one after another, 1 s apart,
// in the order printed) and <outDir>/LISTEN.txt. Open them, pick the one you like, then use it with tts.mjs --voice <name>.
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { prepText, polish } from './voice-fx.mjs';

const argv = process.argv.slice(2), opt = { _: [] };
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[i + 1]; i++; } else opt._.push(argv[i]); }
const [text, outDir] = opt._;
if (!text || !outDir) { console.error('usage: node voice-audition.mjs "<sentence>" <outDir> [--voices a,b,c]'); process.exit(1); }
const DEFAULT = ['af_heart', 'af_bella', 'af_nicole', 'af_sarah', 'af_nova', 'am_michael', 'am_puck', 'am_fenrir', 'am_eric', 'bf_emma', 'bm_george', 'bm_fable', 'bm_daniel'];
const voices = opt.voices ? opt.voices.split(',').map(s => s.trim()).filter(Boolean) : DEFAULT;
let KokoroTTS;
try { ({ KokoroTTS } = await import('kokoro-js')); } catch { console.error('Kokoro is not installed. Run:  npm i kokoro-js'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
console.log('Loading Kokoro (the first run downloads the model once)...');
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
const done = [];
for (const v of voices) {
  try {
    const audio = await tts.generate(prepText(text), { voice: v, speed: +(opt.speed || 1) });
    const rawF = path.join(outDir, `_${v}_raw.wav`), out = path.join(outDir, `${v}.wav`);
    await audio.save(rawF);
    if (!polish(rawF, out, +(opt.polish ?? 1))) fs.copyFileSync(rawF, out);
    fs.rmSync(rawF, { force: true }); done.push(v); console.log('made ' + v);
  } catch (e) { console.log(`skipped ${v}: ${String(e && e.message || e).slice(0, 80)}`); }
}
if (!done.length) { console.error('No voice could be made.'); process.exit(1); }
const sil = path.join(outDir, '_s.wav'); spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '1', sil]);
const list = path.join(outDir, '_l.txt'); fs.writeFileSync(list, done.flatMap(v => [`file '${path.resolve(outDir, v + '.wav').replace(/\\/g, '/')}'`, `file '${path.resolve(sil).replace(/\\/g, '/')}'`]).join('\n'));
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '48000', '-ac', '1', path.join(outDir, 'all_voices.wav')]);
fs.rmSync(list, { force: true }); fs.rmSync(sil, { force: true });
fs.writeFileSync(path.join(outDir, 'LISTEN.txt'), `Voices in the order they play in all_voices.wav (1 second apart):\n${done.map((v, i) => `${i + 1}. ${v}`).join('\n')}\n\nPick one, then: node skills/render-engine/scripts/tts.mjs <script.json> <outDir> --voice <name>\n`);
console.log(`\nListen to ${path.join(outDir, 'all_voices.wav')} (order in LISTEN.txt) or open each <voice>.wav, then tell me the name you like.`);
