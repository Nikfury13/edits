#!/usr/bin/env node
// SFX FORGE: builds original, layered, studio-grade sound effects from maths (no samples, no downloads, nothing copied).
// Every sound is a recipe (a JSON "spec": layers of noise / oscillators / resonant partials / grains, each with envelopes,
// filter sweeps, wobble, saturation, then a reverb tail, width and a limiter). Recipes take a few physical knobs
// (size, hardness, brightness, wetness, material, distance, energy), so ONE recipe gives wind, mud, rope, glass, metal, wood, cloth...
//
//   node forge.mjs list                                          archetypes, materials and knobs
//   node forge.mjs make <archetype> out.wav [--size .5 --hard .5 --bright .5 --wet .3 --energy .5 --material wood --dur .8 --distance .2 --seed 1 --variants 3]
//   node forge.mjs spec spec.json out.wav                        render a hand-written recipe
//   node forge.mjs brief brief.json outDir                       build every sound a video needs (writes wavs + manifest.json)
//   node forge.mjs match hear.json <t> <archetype> out.wav [--iters 80]   tune an archetype until its measured character
//                                                                 (attack, decay, brightness, noisiness, wobble, bands) matches ONE reference event, from scratch
//   node forge.mjs audit file.wav                                clipping, DC, clicks, length, features
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { writeWav, decodeAudio, stft, featuresFromMag, archetypeGuess, args, clamp, r2, r3, db } from './dsp.mjs';

export const SR = 48000;
const rngOf = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// piecewise curve: number | [[t,v],[t,v,exp],...]; exp>1 slow start, <1 fast start
export function curve(p) {
  if (typeof p === 'number') return () => p;
  if (!p) return () => 0;
  return t => {
    if (t <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const [t0, v0] = p[i - 1], [t1, v1, e = 1] = p[i]; const u = Math.pow(clamp((t - t0) / (t1 - t0 || 1e-9), 0, 1), e); return v0 + (v1 - v0) * u; }
    return p[p.length - 1][1];
  };
}
const noiseGen = (color, rnd) => {
  if (color === 'brown') { let y = 0; return () => (y = clamp(y + (rnd() * 2 - 1) * 0.06, -1.5, 1.5)) * 1.8; }
  if (color === 'pink') { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; return () => { const w = rnd() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; const o = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926; return o * 0.18; }; }
  return () => rnd() * 2 - 1;
};
// resonant biquad with automatable frequency
function biquad(type) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2, lastF = -1, lastQ = -1;
  return (x, f, q) => {
    if (f !== lastF || q !== lastQ) {
      f = clamp(f, 20, SR * 0.45); const w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w); let a0;
      if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
      a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; lastF = f; lastQ = q;
    }
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
const sat = (x, d) => (d > 0 ? Math.tanh(x * (1 + d * 6)) / Math.tanh(1 + d * 6) : x);
const dbl = g => Math.pow(10, (g || 0) / 20);

function renderLayer(L, total, rnd, jit) {
  const start = L.start || 0, dur = Math.min(L.dur ?? (total - start), total - start), n = Math.max(1, Math.round(dur * SR)), out = new Float32Array(n);
  const amp = curve(L.amp ?? [[0, 1], [dur, 0]]), fr = curve(L.freq), gain = dbl(L.gain) * (1 + (rnd() - 0.5) * 0.12 * jit);
  const fl = L.filter, ff = fl ? curve(fl.freq) : null, fq = fl ? curve(fl.q ?? 0.8) : null, bq = fl ? biquad(fl.type || 'lp') : null;
  const bq2 = fl && fl.order === 2 ? biquad(fl.type || 'lp') : null;
  const lfo = L.lfo, lph = rnd() * 6.28; let lr = 0, lt = 0, lv = rnd();
  let ph = 0;
  const gen = L.src === 'noise' ? noiseGen(L.color || 'white', rnd) : null;
  const detune = 1 + (rnd() - 0.5) * 0.05 * jit;
  // modal / grains pre-computation
  const modes = L.src === 'modal' ? L.freqs.map((f, i) => ({ f: f * detune * (1 + (rnd() - 0.5) * 0.01 * jit), d: (L.decays[i] ?? L.decays[L.decays.length - 1]) * (1 + (rnd() - 0.5) * 0.1 * jit), g: (L.gains?.[i] ?? 1 / (1 + i)), p: rnd() * 6.28 })) : null;
  const grains = [];
  if (L.src === 'grains') {
    const dens = curve(L.density), g = L.grain || {}; let t = 0;
    while (t < dur) { const d = dens(t); if (d <= 0.01) { t += 0.02; continue; } t += -Math.log(1 - rnd()) / d; if (t < dur) grains.push({ t, f: lerpR(g.freq || [1500, 4000], rnd()), d: lerpR(g.dur || [0.004, 0.02], rnd()), a: 0.3 + 0.7 * rnd() * rnd(), tone: g.tone ?? 0.6 }); }
  }
  for (let i = 0; i < n; i++) {
    const t = i / SR; let v = 0;
    if (L.src === 'noise') v = gen();
    else if (L.src === 'osc') {
      const f = fr(t) * detune; ph += 2 * Math.PI * f / SR; const w = L.wave || 'sine';
      let p = ph; if (L.fm) p += L.fm.index * Math.sin(ph * L.fm.ratio);
      v = w === 'sine' ? Math.sin(p) : w === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(p)) : w === 'saw' ? 2 * ((p / (2 * Math.PI)) % 1) - 1 : Math.sign(Math.sin(p));
    } else if (L.src === 'modal') { for (const m of modes) v += m.g * Math.exp(-t / m.d) * Math.sin(2 * Math.PI * m.f * t + m.p); }
    if (bq) { const f = ff(t); v = bq(v, f, fq(t)); if (bq2) v = bq2(v, f, fq(t)); if (fl.type === 'bp') v *= 2.2; }
    let a = amp(t);
    if (lfo) { const rate = typeof lfo.rate === 'number' ? lfo.rate : curve(lfo.rate)(t); lt += rate / SR; if (lfo.shape === 'rand') { if (lt >= 1) { lt -= 1; lr = lv; lv = rnd(); } const u = lt; a *= 1 - lfo.depth + lfo.depth * (lr + (lv - lr) * (u * u * (3 - 2 * u))); } else a *= 1 - lfo.depth + lfo.depth * (0.5 + 0.5 * Math.sin(2 * Math.PI * lt + lph)); }
    out[i] = sat(v * a, L.sat || 0) * gain;
  }
  if (L.src === 'grains') for (const g of grains) { const s0 = Math.floor(g.t * SR), len = Math.floor(g.d * SR), ng = noiseGen('white', rnd); for (let j = 0; j < len && s0 + j < n; j++) { const e = Math.exp(-5 * j / len); out[s0 + j] += (g.tone * Math.sin(2 * Math.PI * g.f * j / SR) + (1 - g.tone) * ng()) * e * g.a * gain * amp(g.t); } }
  return { start: Math.round(start * SR), data: out };
}
const lerpR = ([a, b], u) => a + (b - a) * u;

