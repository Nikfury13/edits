---
name: polish
description: The universal "looks premium on a phone" bar for EVERY video in every style and every topic. Picks a look for the topic, sets text sizes, layout, lighting and backdrop rules, and tells you how to fix a scene that scores badly. Read it before building any scene and again before saying a video is done.
---

# Polish (v1.4)

A style file says what a channel looks like. This skill says what **any** video must be before it is allowed to ship. It exists because a render can follow every style number and still look cheap: tiny HUD text, a dark muddy scene, ten colours, a hero that is not the clearest thing on screen.
These rules are enforced by `skills/qa-critic/scripts/polish.mjs` (qa.mjs runs it automatically). Numbers, not opinions.

## 0. Pick the look first (before any code)
1. If the user named a style or has a learned style (`styles/<STYLE>_STYLE.md`, `skills/<name>-style`), that style wins. Use this skill only for the rules in sections 2-6, which apply to every style.
2. Otherwise pick a look for the topic from `presets/LOOKS.md` (the table at the top) and write its name on the first line of `renders/<project>/STATUS.md`: `LOOK: STUDIO-GLOSS`. Use the same look for the whole video. Never mix two.
3. Phone test, always: the picture is judged at 1/3 size, on a phone, with the sound off.

## 1. One hero, one idea per shot
- Every shot has ONE hero (the object or place the sentence is about). It is the biggest, sharpest, brightest, most saturated thing in the frame.
- Everything else is quiet: soft, darker or flatter, and never as busy as the hero. If two things compete, remove one.
- Frame 0 is the thumbnail: the whole hero, centred, nothing cut by the side edges, a readable idea in under 1 second. (Close-ups that crop the hero are for later shots, never for frame 0.)
- Show scale with a ruler (a hand, a table, a person, an Earth) before showing a huge number.

## 2. Text (enforced by polish.mjs)
- Nothing under **40 px tall** at 1080 wide. No fine print, no "HUD panels", no tiny gauges, no data tables. If it is worth saying it is worth 48 px+. If it is not, delete it.
- **Hero numbers 90 px+** with `ov.stat(...)` (big number + a small spaced label under it, near the top, like "x300 AIR PRESSURE"). One stat at a time.
- At most **3 text pieces** on screen at once (caption + at most 2). Text may cover at most 22% of the frame.
- Keep text out of the app zones: top 6%, bottom 12%, outer 6% at the sides. Captions sit where the style file says (usually 78% of the height).
- Put EVERY label in HTML/SVG (`overlays.js`), never drawn inside a WebGL canvas, so the checker can read it.
- Label words, not sentences: 1-3 words ("ATOMIZES MID-AIR"), caption carries the sentence.

## 3. Colour and light
- **3 colours + neutrals:** one backdrop colour, the hero's colours, one accent (for numbers/arrows). More than that looks like a game level.
- **Backdrop:** a clean gradient or flat colour in the look's palette. Never a busy photo, never pure black. Keep the darkest shot above 14% brightness (qa fails "murky"); a short intentional dark moment goes in `window.DARK_OK`.
- **Separation:** the hero is a different brightness from the backdrop (dark hero on light backdrop or the reverse) AND has a rim/edge light so the outline is crisp.
- **Light:** one soft key + one rim + a soft contact shadow under the hero. Add a gentle vignette. No flat, unlit shapes.
- **Saturation:** punchy colour reads premium; grey-brown mid-tones read cheap (unless the look is DARK-CINEMA, where the contrast comes from one bright light source).

## 4. 3D and materials (when the scene uses Three.js)
- No default `MeshBasicMaterial`/flat-shaded low-poly hero unless the style is PIXEL. Use `MeshPhysicalMaterial` or `MeshStandardMaterial` with an environment map (studio HDRI), bevelled edges, roughness variation (never one flat roughness), clearcoat on plastic, transmission on glass.
- Real objects get a real surface: wood grain, brushed metal, a slightly worn edge. A table or stool must look like wood, not a brown box.
- Ground = a real texture or a soft shadow catcher, never an empty void with a floating object.
- Macro / molecular / cutaway shots: keep them on the look's backdrop colour with ONE glossy repeated shape (clean spheres, a clear 2-colour scheme), shallow depth of field. Not a pile of 20 colours.
- Particles, debris and effects must be physical (they come from something that just happened), with motion blur or soft edges. Hard-edged confetti reads cheap.

## 5. Motion
- One clear camera move per shot (push in on the hero, pull out for the result), eased (`ease-in-out` for information, `ease-out` for hits), 0.6-2.5 s. Never linear. Holds keep a tiny seeded drift.
- Something visibly new every 0.7-1.0 s (a caption chunk, a number tick, a part moving). A shot with nothing new for 1.6 s is dead.
- Numbers escalate: each step is bigger than the last (x300, then x10,000, then 5 Earths). Escalation is the engine of "what if" and "scale" videos.
- Cuts land on spoken words or impacts, never mid-word.

## 6. Self-review loop (mandatory)
1. Render 8 stills (`--stills`) and look at every one **at phone size** (shrink the contact sheet to ~300 px wide). For each: can I tell what the hero is? can I read every word? is anything cut by an edge? is it bright? Fix before rendering video.
2. After rendering: `node skills/qa-critic/scripts/qa.mjs <mp4> --page <scene.html> --style ... --refs ...` (includes polish). For a topic with a look and no learned style also run `node skills/qa-critic/scripts/polish.mjs <mp4> --page <scene.html> --look <LOOK>`.
3. Fix in this order: text size/clutter -> hook frame -> murky/flat -> hero focus -> look bands. Re-render only the broken part (`--from/--to`). Max 3 rounds, then tell the user what still fails.
4. Add one line per real problem to the style file's Lessons (or to `renders/LESSONS.md` when there is no style file).

## 7. What polish cannot see (say it honestly)
It measures text size/clutter/safe zones, brightness, contrast, hook-frame framing, hero-vs-background focus, and (with `--look`) colour/focus numbers. It cannot judge taste, anatomy, whether a model looks real, or text drawn inside a canvas. The eye check on `compare.jpg` and the phone-size contact sheet stay mandatory.
