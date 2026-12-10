# PIXEL preset (pixel-art 3D engineering explainer)
TARGETS: shot=1.5 wps=0 aspect=9:16
Measured Dec 2026 (car engine short): 19 s, no voice, cuts on a 120 BPM chiptune beat. Viral examples: Instagram @engineeredwithin1 (reels at 5.6M and 2.2M).

1. **Format:** 1080x1920, 30 fps. 15-20 s. Built to loop.
2. **Look:**
   - Orthographic / isometric voxel-pixel 3D, flat shading, thick dark pixel outlines.
   - A deep purple/indigo gradient background; the machine in orange/red with yellow accents.
   - Each stage colour-coded (blue, green, orange, purple particles).
3. **Objects:** a cutaway cross-section of one machine, with linked moving parts (pistons, gears, valves) and particles for gas or fluid.
4. **Type:** a monospace pixel font (Press Start 2P or VT323, free Google Fonts), white with a black shadow.
   - Top HUD bar (e.g. "SLOW-MO 1/168", "32.1 RPM").
   - A dial bottom-right.
   - Numbered steps ("1 SUCK", "2 SQUEEZE", "3 BANG!", "4 BLOW").
5. **Motion/camera:** orthographic; a macro single-unit view, then a zoom out to the full system. The speed ramps up over the video, with a "FLOOR IT!" climax.
6. **Shots:** 1-3 s, every cut on a beat (at 120 BPM one beat = 0.5 s, one bar = 2 s).
7. **Captions:** none; the HUD and step labels do the explaining.
8. **Audio:** no voice. Upbeat chiptune at about 120 BPM, plus retro click/pop/bang SFX on each step.
9. **Script formula:**
   - 0-1 s: a title question + a crazy number ("HOW DOES A CAR ENGINE WORK? 180 BANGS A SECOND").
   - Slow-mo single unit.
   - 4 numbered steps, 1 s each.
   - Zoom out to the full system.
   - Speed ramp with a climbing counter.
   - Climax word.
   - Back to the opening shot, so it loops.
10. **Titles:** "How Does a <Machine> Work? #engineering" / "How <Thing> Actually Works (Pixel Animation)".
11. **Render recipe:** Three.js OrthographicCamera, MeshToonMaterial or flat colours, `renderer.setPixelRatio(0.25)` with CSS `image-rendering: pixelated`, HTML HUD on top, a beat grid driving every cut (`beat = 60/BPM`).
12. **QA:** pixel look crisp, not blurry · every cut on a beat · 4 numbered steps · counter climbs · loops cleanly to frame 0 · pixel font HUD readable.

Lessons:
