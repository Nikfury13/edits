# SCALE preset ("What happens if you push X to the extreme" escalation Shorts)
TARGETS: shot=2.89 beat=0.7 capY=0.78 lufs=-14.3 aspect=9:16
MODE: EXPLAINER (Three.js hero + macro cutaways inside `template/explainer.html`, overlays from `overlays.js`)
LOOK: STUDIO-GLOSS (see `presets/LOOKS.md` and `presets/LOOKS.json`)

Measured Dec 2026 with `measure.mjs`, `look.mjs` and `camera.mjs` on ONE reference ("What Happen if you Fill a Unbreakable Bottle", 49 s, 1080x1920, 60 fps). One video is a thin sample: add 2-4 more of the channel's Shorts to `refs/scale/` and run `node skills/style-master/scripts/dna.mjs build refs/scale --name SCALE` to turn these into proper bands. The words-per-second could not be measured (the listening model was offline): measure it with `--subs` or on your machine.

1. **Format:** 1080x1920, 30 fps is fine (reference is 60), 45-50 s, no intro, no outro.
2. **Look:** STUDIO-GLOSS. Full-frame saturated sky-blue (`#05A1E5` `#1F9CDE` `#51A9DB`), glossy hero centred on a wooden stool (`#5F342A` `#E1C186`), soft shadow. Brightness 0.44, saturation 0.83, 1-2 accent colours only. Complexity 55.
3. **Shot grammar (my reading of the frames; the numbers are measured):** alternate **hero shot** (the whole object, centred, on its stand) with **macro shot** (what happens inside it: glossy red/white atoms on the same blue) and **consequence shot** (the thing breaking, glowing, or dwarfed by Earths). 17 shots in 49 s, mean 2.9 s, median 1.95 s, a few 0.5 s snaps and one 8 s hold.
4. **Camera (measured):** 29 moves/min, 65% moving, median move 1.2 s. Mostly push-in (14), then pull-out (8), 2 slow rolls. Push-ins ease out (decisive) or in-out; pull-outs are fast (60-190 %/s) and short. Holds are 0.4-2.3 s with a tiny drift.
5. **Text:** a hero stat at the top (`x300`, `x10,000`, `966,820 tons`, `5 Earths`) with a small spaced label under it (`AIR PRESSURE`, `WEIGHT`), always built with `ov.stat(...)`. Captions at 78% height, one chunk every 0.7 s, white, heavy, ~56 px, dark shadow. No HUD panels, no small labels.
6. **Escalation script formula (from the caption fragments; check against the transcript):**
   - Hook (0-3 s): the impossible object and the question. Frame 0 = the hero, centred.
   - Step 1: a normal-world fact that sets up the rule ("water almost can't be squeezed").
   - Steps 2-5 (what the sampled frames show, in order): "x300 AIR PRESSURE" and the bottle shatters; "x10,000 AIR PRESSURE"; a close-up of the water at "5 kilos" and atoms forced together; "at one million..." with a glowing hero; "966,820 tons WEIGHT"; "5 Earths WEIGHT". Pattern: every step gets a NEW number on screen and a NEW consequence in the picture, and each number is bigger than the last.
   - Payoff (last 4-6 s): the final cosmic consequence in one short line ("Not even light can escape"), then stop. No outro.
7. **Audio:** calm narrator, -14.3 LUFS, forged physical SFX on every consequence (glass burst, rumble, riser into each new multiplier, a soft tick on each stat). Bed low under the voice. Use `forge.mjs`, never copied audio.
8. **Titles:** "What happens if you <do extreme thing> to <everyday object>?"
9. **Never:** a dark or busy scene, more than one stat at a time, text under 48 px, a HUD, a cropped hero in frame 0, more than 3 colours in a shot, a hero that is not the brightest/sharpest thing in the frame.
10. **QA:** `qa.mjs` (includes polish) + `polish.mjs --look STUDIO-GLOSS` + `dna.mjs compare` against `styles/SCALE_DNA.json` once built.

Lessons:
- A first system attempt at this style (a baseball at 0.999c) scored: saturation 0.51 (want 0.65+), palette entropy 3.2 (want under 2.4), DOF ratio 1.6 (want 2.5+), flat-colour coverage 0.15 (want 0.30+), hero sharper than surroundings in only 26% of the video (want 40%+), plus a small HUD panel and several small labels at once (visible in the frames; text size was not measured because the scene file was not available). Fix: one saturated backdrop, one centred hero, `ov.stat`, no HUD, simplified set.
