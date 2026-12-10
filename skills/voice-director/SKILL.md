---
name: voice-director
description: Casts and directs the free narrator voice (Kokoro, local) so it sounds human and matches the channel - picks the voice per style, writes the script for the ear, sets one steady speed, reaches the channel's pace with natural pauses, and checks the result is not robotic. Use before every tts.mjs run.
---

# Voice Director

A copied style dies the moment the voice sounds like a robot. This skill makes the free Kokoro voice sound like a narrator.

## 0. Choose the voice by ear, not from a table (v1.2)
Every listener hears voices differently, and a table can't know which one you like. Before the first real video:
```
node skills/render-engine/scripts/voice-audition.mjs "<one or two lines from the script>" renders/voice-test
```
It reads YOUR sentence in 13 free voices (with the same polish the real run uses) and writes `all_voices.wav` plus one file per voice. Ask the user to listen and name the one they like, then use `--voice <name>` and keep it for the whole channel.
**Best possible quality: the user's own voice or a studio AI voice (ElevenLabs etc.) imported with `voice-import.mjs` (section 5).** Free Kokoro is the best free local option, but a person recording or generating the narration will always sound more human. Say that once, plainly, if the user says the free voice sounds robotic.

## 1. Cast the voice (tested Dec 2026; a starting point for the audition)
| Style | Voice | Why | Pace (incl. pauses) |
|---|---|---|---|
| Vox | `af_heart` (best Kokoro voice, grade A) or `am_michael` | calm, curious explainer | 2.9-3.0 |
| Rick's Clips | `am_puck` | lively storyteller with energy | 3.3-3.5 |
| Zack D. Films | `am_michael` | slow, calm, a bit dark | 2.6-2.8 |
| Fern | `bm_george` (British) or `bm_fable` | serious documentary narrator | 2.4-2.6 |
| Any other channel | listen to the ref, pick the closest of: af_heart, af_bella, bf_emma, am_michael, am_puck, am_fenrir, bm_george, bm_fable | | measured by measure.mjs |
Avoid the low-grade voices (am_adam, am_echo, am_liam, am_onyx): they sound flat. Never use the Mac's built-in `say` voice.

## 2. Write for the ear
- One sentence or idea per line in `script.json`. A line = one breath.
- Commas where a narrator would breathe. A full stop for a beat of silence.
- Numbers as people say them. "1954" is fine; write "132 AD" not "132AD"; write "26th of December" not "12/26".
- Short words beat long ones. Read every line out loud in your head: if you would stumble, rewrite it.
- **Characters never talk.** The narrator voices every line, quotes included ("He told the emperor this jar would warn him.").
- No invented quotes from real people.

## 3. Run it
```
node skills/render-engine/scripts/tts.mjs renders/<project>/script.json renders/<project>/voice --voice am_puck --wps 3.4
```
What the script does (and why):
- **Breaths:** sentences over 14 words are cut at commas and read as separate breaths (0.13 s apart); very long inputs make AI voices lose their rhythm.
- **Punctuation-weighted pauses:** the pause after a line follows its last mark (full stop 1.0, question 1.2, comma 0.55, "..." 1.5); the style's pace sets the average.
- **Clean text:** `%`, `$`, `km/h`, `vs.`, `Dr.` and so on are spoken the way a person says them, and **`library/pronounce.json`** (made by setup) fixes any word the voice gets wrong, for example `"Flannan": "Flannen"`. Captions keep the original spelling.
- **Polish chain** (`--polish 0|1|2`, default 1): rumble filter, body, presence, de-esser, gentle compression, limiter. It is what makes a flat synthetic voice sit in a mix like a mic'd narrator.
- **Word timing by listening** (`--align auto`, default): the finished audio is run through a small free recogniser and matched to the script word by word, so captions land on the spoken word to within ~0.05 s. If the model can't load, it falls back to syllable timing and says so in `timing.json` (`align`).
- **One speed for the whole script.** Changing speed line by line was the cause of the robotic sound in testing (0.75x on one line, 1.35x on the next).
- **Pace comes from pauses first** (0.15-0.7 s between lines), and speed second, only within 0.9-1.15x, where Kokoro still sounds human.
- Full-quality model by default (`--fast` = smaller, slightly worse).
- Writes `voice.wav`, `timing.json` (real pace incl. pauses), `words.json` + `words.js` (each word's start time, numbers counted as spoken).

## 4. Check it (before any visuals are locked)
- Pace within ±10% of the style (QA reads `timing.json`).
- Listen to the first and last line. If a word is mispronounced, respell it the way it sounds ("Flannan" → "Flannen") and re-run that script.
- Pitch range: the tested voices move 7-13 semitones. A take under 4 semitones sounds monotone: add punctuation or split the line.

## 5. The user's own voiceover (their voice, ElevenLabs, anything)
If the user gives you an audio file, use it instead of Kokoro. Write `script.json` with the exact words in the audio (one sentence or idea per line, in order), then:
```
node skills/render-engine/scripts/voice-import.mjs <their-audio> renders/<project>/script.json renders/<project>/voice
```
It writes the same `voice.wav`, `timing.json`, `words.json` and `words.js` as tts.mjs, with every word timed by listening to their audio (falls back to the pauses if the recogniser can't load), so the scene, captions and QA work unchanged. Build the shots to their timing; never speed up or cut their audio. `script.json` must hold the exact spoken words (the tool warns when under 60% match). Add `--polish 1` only if they ask for a cleaner sound. The pace check in QA is only a guide for an imported voice.

## 6. No voiceover
If the user wants no voice (they'll add their own later in their editor), skip this skill: write the script anyway, time the shots to the style's pace (TARGETS wps) as if it were spoken, add music and sound effects, and leave captions off unless asked. Save the script as `renders/<project>/script.txt` so they can record it.
