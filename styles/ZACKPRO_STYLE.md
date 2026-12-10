# ZACKPRO Style File

`MODE: EXPLAINER` (Three.js 3D world inside `skills/render-engine/template/explainer.html` + `overlays.js` for object/physics/cutaway stories; optional `HYBRID` stills with `template/hybrid.html` for full-body human/animal action where soft bodies or cloth cannot be built cleanly in code).

---

## 1. Identity and Pace
- **Family verdict:** All 17 reference videos in `refs/zackpro/` belong to **one unified style family** (`zackpro`): fast, tactile 9:16 vertical 3D explanatory Shorts (`1080x1920`, `30 fps`, typical length `24–41 s`, median `29.6 s`).
- **Two camera tempo sub-modes inside the family (same voice, captions, look, and sound grammar):**
  - **Macro / Cutaway Hold mode** (e.g., surgical/anatomical/internal-mechanism subjects): `6–21` camera moves/min, `39–82%` moving share, median move `1.1–7.1 s`, lower shake (`0.3–4.8`). Camera settles on one macro site or cross-section while tools/tissues/mechanisms animate in-frame.
  - **Kinetic / Multi-Stage Process mode** (e.g., multi-step physics, vehicles, crafts): `26–43` camera moves/min, `77–99%` moving share, median move `1.0–1.3 s`, faster zoom p90 (`41–109 %/s`), moderate handheld shake (`7–14`).
- **Rhythm:** Driven by **0.84 s caption beats** (`0.7–0.9 s` per 1–3 word chunk) and causal physical actions (`mean shot 3.67 s`, `median 3.08 s`, `20 cuts/min`). Every ~0.8–1.0 s something new happens visually (a tool enters, an arrow pops, a layer peels, or a force acts).

## 2. Look and Complexity Budget
- **Measured visual bands (`ZACKPRO_DNA.json`):**
  - **Complexity index:** `41.8 .. 81.7` (refs median **66.89**, min `47.51`, max `76.0`).
  - **Edge density:** `0.039 .. 0.606` (median **0.283**).
  - **Colourfulness:** `0.148 .. 1.576` (median **0.564**).
  - **Overlay accent coverage:** `0 .. 0.397` (median **0.01**, up to `0.16–0.33` on physics/anatomy diagrams).
  - **Depth-of-field ratio:** `0.537 .. 4.493` (median **2.101** — sharp hero center, softer foreground/background).
  - **Picture change per second:** `0.018 .. 0.615` (median **0.308**).
- **Required complexity layer stack (build in this order until complexity hits ~60–74):**
  1. **Studio or environment backdrop:** Either a clean bright sky-blue radial/vertical studio gradient (`#2B93DE` -> `#73D2F0` -> `#B8E7DB`) for physics/tabletop/cutaways, or a grounded terrain/room set (mud/grass, tiled workbench, store counter) for real-world scenarios.
  2. **Hero 3D assembly with real PBR wear:** Beveled geometry, `MeshPhysicalMaterial` (clearcoat, specular highlights, subtle roughness maps), wood grain (`#E9B777` / `#C69255`), brushed brass/steel (`#C4A24E` / `#9AA29F`), matte ceramic/stone (`#9E9A7D`), or layered anatomical cross-sections (`#D18F6F`, `#A05459`, `#472619`).
  3. **Three-point studio + rim lighting:** Neutral studio HDRI (`monochrome_studio_02` or procedural equirectangular studio env) + crisp directional key light casting soft contact shadows + cool/warm rim light separating the silhouette from the backdrop.
  4. **Depth & staging layers:** Table/ground plane with contact shadow, secondary contextual props (tools, blocks, weights, tweezers, containers), and shallow DOF / gentle radial vignette (`vignette ~0.70–0.85`) keeping the hero sharpest.
  5. **Causal visual overlays & particles:** Used strictly to explain unseen forces (`#FFE600` / `#FF33CC` dashed alignment lines, `#2FD35B` green force arrows, `#E0262D` red dimension brackets + fractions, `#00FFFF` cyan motion arrows, or physical sparks/droplets/dust via `InstancedMesh`).

