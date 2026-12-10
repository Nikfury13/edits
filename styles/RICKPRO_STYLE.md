# RICKPRO Style File

`MODE: HYBRID` (HYBRID-CAST method: **EMPTY stylized 3D cartoon set stills** per shot + **2D cartoon cast drawn in code** via `skills/render-engine/template/characters.js` from `library/rickpro/cast.json`, composited and animated with camera moves, whip/dissolve transitions, and captions inside `skills/render-engine/template/hybrid.html`).

---

## WHAT WINS (from `refs/rickpro/research/Cartoon_Shorts_Research.pdf` — 31 Shorts, 299.9M views)

Production is the floor (constants across hits and flops); **premise, first sentence, title, length, and pivot decide the ceiling**. Where our 20-video `dna.mjs` measurements and the 31-short PDF agree, both are locked; where they differ, we **keep our measured look/sound numbers** (`dna.mjs` / 1080p stills) and **adopt the PDF's hit-vs-flop content & framing rules**:

- **Concept Gate (reject any idea that fails):**
  1. **True documented event, law, invention, experiment, scam, or trick** (keep verified source URL in `SOURCES.md`).
  2. **One person does one strange physical act with a specific object** (sayable in `<= 20 words`).
  3. **Hidden reason fits in `<= 2 sentences`** without jargon (one clear mechanism).
  4. **One single payoff image** where the hidden reason lands visually.
  5. **Not already told by the reference channel** (check `refs/rickpro/`).
  - **Reject:** fiction, `"what if"` / hypotheticals, legends, second-person `"you"` premises, nature warnings without an act/mechanism, and textbook body/biology explainers.
- **Script (`55–66 s`, `200–245 words` at `~3.7 words/s`):**
  - Speech starts at **`0.00 s`** (zero dead air at start; internal pauses `>0.25 s` total `<1 s`).
  - **Sentence 1:** third-person past-tense concrete act with the specific object (`<= 20 words`, `~12 words` [`11–13`] in the first `3 s`). Never open with a question (`"How do X work?"`) or `"You just..."`.
  - **Sentence 2:** doubt or mockery (`"The whole court burst out laughing."`).
  - **`"You see,"` pivot:** appears **once or twice** — right after the hook (`3–15%` of words) and/or just before the reveal (`64–90%`).
  - **Beats by % of runtime:** `hook 0–5%` · `doubt 5–12%` · `stakes 12–30%` · `escalation 30–60%` · `turn 60–70%` · `reveal 70–92%` · `payoff 92–99%`.
  - Include **`1–5` concrete numbers** (`82 holes`, `1 inch`, `15 minutes`).
  - **Ending:** last spoken word is the payoff noun/verb, followed by **`0.5–0.95 s` (`~0.6 s`) of picture**, then hard stop. **No call to action, no subscribe outro, not a seamless loop.**
- **Title (`4–7 words`, Title Case, no `?`, no emoji):**
  - **Pattern A:** `"The <Object> That <Verb> <Thing>"`
  - **Pattern B:** `"Why <Group> <Did Odd Thing>"`
  - **Banned:** `"Science Behind"`, `"Actually Work"`, `"Hates You"`, `"Every..."`, `"Would You"`, `"What If"`.
- **Picture:**
  - New framing every **`1.85–2.4 s`** (`25–30` per minute, PDF median `2.1 s`, **longest hold `<= 6 s`**).
  - Mostly smooth **glides (`18–40` frames)** and **`6–8-frame` dissolves/whips**, hard cuts only on big jumps; camera **never frozen over `12 frames`** (`0.4 s`, holds creep `0.15–0.35%` per frame).
  - **At least `6` distinct lit settings** (`5–13` per short).
  - **Light arc:** `day / warm interior` (setup) -> `sunset or storm` (turn) -> `night or warm lamp interior` (explanation). **No pure black** outside ink lines (`luma >= 5%`); **shadows blue/violet**, never muddy brown/grey.
  - **HSV colour targets:** brightness **`130–170`** (median `152`), saturation **`95–130`** (median `109`).
  - **Depth of field** on close/medium shots (`~1/3` of shots); distance fog takes horizon sky colour.
  - **Story text** painted onto objects in the 3D world (`signs`, `crates`, `letters`), **never floating** HUD text.
