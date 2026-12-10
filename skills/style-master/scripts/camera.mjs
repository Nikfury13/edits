#!/usr/bin/env node
// CAMERA READER. Measures what the camera does, frame by frame, from the pixels: pan, tilt, push-in / pull-out (zoom), roll, how each move
// eases (slow start, slow end, constant), holds, micro-drift, handheld shake, and whip/cut moments. A vision model sees ~1 frame per second and
// cannot see any of this; this tool can.
// Usage: node camera.mjs refs/<style> [--out refs/<style>/dna] [--fps 15]
// Writes <name>.camera.json, <name>.camera.md and <name>_moves.jpg (a frame at the start of every move, labelled with the time).
import fs from 'node:fs';
import path from 'node:path';
import { args, listVideos, slug, decodeVideo, probeDur, mean, median, pct, r2, r3, clamp } from './dsp.mjs';
import { contactSheet } from '../../style-cloner/scripts/lib.mjs';

const W = 72, H = 128, BS = 8, RANGE = 5;

function solve4(A, b) { // gaussian elimination, 4x4
  const n = 4, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    if (Math.abs(M[p][i]) < 1e-9) return null; [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}

function flowPair(A, B) {
  const pts = [];
  for (let by = RANGE + 1; by + BS + RANGE + 1 <= H; by += BS) for (let bx = RANGE + 1; bx + BS + RANGE + 1 <= W; bx += BS) {
    let m = 0, v = 0; for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) m += A[(by + y) * W + bx + x]; m /= BS * BS;
    for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) v += (A[(by + y) * W + bx + x] - m) ** 2;
    if (v / (BS * BS) < 30) continue; // flat block: nothing to track
    let best = 1e18, bu = 0, bv = 0; const sad = {};
    for (let dv = -RANGE; dv <= RANGE; dv++) for (let du = -RANGE; du <= RANGE; du++) {
      let s = 0, mb = 0; for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) mb += B[(by + dv + y) * W + bx + du + x]; mb /= BS * BS;
      for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) s += Math.abs((A[(by + y) * W + bx + x] - m) - (B[(by + dv + y) * W + bx + du + x] - mb));
      sad[dv + ',' + du] = s; if (s < best) { best = s; bu = du; bv = dv; }
    }
    const g = (dv, du) => sad[dv + ',' + du] ?? best, sub = (l, c, r) => { const d = l - 2 * c + r; return d > 1e-6 ? 0.5 * (l - r) / d : 0; };
    const fu = bu + (Math.abs(bu) < RANGE ? sub(g(bv, bu - 1), best, g(bv, bu + 1)) : 0), fv = bv + (Math.abs(bv) < RANGE ? sub(g(bv - 1, bu), best, g(bv + 1, bu)) : 0);
    pts.push({ x: bx + BS / 2 - W / 2, y: by + BS / 2 - H / 2, u: fu, v: fv, err: best / (BS * BS) });
  }
  if (pts.length < 10) return null;
  // similarity fit u = tx + s x - r y ; v = ty + s y + r x, robust (reweighted) least squares
  let w = pts.map(() => 1), p = [0, 0, 0, 0];
  for (let it = 0; it < 4; it++) {
    const AtA = Array.from({ length: 4 }, () => new Array(4).fill(0)), Atb = [0, 0, 0, 0];
    pts.forEach((q, i) => { const rows = [[1, 0, q.x, -q.y, q.u], [0, 1, q.y, q.x, q.v]]; for (const r of rows) for (let a = 0; a < 4; a++) { Atb[a] += w[i] * r[a] * r[4]; for (let b = 0; b < 4; b++) AtA[a][b] += w[i] * r[a] * r[b]; } });
    const sol = solve4(AtA, Atb); if (!sol) return null; p = sol;
    const res = pts.map(q => Math.hypot(q.u - (p[0] + p[2] * q.x - p[3] * q.y), q.v - (p[1] + p[2] * q.y + p[3] * q.x))), sc = Math.max(0.25, median(res) * 1.5);
    w = res.map(e => (e < sc * 2 ? (1 - (e / (sc * 2)) ** 2) ** 2 : 0));
  }
  const inl = w.filter(x => x > 0.3).length / pts.length;
  return { tx: p[0], ty: p[1], s: p[2], r: p[3], inl, err: mean(pts.map(q => q.err)) };
}

const smooth = (a, k) => a.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - k); j <= Math.min(a.length - 1, i + k); j++) { s += a[j]; c++; } return s / c; });

