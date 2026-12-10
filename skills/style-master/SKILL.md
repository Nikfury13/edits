---
name: style-master
description: Learn a video style from reference videos (sound effects, voice, camera, visual complexity, script) and then make NEW videos on any topic that match or beat the references, with original sounds forged from scratch, never copied. Use for "copy this style", "learn from these videos", "make a video like these about X", and for grading a video against a learned style.
---

# STYLE MASTER (read this whole file before touching a reference video)

You turn a handful of reference videos into a **style DNA** (measured numbers + meaning), then build **new** videos from that DNA on any topic.
The DNA describes *how the references behave*, never *what they contain*. You copy the grammar, not the clip.

## 0. Precedence and tools
- This file wins over every other skill when they disagree. The pack rules in `AGENTS.md` still apply (free only, no downloading videos, demo first, QA before "done", honest facts, leave `refs/` alone).
- Installed helper skills, and when to use each:
  | Need | Use |
  |---|---|
  | scene, camera rig, units | `threejs-fundamentals` |
  | keyframes, easing, camera paths | `threejs-animation` |
  | surface detail, props, believable materials | `threejs-geometry`, `threejs-materials`, `threejs-textures` |
  | light, shadows, mood | `threejs-lighting` |
  | depth of field, bloom, vignette, grain, colour grade | `threejs-postprocessing`, `threejs-shaders` |
  | render speed / memory | `threejs-performance` |
  | models, loaders | `threejs-loaders`, `threejs-asset-pipeline` |
  | open the scene, screenshot frames, check it | `webapp-testing` |
  | understand what happens in a reference frame/clip | `watch`, `rea-video` |
  | shot plan | this pack's `skills/shot-director` (the schema below), the globally installed `shot-director` only as extra ideas |
- Never use `watch` / `rea-video` as a substitute for the measuring tools in section 2. They help you *understand pictures*; the tools give *numbers*.

## 1. The one rule
**Measure first, understand second, synthesise third, grade last.** Three layers:
1. **Measured DNA** (`dna.mjs`): numbers for loudness, sound events, bed, camera moves, easing, shake, visual complexity, narrator pitch/pace/pauses.
2. **Meaning layer** (you, from pictures + numbers): *why* each sound, move and graphic exists. A sound is not "a hit at 5.8 s", it is "metal blades closing, tiny, hard: the cut moment".
3. **Synthesis** (`forge.mjs`, scene code, script): new content for the NEW topic, shaped by 1 and 2.
Never copy: no reference audio is cut, sampled, looped, pitched or filtered into the new video; no frame, character, logo, name or script line is reused. Every sound comes out of `forge.mjs`.

## 2. What you can and cannot perceive (be honest, then work around it)
- Vision models see about one frame per second. They **cannot see** easing, shake, sub-second camera moves. `camera.mjs` measures these from the pixels.
- Many models **cannot hear** the audio file. `hear.mjs` measures every sound event (time, length, attack, brightness, noisiness, wobble, tone, level against the voice) and draws spectrograms you can look at. If your model CAN take audio, use it only as a second opinion; **numbers and spectrograms win any disagreement**.
- Under the narrator, sound events are harder to separate. `hear.mjs` marks each event `clean`, `under-voice` or drops it as `doubtful`. Trust `clean` most. Cross-check `under-voice` events against the picture at that moment (`*_events.jpg`).

## 3. PHASE A: learn a style (once per style)
**A1. Prepare.** The user puts 3-8 reference videos of ONE kind of video in `refs/<style>/`. If the videos are clearly different families (for example a slow cut-away film and a fast tabletop-physics film), tell the user and split them into two styles; mixed families make wide, useless target bands. More references = tighter DNA. Never download anything.

**A2. Measure (one command, ~30 s per video).**
```
node skills/style-cloner/scripts/measure.mjs refs/<style>         # cuts, captions, palette, pace (pack tool)
node skills/style-master/scripts/dna.mjs build refs/<style> --name <STYLE>
```
This writes `refs/<style>/dna/` (per video: `.hear.md`, `.camera.md`, `.look.md`, spectrogram, event pictures, move pictures, `voice.md`) and `styles/<STYLE>_DNA.json/.md` (target bands = what the references actually do).

