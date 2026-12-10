# ZELVA preset (cinematic 2D graphic-novel true-history Shorts)
TARGETS: shot=1.5 wps=2.7 aspect=9:16
Measured Dec 2026 from the top Zelva shorts (2.9M, 2.2M views): 92-107 s, ~70 cuts per 105 s, 2.7 words/sec.

1. **Format:** 1080x1920, 30 fps. Demo 12-15 s, full 80-105 s (a 45-60 s cut also works).
2. **Look:**
   - 2D digital cel animation, graphic-novel / bande-dessinee style.
   - Bold inky black outlines with varied weight (thick on the silhouette, thin inside). Flat colour plus one cel shadow tone, paper/canvas grain over everything.
   - Palette: dust #E88B68, dusk #C06173, night #1B2A4A and #0F172A, denim #3B82F6, blood/red accent #EF4444, skin warm mid-tones.
   - High-contrast golden-hour or lamp light, a strong rim light on characters, long shadows.
3. **Characters:** caricatures (huge chins, broad shoulders or tiny bodies under big hats), expressive eyes (wide terror, cold stare). Same design across ages (kid, teen, adult). Limited animation: strong key poses, mouth-shape swaps, blinks, snap zooms instead of full motion.
4. **Type:** captions in a bold sans (Montserrat ExtraBold or Avenir Next Heavy), white with yellow key words, drop shadow, lower third.
5. **Motion/camera:** push-ins for tension, slow side pans on travel, vertical tracking. Hard cuts on every action. Flash frame (2 frames white) on gunshots. Occasional tiny freeze frame on a punchline.
6. **Shots:** about 1.5 s average. Mix extreme close-ups (eyes, gun, hands, coins), silhouettes against the sky, top-down establishing shots, medium two-shots. Frame 0 is the most violent or emotional image of the opening line.
7. **Captions:** 2-4 words per chunk, popping on the word, yellow on names, numbers and the key verb.
8. **Audio:**
   - Voice: Kokoro am_onyx or am_michael, deep and cinematic, 2.7 wps.
   - Music: genre score (western = whistle + twang guitar; Ottoman = oud + frame drum; sea = low strings), quiet under the voice and building at the showdown.
   - SFX: gunshot / hit / impact on actions, whoosh on location changes, thud on falls.
9. **Script formula (the most important part):**
   - 0-3 s: a brutal injustice, stated plainly ("Six men ride up to the farm and shoot a man dead.").
   - A witness and a vow or deal ("May an old man's curse rest on you if you don't avenge your father." / "Give me 10 days.").
   - Preparation montage in 2-3 lines ("The gun is so heavy he needs both hands, but he practices every day for years.").
   - A counting device, repeated ("Two down, four to go." / "Day 11.").
   - The showdown, told in short punches ("Five shots. Three men hit the floor.").
   - A reversal line from a character, said by the narrator.
   - A modern-day twist that re-frames everything ("Today millions cheer for Pistol Pete at Oklahoma State games. Almost none know those guns were bought to bury his father's killers.").
   - 15 s demo = injustice, then the vow, then the first training shot. Full = all 7 beats.
10. **Titles:** "How/Why/He + true history twist + emoji". Examples: "Why Millions Cheer A Real Killer 🤔", "He Paid To Feed His Killers 🤔", "How 22 Orphans Saved Millions of Lives 😮".
11. **Render recipe (best: hybrid mode, see render-engine).** Generate one painted cel-style still per shot for free (Gemini app), with this style lock in every prompt: "2D graphic novel cel animation frame, bold inky black outlines with varied line weight, flat colors with one cel shadow tone, warm golden-hour rim light, paper grain, western palette of dusty orange, dusk pink and deep navy, vertical 9:16". Then animate in code: push-ins, snap zooms, pose swaps at 8 fps, flash frames, grain, captions. **Pure-code fallback:** SVG characters (filled paths + an offset darker stroke for thick-thin ink), 3 tones per material, a rim-light shape clipped to the silhouette, a gradient sky, a grain overlay, key poses swapped at 8 fps, snap-zoom on cut (scale 1.0 to 1.08 in 3 frames). See render-engine "2D cel".
12. **QA:** ink outlines visibly thick and varied · flat colour, not gradients on characters · rim light present · same character design in every shot · cut about every 1.5 s · captions yellow on key words · voice about 2.7 wps · counting device present · twist ending · no character lip-sync.

Lessons:
