#!/usr/bin/env node
// Original background music, made from math on your own computer. Free, no account, no copyright claims.
// Usage: node music.mjs <mood> <seconds> <out.wav> [--seed 7] [--bpm 100]
// Moods: curious (Vox explainers), whimsy (Rick's stories), mystery (Zack D. object stories),
//        tension (Fern documentaries), epic (big reveals). Every seed gives a different melody.
// For full uploads you can also use the free YouTube Audio Library (studio.youtube.com > Audio Library).
import fs from 'node:fs';

const [mood = 'curious', secArg = '20', out = 'music.wav'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const flag = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const SR = 44100, DUR = +secArg, N = Math.ceil(SR * DUR);
let seed = flag('seed', 7);
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const L = new Float32Array(N), R = new Float32Array(N);
const midi = m => 440 * Math.pow(2, (m - 69) / 12);

// --- instruments --------------------------------------------------------------
function pluck(t0, note, vel = 0.5, decay = 0.996, pan = 0, bright = 0.5) {   // Karplus-Strong string
  const f = midi(note), p = Math.max(2, Math.round(SR / f)), buf = new Float32Array(p);
  for (let i = 0; i < p; i++) buf[i] = (rnd() * 2 - 1) * vel;
  const s0 = Math.floor(t0 * SR), len = Math.min(N - s0, SR * 3);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const j = i % p, v = buf[j];
    const nv = decay * (bright * v + (1 - bright) * 0.5 * (v + buf[(j + 1) % p]));
    buf[j] = nv; last = v;
    L[s0 + i] += last * (1 - pan) * 0.5; R[s0 + i] += last * (1 + pan) * 0.5;
  }
}
function pad(t0, t1, notes, vol = 0.05, cutoff = 900) {   // soft detuned chord with slow swell
  const s0 = Math.floor(t0 * SR), s1 = Math.min(N, Math.floor(t1 * SR)), att = 1.2 * SR, rel = 1.5 * SR;
  const osc = notes.flatMap(n => [-6, 0, 6].map(c => ({ f: midi(n) * Math.pow(2, c / 1200), ph: rnd() * 6.28 })));
  let lpL = 0, lpR = 0; const a = 1 - Math.exp(-2 * Math.PI * cutoff / SR);
  for (let i = s0; i < Math.min(N, s1 + rel); i++) {
    const k = i - s0, env = Math.min(1, k / att) * (i > s1 ? Math.max(0, 1 - (i - s1) / rel) : 1);
    let vl = 0, vr = 0;
    osc.forEach((o, j) => { const ph = o.ph + 2 * Math.PI * o.f * i / SR; const tri = (2 / Math.PI) * Math.asin(Math.sin(ph)); if (j % 2) vl += tri; else vr += tri; });
    lpL += a * (vl - lpL); lpR += a * (vr - lpR);
    L[i] += lpL * env * vol / osc.length * 2; R[i] += lpR * env * vol / osc.length * 2;
  }
}
function sub(t0, t1, note, vol = 0.12) {   // sine bass with soft attack
  const s0 = Math.floor(t0 * SR), s1 = Math.min(N, Math.floor(t1 * SR)), f = midi(note);
  for (let i = s0; i < s1; i++) { const k = (i - s0) / SR, env = Math.min(1, k / 0.05) * Math.min(1, (s1 - i) / (0.08 * SR)); const v = Math.sin(2 * Math.PI * f * k) * env * vol; L[i] += v; R[i] += v; }
}
function thump(t0, vol = 0.35) {   // soft low heartbeat / kick
  const s0 = Math.floor(t0 * SR);
  for (let i = 0; i < 0.35 * SR && s0 + i < N; i++) { const k = i / SR, f = 55 + 60 * Math.exp(-k * 30); const v = Math.sin(2 * Math.PI * f * k) * Math.exp(-k * 9) * vol; L[s0 + i] += v; R[s0 + i] += v; }
}
function tick(t0, vol = 0.05, pan = 0) {   // clock / hi-hat tick
  const s0 = Math.floor(t0 * SR);
  let hp = 0, prev = 0;
  for (let i = 0; i < 0.04 * SR && s0 + i < N; i++) { const n = rnd() * 2 - 1; hp = 0.9 * (hp + n - prev); prev = n; const v = hp * Math.exp(-i / SR * 120) * vol; L[s0 + i] += v * (1 - pan); R[s0 + i] += v * (1 + pan); }
}
function air(t0, t1, vol = 0.02) {   // filtered noise swell (wind / riser)
  const s0 = Math.floor(t0 * SR), s1 = Math.min(N, Math.floor(t1 * SR)); let lp = 0;
  for (let i = s0; i < s1; i++) { const k = (i - s0) / (s1 - s0); lp += 0.02 * ((rnd() * 2 - 1) - lp); const v = lp * vol * 8 * Math.sin(Math.PI * k); L[i] += v; R[i] -= v * 0.8; }
}

