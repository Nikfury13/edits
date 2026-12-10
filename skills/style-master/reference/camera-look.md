# Camera and look reference (read in A4 and B4/B6)

## Camera vocabulary (what `camera.mjs` measures)
push-in / pull-out (zoom or dolly), pan left/right, tilt up/down, roll cw/ccw, hold, break (cut/whip/blur). Each move has a peak speed (% of frame per second), duration, and an ease: `ease-out` (fast start, settles, the "decisive" move), `ease-in` (slow start), `ease-in-out` (smooth, informational), `linear`.

## Intent (write this for every move in the references, then reuse the habit)
- push-in: look closer at the action; pull-out: show the result or the scale; pan/tilt: follow a moving thing or relate two things; roll: energy or disorientation, use rarely; hold: let a fact land.
- Shot size ladder: extreme close, close, medium, wide. Angle: eye level, low (power), high (overview), top-down (diagram), 3/4 (default 3D look). Note what the references do at each beat type (setup, action, result).

## Camera rig (deterministic: a pure function of time)
```js
const ease = { out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, io: t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2, lin: t => t };
// beats: [{t0,t1, from:{pos:[x,y,z], look:[x,y,z], fov, roll}, to:{...}, ease:'out'}]
function cameraAt(t, beats, seed = 7) {
  const b = beats.find(b => t >= b.t0 && t < b.t1) || beats[beats.length - 1];
  const u = ease[b.ease || 'io'](Math.min(1, Math.max(0, (t - b.t0) / (b.t1 - b.t0))));
  const L = (a, c) => a + (c - a) * u, V = (a, c) => a.map((v, i) => L(v, c[i]));
  // seeded micro-drift so holds are never dead (amplitude from the DNA's drift/shake numbers)
  const d = (k, f) => Math.sin(t * f + seed * k) * 0.6 + Math.sin(t * f * 2.3 + seed * k * 1.7) * 0.4;
  const pos = V(b.from.pos, b.to.pos).map((v, i) => v + d(i + 1, 0.9) * (b.drift ?? 0.004));
  return { pos, look: V(b.from.look, b.to.look), fov: L(b.from.fov, b.to.fov), roll: L(b.from.roll || 0, b.to.roll || 0) + d(9, 0.7) * 0.15 };
}
```
Use it from `window.seek(t)`. Chain beats so the end framing of one is the start framing of the next (no jumps). A push-in of p% per second over d seconds changes fov or distance by about `p*d` percent.
Hit the DNA bands: moves per minute, moving share, median move length, fast zoom speed, shake. For motion blur on fast moves use `threejs-postprocessing` (or render extra sub-frames and average).

## Complexity ladder (raise until the look DNA band is reached, in this order)
1. Hero object with real surface detail (bevels, wear, texture, correct scale, readable silhouette).
2. Material realism (roughness variation, subsurface for skin/food, reflections where physical): `threejs-materials`.
3. Lighting: key + rim + soft fill + contact shadows + ambient occlusion: `threejs-lighting`.
4. Depth layers: foreground blur element, midground action, background with gradient and props; depth of field (sharp centre, soft edges): `threejs-postprocessing`.
5. Secondary props and context that tell the story (tools, hands, surfaces), each with a purpose.
6. Overlay graphics the references use (arrows, brackets, centre-of-gravity markers, labels, highlights), in the same accent colours and stroke weight.
7. Particles/atmosphere (dust, droplets, steam) only when physical.
8. Post: gentle bloom, vignette, grain, colour grade to the reference palette.
Check with `look.mjs`/`dna.mjs compare`: complexity index, edge density, colourfulness, accent coverage, DOF ratio, change per second.
Too high? Remove secondary props and busy textures first; keep overlays and the hero detail.