- **Frame 0 = the Shorts thumbnail:** Main character (**Gus**) mid-act, key object large, threat/setting readable, and the first caption word visible.
- **Sound:** **`-14 LUFS`** integrated (`-15..-14`), loudness range **max `3 LU`** (`~2.3 LU`), true peak about **`-2 dBTP`** (`<= -1 dBTP`); music bed swells at the turn/reveal.
- **Identity:** **The same signature cast design in every video (Gus)** (`library/rickpro/cast.json`) so viewers immediately recognise the channel.

---

## 1. Identity and Pace
- **Family verdict:** All 20 reference videos in `refs/rickpro/` belong to **one unified style family** (`rickpro`): punchy, fast-cut 9:16 vertical 2D-on-3D true-story Shorts (`1080x1920`, `30 fps`, winning runtime **`55–66 s`**, median `59.6 s`).
- **Pace mode:** **Cut-based**. *Measured comparison:* `measure.mjs` on 20 refs detected `28.6 cuts/min` (mean `2.14 s`, median `1.8 s`) while the PDF's `tools/cuts.py` on 31 shorts measured `24.3 framings/min` (median `2.1 s`, IQR `1.85–2.4 s`, longest `<= 6 s`). Aim for **`25–30` framing changes/min (`1.85–2.4 s`, target `2.1 s`, max hold `6 s`)**.
- **Caption rhythm:** Rapid `1–2 word` white outlined captions swapping every **`0.47 s`** (`0.4–0.5 s` median chunk cadence), locked to word timestamps starting at `0.00 s`.

## 2. Look and Complexity Budget
- **Measured visual bands (`RICKPRO_DNA.json`, 20 refs — kept as visual baseline):**
  - **Visual complexity index:** `58.75 .. 85.40` (refs median **76.34**, min `62.56`, max `81.59`).
  - **Edge density:** `0.192 .. 0.534` (refs median **0.354** — crisp ink edges + architectural/foliage detail).
  - **Colourfulness:** `0.298 .. 1.006` (refs median **0.725**; PDF HSV brightness `130–170` [median `152`], saturation `95–130` [median `109`]).
  - **Overlay accent coverage:** `0 .. 0.181` (refs median **0.027**).
  - **Depth-of-field ratio:** `1.648 .. 4.148` (refs median **2.592** — sharp subject, soft background on close/medium shots).
  - **Picture change per second:** `0.220 .. 0.484` (refs median **0.378**).
- **2D-on-3D Look Rules (exact):**
  1. **Empty 3D cartoon world stills:** Detailed cel-shaded / stylized 3D environments with dark ink outlines on geometry edges, painted textures (wood, brick, gravel, stone), bloom on lamps/sun/moon, fog matching horizon colour, **no pure black** (`luma >= 5%` outside ink lines), and **blue/violet shadows**. **AI set images must be 100% empty of people, stick figures, floating text, and watermarks.**
  2. **2D cartoon cast (`characters.js`):** Composited cleanly in code (`#chars` SVG layer) over the 3D set, scaled dynamically with the shot's camera push/pull (`focus`) and grounded with an elliptical contact shadow (`rgba(0,0,0,0.28)`).
  3. **In-world props & signs:** Any story labels (`"HOT SHOT"`, `"P-618"`, `"FOR SALE"`) are painted onto 3D surfaces/2D inserts (clocks, cheques, notes), never floating over the frame.
  4. **Film polish:** Subtle grain (`0.04–0.05`) and soft radial edge vignette (`0.25–0.32`, never crushing corners to pure black).