function reverb(L, R, t60, mix, lpHz) {
  if (!(mix > 0) || !(t60 > 0)) return;
  const sc = SR / 44100, mk = (ds) => ds.map(d => ({ buf: new Float32Array(Math.round(d * sc)), i: 0, lp: 0 }));
  const combs = [mk([1557, 1617, 1491, 1422]), mk([1580, 1640, 1514, 1445])], aps = [mk([225, 556]), mk([241, 579])];
  const k = Math.exp(-2 * Math.PI * lpHz / SR), chans = [L, R], dry = [Float32Array.from(L), Float32Array.from(R)], tail = Math.round(t60 * SR);
  for (let c = 0; c < 2; c++) {
    const x = dry[c], y = chans[c], cs = combs[c], as = aps[c];
    for (let i = 0; i < y.length; i++) {
      const xin = x[i] * 0.2; let s = 0;
      for (const cb of cs) { const o = cb.buf[cb.i], g = Math.pow(10, -3 * cb.buf.length / SR / t60); cb.lp = o * (1 - k) + cb.lp * k; cb.buf[cb.i] = xin + cb.lp * g; cb.i = (cb.i + 1) % cb.buf.length; s += o; }
      for (const ap of as) { const o = ap.buf[ap.i], v = s + o * 0.5; ap.buf[ap.i] = v; s = o - v * 0.5; ap.i = (ap.i + 1) % ap.buf.length; }
      y[i] = x[i] * (1 - mix * 0.5) + s * mix * 1.4;
    }
  }
}

