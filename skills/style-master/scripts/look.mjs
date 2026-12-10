#!/usr/bin/env node
// VISUAL COMPLEXITY METER. Turns "how detailed does this look" into numbers: edge density, texture, depth-of-field, colourfulness, palette entropy,
// highlight/shadow range, vignette, background gradient, how much of the frame is bright "overlay accent" colour (arrows, brackets, highlights), and
// how fast the picture changes. A new video must land inside the reference range, not under it (flat, empty) and not far over it (cluttered).
// Usage: node look.mjs refs/<style> [--out refs/<style>/dna]
import fs from 'node:fs';
import path from 'node:path';
import { args, listVideos, slug, decodeVideo, probeDur, mean, median, pct, r2, r3 } from './dsp.mjs';

const W = 108, H = 192, FPS = 4;
export function lookOf(file) {
  const V = decodeVideo(file, { w: W, h: H, fps: FPS, pix: 'rgb24' }), n = V.n, rows = [], Y = new Float32Array(W * H), prev = new Float32Array(W * H);
  for (let f = 0; f < n; f++) {
    const o = f * W * H * 3; let ys = 0, rg = [], yb = [], sat = 0, acc = 0, hiClip = 0, loCrush = 0;
    const hist = new Float32Array(64);
    for (let i = 0; i < W * H; i++) {
      const r = V.data[o + i * 3], g = V.data[o + i * 3 + 1], b = V.data[o + i * 3 + 2], y = 0.299 * r + 0.587 * g + 0.114 * b; Y[i] = y; ys += y;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; sat += s; if (s > 0.8 && mx > 178) acc++;
      if (y > 245) hiClip++; if (y < 10) loCrush++;
      rg.push(r - g); yb.push(0.5 * (r + g) - b); hist[((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6)]++;
    }
    const my = ys / (W * H); let vy = 0; for (let i = 0; i < W * H; i++) vy += (Y[i] - my) ** 2;
    let edges = 0, emag = 0, lapC = 0, lapB = 0, nc = 0, nb = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, gx = Y[i - W + 1] + 2 * Y[i + 1] + Y[i + W + 1] - Y[i - W - 1] - 2 * Y[i - 1] - Y[i + W - 1], gy = Y[i + W - 1] + 2 * Y[i + W] + Y[i + W + 1] - Y[i - W - 1] - 2 * Y[i - W] - Y[i - W + 1];
      const m = Math.hypot(gx, gy) / 4; emag += m; if (m > 14) edges++;
      const lap = 4 * Y[i] - Y[i - 1] - Y[i + 1] - Y[i - W] - Y[i + W], cx = x / W, cy = y / H;
      if (cx > 0.25 && cx < 0.75 && cy > 0.25 && cy < 0.75) { lapC += lap * lap; nc++; } else if (cx < 0.12 || cx > 0.88 || cy < 0.1 || cy > 0.9) { lapB += lap * lap; nb++; }
    }
    const mrg = mean(rg), myb = mean(yb), sd = (a, m = mean(a)) => { let q = 0; for (const v of a) q += (v - m) ** 2; return Math.sqrt(q / a.length); }, col = Math.hypot(sd(rg, mrg), sd(yb, myb)) + 0.3 * Math.hypot(mrg, myb);
    let ent = 0; for (const c of hist) if (c) { const p = c / (W * H); ent -= p * Math.log2(p); }
    const patch = (x0, x1, y0, y1) => { let s = 0, c = 0; for (let y = Math.floor(y0 * H); y < y1 * H; y++) for (let x = Math.floor(x0 * W); x < x1 * W; x++) { s += Y[y * W + x]; c++; } return s / c; };
    const center = patch(0.3, 0.7, 0.3, 0.7), corners = mean([patch(0, 0.15, 0, 0.1), patch(0.85, 1, 0, 0.1), patch(0, 0.15, 0.9, 1), patch(0.85, 1, 0.9, 1)]);
    let diff = 0; if (f) for (let i = 0; i < W * H; i++) diff += Math.abs(Y[i] - prev[i]); prev.set(Y);
    rows.push({ t: f / FPS, brightness: my / 255, contrast: Math.sqrt(vy / (W * H)) / 255, edgeDensity: edges / ((W - 2) * (H - 2)), edgeEnergy: emag / ((W - 2) * (H - 2)) / 255, texture: Math.sqrt(lapC / nc + lapB / nb) / 255,
      dofRatio: Math.sqrt((lapC / nc) / (lapB / nb + 1e-6)), colorfulness: col / 100, saturation: sat / (W * H), accentCoverage: acc / (W * H), paletteEntropy: ent, vignette: corners / (center + 1e-6), topMinusBottom: (patch(0, 1, 0, 0.2) - patch(0, 1, 0.8, 1)) / 255, highlightClip: hiClip / (W * H), shadowCrush: loCrush / (W * H), change: f ? diff / (W * H) / 255 * FPS : 0 });
  }
  const keys = Object.keys(rows[0]).filter(k => k !== 't'), summary = {};
  for (const k of keys) { const v = rows.map(r => r[k]); summary[k] = { mean: r3(mean(v)), p10: r3(pct(v, 0.1)), p90: r3(pct(v, 0.9)) }; }
  // complexity index 0-100: detail (edges+texture), colour richness, range (contrast), annotation load
  const idx = r => Math.min(100, 100 * (0.35 * Math.min(1, r.edgeDensity / 0.35) + 0.2 * Math.min(1, r.texture / 0.12) + 0.2 * Math.min(1, r.paletteEntropy / 5.5) + 0.15 * Math.min(1, r.contrast / 0.3) + 0.1 * Math.min(1, r.accentCoverage / 0.08)));
  const ix = rows.map(idx); summary.complexityIndex = { mean: r2(mean(ix)), p10: r2(pct(ix, 0.1)), p90: r2(pct(ix, 0.9)) };
  const series = []; for (let i = 0; i < rows.length; i += FPS) series.push({ t: rows[i].t, complexity: r2(ix[i]), edge: r3(rows[i].edgeDensity), accent: r3(rows[i].accentCoverage), change: r3(rows[i].change) });
  return { summary, series };
}

if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) {
  const a = args(), files = listVideos(a._).filter(f => /\.(mp4|mov|m4v|webm|mkv)$/i.test(f));
  if (!files.length) { console.error('usage: node look.mjs refs/<style> [--out dir]'); process.exit(1); }
  const out = a.out || path.join(fs.statSync(a._[0]).isDirectory() ? a._[0] : path.dirname(a._[0]), 'dna');
  fs.mkdirSync(out, { recursive: true });
  const all = [];
  for (const file of files) {
    process.stdout.write(`measuring the look of ${path.basename(file)} ... `);
    const r = lookOf(file), name = slug(file), s = r.summary;
    fs.writeFileSync(path.join(out, `${name}.look.json`), JSON.stringify({ name, ...r }, null, 1));
    fs.writeFileSync(path.join(out, `${name}.look.md`), [`# Look DNA: ${name}`, '', `Complexity index ${s.complexityIndex.mean} (p10 ${s.complexityIndex.p10}, p90 ${s.complexityIndex.p90}) of 100`,
      ...Object.entries(s).filter(([k]) => k !== 'complexityIndex').map(([k, v]) => `- ${k}: mean ${v.mean} (p10 ${v.p10}, p90 ${v.p90})`), ''].join('\n'));
    all.push({ name, summary: s }); console.log(`complexity ${s.complexityIndex.mean}`);
  }
  fs.writeFileSync(path.join(out, 'look.all.json'), JSON.stringify(all, null, 1));
  console.log(`Look DNA written to ${out}.`);
}
