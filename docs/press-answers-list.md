# Every press answers: exact offender list

Checked by `test/answers.scan.test.js` (fail mode since slice 4: an act with no answer fails unless `test/answers.allow.json` excuses it with a reason; a stale entry fails).
Design: `docs/superpowers/specs/2026-12-12-every-press-answers-design.md`.

## Slice 4: the guard is in fail mode (current)

- **86 press acts** in the scan's 17 doors (82 when slice 4 landed; 86 at 2b3524929: later place stories added acts, the 4 new ones are Venice's high-water acts, all answered; the doors are listed in the scan).
- **0 without an answer** (was 38). **The allowlist is empty**: no act is excused.
- Answered in slice 4, all through the same `answer(kind, at, opts)` (the reaction at the thing, the family's sound, the line):
  - **The walk's own presses** (`src/game/interacthandle.js`, 32 kinds): the table `src/answers/walkkinds.js` gives each prompt kind its family, its line id and whether the
    press has its own sound (the purr, the trill, the cat's voice). `answerWalk(s, ok, audio)` (`src/answers/index.js`) answers it; `ok false` is a press that could not work (not yet).
    A job's lift answers by the tag the job gives its prompt (`ans` in `src/jobs/lift.js` and `src/jobs/notice.js`): catch, climb, hop, help.
  - **Market** (`src/placestory/market/index.js`): the basket take, the key take, change keys, put the key back, the swap, offering to a stall (take, give or not yet).
  - **Fair** (`src/placestory/fair/index.js`): the practise-star toggle (use, with its own line for on and off).
  - **Errand starts** (touch, not an E press): the mark's start (hop, sniff, brave, stalk: `src/errands/markerrand.js`), the race's touch (`race.js`) and the lend's touch
    (`lendpaw.js`) answer accept with a still ring and the line; a blocked touch answers not yet with the errand's own words (`answer.js` `no(at, why)`).
    The E press of an errand's start is answered by its `press()` wrapper, as before. The errands' rings are taken down on dispose (`clearRings`).
- **Start-up**: +0.012 kB gzip (617.002 kB against the recorded 616.99; the answer code is in the lazy answers chunk). The tight rows in `npm run headroom` are the
  crystal stage and the snowville story, not touched by this slice.

### What the guard cannot see (the honest gap; slice 4b or later)

The scan reads the doors it always read (the walk's E branches, `starpress.js`, `errands/index.js`, the place stories' `index.js`). So fail mode covers those
doors, not the rest of the game:

- **Not read by the scan:** the place stories' presses in other files (the slice 3 list: docks punt, park nestwork, lighthouse, house, greenhouse, farm rounds, mochi,
  the Long Dry, the role quests); the world areas' own `interact()` bodies (about 59 files; a ride or swing answers through the walk's `area-life` branch only); the
  jobs' press lines outside lift.js and notice.js; the touch starts above (they have textual rows in `test/answers.scan.test.js`, not a scan of their own).
- **Not implemented: the runtime net.** The design (section 3.2 a) puts a ledger check in each chokepoint and fires a default answer for a silent press. It was never built
  (slice 1 did not build it), so in play a silent press is still possible where the scan cannot see it. Building it changes what a press does in play, so it is a decision for the owner.
- **Rows:** the walk's new branches have rows in `test/interactions.test.js` (dig, collect, rest, drop, lift, the table, the ledger); the hop start and its not-now have rows in
  `test/errandhop.test.js`. The Market's new takes and keys have no behaviour row (reaching a filled basket needs the Market's route played through): the scan reads them.
