# KINETIC preset (3D military / engineering explainer Shorts)
TARGETS: shot=2.0 wps=3.0 aspect=9:16
Measured Dec 2026 from Kinetic Studios (72.8K subs, channel started Oct 21 2026, median 2.4M per short; top: "Incredible Swedish Engineering of the Archer Artillery" 20M, "Why Each Paris Gun Shell Got Bigger and Bigger" 17M, "Why This Plane Drags a 5-Mile Wire Behind It" 11M): 75 s, 2.9-3.0 words/sec.

1. **Format:** 1080x1920, 30 fps. Demo 15 s, full 60-80 s.
2. **Look:** clean 3D models of vehicles, weapons and machines, realistic but stylised (no gore, no people hurt on screen). Neutral sky or studio gradient background, strong key light, metallic materials, cutaways and x-ray views to show the mechanism, trajectory arcs as glowing lines. (Style Cloner: confirm the exact palette and lighting from the refs.)
3. **Objects:** one hero machine per video, shown whole, then cut open, then in action. Simple terrain or ocean for context.
4. **Type:** bold sans labels for numbers ("155 mm", "70°", "12 km"), short and few.
5. **Motion/camera:** slow orbit around the hero machine, a push into the mechanism, a tracking shot following a shell or plane, wide shots for trajectories. Slow motion for firing moments.
6. **Shots:** about 2 s. Hero reveal, cutaway, action, diagram, payoff.
7. **Captions:** word chunks, bold white, numbers highlighted.
8. **Audio:** confident male narrator (Kokoro am_michael, 3.0 wps). Cinematic percussion bed. Mechanical clunks, firing booms (soft), whooshes on fly-bys.
9. **Script formula (measured):**
   - Hook = an impossible-sounding fact ("These six shells are all about to hit the exact same enemy at the exact same moment.").
   - A wrong guess the viewer would make: "So they were fired by six guns, right? Wrong. They were fired by just one."
   - "This is the <name>", plus one line of what it is.
   - "So how does it...?" then the mechanism in 3-5 concrete steps with numbers.
   - A limit or twist ("But the gun can only fire about nine shells a minute...").
   - "So why is this useful?" and the payoff line that lands hard.
10. **Titles:** "Why This <Machine> <Strange Behaviour>" / "Incredible Engineering of <Machine>" / "The <Machine> So <Big/Fast> It <Consequence>".
11. **Render recipe:** Three.js: build the hero machine from primitives (boxes, cylinders, lathe shapes), MeshStandardMaterial with metalness 0.6-0.8, an HDRI from polyhaven.com (CC0) for reflections, a dashed or glowing tube for trajectories, and a clipping plane for the cutaway view.
12. **QA:** hero machine readable in silhouette · mechanism shown, not just described · numbers on screen match the narration · the "Right? Wrong." beat present · payoff line at the end · 3.0 wps.

Lessons:
