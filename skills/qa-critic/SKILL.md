---
name: qa-critic
description: Check a rendered video against its style file and references with automatic tests (shot rhythm, voice pace, loudness, black or frozen frames, empty first frame, cut-off or overlapping text) and a side-by-side eye check, then fix and re-render until it passes. Use after every render, before telling the user it is done.
---

# QA Critic

The agent that made the video is the worst judge of it. Be the strict second opinion.

## 1. Run the automatic checks
```
node skills/qa-critic/scripts/qa.mjs renders/<project>/<name>.mp4 --style styles/<STYLE>_PROMPT.md --refs refs/<style> --page renders/<project>/scene.html --timing renders/<project>/voice/timing.json
```
It checks:
- format and aspect;
- shot rhythm vs `shot=` (cut-based styles) or **caption beat vs `beat=`** (continuous styles; measured from the pixels of the finished video, the same detector that measured the references);
- **caption position** vs `capY=` and the safe zone (nothing below ~88% of the height);
- voice pace;
- loudness vs `lufs=` in the TARGETS line (the references' own loudness; -14 when none is given), true peak under -0.3 dBFS, no dead air in the first 0.7 s, audio and video the same length;
- black frames;
- dead stretches (frozen over 1.6 s);
- whether frame 0 is a real image;
- **deterministic frames** (the scene is drawn at 3 times, then jumped around in time, then redrawn: the pictures must be identical, otherwise the scene uses a real clock, a CSS animation or unseeded random and the render will flicker);
- cut-off text and text overlapping other text, checked every 0.25 s inside the live scene.

- **Polish gate (v1.4, every style):** smallest text on screen (40 px), at most 3 text pieces at once, text share of the frame, text out of the app zones (needs `--page`); not murky, enough contrast, hook frame (one clear hero, centred, not cut by the sides), hero sharper than the background. Add `--look STUDIO-GLOSS` (or another look in `presets/LOOKS.json`) to also grade colour punch, colour count, background focus and complexity against that look's measured bands. Run alone: `node skills/qa-critic/scripts/polish.mjs <mp4> --page <scene.html> --look <LOOK>`.

It writes `<name>_qa/report.md` and `compare.jpg` (render frames on top, reference frames below).

## 2. Eye check (always: look at compare.jpg)
Score each 1-10 against the references, one line of evidence each:
| Area | What to compare |
|---|---|
| Look | palette, line weight, shading, texture/grain, light direction |
| Characters / objects | proportions, consistency between shots, nothing melting or clipping through things |
| Composition | framing and shot sizes like the refs, frame 0 composed |
| Motion | one clear move per shot, smooth, nothing jittering |
| Captions / graphics | font weight, size, colour, position, highlight style |
| Sound | voice natural and on pace, SFX on the exact moment, music under the voice |
| Script | follows the style file's formula, the hook lands in the first 3 s |

**Pass = every automatic check PASS (polish included) and every eye score 8 or higher.**

## 3. Fix loop (max 3 rounds)
Fix order for polish failures: text size/clutter, then hook frame, then murky/flat, then hero focus, then look bands (details in `skills/polish/SKILL.md`).
1. List each failure as a concrete fix in shot-plan language ("shot 3 at 5.4 s: label covers the headline, so move the label to the bottom-left of the card").
2. Fix the scene and re-render. For small fixes, render only the broken part with `--from` and `--to`.
3. Run QA again.
4. **Add one line per real problem to the "Lessons" section of the style file** (for example "Labels go below headlines, never on top"), so the next video never repeats it.

After 3 rounds, stop and tell the user what still fails and why. Never hide a failure or call it done.

## 4. Report to the user
Three lines: the file path, the QA result (PASS, or which checks failed), and the eye scores.