## 3. Camera Grammar
- **Vocabulary (pooled across 17 refs):** `push-in` (101x, 210s), `pull-out` (76x, 120s), `roll-ccw` (27x, 39s), `roll-cw` (14x, 15.5s), `tilt-down` (8x), `pan-right` (6x), `pan-left` (6x), `tilt-up` (2x).
- **Measured camera targets:**
  - **Moves per min:** `0 .. 50.6` (median **27.49**; aim for **18–38 moves/min**).
  - **Moving share:** `0.27 .. 1.0` (median **0.77**, i.e., moving ~70–85% of the runtime).
  - **Median move length:** `1.0 .. 2.5 s` (refs median **1.2 s**; max macro holds `3–7 s`).
  - **Fast zoom speed p90:** `20 .. 109 %/s` (refs median **63.49 %/s**).
  - **Handheld shake / micro-drift:** `shakeRms` `0.3 .. 16.5` (median **6.97**; `driftInHolds ~1.3 %/s`) — never lock onto a sterile, dead tripod.
- **Easing mix:** Balanced `ease-in-out` (~45% for informational dollies and cutaways) + `ease-out` (~38% for decisive snap push-ins and tool landings) + occasional `ease-in` (~15% accelerating into impacts/reveals).
- **Size & angle habits:**
  - **Hook (0–3 s):** 3/4 medium-close or macro shot already in motion on the problem object.
  - **Mechanism / Explanation:** Push-in to ECU or snap to flat **front/orthographic cutaway** when showing geometry, forces, or internal layers.
  - **Payoff (last 2–4 s):** Pull-out to medium/wide 3/4 view revealing the full spatial consequence.

## 4. Sonic Signature & Cause Table
- **Measured sonic signature:**
  - **Master loudness:** `-16.66 .. -5.74 LUFS` (refs median **-10.2 LUFS**; aim for `-11 to -9.5 LUFS`, true peak `< -0.3 dBFS`).
  - **SFX density:** `4.55 .. 15.26` events per 10 s (refs median **8.04 / 10 s**, i.e. ~1 crisp physical foley cue every `1.0–1.5 s`).
  - **SFX level vs voice:** `-2.83 .. +2.92 dB` (refs median **+0.19 dB**; hero impacts/reveals `0 to +2.5 dB`, motion/UI ticks `-4 to -12 dB`).
  - **SFX centroid (brightness):** `369 .. 3086 Hz` (refs median **1520 Hz** — warm body, crisp transient, never shrill >3.1 kHz median).
  - **SFX attack & decay:** median attack **48 ms** (`24–128 ms`: contacts `0–16 ms`, swells `80–220 ms`), short dry-room decay-20dB **0.10–0.18 s**.
  - **Bed:** low, unobtrusive ambient/tension pad sitting **-29.4 dB** below voice (`-34.8 .. -22.0 dB` band), sub/low-mid weighted (`<1 kHz`), no pulsing percussion, sidechain-ducked under narration.
  - **Anticipation:** Whooshes and panel flips lead the visual cut/contact by **40–120 ms**.
- **Cause table (all sounds forged from scratch via `forge.mjs`, never copied):**
  | Visual event | Role | Forged archetype + typical knobs |
  |---|---|---|
  | Solid block/object placed, boot step, lever lock | `contact` | `knock` (`material=wood|stone|metal`, `size=0.2..0.5`, `hard=0.4..0.7`) |
  | Heavy impact, explosion launch, tire drop | `contact` / `reveal` | `impact` (`size=0.5..1.0`, `hard=0.7..0.97`, `distance=0.4..0.7`) |
  | Sliding wood, marker stroke, rope drag, rollers | `motion` | `scrape` (`material=wood|plastic`, `hard=0.4..0.7`, `rate=9..18`) |
  | Camera whip, object toss, 3D flip-card cut | `motion` / `transition` | `whoosh` (`dir=-1..1`, `size=0.25..0.45`, `bright=0.4..0.8`) |
  | Thread/paper/sack/fabric pull | `motion` / `state-change` | `rustle` or `tear` (`hard=0.5..0.8`, `bright=0.6..0.8`) |
  | Metal tool snip, pin release, latch click | `state-change` | `snap` (`size=0.15..0.25`, `hard=0.8..0.95`) + `ring` (`material=metal, size=0.15`) |
  | Liquid dip, wet tissue swell, mud/pus release | `flow` / `state-change` | `squelch` / `suction` / `splash` (`wet=0.5..0.8`, `size=0.3..0.95`) |
  | Rope strain, spring compression, structural bend | `tension` | `creak` (`size=0.3..0.6`, `hard=0.5..0.7`) + `riser` (`size=0.4..0.6`) |
  | Spark/fuse burn, ice/casing fracture | `state-change` | `crackle` (`energy=0.5..0.9`, `dur=0.25..0.4`) |
  | Engine/machine idle or heavy haul | `bed` / `motion` | `rumble` (`size=0.7..0.85`, `rate=2..5`, `energy=0.8..0.97`) |
  | Dashed line, fraction bracket, green arrow pop | `label` | `snap` (`size=0.1`, `hard=0.4`, `-12 to -18 dB` vs voice) |
  | Final alignment / positive proof reveal | `reveal` | `sparkle` (`bright=0.5`, `dur=0.3`) + soft `impact` |

## 5. Voice Persona
- **Measured narrator DNA (17 refs):**
  - Median pitch `166 Hz` (`136–186 Hz`), **wide expressive pitch range `16.0 semitones`** (`13.9–18.4 st`, `std 6.07 st`), spectral centroid `461 Hz`.
  - Articulation rate **4.34 syll/s** (`3.75 .. 4.93 syll/s` target band; **~2.55–2.70 words/sec** overall including pauses).
  - Pauses **11.48 / min** (`2.86 .. 24.9 / min`), brisk `0.18 s` mean pause (`0.22 s` p90), `86%` speech share.
  - Emphasis **9.06 / min** (punchy stress on pivots, numbers, and physical verbs); confident falling endings on payoffs.
- **Kokoro voice selection (ranked via `voice-dna.mjs --rank`):**
  1. `am_fenrir` (`dist 2.03`, `f0 136 Hz`, **best pitch range `12.7 st`** — closest to the refs' `16 st` dynamic range).
  2. `am_eric` (`dist 1.97`, **`f0 157 Hz`** — closest median pitch to `166 Hz`, `9.88 st` range).
  - *Note on limits:* Free local Kokoro voices reach `~10–13 st` pitch range vs the reference narrator's `16 st`; use `--wps 2.65` with short comma-separated breaths (`0.12–0.22 s`) and crisp phrasing, or offer `voice-import.mjs` if the user wants human-recorded `16 st` inflection.

## 6. Script DNA
- **Hook (0–3 s):** Immediate second-person hypothetical (`"If you try..."`, `"If you stepped..."`) or direct imperative (`"Tie the rope..."`) naming the physical object/action in frame 0. No greetings, no "Did you know", no trivia preamble.
- **4-Beat Structure:**
  1. **Common misconception / trigger (0–5 s):** Show what fails or what initiates the event (`"...will just fall"`).
  2. **Causal pivot (4–7 s):** `"Instead..."`, `"But sometimes..."`, `"This pressure..."`, `"Then..."`.
  3. **Ordered step-by-step physics (6–22 s):** Strictly sequential cause-and-effect (`"Then..."` -> `"This creates..."` -> `"until..."`). **Every sentence = 1 concrete drawable physical action.**
  4. **Payoff & abrupt stop (last 3–5 s):** Final result lands visually; script ends immediately on the consequence. No outro, no CTA.
- **Word budget & phrasing:** ~`2.6 words/sec` (`~26 words` per 10 s, `~75–80 words` per 30 s). Sentences `8–15 words` (median `12`), Grade 6–8 plain words, active verbs, specific fractions/quantities (`"halfway"`, `"a quarter"`, `"three prongs"`).

## 7. Captions and Overlays
- **Captions:**
  - Centered horizontally (`left: 6%; right: 6%`), vertical center at **`78%` of frame height (`capY=0.78`)**.
  - **1–3 words per chunk**, swapping every **0.7–0.9 s (`beat=0.84 s`)** synced to spoken word timestamps (`captionsByBeat(WORDS, 0.84)`).
  - Font: heavy geometric sans-serif (`Montserrat` / `Avenir Next` / `Arial Black` fallback), **weight 800**, **~50–54 px** at `1080x1920` (measured ~96 px bounding box with line-height/shadow), **pure white `#FFFFFF`**, sentence-case (never ALL CAPS), crisp dark outline/drop shadow (`0 3px 8px rgba(0,0,0,0.8), 0 0 3px rgba(0,0,0,0.9)`).
- **Overlays (`overlays.js`):**
  - Dashed center-of-gravity / axis guides (`#FFE600` yellow or `#FF33CC` magenta, `8 px` stroke).
  - Force / motion direction arrows (`#2FD35B` green or `#00FFFF` cyan, `18–22 px` stroke).
  - Dimension brackets & fractions (`#E0262D` red ticks + white-stroked `#7A2CFF` or `#FFFFFF` labels like `1/2`, `1/4`).
  - Subtle glowing highlight emissive tint on the active part (`green`/`white` flash for 0.4–1.0 s when named).

## 8. Transitions
- **Primary:** Continuous camera re-framing or seamless 3D motion within a shot (moves directly into the cutaway or next assembly step).
- **5-Frame Soft Blur / Flash Cut (`softCut`):** Quick ~`0.16 s` (`5 frames @ 30fps`) motion blur + subtle brightness dip between distinct spatial beats.
- **3D Flip-Card / Panel Turn:** Rare (`1x` per video when jumping from exterior macro to internal cross-section or new location, e.g. at `5.0 s` or `22.0 s`), accompanied by a `40–120 ms` leading `whoosh` + `rustle`.

## 9. Cast and Props (Original Only — Never Copy)
- **Original cast:** Use faceless articulated studio mannequins or stylized articulated hands/figures built from clean procedural primitives/GLTF (`Xbot` or original geometric jointed figures/hands in neutral slate `#4B5563` / warm clay `#D8A888` with simple workwear `#2F4F6F` / `#D98245`). **Never** copy real YouTube creator faces, channel characters, or branded outfits.
- **Original props:** Build topic-specific mechanical/tabletop/cutaway assemblies (beveled beechwood blocks, brushed steel levers, brass spring cylinders, glass beakers, matte stone tables, painted metal carts) using real PBR textures + procedural bevels/wear. **Never** include any channel watermark, embossed brand text, or channel logo on props.

## 10. Never-Do List
1. **Never** copy, sample, loop, or filter audio from `refs/zackpro/` — every SFX must be forged fresh via `forge.mjs`.
2. **Never** copy characters, faces, channel names, embossed logos, or script lines from the reference videos.
3. **Never** place captions below `88%` height, make them ALL CAPS, or display whole-sentence paragraphs at once (strictly `1–3 words` at `78%` height).
4. **Never** open with `"Did you know..."`, `"Today we'll look at..."`, or end with `"Subscribe for more!"`.
5. **Never** add decorative whooshes/pops with no visible physical or graphic cause.
6. **Never** leave the camera completely dead during holds (always keep seeded micro-drift) or exceed `3.1 kHz` median SFX shrillness.
7. **Never** ship a video with `dna.mjs compare` score `< 85` (or `< 70` on the A7 self-test) without fixing flagged bands.

## 11. TARGETS Line
`TARGETS: shot=3.67 beat=0.84 wps=2.65 capY=0.78 lufs=-10.2 aspect=9:16`

*(Key DNA bands from `styles/ZACKPRO_DNA.json`: LUFS `-16.66..-5.74` · SFX/10s `4.55..15.26` · SFX vs voice `-2.83..+2.92 dB` · SFX centroid `369..3086 Hz` · Bed vs voice `-34.78..-22.02 dB` · Moves/min `0..50.6` [aim 18..38] · Moving share `0.27..1.0` [aim 0.65..0.90] · Complexity `41.8..81.7` [aim 58..74] · Articulation `3.75..4.93 syll/s` · Pitch range `13.04..19.26 st`.)*

## 12. Lessons
- **A7 Self-Test (2026-12-08, `renders/zackpro_ratchet_test/demo.mp4`, DNA score 96/100):**
  - Keep camera beats >= 1.5 s with an explicit hold beat so `camera.mjs` measures `25–38 moves/min` instead of `51.4/min`.
  - Keep `bed` gain around `-12 dB` in `autocue.mjs` (when `forge.mjs` beds peak at `-9 dBFS`) so bed-vs-voice lands near `-29..-33 dB` rather than `-37.5 dB`.
  - Give moving cutaway parts (`pawlPivot` vs `housingRing`) >= `0.05` Z-clearance to avoid coplanar Z-fighting, and position `Overlays.bracket` labels with colored fill (`#E0262D`) since `overlays.js` adds a white stroke halo.
  - On Windows, `contactSheet` (`drawtext` without `fontfile`) fails due to Fontconfig; for full Phase B videos, also pull Poly Haven CC0 HDRI & surface textures (`assets.mjs`) for maximum micro-surface realism.
- **Phase B Video (`2026-12-08`, `renders/zackpro_jealous_shadows/final.mp4`, DNA score 96/100):**
  - Run `render.mjs --stills` (or copy `three.module.min.js` + `addons/` first) before `autocue.mjs`, because `<script type="module">` importmaps fail silently before `vendor()` copies Three.js locally.
  - AAC 192k encoding can add ~`+1.2 dB` inter-sample peak overshoot over `mix.wav`; target `-11.4 LUFS` with an `alimiter=limit=0.78` (`-2.0 dBFS` WAV ceiling) so the final MP4 true peak stays safely `< -0.3 dBFS`.
  - Keep `tts.mjs` silence gaps and single-clause lines uniformly resampled to `48000 Hz` mono before FFmpeg `concat`, otherwise `24000 Hz` lines play at 2x speed/pitch when mixed with `48000 Hz` multi-clause lines.
  - Keep `script.json` split into full sentences rather than breaking mid-sentence clauses unless needed, so `voice-dna.mjs` `pausesPerMin` stays inside `2.86..24.9/min`.
  - Avoid `forge.mjs` `creak`, bright `scrape`, or `zap` sweeps for repeated tension/elastic cues (`> 2.5 kHz` stick-slip squeals); prefer warm low-mid `knock` (`rubber`), `suction` (`bright <= 0.18`), and low `rumble` (`bright <= 0.20`).
- **Phase B Video (`2026-12-08`, `renders/zackpro_water_droplet/final.mp4`, DNA score 98/100):**
  - In bright HDRI/plasma Three.js scenes, apply a soft filmic highlight rolloff (`<= 0.90` RGB) in the final post-pass so specular hotspots don't inflate the median row white count (`>= 248`) in `captionStats` and HTML `#FFFFFF` captions stay cleanly isolated.
  - Set all shared scene light intensities and colors (`heatPoint`) unconditionally inside `onSeek(t)` across every stage branch so out-of-order seeking remains 100% deterministic.
  - Spell out spoken numbers/units (e.g., `"two hundred degrees"`) in `script.json` when using `tts.mjs` so raw word counts match spoken words and `--speed 0.92` keeps `articulationRate` inside `3.75..4.93 syll/s`; pass `--aspect 9:16` to `qa.mjs` because the backticked `TARGETS` line in `ZACKPRO_STYLE.md` appends a trailing backtick to `aspect`.
- **Phase B Video (`2026-12-09`, `renders/zackpro_popcorn_explosion/final.mp4`, DNA score 98/100):**
  - Never share a mutable `MeshPhysicalMaterial` (e.g. `shellBackMat` whose `emissiveIntensity` is animated in one stage) with another stage's meshes, and pre-warm all 3D stages + SVG `drop-shadow` overlay pills inside `window.READY` (and avoid starting an animated SVG label right on a `qa.mjs` determinism sample timestamp like `0.75 * DUR`) so out-of-order `seek(t)` hashes match 100%.
  - For `overlays.js` `ov.label` pills with bold uppercase text, pass `pad: 58..64` and `size: 34..36` so wide glyphs never overflow the `text.length * size * 0.56` pill width formula.
  - Hide side instrumentation props (e.g., pressure gauges) cleanly during tight ECU zooms on the hero object so they never peek half-sliced at the left/right frame edge, and verify symmetrical cutaway `SphereGeometry` `phiStart = 0.85*PI, phiLength = 1.30*PI` against front `+Z` rim rings.
- **Phase B Video (`2026-12-09`, `renders/zackpro_oobleck_water/final.mp4`, DNA score 98/100):**
  - Always await `TextureLoader` completion promises inside `window.READY` alongside `HDRLoader` and `document.fonts.ready`, otherwise fast `qa.mjs` determinism jumps catch undecoded 1K textures on early timestamps.
  - Keep top-right HUD cards (`#vhud`) `<= 400px` wide (`right: 6%`, modest `box-shadow` spread `<= 18px`) so subpixel shadow edges never graze `x = 539` of the `540px`-wide `qa.mjs` determinism viewport.
  - Keep transparent liquid containment meshes `depthWrite: false` with lower `renderOrder` than internal solid mechanisms (e.g., submerged ankle collars or impeller blades), and keep ground-level white shock rings above the `y = 78%` caption strip so white captions stay crisp.
