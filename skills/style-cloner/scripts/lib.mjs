import '../../render-engine/scripts/env.mjs';
import os from 'node:os';
// Shared helpers for the Style Lab scripts. Needs ffmpeg + ffprobe on PATH (brew install ffmpeg).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: opts.binary ? 'buffer' : 'utf8', maxBuffer: 1 << 30, ...opts });
  if (r.error) throw new Error(`${cmd} failed to start: ${r.error.message}. Is it installed?`);
  return r;
}

export function probe(file) {
  const r = run('ffprobe', ['-v', 'error', '-show_entries',
    'format=duration:stream=codec_type,width,height,r_frame_rate', '-of', 'json', file]);
  const j = JSON.parse(r.stdout || '{}');
  const v = (j.streams || []).find(s => s.codec_type === 'video') || {};
  const a = (j.streams || []).find(s => s.codec_type === 'audio');
  const [n, d] = String(v.r_frame_rate || '0/1').split('/').map(Number);
  return { duration: +(+j.format?.duration || 0).toFixed(3), width: v.width, height: v.height,
    fps: d ? +(n / d).toFixed(3) : 0, hasAudio: !!a };
}

// Hard cuts via ffmpeg scene score. threshold 0.25-0.35 works for most edited videos.
// Shot changes. Two detectors combined:
//  1. hard cuts (ffmpeg scene score)
//  2. fast transitions: Rick's Clips / Zack D. style whip-pans and blur wipes take ~5 frames, which hard-cut
//     detection misses completely (it found 2 shots in a 65 s Rick's video that has ~37). This compares coarse
//     colour histograms of 4 screen quarters 0.2 s apart, so camera moves inside a shot don't count but a new shot does.
//     Tuned Dec 2026 on Rick's Clips refs: 10/12 hand-counted cuts found, mean shot 1.76 s vs 1.7 s by hand.
export function detectCuts(file, threshold = 0.3, minGap = 0.4) {
  const r = run('ffmpeg', ['-hide_banner', '-i', file, '-vf', `scale=320:-2,select='gt(scene,${threshold})',showinfo`, '-an', '-f', 'null', '-']);
  const hard = [...(r.stderr || '').matchAll(/pts_time:([0-9.]+)/g)].map(m => +m[1]);
  const FPS = 10, w = 48, h = 84, gap = 2;
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${FPS},scale=${w}:${h}`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
  const n = raw ? Math.floor(raw.length / (w * h * 3)) : 0, H = [];
  for (let f = 0; f < n; f++) {
    const hist = new Float32Array(4 * 64), o = f * w * h * 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = o + (y * w + x) * 3, bin = ((raw[i] >> 6) << 4) | ((raw[i + 1] >> 6) << 2) | (raw[i + 2] >> 6);
      hist[((y < h / 2 ? 0 : 2) + (x < w / 2 ? 0 : 1)) * 64 + bin] += 4 / (w * h);
    }
    H.push(hist);
  }
  const d = new Float32Array(n);
  for (let i = gap; i < n; i++) { let s = 0; for (let k = 0; k < H[i].length; k++) s += Math.abs(H[i][k] - H[i - gap][k]); d[i] = s / 2; }
  const sorted = [...d.slice(gap)].sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0;
  const thr = Math.max(0.6, med * 2), soft = [];
  for (let i = gap; i < n;) {
    if (d[i] > thr) { let j = i; while (j + 1 < n && d[j + 1] > thr * 0.7) j++; let k = i; for (let m = i; m <= j; m++) if (d[m] > d[k]) k = m; soft.push((k - gap / 2) / FPS); i = j + 1; }
    else i++;
  }
  const out = [];
  for (const t of [...hard, ...soft].sort((a, b) => a - b)) if (!out.length || t - out[out.length - 1] >= minGap) out.push(+t.toFixed(3));
  return out;
}

export function shotStats(cuts, duration) {
  const edges = [0, ...cuts.filter(t => t > 0.05 && t < duration - 0.05), duration];
  const lens = edges.slice(1).map((t, i) => +(t - edges[i]).toFixed(3));
  const sorted = [...lens].sort((a, b) => a - b);
  const mean = lens.reduce((a, b) => a + b, 0) / (lens.length || 1);
  return { shots: lens.length, mean: +mean.toFixed(2), median: sorted[Math.floor(sorted.length / 2)] ?? 0,
    shortest: sorted[0] ?? 0, longest: sorted[sorted.length - 1] ?? 0, lengths: lens, edges };
}

// Dominant colours: ffmpeg palettegen over sampled frames, read back as raw RGB.
export function palette(file, colors = 8) {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pal-')), 'p.png');
  run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf',
    `fps=1,scale=160:-2,palettegen=max_colors=${colors}:reserve_transparent=0:stats_mode=full`, tmp]);
  const raw = run('ffmpeg', ['-v', 'error', '-i', tmp, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { binary: true }).stdout;
  const hex = new Set();
  for (let i = 0; i + 2 < raw.length; i += 3) {
    hex.add('#' + [raw[i], raw[i + 1], raw[i + 2]].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase());
  }
  return [...hex].slice(0, colors);
}

export function loudness(file) {
  const r = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128', '-f', 'null', '-']);
  const m = (r.stderr || '').match(/I:\s+(-?[0-9.]+) LUFS/g);
  return m ? +m[m.length - 1].match(/-?[0-9.]+/)[0] : null;
}

// Speaking pace from a subtitle file (.vtt or .srt).
export function paceFromSubs(subFile) {
  const txt = fs.readFileSync(subFile, 'utf8');
  const toSec = s => { const p = s.replace(',', '.').split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
  const cues = [];
  const re = /(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})\s+-->\s+(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})[^\n]*\n([\s\S]*?)(?=\n\n|$)/g;
  let m;
  while ((m = re.exec(txt))) {
    const text = m[3].replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]/g, ' ').trim();
    if (text) cues.push({ a: toSec(m[1]), b: toSec(m[2]), text });
  }
  // Auto-generated subtitles repeat lines; keep only new words per cue.
  let words = 0, prev = '';
  for (const c of cues) {
    const line = c.text.split('\n').pop().trim();
    if (line && line !== prev) { words += line.split(/\s+/).filter(Boolean).length; prev = line; }
  }
  const speech = cues.length ? cues[cues.length - 1].b - cues[0].a : 0;
  return { words, speechSeconds: +speech.toFixed(1), wps: speech ? +(words / speech).toFixed(2) : null };
}

// One frame per shot (middle of the shot), tiled into contact sheets with timestamps.
export function contactSheet(file, times, outPath, cols = 4, width = 480) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-'));
  times.forEach((t, i) => {
    run('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, t)), '-i', file, '-frames:v', '1', '-vf',
      `scale=${width}:-2,drawtext=text='${t.toFixed(1)}s':x=8:y=8:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6`,
      path.join(dir, `f${String(i).padStart(3, '0')}.jpg`)]);
  });
  const n = times.length, rows = Math.ceil(n / cols);
  run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(dir, 'f%03d.jpg'),
    '-vf', `tile=${cols}x${rows}:padding=6:color=black`, '-frames:v', '1', outPath]);
  return outPath;
}

export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = v; i++; } }
    else o._.push(a);
  }
  return o;
}

// ---------------------------------------------------------------------------------------------------
// Caption finder (v1.2). Many styles have almost no hard cuts (continuous 3D, one long camera move), so
// "shot length" says nothing about their pace. Their real beat is the CAPTION: a new 1-3 word chunk every
// ~1.3 s. This finds where the captions sit (pure-white pixels, a sharp horizontal band), how tall they are,
// and when each new caption chunk appears. Tested Dec 2026 on 5 continuous-3D Shorts: band found at 77-80%
// of the frame height in all 5 (hand-measured 78%), cadence 0.8-0.95 s (a new 1-3 word chunk almost every second).
export function captionStats(file, { fps = 10, w = 270, h = 480, maxSeconds = 120 } = {}) {
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-t', String(maxSeconds), '-i', file, '-vf', `fps=${fps},scale=${w}:${h}`, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
  const n = raw ? Math.floor(raw.length / (w * h)) : 0;
  if (n < fps * 3) return { found: false, reason: 'video too short' };
  const WHITE = 248, rows = new Float64Array(h);
  for (let t = 0; t < n; t++) for (let y = 0; y < h; y++) { let c = 0; const o = t * w * h + y * w; for (let x = 0; x < w; x++) if (raw[o + x] >= WHITE) c++; rows[y] += c; }
  // best 5%-tall band by white-pixel mass; it must clearly beat the median band (otherwise there are no captions)
  const bh = Math.round(h * 0.05); let best = -1, bestSum = 0; const sums = [];
  for (let y = 0; y + bh <= h; y++) { let s = 0; for (let k = 0; k < bh; k++) s += rows[y + k]; sums.push(s); if (s > bestSum) { bestSum = s; best = y; } }
  const med = [...sums].sort((a, b) => a - b)[Math.floor(sums.length / 2)] || 1;
  if (best < 0 || bestSum < 3 * n || bestSum / Math.max(1, med) < 4) return { found: false, reason: 'no caption band (no pure-white text in a fixed place)' };
  // grow the band while neighbouring rows still carry at least 25% of the peak row density
  const peak = Math.max(...rows.slice(best, best + bh)); let y0 = best, y1 = best + bh;
  while (y0 > 0 && rows[y0 - 1] > peak * 0.25) y0--; while (y1 < h && rows[y1] > peak * 0.25) y1++;
  const mask = f => { const m = new Uint8Array((y1 - y0) * w); for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) m[(y - y0) * w + x] = raw[f * w * h + y * w + x] >= WHITE ? 1 : 0; return m; };
  const present = [], changes = []; let prev = null, lastChange = -9;
  for (let f = 0; f < n; f++) {
    const m = mask(f); let c = 0; for (const v of m) c += v;
    const has = c > 25; present.push(has);
    if (has) {
      if (!prev) { changes.push(+(f / fps).toFixed(2)); lastChange = f / fps; }
      else { let inter = 0, uni = 0; for (let i = 0; i < m.length; i++) { const a = m[i], b = prev[i]; if (a & b) inter++; if (a | b) uni++; } if (uni && inter / uni < 0.45 && f / fps - lastChange >= 0.3) { changes.push(+(f / fps).toFixed(2)); lastChange = f / fps; } }
      prev = m;
    } else prev = null;
  }
  const onScreen = present.filter(Boolean).length / n, centerY = (y0 + y1) / 2 / h;
  if (onScreen < 0.6 || centerY < 0.2 || centerY > 0.92 || changes.length < 3) return { found: false, reason: `no steady caption band (best candidate at ${(centerY * 100).toFixed(0)}% height, on screen ${(onScreen * 100).toFixed(0)}% of the time)` };
  const gaps = changes.slice(1).map((t, i) => t - changes[i]);
  const mean = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0, sorted = [...gaps].sort((a, b) => a - b);
  return { found: true, centerY: +(((y0 + y1) / 2) / h).toFixed(3), topY: +(y0 / h).toFixed(3), bottomY: +(y1 / h).toFixed(3), heightPx1080: Math.round((y1 - y0) / h * 1920),
    chunks: changes.length, changes, meanChunkSeconds: +mean.toFixed(2), medianChunkSeconds: +(sorted[Math.floor(sorted.length / 2)] || 0).toFixed(2),
    onScreen: +(present.filter(Boolean).length / n).toFixed(2) };
}

// Motion energy: how much the picture changes every second (0 = frozen, 1 = totally new picture). A style with
// steady energy and no cuts is "continuous"; spikes at cuts mean "cut-based". Returns { perSecond[], mean, steadiness }.
export function motionProfile(file, { maxSeconds = 120 } = {}) {
  const fps = 10, w = 54, h = 96;
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-t', String(maxSeconds), '-i', file, '-vf', `fps=${fps},scale=${w}:${h}`, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
  const n = raw ? Math.floor(raw.length / (w * h)) : 0, per = [];
  for (let s = 0; s * fps + fps <= n; s++) {
    let tot = 0, cnt = 0;
    for (let f = s * fps + 1; f < s * fps + fps; f++) { let d = 0; for (let i = 0; i < w * h; i++) d += Math.abs(raw[f * w * h + i] - raw[(f - 1) * w * h + i]); tot += d / (w * h * 255); cnt++; }
    per.push(+(tot / cnt).toFixed(4));
  }
  const mean = per.reduce((a, b) => a + b, 0) / (per.length || 1);
  const sd = Math.sqrt(per.reduce((a, b) => a + (b - mean) ** 2, 0) / (per.length || 1));
  return { perSecond: per, mean: +mean.toFixed(4), steadiness: +(mean ? Math.max(0, 1 - sd / mean) : 0).toFixed(2) };
}
