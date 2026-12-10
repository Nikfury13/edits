---
name: shot-director
description: Turn a script and a style file into an exact shot plan (one row per shot with timing, framing, the single camera move, what is on screen, caption and sound cue), locked to the voiceover's word times. Use before building any scene, and to review a render's shots.
---

# Shot Director

"Make it cinematic" makes the model guess. A shot plan tells it what to draw, from where, for how long, and why.

## Inputs
- The style file `styles/<STYLE>_PROMPT.md` (shot rules, TARGETS line, camera rules)
- The script, and once it exists, the voice timing `renders/<project>/voice/words.json`

## The plan (write it to `renders/<project>/shots.md`)
| # | In → Out (s) | Beat / why this shot exists | Size · angle | On screen (subject + action) | The one move (type, direction, start → end) | Caption words | Sound cue |
|---|---|---|---|---|---|---|---|

Rules for every row:
1. **Purpose.** If the viewer learns or feels nothing new, delete the shot.
2. **One main move per shot.** Push in, pull out, pan, tilt, track, orbit, crane, or hold. Two only if one triggers the other. Every move has a start frame, an end frame and a speed, and states what stays still.
3. **Cut on something:** a spoken word (from words.json), a beat, or an impact. Never in the middle of a word.
4. **Shot length** follows the TARGETS shot= number. Shots get shorter toward the climax, and the one shot before a reveal holds a beat longer.
5. **Rotate sizes:** wide (where are we), medium (who), close (what matters), extreme close (the detail that pays off). Never three of the same size in a row.
6. **Frame 0 is the thumbnail.** The first frame is a full, composed, readable image, never empty or black.
7. **Geography before action:** show where things are before they move. Keep screen direction (good guys left-to-right, for example) unless the story flips.
8. **Scale needs a ruler:** a person, a door or a car next to anything huge.
9. **Vertical 9:16:** use height (tilts, cranes, stacking) more than sideways pans. Keep text between 12% and 78% of the height and 6% from the sides (the platform UI covers the rest).
10. **Horizontal 16:9:** wide lateral moves and layered depth work; keep the 120 px side margins.

11. **Hero and text budget (v1.4).** Name the ONE hero of every row. Frame 0 shows the whole hero, centred. Max 3 text pieces on screen, none under 48 px, hero numbers via `ov.stat` near the top. Numbers escalate beat by beat. See `skills/polish/SKILL.md`.

## Continuous styles: write a BEAT SHEET instead of shots (v1.2)
When `measure.md` says **Pace mode: continuous** (TARGETS has `beat=`), there are no cuts to plan. Write one row per caption chunk (every `beat` seconds) with: the words spoken, what NEW thing happens on screen at that word (an object moves, a label or arrow appears, a cross-section opens, a number counts), where the camera is going, and the sound. Rules: something visibly changes on every beat; the camera keeps one continuous path (keyframes for `camera()` in explainer.html); a `softCut` blur only where the story changes place or scale; annotations (arrow, bracket, dashed line, label) appear on the exact word that names them (use `words.json`).

## Camera moves (pick by feeling)
| Feeling or job | Move |
|---|---|
| Tension, focus, "this matters" | slow push in |
| Reveal context, loneliness, the aftermath | pull out |
| Follow the action, energy | track alongside |
| Awe, scale | crane up or tilt up |
| Dread, power over someone | low angle hold |
| Weakness, being watched | high angle or top-down |
| Impact | hard cut to an extreme close + 2-4 frame shake |
| Explanation of a mechanism | slow orbit or cutaway, then stop |
| Comedy beat | hold still, let the action play, cut on the reaction |

## Transitions (measured on the originals, Dec 2026)
| Style | Between shots | Length |
|---|---|---|
| Rick's Clips | whip pan with motion blur | ~5 frames (0.17 s) |
| Zack D. Films | short soft blur | ~5 frames |
| Fern | slow fade or one long camera move | 0.5-0.8 s |
| Vox (long-form) | hard cut, paper slides | 0 |
| Vox papercut Shorts | hard cut every ~1.4 s | 0 |
Put a whoosh SFX on whips and big moves only, never on every cut.

## Locking to the voice
After the voice exists, rebuild the In → Out times from `words.json`: each shot starts on the first word of its beat (or 0.1 s before it), and captions use the same word times. Re-check that the mean shot length is within 25% of the target.

## Review mode
When reviewing a render, give notes in shot-plan language: shot #, time, what is wrong, the fix ("shot 4, 6.2-7.9 s: push in too fast; slow it to 1.00 → 1.05 over the whole shot").
