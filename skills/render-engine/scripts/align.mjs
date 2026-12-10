// Word timing for any voiceover. Shared by tts.mjs, voice-import.mjs and measure.mjs.
//
// Why: captions and cuts must land on the exact moment each word is SAID. Guessing from syllables drifts by
// 0.1-0.3 s, which is visible. This listens to the audio with a small free speech-recognition model that runs on
// this computer (Whisper via transformers.js, about 75 MB, downloaded once, no account, no key) and then matches
// what it heard to the script word by word, so even a wrong or missing word from the recogniser cannot break it.
// If the model can't load (no internet on first run), every caller falls back to the old syllable timing.
import './env.mjs';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

// ---- text helpers (pure, tested) ------------------------------------------------------------------
const ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tens = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const say = x => x < 20 ? ones[x] : x < 100 ? tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '') : x < 1000 ? ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + say(x % 100) : '') : x < 1e6 ? say(Math.floor(x / 1000)) + ' thousand' + (x % 1000 ? ' ' + say(x % 1000) : '') : String(x);
export const spokenNumber = d => { const x = +d; return (x >= 1100 && x < 2100 && d.length === 4) ? say(Math.floor(x / 100)) + ' ' + say(x % 100) : say(x); };
export const spoken = w => w.replace(/\d+/g, d => spokenNumber(d));
export const syllables = w => Math.max(1, (spoken(w).toLowerCase().match(/[aeiouy]+/g) || []).length) + (/[,.:;!?…]$/.test(w) ? 0.8 : 0);
export const norm = w => spoken(String(w)).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '');
// how many ASR tokens a script word is likely to become ("1954" -> "nineteen fifty four" = 3)
const spokenCount = w => Math.max(1, spoken(w).split(/\s+/).filter(Boolean).length);

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const sim = (a, b) => { if (!a || !b) return 0; if (a === b) return 1; const L = Math.max(a.length, b.length); return L >= 4 && lev(a, b) <= Math.floor(L / 4) ? 0.7 : 0; };

/**
 * alignScript(lines, heard, opts)
 *   lines: [{ id, text }]   the script, one entry per spoken line
 *   heard: [{ w, t, e }]    words with start/end seconds from speech recognition (any wrong or missing words are fine)
 *   opts:  { start, end }   where speech starts/ends in the audio (used to interpolate words the recogniser missed)
 * Returns { words:[{w,t,e,line}], lines:[{id,start,seconds,words}], matched, ratio }
 * Needleman-Wunsch over normalised tokens: each script word is matched to at most one heard word. Script words with
 * no match get a time interpolated between their matched neighbours, weighted by syllables.
 */