function analyse(file, fps) {
  const dur = probeDur(file), V = decodeVideo(file, { w: W, h: H, fps, pix: 'gray' }), n = V.n, fsz = W * H;
  const raw = [], valid = [];
  for (let i = 1; i < n; i++) {
    const f = flowPair(V.data.subarray((i - 1) * fsz, i * fsz), V.data.subarray(i * fsz, (i + 1) * fsz));
    if (!f || f.inl < 0.35 || f.err > 22) { raw.push(null); valid.push(0); } else { raw.push(f); valid.push(1); }
  }
  // camera motion = opposite of content motion. per second, normalised to the frame: pan/tilt in frame widths/heights, zoom as fraction, roll in degrees
  const tx = raw.map(f => f ? -f.tx / W * fps : 0), ty = raw.map(f => f ? -f.ty / H * fps : 0), zm = raw.map(f => f ? f.s * fps : 0), rl = raw.map(f => f ? -f.r * fps * 180 / Math.PI : 0);
  const k = 2, stx = smooth(tx, k), sty = smooth(ty, k), szm = smooth(zm, k), srl = smooth(rl, k);
  const TH = { pan: 0.05, tilt: 0.04, zoom: 0.025, roll: 2.0 };
  const label = i => {
    if (!valid[i]) return 'break';
    const c = [['pan', Math.abs(stx[i]) / TH.pan], ['tilt', Math.abs(sty[i]) / TH.tilt], ['zoom', Math.abs(szm[i]) / TH.zoom], ['roll', Math.abs(srl[i]) / TH.roll]].sort((a, b) => b[1] - a[1])[0];
    if (c[1] < 1) return 'hold';
    return c[0] === 'pan' ? (stx[i] > 0 ? 'pan-right' : 'pan-left') : c[0] === 'tilt' ? (sty[i] > 0 ? 'tilt-down' : 'tilt-up') : c[0] === 'zoom' ? (szm[i] > 0 ? 'push-in' : 'pull-out') : (srl[i] > 0 ? 'roll-cw' : 'roll-ccw');
  };
  const labs = raw.map((_, i) => label(i));
  // runs
  const runs = []; let a = 0;
  for (let i = 1; i <= labs.length; i++) if (i === labs.length || labs[i] !== labs[a]) { runs.push({ type: labs[a], i0: a, i1: i }); a = i; }
  // absorb short runs (< 0.4 s) into neighbours unless a break
  const minF = Math.round(0.4 * fps); let changed = true;
  while (changed) { changed = false; for (let i = 0; i < runs.length; i++) if (runs[i].type !== 'break' && runs[i].i1 - runs[i].i0 < minF && runs.length > 1) { const nb = runs[i - 1] && runs[i - 1].type !== 'break' ? i - 1 : (runs[i + 1] && runs[i + 1].type !== 'break' ? i + 1 : -1); if (nb >= 0) { runs[nb].i0 = Math.min(runs[nb].i0, runs[i].i0); runs[nb].i1 = Math.max(runs[nb].i1, runs[i].i1); runs.splice(i, 1); changed = true; break; } } for (let i = 1; i < runs.length; i++) if (runs[i].type === runs[i - 1].type) { runs[i - 1].i1 = runs[i].i1; runs.splice(i, 1); changed = true; break; } }
  const sig = { 'pan-right': stx, 'pan-left': stx, 'tilt-down': sty, 'tilt-up': sty, 'push-in': szm, 'pull-out': szm, 'roll-cw': srl, 'roll-ccw': srl };
  const segments = runs.map(r => {
    const t0 = r.i0 / fps, t1 = r.i1 / fps, o = { t0: r2(t0), t1: r2(t1), dur: r2(t1 - t0), type: r.type };
    if (sig[r.type]) {
      const sp = sig[r.type].slice(r.i0, r.i1).map(Math.abs), pk = Math.max(...sp), pi = sp.indexOf(pk) / Math.max(1, sp.length - 1), flat = mean(sp) / (pk + 1e-9);
      o.peakSpeed = r3(pk * (r.type.includes('push') || r.type.includes('pull') ? 100 : r.type.startsWith('roll') ? 1 : 100)); o.unit = r.type.startsWith('roll') ? 'deg/s' : '% of frame per s';
      o.ease = flat > 0.82 ? 'linear' : pi < 0.35 ? 'ease-out (fast start, settles)' : pi > 0.65 ? 'ease-in (slow start, accelerates)' : 'ease-in-out';
      o.alsoZoom = r3(mean(szm.slice(r.i0, r.i1)) * 100);
    }
    return o;
  });
  const moves = segments.filter(s => !['hold', 'break'].includes(s.type)), holds = segments.filter(s => s.type === 'hold'), breaks = segments.filter(s => s.type === 'break');
  const holdIdx = []; labs.forEach((l, i) => { if (l === 'hold') holdIdx.push(i); });
  const hf = (arr) => arr.map((v, i) => v - smooth(arr, 3)[i]);
  const shake = Math.sqrt(mean(hf(tx).map((v, i) => v * v + hf(ty)[i] ** 2)));
  const perType = {}; for (const m of moves) { const t = perType[m.type] ||= { n: 0, seconds: 0, speeds: [] }; t.n++; t.seconds += m.dur; t.speeds.push(m.peakSpeed || 0); }
  for (const t of Object.values(perType)) { t.seconds = r2(t.seconds); t.medianPeakSpeed = r2(median(t.speeds)); delete t.speeds; }
  const ease = {}; for (const m of moves) if (m.ease) ease[m.ease] = (ease[m.ease] || 0) + 1;
  const stats = {
    seconds: r2(dur), validFraction: r2(mean(valid)), movingShare: r2(moves.reduce((s, m) => s + m.dur, 0) / dur), holdShare: r2(holds.reduce((s, m) => s + m.dur, 0) / dur),
    movesPerMin: r2(moves.length / dur * 60), medianMoveSec: r2(median(moves.map(m => m.dur))), breaksOrWhips: breaks.map(b => b.t0), perType, easing: ease,
    zoomRatePctPerS: { p50: r2(pct(szm.map(v => Math.abs(v) * 100), 0.5)), p90: r2(pct(szm.map(v => Math.abs(v) * 100), 0.9)) },
    panPctPerS: { p50: r2(pct(stx.map(v => Math.abs(v) * 100), 0.5)), p90: r2(pct(stx.map(v => Math.abs(v) * 100), 0.9)) },
    tiltPctPerS: { p50: r2(pct(sty.map(v => Math.abs(v) * 100), 0.5)), p90: r2(pct(sty.map(v => Math.abs(v) * 100), 0.9)) },
    rollDegPerS: { p90: r2(pct(srl.map(Math.abs), 0.9)) }, shakeRms: r3(shake * 100), driftInHoldsPctPerS: r3(mean(holdIdx.map(i => Math.hypot(stx[i], sty[i], szm[i]) * 100)) || 0),
    netZoom: r2(Math.exp(zm.reduce((s, v) => s + v / fps, 0))),
  };
  const series = []; for (let i = 0; i < labs.length; i += Math.round(fps / 2)) series.push({ t: r2(i / fps), pan: r3(stx[i] * 100), tilt: r3(sty[i] * 100), zoom: r3(szm[i] * 100), roll: r2(srl[i]) });
  return { dur, stats, segments, series };
}

