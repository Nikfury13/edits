# ZACK preset (Zack D. Films: photoreal 3D "what really happened" Shorts)
TARGETS: shot=1.65 wps=2.6 aspect=9:16
MODE: HYBRID for stories with people or animals (AI stills + code motion). CODE (Three.js + free HDRI + PBR) works well for object stories (a pen, a bullet, a car part).
Measured Dec 2026 on "The Dog That Learned To Walk Upright" (32 s) and "He Faked His Own Kidnapping To Party" (36 s):
19 and 22 shots, mean 1.65-1.7 s (median 1.3-1.5 s). From transcripts: 2.5-2.65 words/sec, the calmest narrator of the four.

1. **Format:** 1080x1920, 30 fps. Demo 12-15 s, full 30-55 s.
2. **Look:**
   - Near-photoreal 3D like a Blender/Unreal render: realistic fur, skin and fabric, real streets, vet rooms, living rooms and cars.
   - Soft daylight or interior light, a slightly desaturated natural grade, gentle depth of field.
   - Palette (measured): near-black #0D0C0D, charcoal #262629, warm greys #443D3B #5D5654 #776A63, stone #8C827B, cool grey #939D9F #BBC0BE. Colour comes from the subject (a red car, an orange-and-white dog).
   - X-ray or cutaway inserts for "inside the body/thing" moments (a red muscle cutaway in a leg).
3. **Characters:** realistic, slightly uncanny 3D people and animals with simple outfits (a pink T-shirt, blue scrubs). Medium and wide shots. Faces are never the focus for long.
4. **Type:** small calendar/sign props inside the 3D scene for time jumps (a "JAN" desk calendar).
5. **Motion/camera:** slow push-ins, gentle orbits, low angles following the subject, quick inserts of the key detail. Short soft blur transitions between shots.
6. **Shots:** about 1.65 s. One chain of cause and effect, each shot = the next link.
7. **Captions:** 1-3 words, white, medium-bold clean sans (about 46 px at 1080 wide), soft dark shadow, no outline box, centred at about 78% of the frame height, sentence case as spoken.
8. **Audio:** calm, slow male narrator (Kokoro am_michael, 2.6 wps, natural pauses between lines). Subtle ambient bed (`music.mjs mystery`). Realistic SFX for each physical event (car, door, thud).
9. **Script formula:**
   - First line = the first event, no intro ("This dog was hit by a car.").
   - Then "But…" / "So…" links, each one more surprising.
   - The final consequence or twist, then stop. No outro, no "subscribe".
   - Every fact must be true and checkable.
10. **Titles:** "The <Thing> That <Surprising Outcome>" + one emoji. Examples: "The Dog That Learned To Walk Upright", "He Faked His Own Kidnapping To Party".
11. **Render recipe:**
   - HYBRID: one photoreal image prompt per shot (same subject description in every prompt so it stays consistent), generated with Antigravity's image tool or free in the Gemini app, then `template/hybrid.html` for camera moves, blur transitions, captions and sound.
   - CODE: Three.js with a free Poly Haven HDRI, PBR textures, MeshPhysicalMaterial (clearcoat for plastic, transmission for glass), soft shadows and depth of field. See skills/scene-3d "Product macro".
12. **QA:** looks photoreal, not cartoon · captions small at 78% height · mean shot 1.4-2.1 s · calm 2.5-2.8 wps incl. pauses · first line is the first event · no outro.

Lessons:
- Dec 2026: the first preset said "usually no captions". The refs show small white 1-3 word captions in the lower third on every shot.
