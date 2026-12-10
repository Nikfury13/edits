# MD Style Lab: the copy-paste prompts

## THE VIDEO'S PROMPTS, IN ORDER (copy them from here)

**P1. Setup (once)**
```
Read AGENTS.md and do the whole Setup section yourself. When it's finished, tell me in one line if everything is set up, and what I need to do if anything is missing.
```

**Copy any channel yourself (Rick's Clips in the video)**
First: put 2-3 videos of the style you want to copy into `refs/ricks` (create the refs and ricks folders if they aren't there). Best: the channel's most popular recent videos, in the format you want to make.

**P2. Turn the style into your own skill** (change only the last word to your folder's name)
```
Study the reference videos in the refs folder named below, from scratch and without using any preset, and turn their style into my own skill with the same name. Follow skills/style-cloner/SKILL.md: measure everything, study how they script, shoot, move the camera, cut, caption and use sound, write the MD file and the ref folder, then save the skill. Don't make a video yet. Tell me the 3 things that make this style recognisable.
Folder: ricks
```
**P3. Make a video with your skill** (new chat)
```
Make a 15-second video in my ricks style about Ignaz Semmelweis, the doctor who told surgeons in 1847 to wash their hands and was laughed at.
```
**P4. Just tell it** (only if something looks off; use the line that fits)
```
Make the characters move more and react on every story beat.
```
```
Make the sets more detailed and the lighting warmer, like the references.
```
```
The captions are too big. Match the size and position in the references.
```

**Any other channel:** in refs, make a new folder named after the channel (e.g. space), put 2-3 of its videos in it, then paste P2 with the last word changed to space, and P3 as "Make a 15-second video in my space style about <your topic>."

**My ready-made skills (one prompt each, new chat for each): P5 Vox, P6 Zack D. Films, P7 Fern**
```
Use the VOX style skill and make a 15-second video about: why plane windows are round (in 1954 two brand-new de Havilland Comet jets broke apart in mid-air, and the square window corners were part of the cause).
```
```
Use the ZACK style skill and make a 15-second video about: why your pen cap has a hole in the top (if a child swallows it, air can still get through).
```
```
Use the FERN style skill and make a 15-second video about: the Flannan Isles lighthouse, 26 December 1900, when a relief ship found all three keepers gone.
```
Swap the topic for your own idea. Anything off? Just tell it in plain words.

---
## EXTRA PROMPTS (E1-E14): everything else the pack can do
The video only needs P1-P7 above. These are for when you want more control. They use "E" numbers so they never mix up with the P prompts.

Paste them into Antigravity, one at a time, in a new conversation. Replace RICKS / ricks with your style name.
Ready styles: **VOX, RICKS, ZACK, FERN** (more in presets/extra). For any other channel, use your own name, for example MYSTYLE.
Each style file has a MODE line: CODE (made fully in code) or HYBRID (free AI stills + code editing). E4 covers both.

---

## E1. Setup + voice and image test (instead of P1, if you want the full check)
```
Read AGENTS.md and do the whole Setup section yourself (Node if missing, npm install, node setup.mjs). Then test the voice: write a 2-line renders/test/script.json and run skills/render-engine/scripts/tts.mjs on it with --voice af_heart. Then tell me if you can generate images yourself (yes or no); if yes, make one small image of a red apple at renders/test/apple.png. Answer in 4 short lines: setup done yes/no, the voice file, images yes/no, and anything I have to do.
```
The first voice test downloads the free voice model, so it takes a few minutes once.

## E2. Fastest way: a ready-made style skill on any topic
Vox, Rick's Clips, Zack D. Films and Fern come as ready-made skills. One prompt:
```
Use the ZACK style skill and make a 15-second video about: <your topic>.
```
Swap ZACK for VOX, RICKS or FERN. Fix anything with E5 or E6. Want to copy a channel that isn't here? Use P2 + P3, or E3 + E4.

## Adding reference videos (any channel)
Make a folder inside `refs` named after the channel (for example `refs/ricks`) and put 2-3 video files of the style in it yourself.
How to pick them: 2-3 of the channel's most popular videos from the last few months, the same format you want to make (Shorts for Shorts, long for long), each showing the look you want. No compilations, no old videos in a different style. One folder per channel.

## E3. Clone a style starting from my preset (writes the style file + library, renders nothing)
```
Read AGENTS.md and skills/style-cloner/SKILL.md. Clone the style of the videos in refs/ricks. Start from presets/RICKS.md and correct it with your own measurements (run measure.mjs first, then look at every shot sheet). Build the style library in library/ricks/ and write styles/RICKS_PROMPT.md with all 12 sections, the TARGETS line and the MODE line. Don't render anything yet. When done, tell me the 3 things that make this style recognisable.
```

## E4. Make a 15-second demo with full control
```
Read skills/voice-director, skills/shot-director, skills/render-engine and skills/qa-critic SKILL.md files (and skills/scene-3d if the style uses 3D). Using styles/RICKS_PROMPT.md and library/ricks, make a 15-second demo about: <your idea or "pick a true story that fits the script formula">. Voice first, then the shot plan, then the scene in the style's MODE. In HYBRID mode: write one image prompt per shot using the image prompt lock from the style file (for Rick's the images are EMPTY sets and the cast comes from template/characters.js), generate the images yourself, check every image, then fill template/hybrid.html. For Fern in CODE mode start from template/fern3d.html and keep its tricks (letterbox, grid map card, wireframe build-in, glossy mannequin). If you can't generate images, stop and give me the prompts as a numbered list so I can paste them into gemini.google.com and save them to the folder you name. Use preview mode for checks. Before you show me anything, run QA, compare every frame against the references and fix whatever doesn't match. Save the final as renders/ricks_demo/demo.mp4.
```

## E5. Fix in plain words
```
<what feels wrong, e.g. "The characters need bigger faces and the captions are too big">. Fix it, re-render the preview, run QA again, then render the final. Add what you learned to the Lessons section of the style file.
```

## Voice options (any prompt above)
The free voice is on by default. Two other ways:
- **Your own voiceover** (your voice or ElevenLabs): put the file in the folder, e.g. `assets/myvoice.mp3`, then paste:
```
Use my own voiceover assets/myvoice.mp3 instead of the free voice. These are its exact words: <paste your script>. Import it with voice-import.mjs and build the video to my voice's timing.
```
- **No voiceover** (you'll add it later in your editor): add to any make-a-video prompt: `No voiceover: music and sound effects only, timed to the style's pace, and save the script so I can record it.`

## E6. The critic (for hard styles: 3D, docs, anything with hands or objects)
```
Act as a strict critic, not the maker. Look at renders/ricks_demo/demo_qa/compare.jpg and pull extra frames every 0.5 s. List every object passing through another object, anything floating, any face or hand that looks wrong, any text cut off or overlapping, and every shot that doesn't match the references. Don't fix anything, just list it with the time.
```
Then:
```
Fix every item on the critic's list, re-render, and run the critic again until it finds nothing.
```

## E7. Full video (story, script, voice, render, upload pack)
```
Read skills/full-video-maker/SKILL.md. Make a full video in the style of styles/RICKS_PROMPT.md. Find the story yourself: show me 5 pitches, pick the best, then script, voice, shots, images, render, QA and the upload pack.
```

## E8. Batch: a channel's worth of videos
```
Make 3 full videos in the RICKS style with 3 different stories. Reuse the library, characters and scene code. Log them in renders/LOG.md.
```

## E9. Next episode / series
```
Make part 2 of the last video with the same characters, music and style.
```

## E10. Copy ANY channel from scratch + make it your own skill (long version of P2)
This is the same method for every channel. Make a folder `refs/mystyle` and put 2-3 of their videos in it, then:
```
Read AGENTS.md and skills/style-cloner/SKILL.md. Clone the style of the videos in refs/mystyle from scratch (there is no preset): run measure.mjs, look at every shot sheet, and study how they write the script, frame each shot, move the camera, cut, caption, colour and use sound. Build the library in library/mystyle/ and write styles/MYSTYLE_PROMPT.md with all 12 sections, the TARGETS line and the MODE line. Don't render yet. Tell me the 3 things that make this style recognisable.
```
Then E4-E6 with MYSTYLE. When the demo looks right, save it as your own skill:
```
Turn this style into my own reusable skill: create skills/mystyle-style/SKILL.md with a name, a one-line description of when to use it, and short instructions that point to styles/MYSTYLE_PROMPT.md, library/mystyle/ and its Lessons. From now on, when I say "make a video in my MYSTYLE style", use that skill.
```
Next time, one line is enough: `Make a 15-second video in my MYSTYLE style about <topic>.`

## E11. Pick up where you left off (new chat, or after the free limit reset)
```
Read AGENTS.md, then open renders/LOG.md and the STATUS.md in my latest renders folder. Tell me in two lines what was finished and what is left, then carry on from there.
```

## E12. Something broke
```
Something went wrong. Run node setup.mjs, read the error above and SETUP_REPORT.txt, fix the cause yourself (only with the installs AGENTS.md allows), then try the last step again and tell me in one line what was wrong.
```


## E13. Choose the narrator voice by ear
```
Read skills/voice-director/SKILL.md section 0. Take the first two lines of my script (or this line: "Six men ride up to the farm, and nobody sees them leave.") and run skills/render-engine/scripts/voice-audition.mjs on it into renders/voice-test. Tell me to open renders/voice-test/all_voices.wav (the order is in LISTEN.txt) and wait for me to say which voice I like. Then use that voice for every video from now on.
```

## E14. Use my own voiceover (my voice, ElevenLabs, anything)
Put the audio file in the project folder (or tell it the path). Say the exact words that are spoken.
```
I have my own voiceover at <path to audio>. Write script.json with the exact words I say (one line per sentence), then run skills/render-engine/scripts/voice-import.mjs on it. Build the video to that timing. Don't speed up or cut my audio.
```

## E15. Learn a style deeply from my reference videos (v1.3 Style Master)
Put 3-8 videos of ONE kind of video in `refs/<style>/` first.
```
Read AGENTS.md and skills/style-master/SKILL.md. Learn the style in refs/<style>/ (phase A, steps A1 to A7): run measure and dna.mjs build, look at every spectrogram, event picture and move picture, fill sound_map.md, write the camera, script and voice meaning, write styles/<STYLE>_STYLE.md, save it as a skill, and self-test it. Do not make a video yet. Tell me the style name, what you measured, and anything in the refs that looks like two different styles.
```

## E16. Make a new video in a learned style, any topic (v1.3 Style Master)
```
Read AGENTS.md and skills/style-master/SKILL.md. Using the style <STYLE>, make a 30-40 second vertical video about: <topic>. Follow phase B: research true facts, write the script and pass the 8-point test, pick the voice by ear, write the beat sheet (camera, complexity, every physical sound event), FORGE all sounds for this topic with forge.mjs (never copy reference audio), build, mix, render a 12 s demo first, then the full video. Grade with dna.mjs compare until the score is 85 or more (max 3 rounds). Tell me the score and what is still imperfect.
```

## E17. Grade any video against a learned style
```
Run: node skills/style-master/scripts/dna.mjs compare <my video.mp4> styles/<STYLE>_DNA.json. Explain the FIXES in plain words, apply them to the project, re-render and re-grade.
```

## E18. Add more reference videos to a style (no upgrade needed)
```
I added more videos to refs/<style>/. Re-run Style Master phase A (A2 to A6) and update styles/<STYLE>_STYLE.md and the skill. Keep my Lessons.
```


## E19. Polish pass on a video that looks cheap (v1.4)
```
Read AGENTS.md and skills/polish/SKILL.md. My video is renders/<project>/<name>.mp4 and its scene is renders/<project>/scene.html. Run node skills/qa-critic/scripts/polish.mjs on it with --page and --look <LOOK> (STUDIO-GLOSS for "what happens if" and science videos). Fix every FAIL in the scene (text size, clutter, murky or flat frames, hook frame, hero focus, colours), make a phone-size contact sheet of the stills and check it by eye, re-render only what changed, and run qa.mjs again. Max 3 rounds. Tell me what changed and the final result.
```

## E20. Make a video in the premium look for its topic (v1.4)
```
Read AGENTS.md, skills/polish/SKILL.md and presets/LOOKS.md. Pick the look that fits this topic, write LOOK: <name> in STATUS.md, and make a 15-second video about: <topic>. Follow the full pipeline (script, voice, shot plan, scene, sound, preview stills checked at phone size, render) and do not say done until qa.mjs passes, polish included.
```