- **Look and sound, unchecked in tests:** pictures on the build box (not in the repo) for a job give, a dig, a hunt (the seaside flag's catch, "E — catch it"), an errand start and a find: see the pull request. In the find picture the line `A find!` sits on the game's own find toast at the bottom of the phone screen.

## Summary (slice 3: the four stories in the list)

- **82 press acts** in 17 doors (unchanged: the scan finds the same acts).
- **38 without an answer** (the report), **44 answered**. Slice 2 had 59 without, 23 answered: slice 3 answers **21** (below).
- The allowlist (`test/answers.allow.json`) is still empty: no act is excused yet.
- **The scan is still report-only.** It was not made stricter in slice 3 (that is slice 4). It cannot yet see several places' presses:
  see "Not yet seen by the scan" below. So **38 is a floor, not the whole count**.

## What slice 3 answers (21 acts, four places, a commit per place)

Each calls `answer(kind, at, …)` through the story's own `say(kind, at, …)` (`storyAnswers(host, walk)` in `src/answers/index.js`):
the reaction at the thing, one sound per family, and a line near the action (`src/answers/words.js`, everyday words only).

- **Neighborhood, the Odd Sock Mystery** (8): take a sock or pick up a thing (take), take this one instead (take), put it back (give),
  give it to the mouse (give, or not yet for a wet or big one), tug a sock (use), show the mouse (give), sniff the thread on the peg and the
  line in the dirt (look; the sniff keeps its findChime, which a test pins).
- **Roofs, the Magpie's Stash** (6): the foil put in the sun (give, the flash), the foil put in the shade (not yet: it stays in her mouth),
  the bell hung in the loft and the eyepiece fitted (give), the tip over the nest (success), the weathercock set (success), a take or a swap (take).
- **Seaside, the Driftwood Raft** (2): a heap dug (take), a plank laid on the raft (give; the last one is success, the raft is ready).
- **Venice, the Bell Before Carnival** (5): the lamp lit (success), the cord and the bell taken (take), the bell hung (give), the gondola
  ride (use). A press the story's rules refuse answers not yet; see "Venice" below.

Rows (no new test files): `test/sockstory.test.js` (the two sniffs), `test/roofs.contract.test.js` (a new block: the foil not yet and given, the
tip), `test/raftstory.test.js` (a dig, and the three planks), `test/venice.contract.test.js` (the lamp and the cord, each refused, not yet).

Start-up: the stories are lazy, and `storyAnswers` is in the answers chunk, so nothing new is in start-up (see the PR for the figure).

## Venice: a story bug the slice does not fix (owner's decision)

`src/placestory/venice/rules.js` takes a press one step **behind** the day the prompt is shown: `lightLamp` wants `step === 0` but the lamp
prompt shows on day one (`dayOf` = step 1); `pickUpCord` wants step 1 on day two; `takeBell` step 2 on day three; `hangBell` step 3 on day
four. Only the gondola (step 4) lines up. So on days one to four the story **does not move**: the press is refused. This slice makes each
refused press answer "Not yet: try something else." (so it is never silent) and leaves the story's behaviour as it is, because changing
the step checks changes the story. Venice is on for everyone since 2026-12-14 (`src/venflag.js`; `?venice=0` turns it off). Also seen in the pictures:
the lamp's prompt shows the literal text `{Act} to light the lamp.` (the `{Act}` is not filled in: this is the story's own prompt, not new).

## Not yet seen by the scan (the honest gap)

The scan reads a few shapes only: `run:` rows, `s.prompt.kind === '…'` branches, and `text:` lines. Several places put their presses in other
shapes, so the scan does not list them at all, and their acts are **not** answered in this slice:

- Docks: `src/placestory/docks/punt.js` (`line:` rows: climb into the punt, hop ashore, see what washed up, push off), and `index.js` `giving`.
- Park: `src/placestory/park/nestwork.js` (`pick up the wool`).
- Lighthouse: `src/placestory/lighthouse/words.js` lines (`pebble.take`, `pebble.tie`, `pebble.hook`, `pebble.carry`, `pebble.put`, `pebble.pull`).
- House: `src/placestory/house/words.js` (look at the drawing, wake, put the drawing away, try the little door, lift the latch).
- Greenhouse: `src/placestory/greenhouse/index.js` (pick up the can, water the bud, hop up and bat the fluff down).
- Farm: `src/placestory/farm/rounds.js` (pick up the straw).
- Mochi: `src/placestory/mochi/index.js` (nuzzle Mochi).
- The Long Dry: `src/placestory/longdry/*words.js` (look, listen, meow to the head, for the moor, the woods and the pines).
- Snowville, the role quests: not checked (no E shape found in them by grep).

The scan's `ANSWERS` pattern also counts a `host.say(…)` line as answered, so toast-only acts (for example "talk to her",
"see what is wrong" in the Neighborhood) are counted as answered. They are HUD-only in the design's sense, and slice 4 should check them.

## Not done in slice 3 (for a slice 3b)

- Places in the brief that the scan lists: none left, but the Market and the Fairground have slice 2's leftovers (below).
- Market: take an item from the basket, take or change a key, put a key back, offer an item to a stall (world reaction only; no sound, no line).
- Fairground: the practise-star toggle.
- The places in "Not yet seen by the scan" above, and the Long Dry's seven parts and the role quests. Their presses need the scan to read
  their shapes first (or a list by hand), then the same `say(…)` treatment.