## 3. Camera Grammar
- **Vocabulary (pooled across 20 refs):** `push-in` (300x, 587.9 s), `pull-out` (165x, 206.2 s), `roll-ccw` (55x, 63.9 s), `roll-cw` (35x, 35.4 s), `pan-left` (28x), `pan-right` (23x), `tilt-up` (15x), `tilt-down` (11x).
- **Measured camera targets (`RICKPRO_DNA.json` — kept):**
  - **Moves per min:** `13.32 .. 41.80` (refs median **32.5 / min**; band `7.62..47.50`).
  - **Moving share:** `0.65 .. 0.93` (refs median **0.81**; never frozen `>12 frames` / `0.4 s`; holds creep `0.15–0.35%` per frame).
  - **Median move length:** `0.93 .. 2.53 s` (refs median **1.20 s**; glides `18–40` frames).
  - **Fast zoom speed p90:** `31.77 .. 88.09 %/s` (refs median **60.94 %/s**).
  - **Handheld shake / drift:** `shakeRms` `3.05 .. 13.54` (refs median **8.43**; `driftInHolds ~1.2–1.7 %/s`).
- **Framing & Lens Habits:** Wide lens near `0.8x` character height; hook opens mid-act on frame 0 with key object large and threat visible; use one-point-perspective corridors, top-down reveals, and internal cutaways (`inside the object`) for the `70–92%` reveal beat; rotate `wide -> medium -> close -> ECU -> wide`.

## 4. Sonic Signature & Cause Table
- **Measured sonic signature (`RICKPRO_DNA.json` + PDF loudness constraints):**
  - **Master loudness:** **`-14.0 LUFS`** median (`-15.0 .. -14.0 LUFS` tight target; **LRA `<= 3.0 LU`** [PDF median `2.3 LU`]; **true peak `~ -2.0 dBTP`**, `<= -1.0 dBTP`).
  - **SFX density:** `6.3 events / 10 s` median (`4.5 .. 9.57 / 10 s`; band `3.49 .. 10.58 / 10 s`).
  - **SFX level vs voice:** `+2.01 dB` median (`+0.33 .. +3.84 dB`; band `0 .. +4.54 dB`). Hero impacts/reveals pop on exact spoken words (`0 to +4 dB`), UI/motion accents sit `-2 to -8 dB`.
  - **SFX centroid (brightness):** `1009 Hz` median (`713 .. 2006 Hz`; band `454 .. 2265 Hz` — warm cartoon foley, never shrill).
  - **SFX attack & decay:** median attack `48 ms` (`24 .. 72 ms`), dry decay-20dB `0.10–0.15 s`.
  - **Bed:** smooth low-passed ambient/tension music pad at **`-28.81 dB` below voice** (`-32.7 .. -25.0 dB`, `<1 kHz` weighted), **swelling noticeably at the turn/reveal (`60–92%`)**. Avoid percussive loops that double-count as SFX transients.
- **Cause table (all sounds forged fresh via `forge.mjs`, never copied; see `refs/rickpro/dna/sound_map.md`):**
  | Visual event | Role | Forged archetype + typical knobs |
  |---|---|---|
  | Heavy collision, buckle snap, explosion, gate slam | `contact` / `reveal` | `impact` (`size=0.6..0.9`, `hard=0.65..0.85`, `bright=0.25..0.4`, `distance=0.35`) |
  | Footstep, crate drop, wood/metal tool tap, latch | `contact` | `knock` (`material=wood|metal|stone`, `size=0.2..0.4`, `hard=0.45..0.7`, `bright=0.3`) |
  | Metal strain, grinding, sliding beam, writing/scratch | `tension` / `motion` | `scrape` (`material=metal|wood`, `hard=0.5..0.65`, `bright=0.35..0.45`, `rate=9..14`) |
  | Whip/dissolve transition (`6–8 frames`), thrown object | `transition` / `motion` | `whoosh` (`dir=-1..1`, `size=0.45..0.6`, `bright=0.14..0.22`, `dur=0.25..0.35`) |
  | Paper note, tape rip, fabric/sack rustle | `motion` / `label` | `tear` / `rustle` (`hard=0.55`, `bright=0.45`) |
  | Trigger click, pin release, spring/stopwatch pop | `state-change` | `snap` (`size=0.14..0.2`, `hard=0.5..0.75`, `bright=0.35`) + `ring` (`size=0.14`) |
  | Sparks, fuse hiss, hot metal sizzle | `flow` / `state-change` | `crackle` (`energy=0.55`, `bright=0.45`, `dur=0.28`) |
  | Turn/reveal swell, escalation step | `reveal` | `riser` (`size=0.45`, `bright=0.25`, `dur=0.40`) + soft `impact` |
  | Background music pad (with reveal swell) | `bed` | Smooth low-passed synth/ambient pad (`<900 Hz`) at `-28 dB` vs voice |

