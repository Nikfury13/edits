---
name: zack-style
description: Ready-made Zack D. Films style: photoreal 3D macro shots, slow push-ins, bold white captions low on screen, calm narrator. Use when the user asks for a video in the Zack D. or Zack D. Films style.
---
# Zack D. Films style (ready-made skill)

The style is already decoded for you by Money Degree: no reference videos and no clone step are needed.

## How to make a video with this skill
1. **Style file.** If `styles/ZACK_PROMPT.md` exists (the user cloned it themselves), use it. Otherwise use `presets/ZACK.md`. Follow every section, the TARGETS line and the MODE line, and read its Lessons first.
2. **Read** `skills/voice-director`, `skills/shot-director`, `skills/render-engine` and `skills/qa-critic` SKILL.md and `skills/scene-3d` SKILL.md.
3. **Make it in this order:** script (the style's script formula, true and checkable, the length the user asked for; default 15 s demo) → voice → shot plan → scene → music bed + sound effects → preview render → QA → final render.
4. **Style specifics:**
   - 1080x1920, 30 fps. TARGETS: mean shot 1.65 s, 2.6 words/sec.
   - Object stories (a pen, a part, a tool): MODE CODE with the scene-3d "Product macro" rig: free studio HDRI + real textures from `assets.mjs`, glossy materials, slow push-ins, 5-frame blur between shots.
   - Stories with people or animals: MODE HYBRID (photoreal stills from the image tool + `template/hybrid.html`).
   - Captions: bold white with a soft shadow at 78% height (`captions: 'zack'`, `captionY: 0.78`).
   - Voice am_michael at about 2.6 wps with natural pauses; `music.mjs mystery`; a realistic sound for every physical event.
5. **Check before showing anything:** run `skills/qa-critic/scripts/qa.mjs` and look at `compare.jpg`. If `refs/zack/` has videos, compare your frames against them; otherwise check against the QA line of the style file. Then act as a strict critic: list anything cut off, floating, passing through something, or off-style, fix it and re-render until it's clean.
6. **Save** as `renders/zack_<topic>/demo.mp4` (or `full.mp4` for a full video) and reply in 3 short lines: file, QA result, anything off.
7. **Learn:** add one line to the Lessons section of the style file for every mistake found.
- **Polish (v1.4):** also read `skills/polish/SKILL.md` and run `qa.mjs` with `--page renders/<project>/scene.html` (it runs the polish gate). No text under 48 px, no HUD panels, max 3 text pieces, one hero. Not done until polish passes.
