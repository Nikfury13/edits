#!/usr/bin/env node
// Mix voice + music (ducked under the voice) + sound effects into one track at YouTube loudness.
// Usage: node mix.mjs <cues.json> <out.wav>
// cues.json:
// { "duration": 15,
//   "voice": "renders/zelva/voice/voice.wav", "voiceAt": 0.2,
//   "music": { "file": "assets/music/western.mp3", "gain": -17, "start": 0, "fadeOut": 1.5 },
//   "sfx": [ { "file": "assets/sfx/whoosh.wav", "at": 1.5, "gain": -14 }, ... ],
//   "lufs": -14 }
// Rules baked in: voice is never lowered; music ducks under speech; SFX peaks sit well under the voice;
// nothing starts before 0.3 s or ends after duration - 0.4 s; the track fades in/out cleanly.
import './env.mjs';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const [cueFile, out] = process.argv.slice(2);
if (!cueFile || !out) { console.error('usage: node mix.mjs <cues.json> <out.wav>'); process.exit(1); }
const c = JSON.parse(fs.readFileSync(cueFile, 'utf8'));
const need = [c.voice, c.music?.file, ...(c.sfx || []).map(s => s.file)].filter(Boolean);
const gone = need.filter(f => !fs.existsSync(f));
if (gone.length) { console.error(`Missing audio file(s): ${gone.join(', ')}`); process.exit(1); }
if (!(+c.duration > 0)) { console.error('cues.json needs a "duration" in seconds.'); process.exit(1); }
const D = +c.duration;
const inputs = [], chains = [], labels = [];
const add = f => { inputs.push('-i', f); return inputs.length / 2 - 1; };
const ms = s => Math.max(0, Math.round(s * 1000));

if (c.voice) {
  const i = add(c.voice);
  chains.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms(c.voiceAt || 0)}:all=1,apad,atrim=0:${D},asplit=2[voice][vkey]`);
  labels.push('[voice]');
}
if (c.music?.file) {
  const i = add(c.music.file), m = c.music;
  chains.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=${m.start || 0},asetpts=PTS-STARTPTS,aloop=loop=-1:size=2e9,atrim=0:${D},volume=${m.gain ?? -17}dB,afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, D - (m.fadeOut ?? 1.5))}:d=${m.fadeOut ?? 1.5}[mraw]`);
  if (c.voice) { chains.push(`[mraw][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[music]`); labels.push('[music]'); }
  else labels.push('[mraw]');
} else if (c.voice) chains.push('[vkey]anullsink');

for (const [k, s] of (c.sfx || []).entries()) {
  const at = Math.min(Math.max(s.at, 0.3), D - 0.4);
  const i = add(s.file);
  chains.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${s.gain ?? -14}dB,adelay=${ms(at)}:all=1,apad,atrim=0:${D}[s${k}]`);
  labels.push(`[s${k}]`);
}
if (!labels.length) { console.error('nothing to mix'); process.exit(1); }
const lufs = c.lufs ?? -14;
chains.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,alimiter=limit=0.95,loudnorm=I=${lufs}:TP=-1.5:LRA=11,afade=t=out:st=${Math.max(0, D - 0.3)}:d=0.3,atrim=0:${D}[mix]`);
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', chains.join(';'), '-map', '[mix]', '-ar', '48000', '-ac', '2', out], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
console.log(`mixed ${labels.length} tracks into ${out} (${D}s, ${lufs} LUFS)`);
