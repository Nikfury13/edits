#!/usr/bin/env node
// EARS for the agent. Measures the sound of a reference video: every sound-effect event (even under the narrator), the ambience/music bed,
// loudness, and how the sounds sit against the voice. Pure maths on the real audio, so it works with ANY model (no audio-capable model needed).
// Usage: node hear.mjs refs/<style> [--out refs/<style>/dna] [--cuts 1.2,3.4,..] [--words words.json]
// Writes per video: <name>.hear.json, <name>.hear.md, <name>_spectrogram.png (events marked), <name>_events.jpg (the picture at each event)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { args, listVideos, slug, decodeAudio, stft, hpss, fft, featuresFromMag, archetypeGuess, loudnessStats, mean, median, pct, db, r2, r3, probeDur, clamp } from './dsp.mjs';
import { contactSheet } from '../../style-cloner/scripts/lib.mjs';

const SR = 32000, N = 1024, HOP = 256, FPS = SR / HOP;

// Is this frame a voice? Cepstral peak in the 80-400 Hz range of the log spectrum below 4 kHz (harmonics = periodic ripple).
function voicing(S) {
  const out = new Float32Array(S.frames), re = new Float64Array(256), im = new Float64Array(256);
  for (let f = 0; f < S.frames; f++) {
    const m = S.mag[f]; let en = 0;
    for (let k = 0; k <= 128; k++) { const v = Math.log(m[k] + 1e-5); re[k] = v; if (k > 0 && k < 128) re[256 - k] = v; im[k] = 0; if (k > 0 && k < 128) im[256 - k] = 0; if (k >= 3 && k < 110) en += m[k] ** 2; }
    fft(re, im);
    const c = []; for (let q = 20; q <= 100; q++) c.push(re[q]);
    const mu = mean(c), sd = Math.sqrt(mean(c.map(v => (v - mu) ** 2))) + 1e-9, mx = Math.max(...c);
    out[f] = (mx - mu) / sd * (en > 1e-5 ? 1 : 0);
  }
  return out;
}

