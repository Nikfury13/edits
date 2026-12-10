---
name: scene-3d
description: Builds 3D scenes in Three.js that render frame-exact to MP4 - free CC0 assets (Poly Haven HDRIs, textures, models; three.js mannequin and people models), lighting rigs per style (Fern cinematic, Zack D. product macro, Rick's painted set), cameras, animated models, volumetric light, sea, particles. Use whenever a style needs 3D in CODE mode.
---

# Scene 3D

Hand-made boxes and spheres look like a school project. Real free assets + good light are what make code 3D look like the originals.

## 1. Setup in the scene file
```html
<script src="gsap.min.js"></script>
<script src="voice/words.js"></script>
<script type="importmap">{"imports":{"three":"./three.module.min.js","three/addons/":"./addons/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
```
render.mjs copies three.js and the add-ons next to the scene automatically.
- Renderer: `antialias: true, preserveDrawingBuffer: true`, `ACESFilmicToneMapping`, `SRGBColorSpace`, soft shadows.
- **Deterministic:** everything is a function of t inside one hook: camera, object positions, waves, particles. Animated models: `mixer.setTime(t)`, never `mixer.update(delta)`. Random = the seeded `rnd()`.
- `window.READY` must wait for every loader: `Promise.all([document.fonts.ready, ...loaders]).then(() => window.seek(0))`.

## 2. Free assets (always check `library/<style>/` first, then download)
```
node skills/scene-3d/scripts/assets.mjs search hdris studio
node skills/scene-3d/scripts/assets.mjs hdri monochrome_studio_02 renders/<project>/assets
node skills/scene-3d/scripts/assets.mjs texture concrete_wall_004 renders/<project>/assets
node skills/scene-3d/scripts/assets.mjs model wooden_chair_01 renders/<project>/assets
node skills/scene-3d/scripts/assets.mjs three Xbot renders/<project>/assets      (faceless mannequin)
```
Poly Haven assets are CC0. Every download is added to `assets/CREDITS.md`. Reuse them: copy good ones into `library/<style>/`.
Tested HDRIs: `monochrome_studio_02` (neutral studio, product shots), `quarry_01` (overcast, outdoors), `moonless_golf` (night), `venice_sunset` (warm). `ferndale_studio_04` puts green streaks on glossy plastic, so avoid it for products.

## 3. Rigs per style
**Fern (cinematic mannequins):** Xbot mannequin with `MeshStandardMaterial({color: 0xe9e9e6, roughness: .45})` on every mesh · FogExp2 · one hard key light + a volumetric beam (an open cone with an additive shader that fades along its length and at grazing angles) · teal CSS grade + vignette + fine grain · gold serif titles in HTML (gradient text needs `padding-bottom: .2em`, or the letters get cut).
**Zack D. (product macro):** studio HDRI for reflections + a key directional light with soft shadows + a cool rim light · `MeshPhysicalMaterial` (clearcoat 1 for plastic, transmission .9 for clear plastic or glass) · a real wood/concrete texture on the ground · slow push-ins · a 5-frame blur between shots.
**Rick's (painted set, CODE fallback):** canvas-painted textures (stone, lacquer, bronze) or Poly Haven textures, warm hemisphere + sun, bright exposure (1.4+), lanterns · SVG characters pinned to 3D points with `vector.project(camera)`. For the real Rick's look use HYBRID.

**STUDIO-GLOSS (hero object on a saturated colour field, the "what happens if..." look):** `scene.background` = one saturated gradient (CSS behind a transparent canvas, e.g. `#1F9CDE -> #51A9DB`), studio HDRI for reflections only (not as the visible background), one soft key + a cool rim light, a `ShadowMaterial` plane for the contact shadow, hero in `MeshPhysicalMaterial` (clearcoat 1 or transmission .9 + thickness), a real wood texture for the stand, slight DOF/vignette, hero centred and filling ~40% of the frame width. Macro shots (atoms, cutaways): the same backdrop colour, glossy two-colour spheres (`MeshPhysicalMaterial`, clearcoat 1, roughness .25), one slow push-in. Keep it to 3 colours per shot.
**Never (v1.4):** flat unlit `MeshBasicMaterial` / `flatShading: true` heroes, a pure-black void, 6+ saturated colours in one shot, labels drawn inside the canvas.

## 4. Building blocks that work
- **Sea:** a 900x900 plane with 220x220 segments, vertices moved by 4 summed sines of (x, z, t) every frame, then `computeVertexNormals()`. Slow in software rendering; fine on a Mac GPU.
- **Cliffs/rocks:** a cylinder with the radius varied by sin(angle×5) and sin(angle×13) plus seeded noise.
- **Particles (air, dust, sparks):** one `InstancedMesh`, positions from (seed, t), `setMatrixAt` + `instanceMatrix.needsUpdate`.
- **Labels over 3D:** HTML elements positioned with `vector.project(camera)` each frame.

## 5. Bugs the simulation caught (don't repeat them)
- `group.add(light).position.set(...)` moves the GROUP (add returns the parent). Create the light, set its position, then add it.
- FogExp2: keep density × camera distance under about 1.2, or far objects vanish (0.01 at 220 units hid a whole island).
- Check the camera is not inside an object (a ship funnel filled a shot): look at the stills before rendering.
- Very dark interiors read as black frames to QA. Keep the darkest shot above about 12% brightness.
- `Matrix4.makePosition` doesn't exist. Use `makeTranslation(x, y, z)`.
- Glass/clear plastic (`transmission`) renders the scene twice per frame. Fine on a Mac GPU; if a render crawls (no GPU, or an old machine), swap it for `transparent: true, opacity: .35` and a 1024 shadow map.

## 6. Check before the full render
Render 6-8 stills with `--stills` and look at every one: framing, nothing cut by the frame edge, nothing passing through anything else, lighting matches the refs. Only then render the video.
