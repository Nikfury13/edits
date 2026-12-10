---
name: style-cloner
description: Turn 1-3 reference videos from any channel into a measured, detailed style file (look, motion, camera, captions, audio, script formula, title pattern) that another agent can follow to recreate the style 1-to-1 in code. Use when the user wants to copy, clone or reverse-engineer a video style.
---

# Style Cloner

A guessed style file makes a guessed video. This skill measures first, then looks, then writes.

## 1. References (2-3 videos is enough)
The user puts the reference video files into `refs/<style>/` (one folder per channel). Work only with the files that are there; never download videos from YouTube or any other site.
If the folder is empty or missing, stop and tell the user in one line exactly which folder to fill (for example `refs/ricks`) with 2-3 video files.
Long videos are fine: measure.mjs measures the first 2 minutes on its own (that shows the whole style and saves quota). Never cut or change the user's own files.
The best references are the channel's top recent videos in the format you want to make: the style that went viral is the one to copy.

## 2. Measure (numbers, not guesses)
```
node skills/style-cloner/scripts/measure.mjs refs/<style>
```
Give it the folder, not `*.mp4`: Windows PowerShell does not expand `*` for node, so the folder form works on every computer.
You get: cut times, shot length (mean, median, shortest, longest), cuts per minute, dominant colours (hex), loudness, words per second (v1.2: heard from the narrator by the free recogniser, no subtitle file needed), **the caption position and caption beat** (where the white captions sit, how tall they are, how often a new chunk appears), a motion-energy number, a **Pace mode** verdict, a ready `TARGETS:` line, one frame per shot in `*_shots.jpg`, and the reference folder: `refs/<style>/stills/` (every shot as its own still, up to 60 per video) and `refs/<style>/transcripts/` (what the narrator says, when a subtitle file sits next to the video).
If `presets/<STYLE>.md` exists, compare your numbers with it and use the real measured ones.