**A3. Sound meaning (the step that makes sounds right).** For each reference, open `*_spectrogram.png`, `*_events.jpg` and `*.hear.md`. Fill `refs/<style>/dna/sound_map.md`, one row per `clean` or `under-voice` event:
`t | what physically/visually happens | material + size + speed | ROLE | measured traits | archetype + knobs I would forge`
ROLE is one of: contact, motion, state-change, flow, tension, reveal, transition, label, bed. See `reference/sound.md` for the vocabulary and the event-to-archetype table. Then write the **sonic signature** (not the sounds): how loud against the voice, how dense per 10 s, how bright, how short the attacks, how long the tails, how many layers feel present, whether sounds anticipate the picture, what the bed is and how quiet.
Prove you understood: for the 3 most characteristic events run `node skills/style-master/scripts/forge.mjs match refs/<style>/dna/<video>.hear.json <t> <archetype> out.wav`, then compare the printed gaps and spectrograms. If you cannot get close, your reading of the event was wrong; look again.

**A4. Camera meaning.** Open `*_moves.jpg` and `*.camera.md`. For every move write: shot size (extreme close / close / medium / wide), angle (eye-level, low, high, top-down, 3/4), what the move reveals or emphasises, why it starts and stops where it does. Learn the *habits*: "pushes in on the action, pulls back to show the result", "angle rises when the object falls", etc. Note holds and micro-drift.

**A5. Script DNA.** Get each reference's narration (pack transcript if present, else read the captions at ~1.5 s intervals and write it out). Extract: hook type, structure (for example: wrong way -> pivot word -> steps -> payoff), words per sentence, person/tense, how each sentence maps to ONE visible action, where numbers and labels appear, how it ends. See `reference/script-voice.md`.

**A6. Write the style file** `styles/<STYLE>_STYLE.md` with these sections: 1 Identity and pace · 2 Look and complexity budget (numbers + layer list) · 3 Camera grammar (vocabulary, speeds, easing, size/angle habits) · 4 Sonic signature + the cause table · 5 Voice persona (numbers + chosen voice + delivery rules) · 6 Script DNA · 7 Captions and overlays · 8 Transitions · 9 Cast and props (invent your own; never copy characters) · 10 Never-do list · 11 `TARGETS:` line (the key bands from `_DNA.json`) · 12 Lessons. Then save it as a reusable skill with the pack's style-cloner step 4c (`skills/style-cloner/SKILL.md`), and add the line "also follow skills/style-master/SKILL.md phase B".

**A6b. Look bands (v1.4).** If the refs are a new kind of look, write its measured look numbers (brightness, saturation, paletteEntropy, dofRatio, accentCoverage, complexityIndex from `dna/*.look.md`) into `presets/LOOKS.json` as a new look, so `polish.mjs --look <NAME>` can grade any future video against it.

**A7. Self-test the DNA.** Build a 10 s test clip in the style, run `dna.mjs compare`. If the score is under 70 the DNA or your reading is off: fix before making real videos.

Adding more references later: put them in the folder and re-run A2 to A6. Nothing else needs upgrading.

## 4. PHASE B: make a new video in the style
**B1. Topic and facts.** Research the new topic on the web; use only claims you can source; say "reportedly" when unsure; list sources in `renders/<p>/SOURCES.md`.

**B2. Script** (`reference/script-voice.md`). Write for the ear and for the picture: every sentence = one visible action. Word budget = duration x the style's measured speaking rate. Run the 8-point script test; rewrite until all pass. Never reuse a reference line.

**B3. Voice.** Run `voice-audition.mjs` on one line, then
`node skills/style-master/scripts/voice-dna.mjs --rank <audition dir> --ref styles/..` (closest voices first), let the user pick by ear among the top 3 (AGENTS rule 16). Match pace and pauses with the pack's voice options; if the references' narrator has more pitch movement than the free voice can give, say so once and suggest an imported voice (`voice-import.mjs`).

**B4. Beat sheet** (extends `skills/shot-director`). One row per beat: `time | sentence | shot size | angle | camera move (type, speed, ease, start/end framing) | hero object and action | complexity layers | overlay | PHYSICAL SOUND EVENTS (list every visible change) | role per sound`. Rules:
- Camera follows information: it moves because something must be shown, and every move has a reason written in the row. Moves per minute, hold share and ease mix must land in the DNA bands.
- Complexity: use the ladder in `reference/camera-look.md` to hit the complexity band. Never flat, never cluttered.
- Sounds: every visible physical change gets a sound-event row; decorative sounds with no visible cause are deleted.