// --- moods ------------------------------------------------------------------------
const bpm = flag('bpm', { curious: 96, whimsy: 118, mystery: 80, tension: 70, epic: 90 }[mood] || 96), beat = 60 / bpm;
const pick = a => a[Math.floor(rnd() * a.length)];
const prog = {
  curious: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]],        // Cmaj7 Am7 Fmaj7 G
  whimsy: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
  mystery: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],                         // Am F G Em
  tension: [[45, 48, 52], [45, 48, 53], [44, 48, 51], [45, 48, 52]],
  epic: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
}[mood] || [[60, 64, 67]];
const bar = beat * 4;
for (let b = 0, t = 0; t < DUR; b++, t += bar) {
  const ch = prog[b % prog.length];
  if (mood === 'curious') {
    pad(t, t + bar, ch.map(n => n - 12), 0.05, 700);
    for (let s = 0; s < 8; s++) if (s % 2 === 0 || rnd() < 0.35) pluck(t + s * beat / 2, pick(ch) + 12 * (rnd() < 0.3), 0.32, 0.995, rnd() - 0.5, 0.45);
    sub(t, t + beat * 1.8, ch[0] - 24, 0.08); sub(t + beat * 2, t + beat * 3.8, ch[0] - 24, 0.06);
  } else if (mood === 'whimsy') {
    const pat = [0, 2, 1, 2, 0, 2, 1, 2];
    pat.forEach((p, s) => pluck(t + s * beat / 2, ch[p] + (s === 0 ? -12 : 0), 0.38, 0.985, s % 2 ? 0.4 : -0.4, 0.3));
    if (rnd() < 0.6) pluck(t + 3.5 * beat, ch[2] + 12, 0.25, 0.99, 0.2, 0.4);
    pad(t, t + bar, ch, 0.025, 1200); sub(t, t + beat * 0.9, ch[0] - 24, 0.12); sub(t + beat * 2, t + beat * 2.9, ch[0] - 19, 0.1);
  } else if (mood === 'mystery') {
    pad(t, t + bar, ch.map(n => n - 12), 0.06, 600);
    for (let s = 0; s < 4; s++) tick(t + s * beat, 0.03, 0.3);
    if (b % 2 === 0) pluck(t + beat * 2, ch[2] + 12, 0.2, 0.997, 0.3, 0.6);
    sub(t, t + bar, ch[0] - 24, 0.07);
  } else if (mood === 'tension') {
    pad(t, t + bar, ch, 0.07, 400);
    thump(t, 0.3); thump(t + beat * 0.45, 0.18);
    for (let s = 0; s < 8; s++) tick(t + s * beat / 2, 0.015, s % 2 ? 0.5 : -0.5);
    if (b % 2 === 1) air(t, t + bar, 0.012);
  } else {
    pad(t, t + bar, ch, 0.06, 1500); thump(t, 0.35); thump(t + beat * 2, 0.3);
    for (let s = 0; s < 8; s++) pluck(t + s * beat / 2, ch[s % 3] + 12, 0.22, 0.99, s % 2 ? .3 : -.3, .5);
  }
}

// --- simple room reverb + fades + normalise ---------------------------------------------
const combs = [1557, 1617, 1491, 1422].map(d => ({ d, buf: new Float32Array(d), i: 0 }));
for (let i = 0; i < N; i++) {
  const x = (L[i] + R[i]) * 0.5; let y = 0;
  for (const c of combs) { const o = c.buf[c.i]; c.buf[c.i] = x + o * 0.78; c.i = (c.i + 1) % c.d; y += o; }
  L[i] += y * 0.06; R[i] += y * 0.06;
}
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.7 / (peak || 1), fade = Math.min(1.5, DUR / 6) * SR;
const pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const env = Math.min(1, i / (0.3 * SR), (N - i) / fade);
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * env)) * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * env)) * 32767), 46 + i * 4);
}
fs.writeFileSync(out, pcm);
console.log(`${out}: ${mood}, ${DUR}s, ${bpm} bpm (original, free to use)`);
