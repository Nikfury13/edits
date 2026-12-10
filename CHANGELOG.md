# MD Style Lab: what's new

## v1.4 (December 2026): Polish
Why: a render can follow every style number and still look cheap (tiny HUD text, dark muddy scenes, too many colours, hero not clearest). v1.4 adds checks that measure that, for every style and topic.
- New `skills/polish/SKILL.md`: the universal premium-on-a-phone bar (one hero, text sizes, colour/light, 3D materials, motion, self-review at phone size).
- New polish gate `skills/qa-critic/scripts/polish.mjs`, run by `qa.mjs` (and alone): smallest text, text pieces at once, text share, app safe zones (from the scene page); murky, flat, hook frame, hero-vs-background focus (from the MP4); `--look NAME` grades colour punch, colour count, background focus and complexity against measured bands. Calibrated so the real reference video passes.
- New `presets/LOOKS.md` + `LOOKS.json`: a look for each kind of video (STUDIO-GLOSS measured from a real reference; WARM-CARE, DARK-CINEMA, BLUEPRINT-TECH, PAPER-DOC as recipes to be measured).
- New `presets/extra/SCALE.md`: the "what happens if you push X to the extreme" escalation style, measured.
- `overlays.js`: new `stat()` (hero number + small label) and automatic text size floors (label 48, bracket 56, numbers 90).
- AGENTS rule 22, render-engine phone-size contact sheet, scene-3d STUDIO-GLOSS rig, shot-director rule 11, full-video-maker Step 0, prompts E19-E20.

## v1.3 (December 2026): Style Master
- New skill `skills/style-master/`: learn a style deeply from reference videos, then make new videos on any topic in that style.
- **Ears** `hear.mjs`: measures every sound-effect event (even under the narrator), the ambience/music bed, loudness and how sounds sit against the voice; draws spectrograms and event pictures.
- **SFX Forge** `forge.mjs`: 20 physical sound recipes (wind, impact, scrape, squelch, suction, creak, glass/metal/wood rings, splash, tear...) with knobs for size, hardness, brightness, wetness, material and distance. Builds original layered sounds from scratch per topic; `match` steers a recipe toward the character of one reference event without copying it.
- **Camera reader** `camera.mjs`: pan, tilt, push/pull, roll, easing, holds, drift, shake, measured from pixels.
- **Look meter** `look.mjs`: visual complexity, edge density, depth of field, colour, overlay coverage.
- **Voice profiler** `voice-dna.mjs`: narrator pitch, pace, pauses, emphasis, and a ranking of candidate voices by closeness.
- **DNA + grader** `dna.mjs build | compare`: target bands from the references and a 0-100 style-match score for any new video with plain-English fixes.
- `autocue.mjs --sfxdir`: use sounds forged for this video.
- AGENTS.md rules 18-21, prompts E15-E18.

## v1.2 (December 2026)
**Voice (the free narrator now sounds far less robotic)**
- Pauses follow the punctuation (full stop, question, comma, "...") instead of one fixed gap; long sentences are read as breaths cut at commas.
- A broadcast-style polish chain on every voice (rumble, body, presence, de-esser, gentle compression, limiter). `--polish 0|1|2`.
- The text the voice reads is cleaned (%, $, km/h, vs., Dr.) and `library/pronounce.json` fixes any word it says wrong; captions keep your spelling.
- `voice-audition.mjs`: hear YOUR sentence in 13 voices and pick by ear.
- Word times now come from LISTENING to the finished audio (free Whisper model, ~75 MB once) and matching it to the script; captions land on the spoken word. Falls back to syllable timing if the model can't load.
- `voice-import.mjs` (your own voice, ElevenLabs...) uses the same listening-based timing and warns when the script doesn't match the audio.

**Style measuring (works for styles that barely cut)**
- `measure.mjs` finds the caption band in the pixels (where captions sit, how tall, how often a new chunk appears), measures motion energy, transcribes the narrator for the real words-per-second, and says **Pace mode: cut-based or continuous**. Tested on 5 continuous-3D Shorts that the old numbers called "5-10 seconds per shot": the real beat was a new caption every 0.9 s, captions at 78% of the height, loudness about -10 LUFS.
- It prints a ready `TARGETS:` line (`beat=`, `capY=`, `lufs=`, `shot=`, `wps=`).

**Rendering and QA**
- `template/explainer.html` + `template/overlays.js`: one continuous camera path, arrows, dimension brackets, dashed guide lines, labels, pulses, counters, soft blur transition, captions by beat, sound cues. No GSAP needed.
- `autocue.mjs` builds cues.json from the scene (max 4 effects in 4 s, missing sounds reported). 11 new physical sound effects (splash, drip, squelch, rumble, snap, creak, sparkle, scrape, suction, glass, ding).
- `render.mjs`: retries a crashed worker, cuts the audio for `--from/--to`, verifies the frame count, shows % and time left, cleans its temp files, JPEG quality 95, software WebGL fallback, summarises scene errors.
- `qa.mjs` adds: caption beat, caption position and safe zone, loudness vs the references, true-peak clipping, dead air at the start, audio/video length, and a **determinism test** (jump around in time and redraw: catches real clocks and unseeded random before they flicker).
- `setup.mjs` checks the ffmpeg filters the pack needs and the word-timing recogniser.


## v1.1 (December 2026)
- Reference videos: you add 2-3 video files to a folder in `refs` yourself. Nothing is downloaded from YouTube.
- Measuring a style now takes the whole folder (`refs/ricks`), works the same on Windows and Mac, skips broken files with a clear message, and reads only the first 2 minutes of long videos, so it's faster.
- Setup checks more: disk space, Chrome, the free voice and your reference folders, and saves the result to `SETUP_REPORT.txt`.
- Never lose work: every project keeps a `STATUS.md`, and finished videos are logged in `renders/LOG.md`. Prompt E11 carries on where you stopped (new chat or after the free limit resets). Prompt E12 finds and fixes setup problems.
- The extra prompts are now numbered E1-E12, so they never mix up with P1-P7 from the video.
- START_HERE matches the video step by step.

## v1.0
- First release: style cloner, render engine, free voice, QA critic, 4 ready-made styles (Vox, Rick's Clips, Zack D. Films, Fern) and 5 extra presets.
