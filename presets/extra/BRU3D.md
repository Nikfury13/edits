# BRU3D preset (2.5D "Never do X / do this" care-and-build explainers)
TARGETS: shot=2.2 wps=3.3 aspect=9:16
Measured Dec 2026 from bru3D (channel started Nov 14 2026: 127K subs in under 3 weeks, median 4.3M per short; top: "Never Skip this Rail in a Puppy Box" 26M, "Never Use a Square Box for Chicks" 9.8M, "NEVER put your cat's water next to its food" 9.6M): 140-170 s, 3.3-3.4 words/sec. Channel line: "2.5D animation of how we invented things."

1. **Format:** 1080x1920, 30 fps. Demo 15 s, full 90-170 s (long Shorts).
2. **Look:** 2.5D: flat, cute 2D characters (animals, simple hands/people) inside simple 3D-ish rooms and boxes seen from a fixed 3/4 or side view, soft warm indoor light, clean pastel-warm palette (wood #C8955F, floor #E8D8C0, warm light #FFD9A0, accent red #E85D4A). (Style Cloner: confirm the exact look from refs.)
3. **Objects:** one setup (a box, a room, a cage) that gets one new item per step: wall, lamp, blanket, rail, pen. Each item drops in.
4. **Type:** the item's name pops on screen when named ("THE GUARD RAIL").
5. **Motion/camera:** a mostly static, cosy framing of the setup; small push-ins on each problem; animals with simple loop animations (crawl, wobble, sleep). The problem is shown in 1-2 shots, then the fix lands.
6. **Shots:** about 2.2 s.
7. **Captions:** word chunks, white with dark stroke; item names highlighted.
8. **Audio:** warm, calm male narrator (Kokoro am_michael, 3.3 wps). Soft acoustic or music-box bed. Gentle pop on each new item, tiny animal squeaks, a soft "ding" when a problem is solved.
9. **Script formula (measured, same chain as BUILDCHAIN but care-focused):**
   - "If <basic setup>, they've already got a home."
   - Then repeat 6-9 times: "But <problem the viewer never thought of>. So you <fix>. That's the <item>."
   - A surprising science fact inside some loops ("A newborn can't shiver yet.").
   - The title's item gets the biggest reveal ("That rail isn't for sitting. It's the guard rail.").
   - Ending: one direct instruction ("If you're ever raising puppies, make sure their box has that rail."), then "And that's how..." which loops back into the first line.
10. **Titles:** "Never <Common Mistake> / NEVER put <X> next to <Y> / If your <pet> does <X>, do this / <Thing> are NOT just for decoration".
11. **Render recipe:** hybrid works best. Make the cute 2D animals as SVG (rounded shapes, two-tone fills, dot eyes) or as free AI stills; build the room/box as simple 3D (Three.js) or layered 2D planes with parallax for the 2.5D feel; items drop in with a bounce.
12. **QA:** the same setup grows item by item · every "But" shows the problem visually · every item gets a name card · the title's item is the biggest reveal · the loop ending "And that's how" · calm 3.3 wps · cute, not creepy.

Lessons:
