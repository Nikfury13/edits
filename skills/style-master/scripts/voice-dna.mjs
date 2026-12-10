#!/usr/bin/env node
// VOICE PROFILER. Measures how a narrator sounds and delivers: pitch centre and range (semitones), brightness, syllable rate, pauses, emphasis,
// how phrases end (falling or rising), and how "machine-regular" the timing is. Then ranks candidate voices (the audition files) by how close
// they are to the reference, so the voice is chosen by numbers + ear, not by luck.
//   node voice-dna.mjs refs/<style> [--out refs/<style>/dna]              profile the narrator of every reference
//   node voice-dna.mjs --rank <dir with wavs> --ref refs/<style>/dna/voice.all.json    rank voice-audition.mjs output against the reference
//   node voice-dna.mjs --file x.wav                                       profile one audio file
import fs from 'node:fs';
import path from 'node:path';
import { args, listVideos, slug, decodeAudio, fft, mean, std, median, pct, r2, r3, db, clamp, loudnessStats } from './dsp.mjs';

const SR = 16000, FR = 640, HP = 160; // 40 ms window, 10 ms hop
export function profile(file) {
  const x = decodeAudio(file, { sr: SR }), F = Math.floor((x.length - FR) / HP) + 1;
  if (F < 50) return null;
  const e = new Float32Array(F), f0 = new Float32Array(F), nac = new Float32Array(F), cen = new Float32Array(F);
  const lo = Math.round(SR / 400), hi = Math.round(SR / 70), w = new Float32Array(FR); for (let i = 0; i < FR; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FR);
  const N = 1024, re = new Float64Array(N), im = new Float64Array(N);
  for (let f = 0; f < F; f++) {
    const o = f * HP; let en = 0; for (let i = 0; i < FR; i++) { const v = x[o + i] * w[i]; en += v * v; }
    e[f] = 10 * Math.log10(en / FR + 1e-12);
  }
  const eMax = pct(Array.from(e), 0.95), gate = eMax - 22;
  // pitch via FFT autocorrelation, only on frames loud enough
  for (let f = 0; f < F; f++) {
    if (e[f] < gate) continue;
    const o = f * HP; re.fill(0); im.fill(0); for (let i = 0; i < FR; i++) re[i] = x[o + i] * w[i];
    fft(re, im);
    let cs = 0, ct = 0; for (let k = 1; k < N / 2; k++) { const m = re[k] * re[k] + im[k] * im[k]; cs += m * k * SR / N; ct += m; } cen[f] = cs / (ct + 1e-12);
    for (let k = 0; k < N; k++) { re[k] = re[k] * re[k] + im[k] * im[k]; im[k] = 0; } fft(re, im); // power -> autocorr
    const r0 = re[0] + 1e-12; let best = 0, bl = 0; for (let l = lo; l <= hi; l++) { const v = re[l] / r0; if (v > best && v >= re[l - 1] / r0 && v >= re[l + 1] / r0) { best = v; bl = l; } }
    if (best > 0.45 && bl) { const l = bl, a = re[l - 1], b = re[l], c = re[l + 1], d = a - 2 * b + c, sh = Math.abs(d) > 1e-12 ? 0.5 * (a - c) / d : 0; f0[f] = SR / (l + sh); nac[f] = best; }
  }
  const voicedF0 = Array.from(f0).filter(v => v > 0), st = voicedF0.map(v => 12 * Math.log2(v / 100));
  if (voicedF0.length < 30) return null;
  const med = median(voicedF0), lo10 = pct(voicedF0, 0.1), hi90 = pct(voicedF0, 0.9);
  // syllable nuclei = peaks of the smoothed envelope while voiced
  const sm = Array.from(e, (_, i) => mean(Array.from(e.slice(Math.max(0, i - 2), i + 3)))), nuc = [];
  for (let i = 3; i < F - 3; i++) if (f0[i] > 0 && sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > gate + 4 && (!nuc.length || i - nuc[nuc.length - 1] > 12)) nuc.push(i);
  // speech spans and pauses (long low-energy stretches between voiced material; the bed is allowed to be there)
  const voicedMask = Array.from(f0, (v, i) => v > 0 || e[i] > eMax - 14);
  const pauses = []; let run = 0, started = false, firstV = voicedMask.indexOf(true), lastV = voicedMask.lastIndexOf(true);
  for (let i = Math.max(0, firstV); i <= lastV; i++) { if (!voicedMask[i]) run++; else { if (run >= 12) pauses.push(run * 0.01); run = 0; } }
  const speakSec = (lastV - firstV) / 100, activeSec = Array.from(voicedMask.slice(firstV, lastV)).filter(Boolean).length / 100;
  const gaps = nuc.slice(1).map((v, i) => (v - nuc[i]) * 0.01), cv = gaps.length ? std(gaps) / mean(gaps) : 0;
  // emphasis: syllable peaks that are both louder and higher than their neighbourhood
  let emph = 0; nuc.forEach(i => { const near = nuc.filter(j => Math.abs(j - i) < 150 && j !== i); if (near.length && sm[i] > mean(near.map(j => sm[j])) + 3 && f0[i] > mean(near.map(j => f0[j] || med)) * 1.12) emph++; });
  // phrase endings: last voiced pitch before each pause vs 300 ms earlier
  let fall = 0, rise = 0, flat = 0; { let i = firstV; const marks = []; run = 0; for (let k = firstV; k <= lastV; k++) { if (!voicedMask[k]) run++; else { if (run >= 15) marks.push(k - run); run = 0; } } for (const m of marks) { const a = Array.from(f0.slice(Math.max(0, m - 8), m)).filter(v => v > 0), b = Array.from(f0.slice(Math.max(0, m - 40), Math.max(0, m - 20))).filter(v => v > 0); if (a.length && b.length) { const d = 12 * Math.log2(mean(a) / mean(b)); if (d < -1) fall++; else if (d > 1) rise++; else flat++; } } }
  const tilt = (() => { const v = Array.from(cen).filter(c => c > 0); return median(v); })();
  const L = loudnessStats(file);
  return { seconds: r2(x.length / SR), f0MedianHz: Math.round(med), f0RangeSemitones: r2(12 * Math.log2(hi90 / lo10)), f0P10: Math.round(lo10), f0P90: Math.round(hi90), f0StdSemitones: r2(std(st)),
    voicedShare: r2(voicedF0.length / Math.max(1, lastV - firstV)), syllablesPerSec: r2(nuc.length / Math.max(0.1, speakSec)), articulationRate: r2(nuc.length / Math.max(0.1, activeSec)),
    pausesPerMin: r2(pauses.length / Math.max(1, speakSec) * 60), meanPauseSec: r2(mean(pauses) || 0), p90PauseSec: r2(pct(pauses, 0.9)), speechShare: r2(activeSec / Math.max(0.1, speakSec)),
    spectralCentroidHz: Math.round(tilt), emphasisPerMin: r2(emph / Math.max(1, speakSec) * 60), timingRegularityCV: r2(cv), phraseEnds: { falling: fall, rising: rise, level: flat },
    machineLike: std(st) < 2.6 && cv < 0.42 ? 'likely synthetic or very flat (low pitch movement, very even timing)' : 'natural-sounding variation', loudness: L };
}

