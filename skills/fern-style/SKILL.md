---
name: fern-style
description: Ready-made Fern documentary style: glossy faceless mannequins, dark cinematic light, wireframe build-in, red grid map cards, letterbox, gold titles. Use when the user asks for a video in the Fern style.
---
# Fern style (ready-made skill)

The style is already decoded for you by Money Degree: no reference videos and no clone step are needed.

## How to make a video with this skill
1. **Style file.** If `styles/FERN_PROMPT.md` exists (the user cloned it themselves), use it. Otherwise use `presets/FERN.md`. Follow every section, the TARGETS line and the MODE line, and read its Lessons first.
2. **Read** `skills/voice-director`, `skills/shot-director`, `skills/render-engine` and `skills/qa-critic` SKILL.md and `skills/scene-3d` SKILL.md.
3. **Make it in this order:** script (the style's script formula, true and checkable, the length the user asked for; default 15 s demo) → voice → shot plan → scene → music bed + sound effects → preview render → QA → final render.
4. **Style specifics:**
   - 1920x1080 letterboxed, 24-30 fps. TARGETS: mean shot 2.6 s, 2.5 words/sec. The camera move is the edit: no fast cuts.
   - Default MODE CODE: start from `template/fern3d.html` and keep its letterbox, red grid map card with the glitch title, wireframe build-in, glossy faceless mannequin, gold title and red typewriter line. Replace the sets with the story's places. Assets: `assets.mjs hdri quarry_01`, `assets.mjs three Xbot`, a wood texture.
   - Before the first CODE render, fetch the template's free assets into `renders/<project>/assets/`: `node skills/scene-3d/scripts/assets.mjs hdri quarry_01 renders/<project>/assets`, `node skills/scene-3d/scripts/assets.mjs three Xbot renders/<project>/assets`, and a wood texture (`assets.mjs texture` + rename to `hardwood2_diffuse.jpg`, or change the file name in the scene). A missing file stops the render with "Failed to fetch".
   - Photoreal option: MODE HYBRID with the image prompt lock from the style file, `transition: 'fade'`, `letterbox: 0.12`.
   - Voice bm_george, calm, about 2.5 wps; `music.mjs tension`; deep hits on titles, typewriter ticks, a glitch on map cards.
5. **Check before showing anything:** run `skills/qa-critic/scripts/qa.mjs` and look at `compare.jpg`. If `refs/fern/` has videos, compare your frames against them; otherwise check against the QA line of the style file. Then act as a strict critic: list anything cut off, floating, passing through something, or off-style, fix it and re-render until it's clean.
6. **Save** as `renders/fern_<topic>/demo.mp4` (or `full.mp4` for a full video) and reply in 3 short lines: file, QA result, anything off.
7. **Learn:** add one line to the Lessons section of the style file for every mistake found.
- **Polish (v1.4):** also read `skills/polish/SKILL.md` and run `qa.mjs` with `--page renders/<project>/scene.html` (it runs the polish gate). No text under 48 px, no HUD panels, max 3 text pieces, one hero. Not done until polish passes.
