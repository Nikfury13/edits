# BUILDCHAIN preset ("How a <thing> becomes a <thing>": tiny 3D world, problem-fix building)
TARGETS: shot=1.8 wps=3.9 aspect=9:16
Measured Dec 2026, a format exploding right now across brand-new channels:
- World In A Box (started Nov 5 2026, 14.9K subs): "How a Hole on a Beach Becomes a Tsunami Tower" 15M, "How a Well Becomes a Secret Bunker" 6.5M.
- Ink Tested: "How a River Becomes an Underwater Hideout" 13M.
- 64-70 s, 3.8-4.1 words/sec (fast).

1. **Format:** 1080x1920, 30 fps. Demo 15 s, full 60-70 s.
2. **Look:** a tiny 3D diorama world on a floating block or in a box (cutaway soil layers visible on the sides), toy-like stylised 3D, soft daylight, saturated natural colours (sand #E9D3A0, water #3BA7C9, grass #6DBE45, soil #7A5230), a cute small character (a person, plus an animal sidekick at the end). (Style Cloner: confirm exact look from refs.)
3. **Objects:** each fix appears as a new build step on the same diorama: the hole, the hill, the walls, the tower, the ramp. The world gets more complex every step.
4. **Type:** a short label when each part gets its name ("TSUNAMI TOWER", "AIR VENT").
5. **Motion/camera:** mostly one slowly orbiting 3/4 view of the diorama; quick push-ins on each new part; the threat (wave, soldiers, dogs) animates in, fails, then the next fix pops in with a satisfying build animation (parts drop in and settle with a small bounce).
6. **Shots:** about 1.8 s; a cut or a push on every "But..." and every "So you...".
7. **Captions:** word chunks, bold white with black stroke, key nouns in yellow.
8. **Audio:** fast, friendly narrator (Kokoro am_adam or af_heart, 3.9 wps). Light, playful percussion bed. Pop/click on each build step, whoosh on threats, a cute sting on the final "Congratulations".
9. **Script formula (measured):**
   - "If you <do the naive thing> to <goal>, you have a <basic version>."
   - Then repeat 5-7 times: "But <threat/problem>. So you <fix>. This is a <named part>."
   - The last loop reveals why the weird design is smart ("The ground floor isn't unfinished, it's empty on purpose.").
   - Cozy closer: "Add a <comfort item>, a <tool>, and a <cute animal> who <funny habit>."
   - "Congratulations, you have built a <thing>."
10. **Titles:** "How a <Humble Thing> Becomes a <Impressive Thing> + emoji". Examples: "How a Hole on a Beach Becomes a Tsunami Tower 🌊", "How a Well Becomes a Secret Bunker", "How a Bookshelf Becomes a Secret Panic Room".
11. **Render recipe:** Three.js: a diorama block (BoxGeometry with layered soil materials on the sides), MeshToonMaterial or soft MeshStandardMaterial, a hemisphere + warm directional light with soft shadows, build steps as groups that scale/drop in on their cue (back.out ease), threats as simple animated meshes (a wave plane with a vertex sine, a dog shape sliding), and an orthographic-ish 3/4 camera (long lens).
12. **QA:** one diorama that grows step by step · every "But" has a visible threat · every fix is a visible new part with a name label · cozy closer + "Congratulations" line · 3.8-4.1 wps · satisfying pop on every build.

Lessons:
