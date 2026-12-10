// Shared signal-processing helpers for the Style Master tools (pure JavaScript, no packages; ffmpeg only decodes files).
// Used by hear.mjs, forge.mjs, camera.mjs, look.mjs, voice-dna.mjs and dna.mjs.
import '../../render-engine/scripts/env.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// ---------- small maths ----------
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
export const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
export const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[clamp(Math.round((s.length - 1) * p), 0, s.length - 1)]; };
export const median = a => pct(a, 0.5);
export const db = x => 20 * Math.log10(Math.max(x, 1e-9));
export const r2 = x => (Number.isFinite(x) ? Math.round(x * 100) / 100 : x);
export const r3 = x => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : x);
export function args(argv = process.argv.slice(2), flags = []) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); if (flags.includes(k)) o[k] = true; else { o[k] = argv[i + 1]; i++; } } else o._.push(a);
  }
  return o;
}
export function listVideos(inputs) {
  const V = /\.(mp4|mov|m4v|webm|mkv|avi|wav|mp3|m4a)$/i, out = [];
  for (const p of inputs) {
    if (!fs.existsSync(p)) { console.log(`skipped: ${p} (not found)`); continue; }
    if (fs.statSync(p).isDirectory()) fs.readdirSync(p).filter(f => V.test(f) && !f.startsWith('.')).sort().forEach(f => out.push(path.join(p, f)));
    else out.push(p);
  }
  return out;
}
export const slug = f => path.basename(f).replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/, '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40);

// ---------- ffmpeg decoding ----------
export function ff(a) {
  const r = spawnSync('ffmpeg', a, { maxBuffer: 1 << 30 });
  if (r.error) throw new Error('ffmpeg failed to start: ' + r.error.message);
  return r;
}
export function probeDur(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  return +r.stdout || 0;
}
export function decodeAudio(file, { sr = 32000, ch = 1, start = 0, seconds = 0 } = {}) {
  const a = ['-v', 'error']; if (start) a.push('-ss', String(start)); a.push('-i', file); if (seconds) a.push('-t', String(seconds));
  a.push('-vn', '-ac', String(ch), '-ar', String(sr), '-f', 'f32le', '-');
  const b = ff(a).stdout; const n = Math.floor(b.length / 4);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + n * 4));
}
export function decodeVideo(file, { w = 90, h = 160, fps = 15, start = 0, seconds = 0, pix = 'gray' } = {}) {
  const a = ['-v', 'error']; if (start) a.push('-ss', String(start)); a.push('-i', file); if (seconds) a.push('-t', String(seconds));
  a.push('-an', '-vf', `fps=${fps},scale=${w}:${h}:flags=area`, '-pix_fmt', pix, '-f', 'rawvideo', '-');
  const b = ff(a).stdout, ch = pix === 'gray' ? 1 : 3, fs_ = w * h * ch, n = Math.floor(b.length / fs_);
  return { n, w, h, ch, fps, data: new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + n * fs_)) };
}
export function loudnessStats(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const t = (r.stderr || '').split('Summary:').pop() || '';
  const g = re => { const m = t.match(re); return m ? +m[1] : null; };
  return { lufs: g(/I:\s+(-?[0-9.]+) LUFS/), lra: g(/LRA:\s+(-?[0-9.]+) LU/), truePeak: g(/Peak:\s+(-?[0-9.]+) dBFS/) };
}

// ---------- WAV writer (24-bit PCM, mono or stereo) ----------
export function writeWav(file, chans, sr) {
  const C = chans.length, n = chans[0].length, buf = Buffer.alloc(44 + n * C * 3);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * C * 3, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(C, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * C * 3, 28);
  buf.writeUInt16LE(C * 3, 32); buf.writeUInt16LE(24, 34); buf.write('data', 36); buf.writeUInt32LE(n * C * 3, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) {
    const v = Math.round(clamp(chans[c][i], -1, 1) * 8388607);
    buf.writeIntLE(v, o, 3); o += 3;
  }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, buf);
}