export function renderSpec(spec) {
  const sr = SR, rnd = rngOf(spec.seed || 1), jit = spec.vary ?? 1, reverbT = spec.fx?.reverb?.t60 ?? 0;
  const total = spec.dur + (reverbT > 0 ? Math.min(2.2, reverbT * 0.9) : 0.05), n = Math.round(total * sr), L = new Float32Array(n), R = new Float32Array(n);
  for (const layer of spec.layers) {
    const wide = layer.wide ?? (layer.src === 'noise' ? 0.5 : 0), l = renderLayer(layer, spec.dur + (layer.tail || 0), rngOf(Math.floor(rnd() * 1e9)), jit);
    const pan = clamp(layer.pan ?? 0, -1, 1), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    let l2 = null; if (wide > 0) l2 = renderLayer(layer, spec.dur + (layer.tail || 0), rngOf(Math.floor(rnd() * 1e9)), jit);
    for (let i = 0; i < l.data.length && l.start + i < n; i++) {
      const a = l.data[i], b = l2 ? l2.data[i] * wide + a * (1 - wide) : a, c = l2 ? a * wide + l2.data[i] * (1 - wide) : a;
      L[l.start + i] += (l2 ? b : a) * gl * Math.SQRT2; R[l.start + i] += (l2 ? c : a) * gr * Math.SQRT2;
    }
  }
  const fx = spec.fx || {};
  if (fx.hp) { const h1 = biquad('hp'), h2 = biquad('hp'); for (let i = 0; i < n; i++) L[i] = h1(L[i], fx.hp, 0.7); for (let i = 0; i < n; i++) R[i] = h2(R[i], fx.hp, 0.7); }
  if (fx.lp) { const l1 = biquad('lp'), l2 = biquad('lp'); for (let i = 0; i < n; i++) L[i] = l1(L[i], fx.lp, 0.7); for (let i = 0; i < n; i++) R[i] = l2(R[i], fx.lp, 0.7); }
  if (fx.sat) for (let i = 0; i < n; i++) { L[i] = sat(L[i], fx.sat); R[i] = sat(R[i], fx.sat); }
  if (fx.reverb) reverb(L, R, fx.reverb.t60, fx.reverb.mix, fx.reverb.lp || 6000);
  // fades (no clicks), peak normalise, gentle ceiling
  const fin = Math.round((spec.fadeIn ?? 0.002) * sr), fout = Math.round(Math.min(0.06, total * 0.2) * sr);
  let pk = 1e-9; for (let i = 0; i < n; i++) { if (i < fin) { L[i] *= i / fin; R[i] *= i / fin; } if (i > n - fout) { const g = (n - i) / fout; L[i] *= g; R[i] *= g; } pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const target = dbl(spec.peakDb ?? -3);
  for (let i = 0; i < n; i++) { L[i] = target * Math.tanh(1.3 * L[i] / pk) / Math.tanh(1.3); R[i] = target * Math.tanh(1.3 * R[i] / pk) / Math.tanh(1.3); }
  return { L, R, sr };
}

// ---------------- materials ----------------
export const MATERIALS = {
  wood: { ratios: [1, 2.4, 4.1, 6.3], decay: 0.07, f0: 420, tone: 0.7 }, metal: { ratios: [1, 2.76, 5.4, 8.93, 13.3], decay: 0.9, f0: 900, tone: 1 },
  glass: { ratios: [1, 2.32, 4.25, 6.63], decay: 0.55, f0: 1500, tone: 1 }, plastic: { ratios: [1, 1.83, 3.1], decay: 0.1, f0: 650, tone: 0.5 },
  stone: { ratios: [1, 1.6, 2.9, 4.4], decay: 0.12, f0: 500, tone: 0.4 }, ceramic: { ratios: [1, 2.9, 5.1, 7.7], decay: 0.35, f0: 1100, tone: 0.9 },
  rubber: { ratios: [1, 1.5], decay: 0.04, f0: 180, tone: 0.2 }, bone: { ratios: [1, 2.1, 3.8], decay: 0.08, f0: 700, tone: 0.5 },
};
const M = (m) => MATERIALS[m] || MATERIALS.wood;
const E = (a, p, d, pt = 1.5) => [[0, 0], [a, 1], [d, 0, pt]]; // amp envelope: attack a, decay to d
const rv = (p, base = 0.3) => ({ reverb: { t60: base * 0.6 + p.distance * 2.0, mix: clamp(p.distance * 0.5 + 0.03, 0, 0.6), lp: 7000 - p.distance * 3500 } });
const R_ = (lo, hi, k) => lo * Math.pow(hi / lo, k);

// ---------------- archetypes: name -> (p) => spec ----------------
// p = { dur, size, hard, bright, wet, energy, material, distance, dir, rate, seed }; all 0..1 unless stated.
export const ARCHETYPES = {
  impact: { about: 'thud / hit / boom. size = pitch & weight, hard = transient bite', defaults: { dur: 0.7, size: 0.5, hard: 0.5 },
    build: p => { const f = R_(140, 38, p.size), d = 0.18 + p.size * 0.8; return { dur: p.dur ?? d + 0.2, layers: [
      { src: 'osc', wave: 'sine', freq: [[0, f * 2.6], [0.05, f * 1.2, 0.5], [0.4, f * 0.8]], amp: E(0.002, 1, d), gain: 0, sat: 0.35 },
      { src: 'noise', color: 'brown', amp: E(0.001, 1, 0.05 + 0.2 * p.size), filter: { type: 'lp', freq: [[0, R_(900, 3500, p.hard)], [0.2, 250]], q: 0.7 }, gain: -3 },
      { src: 'noise', color: 'white', amp: E(0.0005, 1, 0.012), filter: { type: 'hp', freq: 2500 - p.hard * 1200 }, gain: -8 + p.hard * 8, wide: 0.8 },
      { src: 'noise', color: 'pink', amp: [[0, 0], [0.04, 0.6], [d + 0.4, 0, 2]], filter: { type: 'lp', freq: 400 }, gain: -12, start: 0.01, wide: 1 }], fx: { hp: 28, sat: 0.25, ...rv(p, 0.5) } }; } },
  snap: { about: 'click / snap / pop / tick; size = body, hard = brightness', defaults: { dur: 0.25, size: 0.2, hard: 0.7 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'noise', color: 'white', amp: E(0.0003, 1, 0.01 + 0.02 * p.size), filter: { type: 'bp', freq: R_(1800, 5500, p.hard), q: 0.9 }, gain: 0, wide: 0.6 },
      { src: 'osc', wave: 'sine', freq: [[0, R_(500, 2600, p.hard)], [0.03, R_(160, 400, p.size), 0.4]], amp: E(0.0005, 1, 0.02 + 0.06 * p.size), gain: -3, sat: 0.3 },
      { src: 'modal', freqs: [R_(900, 3200, p.hard), R_(2100, 6000, p.hard)], decays: [0.015, 0.01], amp: [[0, 1], [0.1, 0]], gain: -9 }], fx: { hp: 120, ...rv(p, 0.15) } }) },
  whoosh: { about: 'air movement; dir -1 falling, +1 rising/approaching, 0 neutral; size = length', defaults: { dur: 0.7, size: 0.5, dir: 0 },
    build: p => { const D = p.dur, a = p.dir > 0.3 ? 0.7 : p.dir < -0.3 ? 0.25 : 0.45, f0 = p.dir < -0.3 ? 5500 : 400, f1 = p.dir < -0.3 ? 500 : 5500 * (0.6 + 0.6 * p.bright); return { dur: D, layers: [
      { src: 'noise', color: 'pink', amp: [[0, 0], [D * a, 1, 1.6], [D, 0, 1.4]], filter: { type: 'bp', freq: [[0, f0], [D * a, (f0 + f1) / 2 * 1.2], [D, f1 * 0.6]], q: 1.2 + 2 * p.hard }, gain: 0, wide: 1 },
      { src: 'noise', color: 'white', amp: [[0, 0], [D * a, 0.6, 1.8], [D, 0]], filter: { type: 'hp', freq: 4000 }, gain: -14, wide: 1 },
      { src: 'noise', color: 'brown', amp: [[0, 0], [D * a, 0.5], [D, 0]], filter: { type: 'lp', freq: 300 }, gain: -10 }], fx: { hp: 80, ...rv(p, 0.3) } }; } },
  wind: { about: 'gusting wind bed (loopable by crossfading). energy = gust strength, bright = whistle', defaults: { dur: 3.0, energy: 0.5, bright: 0.4 },
    build: p => { const D = p.dur; return { dur: D, fadeIn: 0.25, layers: [
      { src: 'noise', color: 'pink', amp: 1, lfo: { rate: 0.35 + 0.6 * p.energy, depth: 0.55 + 0.35 * p.energy, shape: 'rand' }, filter: { type: 'bp', freq: [[0, 350 + 600 * p.energy], [D / 2, 700 + 900 * p.energy], [D, 400 + 600 * p.energy]], q: 0.6 }, gain: 0, wide: 1 },
      { src: 'noise', color: 'white', amp: 0.35, lfo: { rate: 0.5 + 0.8 * p.energy, depth: 0.8, shape: 'rand' }, filter: { type: 'bp', freq: [[0, 1800 + 2400 * p.bright], [D, 2600 + 2400 * p.bright]], q: 4 + 6 * p.bright }, gain: -9 + 6 * p.bright, wide: 1 },
      { src: 'noise', color: 'brown', amp: 0.8, lfo: { rate: 0.2, depth: 0.5, shape: 'rand' }, filter: { type: 'lp', freq: 180 }, gain: -6 }], fx: { hp: 40, ...rv(p, 0.2) } }; } },
  rumble: { about: 'engine / machinery / distant thunder. rate = pulses per second (0 = smooth)', defaults: { dur: 1.8, size: 0.6, energy: 0.5, rate: 0 },
    build: p => { const D = p.dur, f = R_(90, 32, p.size); return { dur: D, fadeIn: 0.08, layers: [
      { src: 'osc', wave: 'saw', freq: f * (1 + 0.04 * p.energy), amp: [[0, 0], [0.2, 1], [D - 0.3, 1], [D, 0]], lfo: p.rate ? { rate: p.rate, depth: 0.55 } : { rate: 3.1, depth: 0.12, shape: 'rand' }, filter: { type: 'lp', freq: 160 + 300 * p.energy, q: 1.2 }, gain: -4, sat: 0.4 },
      { src: 'noise', color: 'brown', amp: [[0, 0], [0.25, 1], [D - 0.3, 1], [D, 0]], lfo: { rate: p.rate || 5, depth: p.rate ? 0.4 : 0.35, shape: 'rand' }, filter: { type: 'lp', freq: 220 + 500 * p.energy }, gain: -2, wide: 1 },
      { src: 'noise', color: 'pink', amp: 0.25, filter: { type: 'bp', freq: 700, q: 0.8 }, gain: -18, wide: 1 }], fx: { hp: 24, sat: 0.2, ...rv(p, 0.4) } }; } },
  scrape: { about: 'friction / dragging / sliding. hard = rough, size = low body, rate = grit pulses/s', defaults: { dur: 0.7, hard: 0.5, size: 0.4, rate: 38 },
    build: p => { const D = p.dur; return { dur: D, layers: [
      { src: 'noise', color: 'white', amp: [[0, 0], [D * 0.15, 1], [D * 0.8, 0.8], [D, 0]], lfo: { rate: p.rate * (0.8 + 0.4 * p.hard), depth: 0.7, shape: 'rand' }, filter: { type: 'bp', freq: [[0, R_(900, 2800, p.hard)], [D, R_(1200, 3600, p.hard)]], q: 1.4 }, gain: 0, wide: 0.8 },
      { src: 'noise', color: 'pink', amp: [[0, 0], [D * 0.2, 1], [D, 0]], lfo: { rate: p.rate * 0.5, depth: 0.5, shape: 'rand' }, filter: { type: 'lp', freq: R_(200, 900, 1 - p.size) }, gain: -6 }], fx: { hp: 90, ...rv(p, 0.2) } }; } },
  squelch: { about: 'wet, mud, flesh, slime. wet = sloppiness; size = depth', defaults: { dur: 0.7, wet: 0.7, size: 0.5 },
    build: p => { const D = p.dur; return { dur: D, layers: [
      { src: 'noise', color: 'pink', amp: [[0, 0], [0.06, 1], [D * 0.5, 0.7], [D, 0, 1.5]], lfo: { rate: 11 + 14 * p.wet, depth: 0.8, shape: 'rand' }, filter: { type: 'bp', freq: [[0, R_(260, 140, p.size)], [D * 0.5, R_(650, 380, p.size)], [D, R_(300, 150, p.size)]], q: 5 + 5 * p.wet }, gain: 2, wide: 0.7 },
      { src: 'osc', wave: 'sine', freq: [[0, R_(300, 120, p.size)], [D * 0.5, R_(180, 70, p.size)]], amp: [[0, 0], [0.05, 1], [D * 0.6, 0]], lfo: { rate: 17, depth: 0.5, shape: 'rand' }, gain: -8, sat: 0.3 },
      { src: 'grains', density: [[0, 40 * p.wet + 8], [D, 4]], grain: { freq: [700, 2600], dur: [0.004, 0.014], tone: 0.8 }, amp: 1, gain: -10, wide: 1 },
      { src: 'noise', color: 'white', amp: E(0.001, 1, 0.02), filter: { type: 'bp', freq: 1900, q: 1 }, gain: -12 }], fx: { hp: 60, sat: 0.2, ...rv(p, 0.2) } }; } },
  suction: { about: 'pull / vacuum / slurp ending in a pop (mud releasing a wheel, a splinter leaving skin)', defaults: { dur: 0.7, wet: 0.5, size: 0.5 },
    build: p => { const D = p.dur, T = D * 0.78; return { dur: D, layers: [
      { src: 'noise', color: 'pink', amp: [[0, 0], [T, 1, 1.8], [T + 0.02, 0.2], [D, 0]], lfo: { rate: 24, depth: 0.45 * p.wet, shape: 'rand' }, filter: { type: 'bp', freq: [[0, R_(300, 160, p.size)], [T, R_(1700, 900, p.size)]], q: 3 }, gain: 0, wide: 0.7 },
      { src: 'osc', wave: 'sine', freq: [[T, R_(900, 420, p.size)], [T + 0.09, R_(240, 90, p.size), 0.4]], amp: [[0, 0], [T, 0], [T + 0.003, 1], [T + 0.1, 0, 1.4]], gain: -2, sat: 0.3 },
      { src: 'noise', color: 'white', amp: [[0, 0], [T, 0], [T + 0.002, 1], [T + 0.03, 0]], filter: { type: 'bp', freq: 2200, q: 1 }, gain: -8 }], fx: { hp: 60, ...rv(p, 0.2) } }; } },
  splash: { about: 'water hit / pour / bubble burst. size = volume of water', defaults: { dur: 0.9, size: 0.5, energy: 0.6 },
    build: p => { const D = 0.4 + 0.9 * p.size; return { dur: p.dur ?? D, layers: [
      { src: 'noise', color: 'white', amp: [[0, 0], [0.01, 1], [D * 0.7, 0.3, 1.5], [D, 0, 1.4]], filter: { type: 'bp', freq: [[0, 4200 * (0.6 + 0.5 * p.bright)], [D, 1800]], q: 0.8 }, lfo: { rate: 55, depth: 0.5, shape: 'rand' }, gain: 0, wide: 1 },
      { src: 'grains', density: [[0, 120 * p.energy + 20], [D, 10]], grain: { freq: [900, 3800], dur: [0.01, 0.04], tone: 0.95 }, amp: [[0, 1], [D, 0, 1.3]], gain: -8, wide: 1 },
      { src: 'osc', wave: 'sine', freq: [[0, R_(300, 110, p.size)], [0.12, R_(110, 60, p.size)]], amp: E(0.002, 1, 0.16), gain: -5, sat: 0.2 }], fx: { hp: 70, ...rv(p, 0.3) } }; } },
  drip: { about: 'droplet / bubble / bloop; size = pitch', defaults: { dur: 0.35, size: 0.3 },
    build: p => { const f = R_(2800, 600, p.size); return { dur: p.dur, layers: [
      { src: 'osc', wave: 'sine', freq: [[0, f * 0.7], [0.05, f * 1.5, 0.5]], amp: E(0.001, 1, 0.07 + 0.1 * p.size), gain: 0 },
      { src: 'noise', color: 'white', amp: E(0.0005, 1, 0.006), filter: { type: 'hp', freq: 3500 }, gain: -12 }], fx: { hp: 200, ...rv(p, 0.3) } }; } },
  creak: { about: 'stick-slip creak: wood, rope under tension, rubber, hinge. size = lower, hard = more squeal', defaults: { dur: 0.9, size: 0.5, hard: 0.5 },
    build: p => { const D = p.dur, f = R_(900, 240, p.size); return { dur: D, layers: [
      { src: 'osc', wave: 'saw', freq: [[0, f], [D * 0.5, f * 1.25], [D, f * 0.9]], fm: { ratio: 1, index: 0.4 }, amp: [[0, 0], [0.1, 1], [D * 0.85, 0.8], [D, 0]], lfo: { rate: 24 + 30 * p.hard, depth: 0.85, shape: 'rand' }, filter: { type: 'bp', freq: [[0, f * 2], [D, f * 2.6]], q: 6 }, gain: -2, sat: 0.2 },
      { src: 'noise', color: 'pink', amp: [[0, 0], [0.1, 1], [D, 0]], lfo: { rate: 30, depth: 0.7, shape: 'rand' }, filter: { type: 'bp', freq: f * 3, q: 3 }, gain: -12, wide: 0.6 }], fx: { hp: 120, ...rv(p, 0.25) } }; } },
  rustle: { about: 'cloth / paper / leaves / sack / thread passing through. hard = crisp', defaults: { dur: 0.5, hard: 0.5, size: 0.4 },
    build: p => { const D = p.dur; return { dur: D, layers: [
      { src: 'grains', density: [[0, 90 + 120 * p.hard], [D, 30]], grain: { freq: [R_(700, 1800, p.hard), R_(1800, 4600, p.hard)], dur: [0.002, 0.01], tone: 0.1 }, amp: [[0, 0], [D * 0.2, 1], [D * 0.8, 0.7], [D, 0]], gain: 0, wide: 1 },
      { src: 'noise', color: 'pink', amp: [[0, 0], [D * 0.3, 1], [D, 0]], lfo: { rate: 14, depth: 0.7, shape: 'rand' }, filter: { type: 'bp', freq: R_(900, 2400, p.hard), q: 0.9 }, gain: -8, wide: 1 }], fx: { hp: 250, lp: 7500, ...rv(p, 0.15) } }; } },
  ring: { about: 'struck object ring. material = metal|glass|ceramic|wood|plastic|stone|bone; size = lower pitch & longer ring; hard = brighter strike', defaults: { dur: 1.2, size: 0.4, hard: 0.6, material: 'metal' },
    build: p => { const m = M(p.material), f = m.f0 * R_(1.8, 0.45, p.size), dec = m.decay * (0.5 + 1.5 * p.size); return { dur: p.dur ?? clamp(dec * 3, 0.15, 3), layers: [
      { src: 'modal', freqs: m.ratios.map(r => f * r), decays: m.ratios.map((r, i) => dec / (1 + i * 0.8)), gains: m.ratios.map((r, i) => 1 / (1 + i * 0.6)), amp: 1, gain: 0, pan: -0.15 },
      { src: 'modal', freqs: m.ratios.map(r => f * r * 1.004), decays: m.ratios.map((r, i) => dec * 0.9 / (1 + i * 0.8)), gains: m.ratios.map((r, i) => 0.6 / (1 + i * 0.6)), amp: 1, gain: -3, pan: 0.15 },
      { src: 'noise', color: 'white', amp: E(0.0004, 1, 0.004 + 0.012 * (1 - p.hard)), filter: { type: 'hp', freq: 2000 }, gain: -4 + 6 * p.hard, wide: 0.5 },
      { src: 'noise', color: 'white', amp: E(0.0004, 1, 0.03), filter: { type: 'bp', freq: f * 1.5, q: 1.2 }, gain: -12 }], fx: { hp: 80, ...rv(p, 0.5) } }; } },
  knock: { about: 'dull contact: wood on wood, hand on table, block placed, boot on ground. size, hard, material', defaults: { dur: 0.35, size: 0.4, hard: 0.5, material: 'wood' },
    build: p => { const m = M(p.material), f = m.f0 * R_(1.4, 0.5, p.size); return { dur: p.dur, layers: [
      { src: 'modal', freqs: m.ratios.slice(0, 3).map(r => f * r), decays: [0.05 + 0.1 * p.size, 0.03, 0.02], gains: [1, 0.6, 0.35], amp: 1, gain: 0 },
      { src: 'noise', color: 'brown', amp: E(0.0005, 1, 0.02 + 0.04 * p.size), filter: { type: 'lp', freq: R_(700, 3000, p.hard) }, gain: -3 },
      { src: 'noise', color: 'white', amp: E(0.0003, 1, 0.006), filter: { type: 'hp', freq: 3000 }, gain: -12 + 8 * p.hard }], fx: { hp: 60, ...rv(p, 0.2) } }; } },
  sparkle: { about: 'magic / success / highlight. bright = higher', defaults: { dur: 1.0, bright: 0.6 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'grains', density: [[0, 40], [p.dur, 6]], grain: { freq: [R_(2200, 4200, p.bright), R_(5000, 9500, p.bright)], dur: [0.05, 0.16], tone: 1 }, amp: [[0, 1], [p.dur, 0, 1.3]], gain: 0, wide: 1 },
      { src: 'modal', freqs: [1760, 2349, 2794], decays: [0.5, 0.4, 0.3], amp: 1, gain: -14 }], fx: { hp: 800, ...rv(p, 0.6) } }) },
  zap: { about: 'electric / sci-fi / UI energy. rate = buzz Hz', defaults: { dur: 0.5, rate: 90, bright: 0.7 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'osc', wave: 'saw', freq: [[0, 2400], [p.dur, 300, 0.6]], fm: { ratio: 3.01, index: 2 }, amp: [[0, 0], [0.01, 1], [p.dur, 0, 1.2]], lfo: { rate: p.rate, depth: 0.5 }, filter: { type: 'lp', freq: 2500 + 5000 * p.bright }, gain: -4, sat: 0.4 },
      { src: 'noise', color: 'white', amp: E(0.001, 1, 0.08), filter: { type: 'hp', freq: 3000 }, gain: -8, wide: 1 }], fx: { hp: 150, ...rv(p, 0.3) } }) },
  riser: { about: 'tension build to a hit; dir -1 for a falling drop', defaults: { dur: 1.6, dir: 1, energy: 0.6 },
    build: p => { const D = p.dur, up = p.dir >= 0; const A = (u) => up ? [[0, 0], [D, 1, 2.2]] : [[0, 1], [D, 0, 0.5]]; return { dur: D, layers: [
      { src: 'noise', color: 'pink', amp: A(), filter: { type: 'bp', freq: up ? [[0, 300], [D, 6500]] : [[0, 6500], [D, 250]], q: 1.5 }, gain: 0, wide: 1 },
      { src: 'osc', wave: 'saw', freq: up ? [[0, 110], [D, 880, 2]] : [[0, 880], [D, 70, 0.5]], amp: A(), filter: { type: 'lp', freq: up ? [[0, 400], [D, 5000]] : [[0, 5000], [D, 300]] }, gain: -8 + 4 * p.energy, sat: 0.3 }], fx: { hp: 60, ...rv(p, 0.4) } }; } },
  heartbeat: { about: 'lub-dub pulse; rate = bpm/60', defaults: { dur: 1.4, rate: 1.1, size: 0.6 },
    build: p => { const per = 1 / p.rate, ls = []; for (let b = 0; b * per < p.dur - 0.1; b++) for (const [o, g] of [[0, 0], [0.28 * per, -4]]) ls.push({ src: 'osc', wave: 'sine', start: b * per + o, dur: 0.22, freq: [[0, R_(90, 50, p.size)], [0.12, 40]], amp: E(0.004, 1, 0.12), gain: g, sat: 0.3 }); return { dur: p.dur, layers: ls, fx: { hp: 25, ...rv(p, 0.2) } }; } },
  pour: { about: 'granular stream: pouring sand, gravel, grain, liquid. wet 1 = liquid, 0 = dry grit', defaults: { dur: 1.5, wet: 0.2, size: 0.5 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'grains', density: [[0, 160 + 280 * p.size], [p.dur, 100]], grain: { freq: p.wet > 0.5 ? [900, 3500] : [2500, 9000], dur: [0.002, 0.012 + 0.02 * p.wet], tone: p.wet }, amp: [[0, 0], [0.1, 1], [p.dur - 0.2, 1], [p.dur, 0]], gain: 0, wide: 1 },
      { src: 'noise', color: 'pink', amp: [[0, 0], [0.15, 1], [p.dur - 0.2, 1], [p.dur, 0]], filter: { type: 'bp', freq: 2800, q: 0.7 }, gain: -10, wide: 1 }], fx: { hp: 200, ...rv(p, 0.2) } }) },
  crackle: { about: 'fire, static, ice cracking, snapping twigs. energy = density', defaults: { dur: 1.2, energy: 0.5 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'grains', density: [[0, 25 + 60 * p.energy], [p.dur, 15]], grain: { freq: [800, 6000], dur: [0.001, 0.008], tone: 0.2 }, amp: [[0, 1], [p.dur, 0.2]], gain: 0, wide: 1 },
      { src: 'noise', color: 'brown', amp: [[0, 0.4], [p.dur, 0]], filter: { type: 'lp', freq: 500 }, gain: -12 }], fx: { hp: 100, ...rv(p, 0.2) } }) },
  tear: { about: 'ripping: fabric, skin, tape, thread pulled through. hard = crisp', defaults: { dur: 0.5, hard: 0.6 },
    build: p => ({ dur: p.dur, layers: [
      { src: 'noise', color: 'white', amp: [[0, 0], [0.02, 1], [p.dur * 0.8, 0.8], [p.dur, 0]], lfo: { rate: 95, depth: 0.8, shape: 'rand' }, filter: { type: 'bp', freq: [[0, 2500], [p.dur, 4500 * (0.6 + 0.6 * p.hard)]], q: 1.3 }, gain: 0, wide: 0.9 },
      { src: 'grains', density: 120, grain: { freq: [1200, 5000], dur: [0.001, 0.006], tone: 0.1 }, amp: [[0, 1], [p.dur, 0]], gain: -6, wide: 1 }], fx: { hp: 400, ...rv(p, 0.15) } }) },
};
const KNOBS = { dur: undefined, size: 0.5, hard: 0.5, bright: 0.5, wet: 0.3, energy: 0.5, material: 'wood', distance: 0.15, dir: 0, rate: undefined, seed: 1 };
export function makeSpec(name, params = {}) {
  const A = ARCHETYPES[name]; if (!A) throw new Error(`unknown archetype "${name}". Run: node forge.mjs list`);
  const p = { ...KNOBS, ...A.defaults, ...params };
  for (const k of ['size', 'hard', 'bright', 'wet', 'energy', 'distance']) p[k] = clamp(+p[k], 0, 1);
  const spec = A.build(p); spec.seed = p.seed; spec.name = name; spec.peakDb = params.peakDb ?? -3; spec.vary = params.vary ?? 1;
  return spec;
}
export function synth(name, params) { return renderSpec(makeSpec(name, params)); }
const save = (file, { L, R, sr }) => writeWav(file, [L, R], sr);

