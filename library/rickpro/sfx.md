# RICKPRO Forged Sound Recipes (`forge.mjs`)

- **Sonic ceiling:** target master `-14.0 LUFS` (`-15.9..-13.7`), SFX density `5–9 events / 10 s` (median `6.3/10 s`), SFX level vs voice `+0.3..+3.8 dB` (median `+2.01 dB`), SFX centroid median `1009 Hz` (`454..2265 Hz` band — warm cartoon foley, never shrill), attack median `48 ms`, bed `-28.8 dB` below voice (`-32.7..-25.0 dB`, low/low-mid weighted `<1 kHz`).
- **Important tuning note:** Keep `whoosh` `bright <= 0.25` and `size >= 0.45` (or build a low-pass swept noise spec) so transitions sit near `600–1300 Hz` instead of `3.2 kHz`. Always use `--variants 3` for repeated steps/clicks.
- **Starter recipes:**
  - `wood_knock`: `knock --material wood --size 0.3 --hard 0.55 --bright 0.3 --distance 0.25`
  - `metal_clank`: `knock --material metal --size 0.35 --hard 0.65 --bright 0.35 --distance 0.25`
  - `buckle_snap`: `impact --size 0.72 --hard 0.75 --bright 0.3 --material stone --distance 0.35`
  - `metal_grind`: `scrape --material metal --size 0.35 --hard 0.55 --bright 0.4 --rate 11 --dur 0.35 --distance 0.25`
  - `whip_whoosh`: `whoosh --dir 1 --size 0.5 --bright 0.18 --dur 0.28 --distance 0.25`
  - `reveal_swell`: `riser --size 0.45 --bright 0.25 --dur 0.4 --distance 0.3`
  - `ui_pop`: `snap --size 0.16 --hard 0.45 --bright 0.35 --dur 0.12 --distance 0.15`
  - `ambient_bed`: `wind --energy 0.28 --bright 0.04 --dur 12 --distance 0.55` (or `music.mjs whimsy` low-passed < 900 Hz at `-28 dB` vs voice)