// ---------- FFT (radix 2, in place) ----------
const TW = new Map();
function twiddles(n) {
  if (!TW.has(n)) { const c = new Float64Array(n / 2), s = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = -Math.sin(2 * Math.PI * i / n); } TW.set(n, [c, s]); }
  return TW.get(n);
}
export function fft(re, im) {
  const n = re.length, [c, s] = twiddles(n);
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const wr = c[k * step], wi = s[k * step], a = i + k, b = a + half;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
export const hann = n => { const w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; };

// Magnitude spectrogram: frames x (n/2+1)
export function stft(x, { n = 1024, hop = 256 } = {}) {
  const w = hann(n), bins = n / 2 + 1, frames = Math.max(0, Math.floor((x.length - n) / hop) + 1), re = new Float64Array(n), im = new Float64Array(n), mag = [];
  for (let f = 0; f < frames; f++) {
    const o = f * hop;
    for (let i = 0; i < n; i++) { re[i] = x[o + i] * w[i]; im[i] = 0; }
    fft(re, im);
    const m = new Float32Array(bins);
    for (let k = 0; k < bins; k++) m[k] = Math.hypot(re[k], im[k]) / (n / 4);
    mag.push(m);
  }
  return { mag, n, hop, bins, frames };
}

// Median filter helper (odd width), used for harmonic/percussive separation
export function medianSmall(vals) { vals.sort((a, b) => a - b); return vals[vals.length >> 1]; }

// Harmonic/percussive separation on a magnitude spectrogram. Voice and music pads are "harmonic" (smooth along time);
// clicks, thuds, snaps and splashes are "percussive" (smooth along frequency). Returns the percussive part and the harmonic part.
export function hpss(S, { tw = 25, fw = 15 } = {}) {
  const F = S.frames, B = S.bins, P = [], H = [];
  const Hm = Array.from({ length: F }, () => new Float32Array(B)), Pm = Array.from({ length: F }, () => new Float32Array(B));
  const buf = new Array(Math.max(tw, fw));
  for (let k = 0; k < B; k++) for (let f = 0; f < F; f++) {
    const a = Math.max(0, f - (tw >> 1)), b = Math.min(F - 1, f + (tw >> 1)); const v = []; for (let i = a; i <= b; i++) v.push(S.mag[i][k]); Hm[f][k] = medianSmall(v);
  }
  for (let f = 0; f < F; f++) for (let k = 0; k < B; k++) {
    const a = Math.max(0, k - (fw >> 1)), b = Math.min(B - 1, k + (fw >> 1)); const v = []; for (let i = a; i <= b; i++) v.push(S.mag[f][i]); Pm[f][k] = medianSmall(v);
  }
  for (let f = 0; f < F; f++) {
    const p = new Float32Array(B), h = new Float32Array(B);
    for (let k = 0; k < B; k++) { const hh = Hm[f][k] ** 2, pp = Pm[f][k] ** 2, den = hh + pp + 1e-12; p[k] = S.mag[f][k] * (pp / den); h[k] = S.mag[f][k] * (hh / den); }
    P.push(p); H.push(h);
  }
  return { P: { ...S, mag: P }, H: { ...S, mag: H } };
}

// ---------- sound features from a magnitude spectrogram region ----------
// Used for REFERENCE events (hear.mjs) and for SYNTHESISED sounds (forge.mjs match) so both are measured by the same ruler.
export function bandEdges() { return { lo: [30, 250], lm: [250, 1000], mid: [1000, 4000], hi: [4000, 10000], air: [10000, 16000] }; }
export function featuresFromMag(S, sr, i0, i1) {
  const { mag, n, hop, bins } = S, binHz = sr / n, F = Math.min(i1, mag.length), fps = sr / hop;
  i0 = Math.max(0, i0); if (F - i0 < 2) return null;
  const e = new Float64Array(F - i0), k40 = Math.ceil(40 / binHz);
  for (let f = i0; f < F; f++) { let s = 0; for (let k = k40; k < bins; k++) s += mag[f][k] ** 2; e[f - i0] = s; }
  const Edb = Array.from(e, v => 10 * Math.log10(v + 1e-12));
  let pk = 0; for (let i = 1; i < Edb.length; i++) if (Edb[i] > Edb[pk]) pk = i;
  const pdb = Edb[pk];
  let a = pk; while (a > 0 && Edb[a] > pdb - 20) a--;
  let d = pk; while (d < Edb.length - 1 && Edb[d] > pdb - 20) d++;
  let d30 = pk; while (d30 < Edb.length - 1 && Edb[d30] > pdb - 30) d30++;
  const f1 = Math.min(Edb.length, pk + Math.max(2, Math.ceil(0.25 * fps)));
  const avg = new Float64Array(bins);
  for (let i = Math.max(0, pk - 1); i < f1; i++) for (let k = 0; k < bins; k++) avg[k] += mag[i0 + i][k] ** 2;
  const cnt = f1 - Math.max(0, pk - 1);
  let tot = 0, cen = 0; for (let k = k40; k < bins; k++) { avg[k] /= cnt; tot += avg[k]; cen += avg[k] * k * binHz; }
  cen = cen / (tot + 1e-18);
  let bw = 0, acc = 0, roll = 0; for (let k = k40; k < bins; k++) { bw += avg[k] * (k * binHz - cen) ** 2; acc += avg[k]; if (!roll && acc >= 0.85 * tot) roll = k * binHz; }
  bw = Math.sqrt(bw / (tot + 1e-18));
  const kA = Math.ceil(100 / binHz), kB = Math.min(bins - 1, Math.floor(10000 / binHz)); let lg = 0, am = 0, c = 0;
  for (let k = kA; k <= kB; k++) { lg += Math.log(avg[k] + 1e-14); am += avg[k]; c++; }
  const flat = Math.exp(lg / c) / (am / c + 1e-18);
  const bands = {}; for (const [nm, [lo, hi]] of Object.entries(bandEdges())) { let s = 0; for (let k = Math.ceil(lo / binHz); k <= Math.min(bins - 1, Math.floor(hi / binHz)); k++) s += avg[k]; bands[nm] = r3(s / (tot + 1e-18)); }
  // tonal peaks
  const sm = new Float64Array(bins); for (let k = 1; k < bins - 1; k++) sm[k] = (avg[k - 1] + 2 * avg[k] + avg[k + 1]) / 4;
  const peaks = [];
  for (let k = Math.ceil(60 / binHz) + 3; k < Math.min(bins - 3, Math.floor(9000 / binHz)); k++) {
    if (sm[k] > sm[k - 1] && sm[k] >= sm[k + 1]) {
      const loc = []; for (let j = k - 12; j <= k + 12; j++) if (j > 0 && j < bins) loc.push(sm[j]); loc.sort((x, y) => x - y);
      const ratio = 10 * Math.log10((sm[k] + 1e-18) / (loc[loc.length >> 1] + 1e-18));
      if (ratio > 12) peaks.push({ hz: Math.round(k * binHz), db: r2(ratio) });
    }
  }
  peaks.sort((x, y) => y.db - x.db);
  // centroid sweep over the decay (up/down)
  const seg = Math.max(2, d - pk), cent = [];
  for (let q = 0; q < 3; q++) { const s0 = pk + Math.floor(q * seg / 3), s1 = pk + Math.max(Math.floor((q + 1) * seg / 3), Math.floor(q * seg / 3) + 1); let t = 0, cc = 0; for (let i = s0; i < Math.min(s1, Edb.length); i++) for (let k = k40; k < bins; k++) { const v = mag[i0 + i][k] ** 2; t += v; cc += v * k * binHz; } cent.push(t ? cc / t : 0); }
  const sweep = cent[0] > 0 ? (cent[2] - cent[0]) / (cent[0] + cent[2] + 1e-9) * 2 : 0;
  // amplitude modulation (rattle / scrape / wobble)
  const amp = Array.from(e, v => Math.sqrt(v)), span = Math.min(amp.length, Math.ceil(1.2 * fps));
  let modRate = 0, modDepth = 0;
  if (span > 24) {
    const seg2 = amp.slice(pk, Math.max(pk + 24, Math.min(amp.length, pk + span))), w = Math.max(3, Math.round(0.12 * fps)), x = seg2.map((v, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - (w >> 1)); j <= Math.min(seg2.length - 1, i + (w >> 1)); j++) { s += seg2[j]; c++; } return v - s / c; });
    const den = x.reduce((q, v) => q + v * v, 0) + 1e-12, ac = [];
    for (let lag = 0; lag < Math.min(x.length - 4, Math.floor(fps / 3)); lag++) { let q = 0; for (let i = 0; i + lag < x.length; i++) q += x[i] * x[i + lag]; ac.push(q / den); }
    let z = 1; while (z < ac.length && ac[z] > 0) z++;
    let best = 0, bl = 0; for (let lag = Math.max(z, Math.ceil(fps / 45)); lag < ac.length - 1; lag++) if (ac[lag] > ac[lag - 1] && ac[lag] >= ac[lag + 1] && ac[lag] > best) { best = ac[lag]; bl = lag; }
    if (best > 0.3 && bl) { modRate = fps / bl; modDepth = best; }
  }
  return { attackMs: r2((pk - a) / fps * 1000), decay20: r3((d - pk) / fps), dur: r3((d30 - a) / fps), peakDb: r2(pdb), centroid: Math.round(cen), bandwidth: Math.round(bw), rolloff: Math.round(roll),
    flatness: r3(flat), bands, peaks: peaks.slice(0, 4), sweep: r2(sweep), modRate: r2(modRate), modDepth: r2(modDepth), peakFrame: i0 + pk };
}

// Rule-based sound-type guess from features. A HINT for the agent (who also looks at the spectrogram and the picture), never the final word.
export function archetypeGuess(f, ctx = {}) {
  const { attackMs, decay20, dur, centroid, flatness, bands, peaks, sweep, modRate } = f, tonal = flatness < 0.12 && peaks.length > 0, s = [];
  const add = (name, v) => s.push([name, v]);
  if (attackMs < 14 && dur < 0.16) add(centroid > 3500 ? 'tick/click' : 'snap/pop', 0.7 + (centroid > 3000 ? 0.1 : 0));
  if (attackMs < 20 && bands.lo + bands.lm > 0.65 && dur >= 0.12) add(dur > 0.7 ? 'boom/heavy impact' : 'thud/impact', 0.8);
  if (tonal && decay20 > 0.25 && centroid > 1200) add(peaks.length >= 3 ? 'glass/metal ring' : 'ding/chime/tone', 0.75);
  if (tonal && dur < 0.35 && Math.abs(sweep) > 0.25) add('bloop/drip/bubble', 0.7);
  if (!tonal && attackMs >= 60 && dur > 0.25) add(sweep > 0.25 ? 'riser/sweep up' : sweep < -0.25 ? 'falling sweep' : 'whoosh/swish', 0.7);
  if (!tonal && modRate > 8 && dur > 0.3) add(centroid < 900 ? 'rumble/engine' : 'scrape/friction/rattle', 0.7);
  if (!tonal && centroid < 700 && dur > 0.5) add('rumble/drone/low bed', 0.6);
  if (!tonal && attackMs < 40 && centroid >= 700 && centroid < 3000 && dur >= 0.16 && dur < 0.9 && flatness > 0.15) add('wet squelch/splash/cloth', 0.55);
  if (!s.length) add(centroid > 3000 ? 'hiss/air/sizzle' : 'texture/other', 0.3);
  s.sort((a, b) => b[1] - a[1]);
  return s.slice(0, 2).map(([name, score]) => ({ name, score: r2(score) }));
}
