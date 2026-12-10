# VOX preset (Vox-style paper-collage explainer documentary)
TARGETS: shot=2.3 wps=3.0 aspect=16:9
Measured Dec 2026 from "Creatine, debunked" (1.4M): mean shot 2.28 s, 3.0 words/sec. A Shorts version works at 9:16 with the same rules.

1. **Format:** 1920x1080, 24 fps (or 1080x1920 for Shorts). Demo 15 s, full 45-60 s for Shorts, 6-10 min long-form.
2. **Look:**
   - Collage on off-white textured paper (#F2F2F2 to #E8E8E8, fibre grain at 4-7%, multiply), charcoal ink #1A1A1A.
   - Vox yellow #FFE600 for highlight blocks, marker underlines, arrows and circles.
   - Chart gradient #7A52C4 to #4A90E2.
   - Archive photos in mono/sepia as cutouts with soft drop shadows. A faint drafting grid in the corners.
3. **Objects:** real photos (Wikimedia Commons), newspaper clippings, vertical social cards stacked as a collage, simple vector charts.
4. **Type:** bold geometric sans (Avenir Next Heavy / Montserrat ExtraBold) for headlines, Georgia italic for notes and clippings. One yellow-highlighted word per card.
5. **Motion/camera:** a slow Ken Burns push on every still (1.00 to 1.06), parallax between layers, bars growing from the baseline, markers drawing on, hard cuts only.
6. **Shots:** 2-3 s. Rotate: chart, archive cutout, document zoom, kinetic type card, data callout. Never two of the same layout in a row.
7. **Captions:** usually none in long-form; key words as on-screen type cards instead.
8. **Audio:** confident narrator (Kokoro af_heart or am_michael, 3.0 wps). Lo-fi hip-hop plucks at 92-98 BPM, ducked. Paper rustle on cuts, marker swish on highlights, soft chime on the turning point.
9. **Script formula:**
   - Cold open: 3 voices or clips saying the same word (0-5 s).
   - Claim vs reality.
   - Thesis: "So to get to the bottom of this...".
   - History beat with a date ("In 1832...").
   - Turning point: "...until this happened."
   - Evidence with charts.
   - The verdict.
10. **Titles:** short and lowercase-ish, a statement or question: "Creatine, debunked", "Why X is everywhere now", "The paradox of X".
11. **Render recipe:** HTML/CSS layers + SVG strokes + real photos. See render-engine "Paper collage".
12. **QA:** paper texture visible · max 1 yellow highlight per card · every still moves · bars grow from the baseline · hard cuts only · real photos, never the same one twice · no overlapping labels · 3.0 wps.

MODE: CODE (this style is made in code by the originals too: paper, photos, type and charts).

**9:16 papercut Shorts version** (studied Dec 2026 on the free-Claude "papercut" Vox Short: 31 shots in 44 s, mean 1.42 s):
- Real archive photos (public domain: Wikimedia Commons, NASA, Library of Congress) cut out with a thick white border and a slight red/cyan offset shadow; black-and-white portraits get a halftone dot pattern.
- Backgrounds: coloured paper (mustard #D9A92B, navy with stars, sky blue), sunburst/target rings in red or teal, torn paper edges, crumpled newsprint.
- Headlines in tall condensed capitals (Oswald/Bebas-like) on torn paper strips; quotes in a typewriter face; one serif-italic word in the top caption ("Vox-style. *Free.*").
- Pins and red string between photos, a moving window-blind shadow over everything, fine film grain.
- Captions: 1-3 words in a small dark rounded pill at about 76% height.
- `photos.mjs` finds and downloads public-domain photos with credits; `cutout.mjs` removes the background (both free, run on your Mac).

Lessons:
- Dec 2026: the first demo used drawn shapes instead of real archive photos. Real public-domain photos cut out with a white border are what make it read as Vox.
- Labels and highlights never sit on top of a headline; put them below or beside it.
- Frame 0 is a full collage, never one small card on an empty page.
- Never use the computer's built-in system voice; it sounds robotic.