const a = args(), fps = +(a.fps || 15), files = listVideos(a._).filter(f => /\.(mp4|mov|m4v|webm|mkv)$/i.test(f));
if (!files.length) { console.error('usage: node camera.mjs refs/<style> [--out dir]'); process.exit(1); }
const out = a.out || path.join(fs.statSync(a._[0]).isDirectory() ? a._[0] : path.dirname(a._[0]), 'dna');
fs.mkdirSync(out, { recursive: true });
const all = [];
for (const file of files) {
  process.stdout.write(`watching the camera in ${path.basename(file)} ... `);
  const r = analyse(file, fps), name = slug(file); r.name = name;
  fs.writeFileSync(path.join(out, `${name}.camera.json`), JSON.stringify(r, null, 1));
  const s = r.stats, line = r.segments.map(g => `${g.type}${g.peakSpeed ? ' ' + g.peakSpeed + (g.unit === 'deg/s' ? '°/s' : '%/s') : ''} ${g.dur}s${g.ease ? ' ' + g.ease.split(' ')[0] : ''}`).join(' → ');
  fs.writeFileSync(path.join(out, `${name}.camera.md`), [`# Camera DNA: ${name}`, '', `Moving ${Math.round(s.movingShare * 100)}% of the time, holding ${Math.round(s.holdShare * 100)}% · ${s.movesPerMin} moves/min · median move ${s.medianMoveSec}s · tracking quality ${Math.round(s.validFraction * 100)}%`,
    `Zoom speed p50/p90 ${s.zoomRatePctPerS.p50}/${s.zoomRatePctPerS.p90} %/s · pan ${s.panPctPerS.p50}/${s.panPctPerS.p90} %/s · tilt ${s.tiltPctPerS.p50}/${s.tiltPctPerS.p90} %/s · roll p90 ${s.rollDegPerS.p90}°/s · handheld shake ${s.shakeRms} · drift while holding ${s.driftInHoldsPctPerS} %/s · net zoom over the clip x${s.netZoom}`,
    `Easing of moves: ${JSON.stringify(s.easing)} · cuts / whips / blur breaks at: ${s.breaksOrWhips.join(', ') || 'none'}`, `Per type: ${JSON.stringify(s.perType)}`, '', '## Move script', line, ''].join('\n'));
  const starts = r.segments.filter(g => g.type !== 'break').slice(0, 24).map(g => Math.min(r.dur - 0.1, g.t0 + 0.1));
  if (starts.length) contactSheet(file, starts, path.join(out, `${name}_moves.jpg`), 6, 300);
  all.push({ name, stats: s }); console.log(`${s.movesPerMin} moves/min, moving ${Math.round(s.movingShare * 100)}%`);
}
fs.writeFileSync(path.join(out, 'camera.all.json'), JSON.stringify(all, null, 1));
console.log(`Camera DNA written to ${out}. Open *_moves.jpg to label each move's shot size and angle (SKILL.md step A4).`);
