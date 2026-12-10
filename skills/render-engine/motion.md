# Motion library: pro movement, not robotic movement

AI-made animation looks cheap mostly because of the motion: everything moves at constant speed, starts and stops dead, and every element uses the same easing. Use these presets (GSAP names). Pick per style and write the choice into `library/<style>/motion.md`.

| Move | Ease | Duration | Use for |
|---|---|---|---|
| Camera push-in (continuous) | `none` (linear) | the whole shot | Ken Burns on stills, slow dread |
| Camera settle after a cut | `power3.out` | 0.25-0.4 s | snap zoom 1.08 to 1.0 on a cut |
| Element enters | `expo.out` | 0.5-0.9 s | text, cards, objects arriving |
| Element exits | `power2.in` | 0.25-0.35 s | leaving fast, never fades slowly |
| Pop / build step | `back.out(1.7)` | 0.3-0.45 s | items dropping in, icons, labels |
| Heavy thing lands | `bounce.out` or `power4.in` + 2-frame shake | 0.4 s | boxes, walls, impacts |
| Character limb / head | `sine.inOut` | 0.4-0.8 s | natural organic motion, idle sway |
| Mechanical part | `none` (linear) or `steps(n)` | loop | gears, pistons, ticking counters |
| Bar or line grows | `power2.out` | 0.6-1.0 s | charts, progress, trajectories |
| Whip between scenes | `expo.inOut` | 0.3 s | chapter changes only |

## Rules
1. **Overlap:** start the next element 0.1-0.2 s before the previous one finishes (`"<0.15"` in GSAP). Never wait for a full stop.
2. **Follow-through:** a moving object overshoots a little and settles (back.out), unless it's heavy.
3. **Anticipation:** a character moves 5-10% the opposite way before a big action (a small dip before a jump).
4. **Arcs:** natural things move on curves, not straight lines. Use a small y offset in the middle of x moves.
5. **Stagger:** groups never appear all at once; stagger 0.04-0.08 s.
6. **Hold:** every important frame holds at least 0.4 s so the eye can read it.
7. **Limited animation is a style choice:** for cel/2D styles, swap key poses at 8-12 fps (`Math.floor(t*10)`) instead of smooth tweening limbs.
8. **Camera never stops dead:** keep a very slow drift (about 1-3% scale per shot) even in "static" shots.
