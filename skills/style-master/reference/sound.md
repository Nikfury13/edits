# Sound reference (read in A3 and B5)

## Roles (what a sound is FOR). Learn the role from the reference, then fill it with the new topic's own physics.
| Role | Meaning | Typical timing |
|---|---|---|
| contact | two things touch or hit | on the contact frame |
| motion | something moves through air or along a surface | starts 40-120 ms early, follows the move |
| state-change | snap, tear, crack, pop, release, click-into-place | on the frame it changes |
| flow | liquid, air, sand, thread, smoke moving continuously | spans the action |
| tension | load building: creak, stretch, riser | builds up to the state-change |
| reveal | the result lands: ding, shimmer, soft boom | on the reveal frame |
| transition | between beats | across the cut, peak on it |
| label | tiny tick/pop when a caption or arrow appears | on appearance, very quiet |
| bed | always-on air/room/music | whole video, ducked under the voice |

A reference "shocking sound" is a ROLE (a hard state-change or reveal accent). In a new video about wind, the same role is filled by something wind-physical: a gust peak (riser + low swell + a branch snap), not a copy of the shock.

## Physical event -> forge recipe (starting points; adjust knobs by size, speed, material)
| Physical event | archetype | knobs |
|---|---|---|
| wind, air flow, breath | `wind` (bed) / `whoosh` | energy = strength, bright = whistle |
| object swung/thrown past | `whoosh` | dir 1 approach, -1 leaving; size = length |
| hard object lands | `impact` + `knock` | size = weight, hard = bite, material |
| block/object set down | `knock` | material wood/plastic/stone, size |
| sliding, dragging, rubbing | `scrape` | hard = rough, rate = grit |
| rope/strap/rubber under load | `creak` (+ `riser` for build-up) | size, hard = squeal |
| thread/cloth/paper/sack moving | `rustle` / `tear` | hard = crisp |
| metal tool, scissors, clink | `ring` metal + `snap` | size small, hard high |
| glass, ceramic | `ring` glass/ceramic | size |
| mud, flesh, slime, wet release | `squelch` + `suction` | wet, size = depth |
| liquid pour, splash, drop | `pour` / `splash` / `drip` | wet, size |
| sand, grain, gravel, plastic bits | `pour` (wet 0) / `crackle` | size |
| engine, machine, distant thunder | `rumble` | rate = pulses/s, size |
| fire, ice cracking, static | `crackle` | energy |
| electric, UI energy, sci-fi | `zap` / `sparkle` | rate, bright |
| positive result / reveal | `sparkle` or soft `impact` + `ring` | bright |
| heartbeat, pulse | `heartbeat` | rate |
| caption/arrow appears | `snap` (size 0.1, hard 0.4, -20 dB) | - |
Anything not here: describe it in physics (excitation, resonance, material, motion, medium) and build it with `forge.mjs spec`, layering noise / oscillator / modal / grains.

## Knobs (all 0..1 unless noted)
size (bigger = lower, longer) · hard (brighter attack, more transient) · bright · wet (sloppy, liquid) · energy · distance (more = longer reverb, darker) · material (metal, glass, ceramic, wood, plastic, stone, rubber, bone) · dir (-1..1) · rate (Hz or pulses per second) · dur (s) · seed · `--variants N`.

## Premium checklist (every video)
1. Every visible physical change has a sound; no sound without a visible cause.
2. Hero sounds have 3 parts: transient, body, tail. Recipes do this; do not strip layers.
3. No repeat is identical: variants + seeds.
4. A bed runs under everything, quiet (match the DNA's bed level against the voice), ducked under the voice.
5. Brightness ceiling: do not exceed the DNA's SFX centroid band; shrill sounds tire the ear.
6. Level order: hero > accent > label; all inside the DNA band against the voice.
7. Sync to the frame of contact; whooshes lead.
8. Room: all sounds in one scene share a similar `distance` (same room).
9. Clean ends: no clicks (forge fades handle this); no clipping (`forge.mjs audit`).
10. Stereo: motion sounds may pan with the object; beds are wide; hits are centred.

## Reading `hear.mjs` output
`attackMs` < 15 hard transient; 15-60 soft contact; > 100 swell. `decay20` is the tail length. `centroid` is brightness. `flatness` near 0 is tonal (ring, tone), near 1 is noise. `modRate` > 0 means wobble/scrape/rattle at that rate. `levelVsVoiceDb` is the level against the voice median (0 = as loud as the voice). `bands` shares: lo <250 Hz, lm 250-1k, mid 1-4k, hi 4-10k, air >10k. The `guess` is a hint from rules, not a truth.
