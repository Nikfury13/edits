# LOOKS: the premium look for each kind of video (v1.4)

Use when the user did NOT name a learned style: pick the row that fits the topic, write `LOOK: <NAME>` in STATUS.md, and build every shot from that look. A learned style (`styles/<X>_STYLE.md`) always overrides this file; the text rules in `skills/polish/SKILL.md` apply to all looks.
Numbers marked MEASURED come from a real reference video (see `presets/LOOKS.json`). Everything else is a starting recipe: after you clone a real reference for that kind of video with style-master, replace it with the measured numbers.

## Which look for which topic
| Topic | Look |
|---|---|
| "What happens if..." / extreme scale / physics / science / space / objects pushed to a limit / how things break | **STUDIO-GLOSS** |
| How something works, tabletop mechanisms, cutaways, product teardowns | **STUDIO-GLOSS** (or the learned ZACKPRO style when the user asks for it) |
| Pets, kids, home, care, "never do X", cosy how-to | **WARM-CARE** (BRU3D preset) |
| History, mysteries, disasters, true stories, crime, exploration | **DARK-CINEMA** (Fern) |
| Tech, engineering, AI, space missions, data, systems | **BLUEPRINT-TECH** |
| Economics, politics, business, news explainers, "why X is..." | **PAPER-DOC** (Vox) |
| Sports / games / "what if" with a real-world setting (stadium, road, city) | **STUDIO-GLOSS**, with the real place shown as ONE clean, brightly lit, simplified set behind a centred hero (never a dark, busy game level) |

## STUDIO-GLOSS (MEASURED from the "unbreakable bottle" reference)
- **Backdrop:** one saturated colour gradient, e.g. `#1F9CDE` -> `#51A9DB` (sky blue; reference palette `#05A1E5 #1F9CDE #51A9DB`). A different single colour per video is fine (orange `#F28A1E`, green `#2FBF71`, magenta `#D6338A`), but ONE per video, full-frame.
- **Hero:** one glossy, centred object on a real wood/stone surface (reference: a wooden stool, wood `#5F342A` `#E1C186`), soft contact shadow, rim light. Hero is the only dark/light accent on the colour field.
- **Cutaway / macro shots:** same backdrop colour, one repeated glossy shape in 2 colours (reference: red and white spheres for atoms), shallow depth of field, slow push-in.
- **Numbers:** `ov.stat({prefix:'x', value:[1,300], caption:'air pressure'})` at the top, caption text bottom at 78% (white, heavy, 56 px, dark shadow), one chunk every ~0.7 s.
- **Measured numbers (1 video, widen with more refs):** brightness 0.44 (p10 .31), saturation 0.83, palette entropy 1.7 (very few colours), DOF ratio 4.1 (hero far sharper than the edges), flat-colour coverage 0.68, complexity 55 (p10 42, p90 74), 17 shots in 49 s (mean 2.9 s, median 1.95 s), **29 camera moves/min: push-in 14, pull-out 8, roll 2**, median move 1.2 s, captions at 78% height, loudness -14.3 LUFS, 60 fps source.
- **Grade it:** `node skills/qa-critic/scripts/polish.mjs <mp4> --page <scene.html> --look STUDIO-GLOSS`.

## WARM-CARE (recipe, not yet measured)
Pastel warm backdrop (`#FFF1DC` -> `#F6D9B0`), wood `#C8955F`, floor `#E8D8C0`, light `#FFD9A0`, accent red `#E85D4A`. Cute rounded 2.5D characters, soft warm key light, one item dropping in per step with a bounce and name card. See `presets/extra/BRU3D.md`.

## DARK-CINEMA (recipe, not yet measured)
Dark does NOT mean murky: keep brightness above 14% everywhere; contrast comes from ONE hard key light + a volumetric beam on a face/object, teal or warm grade, fine grain, gold serif title. Mannequins/figures lit from the side with a bright rim. See the Fern style.

## BLUEPRINT-TECH (recipe, not yet measured)
Deep navy backdrop `#0B1F3A` -> `#123A66` with a faint grid, hero in bright white/emissive cyan `#3FE0FF` with thin crisp outlines, one amber `#FFB020` accent for numbers. The hero must glow: it is the brightest thing in frame. Labels 48 px+, max 2 at once. No dense schematics: draw only the part the sentence is about.

## PAPER-DOC (recipe, not yet measured)
Warm paper `#F2EBDD`, real photos with `grayscale(1) sepia(.2) contrast(1.1)`, marker underlines in `#E4572E`, bars growing from the baseline, paper grain. See the Vox style.

## Rules that make every look feel premium
1. One backdrop colour, one hero, one accent. 2. Hero brightest/sharpest; background soft. 3. Rim light + contact shadow. 4. Escalation: each beat bigger than the last. 5. Text 48 px+, 3 pieces max, in the safe zone. 6. Frame 0 = the thumbnail.
