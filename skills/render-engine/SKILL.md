---
name: render-engine
description: Build a scene in HTML/SVG/canvas/Three.js from a style file and shot plan, make the free local voiceover, sound effects and music mix, and render a frame-perfect MP4 with no flicker. Use for every demo and full video in the Style Lab.
---

# Render Engine

Free, local, frame-perfect. The order matters: voice first, then pictures locked to the voice.

## 0. One-time setup (in the MD-Style-Lab folder)
```
npm install
npm i kokoro-js          # free local voice; first use downloads the model once
node skills/render-engine/scripts/sfx.mjs assets/sfx
```
The renderer uses your installed Google Chrome. If it says no Chrome was found, install Chrome.

## 1. Voice first
Write the narration as `renders/<project>/script.json`: `[{"id":"l01","text":"..."}, ...]`, one line per sentence.
```
node skills/render-engine/scripts/tts.mjs renders/<project>/script.json renders/<project>/voice --voice <the voice the user picked> --wps <TARGETS wps>
```
Not sure which voice? `node skills/render-engine/scripts/voice-audition.mjs "<a line>" renders/voice-test` first (voice-director section 0).
Read `skills/voice-director/SKILL.md` first (voice per style, writing for the ear). This gives `voice.wav`, `timing.json`, `words.json` and `words.js` (every word's start time; add `<script src="voice/words.js"></script>` to the scene and use `window.WORDS`). It keeps ONE speed for the whole script and reaches the style's pace with natural pauses.
If Kokoro can't install, tell the user. Never fall back to the robotic system voice without asking.
Own voiceover from the user (their voice or ElevenLabs): `voice-import.mjs <audio> <script.json> <outDir>` instead of tts.mjs (same output files). No voiceover: see skills/voice-director section 6.

## 2. Scene
**First read `skills/polish/SKILL.md`** (text sizes, one hero, light, colour). If there is no learned style for the topic, pick a look in `presets/LOOKS.md` and write `LOOK: <NAME>` in STATUS.md. Hero numbers: `ov.stat(...)`, never a HUD panel. Every label in HTML/SVG, never inside the WebGL canvas.
Pick the template from the style file's MODE line:
- **CODE** (Vox, maps, object stories): `template/scene.html` (+ `skills/scene-3d` for 3D).
- **EXPLAINER** (continuous "how it works" styles: no hard cuts, one camera path, annotations on the spoken words): `template/explainer.html` + `template/overlays.js`. GSAP-free; `camera([...])` for the one continuous move, `Overlays` for arrows, dimension brackets ("1/2"), dashed guide lines, labels, pulses and counters, `softCut()` for the 5-frame blur dissolve, `captionsByBeat(WORDS, beat)` for 1-3 word captions, `sfx(name, at)` for sounds. Put pictures or a Three.js canvas (drawn inside `onSeek`) in `#world`. `Overlays.layer(world)` follows the camera, `Overlays.layer(stage)` stays fixed on screen.
- **HYBRID** (Rick's, Zack D. with people or animals, Fern cinematic): `template/hybrid.html`. You only fill its CONFIG block: one image per shot, a camera move each, the style's transition (whip/blur/fade/cut, measured on the originals), its caption style and titles.
- **Rick's:** `template/hybrid.html` + `CONFIG.characters` (the cast from `template/characters.js`: hats, outfits, expressions, arm poses, walking). Images are EMPTY sets.
- **Fern CODE:** `template/fern3d.html`, a tested full scene (letterbox, grid map card + glitch title, wireframe build-in, glossy mannequin, fog, beam, gold title, typewriter). Keep the tricks, swap the sets.

Copy the chosen template to `renders/<project>/scene.html` and build every shot from `shots.md`. **Check `library/<style>/` first** and reuse its characters, sets, props, palette and motion. Read `skills/render-engine/motion.md` for easing; never animate everything linear with the same ease.
The contract (the renderer depends on it):
- `window.DUR` = total seconds, `window.W` / `window.H` = size, `window.READY` = promise for fonts, images and models
- `window.seek(t)` draws the exact frame at time t. All motion comes from the paused GSAP timeline `tl` or from `onSeek(t => ...)` hooks.
- **Banned:** CSS animations or transitions, `setTimeout`/`setInterval` for motion, `requestAnimationFrame` loops, `Date.now()`, unseeded `Math.random()` (use `rnd()`).
- Helpers: `shot(id, in, out)` hard cuts, `showBetween(el, in, out)` for anything that appears or disappears, `kenBurns(sel, in, out, from, to)`, `captions(words, highlightWords)` from words.json.
- **Never use `tl.set(..., {visibility})` for showing things at time 0.** GSAP doesn't fire a set at 0 on `seek(0)`, so frame 0 comes out empty. Use `showBetween` (it is driven from t every frame).

### Technique by style
- **Continuous 3D explainer (Zack D.-type "how it works"):** EXPLAINER template + `skills/scene-3d` for the objects. Bright gradient backdrop, one slow camera path, a new thing on every caption chunk, annotations in the references' language, a physical sound on each event. Check `measure.md` for the caption beat and `capY`.
- **Paper collage / doc (Vox):** HTML layers, real photos with CSS filters (`grayscale(1) sepia(.2) contrast(1.1)`), drop shadows, SVG marker strokes drawn with `stroke-dashoffset`, bars growing from the baseline (`transform-origin: bottom`), paper grain overlay.
- **2D cel / graphic novel (Zelva):** SVG characters made of filled paths with a thick dark outline (`stroke-width` 6-10 that varies per part: draw a second offset stroke for thick-thin), 2-3 flat tones per material (base, shadow, rim highlight), a warm rim light via a clipped lighter shape, film grain, limited animation (swap key poses at 6-8 fps with `Math.floor(t*8)`), snap zooms on cuts.
- **Rick's Clips:** HYBRID for the real look (rich painted sets). CODE fallback: skills/scene-3d "Rick's" rig with SVG characters (round expressive heads, tube robe bodies) pinned to 3D points.
- **Photoreal 3D (Zack D.):** object stories in CODE with skills/scene-3d "Product macro" (studio HDRI, clearcoat/transmission materials, real textures). People/animal stories in HYBRID.
- **Fern cinematic:** HYBRID for mannequin film stills, or CODE with the skills/scene-3d "Fern" rig (Xbot mannequin, HDRI, fog, volumetric beam, gold titles).
- **Pixel 3D explainer:** Three.js with an `OrthographicCamera`, `MeshToonMaterial` or flat colours, `renderer.setPixelRatio(0.25)` + CSS `image-rendering: pixelated` for the pixel look, a monospace pixel font HUD, everything cut on the music beat.
For Three.js follow `skills/scene-3d/SKILL.md` (import map for add-ons, free assets, deterministic animation, known bugs).

### Hybrid mode: free AI stills + code motion (best look for Rick's Clips, Zack D. people stories, Fern cinematic, Zelva)
Code-drawn characters look flat next to a high-end rendered channel. Make the key frames as images, then edit them in code with `template/hybrid.html`:
1. For each shot, write an image prompt from the style file: the same style words every time, plus the character's fixed description, plus the shot's framing from shots.md. Generate the images free in the Gemini app (gemini.google.com, free account), or with Antigravity's own image generation if your plan has it. 9:16, one image per shot, and 2-3 pose variants for shots where a character acts ("same character, same outfit, now raising the revolver").
2. Save them as `assets/images/<project>/shot01.png` etc.
3. Fill the CONFIG in `hybrid.html`: each shot = image + move (push/pull/left/right/up/down/tilt) + optional `shake` for impacts + optional `fg` (a cut-out of the subject made with `cutout.mjs`, which moves faster = real parallax depth). Set `transition` and `captions` from the style file.
4. Check every image before using it: same character design in every shot, no extra fingers or melted faces, no text or logos baked into the image, nothing that copies a real channel's character or logo.
This stays free and gets much closer to the real channel. Keep the same seed words and the character description identical in every prompt so faces stay consistent.

### Images
Real photos: `node skills/render-engine/scripts/photos.mjs "<name + year>" renders/<project>/assets 4` (Wikimedia Commons, free licences only, writes CREDITS.md). Cut people out for collages: `node skills/render-engine/scripts/cutout.mjs in.jpg out.png` (free local background removal, tested). Never reuse the same image in two shots of one video.

## 3. Preview stills before the full render (saves time)
```
node skills/render-engine/scripts/render.mjs renders/<project>/scene.html renders/<project>/preview.mp4 --stills 0,1.5,4,7,10
```
Look at the PNGs in `renders/<project>/stills/`. Fix anything wrong before rendering video.
**Phone-size check (mandatory):** make a contact sheet at about 300 px per frame and judge it like a viewer on a phone: `ffmpeg -pattern_type glob -i 'renders/<project>/stills/*.png' -vf "scale=300:-1,tile=4x2" -frames:v 1 renders/<project>/phone.jpg` (on Windows list the still files with repeated `-i` instead of the glob). For each frame ask: what is the hero? can I read every word? is anything cut by an edge? is it bright and clean? Fix before the video render.

## 4. Sound
Fastest: list sounds in the scene with `sfx('splash', 2.4)` (EXPLAINER template) or `window.SFX`, then `node skills/render-engine/scripts/autocue.mjs renders/<project>/scene.html renders/<project>/voice renders/<project>/cues.json --music renders/<project>/music.wav` (it drops anything over 4 effects in 4 seconds and reports missing sounds). Or write `renders/<project>/cues.json` by hand (format at the top of `mix.mjs`):
- **Voice:** `voice.wav`, starting about 0.2 s in.
- **Music:** make an original free bed in 1 second: `node skills/render-engine/scripts/music.mjs <curious|whimsy|mystery|tension|epic> <seconds> renders/<project>/music.wav` (Vox = curious, Rick's = whimsy, Zack D. = mystery, Fern = tension). For full uploads the YouTube Audio Library is also free.
- **SFX:** from `assets/sfx/` (v1.2 adds a physical set for explainers: splash, drip, squelch, rumble, snap, creak, sparkle, scrape, suction, glass, ding; run `node setup.mjs` once to make them). Whoosh on scene changes, pop/click on text, impact/hit/gunshot on actions, paper/marker for doc styles, riser into a reveal. Fewer and on the exact frame beats many. At most 4 SFX in any 4 seconds, none in the first 0.3 s or last 0.4 s.
```
node skills/render-engine/scripts/mix.mjs renders/<project>/cues.json renders/<project>/mix.wav
```

## 5. Render
For every check use preview mode first (half size, 15 fps, about 5x faster):
```
node skills/render-engine/scripts/render.mjs renders/<project>/scene.html renders/<project>/preview.mp4 --audio renders/<project>/mix.wav --preview 1
```
Only when QA passes on the preview, render the final:
```
node skills/render-engine/scripts/render.mjs renders/<project>/scene.html renders/<project>/<name>.mp4 --audio renders/<project>/mix.wav --fps 30
```
It uses 4 workers by default; on a MacBook Air keep `--workers 3` if it gets hot. Rough speed: a 15 s 2D or hybrid demo takes 1-2 minutes; heavy 3D (a moving sea, shadows) takes longer, so always preview first.
The renderer retries a crashed worker once, cuts the audio to `--from/--to` ranges, checks the frame count, shows a % and time left, and warns about scene errors. Then run the QA Critic. Never report done before it passes.