// ---------------- reference matching (analysis-by-synthesis) ----------------
const featuresOf = ({ L, R, sr }) => { const x = new Float32Array(L.length); for (let i = 0; i < x.length; i++) x[i] = (L[i] + R[i]) / 2; const S = stft(x, { n: 2048, hop: 512 }); return featuresFromMag(S, sr, 0, S.frames); };
function distance(a, t) {
  if (!a) return 1e9; const lr = (x, y) => Math.abs(Math.log((x + 15) / (y + 15)));
  let d = 1.2 * lr(a.attackMs, t.attackMs) + 1.0 * lr(a.decay20 * 1000, t.decay20 * 1000) + 1.6 * lr(a.centroid, t.centroid) + 0.8 * lr(a.bandwidth, t.bandwidth) + 4 * Math.abs(a.flatness - t.flatness);
  for (const k of Object.keys(t.bands)) d += 2 * Math.abs((a.bands[k] || 0) - t.bands[k]);
  if (a.modRate > 0 || t.modRate > 0) d += Math.min(1.5, Math.abs(a.modRate - t.modRate) / 25);
  d += 0.8 * Math.abs(a.sweep - t.sweep);
  return d;
}
export function matchToFeatures(arch, target, { iters = 80, seed = 7 } = {}) {
  const rnd = rngOf(seed), keys = ['size', 'hard', 'bright', 'wet', 'energy', 'distance'], base = { ...ARCHETYPES[arch].defaults };
  let best = { ...KNOBS, ...base, dur: undefined }, bestF = null, bestD = 1e9;
  const tryP = p => { const f = featuresOf(synth(arch, { ...p, peakDb: -3, vary: 0 })), dd = distance(f, target); if (dd < bestD) { bestD = dd; best = { ...p }; bestF = f; } };
  best.dur = clamp(target.dur * 1.15 + 0.05, 0.1, 4); tryP(best);
  let step = 0.35;
  for (let i = 0; i < iters; i++) {
    const p = { ...best }; for (const k of keys) if (rnd() < 0.5) p[k] = clamp(p[k] + (rnd() - 0.5) * 2 * step, 0, 1);
    if (rnd() < 0.4) p.dur = clamp(p.dur * (1 + (rnd() - 0.5) * 0.5 * step * 2), 0.08, 4);
    if (rnd() < 0.25 && ARCHETYPES[arch].defaults.rate !== undefined) p.rate = clamp((p.rate ?? ARCHETYPES[arch].defaults.rate) * (1 + (rnd() - 0.5) * 0.6), 2, 140);
    tryP(p); if (i % 20 === 19) step *= 0.65;
  }
  return { params: best, distance: r2(bestD), features: bestF };
}