### Read the Pace mode line first (v1.2)
`measure.md` ends its summary with **Pace mode: cut-based** or **continuous**.
- **cut-based**: the rhythm is the shot length (Vox, Rick's, most Shorts). Use `shot=` from the TARGETS line.
- **continuous**: few hard cuts (under ~18 per minute) because the camera keeps moving, objects morph and the scene evolves in one take (Zack D.-style 3D "how it works" Shorts). Shot length is meaningless here: the 5 reference Shorts measured "5 s per shot" while a new caption appeared every 0.9 s and something new happened on each one. Pace the style by the **caption beat** (`beat=` in TARGETS) and by animation beats, and say so in the style file. Build it from `template/explainer.html` (one continuous camera path + `Overlays`), not from a stack of stills.
- Always copy the suggested `TARGETS:` line (it includes `capY=` caption height and `lufs=` reference loudness, which QA checks on your render).

## 3. Watch (look at every shot sheet)
The shot counter catches hard cuts AND fast whip/blur transitions (a hard-cut detector alone found 2 shots in a 65 s Rick's video that has ~37). Still: trust your eyes over the number. Known limit: on dark footage in one colour family (Fern-style teal scenes) it undercounts cuts, so count one 20 s stretch by hand. Look at the frames for caption size, position and casing, character design and transition type, and write them down exactly.
Open every `*_shots.jpg`. For details, pull exact frames:
`ffmpeg -ss 12.4 -i refs/<style>/video.mp4 -frames:v 1 refs/<style>/stills/close_12.4.jpg`
Look for, and write down:
- **Line and fill:** outline thickness and whether it varies, flat or shaded colour, gradients, textures (paper, grain, halftone).
- **Light:** direction, rim light, time of day, shadows, how colours shift between scenes.
- **Characters:** proportions, faces, how consistent they are, how they move (full animation, limited key poses, puppet rig, still).
- **Camera:** shot sizes, angles, the one move per shot, when it cuts (on a word, on a beat, on an impact).
- **Graphics:** captions (font weight, size, colour, position, word-by-word or chunks, highlight colour), labels, arrows, charts, HUDs.
- **Sound** (use the subtitles + your ears via the measure numbers): voice type and pace, music genre and when it builds, which SFX land on what.
- **Script:** the first 3 seconds word for word, how tension builds, any repeated device (counter, "You see", day numbers), the ending.
Read every transcript in `refs/<style>/transcripts/` for the script formula. Copy the 6-10 stills that define the look best into `refs/<style>/key/`: the critic and the image tool (as style reference) use those.

## 4. Write the style file
Write `styles/<STYLE>_PROMPT.md` with exactly these sections. Be concrete: hex codes, pixel sizes, seconds, example lines. "Cinematic" or "vibrant" without numbers is not allowed.

```
# <STYLE> style file
TARGETS: <paste the suggested line from measure.md, e.g. pace=continuous beat=0.88 wps=2.6 capY=0.78 lufs=-10 aspect=9:16>   (cut-based styles list shot= and beat=; continuous styles list pace=continuous and beat= and QA then ignores shot length; QA checks whatever is listed)
MODE: CODE, HYBRID or EXPLAINER (EXPLAINER = continuous camera + annotation overlays, built from template/explainer.html, with Three.js scenes inside when the refs are 3D; CODE/HYBRID when the look comes from high-end renders or illustration that code shapes can't match: rich painted sets, photoreal people, cinematic film stills)

1. Format: resolution, fps, length range, aspect
2. Look: palette (hex + where each is used), line work, shading, textures, light, grain
3. Characters and objects: design rules, proportions, consistency rules, how they move
4. Layout and typography: fonts (with free local fallbacks), sizes, safe zones
5. Motion and camera: the moves used, speeds, easing, what never moves
6. Shot rules: shot length, shot types in rotation, what each shot must contain, frame 0 rule
7. Captions and callouts: exact spec
8. Audio: voice (run `voice-audition.mjs` on a line from the script and let the user pick; pace; the reference loudness),  music (genre, BPM, where to get a free track), SFX map (event -> sound from assets/sfx)
9. Script formula: beat-by-beat structure with timings for a 15 s demo and a 45-60 s full video, 3 example hook lines in the style, words per second
10. Title and packaging pattern: how this channel titles videos (pattern + 3 examples), thumbnail/first frame rule
11. Render recipe: which technique builds it best (HTML/CSS, SVG cel, canvas, Three.js), and the key tricks
12. QA checklist: 8-12 yes/no checks that compare a render to the references
Lessons: (empty, filled by qa-critic and user feedback)
```

### Be honest about what code can match (write it in section 11)
Say in the style file which parts of the reference the render engine can reproduce (colours, camera path, annotation overlays, captions, rhythm, sound) and which it can't (physically simulated liquids, cloth, soft-body deformation, photoreal skin). For those, name the closest buildable approximation (a stylised cross-section, particles, a morph between two meshes, a pre-made still with parallax). Never promise the original's simulation.

## 4b. Build the style library (the brain of the style, reused by every video)
An AI that only "watches" a video sees about 1 frame per second, so it misses zooms, colours and depth. That's why we measured every cut and pulled a frame per shot. Now save what you found as reusable parts, so every new video is assembled from the same pieces instead of re-invented (more consistent, and much cheaper on quota):
```
library/<style>/
  INDEX.md        one line per item: file, what it is, when to use it
  characters/     one file per recurring character: a JS/SVG function (or image + description) that draws it, plus its poses
  backgrounds/    reusable sets (room, street, sky, diorama block, map)
  props/          objects that recur (weapons, boxes, lamps, vehicles)
  motion.md       the moves this style uses, with exact easing + durations (see render-engine/motion.md)
  palette.json    named colours from measure.md
  sfx.md          which sound from assets/sfx goes on which event
```
Rules:
- Every scene **must check the library first** and reuse from it. Only create a new part if nothing fits, then add it to the library and INDEX.md.
- Characters keep one fixed description and one drawing function. Never redraw a character from scratch in a new video.
- Always compare against the ORIGINAL reference stills, not against your own last render (copies of copies drift and get worse).

## 4c. Save it as the user's own skill (when asked, e.g. "turn it into my own skill with the same name" + "Folder: <name>")
The folder name is the style name: refs/<name> → styles/<NAME>_PROMPT.md → skills/my-<name>-style. Use it exactly as the user typed it (lowercase, no spaces; if it has spaces, use dashes).
Create `skills/my-<name>-style/SKILL.md` with exactly this shape (copy it, fill the <> parts):

```
---
name: my-<name>-style
description: The user's own <Channel> style, cloned from refs/<name>. Use when the user asks for a video "in my <name> style" (any capitalisation).
---
# My <NAME> style
1. Style file: styles/<NAME>_PROMPT.md (follow every section, the TARGETS and MODE lines, and read its Lessons first). Library: library/<name>/. References: refs/<name>/stills.
2. Read skills/voice-director, skills/shot-director, skills/render-engine and skills/qa-critic SKILL.md (and skills/scene-3d for 3D).
3. Make it: script in the style's formula (true, checkable; default 15 s) → voice → shot plan → scene in the style's MODE → music + sound effects → preview → QA → final.
4. Keep the characters identical in every shot (use the cast in library/<name>/; for flat cartoon casts, empty AI sets + template/characters.js).
5. Before showing anything: run QA, compare every frame against refs/<name>/stills, then act as a strict critic (anything cut off, floating, passing through something, off-style), fix it and re-render until clean.
6. Save as renders/<name>_<topic>/demo.mp4 and reply in 3 short lines: file, QA result, anything off.
7. Every mistake found → one line in the Lessons section of the style file.
```
Then tell the user the one line that uses it: `Make a 15-second video in my <NAME> style about <topic>.`

## 5. Hand off
Tell the user the style file is ready and the 3 most important things that make this style recognisable.
Then the next step is a 10-15 s demo built from the library: follow `skills/shot-director` and `skills/render-engine`.

## Quota savers
- Measure once, then work from `measure.md` + stills. Don't re-open the videos.
- 2-3 references, trimmed to 2 minutes each.
- Don't read the other SKILL.md files until you reach that step.
