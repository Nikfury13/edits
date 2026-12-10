---
name: zackpro
description: Learned ZACKPRO 3D explainer style from refs/zackpro (fast causal physics/mechanism Shorts, 0.84s white captions at 78% height, tactile forged foley, dynamic push-in/pull-out camera). Use when the user asks for a video in the zackpro style.
---
# ZACKPRO Style
also follow skills/style-master/SKILL.md phase B

1. **Style file & DNA:** Follow every section of [styles/ZACKPRO_STYLE.md](../../styles/ZACKPRO_STYLE.md) (`TARGETS` + `MODE: EXPLAINER`), check `styles/ZACKPRO_DNA.json` bands, and read its **Lessons** section first. Reusable assets: `library/zackpro/`.
2. **Helper skills:** Read `skills/voice-director/SKILL.md`, `skills/shot-director/SKILL.md`, `skills/render-engine/SKILL.md`, `skills/qa-critic/SKILL.md`, and `skills/scene-3d/SKILL.md` (plus the Three.js skills as needed).
3. **Phase B workflow (exact order):**
   - **B1 Facts:** Research the new topic; save verified sources in `renders/<project>/SOURCES.md`.
   - **B2 Script:** Write `script.json` using the 4-beat causal formula (hook in first 3 s -> pivot -> ordered physics -> payoff stop), ~2.65 wps, 1 drawable action per sentence; pass the 8-point script test.
   - **B3 Voice:** Run `voice-audition.mjs` + `voice-dna.mjs --rank` against `refs/zackpro/dna/voice.all.json` (default free picks: `am_fenrir` or `am_eric`; suggest `voice-import.mjs` once if 16 st human inflection is desired). Generate voice with `tts.mjs --wps 2.65`.
   - **B4 Beat sheet:** Plan every beat with shot size, angle, camera move (`18–38 moves/min`, `65–88%` moving share, `ease-in-out` + `ease-out` + seeded drift), complexity layers (`58–74` index), overlays, and every visible physical sound event.
   - **B5 Forge SFX:** Build `renders/<project>/sound_brief.json` from the new topic's physics (`forge.mjs brief`), matching the `ZACKPRO` sonic signature (~8 events/10s, median centroid ~1520 Hz, `variants` for repeats, low `-29 dB` bed).
   - **B6–B7 Scene & mix:** Build deterministic Three.js + `template/explainer.html` + `overlays.js` (`window.DUR`, `window.READY`, `window.seek(t)`), sync `captionsByBeat(WORDS, 0.84)` at `78%` height, run `autocue.mjs` + `mix.mjs` (target `-10.2 LUFS`).
   - **B8 Grade & QA:** Run `qa.mjs` AND `node skills/style-master/scripts/dna.mjs compare renders/<project>/final.mp4 styles/ZACKPRO_DNA.json` (target score >= 85). Inspect `compare.jpg` and the rendered spectrogram side-by-side against `refs/zackpro/dna/`.
4. **Originality rule:** Copy the grammar only. Invent original characters, mannequins, and props; never copy any reference audio, frame, channel name, or logo.
5. **Save & learn:** Save demos as `renders/zackpro_<topic>/demo.mp4` and full videos as `final.mp4`. Append every lesson discovered to Section 12 of `styles/ZACKPRO_STYLE.md`.
8. **Polish (v1.4):** also read `skills/polish/SKILL.md`. Pass `--page renders/<project>/scene.html` to `qa.mjs` (it runs the polish gate). Also run `node skills/qa-critic/scripts/polish.mjs <mp4> --page <scene.html> --look STUDIO-GLOSS`: this style's sky-blue studio backdrop and glossy centred hero are the STUDIO-GLOSS look. No text under 48 px, no HUD panels, max 3 text pieces, one hero, hero numbers via `ov.stat`. Not done until polish passes.