export function alignScript(lines, heard, opts = {}) {
  const sw = [];                                  // flattened script words
  for (const l of lines) for (const w of l.text.split(/\s+/).filter(Boolean)) sw.push({ w, n: norm(spoken(w).split(/\s+/)[0] || w), line: l.id });  // numbers match their first spoken word
  const hw = heard.map(h => ({ ...h, n: norm(h.w) })).filter(h => h.n);
  const N = sw.length, M = hw.length;
  // dynamic programming: score matrix with gap penalty -0.5, match +2*sim, mismatch -1
  const S = Array.from({ length: N + 1 }, () => new Float32Array(M + 1)), B = Array.from({ length: N + 1 }, () => new Uint8Array(M + 1));
  for (let i = 1; i <= N; i++) { S[i][0] = -0.5 * i; B[i][0] = 1; }
  for (let j = 1; j <= M; j++) { S[0][j] = -0.5 * j; B[0][j] = 2; }
  for (let i = 1; i <= N; i++) for (let j = 1; j <= M; j++) {
    const s = sim(sw[i - 1].n, hw[j - 1].n), diag = S[i - 1][j - 1] + (s > 0 ? 2 * s : -1), up = S[i - 1][j] - 0.5, left = S[i][j - 1] - 0.5;
    if (diag >= up && diag >= left) { S[i][j] = diag; B[i][j] = 0; } else if (up >= left) { S[i][j] = up; B[i][j] = 1; } else { S[i][j] = left; B[i][j] = 2; }
  }
  const hit = new Array(N).fill(-1); let i = N, j = M;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && B[i][j] === 0) { if (sim(sw[i - 1].n, hw[j - 1].n) > 0) hit[i - 1] = j - 1; i--; j--; }
    else if (i > 0 && (j === 0 || B[i][j] === 1)) i--; else j--;
  }
  // multi-word numbers: "1954" matched to "nineteen" -> extend the end to the last spoken token when they follow directly
  const t0 = opts.start ?? (hw[0]?.t ?? 0), t1 = opts.end ?? (hw.at(-1)?.e ?? t0 + 1);
  const T = new Array(N), E = new Array(N);
  for (let k = 0; k < N; k++) if (hit[k] >= 0) {
    T[k] = hw[hit[k]].t; E[k] = hw[hit[k]].e;
    const extra = spokenCount(sw[k].w) - 1;
    if (extra > 0 && hit[k] + extra < M && !hit.includes(hit[k] + 1)) E[k] = hw[Math.min(M - 1, hit[k] + extra)].e;
  }
  // fill the gaps by syllable weight between known neighbours
  let k = 0;
  while (k < N) {
    if (T[k] !== undefined) { k++; continue; }
    let a = k; while (k < N && T[k] === undefined) k++;                       // gap = a .. k-1
    const left = a > 0 ? E[a - 1] : t0, right = k < N ? T[k] : t1;
    const wts = []; for (let q = a; q < k; q++) wts.push(syllables(sw[q].w));
    const tot = wts.reduce((x, y) => x + y, 0); let c = 0;
    for (let q = a; q < k; q++) { const w = wts[q - a]; T[q] = left + (right - left) * (c / tot); E[q] = left + (right - left) * ((c + w * 0.85) / tot); c += w; }
  }
  const words = sw.map((x, q) => ({ w: x.w, t: +T[q].toFixed(3), e: +Math.max(E[q], T[q] + 0.05).toFixed(3), line: x.line }));
  // never let times go backwards (a wrong match can do that)
  for (let q = 1; q < words.length; q++) if (words[q].t < words[q - 1].t) { words[q].t = words[q - 1].t + 0.001; words[q].e = Math.max(words[q].e, words[q].t + 0.05); }
  const lineOut = lines.map(l => { const ws = words.filter(x => x.line === l.id); return { id: l.id, text: l.text, words: ws.length, start: ws[0]?.t ?? 0, end: ws.at(-1)?.e ?? 0, seconds: ws.length ? +(ws.at(-1).e - ws[0].t).toFixed(3) : 0 }; });
  const matched = hit.filter(x => x >= 0).length;
  return { words, lines: lineOut, matched, ratio: N ? matched / N : 0 };
}

// ---- speech recognition (optional, needs @huggingface/transformers, which kokoro-js already installs) -------
let _asr = null;
export async function loadRecogniser(model = 'Xenova/whisper-base.en') {
  if (_asr) return _asr;
  let pipeline;
  try { ({ pipeline } = await import('@huggingface/transformers')); } catch { return null; }
  try { _asr = await pipeline('automatic-speech-recognition', model); return _asr; }
  catch (e) { console.log(`(word timing: could not load the recogniser, ${String(e && e.message || e).slice(0, 120)}; using syllable timing)`); return null; }
}

export function readSamples16k(file, start = 0, seconds = 0) {
  const args = ['-v', 'error', '-y', ...(start ? ['-ss', String(start)] : []), ...(seconds ? ['-t', String(seconds)] : []), '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'];
  const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 29 });
  if (r.status !== 0 || !r.stdout?.length) return null;
  const b = r.stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength - (b.byteLength % 4)));
}

/** transcribe(audioFile) -> [{ w, t, e }] or null when the recogniser is unavailable. */
export async function transcribe(file, { start = 0, seconds = 0 } = {}) {
  const asr = await loadRecogniser(); if (!asr) return null;
  const pcm = readSamples16k(file, start, seconds); if (!pcm) return null;
  try {
    const out = await asr(pcm, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 });
    return (out.chunks || []).map(c => ({ w: String(c.text).trim(), t: +(c.timestamp[0] + start).toFixed(3), e: +((c.timestamp[1] ?? c.timestamp[0] + 0.3) + start).toFixed(3) })).filter(x => x.w);
  } catch (e) { console.log(`(word timing: recognition failed, ${String(e && e.message || e).slice(0, 120)}; using syllable timing)`); return null; }
}