const a = args();
if (a.rank) {
  const ref = JSON.parse(fs.readFileSync(a.ref, 'utf8')), R = ref.consensus || ref, rows = [];
  for (const f of fs.readdirSync(a.rank).filter(f => /\.wav$/i.test(f) && !/^all_voices/.test(f))) {
    const p = profile(path.join(a.rank, f)); if (!p) continue;
    const d = 1.6 * Math.abs(Math.log2(p.f0MedianHz / R.f0MedianHz)) * 12 / 6 + 0.8 * Math.abs(p.f0RangeSemitones - R.f0RangeSemitones) / 6 + 0.9 * Math.abs(Math.log2(p.spectralCentroidHz / R.spectralCentroidHz)) * 2 + 0.7 * Math.abs(p.articulationRate - R.articulationRate) / 3;
    rows.push({ voice: f.replace(/\.wav$/i, ''), distance: r2(d), f0: p.f0MedianHz, range: p.f0RangeSemitones, centroid: p.spectralCentroidHz, artic: p.articulationRate });
  }
  rows.sort((x, y) => x.distance - y.distance);
  console.log(`Reference narrator: ${R.f0MedianHz} Hz, range ${R.f0RangeSemitones} st, centroid ${R.spectralCentroidHz} Hz, articulation ${R.articulationRate} syll/s\nClosest voices first (lower = closer). Then LISTEN to the top 3 and let the human pick:`);
  for (const r of rows) console.log(`  ${r.voice.padEnd(12)} dist ${r.distance}  f0 ${r.f0} Hz  range ${r.range} st  centroid ${r.centroid} Hz  artic ${r.artic}`);
  process.exit(0);
}
if (a.file) { console.log(JSON.stringify(profile(a.file), null, 1)); process.exit(0); }
const files = listVideos(a._).filter(f => /\.(mp4|mov|m4v|webm|mkv|wav|mp3|m4a)$/i.test(f));
if (!files.length) { console.error('usage: node voice-dna.mjs refs/<style> [--out dir]'); process.exit(1); }
const out = a.out || path.join(fs.statSync(a._[0]).isDirectory() ? a._[0] : path.dirname(a._[0]), 'dna');
fs.mkdirSync(out, { recursive: true });
const all = [];
for (const file of files) { process.stdout.write(`listening to the narrator of ${path.basename(file)} ... `); const p = profile(file); if (!p) { console.log('no clear voice'); continue; } all.push({ name: slug(file), ...p }); console.log(`${p.f0MedianHz} Hz, range ${p.f0RangeSemitones} st, ${p.articulationRate} syll/s, ${p.machineLike.split(' ')[0]}`); }
const med = k => r2(median(all.map(p => p[k])));
const consensus = all.length ? Object.fromEntries(['f0MedianHz', 'f0RangeSemitones', 'f0StdSemitones', 'syllablesPerSec', 'articulationRate', 'pausesPerMin', 'meanPauseSec', 'p90PauseSec', 'speechShare', 'spectralCentroidHz', 'emphasisPerMin', 'timingRegularityCV'].map(k => [k, med(k)])) : {};
fs.writeFileSync(path.join(out, 'voice.all.json'), JSON.stringify({ consensus, perVideo: all }, null, 1));
fs.writeFileSync(path.join(out, 'voice.md'), ['# Narrator DNA', '', `Consensus over ${all.length} videos: ${JSON.stringify(consensus)}`, '', ...all.map(p => `- ${p.name}: ${p.f0MedianHz} Hz (p10 ${p.f0P10}, p90 ${p.f0P90}), range ${p.f0RangeSemitones} st, ${p.syllablesPerSec} syll/s overall, ${p.articulationRate} while speaking, ${p.pausesPerMin} pauses/min (mean ${p.meanPauseSec}s), emphasis ${p.emphasisPerMin}/min, endings ${JSON.stringify(p.phraseEnds)}, centroid ${p.spectralCentroidHz} Hz, ${p.machineLike}`), ''].join('\n'));
console.log(`Narrator DNA written to ${out}/voice.all.json`);
