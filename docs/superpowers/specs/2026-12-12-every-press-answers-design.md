# Every press answers: a reaction in the world for each action (design)

Status: design only, no game code. Written 2026-12-12 after the owner's phone play-test.

> Owner, 2026-12-12, after two dead presses (the Market's "look at the boat", the Fairground's "take up his challenge"):
> "Generally anytime the player presses a button we want a clear and obvious response, outcome or affirmation on the screen.
> A small check in the reminder job list in the upper left of the screen is not enough. For each action we need an in-game reaction."

It joins two earlier rules: "a press is never met with nothing" (Venice spec, `2026-12-11-venice-to-the-map-design.md`, the gondola's far landing)
and "usable things say what to press, E does it" (the owner's 2026-12-10 rule). Those said what the **prompt** must be. This one says what the
**answer** must be.

## How to read the counts (honest limits)

The press paths are spread over about 250 files, so the counts below are **read from the dispatchers and sampled in the areas**, not from a
run of every act. Where a number is an estimate it says so ("about"). Slice 1 (section 4) makes the guard print the **exact** list, one line per
act, and that list replaces these estimates in this file. The rows that are certain (read line by line) are marked **[read]**.

## 1. Inventory: every kind of press

### 1.1 What a press is, and where it goes

Everything the player presses reaches one of five doors:

| Door | Files | What it covers |
|---|---|---|
| The paw / cat buttons and keys | `src/game/interactions.js` (`handleTouchAction`), `src/game/interactactions.js` (`doMeow`, `doPounceOrClimb`, `doCameraToggle`, `doLift`, `doHopIfAny`) | meow, pounce / climb / hop, camera, lift, photo tap, pause |
| The yellow prompt / E / the pad's X | `src/game/interacthandle.js` (`handleInteract`, one `s.prompt.kind` chain), prompts chosen in `src/game/interactprompts.js` | 43 prompt kinds (1.2) |
| A place story's act | `src/placestory/host.js` (`offer` shows the line, `interact()` runs it), each story's `prompt()` / `interact()` and its `{ text: 'E — …', run }` rows | stories in 14 places |
| The star press (errand start, a hunt's pounce) | `src/game/starpress.js`, `src/errands/index.js` (`press()`), `src/errands/lendpaw.js`, `stalk.js` | errands |
| A world area's own `interact()` | about 96 files in `src/world/` (rides, swings, launches, the Reef lab, Crystal forge, Snowville sled…), arbitrated by `src/world/promptarbiter.js` | area play |

Place jobs (`src/jobs/`) have almost no press of their own: a step is mostly done by walking (listen, reach, wade, sneak, follow, lead). The
pressed ones go through the same doors: the job's sniff (`src/game/autosniff.js`, `keySniff`), a hand-off or give, a `search` dig, the seaside hunt's pounce.

### 1.2 What each gives today

Three columns: **WORLD** (a character or prop reacts, a burst, a sound), **HUD** (a toast, a count, a tick in the top-left list, a card), **NONE** (nothing visible).
A press can be in two. The sound and the written line are listed apart, because the standard needs all three.

**The paw and cat buttons [read]** (7): meow (cat voice + sound + the cat's mouth: WORLD), pounce / climb (whoosh, the leap: WORLD), hop (WORLD),
camera (the view changes: WORLD), photo tap (WORLD, a flash), lift (the thing rises: WORLD), pause (not an action in the world: exempt).
6 world, 0 HUD-only, 0 none, 1 exempt.

**The 43 prompt kinds of `interacthandle.js` [read the handler lines, classes by reading]:**

| Class | Kinds | Count |
|---|---|---|
| WORLD reaction (burst, pose, thing moves, purr) | `collect` (burst), `carry`, `yarn-pick`, `drop`, `knock` (it falls), `stray`, `stray-feed`, `stray-gift` (burst + toast), `den-little-feed`, `den-cat`, `clan-greet` (trill), `clan-boop` (purr), `gift-leave` (burst), `dig` (burst), `mark` (burst), `border-mark` (burst), `rest` (purr + pose), `scratch` (purr), `lift`, `move`, `race`, `ghost`, `bday-candles` | about 23 |
| A card opens (a screen answer, not the world) | `border`, `border-info`, `gate`, `gate-buy`, `gate-info`, `kitten` (yes branch) | 6 |
| HUD only (a toast, or the paw's own line) | `quest-accept`, `quest-complete`, `clan-patrol`, `clan-bye`, `tip`, `tip-gnome`, `boop` ("waiting for a boop back"), `kitten` (no-prey branch), **`star`** (`run()` returns a line that is only toasted) | 9 |
| Hands on to an area or story (counted in 1.3, 1.4) | `farm`, `fair`, `market`, `story`, `area-life` | 5 |

The `star` row is the structural cause of dead presses: `interacthandle.js:393-395` runs `s.prompt.data.run()` and toasts what it returns, so an
errand start that works but changes nothing visible is silent. Sounds: `clan-greet`, `clan-boop`, `rest`, `scratch` have one; most others do not.

**Place stories (about 75 acts: 61 `run:` rows in 11 files plus prompt-only acts in the other 3 places) [sampled: Neighborhood, Market, Fair, Seaside, Greenhouse read]:**

* Good, the model to copy: the Odd Sock Mystery (`placestory/neighborhood/answers.js`): "a pose, a sound, a little in the air; never a card", with a
  two-note "not yet" (`NOT_YET`) and a burst. About 12 acts are like it (WORLD + sound + a line).
* WORLD only, no sound and no line (a thing moves into the mouth, `apply({ mouth: id })`): "take the X from the basket", "take this key", "put the key
  back", "pick up", "take a sock", "put it back". About 28 acts. Often fine for the eye, but a phone player is looking at the thumb, not the mouth.
* HUD or a line only: `host.say(...)` (a story toast, top of screen) with no world reaction. About 20 acts: "talk to her", "peek into the crack",
  "see what is wrong", and **"take up his challenge"** (`fair/index.js:92`, `meet()` only advances the saved step and starts a voice and a view).
* **Nothing visible: about 15 acts.** "Look at the boat" (`market/index.js:87`, `view.show(...)` opens a picture that a phone player may never see,
  with no sound and no character), the practice-star toggle, "close the picture", acts whose `run` returns early on a failed check (`if (r) {…}`,
  `if (next) apply(next)`) so a press that cannot work does nothing.
  Both the owner's dead presses are in these two last classes; they are the first two rows of slice 2.

**World areas (about 96 `interact()` sites):** mostly physical (a ride starts, a swing swings, a sled launches), so the reaction is the movement itself:
about 80 WORLD. The rest are tick-and-toast acts (a lab step, a gather, a forge stage): about 10 HUD-only and about 6 that can do nothing when a condition fails.
**Not sampled in depth**; slice 4 classifies them exactly.

**Jobs, errands, finds:**

| Group | Kinds | WORLD | HUD only | NONE |
|---|---|---|---|---|
| Job steps with a press (sniff, give / hand-off, dig, hunt pounce, carry) | about 12 | 8 (actors react through `applyAct`; sparkle, shaft, call rings are cues for the *next* step, not an answer) | 3 | 1 |
| Errand starts (race, hop, stalk, sniff, brave, lend) | 6 | 3 (hoops, prey, far mark) | 3 (start is a flag and a count) | 0 |
| Errand refusal ("not now": `errands/answer.js`: shake + low note + hourglass, once a visit, **no words**) | 1 | 1 | 0 | 0 |
| Finds (collect: burst + chime + toast) | 1 | 1 | 0 | 0 |

**Totals, about:** **about 240 press kinds**: **about 160 world reaction** (about 25 of them with all three of reaction, sound, line),
**about 55 HUD-only or card-only**, **about 22 nothing visible**, 1 exempt (pause), and the rest delegated and already counted.
Of the 55, about 45 lack a sound and about 150 lack a written line near the action. These are the numbers slice 1 replaces with the exact list.

## 2. The standard

**Every press, within 200 ms, answers with all three at once:**

1. **A reaction in the world, at the thing pressed**: the character, prop or spot visibly responds (a pose, a hop, a glow, a burst); never only a number.
2. **A sound**, one small distinct sound per family: *take*, *give*, *accept*, *success*, *not here*.
3. **A short line near the action**, at the bottom of the screen or on the thing, in the words of that family, not in the top-left list. The HUD tick is an extra, never the answer.

**A press that cannot work** (wrong spot, wrong thing, mouth full, the story is paused): a visible "not yet" reaction (the same still ring, shaken, in the
cooler colour) and a line that says what to do instead, as the gondola's far landing does ("the landing is over there"). Never a silent return.

### 2.1 The families

| Family | Presses | World | Sound (all exist in `audiosounds.js`; no new files) | Line shape |
|---|---|---|---|---|
| `take` | pick up, take from basket, collect, dig up | the thing leaves its spot, small round burst at the mouth | `tick` + soft `peep` | "Got the key." |
| `give` | give, offer, show, hang, put down, hand over | the one who gets it turns, nods or pops a ♡ | `chime` | "She likes the button." |
| `accept` | accept a challenge, start an errand or race, open a door or gate, buy | the one asking straightens (emote), a ring at them | `trill` | "Challenge accepted: his show is on." |
| `success` | finish a step, a part, a deed | the shared white-and-pink burst (`cuestory.js answer()`), never gold | `findChime`, `fanfare` only for a whole story | "The sock is sewn." |
| `look` | look, read, sniff, talk, listen | a head turn at the thing, a small ring on it | `peep` | what is seen, one sentence |
| `use` | ride, swing, light, sit, scratch, rest | the use itself starts at once (never wait) | the thing's own sound, else `tick` | (the use is the answer; line only if it is not obvious) |
| `notyet` | any press that cannot work | the thing shakes once, cool-coloured ring (as `errands/answer.js`) | the existing two falling notes (`NOT_YET`, `placestory/neighborhood/answers.js`) | "Not yet: bring the flag first." |

The line is **in the words of the family** and goes through the word table (`sayPhrase`, with `{Act}` for the button, as `jobs/say.js` does), so the
Warrior-Cats switch and the everyday set both work.

### 2.2 Where the line stands

At the bottom of the screen, centred, above the prompt pill and clear of the paw and action cluster (touch), the safe area (TV/Board), for 2.5 s or until
the next press. It is not a toast (toasts stand at the top and `world/guideroom.js` moves them below the guide line; the answer line does not take part in
that stacking, so it cannot be pushed under the top list). The line is DOM text made with `textContent` (never `innerHTML`; `htmlsink.scan` stays green).
If the bottom is taken (TV layout, which already has toasts at the bottom) the line takes the toast stack instead, in the story style (`story: true`).

### 2.3 Special cases

* **Reduced motion** (`stillMotion(host.reducedMotion)`): no burst, no shake, no hop. A still ring (drawn once, half spread, as `jobs/fx.js` does under
  reduced motion) fades by opacity only, plus the sound and the line. The emote is a pose change with no motion curve.
* **`?cues=0`**: cues are the marks that *lead* her (Twinkle, trail, Pillar). Answers are not cues: they stay on with cues off. They use the cue colours'
  rule (white and pink, never the gold of "take me") so they never read as a mark.
* **TV / the Board**: the same three, larger line, inside the safe area; no hover or tap text (`padText` / `⟦interact⟧` words).
* **Pad**: identical; the line names the button as the pad has it.
* **Two cats on one screen** (`coop.two`): the world reaction is at the *thing*, so both players see it; the sound is played once (the pressing cat's pitch
  shifted a semitone, so they can tell whose press it was); the line carries the pressing cat's name ("Pip took the key."). Stories are paused with two
  cats (`host.js on()`), so only the walk's own prompts, world areas and finds answer then. Slice 1 checks how the second cat's line is placed.
* **Calm places** (Reef, Greenhouse, Crystal, the den): the same three, at lower gain and a smaller burst, by one per-place `calm` flag. How quiet is
  an open question (section 5).
* **Cost**: bursts come from the existing `fx.burst` pool (no new geometry); at most one answer per 150 ms, so mashing the button cannot flood the pool
  or the Board's draw budget (the walk perf rows count draws and triangles).

## 3. One shared helper, and a guard that a silent press cannot ship

### 3.1 `answer(kind, at, opts)`

A small lazy module, `src/answers/index.js` (about 3 kB, in the story host's chunk and the errands chunk, not in start-up):

```js
answer(kind, at, { who, line, emote, key, calm })
// kind  'take' | 'give' | 'accept' | 'success' | 'look' | 'use' | 'notyet'
// at    { x, z, y? } the thing pressed (a character's position, a prop, the spot): the world reaction goes here
// who   the one who reacts (a story character, a stray, a clan cat): gets the emote through cat/headlife.js (`notice`/`perk`) or the actor's own pose hook
// line  a word-table id or text; omitted: the family's default line, built from the thing's label
// key   what counts for the 150 ms limit and for the guard's ledger
```

It does four things in one call, synchronously (the lazy module is fetched with the host, before any press is possible, so the 200 ms never waits on a download):

1. **World:** `session.fx.burst(at, colour, n)` (the white/pink pair of `cuestory.js`'s `answer()`, moved here so there is one) or the still ring, and the emote on `who`.
2. **Sound:** `walk.audio` by family (the table above); `notyet` plays `NOT_YET` through `playTune`.
3. **Line:** the bottom line (2.2), with `{Act}` words.
4. **Ledger:** `ledger.count++` and the last kind, which the guard reads.

Start-up cost: a 3-line stub in the existing session wiring, `answer = (...a) => mod ? mod.answer(...a) : pending.push(a)`, about 120 bytes, so growth stays under 0.5 kB
(the recorded start-up figure is only re-recorded if the real number moves; the 720 kB ceiling is untouched). If the chunk has not come, the pending call
still plays its sound at once through `walk.audio` (a sound is never late). `errands/answer.js`'s shake and hourglass become the `notyet` world part; `cuestory.js`'s
`answer()` becomes a call. No existing behaviour is removed, only moved.

### 3.2 The guard

Two layers, because a scan alone can be fooled and a run alone sees only what a test presses:

**(a) A runtime net, in the one chokepoint of each door.** `host.js` `interact()`, `interacthandle.js`'s `s.prompt.data.run()` branch (the `star` row), the world
area arbiter (`world/promptarbiter.js`) and `jobs` `keySniff` each wrap the call: read `ledger.count` before, run, read after. If it did not move, the net **fires a default answer**
(the family guessed from the line's verb: take, give, …, else `use`, a still ring and a soft `tick`, no line) and records the act's key in `ledger.silent`. In play this means a
new silent press still gets *something*; in tests it is a failure (below).

**(b) A scan, like `test/htmlsink.scan.test.js`.** `test/answers.scan.test.js` reads the files of the doors (`src/placestory/**`, `src/jobs/**`, `src/errands/**`,
`src/world/*live*.js`, `src/world/*life*.js`, `src/game/interact*.js`, `src/game/starpress.js`) with `readSource` (`test/helpers/readsrc.js`), finds each act by
shape (`run:` followed by a function or a name; `interact(` method; `text: 'E — …'`; a `case`/branch on `prompt.kind`), takes its body (or, for a named function, the
body of that function in the same file, one level), and requires `answer(` in it or a call to a function marked with the one-line tag `/** @answers */` (which is itself checked to call
`answer(`). Everything else must be in `test/answers.allow.json` with a **written reason** (for example "pause: not an action in the world", "a ride: the movement is the answer"). A stale entry fails
(the list only shrinks), as for the HTML sinks. The scan has two modes: `report` (prints the offender list, always passes) and `fail`.

A behaviour test per area is a **row** in that area's `*.contract.test.js` (not a new file): press the act with a fake session and assert `ledger.count` moved
and, for a "cannot work" case, that the kind was `notyet` and a line was set. These rows catch what the scan cannot (a `run` that answers only on one branch).

## 4. Build order: four slices (three to five), each a pull request

**Slice 1: the helper and the guard in report-only mode.**
Files: `src/answers/index.js` (new, lazy), the stub and ledger in the session wiring, the chokepoint wrappers (net fires, `report` only logs in tests),
`test/answers.scan.test.js` and `test/answers.allow.json` (new, like the htmlsink scan; justified as a scan, not a beauty pass), rows in the existing audio and cue-colour
contract tests for the family table. `cuestory.js answer()` and `errands/answer.js` call it.
Size: start-up +about 0.12 kB; lazy about 3 kB. Output: the exact offender list (replaces 1.2's estimates; committed as `docs/press-answers-list.md`).
Owner picture-checks: one sheet of all seven families on one calm place and one busy place, normal and reduced motion, phone and TV widths.

**Slice 2: the walk's own prompts, the star press, and the two known dead presses; Market and Fair first.**
Files: `src/game/interacthandle.js` (the 9 HUD-only kinds, the `star` branch), `starpress.js`, `errands/index.js` (accept answers), `placestory/market/index.js`
("look at the boat" gets a ring on the boat and a line, and the picture a visible close), `placestory/fair/index.js` ("take up his challenge": the rival straightens, a ring, "Challenge accepted").
Tests: a row per place in `market.contract.test.js` and `fair.contract.test.js`; rows in the interaction contract test for the 9 kinds.
Size: lazy only. Picture-check: the two scenes on a phone, before and after, press by press; "not yet" for the flag without the key.

**Slice 3: the other stories, one place at a time** (a commit per place; one PR, or two if it grows): Neighborhood (already close), Docks, Lighthouse, Roofs, Seaside,
Greenhouse, House, Farm, Park, Snowville, Mochi, the Long Dry's seven parts, the role quests. Each adds its `answer` calls and its rows in its own contract test.
Size: lazy only (each story chunk grows by a few hundred bytes). Picture-check: one phone clip or still pair per place, the two or three most-pressed acts.

**Slice 4: jobs, errands, finds, world areas; then flip the guard to `fail`.**
Files: `src/jobs/` (give, hand-off, dig, hunt), `src/errands/` (the 3 HUD-only starts), the finds, and the world areas the exact list flags (about 16). Then `test/answers.scan.test.js` goes
from `report` to `fail`, the offender list is empty except the allowlist, and the runtime net stays on in play as a safety net.
Tests: rows in the job and errand contract tests; the scan's own rows. Size: lazy only; check `npm run headroom` and `test/fixtures/startup-kb.json`.
Picture-check: a Board / TV frame and a pad frame; reduced motion; two cats on one screen.

The frozen flat-trace fixtures stay byte-identical in every slice: answers add effects and sounds only, no rng draw, no save write (the ledger is in memory).
No save-format change.

## 5. Risks and questions only the owner can decide

1. **How loud and how long in a calm place?** Proposal: 60% gain, a small burst, the line 2 s, by a per-place `calm` flag (Reef, Greenhouse, Crystal, den). Too quiet and it is missed on a phone; too loud and it breaks the mood.
2. **Do the sounds need new audio files?** Proposal: no; all seven families are the synthesized sounds that exist (`audiosounds.js`), with one new tune for `take` made from `tick` + `peep`. If he wants a more distinctive set, that is a later, separate job.
3. **Press mashing:** one answer per 150 ms means a very fast second press shows the first's answer only. Is that right, or should a repeat press escalate (the character gets more pleased)?
4. **The runtime net in play:** a silent press gets a default still ring and `tick` rather than nothing. Acceptable as a safety net, or should play stay strict and only tests fail?
5. **The line at the bottom on phones:** it competes with the paw and action buttons. If the bottom is too busy on a small phone, the line moves onto the thing pressed (a speech chip, as the guide's). Needs his eye on a phone in slice 1.
6. **Two cats:** the pressing cat's name in the line and a shifted pitch. Needs a look at how that screen is shared before slice 1 ends.
7. **Stories that are meant to be quiet** (a sneak, a stay): their "answer" may be a held breath, not a burst. The family table has `look` for that; he should say if any place should be exempt.
8. **Estimates:** the counts in section 1 are about; slice 1's list is exact. If the exact list is much worse than "about 22 nothing visible", slice 3 splits into two pull requests.