// ---------------- CLI ----------------
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const a = args(), [cmd, ...rest] = a._;
  const P = () => { const p = {}; for (const k of ['dur', 'size', 'hard', 'bright', 'wet', 'energy', 'distance', 'dir', 'rate', 'seed', 'peakDb']) if (a[k] !== undefined) p[k] = +a[k]; if (a.material) p.material = a.material; return p; };
  if (cmd === 'list' || !cmd) {
    console.log('ARCHETYPES (node forge.mjs make <name> out.wav --size .. --hard .. --bright .. --wet .. --energy .. --material .. --distance .. --dir .. --rate .. --dur ..)');
    for (const [k, v] of Object.entries(ARCHETYPES)) console.log(`  ${k.padEnd(10)} ${v.about}`);
    console.log('MATERIALS: ' + Object.keys(MATERIALS).join(', ') + '\nKNOBS 0..1: size hard bright wet energy distance; dir -1..1; rate in Hz or pulses/s; dur in seconds; --variants N writes N different takes');
  } else if (cmd === 'make') {
    const [name, out] = rest; if (!name || !out) { console.error('usage: forge.mjs make <archetype> out.wav [knobs]'); process.exit(1); }
    const n = +(a.variants || 1), p = P();
    for (let v = 0; v < n; v++) { const o = n > 1 ? out.replace(/\.wav$/, `_${v + 1}.wav`) : out; save(o, synth(name, { ...p, seed: (p.seed || 1) + v * 17 })); console.log('wrote ' + o); }
  } else if (cmd === 'spec') { const [f, out] = rest; save(out, renderSpec(JSON.parse(fs.readFileSync(f, 'utf8')))); console.log('wrote ' + out); }
  else if (cmd === 'brief') {
    // brief.json: { "sounds": [ { "id": "wheel_suck", "archetype": "suction", "size": .7, "wet": .8, "role": "hero|accent|bed", "variants": 2 }, ... ] }
    const [f, dir] = rest, brief = JSON.parse(fs.readFileSync(f, 'utf8')), manifest = [];
    fs.mkdirSync(dir, { recursive: true });
    for (const s of brief.sounds) {
      const { id, archetype, variants = 1, role = 'accent', ...knobs } = s;
      for (let v = 0; v < variants; v++) {
        const file = path.join(dir, `${id}${variants > 1 ? '_' + (v + 1) : ''}.wav`), r = synth(archetype, { ...knobs, seed: (knobs.seed || 1) + v * 31, peakDb: role === 'bed' ? -9 : role === 'hero' ? -2 : -4 }); save(file, r);
        manifest.push({ id: path.basename(file, '.wav'), file, archetype, role, spec: makeSpec(archetype, { ...knobs, seed: (knobs.seed || 1) + v * 31 }), seconds: r2(r.L.length / SR) });
      }
    }
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest.map(m => ({ ...m, spec: undefined })), null, 1));
    fs.writeFileSync(path.join(dir, 'recipes.json'), JSON.stringify(brief.sounds, null, 1));
    console.log(`forged ${manifest.length} sounds into ${dir}`);
  } else if (cmd === 'match') {
    const [hearFile, tq, arch, out] = rest; if (!out) { console.error('usage: forge.mjs match <x.hear.json> <event time s> <archetype> out.wav'); process.exit(1); }
    const events = JSON.parse(fs.readFileSync(hearFile, 'utf8')).events, e = events.reduce((b, x) => Math.abs(x.t - +tq) < Math.abs(b.t - +tq) ? x : b);
    const target = { attackMs: e.attackMs, decay20: e.decay20, dur: e.dur, centroid: e.centroid, bandwidth: e.bandwidth, flatness: e.flatness, bands: e.bands, modRate: e.modRate, sweep: e.sweep };
    const m = matchToFeatures(arch, target, { iters: +(a.iters || 80) }); save(out, synth(arch, { ...m.params, peakDb: -3 }));
    fs.writeFileSync(out.replace(/\.wav$/, '.recipe.json'), JSON.stringify({ archetype: arch, params: m.params, matchedEventAt: e.t, distance: m.distance, target, got: m.features }, null, 1));
    const g = m.features, off = [];
    for (const k of ['attackMs', 'decay20', 'centroid', 'bandwidth', 'flatness', 'sweep']) off.push([k, Math.abs(Math.log((g[k] + 0.05) / (target[k] + 0.05))) , target[k], g[k]]);
    off.sort((x, y) => y[1] - x[1]);
    console.log(`matched event @${e.t}s (${e.guess.map(x => x.name).join(' / ')}, confidence ${e.confidence || 'n/a'}) with "${arch}": distance ${m.distance}. Biggest remaining gaps: ${off.slice(0, 3).map(o => `${o[0]} ref ${o[2]} vs made ${o[3]}`).join('; ')}.`);
    if (e.confidence && e.confidence !== 'clean') console.log('NOTE: this reference event sat under the narrator, so its measured numbers are approximate. Prefer clean events for matching, and judge by the spectrograms.');
    if (m.distance > 5) console.log('The recipe cannot reach this character: try another archetype, stack two archetypes (forge.mjs spec), or lean on the knobs by hand.');
    console.log('Recipe saved next to the wav. The sound is built from maths, not copied.');
  } else if (cmd === 'audit') {
    const st = decodeAudio(rest[0], { sr: 48000, ch: 2 }), x = new Float32Array(st.length >> 1); let pk = 0, dc = 0, clip = 0;
    for (let i = 0; i < x.length; i++) { x[i] = (st[2 * i] + st[2 * i + 1]) / 2; }
    for (const v of st) { pk = Math.max(pk, Math.abs(v)); dc += v; if (Math.abs(v) > 0.999) clip++; }
    const S = stft(x, { n: 2048, hop: 512 }), f = featuresFromMag(S, 48000, 0, S.frames);
    console.log(JSON.stringify({ seconds: r2(x.length / 48000), peakDb: r2(db(pk)), dcOffset: r3(dc / st.length), clippedSamples: clip, startAbs: r3(Math.abs(x[0])), endAbs: r3(Math.abs(x[x.length - 1])), guess: archetypeGuess(f), features: f }, null, 1));
  } else { console.error('commands: list | make | spec | brief | match | audit'); process.exit(1); }
}
