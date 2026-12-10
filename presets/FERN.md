# FERN preset (cinematic 3D mannequin documentary)
TARGETS: shot=2.6 wps=2.5 aspect=16:9
MODE: CODE (template/fern3d.html: glossy mannequins, wireframe build-in, grid map, letterbox) or HYBRID (photoreal mannequin stills from the image tool, edited in template/hybrid.html). Ask the user which look; default HYBRID if the refs look photoreal, CODE if they look like a stylized render.
Studied Dec 2026 from 2 "Fern-style 3D documentary" edit breakdowns (the photoreal mannequin look most copies use) and the Fern chapter of the 530K Antigravity tutorial (the stylized code look). Pace from "Mapping the Trump Shooting": 2.47 words/sec.

## What makes it Fern (both looks)
- **Faceless mannequin people:** smooth glossy white heads, no eyes/nose/mouth, real clothes (police uniforms, hoodies, pajamas, orange jumpsuits, suits).
- **Dark cinematic light:** moonlight blue, hard sunbeams through barred windows, single ceiling bulbs, red-blue police lights in smoke, monitor glow, wet reflective floors, haze, shallow focus.
- **Wide letterbox frame** (2.39:1 bars), fine grain, heavy vignette.
- **Reconstruction moves:** sets build in from glowing wireframe lines, then turn solid; slow orbits and dollies; macro inserts of hands and objects; frozen-moment orbits.
- **Graphics:** red perspective-grid map cards with glitch titles and red labels on pins; dashed routes; blueprints with red stamps; a CCTV frame with a running clock; an archive photo in a frame with years.
- **Type:** big white words in 2 sizes ("Some" small over a huge "Nights") or gold serif titles for places and numbers ("AOMORI PRISON", "47 SECONDS"); red typewriter lines for key facts.

1. **Format:** 1920x1080 (letterboxed), 24-30 fps. Demo 15-20 s.
2. **Grades:** teal-green tension, warm amber memory/day, deep blue night, red alarm.
3. **Shot grammar:** wide establishing with wireframe build-in → map/grid card → over-the-shoulder mannequin → macro insert (hands, object) → CCTV angle → slow push-in on the key object → title card. About 2.6 s average, the camera move is the edit, no fast cuts (one glitch cut on map cards).
4. **Captions:** none, or the 2-size kinetic words (`captions: 'fern'` in hybrid.html: the longest word of each pair is the big one).
5. **Audio:** calm serious narrator (Kokoro bm_george, 2.5 wps), `music.mjs tension` (low drone + heartbeat), deep hits on titles, typewriter ticks, whooshes on big moves, a glitch zap on map cards.
6. **Script formula:** date + place + action ("It's the 26th of December, 1900...") → set the scene with distances → the event step by step with times → careful open questions. True and checkable. Escapes, heists, disappearances, disasters; no recent violence or politics in demos.
7. **Titles:** "Mapping the <Event>" / "How <Event> Really Happened" / "The <People> Who <Did Something Impossible>".

## CODE look: template/fern3d.html (tested Dec 2026)
- Free assets: `assets.mjs hdri quarry_01`, `assets.mjs three Xbot` (the mannequin), a wood texture. Mannequin material: MeshPhysicalMaterial white, roughness .16, clearcoat 1 (the glossy chrome-white look).
- Built in: letterbox, red grid map card + RGB glitch title + red labels pinned to 3D points, wireframe build-in (edge lines on a second canvas, a clipping plane sweeps them in, then the solid render fades in), over-the-shoulder mannequin shot, fog, volumetric window beam, gold serif title, red typewriter line.
- Replace the sets (island, ship, room) with your story's places, keep the tricks.

## HYBRID look: image prompt lock (paste in EVERY prompt, then add the shot)
> Cinematic photoreal 3D render, Unreal Engine 5 quality, film still, 2.39:1 framing, faceless mannequin person with a smooth glossy white head (no eyes, no nose, no mouth) wearing <clothes>, <place>, <light: cold teal moonlight / warm amber sunbeams through barred windows / red and blue police lights in smoke>, volumetric haze, wet reflective floor, shallow depth of field, subtle film grain, no text, no logos.
Then in hybrid.html: `transition: 'fade'`, `transDur: 0.6`, `letterbox: 0.12`, slow push/pull moves (amount 0.04-0.06), `captions: 'fern'` or titles, `cctv: [[a, b, '1900-12-26 12:00:00']]` on one shot, gold titles and red typewriter lines from `titles`.
If the image tool accepts reference images, attach 1-2 frames from refs/fern as STYLE reference ("match the lighting, mannequin look and grade; new scene").

12. **QA:** mannequins faceless and glossy · letterbox · build-in or slow camera on establishing shots · titles never clipped (gradient text needs bottom padding) · darkest shot still readable (QA flags near-black as black frames) · calm 2.4-2.6 wps · labels never on top of a title.

Lessons:
- Dec 2026: the first Fern demo (plain grey shapes, no mannequin, no build-in) was "nowhere near Fern". The look needs mannequins, the wireframe build-in, the letterbox, map cards and cinematic light.
- Dec 2026: `group.add(light).position.set(...)` moved the whole group (add returns the parent). Create, position, then add.
- Dec 2026: FogExp2 density 0.01 hid an island 220 units away; keep density × distance under ~1.2.
- Dec 2026: a map label pinned to a 3D point landed on the title; check label vs title overlap in the stills.
