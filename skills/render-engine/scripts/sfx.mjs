#!/usr/bin/env node
// Free, original sound effects made from math (no downloads, no licences to worry about).
// Usage: node sfx.mjs [outDir=assets/sfx]
// Makes: whoosh, swish, pop, click, tick, thud, impact, riser, paper, marker, shimmer, gunshot, hit,
//        v1.2 explainer set: splash, drip, squelch, rumble, snap, creak, sparkle, scrape, suction, glass, ding (WAV, 48 kHz)
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;
const out = process.argv[2] || 'assets/sfx';
fs.mkdirSync(out, { recursive: true });

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

function wav(name, secs, fn) {
  const n = Math.round(secs * SR), buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  const s = new Float32Array(n); let peak = 1e-9;
  for (let i = 0; i < n; i++) { s[i] = fn(i / SR, i); peak = Math.max(peak, Math.abs(s[i])); }
  const fadeOut = Math.min(n, SR * 0.01);
  for (let i = 0; i < n; i++) {
    let v = (s[i] / peak) * 0.89;
    if (i > n - fadeOut) v *= (n - i) / fadeOut;
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(out, name + '.wav'), buf);
}

// one-pole filters
function lp() { let y = 0; return (x, k) => (y += k * (x - y)); }
function bp() { let lo = 0, band = 0; return (x, f) => { const k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR); lo += k * band; const hi = x - lo - 0.5 * band; band += k * hi; return band; }; }

{ const f = bp(); wav('whoosh', 0.55, t => f(rnd(), 300 + 2200 * Math.sin(Math.PI * t / 0.55)) * Math.sin(Math.PI * t / 0.55) ** 2); }
{ const f = bp(); wav('swish', 0.25, t => f(rnd(), 1800 + 3000 * t / 0.25) * env(t, 0.03, 0.06)); }
wav('pop', 0.12, t => Math.sin(2 * Math.PI * (900 - 2500 * t) * t) * env(t, 0.002, 0.025));
wav('click', 0.05, t => (Math.sin(2 * Math.PI * 2400 * t) * 0.6 + rnd() * 0.4) * env(t, 0.0005, 0.006));
wav('tick', 0.04, t => Math.sin(2 * Math.PI * 3800 * t) * env(t, 0.0003, 0.004));
wav('thud', 0.45, t => Math.sin(2 * Math.PI * (70 + 60 * Math.exp(-t * 25)) * t) * env(t, 0.002, 0.12));
{ const f = lp(); wav('impact', 0.9, t => (Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-t * 18)) * t) * 0.8 + f(rnd(), 0.08) * 0.6) * env(t, 0.001, 0.22)); }
{ const f = bp(); wav('riser', 1.6, t => (f(rnd(), 400 + 4000 * (t / 1.6) ** 2) * 0.7 + Math.sin(2 * Math.PI * (200 + 600 * (t / 1.6) ** 2) * t) * 0.3) * (t / 1.6) ** 2); }
{ const f = bp(); wav('paper', 0.22, t => f(rnd() * (rnd() > 0.6 ? 1 : 0.3), 2600) * env(t, 0.01, 0.06)); }
{ const f = bp(); wav('marker', 0.3, t => f(rnd(), 3200 + 400 * Math.sin(t * 60)) * Math.sin(Math.PI * t / 0.3)); }
wav('shimmer', 1.2, t => [1, 1.5, 2, 2.5].reduce((s, m, i) => s + Math.sin(2 * Math.PI * 880 * m * t + i) * env(t - i * 0.06, 0.005, 0.35) * (t > i * 0.06 ? 1 : 0), 0));
{ const f = lp(); wav('gunshot', 0.8, t => (rnd() * env(t, 0.0005, 0.04) + f(rnd(), 0.05) * env(t, 0.002, 0.25) * 2 + Math.sin(2 * Math.PI * 60 * t) * env(t, 0.001, 0.08))); }
wav('hit', 0.3, t => (Math.sin(2 * Math.PI * (160 * Math.exp(-t * 12) + 60) * t) + rnd() * env(t, 0.0005, 0.01)) * env(t, 0.001, 0.07));
// ---- v1.2 explainer set: physical sounds for "how it works" videos (liquid, mud, wood, metal, glass) ----
{ const f = bp(), g = lp(); wav('splash', 0.9, t => (f(rnd(), 900 + 2500 * Math.exp(-t * 6)) * 0.7 + g(rnd(), 0.25) * 0.5) * env(t, 0.004, 0.22) * (1 + 0.6 * Math.sin(t * 90))); }
{ const f = bp(); wav('drip', 0.35, t => (Math.sin(2 * Math.PI * (1400 + 2600 * Math.exp(-t * 40)) * t) * env(t, 0.001, 0.05) + f(rnd(), 3000) * env(t, 0.0005, 0.01) * 0.4)); }
{ const f = lp(), g = bp(); wav('squelch', 0.6, t => (f(rnd(), 0.06 + 0.04 * Math.sin(t * 55)) * 1.6 + g(rnd(), 220 + 160 * Math.sin(t * 38)) * 0.7) * Math.sin(Math.PI * Math.min(1, t / 0.6)) ** 0.7 * env(t, 0.03, 0.4)); }
{ const f = lp(); wav('rumble', 2.0, t => (f(rnd(), 0.025) * 3 + Math.sin(2 * Math.PI * (38 + 5 * Math.sin(t * 2.1)) * t) * 0.8) * Math.min(1, t / 0.25) * Math.min(1, (2 - t) / 0.5)); }
{ const f = bp(); wav('snap', 0.25, t => (f(rnd(), 2600) * env(t, 0.0003, 0.018) + Math.sin(2 * Math.PI * (180 + 900 * Math.exp(-t * 90)) * t) * env(t, 0.0005, 0.03))); }
{ const f = bp(); wav('creak', 0.9, t => f(rnd() * 0.5, 380 + 140 * Math.sin(t * 17 + 3 * Math.sin(t * 5))) * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 1.5 * (0.7 + 0.3 * Math.sin(t * 61))); }
wav('sparkle', 1.0, t => [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (t > i * 0.07 ? Math.sin(2 * Math.PI * (2200 + 430 * i) * t) * env(t - i * 0.07, 0.002, 0.12) : 0), 0));
{ const f = bp(); wav('scrape', 0.7, t => f(rnd(), 1500 + 900 * Math.sin(t * 23) + 500 * t) * Math.sin(Math.PI * Math.min(1, t / 0.7)) * (0.6 + 0.4 * Math.abs(Math.sin(t * 70)))); }
{ const f = bp(); wav('suction', 0.7, t => t < 0.55 ? f(rnd(), 500 + 1800 * (t / 0.55) ** 2) * (t / 0.55) ** 1.5 : Math.sin(2 * Math.PI * (700 - 1200 * (t - 0.55)) * t) * env(t - 0.55, 0.001, 0.04)); }
wav('glass', 0.9, t => [1, 2.76, 5.4, 8.9].reduce((a, m, i) => a + Math.sin(2 * Math.PI * 1320 * m * t) * env(t, 0.0008, 0.35 / (1 + i * 0.9)) / (1 + i), 0));
wav('ding', 1.2, t => (Math.sin(2 * Math.PI * 1568 * t) + 0.4 * Math.sin(2 * Math.PI * 3136 * t) + 0.2 * Math.sin(2 * Math.PI * 4704 * t)) * env(t, 0.002, 0.45));
console.log('SFX written to ' + out + ': ' + fs.readdirSync(out).filter(f => f.endsWith('.wav')).join(', '));