- Reduced motion pictures: not taken in slice 3 (the still ring is in the code and the tests; the owner's picture check covers it).

## Look and sound: the pictures (on the build box, gitignored, not in the PR)

`tools/verify/press-answers.html` (the harness: the real game in a frame, the cat placed, one E press by the game's own key handler, at
390x844). Pictures in `tools/verify/press-answers-pics/`:

- `neighborhood-peg/` (before, pressed: "A loose strand of wool.", the still ring), `neighborhood-dirt/` (the line in the dirt).
- `seaside-dig0/`, `seaside-dig1/` (before, pressed: "The sand is cleared away.").
- `roofs-foil/` (before, pressed: "Got it." with the foil in her mouth; shade: "Not in the shade: find a bright spot." and the prompt
  "E — put the foil down here").
- `venice-lamp/` (before, pressed: the still ring and "Not yet: try something else."; with the `{Act}` prompt text, see Venice).

"Before" is the frame before the press. The same code runs on `main` before that press, so the frame is the same there; "pressed" is what
the press answers. Not seen in tests: the look of the ring and the burst, the line's place with the toasts, and the sound.

## Summary (slice 2, history)

- **82 press acts** in 17 doors (the walk's own E prompts, the star press, the errands, and each place story's file; main's Venice story is one of the new ones).
- **59 without an answer** (the report). **23 answered**.
- The allowlist (`test/answers.allow.json`) is still empty: no act is excused yet.

The scan was widened in slice 2 (it now also reads `text: <expression>` prompt lines, not only literal `'E — …'` ones, and skips comments),
so these numbers are not comparable with slice 1's estimates in section 1.2 of the design.

## What slice 2 answers

Each of these calls `answer(kind, at, opts)` (`src/answers/index.js`) and so gets the reaction at the thing, a sound, and a line:

- **The walk's own prompts** (`src/game/interacthandle.js`): quest accept and complete (a not-yet too), the clan patrol start and goodbye (a
  not-yet for each), the tip (over, or already down), the gnome bowled over, the boop wait and the boop back, the kitten's tiny mew (a no-prey
  press), the kitten met and the nuzzle, and the star's pounce.
- **The errand star** (`src/errands/index.js`, `press()`): a start that works is `accept`; a refusal is `notyet`, with the errand's own words.
  The star branch itself (`interacthandle.js`) takes the pounce only: an errand's answer is given where the errand starts it.
- **Market** (`src/placestory/market/index.js`): "look at the boat" rings the boat and says "The boat wants the right key."; "close the picture"
  answers "Put away."; the wrong key answers "Not that key: try the other one."; the sail answers "Off it sails!".
- **Fair** (`src/placestory/fair/index.js`): "take up his challenge" answers `accept` at him ("Challenge accepted!"), and he turns to her.

Lines are in `src/answers/words.js` (an `addPhrases` table, so they reach the phrase table only when the answer chunk arrives; the on-game
snapshot in `test/serieswords.test.js` is unchanged).

## Flag without the key: not reachable in the game as it stands

The design asked for a "not yet" for the little flag pressed without the key. In `src/placestory/market/rules.js` the flag is **gone** (`alive`)
until the key is fitted, so the balcony prompt "E — take the little flag" is never offered before then: there is no press to answer.
The `notyet` branch in the code is kept so a take that cannot happen is never silent, and a row (`test/market.contract.test.js`) asserts that
no prompt is offered. If the owner wants the flag prompt shown before the key (with a "not yet"), that changes when the flag appears: a story decision, not made here.

## Not done in slice 2 (the offenders above, and what they need)

- Market: taking an item from the basket, taking or changing a key, putting a key back, offering an item to a stall: WORLD reactions exist
  (the thing moves into the mouth), but no sound and no line. Slice 3.
- Fair: the practise-star toggle (`practise the star hop` / `stop the star hop`). Slice 3.
- Neighborhood, Roofs, Seaside: the story acts listed below. Slice 3, one place at a time.
- World areas and the walk's bigger presses (`bday-candles`, `carry`, `collect`, `knock`, `farm`, `stray`, `den-cat`, `gift-leave`, `lift`,
  `dig`, `mark`, `border`, `gate`, `rest`, `scratch`, …): most already react in the world (the list is what the scan cannot see). Slice 4.
- **Not implemented** (slice 1 did not add it either): the runtime net that fires a default answer for a silent press in play, the
  150 ms repeat limit (`key` is read by nothing yet), and the two-cat line and pitch. The guard is still report-only.
- **Look and sound, unchecked in tests**: no test sees the ring, the burst, the line's place, or how it sits with the toasts. The
  pictures (taken on a 390x844 phone with `tools/verify/press-answers.html`, in the gitignored `tools/verify/press-answers-pics/`, on the build
  box) are for the owner: the Market boat and the Fairground challenge, press by press, before and after; reduced motion; and the "not yet" case,
  which has no picture because the flag cannot be pressed before the key (see above). Seen in them: a discovery toast can sit under a
  line at the bottom (the Fairground, reduced motion); the toasts are the game's own.

## The offender list: 0 today (was 38 in slice 3)

Checked against commit 2b3524929 (main, 2026-12-17): the scan (`test/answers.scan.test.js`, run alone) finds 86 press acts in its doors and **0 without an answer**; the allowlist is empty. The slice 3 rows are kept below with where each act sits today (all answered since); the line numbers in the first column are historical.

| slice 3 row | today | status |
|---|---|---|
| src/game/interacthandle.js:188 bday-candles | src/game/interacthandle.js:192 | answered since (moved) |
| src/game/interacthandle.js:190 carry | src/game/interacthandle.js:195 | answered since (moved) |
| src/game/interacthandle.js:192 yarn-pick | src/game/interacthandle.js:198 | answered since (moved) |
| src/game/interacthandle.js:194 drop | src/game/interacthandle.js:201 | answered since (moved) |
| src/game/interacthandle.js:196 collect | src/game/interacthandle.js:204 | answered since (moved) |
| src/game/interacthandle.js:209 knock | src/game/interacthandle.js:221 | answered since (moved) |
| src/game/interacthandle.js:230 farm | src/game/interacthandle.js:243 | answered since (moved) |
| src/game/interacthandle.js:232 fair | src/game/interacthandle.js:245 | answered since (moved) |
| src/game/interacthandle.js:240 market | src/game/interacthandle.js:255 | answered since (moved) |
| src/game/interacthandle.js:263 stray | src/game/interacthandle.js:280 | answered since (moved) |
| src/game/interacthandle.js:265 stray-feed | src/game/interacthandle.js:283 | answered since (moved) |
| src/game/interacthandle.js:267 den-little-feed | src/game/interacthandle.js:285 | answered since (moved) |
| src/game/interacthandle.js:269 stray-gift | src/game/interacthandle.js:287 | answered since (moved) |
| src/game/interacthandle.js:271 clan-greet | src/game/interacthandle.js:289 | answered since (moved) |
| src/game/interacthandle.js:279 clan-boop | src/game/interacthandle.js:298 | answered since (moved) |
| src/game/interacthandle.js:300 ghost | src/game/interacthandle.js:320 | answered since (moved) |
| src/game/interacthandle.js:321 area-life | src/game/interacthandle.js:342 | answered since (moved) |
| src/game/interacthandle.js:323 den-cat | src/game/interacthandle.js:345 | answered since (moved) |
| src/game/interacthandle.js:330 gift-leave | src/game/interacthandle.js:353 | answered since (moved) |
| src/game/interacthandle.js:352 lift | src/game/interacthandle.js:377 | answered since (moved) |
| src/game/interacthandle.js:354 move | src/game/interacthandle.js:380 | answered since (moved) |
| src/game/interacthandle.js:356 race | src/game/interacthandle.js:383 | answered since (moved) |
| src/game/interacthandle.js:358 dig | src/game/interacthandle.js:386 | answered since (moved) |
| src/game/interacthandle.js:367 mark | src/game/interacthandle.js:396 | answered since (moved) |
| src/game/interacthandle.js:375 border-mark | src/game/interacthandle.js:404 | answered since (moved) |
| src/game/interacthandle.js:384 border | src/game/interacthandle.js:415 | answered since (moved) |
| src/game/interacthandle.js:386 border-info | src/game/interacthandle.js:418 | answered since (moved) |
| src/game/interacthandle.js:388 gate | src/game/interacthandle.js:421 | answered since (moved) |
| src/game/interacthandle.js:390 gate-buy | src/game/interacthandle.js:424 | answered since (moved) |
| src/game/interacthandle.js:392 gate-info | src/game/interacthandle.js:427 | answered since (moved) |
| src/game/interacthandle.js:394 rest | src/game/interacthandle.js:430 | answered since (moved) |
| src/game/interacthandle.js:409 scratch | src/game/interacthandle.js:448 | answered since (moved) |
| src/placestory/fair/index.js:117 practise the star hop | src/placestory/fair/index.js:117 | answered since (same line) |
| src/placestory/market/index.js:97 take the (item) | src/placestory/market/index.js:97 | answered since (same line) |
| src/placestory/market/index.js:107 change keys / take this key | src/placestory/market/index.js:107 | answered since (same line) |
| src/placestory/market/index.js:109 put the key back | src/placestory/market/index.js:109 | answered since (same line) |
| src/placestory/market/index.js:116 take the (item) | src/placestory/market/index.js:116 | answered since (same line) |
| src/placestory/market/index.js:127 offer the (item) | src/placestory/market/index.js:127 | answered since (same line) |