## 5. Voice Persona
- **Measured narrator DNA (20 refs, `voice.md`):**
  - Median pitch `196 Hz` (`179–209 Hz`, `p10 131 Hz`, `p90 293 Hz`), **expressive pitch range `13.99 semitones`** (`12.74–14.55 st`), spectral centroid `559 Hz`.
  - Articulation rate **`5.14 syll/s`** (`4.78–5.44 syll/s`; PDF word-timed caption rate **`3.71 wps`**, `IQR 3.60–3.81 wps`), `83%` speech share, **speech starts at `0.00 s`**, total internal pauses `>0.25 s` `< 1 s`, confident falling phrase endings on the payoff word (`0.5–0.95 s` picture tail).
- **Chosen Kokoro voice (ranked via `voice-audition.mjs` + `voice-dna.mjs --rank`):**
  - **Primary selected voice:** **`af_sarah`** (**Rank #1**, distance **`1.00`**, `f0 186 Hz`, `range 10.13 st`, `centroid 588 Hz`, `artic 4.64 syll/s`).
  - **Male alternative (Rank #3):** **`am_fenrir`** (distance **`1.88`**, `f0 139 Hz`, **`range 13.10 st`**).
  - **Delivery rules:** Run `tts.mjs` with `--wps 3.7 --polish 1` (`VA = 0.00` in `hybrid.html` and `--voice-at 0` in `autocue.mjs` so speech starts on frame 0), put dialogue in quotes spoken by the narrator, spell numbers as spoken (`"eighty-two"`, `"one inch"`), and suggest `voice-import.mjs` once if the user wants human-recorded `14 st` delivery at `3.7 wps`.

## 6. Script DNA
- **Hook (`0–5%` / `0–3 s`, `~12 words`):** Start speech at **`0.00 s`** on **Sentence 1** (`<= 20 words`, third-person past tense) describing a real person doing one strange physical act with a specific object (plus optional ticking threat). **Never** open with `"How do..."`, `"What if..."`, or `"You just..."`.
- **Doubt / Mockery (`5–12%`):** Sentence 2 shows people laughing, doubting, or dismissing the act.
- **Stakes & `"You see,"` Pivot (`12–30%`):** Drop `"You see,"` right after the hook (`3–15%` of words) and/or before the reveal (`64–90%`), then explain the stakes/backstory in 1–2 short sentences with `1–5` concrete numbers.
- **Escalation (`30–60%`) & Turn (`60–70%`):** Rival or authority wins at first, time passes (`"Weeks later..."`), then a crisis or unexpected trigger flips the situation.
- **Reveal (`70–92%`):** Show the 1-mechanism `"how it works"` explanation in `<= 2` jargon-free sentences inside a new lit setting / cutaway.
- **Payoff & Stop (`92–99%`):** Last spoken word is the payoff noun/verb -> hold **`0.5–0.95 s` (`0.6 s` median)** of payoff picture -> **hard stop**. Zero outro, zero CTA, not a loop.

## FORMATS: True-Story Variants (All Must Pass the Concept Gate)
Every format below strictly follows **"one real person, one strange physical act with a specific object, hidden reason"** (`55–66 s`, `200–245 words @ 3.7 wps`, `speechStart = 0.00 s`, `>= 6` distinct lit settings, Gus in cast):

1. **Historical Invention / Engineering Trick** *(e.g., seismoscope jar, railroad gap, storm oil, grave bell, clothoid coaster, rocket cart)*
   - `0–5%` Hook: Person performs bizarre physical modification/act on a real device/object (threat visible).
   - `5–12%` Doubt: Court, rivals, or crew laugh/dismiss it.
   - `12–30%` Stakes (`"You see,"` #1): Why standard designs fail catastrophically.
   - `30–60%` Escalation: Builder deploys or tests the odd object; skeptics push back / time passes.
   - `60–70%` Turn: Storm, quake, or high-speed test hits (lighting shifts to sunset/storm).
   - `70–92%` Reveal (`"You see,"` #2): Internal/close cutaway (`<= 2` sentences) shows the exact physical mechanism.
   - `92–99%` Payoff: Last word lands on the winning consequence + `0.6 s` picture hold.
2. **Odd Law / Workplace or System Loophole** *(e.g., Japan "fire employee" room, pachinko prize window)*
   - `0–5%` Hook: Official/owner builds or enforces an absurd physical setup (empty room button / tiny exterior window).
   - `5–12%` Doubt: Workers/outsiders think it's a joke or illegal.
   - `12–30%` Stakes (`"You see,"` #1): The strict documented law that blocks normal action.
   - `30–60%` Escalation: Victims/customers go through the daily routine until pressure mounts.
   - `60–70%` Turn: The hidden twist hits (boredom breaks the worker / token passes through wall).
   - `70–92%` Reveal (`"You see,"` #2): Warm-lit diagram/corridor explains the legal/economic loophole in `<= 2` sentences.
   - `92–99%` Payoff: Final punchline word + `0.6 s` picture hold.
3. **Real Experiment / Mind-Science Trick** *(e.g., Baker-Miller pink prison cell, Edison steel-ball nap, second-draw reaction study — strictly a real person's documented act, never a textbook explainer)*
   - `0–5%` Hook: Real researcher/person performs strange physical ritual (painting cell P-618 pink / sleeping holding steel balls over pans).
   - `5–12%` Doubt: Guards, peers, or critics mock the odd ritual.
   - `12–30%` Stakes (`"You see,"` #1): The real problem they were trying to solve (`1–5` concrete numbers).
   - `30–60%` Escalation: Initial success spreads widely; time/stopwatch ticks on.
   - `60–70%` Turn: Unexpected threshold or sudden drop triggers the shift.
   - `70–92%` Reveal (`"You see,"` #2): Night/warm-lamp sensory cutaway reveals the 2-sentence cognitive/physical mechanism.
   - `92–99%` Payoff: Irony or practical payoff word + `0.6 s` picture hold.
4. **Real Crime / Scam / Heist Trick** *(e.g., furniture-moving burglar, lottery cashier scam, bank tunnel, mine salting, mirror horse race)*
   - `0–5%` Hook: Real culprit executes a weirdly tiny or pointless-looking physical act (nudging couch `1 inch`, trashing winning ticket).
   - `5–12%` Doubt: Victims or police laugh it off.
   - `12–30%` Stakes (`"You see,"` #1): Why the victim/target seemed protected or confused.
   - `30–60%` Escalation: Culprit repeats the act across weeks/months; investigators track patterns.
   - `60–70%` Turn: Trap/comparison or final sale exposes the culprit.
   - `70–92%` Reveal (`"You see,"` #2): Close-up/board breakdown reveals the hidden financial/scam mechanism.
   - `92–99%` Payoff: Motive/arrest word lands + `0.6 s` picture hold.

*(Dropped from `RICKPRO`: `"Levels of"` lists, hypotheticals/`"What if"`, legends, and textbook body/biology explainers — all failed the PDF's Concept Gate.)*

## 7. Captions and Overlays
- **Captions (`hybrid.html` `captions: 'rickpro'`):**
  - **Words per chunk:** `1–2 words` (`maxW = 2, maxC = 10`), swapping every **`~0.47 s`** (`beat=0.47`), hard swap on spoken words.
  - **Typography:** `Nunito` / `Arial Rounded MT Bold` / `Montserrat`, **weight `900`**, size **`~71 px`** at `1080` wide (`calc(var(--w) * 0.066)`), sentence-case/lowercase as spoken (keep punctuation, including the final word).
  - **Fill & Outline:** Pure white `#FFFFFF`, **thick black outline** (`-webkit-text-stroke: calc(var(--w) * 0.0055) #111`, `paint-order: stroke fill`), soft shadow (`0 3px 8px rgba(0,0,0,0.55)`), centered at **`70%` height (`capY=0.70`)**.
- **Story Text / Overlays:** Story labels (`"STORM OIL"`, `"P-618"`, `"S. HOLT 1840-1894"`) are **painted onto objects in the 3D world**, never floating HUD text.

## 8. Transitions
- **Primary:** Smooth **camera glides (`18–40` frames)** within a beat + **`6–8-frame` (`0.20–0.27 s`) dissolves or fast whip-pans (`0.17 s` / 5 frames)** on place changes.
- **Secondary (`cut`):** Hard cuts (`0 s`) **only on big jumps** (major spatial/time leaps).
- **Never** freeze a frame for `>12 frames` (`0.4 s`).

## 9. Cast and Props (Original Only — Never Copy)
- **Channel Signature Host (Appears in EVERY video):** **Gus** (`library/rickpro/cast.json` -> `signatureLead`), rendered with `template/characters.js`:
  - White round head (`#F8F7F3` / `#DCDAD3` soft shade), **bright ORANGE outline (`#FF6B00`, stroke-width 6.5)**, yellow hard hat (`#FACC15`) with **round sky-blue goggles (`#7DD3FC`)**, thick black brows, expressive deadpan/smug/shocked eyes, dark slate shirt (`#334155`) with cobalt blue overalls (`#2563EB`), thin black stick arms & legs (`stroke-width 6–6.5`).
- **Supporting Cast:** `2–5` named characters per short using `library/rickpro/cast.json` (`Victor`, `Lin`, `Milo`, `Mr. Mercer`, `Arthur`), keeping identical design across all shots. Never lip-sync; never copy reference characters, channel names, or logos.

## 10. Never-Do List
1. **Never** ship fiction, `"what if"` hypotheticals, legends, textbook body/biology explainers, or stories already done by `refs/rickpro/`.
2. **Never** open with a question, `"You just..."`, or floating titles/CTAs, and never build a seamless loop.
3. **Never** use banned title phrases (`"Science Behind"`, `"Actually Work"`, `"Hates You"`, `"Every..."`, `"Would You"`, `"What If"`), `?`, or emoji.
4. **Never** include people, stick figures, floating text, or logos inside the empty 3D AI set images (`HYBRID-CAST`), and never use pure black (`luma < 5%`) outside ink lines.
5. **Never** copy, sample, loop, or filter audio from `refs/rickpro/` — forge every SFX fresh via `forge.mjs`.
6. **Never** exceed `6 s` on one framing, freeze camera `>12 frames`, exceed `3.0 LU` loudness range, or clip above `-1.0 dBTP`.
7. **Never** ship a full video below `dna.mjs compare` score `85` or failing `qa.mjs`.

## 11. TARGETS Line & QA Settings
`TARGETS: shot=2.1 maxShot=6 beat=0.47 wps=3.7 capY=0.70 lufs=-14 lra=3 tp=-1 aspect=9:16`

*(QA & Pre-Publish Gate — checked by `qa.mjs` + script/title/look checks: Duration `55–66 s` · Words `200–245` at `3.6–3.8 wps` · `speech_start = 0.00 s` · `end_gap 0.5–0.95 s` · `cuts_per_min 20–30` [DNA median `28.6`, PDF `24.3`] · `median_shot 1.8–2.5 s` · `max_shot <= 6 s` · `>= 6` distinct lit settings + light arc · `LUFS -15..-14` · `LRA <= 3 LU` · `true peak <= -1 dBTP` · HSV `brightness 130–170`, `saturation 95–130` · `dna.mjs compare >= 85` · Concept Gate + Title Pattern pass.)*

*(Measured DNA bands from `styles/RICKPRO_DNA.json`: LUFS `-15.94..-13.66` · SFX/10s `3.49..10.58` · SFX vs voice `0..+4.54 dB` · SFX centroid `454..2265 Hz` · Bed vs voice `-32.7..-25.0 dB` · Moves/min `7.62..47.50` · Moving share `0.59..0.99` · Median move `0.61..2.85 s` · Zoom p90 `20.5..99.4 %/s` · Complexity `58.75..85.40` · Articulation `4.65..5.57 syll/s` · Pitch range `12.38..14.91 st`.)*

## 12. Lessons
- **A3 Calibration (2026-12-08):** `forge.mjs` default `whoosh` and `knock` can overshoot `2.3 kHz` (`~3.2 kHz`); keep `bright <= 0.25` and `size >= 0.45` (or custom low-pass specs) so `RICKPRO` transitions and foley stay warm near `~1009 Hz`.
- **Windows Tooling (2026-12-08):** `contactSheet` (`drawtext` without `fontfile`) fails on Windows; inspect extracted stills directly or generate tile sheets without `drawtext`. Launch Puppeteer Chrome commands (`render.mjs`, `autocue.mjs`, `qa.mjs`) outside the nested sandbox on Windows if Crashpad named-pipe fails.
- **A7 Self-Test (2026-12-08, `renders/rickpro_bridge_test/demo.mp4`, QA 13/13 PASS, DNA score 81/100):**
  - Keep `characters.js` arm poses positive outward (`point: [1.45, 0.15]`, `wave: [2.25, -0.45]`, `up: [2.45, -0.15]`) so arms never cross in front of the head; keep `hybrid.html` base scale `1 + amt * 1.15` so pan shots never expose black edges.
  - Set `captions: 'rickpro'` chunk cap `maxW=2, maxC=10` so captions swap every `~0.47–0.50 s` (`qa.mjs` Caption beat PASS).
  - Use a smooth non-percussive pad bed (with a reveal swell) rather than `music.mjs whimsy` plucks, so `hear.mjs` doesn't double-count music transients as extra SFX events and `voice-dna.mjs` cleanly detects speech pauses.
- **PDF Research Merge (2026-12-08):** Adopted 31-short views findings into `WHAT WINS` (`55–66 s`, `200–245` words @ `3.7 wps`, `speechStart = 0.00 s`, third-person act S1 + mockery S2 + `"You see,"` pivots + 7-beat `%` timeline, Concept Gate, Title patterns, `>= 6` lit settings + light arc, Frame 0 thumbnail, `LRA <= 3 LU`, `TP <= -1 dBTP`, `maxShot <= 6 s`, and dropped non-gate formats).
- **Phase B Production (`rickpro_mailed_children`, 2026-12-08, QA 15/15 PASS, DNA 96/100):**
  - Keep script wording near `~1.35` syllables/word and pass `--speed ~1.32 --gap 0.12` (without `--wps` capping speed at `1.15`) so Kokoro `af_sarah` hits both `3.6–3.8 wps` and `4.65–5.57 syll/s` with `<1 s` of internal pauses over `0.25 s`.
  - On desk/counter close-up shots, stage characters behind the desk (`y = 2040..2160`, `h = 840..1040`) instead of `y = 1715` so stick feet never stand on tabletops and props stay uncovered; force `chunks[0]` to start at `0.00 s` without an opacity-0 fade so Frame 0 displays the first caption word.
  - Audit every forged SFX with `forge.mjs audit`, replace overly bright `whoosh` (`>3 kHz`) or sluggish `impact` presets with custom `forge.mjs spec` recipes (`~400–1200 Hz`), and tune smooth `<900 Hz` bed gain (`-4.5 dB` on `-16 LUFS` pad) so `dna.mjs compare` measures bed-vs-voice inside `-32.7..-25 dB`.
- **Phase B Production (`rickpro_town_sun`, 2026-12-09, QA 15/15 PASS, DNA 94/100):**
  - Remove `will-change` on `.shot`, await `img.decode()` in `window.READY`, and replace SVG `feTurbulence` + `mix-blend-mode: overlay` `#grain` with a deterministic seeded `<canvas>` PNG data-URI at `opacity: 0.045` so Chrome SwiftShader passes `qa.mjs` out-of-order `Deterministic frames` cleanly (`0` pixel variance).
  - Keep camera `focus` anchors near `[0.42..0.55, 0.48..0.56]` when raising push/pull `amount` (`0.52..0.58` for `zoomFast >= 20.5 %/s`), so scaled edges never push Gus or supporting cast out of frame.
