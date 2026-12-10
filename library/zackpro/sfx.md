# ZACKPRO Forged Sound Recipes (`forge.mjs`)

- **Sonic ceiling:** target master `-10.2 LUFS` (`-16.6..-5.7`), SFX centroid median `1520 Hz` (never >`3086 Hz`), density `6–11 events / 10 s`, SFX level vs voice `-2..+2 dB`, bed `-29 dB` vs voice.
- **Repeated actions:** always pass `--variants 3` so consecutive clicks/steps vary naturally.
- **Starter recipes:**
  - `contact_metal`: `knock --material metal --size 0.3 --hard 0.7 --distance 0.25`
  - `ratchet_click`: `snap --size 0.18 --hard 0.85 --bright 0.65 --distance 0.2`
  - `pawl_ring`: `ring --material metal --size 0.14 --hard 0.8 --bright 0.55 --dur 0.22 --distance 0.2`
  - `spring_creak`: `creak --size 0.28 --hard 0.6 --dur 0.28 --distance 0.25`
  - `slip_whoosh`: `whoosh --dir -1 --size 0.35 --bright 0.45 --dur 0.32 --distance 0.25`
  - `label_tick`: `snap --size 0.1 --hard 0.4 --bright 0.4 --dur 0.1`
  - `studio_bed`: `wind --energy 0.25 --bright 0.05 --dur 12 --distance 0.5`
