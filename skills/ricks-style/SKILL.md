---
name: ricks-style
description: Ready-made Rick's Clips style: flat 2D cartoon cast inside detailed stylized 3D worlds, vertical Shorts with whips and small rounded captions. Use when the user asks for a video in the Rick's or Rick's Clips style.
---
# Rick's Clips style (ready-made skill)

The style is already decoded for you by Money Degree: no reference videos and no clone step are needed.

## How to make a video with this skill
1. **Style file.** If `styles/RICKS_PROMPT.md` exists (the user cloned it themselves), use it. Otherwise use `presets/RICKS.md`. Follow every section, the TARGETS line and the MODE line, and read its Lessons first.
2. **Read** `skills/voice-director`, `skills/shot-director`, `skills/render-engine` and `skills/qa-critic` SKILL.md.
3. **Make it in this order:** script (the style's script formula, true and checkable, the length the user asked for; default 15 s demo) → voice → shot plan → scene → music bed + sound effects → preview render → QA → final render.
4. **Style specifics:**
   - MODE HYBRID-CAST, 1080x1920, 30 fps. TARGETS: mean shot 1.9 s, 3.5 words/sec.
   - Sets: one image per shot with the image prompt lock from the style file. EMPTY scenes: remake any image with people in it. One hero-object macro image per story.
   - Cast: `template/characters.js` (pick hats, outfits, colours once; keep them in `library/ricks/cast.json`), feet on the floor line, expressions change on the story beats. The narrator voices every line; characters never talk.
   - Edit: `template/hybrid.html` with `transition: 'whip'`, `transDur: 0.17`, `captions: 'ricks'`, `captionY: 0.70`.
   - Voice am_puck at about 3.5 wps; `music.mjs whimsy`; clangs, drops, rumbles on the action, whoosh on whips.
5. **Check before showing anything:** run `skills/qa-critic/scripts/qa.mjs` and look at `compare.jpg`. If `refs/ricks/` has videos, compare your frames against them; otherwise check against the QA line of the style file. Then act as a strict critic: list anything cut off, floating, passing through something, or off-style, fix it and re-render until it's clean.
6. **Save** as `renders/ricks_<topic>/demo.mp4` (or `full.mp4` for a full video) and reply in 3 short lines: file, QA result, anything off.
7. **Learn:** add one line to the Lessons section of the style file for every mistake found.
- **Polish (v1.4):** also read `skills/polish/SKILL.md` and run `qa.mjs` with `--page renders/<project>/scene.html` (it runs the polish gate). No text under 48 px, no HUD panels, max 3 text pieces, one hero. Not done until polish passes.
