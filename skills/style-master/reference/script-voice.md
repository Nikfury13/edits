# Script and voice reference (read in A5 and B2/B3)

## Script DNA: extract from every reference
Hook (first 3 seconds: question, bold claim, "how X works", problem state) · structure (for example: common mistake -> pivot word such as "Instead" -> ordered steps -> result) · sentence length (words, p10/median/p90) · person and tense (imperative "Tie...", second person, present) · where numbers and measurements appear · how each sentence maps to ONE visible action · caption chunking (words per caption) · how it ends (payoff line, no outro?) · reading level · vocabulary level (plain words vs jargon, and when jargon gets a label).
Compute the words-per-second and pause rhythm from `voice.md` (`articulationRate`, `pausesPerMin`, `meanPauseSec`). Roughly 1.4-1.5 syllables per English word.

## Writing the new script
1. **Word budget** = target seconds x speaking rate (syllables/s / 1.45) minus pause time.
2. Open with the hook type the references use, on the new topic's most surprising true fact or common mistake.
3. One idea and one visible action per sentence. If it cannot be drawn, cut it or rewrite.
4. Use the references' structure and pivot device, in new words and a new order of ideas that fits the topic.
5. Specific beats vague: real numbers, real materials, real order of steps. Each factual claim must be sourced.
6. Short words, strong verbs, front-load the key word of each sentence (the voice puts emphasis where the references put it).
7. Land the payoff in the last sentence; end when the idea ends.
8. Read aloud (or run the voice) and fix every stumble.

## 8-point script test (all must pass before voice)
1 hook in the first 3 s · 2 every sentence drawable · 3 within word budget ±8% · 4 one new idea per sentence · 5 true and sourced · 6 pivot/structure matches the style · 7 no line copied from a reference · 8 ends on the payoff.

## Voice persona
Numbers come from `voice-dna.mjs`: pitch centre and range, pace, pauses, emphasis per minute, phrase endings (falling = confident statement). Choose the voice with `voice-dna.mjs --rank`, then tune with the pack's voice options (pace, pause weights, polish). Emphasis: put stress on the same classes of words as the references (numbers, contrast words, action verbs). If the free voice cannot reach the reference's pitch movement, say so once and offer an imported voice.
