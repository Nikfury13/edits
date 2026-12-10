---
name: vox-style
description: Ready-made Vox explainer style: paper textures, archive photo cutouts, highlighter swipes, pins and red string, kinetic type and charts. Use when the user asks for a video in the Vox style.
---
# Vox style (ready-made skill)

The style is already decoded for you by Money Degree: no reference videos and no clone step are needed.

## How to make a video with this skill
1. **Style file.** If `styles/VOX_PROMPT.md` exists (the user cloned it themselves), use it. Otherwise use `presets/VOX.md`. Follow every section, the TARGETS line and the MODE line, and read its Lessons first.
2. **Read** `skills/voice-director`, `skills/shot-director`, `skills/render-engine` and `skills/qa-critic` SKILL.md.
3. **Make it in this order:** script (the style's script formula, true and checkable, the length the user asked for; default 15 s demo) → voice → shot plan → scene → music bed + sound effects → preview render → QA → final render.
4. **Style specifics:**
   - MODE CODE, 1920x1080 at 24 fps (or 1080x1920 for Shorts: use the papercut Shorts section of the style file). TARGETS: mean shot 2.3 s (Shorts 1.4 s), 3.0 words/sec.
   - Real archive photos only: `photos.mjs` (public domain / CC, credits in `assets/CREDITS.md`), cut out with `cutout.mjs`, white paper border.
   - Paper texture, torn-paper transitions, highlighter swipes on the key word, pins and red string, clean type and charts.
   - Voice af_heart at about 3.0 wps; `music.mjs curious`; paper, marker and tick sounds.
5. **Check before showing anything:** run `skills/qa-critic/scripts/qa.mjs` and look at `compare.jpg`. If `refs/vox/` has videos, compare your frames against them; otherwise check against the QA line of the style file. Then act as a strict critic: list anything cut off, floating, passing through something, or off-style, fix it and re-render until it's clean.
6. **Save** as `renders/vox_<topic>/demo.mp4` (or `full.mp4` for a full video) and reply in 3 short lines: file, QA result, anything off.
7. **Learn:** add one line to the Lessons section of the style file for every mistake found.
- **Polish (v1.4):** also read `skills/polish/SKILL.md` and run `qa.mjs` with `--page renders/<project>/scene.html` (it runs the polish gate). No text under 48 px, no HUD panels, max 3 text pieces, one hero. Not done until polish passes.