function analyse(file, opt) {
  const name = slug(file), dur = probeDur(file), x = decodeAudio(file, { sr: SR });
  if (!x.length) return null;
  const S = stft(x, { n: N, hop: HOP }), { P } = hpss(S, { tw: 25, fw: 15 });
  const voicedScore = voicing(S), F = S.frames;
  // frame energy (full signal), dB
  const k40 = Math.ceil(40 / (SR / N)), eAll = new Float32Array(F);
  for (let f = 0; f < F; f++) { let s = 0; for (let k = k40; k < S.bins; k++) s += S.mag[f][k] ** 2; eAll[f] = 10 * Math.log10(s + 1e-12); }
  const eSorted = [...eAll].sort((a, b) => a - b), eHi = eSorted[Math.floor(F * 0.9)];
  const voiced = new Uint8Array(F);
  for (let f = 0; f < F; f++) voiced[f] = voicedScore[f] > 3.3 && eAll[f] > eHi - 28 ? 1 : 0;
  // smooth: fill gaps < 60 ms, drop runs < 50 ms
  for (let f = 1; f < F - 1;) { if (!voiced[f]) { let j = f; while (j < F && !voiced[j]) j++; if (j - f < 8 && f > 0 && j < F) for (let i = f; i < j; i++) voiced[i] = 1; f = j + 1; } else f++; }
  const voicedFrac = mean(Array.from(voiced));
  const voiceDb = median(Array.from(eAll).filter((_, f) => voiced[f]));
  // novelty on the percussive part: mid/high band and low band
  const bandE = (M, lo, hi) => { const a = Math.ceil(lo / (SR / N)), b = Math.min(S.bins - 1, Math.floor(hi / (SR / N))), o = new Float32Array(F); for (let f = 0; f < F; f++) { let s = 0; for (let k = a; k <= b; k++) s += M.mag[f][k] ** 2; o[f] = 10 * Math.log10(s + 1e-11); } return o; };
  const eMid = bandE(P, 250, 10000), eLow = bandE(P, 35, 250);
  const flux = new Float32Array(F);
  for (let f = 6; f < F; f++) {
    const bm = mean([eMid[f - 6], eMid[f - 5], eMid[f - 4], eMid[f - 3]]), bl = mean([eLow[f - 6], eLow[f - 5], eLow[f - 4], eLow[f - 3]]);
    flux[f] = Math.max(0, Math.max(eMid[f] - bm, (eLow[f] - bl) * 0.85));
  }
  const fl = Array.from(flux).filter(v => v > 0), med = median(Array.from(flux)), mad = median(Array.from(flux).map(v => Math.abs(v - med))) * 1.4826 + 0.5;
  const thr = Math.max(7, med + 4 * mad), minGap = Math.round(0.11 * FPS);
  const peaks = [];
  for (let f = 6; f < F - 3; f++) if (flux[f] > thr && flux[f] >= flux[f - 1] && flux[f] >= flux[f + 1]) {
    if (peaks.length && f - peaks[peaks.length - 1] < minGap) { if (flux[f] > flux[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = f; } else peaks.push(f);
  }
  const events = [];
  const cuts = opt.cuts ? String(opt.cuts).split(',').map(Number).filter(Number.isFinite) : [];
  for (let n = 0; n < peaks.length; n++) {
    const f = peaks[n], next = peaks[n + 1] ?? F, i0 = Math.max(0, f - 2), i1 = Math.min(F, Math.min(next - 1, f + Math.round(1.5 * FPS)));
    const vfrac = mean(Array.from(voiced.slice(i0, Math.min(F, f + 12))));
    const useP = vfrac > 0.25, M = useP ? P : S, ft = featuresFromMag(M, SR, i0, i1);
    if (!ft) continue;
    const t = f / FPS, level = ft.peakDb - voiceDb, plosive = voiced.slice(f + 1, f + 7).some(v => v) && !voiced.slice(Math.max(0, f - 6), f).some(v => v);
    const e = { t: r3(t), dur: ft.dur, attackMs: ft.attackMs, decay20: ft.decay20, centroid: ft.centroid, bandwidth: ft.bandwidth, flatness: ft.flatness, bands: ft.bands, peaks: ft.peaks, sweep: ft.sweep, modRate: ft.modRate,
      levelVsVoiceDb: r2(level), underVoice: useP, maybeSpeechConsonant: plosive, strength: r2(flux[f]), guess: archetypeGuess(ft) };
    if (cuts.length) e.nearestCutMs = Math.round(Math.min(...cuts.map(c => Math.abs(c - t))) * 1000);
    events.push(e);
  }
  // bed: what is always there (music pad, room tone, wind): low percentile per bin
  const bed = new Float64Array(S.bins);
  for (let k = 0; k < S.bins; k++) { const col = new Float32Array(F); for (let f = 0; f < F; f++) col[f] = S.mag[f][k] ** 2; bed[k] = pct(Array.from(col), 0.12); }
  let bt = 0; for (let k = k40; k < S.bins; k++) bt += bed[k];
  const bedDb = 10 * Math.log10(bt + 1e-12), bands = {};
  for (const [nm, [lo, hi]] of Object.entries({ lo: [30, 250], lm: [250, 1000], mid: [1000, 4000], hi: [4000, 10000], air: [10000, 16000] })) { let s = 0; for (let k = Math.ceil(lo / (SR / N)); k <= Math.min(S.bins - 1, Math.floor(hi / (SR / N))); k++) s += bed[k]; bands[nm] = r3(s / (bt + 1e-18)); }
  const tones = [];
  for (let k = 8; k < 300; k++) if (bed[k] > bed[k - 1] && bed[k] >= bed[k + 1]) { const loc = []; for (let j = k - 10; j <= k + 10; j++) loc.push(bed[j]); loc.sort((a, b) => a - b); const r = 10 * Math.log10((bed[k] + 1e-18) / (loc[10] + 1e-18)); if (r > 9) tones.push({ hz: Math.round(k * SR / N), db: r2(r) }); }
  tones.sort((a, b) => b.db - a.db);
  // tempo of the bed (music): autocorrelation of the harmonic low band envelope
  const lowEnv = Array.from(bandE(S, 40, 400), v => Math.pow(10, v / 20)), lm = mean(lowEnv), le = lowEnv.map(v => v - lm), den = le.reduce((s, v) => s + v * v, 0) + 1e-9;
  let bpm = 0, bpmStrength = 0;
  for (let lag = Math.round(FPS * 60 / 180); lag <= Math.round(FPS * 60 / 60); lag++) { let s = 0; for (let i = 0; i + lag < le.length; i++) s += le[i] * le[i + lag]; const r = s / den; if (r > bpmStrength) { bpmStrength = r; bpm = 60 * FPS / lag; } }
  // gaps: silence between words shows how loud the bed is when the voice is out
  const gapDb = Array.from(eAll).filter((_, f) => !voiced[f]), gapLevel = gapDb.length ? median(gapDb) : null;
  const L = loudnessStats(file);
  const hist = {}; for (const e of events) { const g = e.guess[0].name; hist[g] = (hist[g] || 0) + 1; }
  // under the voice, speech itself looks like events: keep only strong, non-consonant ones (top third of under-voice strength)
  const uv = events.filter(e => e.underVoice).map(e => e.strength), uvThr = uv.length ? Math.max(pct(uv, 0.66), thr + 2) : 0;
  for (const e of events) { e.confidence = !e.underVoice ? 'clean' : (e.strength >= uvThr && !e.maybeSpeechConsonant ? 'under-voice' : 'doubtful'); }
  const real = events.filter(e => e.confidence !== 'doubtful');
  const summary = {
    duration: r2(dur), loudness: L, voicedFraction: r2(voicedFrac), speechLevelDb: r2(voiceDb),
    events: { count: real.length, per10s: r2(real.length / dur * 10), underVoiceShare: r2(real.filter(e => e.underVoice).length / Math.max(1, real.length)), typeHistogram: hist,
      medianAttackMs: r2(median(real.map(e => e.attackMs))), medianDecay20: r2(median(real.map(e => e.decay20))), medianCentroid: Math.round(median(real.map(e => e.centroid))),
      levelVsVoiceDb: { median: r2(median(real.map(e => e.levelVsVoiceDb))), p10: r2(pct(real.map(e => e.levelVsVoiceDb), 0.1)), p90: r2(pct(real.map(e => e.levelVsVoiceDb), 0.9)) },
      ...(cuts.length ? { shareWithin80msOfCut: r2(real.filter(e => e.nearestCutMs <= 80).length / Math.max(1, real.length)) } : {}) },
    bed: { levelVsVoiceDb: r2(bedDb - voiceDb), gapLevelVsVoiceDb: gapLevel === null ? null : r2(gapLevel - voiceDb), bands, steadyTones: tones.slice(0, 5), tempoBpm: bpmStrength > 0.35 ? Math.round(bpm) : null, tempoStrength: r2(bpmStrength) },
    stereo: null,
  };
  return { name, file, summary, events };
}

const a = args(), files = listVideos(a._);
if (!files.length) { console.error('usage: node hear.mjs refs/<style> [--out dir] [--cuts t1,t2]'); process.exit(1); }
const out = a.out || path.join(fs.statSync(a._[0]).isDirectory() ? a._[0] : path.dirname(a._[0]), 'dna');
fs.mkdirSync(out, { recursive: true });
const all = [];
for (const file of files) {
  process.stdout.write(`hearing ${path.basename(file)} ... `);
  const r = analyse(file, a); if (!r) { console.log('no audio'); continue; }
  fs.writeFileSync(path.join(out, `${r.name}.hear.json`), JSON.stringify(r, null, 1));
  // spectrogram with event ticks
  const W = 1600, H = 420, ticks = r.events.filter(e => e.confidence !== 'doubtful').map(e => `drawbox=x=${Math.round(e.t / r.summary.duration * W)}:y=0:w=2:h=14:color=white@0.95:t=fill`).join(',');
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-lavfi', `showspectrumpic=s=${W}x${H}:legend=0:scale=log:fscale=log${ticks ? ',' + ticks : ''}`, path.join(out, `${r.name}_spectrogram.png`)]);
  // picture at each strongest event (so the agent can say WHAT happened on screen)
  const top = [...r.events].filter(e => e.confidence !== 'doubtful').sort((p, q) => q.strength - p.strength).slice(0, 24).sort((p, q) => p.t - q.t);
  if (top.length && /\.(mp4|mov|m4v|webm|mkv)$/i.test(file)) contactSheet(file, top.map(e => Math.min(r.summary.duration - 0.1, e.t + 0.06)), path.join(out, `${r.name}_events.jpg`), 6, 300);
  const s = r.summary, md = [`# Sound DNA: ${r.name}`, '',
    `Loudness ${s.loudness.lufs} LUFS (LRA ${s.loudness.lra}, true peak ${s.loudness.truePeak}) · narrator speaks ${Math.round(s.voicedFraction * 100)}% of the time`,
    `SFX events: ${s.events.count} (${s.events.per10s} per 10 s), ${Math.round(s.events.underVoiceShare * 100)}% land while the voice talks · level vs voice median ${s.events.levelVsVoiceDb.median} dB (p10 ${s.events.levelVsVoiceDb.p10}, p90 ${s.events.levelVsVoiceDb.p90})`,
    `Typical event: attack ${s.events.medianAttackMs} ms, decay-20dB ${s.events.medianDecay20} s, centroid ${s.events.medianCentroid} Hz`,
    `Types heard: ${Object.entries(s.events.typeHistogram).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} x${v}`).join(', ')}`,
    `Bed (always-on layer): ${s.bed.levelVsVoiceDb} dB vs voice, bands ${JSON.stringify(s.bed.bands)}, steady tones ${s.bed.steadyTones.map(t => t.hz + 'Hz').join(', ') || 'none'}, tempo ${s.bed.tempoBpm ?? 'none'}`, '',
    '| # | t (s) | guess | dur | attack ms | decay s | centroid | flat | vs voice dB | confidence | notes |', '|---|---|---|---|---|---|---|---|---|---|---|',
    ...r.events.filter(e => e.confidence !== 'doubtful').map((e, i) => `| ${i + 1} | ${e.t} | ${e.guess.map(g => g.name).join(' / ')} | ${e.dur} | ${e.attackMs} | ${e.decay20} | ${e.centroid} | ${e.flatness} | ${e.levelVsVoiceDb} | ${e.confidence} | ${e.maybeSpeechConsonant ? 'maybe a speech consonant' : ''}${e.modRate ? ' wobble ' + e.modRate + 'Hz' : ''}${e.peaks[0] ? ' tone ' + e.peaks[0].hz + 'Hz' : ''} |`)];
  fs.writeFileSync(path.join(out, `${r.name}.hear.md`), md.join('\n') + '\n');
  all.push(r); console.log(`${s.events.count} events, ${s.loudness.lufs} LUFS`);
}
fs.writeFileSync(path.join(out, 'hear.all.json'), JSON.stringify(all.map(r => ({ name: r.name, summary: r.summary })), null, 1));
console.log(`Sound DNA written to ${out}. Now LOOK at each *_spectrogram.png and *_events.jpg and fill the cause table (skills/style-master/SKILL.md, step A3).`);
