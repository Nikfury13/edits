# RICKS preset (Rick's Clips: 2D cartoon cast inside stylized 3D worlds)
TARGETS: shot=1.9 wps=3.5 aspect=9:16
MODE: HYBRID-CAST (AI images make the EMPTY 3D sets; the cast is drawn in code with template/characters.js; code does camera, whips, captions, voice, sound)
Studied frame by frame Dec 2026 on "The Ancient Jar That Warned an Empire" and "Why Perfect Railroads Don't Work" (63-65 s each):
37 and 30 shots, mean 1.75-2.2 s (quick 0.5-1 s inserts mixed with slow 4-5 s push-ins), 3.3-3.8 words/sec, shot changes are 5-frame whips.

## The one idea that makes it match
The characters are FLAT 2D cartoon drawings placed into DETAILED 3D worlds. So:
- the image tool makes only the worlds, with nobody in them (AI can't keep a cartoon cast identical shot to shot);
- `template/characters.js` draws the cast (identical in every shot, can walk, point, react, blink);
- `template/hybrid.html` puts them together: set image + camera move + cast + whips + captions.

1. **Format:** 1080x1920, 30 fps. Demo 12-16 s, full 55-70 s.
2. **Sets (the image prompts):** stylized 3D animated game look (like a modern cartoon adventure game or animated feature): soft global light, warm cinematic sun or moonlight, rich saturated colour, painterly textures, lots of detailed props. Examples from the refs: castle throne hall with red carpets with gold diamond patterns, stone arches, stained-glass rose window, banners, candles; a sunny castle gate with market stalls; a sunset hillside camp; a moonlit castle wall; desert railroad with rocky ballast, red mesa cliffs, steel bridge over a canyon at sunset; a train station with checkered floor.
   Palette (measured): plum #2D2131, slate #42394A, royal blue #4A5183, brown #714E3E, lilac #7D7691, bronze #A17351, peach #CB9F87, cream #EDCEAF, gold accents.
3. **Hero object:** one detailed, shiny, realistic 3D object per story (a gold dragon jar, a steel rail joint, a train wheel), shown in macro close-ups with shallow focus: generate it as its own image ("macro close-up, no people").
4. **Cast (characters.js, measured from the refs):**
   - Big round white head with a thick dark outline, soft grey shading at the bottom.
   - Thick black brows, small black eyes, a small mouth. Expressions: smug, angry, happy, laugh, shock, sad, cry, worried, sleepy.
   - Coloured clothing torso: robe (with sash), vest (buttons, bow tie, watch chain), jacket (suspenders), armour.
   - Thin black stick arms and legs, small round black hands and feet. Hats: bowler, newsboy, top, scholar, helmet, crown, bun. Mustaches.
   - Never talking: no lip-sync, the narrator voices every line. Expressions change on the story beats, blinks every ~3 s.
   - Pick the cast once per series (`spec` per character) and keep it in `library/ricks/cast.json`.
5. **Camera (hybrid.html moves):** push-in on the hero object (up to 4-5 s), quick 0.5-1 s reaction close-ups, low-angle push along rails or carpets, top-down on the object, wide establishing with crowds, shake on impacts.
6. **Shot grammar (from the refs):** about 35% character medium shots in the set, 20% hero-object macros, 15% wide establishing, 15% reaction close-ups, 15% mechanism/inside shots near the end.
7. **Captions (measured):** 1-2 words, lowercase as spoken, heavy rounded white (Nunito Black, about 70 px at 1080 wide), thin black outline + soft shadow, centred at 70% height (`captions: 'ricks'`, `captionY: 0.70`). No yellow, no boxes.
8. **Audio:** lively storyteller (Kokoro am_puck, 3.4-3.5 wps), `music.mjs whimsy`, clangs/drops/rumbles/crowd laughs on the action, a whoosh on whips (max 4 SFX in any 4 s).
9. **Script formula:** strange action + warning (0-2 s) → "You see," setup by 4 s → mocked twice → waiting/exile → disaster proves it right → last 15 s the mechanism. True and checkable; never invent quotes; pick a different story from the channel's own videos.
10. **Titles:** "The <Object> That <Did Something Impossible>" / "Why <Everyday Thing> <Surprising Fact>".
11. **Image prompt lock (paste in EVERY set prompt, then add the place):**
   > Stylized 3D animated game render, cinematic, soft global illumination, warm golden key light, rich saturated colours, painterly detailed textures, many detailed props, slight wide-angle lens, depth of field, vertical 9:16. EMPTY SCENE: no people, no characters, no animals, no text, no logos. Leave a clear open floor area in the lower-middle third where characters can stand. Place: <place and time of day>.
   Hero object prompt: > Macro close-up of <object>, highly detailed realistic 3D render, polished <material> with fine engraving, warm rim light, shallow depth of field, dark blurred background, vertical 9:16, no people, no text.
   If the image tool accepts reference images, attach 1-2 frames from refs/ricks as STYLE reference and add: "match the rendering style and lighting of the reference images only; new place; no characters".
12. **QA:** sets rich and detailed, empty of AI people · cast identical in every shot · feet on the floor (y at the floor line), no floating · captions 1-2 words at 70% · whips between shots · mean shot 1.5-2.5 s · "You see" by 4 s · mocked twice · mechanism payoff · 3.3-3.6 wps.

## Example CONFIG (two shots) for template/hybrid.html
```js
transition: 'whip', transDur: 0.17, captions: 'ricks', captionY: 0.70,
shots: [
  { src: 'assets/set_throne.png', a: 0, b: 2.2, move: 'push', amount: 0.10, focus: [0.5, 0.55] },
  { src: 'assets/jar_macro.png', a: 2.2, b: 3.6, move: 'push', amount: 0.08, focus: [0.5, 0.4] },
],
characters: [
  { spec: { hat: 'scholar', outfit: 'robe', color: '#2F5DA8', trim: '#E1B12C' }, a: 0, b: 2.2,
    keys: [{ t: 0, x: 330, y: 1560, h: 820, expr: 'smug', armR: 'point' }, { t: 1.4, x: 360, y: 1560, h: 820, expr: 'worried' }] },
  { spec: { hat: 'crown', outfit: 'robe', color: '#3B2A5A', trim: '#B8322A', mustache: true }, a: 0, b: 2.2,
    keys: [{ t: 0, x: 790, y: 1600, h: 900, expr: 'laugh', armL: 'shrug', armR: 'shrug' }] },
],
```

Lessons:
- Dec 2026: the first preset guessed thin stickmen and big yellow captions; the real look is tube-bodied cartoon characters, small white captions, detailed sets. Always study real frames first.
- Dec 2026: a code-only palace looked muddy and plain next to the refs. Sets come from images; the cast comes from code.
- Dec 2026: captions were first set to 54 px; measured on the refs they are about 70 px (calibrated by overlaying ours on a real frame: same size, same line).
