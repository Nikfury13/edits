---
name: rickpro
description: Learned RICKPRO 2D-on-3D true-story Shorts style from refs/rickpro + Cartoon_Shorts_Research.pdf (HYBRID-CAST with Gus in >=6 lit 3D cartoon worlds, 0.47s white outlined captions at 70% height, 3.7 wps from 0.00s, -14 LUFS / LRA <=3). Use when the user asks for a video in the rickpro style.
---
# RICKPRO Style
also follow skills/style-master/SKILL.md phase B

1. **Style file & DNA:** Follow every section of [styles/RICKPRO_STYLE.md](../../styles/RICKPRO_STYLE.md) (**`WHAT WINS`**, `FORMATS`, `TARGETS: shot=2.1 maxShot=6 beat=0.47 wps=3.7 capY=0.70 lufs=-14 lra=3 tp=-1 aspect=9:16`, `MODE: HYBRID`), check `styles/RICKPRO_DNA.json` bands, and read Section 12 (**Lessons**) first. Reusable cast, palette, motion, and SFX recipes live in `library/rickpro/`.
2. **Helper skills:** Read `skills/voice-director/SKILL.md`, `skills/shot-director/SKILL.md`, `skills/render-engine/SKILL.md`, and `skills/qa-critic/SKILL.md`.
3. **HYBRID-CAST & Identity Rule (Every Video):**
   - Generate **EMPTY** stylized cel-shaded 3D cartoon set stills (9:16, zero people/characters/floating text/watermarks, `>= 6` distinct lit settings following the light arc, no pure black, blue/violet shadows, brightness `130–170`, saturation `95–130`) into `assets/images/<project>/`.
   - Always cast **Gus** (`library/rickpro/cast.json` -> `signatureLead`: white round head, bright `#FF6B00` orange outline, yellow hard hat with round goggles, thin black stick limbs) as the channel host/protagonist alongside `1–4` original supporting characters from `cast.json` (`characters.js` via `template/hybrid.html`).
   - **Frame 0 = Shorts thumbnail:** Gus mid-act, key object large, threat/setting readable, first caption word visible. Never lip-sync dialogue.
4. **Phase B workflow (exact order):**
   - **B1 Concept Gate & Facts:** Pass every rule in `WHAT WINS` (true documented event/law/invention/experiment/scam; one person + one strange physical act with a specific object; hidden reason `<= 2` sentences; one payoff image; not in `refs/rickpro/`; no fiction, `"what if"`, legends, or biology explainers). Title: `4–7 words`, Title Case, no `?`/emoji, `"The <Object> That <Verb> <Thing>"` or `"Why <Group> <Did Odd Thing>"`. Save sources in `renders/<project>/SOURCES.md`.
   - **B2 Script:** Pick one of the 4 `RICKPRO` Concept-Gate formats (`55–66 s`, `200–245 words` at **`~3.7 wps`**). Sentence 1: 3rd-person past-tense act with object (`<= 20 words`, `~12 words` in first `3 s`). Sentence 2: doubt/mockery. Include `"You see,"` once or twice (`3–15%` and/or `64–90%`), `1–5` concrete numbers, 7-beat `%` timeline (`hook 0–5`, `doubt 5–12`, `stakes 12–30`, `escalation 30–60`, `turn 60–70`, `reveal 70–92`, `payoff 92–99`), last word = payoff + `0.5–0.95 s` picture tail, no CTA, not a loop.
   - **B3 Voice:** Use **`af_sarah`** (Rank #1, `dist 1.00`; or `am_fenrir` for male alternative) via `tts.mjs --wps 3.7 --polish 1`, starting speech at **`0.00 s`** (`--voice-at 0`).
   - **B4 Shot plan:** Write `renders/<project>/shots.md` (`1.85–2.4 s` framing interval, `25–30/min`, `maxShot <= 6 s`, `>= 6` distinct lit settings, `glides` `18–40` frames + `6–8-frame` dissolves/whips, hard cuts only on big jumps, never frozen `>12 frames`, DOF on close shots, painted in-world story labels only) + physical sound event per beat.
   - **B5 Forge SFX & Bed:** Build `renders/<project>/sound_brief.json` (`forge.mjs brief`, `~6.3 events/10 s`, centroid `~1009 Hz`, `bright <= 0.35`, `--variants 3` for repeats) + smooth non-percussive low-passed bed (`-28.8 dB` vs voice) that **swells at the turn/reveal**.
   - **B6–B7 Scene & mix:** Copy `skills/render-engine/template/hybrid.html` to `renders/<project>/scene.html`, set `VA: 0.00`, `captions: 'rickpro'`, `captionY: 0.70`, `transition: 'whip'`, `transDur: 0.20`, populate `CONFIG.shots` + `CONFIG.characters` (with Gus) + `window.SFX`, run `autocue.mjs --voice-at 0 --lufs -14` + `mix.mjs` (`-14.0 LUFS`, `LRA <= 3 LU`, `TP <= -1 dBTP`).
   - **B8 Grade & QA:** Run `qa.mjs` (enforces `shot=2.1`, `maxShot=6`, `beat=0.47`, `wps=3.7`, `capY=0.70`, `lufs=-14`, `lra=3`, `tp=-1`, `aspect=9:16`) AND `dna.mjs compare` (target score >= 85). Verify `compare.jpg` and spectrogram against `refs/rickpro/dna/`.
5. **Originality rule:** Copy the grammar only. Never copy reference characters, channel names, logos, audio, or script lines.
6. **Save & learn:** Save demos as `renders/rickpro_<topic>/demo.mp4` and full videos as `final.mp4`. Append every lesson discovered to Section 12 of `styles/RICKPRO_STYLE.md`.
