---
name: full-video-maker
description: Turn a finished style file into full, upload-ready videos - finds a fresh proven story that fits the style, writes the script in that channel's formula and pace, plans shots, makes voice, sound and the full render, runs QA, and writes the title, description and hashtags. Use when the user says "make a full video", "make 3 videos", "next episode", or wants to run a channel in a copied style.
---

# Full Video Maker

A style file alone is a nice demo. This turns it into a channel: one line from the user, one finished video out.

## Input
`styles/<STYLE>_PROMPT.md` (made by style-cloner and passed QA on a demo). Optional: a topic, a length, how many videos.
If no style is named, ask which one, listing the files in `styles/`.

## Step 0. Look
If the user named a style, use it. Otherwise pick the look for the topic from `presets/LOOKS.md` (for example STUDIO-GLOSS for "what happens if..." and science, DARK-CINEMA for history) and read `skills/polish/SKILL.md`. Write `LOOK: <NAME>` in STATUS.md.

## Step 1. Story finder
Find 5 candidate stories, then pick the best one. A good story:
- fits the style's Script Formula (section 9): "everyone laughed, then disaster" + a mechanism for Rick's, one strange chain of events for Zack D., a myth or a design decision explained for Vox, a famous escape/heist/disappearance minute by minute for Fern;
- is **true and checkable** (search the web: 2+ reliable sources) unless the style is fiction (fables, What If);
- is **fresh**: search YouTube for the story name and skip it if the same story already has a big video in the last 3 months;
- has a hook you can say in under 3 seconds, and a twist or payoff at the end;
- is safe for YouTube: no graphic gore, no hate, nothing that targets a private person.

Show the user the 5 one-line pitches with the pick marked, then continue with the pick unless they say otherwise.

## Step 2. Script
- **Length:** words = seconds × TARGETS wps (a 50 s Zelva short at 2.7 wps is about 135 words).
- **Structure:** follow the Script Formula beat by beat, with the hook in the first sentence.
- **Lines:** short and concrete, things a viewer can SEE. Each sentence = one shot idea.
- **Ending:** the final line is the payoff or twist. No "thanks for watching", no outro.
- **Quotes:** the narrator voice says them ("The colonel said: go home, kid.").
- Write `renders/<project>/script.json` and a readable `script.md`, then read the hook out loud in your head: would you stop scrolling?

## Step 3. Shot plan
Follow `skills/shot-director`. Lock it to the voice after step 4.

## Step 4. Voice, images, scene, sound and render
Follow `skills/voice-director`, then `skills/render-engine` exactly: voice first, then (HYBRID) one image per shot with the same style and character lock in every prompt, then scene, stills preview, mix, full render.
Keep characters consistent: define each character once (one SVG/JS function or one model) and reuse it in every shot.

## Step 5. QA
Follow `skills/qa-critic` (the polish gate runs inside it; pass `--page` and, when you used a look with measured bands, `--look <NAME>` through `polish.mjs`). A full video only ships after it passes.

## Step 6. Upload pack (write `renders/<project>/upload.md`)
- **Title:** 3 options in the channel's title pattern (style file section 10), each under 60 characters, plus one emoji if the channel uses them.
- **Description:** 2 lines that tease without spoiling the twist, then "Sources:" with the links from step 1.
- **Hashtags:** 3-5 for Shorts, plus 10 tags.
- **Pinned comment:** a question that makes people comment, for example "Would you have done the same?".
- **First frame / thumbnail:** check frame 0 is the most intriguing image in the video.
- **If AI voices or generated imagery are used**, remind the user to tick YouTube's altered or synthetic content setting where it applies.

## Batch and series modes
- **"Make 3 videos":** run step 1 once for 15 candidates, pick 3 different ones, then steps 2-6 for each. Reuse the scene code and characters and swap in new shots.
- **"Next episode" / "Part 2":** keep the same characters, palette and music, and continue from the last script's ending.
- **Track what you've made** in `renders/LOG.md` (date, story, title, file) so stories never repeat.

## Free-plan tip for the user
One demo plus a fix round uses a big part of the weekly free quota. Build the style once, then each full video mostly reuses the scene code, which costs much less than the first one.
