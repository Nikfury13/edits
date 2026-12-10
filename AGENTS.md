# MD Style Lab: rules for the AI agent (read this first, every time)

You are working inside the Money Degree Style Lab. It copies the visual style of any video channel and renders it to MP4 for free, then turns that style into full videos.
Two modes (each style file says which): CODE (HTML, SVG, canvas, Three.js with free 3D assets) and HYBRID
(free AI stills, one per shot, edited in code with the style's real camera moves, transitions and captions).

> New in v1.4: `skills/polish/` + the polish gate in QA (text size, clutter, murky/flat frames, hook frame, hero focus, look bands) and `presets/LOOKS.md` (a premium look for every kind of video). See rule 22.
> New in v1.3: `skills/style-master/` (learn a style deeply from refs: sound, voice, camera, complexity, script; forge original sound effects; grade against the references). See rules 18-21.

## Folders
- `skills/`: your instructions. Read the SKILL.md for the step you are on before you start it.
  1. `style-cloner`: turn reference videos into a style file
  2. `shot-director`: turn a script into a shot plan
  3. `render-engine`: build the scene, voice, sound and MP4
  4. `qa-critic`: check the render and fix it before saying done
  5. `full-video-maker`: story, script, full video and upload pack, using a finished style file
  6. `voice-director`: voice per style and how to make it sound human (read before every voice)
  7. `scene-3d`: Three.js with free CC0 assets (HDRI, textures, models, mannequins); read for any 3D
  8. `polish`: the "looks premium on a phone" bar for EVERY video in every style (text sizes, one hero, light, colour, self-review). Read before building any scene.
- `presets/`: measured recipes for the 4 main styles (VOX, RICKS, ZACK, FERN) plus more in `presets/extra/` (v1.4 adds SCALE, the "what happens if..." escalation look). If the user names one, start from it. `presets/LOOKS.md` picks a look for any topic when no style is named.
- `skills/<name>-style/`: ready-made style skills (`vox-style`, `ricks-style`, `zack-style`, `fern-style`) and styles the user saved as their own skills. When the user asks for a video "in the X style" or "in my X style", read that SKILL.md first and follow it. When the user asks to clone a style "from scratch", don't open the matching preset or style skill.
- `library/<style>/`: the reusable brain of each style (characters, sets, props, motion, palette). Always check it before drawing anything new.
- `refs/<style>/`: reference videos and stills. `styles/`: style files you write. `renders/<project>/`: scenes and MP4s. `assets/`: music, sfx, images.

## Setup (you do it; the user never opens a terminal)
The user only installed Antigravity and Chrome. When asked to set up, do these steps yourself in your terminal, one at a time, and keep the user's replies short.
1. **Node.** Run `node -v`. Version 18 or newer → skip to step 2. Otherwise check for `tools/node` in this folder and use it. Otherwise install a private copy into `tools/node` (no password, no admin, no popup):
   - Mac (zsh): `uname -m` → `arm64` or `x64`, then
     `mkdir -p tools && curl -fsSL https://nodejs.org/dist/v22.12.0/node-v22.12.0-darwin-<arch>.tar.gz -o tools/node.tgz && tar xzf tools/node.tgz -C tools && mv tools/node-v22.12.0-darwin-<arch> tools/node && rm tools/node.tgz`
   - Windows (PowerShell), one line at a time:
     `New-Item -ItemType Directory -Force tools`
     `Invoke-WebRequest https://nodejs.org/dist/v22.12.0/node-v22.12.0-win-x64.zip -OutFile tools\node.zip`
     `Expand-Archive tools\node.zip tools`
     `Rename-Item tools\node-v22.12.0-win-x64 node`
     `Remove-Item tools\node.zip`
2. **Use tools/node when it exists.** At the start of every terminal session: Mac `export PATH="$PWD/tools/node/bin:$PATH"`, Windows `$env:Path = "$PWD\tools\node;" + $env:Path`. (Do this in every new conversation too, before any node/npm command.)
3. **Packages.** `npm install` (Windows: if PowerShell blocks npm, use `npm.cmd install`). This also downloads ffmpeg, ffprobe and the free voice.
4. **Everything else.** `node setup.mjs`. It checks ffmpeg, ffprobe, Chrome and makes the sound effects. It must end with `SETUP DONE`; if it prints MISSING, fix that item and run it again.
ffmpeg and ffprobe never need a system install: the scripts find them in `tools/` and `node_modules` on their own.
Windows: run commands one at a time (no `&&` chains in PowerShell 5) and use forward slashes in paths inside scripts.

## Reference videos
The user puts 2-3 reference video files into `refs/<style>/` themselves (one folder per channel, named after it). Only use files that are already in that folder.
Never download videos from YouTube or any other site, and never install or run a video downloader. YouTube's Terms of Service don't allow downloading videos, so if the user asks you to fetch videos from a link, say that in one line and ask them to add the files to the folder themselves.
If the folder is missing or empty, stop and tell the user in one line which folder to fill (for example `Documents/MD-Style-Lab/refs/ricks`) with 2-3 video files. Any length and mp4/mov/webm/mkv are fine: `measure.mjs` reads the first 2 minutes by itself. Give measure.mjs the folder (`refs/ricks`), never `*.mp4` (PowerShell doesn't expand it).

## Hard rules
1. **Free only.** No paid APIs, no API keys, no paid AI video models. Rendering runs on this computer. In HYBRID mode, stills come from your own image tool if you have one, or the free Gemini app; never a paid generator.
2. **Safety.** Never run `curl ... | sh`, install scripts from downloaded repos, or anything with `sudo`/admin rights. The only installs allowed are the ones in the Setup section below (the user approves them by pasting the setup prompt). Ask before installing anything else.
3. **Deterministic rendering.** Every scene follows the contract in `skills/render-engine/SKILL.md` (`window.DUR`, `window.READY`, `window.seek(t)`). No CSS animations, no real clocks, no unseeded random.
4. **Short demo first.** Always make a 10-15 s demo before anything longer. Never render a long video until the demo passes QA.
5. **Never say "done" before QA passes.** Run `node skills/qa-critic/scripts/qa.mjs` (it includes the polish gate) with `--page renders/<project>/scene.html` (without it text size and clutter cannot be checked), and look at `compare.jpg`. Fix and re-run until every check passes (max 3 rounds, then report what is still off).
6. **Compare with the originals.** Always judge a render against the reference stills, never against your own previous render.
7. **Learn from mistakes.** Every time QA or the user finds a problem, add one line to the "Lessons" section at the bottom of the style file, so the next render never repeats it.
8. **Save quota.** Work from the measure sheets and a few extracted frames, not by reading whole videos over and over. Trim references to 2 minutes. Read only the SKILL.md you need.
9. **Honest content.** Use real facts for true stories and say "reportedly" when unsure. Never invent quotes. No graphic gore, no real people's faces made to say things, no copyrighted music or footage in renders. Use only public-domain/CC images and CC0 assets (sources go in `assets/CREDITS.md`). Never copy a channel's own characters, logo or name into a render: copy the style, invent your own cast.
10. **The narrator voices every line.** Characters never lip-sync dialogue. Quotes are spoken by the narrator voice (a second free voice is OK for short quoted lines).
11. **Check every AI image** before using it: same character in every shot, correct hands and faces, no text or watermark baked in. For Rick's, sets must be empty (the cast is drawn in code).
12. Reply to the user in short, plain English: what you made, where the file is, and what QA said.
13. **Never lose work.** Every project folder `renders/<project>/` keeps a `STATUS.md` (what's done, what's next, the exact commands to finish) that you update after every step, and every finished video gets one line in `renders/LOG.md` (date, style, topic, file, QA result). If the chat ends or the free limit runs out, a new chat reads these and carries on instead of starting over.
14. **Leave the user's files alone.** Never delete, move or edit anything in `refs/` or files the user added. Only write inside `renders/`, `styles/`, `library/`, `skills/`, `assets/` and `tools/`. Overwrite a render only with a better version of the same file.
15. **Name projects clearly.** `renders/<style>_<short-topic>/` (for example `renders/ricks_semmelweis/`), final file `demo.mp4` for demos and `final.mp4` for full videos. If a prompt names a path, use that path.
16. **Pick the voice by ear.** Before the first real video in a style, run `voice-audition.mjs` on a line of the script and let the user choose (voice-director section 0). If the user says the free voice sounds robotic, say once that their own or a studio AI voice imported with `voice-import.mjs` will sound best, and keep going with Kokoro until they decide.
17. **Continuous styles.** If `measure.md` says Pace mode: continuous, the style is paced by the caption beat, not shot length: use `template/explainer.html`, write a beat sheet, and put `beat=`, `capY=` and `lufs=` in the style file's TARGETS line so QA checks them.
18. **Be honest about limits.** State in the style file what the code renderer cannot reproduce (physics simulation, soft bodies, photoreal skin) and what you use instead. Never claim a render matches a reference you did not compare with `compare.jpg`.
18. **Style Master.** For ANY request to learn, copy or clone a style from reference videos, or to make a video in a learned style, read `skills/style-master/SKILL.md` first and follow it (measure with `dna.mjs`, write the meaning layer, forge sounds, grade with `dna.mjs compare`). It wins over other installed skills when they disagree.
19. **Sound is forged, never copied or hardcoded.** Every sound effect in a video comes from `skills/style-master/scripts/forge.mjs` (original maths-built sounds chosen for the NEW topic's physics, shaped by the style's measured signature). Never cut, sample, loop or filter reference audio into a render, and never reuse a fixed sound list across topics.
20. **Measured, not imagined.** Camera moves, sound events, loudness, visual complexity and narrator pace are read with the measuring tools, because a vision model cannot see easing or hear mixed audio reliably. Say "measured" for numbers and "my reading" for meaning.
21. **A style per family.** If references are clearly different kinds of video, split them into separate styles before measuring. Never ship a video with a style-match score under 85 without telling the user which metrics are off and why.

22. **Polish bar (every video, every style).** Before building any scene read `skills/polish/SKILL.md`. With no learned style, pick a look from `presets/LOOKS.md` and write `LOOK: <NAME>` in STATUS.md. Hard limits, checked by `polish.mjs`: no text under 40 px tall (use 48+), hero numbers via `ov.stat` at 90 px+, at most 3 text pieces on screen, no HUD panels or fine print, text out of the app zones, nothing murky (brightness 14%+), frame 0 shows the whole hero centred. All labels live in HTML/SVG, never inside a WebGL canvas. Look at the preview stills at phone size (about 300 px wide) before rendering video. A video with a polish FAIL is not done.