**B5. Forge the sounds** (the user's key requirement: new topic = new sounds, in the style's character).
1. For each sound-event row choose archetype + material + knobs from `reference/sound.md`, by the **physics of the NEW topic** (wind needs wind, not the reference's shock hit). From the DNA take only the *signature*: brightness ceiling, attack feel, tail length, layering, level, density.
2. Write `renders/<p>/sound_brief.json` (`{"sounds":[{"id":"gust_1","archetype":"wind","energy":0.7,"role":"bed","dur":4}, ...]}`), then
`node skills/style-master/scripts/forge.mjs brief renders/<p>/sound_brief.json renders/<p>/sfx`.
3. Premium rules: give repeated events 2-3 `variants` (never the same take twice in a row), 2+ layers per hero sound (the recipes already do), a bed under the whole video, tails matched to the room. Audit anything suspicious with `forge.mjs audit file.wav`. Add custom layering with `forge.mjs spec` when no archetype fits (see the spec format at the top of `forge.mjs`).
4. Reference-character steering (optional but recommended for hero sounds): `forge.mjs match` against a `clean` reference event of the same ROLE, then reuse the saved knobs on the new topic's material. Never ship a sound that was made by processing reference audio.
5. Save useful recipes to `library/<STYLE>/sfx_recipes.json` (recipes, not audio) so the next video starts richer.

**B6. Build the scene** with the Three.js skills and the pack's render engine (`skills/render-engine/SKILL.md`). Camera must be a pure function of `t` (deterministic); use the camera rig in `reference/camera-look.md`.

**B7. Sync and mix.** List sounds in `window.SFX` using the forged names. Run
`node skills/render-engine/scripts/autocue.mjs <scene> <voiceDir> <cues.json> --sfxdir renders/<p>/sfx`, then `mix.mjs`. Sync rule: a contact sound starts on the frame of contact (anticipation sounds such as whooshes start 40-120 ms earlier); keep every sound's level inside the DNA band against the voice; bed lower than everything; sidechain-duck bed and ambience under the voice.

**B8. Grade (never skip).**
```
node skills/qa-critic/scripts/qa.mjs ...                      # pack checks
node skills/style-master/scripts/dna.mjs compare renders/<p>/final.mp4 styles/<STYLE>_DNA.json
```
Target score >= 85, and the polish gate in qa.mjs must also PASS. Apply the printed FIXES, re-render, re-grade (max 3 rounds, then report what is still off). Then do the human-style review: look at 12 frames across the video (`webapp-testing` screenshots or `compare.jpg`), and look at the new video's spectrogram next to a reference's: shape of density, bed and tails should feel like the same family.

**B9. Close out.** Append one line per problem found to Lessons in the style file; update `renders/LOG.md` and `STATUS.md`; add the score. Reply in short plain English: file path, score, what is still imperfect.

## 5. Doctrines (one paragraph each; details in `reference/`)
- **Sound:** every sound has a cause, a role and a material. Build it from physics (what touches what, how big, how fast, how far). Layer transient + body + tail (+ air). Vary every repeat. Keep a bed. Never hardcode a sound list: the vocabulary is the archetypes; the choice is per topic.
- **Camera:** motion has intent (reveal, emphasise, follow, relate scale). Smooth ease for slow information, fast ease-out for decisive pushes, rare whips for transitions. Always a little alive (seeded drift) when holding. Match the DNA's moves per minute and move length.
- **Complexity:** hit the measured band with *meaningful* detail (surface wear, secondary props, depth layers, light, particles, overlay graphics), not noise. Hero object always the sharpest, brightest, most contrasted thing.
- **Script:** one idea per sentence, one visible action per sentence, strong first words, a pivot, specific numbers, a payoff last. Read it aloud: if you stumble, rewrite.
- **Voice:** match pace, pause rhythm and pitch movement; emphasise the same kind of words the references emphasise.

## 6. Failure playbook
| Symptom | Fix |
|---|---|
| Score LOW on SFX density | there are visible changes with no sound: add events; or sounds are too short/quiet to be detected |
| SFX level LOW / bed LOW | gains too low; bed missing; mix not ducking correctly |
| Camera moves/min LOW, hold share HIGH | moves are being skipped; add one reasoned move per beat |
| Moves too short | merge moves; longer ease |
| Complexity LOW | add props, surface detail, background depth, overlay accents, bloom/DOF; HIGH: remove secondary clutter |
| Narration pace HIGH | too many words: cut to the word budget |
| `hear.mjs` finds few events | the mix is voice-heavy; rely on the spectrogram + picture; still fill the cause table from the picture |
| `forge.mjs match` distance > 5 | choose another archetype, stack two, or tune knobs by hand |
| Sounds feel "synthetic" | add a second layer (air/transient/tail), raise `distance` for a reverb tail, use `variants`, lower brightness |
| Render too slow | `threejs-performance`; lower resolution for the demo only |

## 7. Tell the user
Short and plain: what style was learned (or video made), where the files are, the score, the one thing most worth improving. Never claim a sound was "heard" if it came from the spectrogram and numbers; say "measured".
