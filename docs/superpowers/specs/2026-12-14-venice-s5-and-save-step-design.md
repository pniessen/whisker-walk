# Venice S5 "Carnival and high water", and the one save step (format 15): design (2026-12-14)

Docs only: no code, no save change, no `src/`, `test/` or `features/` file touched. The owner said **yes on 2026-12-14** to one batched save-format step for
(1) the cut scenes' `seen` bits (cutscenes design section 3.1, option A, slice 2) and (2) Venice S5 (Venice design row S5). This file says exactly what that step
holds, how it is built safely, how S5 is cut into small builds, and in what order. Venice is on the map for everyone (S1 to S4 merged); the Italian words
the owner approved are **Baffo, gondola, Carnival**. Everything below uses those and no other Italian.

Sources read: `CLAUDE.md`, `docs/save-format.md`, `docs/new-world.md`, `docs/pin-tests.md`, `src/progsanitize.js`, `src/saveformat.js`, `src/placestory/{save,merge,change,list,journalpage,cards,hook}.js`,
`src/progcatalogue.js`, `src/foundwear/`, `src/reservedplaces.js`, `src/jobs/jobsave.js`, `src/placestory/venice/`, `src/jobs/places/venice*.js`, `src/world/venice*.js`,
`test/fixtures/save-keys.json`, `test/venice.contract.test.js`, the Venice design (S1 to S5 rows) and the cut scenes design (sections 3 and 5).
Measured on this checkout (`main` at `5fec52f84`, `npm run build`, `npm run headroom`, 2026-12-14): start-up **617.5 of 720 kB** (spare 102.5);
Venice stage A **4.5**, stage b **20.0**, all **24.6 of 150 kB** (ceiling 65 per stage); world map 28.5 of 34; jobs chunk 36.8 of 40; Venice's own jobs chunk
about 3.3 kB gz (of 14.5). `SAVE_FORMAT` is 14. Sizes marked "est." are mine and to be replaced by the builder's measurement.

---

## A. The save step: format 14 to 15

### A.1 What goes in (and what does not)

The step is **one new field inside an existing key, plus bit assignments and six catalogue ids inside fields that already exist**. **No new top-level key**: the key
list of format 15 equals format 14's, byte for byte.

| # | Addition | Where | Type, cap | Merge rule |
|---|---|---|---|---|
| 1 | **`seen`** on every story record | `state.placeStories[place].seen` (`src/placestory/save.js`) | whole number `0..0x3fffffff` (`LIMITS.bits`, the same 30-bit clamp as `flags`/`keeps`, through the existing `bits()`); 0 = none. About 10 bytes per started story | `l.seen \| c.seen` (a bit only turns on; a scene seen on either device is seen on both) |
| 2 | Venice **`keeps` bits 1 to 6** (the keepsakes to wear) | `placeStories.venice.keeps` | existing field, bits only | existing: `keeps` OR-ed |
| 3 | Venice **`flags` bits 4 to 7** (what she has done in S5) | `placeStories.venice.flags` | existing field, bits only | existing: `flags` OR-ed |
| 4 | Venice **`time[0]`** (the masked kitten's run, ms, smaller is better) | `placeStories.venice.time` | existing field | existing: the faster |
| 5 | **Six catalogue ids**: `tideboots`, `goldmask`, `moonmask`, `foxmask`, `glassbell`, `bellribbon` | `wear` rows on the `venice` row of `PLACE_STORIES` (`src/placestory/list.js`) | ids are 3 to 20 lowercase letters; slots `feet`, `face`, `face`, `face`, `collar`, `neck`; `prize: true`, `price: 0` (made by `storyAccessories()`) | none: ownership is **derived** from `keeps` (`storyWearOwned`), the same as every story keepsake |

Not in the step, on purpose: no `scenesSeen` key (option B of the cut scenes design: rejected there), no new top-level key, no per-world key, no `holidayFinds`/`foundWear`
use (the masks are story keepsakes, not hidden daily finds, so `FOUND_WEAR_MAX` 96 and the found-outfit pool are untouched), no den item (the research's "Glass Bell den item"
becomes a collar bell, `glassbell`: a den id would touch `src/denrecord.js` and its caps; owner question D4), no new job id (job ids are free text under `JOB_ID_RE`, so `venice-glass`
needs nothing), no new `reservedplaces` id (`venice` is there since format 14).

**The bit map** (written here once so no slice can disagree; Venice's record today uses `flags` bits 0 to 3 (`BAFFO_SEEN`, `CORD_DROPPED`, `GLASS_READY`, `BELL_RUNG`), `keeps` bit 0 (the ringing bell, no wear), `slot[0..3]`):

| Field | Bit | Name | Meaning (turns on, never off) | Slice |
|---|---|---|---|---|
| `keeps` | 0 | (exists) | the story told | S3 |
| `keeps` | 1 | `tideboots` | High-water Boots (feet) | S5a |
| `keeps` | 2 | `goldmask` | Gold Carnival Mask (face) | S5b |
| `keeps` | 3 | `moonmask` | Moon Carnival Mask (face) | S5b |
| `keeps` | 4 | `foxmask` | Fox Carnival Mask (face) | S5c |
| `keeps` | 5 | `glassbell` | Glass Bell (collar) | S5d |
| `keeps` | 6 | `bellribbon` | Baffo's Bell-ribbon (neck) | S5d |
| `flags` | 4 | `BOARDS_HUNG` | she has laid the boards on a high-water day | S5a |
| `flags` | 5 | `CARNIVAL_TOLD` | Baffo has told her about the masks | S5b |
| `flags` | 6 | `KITTEN_MET` | she has followed the masked kitten once | S5c |
| `flags` | 7 | `GLASS_MADE` | she has watched a bead cool, once | S5d |
| `time` | 0 | best run | the kitten's run, ms | S5c |
| `seen` | 0, 1 | `venice-open`, `venice-end` | the two cut scenes already in `venice/scenes.js` | cut scenes slice 2 |

Nothing in S5 is awarded by the step itself: the step only makes every bit and id **known**. The bits stay unreachable until the S5 slices land (A.6, D1).

### A.2 What `sanitize` does

- `cleanRecord` (`src/placestory/save.js`) reads `seen` with `bits(r.seen)` and **writes it only when it is non-zero**
  (`...(seen ? { seen } : {})`, placed last). Every existing record then has exactly today's shape, so the 20 test files that compare a whole record
  (`toEqual({ step, done, flags, keeps, best, time, slot })`) stay unchanged, and a record's `JSON.stringify` comparison in `writePlaceStory` (`change.js`) stays stable.
- `blank(r)` counts `seen`: a record holding only `seen` is **kept** (otherwise a scene seen before the story starts would be forgotten on the next load).
  It is the one record that has `step 0, done 0, flags 0, keeps 0` and is not blank. A.5 lists what must not take it for a started story.
- `cleanPlaceStories` and `STORY_PLACE_IDS` are unchanged (no new place id).
- `storyWearOwned` already turns each `keeps` bit with a `wear` row into an owned accessory in `sanitizeSave`; the six new rows ride that.
- The type `PlaceStoryRecord` (`src/types/placestory.d.ts`) gets `seen?: number`; `PlaceStoryChange` gets `seen?: number` (OR-ed in `writePlaceStory`, like `flags`).
- Unknown top-level keys, `format` and `changedAt` handling are unchanged.

### A.3 Merge (`src/placestory/merge.js`)

One line: `seen: l.seen | c.seen`, next to `flags` and `keeps`. `cleanRecord` is run on both sides first (as now), so a side with no field reads as 0. `ahead()` (which side is further
along, for the `slot` choice) does **not** count `seen`: a scene is not progress in the story. The merged save's `placeStories` goes through `cleanPlaceStories`, which keeps a `seen`-only record.
Nothing in `src/catmerge.js` changes: the `placeStories` key already has its rule and its sentinel (`test/savekeys.test.js`).

### A.4 `test/fixtures/save-keys.json` and `docs/save-format.md`

- `src/saveformat.js`: `SAVE_FORMAT = 15`.
- `save-keys.json`: add `"15"` under `formats`, **the list of `"14"` byte for byte** (same 68 keys, same order; no new key). Never edit an older entry. The builder checks it with
  `node -e` comparing `JSON.stringify(formats['14'])` to `formats['15']`.
- `docs/save-format.md`: change the table line `SAVE_FORMAT (14)` to `(15)`, and add the log line (it must say "No new top-level key": `test/saveformat.test.js` compares the two):

  > - 15 (2026-12-14): a `seen` bit field inside every story record (`placeStories[place].seen`, 30 bits, bits only turn on, OR-ed across devices; the cut scenes' seen flags, `docs/superpowers/specs/2026-12-12-cutscenes-design.md` section 3.1), and the Venice S5 ids registered at once so a slice never bumps the number: `placeStories.venice` `keeps` bits 1 to 6 with six things to wear (`tideboots`, `goldmask`, `moonmask`, `foxmask`, `glassbell`, `bellribbon`; `PLACE_STORIES.venice.wear`), `flags` bits 4 to 7 and `time[0]`. No new top-level key (the key list of format 15 equals format 14's). An older build drops `seen` and the six ids when it re-saves a LOCAL save (known; owner approved this step, 2026-12-14); the format gate stops it writing over a format-15 cloud save. Nothing shows from the S5 ids until the Venice S5 slices (`?carnival=1`). The den packs (#584) and the fingerprint test (#778) were waiting for 15: see the PR text.

- The lines for 11 and 14 mention "#584 now takes 15": the builder adds one sentence to the 15 line saying which PR actually took 15 (D2).

### A.5 Trap check list: every place that tests "has a record"

A `seen`-only record exists as a key in `placeStories` with `step 0`. The builder checks each, and the pin test (A.7) proves the result:

| Place | What it does today | Needed |
|---|---|---|
| **`src/ui/firstweek.js:62`** `Object.keys(s.placeStories).find(...)` named `begun` | any key counts as "a story she has begun" and points her at that place | **a real trap.** Filter by `r.step \|\| r.flags \|\| r.keeps` (or a shared `storyBegun(rec)` in `save.js`, 3 lines) |
| `src/ui/firstweek.js:25` `toldAStory` | `r?.done === 1` | none |
| `src/placestory/save.js` `blank()`, `cleanPlaceStories` | decides if a record is stored | A.2 (`seen` counts) |
| `src/placestory/cards.js` `placeStoryCard` (`rec && (rec.step \|\| rec.flags)`), `placeTeaser` (`rec?.done`), `src/placestory/cards.js:91, 198` (`lines`) | tests `step`/`flags`/`done` | none; the pin test proves the same card as no record |
| `src/ui/storyline.js:77` (`rec && (rec.step \|\| rec.flags)`) | hook line vs "partway" | none |
| `src/placestory/journalpage.js` `storyPagesHtml`: `rec` truthy then `journal.line(rec)` | every row's `line` tests `rec.step`/`rec.done` and returns null; **but** the Long Dry's `woods` line prints "n of 5 trust you" for any record, and `journal.book` rows (`bookHtml`) | check both; a `seen` record for `woods`/`longdry` (the Long Dry's bits 0 to 9) must not open its page. The Long Dry page is already drawn as soon as its switch is on, so only `book` rows need a guard: `line` is skipped when the record is `seen`-only |
| `src/worldwalk/life/status.js:28` `rec?.done`, `rec?.step` | status word | none |
| `src/nextjob/pointer.js:52` (default `{ step: 0, done: 0, flags: 0, slot: [] }`) and `:66` `.done` | | none |
| `src/placestory/hook.js:102` `.done` | | none |
| `src/placestory/change.js` `writePlaceStory`: `JSON.stringify(next) === JSON.stringify(was)` | "did anything change" | stable because `seen` is last and omitted at 0 |
| `src/placestory/mochi/*`, `src/ui/rolecard.js`, `src/weather.js`, `longdry/rules.js` read `flags`/`keeps`/`slot`/`done` of their own record | | none; **none may test `Object.keys(record).length` or `rec != null` as "started"** (grep each in the PR and say so) |
| cloud preview / `summarizeSaveForPreview` (`src/progsanitize.js`) | counts from `placeStories`? | builder reads it; expected none |
| `src/placestory/merge.js` `ahead` | picks the further record | does not count `seen` (A.3) |

### A.6 Migration

- **Old saves load unchanged**: a record with no `seen` reads as no `seen` field (not even `seen: 0`); `sanitizeSave` output for any format-14 save is byte-identical, including the six new
  ids (none owned until a `keeps` bit is on). The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are not touched.
- **A derived `seen`** (cutscenes 3.3) needs no migration: nothing is written for a child past a story.
- **An older build** re-saving a local save drops `seen` and (if worn) the six ids; the keeps bits survive in the record, so a build that knows the ids rebuilds the ownership (`storyWearOwned`), as format 9 noted for `shepherdsbell`.
  The format gate stops it writing over a format-15 cloud save.
- **The one hazard to say in the PR**: if the six `wear` rows need a drawn mesh to pass `test/catmodel.test.js` / `foundlive`, the step cannot land them dark (D1). The builder runs those tests **first**.

### A.7 Tests to change or add (rows in existing files; no new test file)

- `test/saveformat.test.js`: the entry `15` equals `14` (an added row), `SAVE_FORMAT` follows. Whatever literal `14` it names is changed in place (it compares against `SAVE_FORMAT`).
- `test/savekeys.test.js`: no new sentinel (no new key).
- `test/placestory.test.js` (the save/merge rows): `seen` kept to 30 bits; a `seen`-only record is kept by `cleanPlaceStories`; garbage (`-1`, `1.5`, `'3'`, `2**40`) reads as 0 / clamped; **merge ORs** two devices' bits and loses none; an old record has no `seen` key.
- **The pin** (same file): a record `{ seen: 3 }` gives the same journal page, the same `placeStoryCard`, the same `placeTeaser`, the same `storyLine` and the same first-week step as no record, for every row of `PLACE_STORIES`. Written as a loop over `PLACE_STORIES` so a new story is covered for free.
- `test/firstweek.test.js` (a row): a `seen`-only record for `venice` does not make `venice` the "story she has begun".
- `test/progression.test.js` / `test/snowville.contract.test.js` pattern for the ids: a row asserting each of the six `CATALOG.accessories` entries (`slot`, `story: 'venice'`, `prize: true`, `price: 0`), and `sanitizeSave({ placeStories: { venice: { keeps: 1 << n } } })` owns exactly that id (the `haresscarf` rows are the template).
- `test/venice.contract.test.js` (rows): the bit map above as constants, no two share a bit, none collides with the story's `FLAG`.
- Pin tests that read source as text (`docs/pin-tests.md`): through `readSource`, one-line annotations only; the new tests are behaviour tests, not pins.
- Gates: the usual list; `anycheck`/`typecheck` (a `seen?: number` is typed, no `any`); `fnlength` (no function grows); `filesize` (`save.js`, `merge.js`, `list.js` are short; `progsanitize.js` at 682 lines is not touched).
- Start-up: the step is about **+0.3 to +0.4 kB** (est.: `seen` handling ~0.1, six `wear` rows ~0.25; the catalogue entries are derived at run time). If the measured figure is over 0.5, move the six rows to the slice that
  awards each (D1's fallback) and record the figure per `CLAUDE.md`.

---

## B. Venice S5: four small builds

**Common to all four.** One switch **`?carnival=1`** (a new `src/carnivalflag.js`, the `src/venflag.js` pattern, default **off**; the owner turns it on after the pictures). A line in `features/editions.json`
(`feature-carnival`, status per edition; `test/editions.test.js` fails without it). S5 starts after the story is told (`placeStories.venice.done`): a child
mid-story is not offered it (her walk keeps its one purpose); a child who finished the story already is the child S5 is for (the reason to return). Every slice is a new lazy
stage chunk in `STAGED_AREAS` (`scripts/buildjson.mjs`, `venicec`, then `venicec` grows; each stage under 65 kB, all under 150): **today 24.6 of 150, so about 125 kB free;
S5 est. +3 to +6 kB per slice, +15 to +20 in all.** Start-up growth per slice: the slice's own `wear` rows are already in (the save PR), so about 0 to +0.1 kB (the flag, ~60 bytes).
No chase, hunt or harm: nobody is caught; no fail and no timer shown (the run's best time is for her to beat, not a score to lose). Every moment is deterministic by the walk's day (`dayKey`), never random per press, never the clock.
Every press is answered through `storyAnswers`/`sayWords` (`src/answers/`, kinds `take, give, accept, success, look, use, notyet`), with the existing sounds only (`audio.trill`, `chime`, `tick`, `meow`, the gondola ride's own sounds); a press at the wrong spot answers `notyet` with the line of what to do instead.
**Reduced motion**: nothing moves that is not needed: the tide's sheet fades in over a second instead of rising, boards appear (no slide), the kitten shows at each stop (a still hop-less cut), glow/colour changes are a cross-fade, no screen shake.
**Two cats** (couch play, `src/coop/table.js`): the world state (the tide sheet, the boards, a mask on the ground, the kitten, the bead) is shared and the same on both; **either cat's press does the act, and the keepsake goes to the cat that pressed**
(the S4 finds' rule); a second cat joining a moment in progress never breaks it (every step is a spot, any cat at the spot counts; the run follows the nearer cat and never leaves one behind: it waits). Online rooms: no story state is sent; these are world moments a room shows from the day seed.

### S5a: High water (the tide moment)

- **What she sees and does.** After her story is told, one walk in three (by the day, same for both cats) is a **high-water evening**: the square's pale stone gets a thin silver **mirror** (the sky and the bell tower reflected, a few centimetres deep, no collision change, no fail: she can wade, it splashes), a heap of **boards** stands by the tower's foot, and Baffo sits by them.
  1. Baffo's line shows ("High water. Boards, please."). A pillar of light over the heap. 2. She takes a board ("`{Act}` to pick up a board"), carries it to the lit gap in the mirror ("`{Act}` to lay the board"); three boards, three gaps (the first, tower to well; the second and third toward the café; spots in `veniceplan.js`, reachability proved by the contract test's walk). 3. With the third board a dry path crosses the square, Baffo trots it, and a box on the café step opens: "`{Act}` to take the boots" gives **High-water Boots** (`keeps` bit 1; flag `BOARDS_HUNG`). Later high-water walks: boards lay again for the fun, a small ring and a paw-print on each plank; no second boots.
- **Every press answered.** Pick up a board: `take` + `tick` + "a board" line; lay: `give` + `chime` + a plank sound shown as a ring and a splash puff; wrong spot (a board in hand, not at a gap): `notyet` "The boards go on the lit stones."; no board in hand at a gap: `notyet` "Fetch a board from the heap."; boots: `accept` + `trill` + "You have High-water Boots!"; the mirror itself is `look` (a ripple on press near it, a line: "The square is a mirror tonight.").
- **Words** (new lines, plain English, both word sets alike, lazy file `venicecwords.js`): Baffo's high-water line; the board lines; the boots; the journal line. **No Italian word is added** ("acqua alta" is *not* used: the game says "high water").
- **Tests** (rows in `test/venice.contract.test.js`): the three gap spots are reachable from the heap on the plan's walkable grid and sit on the square; a tide day is a pure function of the day key (same both cats, not the clock); `lay` only in order and never twice; the boots award sets `keeps` bit 1 once and `BOARDS_HUNG`; reduced motion shows the sheet at once with no tween; a press never goes unanswered (the answers ledger's silent set is empty); the mirror adds no collider and no triangles over the budget; the stage chunk stays under 65 kB.
- **Size (est.)**: stage +3 to +5 kB (a sheet, a plank mesh, a heap, a box); a cheap mirror, no real reflection pass.
- **Pictures for the owner**: the square dry vs high water at phone, desktop and TV size; the three boards laid in a strip; the boots on the cat; reduced-motion still; two cats at the heap.

### S5b: Carnival masks (the finds)

- **What she sees and does.** After the story, Baffo tells her (a line, flag `CARNIVAL_TOLD`) that masks for Carnival are hidden around the town. Each walk one mask lies at the **day's spot** (six spots a day, chosen by the day key, never the same twice running), marked by a small sparkle and a faint tune on arrival. Two masks are found this way, **Gold** then **Moon** (`goldmask`, `moonmask`, `keeps` bits 2 and 3, one per walk, in that order). The S4 "lost mask" collectible is untouched (an ordinary tidy-up find with no save).
  A third mask, the Fox, is the chase's reward (S5c). No procession: it needs a crowd and a new animation rig (D5).
- **Every press answered.** Pick up: `take` + `chime` + "A gold mask!"; the sparkle is `look` at 4 m ("Something shiny here."); a mask already owned lies there no more (the spot is bare, a press near it says `look` "Nothing today: come back tomorrow."); Baffo's line is a `look` press on him.
- **Words**: the two mask names ("Gold Carnival Mask", "Moon Carnival Mask"), the finder lines, Baffo's Carnival line. **Italian: "Carnival" only** (approved), written the English way.
- **Tests**: the six spots are on the walkable plan, off the water, 3+ m from every collider; the day rotation never repeats on consecutive days; ids are awarded in order and once; the owned mask leaves no pickup; both-cat rule (the one that pressed owns it); reduced motion has no tune-light flicker (a steady sparkle).
- **Size (est.)**: stage +1 to +2 kB (two mask meshes on the ground reuse the wear look via `wornPieces`/`DISPLAY_BY_SLOT`); the two cat-side meshes (`src/cat/foundface.js`) are counted in the shared cat chunk, **builder measures** (`test/fixtures/accessory-mesh-delta.json` gets the rows).
- **Pictures**: each mask on the ground, on the cat (three cats: tabby, siamese, a custom cat), the day-spot sparkle, the journal page.

### S5c: The masked kitten's run (the "rooftop chase")

- **What she sees and does.** A small masked kitten (Baffo's neighbour's, unnamed) hops onto a wall by the arcade and bolts along the quay. The child **follows** (the `follow` kind, as the pigeons: she may not catch it; it waits when she lags, so it is a game of tag she cannot lose). Five stops on the plan: the arcade's end, the small bridge, the quay steps, the north quay, the hump bridge, the square (the kitten runs along the **rooftop line above** her route where the houses are close: it is drawn up there, she follows below; **no walkable roofs**, no new colliders or ground heights).
  At the end the kitten drops the **Fox Mask** ("`{Act}` to take the mask": `foxmask`, `keeps` bit 4, flag `KITTEN_MET`). The run's time is kept (`time[0]`, faster wins) and shown as "Faster than last time!" only; no scoreboard, no countdown on screen.
- **Why not real rooftops**: the research's terraces need ground heights and collider sets (a new technology), est. +6 to +10 kB and a large reachability test; owner question D3, recommendation: ground route now.
- **Every press answered.** The start ("`{Act}` to follow the kitten"): `use` + `tick`; a press while the kitten waits: `look` "Not so fast: it is waiting for you."; the mask: `accept` + `trill`; a press at a stop where nothing is to do: `notyet` "Follow the kitten."; the finish line: `success` + `chime`.
- **Words**: the kitten's lines (about four), the finish, the journal. No Italian beyond Baffo, Carnival.
- **Tests**: every stop is reachable in order from the one before inside the kitten's waiting rule; the kitten waits for the **nearer** cat and, with two, for the farther inside 12 m, else it pauses; no fail state: a cat that leaves the route for 30 s ends the run calmly and the kitten returns to the start; the fox mask is awarded once; `time[0]` keeps the faster of two devices (a merge row); never a Math.random, never the clock (a pin through `readSource`); reduced motion shows the kitten at each stop (stills) and moves the next stop's pillar at once.
- **Size (est.)**: stage +3 to +5 kB (a kitten, a mask, five pillar spots); jobs chunk 0.
- **Pictures**: the five stops in a strip, the kitten on the rooftop line, the fox mask, a mid-run frame at TV size, reduced-motion stills, a second cat joining mid-run.

### S5d: The glassmaker and the keepsakes

- **What she sees and does.** The fourth job **`venice-glass`** ("The glassmaker's bead", in `src/jobs/places/venice.js`, the pattern of the three jobs, no save needed). Steps (existing kinds): `listen` at the workshop's window (a warm glow), `reach` the rail and **sit** to wait while the glow cools to colour (the S3 "wait at the rail" step: `listen`/sit), then `carry` the bead to a stall on the quay ("`{Act}` to take the bead", "`{Act}` to hang it"). The first time, a **Glass Bell** (`glassbell`, collar, `keeps` bit 5, flag `GLASS_MADE`) is blown for her. A daily variation (three colours, by the day key).
  **Baffo's Bell-ribbon** (`bellribbon`, neck, `keeps` bit 6) is his thank-you for having found **all three masks**: he gives it on his spot (a `{Act}` press on him). A child who had finished the story **before** S5 is owed nothing retroactively except what she does: the ribbon waits for the three masks. A child who finishes the story **after** S5: nothing changes in S3's ending (its `keep(0)`).
- **Every press answered.** The window: `look` (a line and the glow's colour); the rail's sit: `use` + `tick`, a second press while waiting: `notyet` "Wait a little: it is cooling."; the bead: `take` + `chime`; the stall: `give` + `trill`; the bell: `accept` + `chime`; Baffo with fewer than three masks: `notyet` "Baffo would like to see all three masks." (a count: "1 of 3").
- **Words**: the job's premise, finish, glimpse and `kidSays` lines in **both word sets** (as S2), the bell line, Baffo's ribbon line. "Glassmaker" is plain English; **no "Murano"** (D4).
- **Tests**: `venice-glass` has the standard recipe fields (the jobs contract rows: `kidSays`, `handoff`, `beacon`, `where.r >= 2`), the daily colour is a pure function of the day key, the bell awards once, the ribbon needs the three `keeps` bits and awards once, `needstwo` is not touched (no `src/jobs/needstwo.js` edit: one owner for that file), the job id passes `JOB_ID_RE`, jobs "last" for `venice` already allowed.
- **Size (est.)**: Venice jobs chunk +1.5 to +2 kB (now about 3.3 kB of 14.5); stage +1 to +2 kB (a bead, a stall, a cooling glow); the shared jobs chunk (36.8 of 40) not grown.
- **Pictures**: the glow turning to colour in three frames, the bead on the stall, the bell and the ribbon on the cat, a journal page with all six keepsakes.

**Words and Italian, for the owner (who speaks Italian).** The owner's approved list is Baffo, gondola, Carnival. This design adds **no new Italian word** in the game text. The research arc names things the game will **not** use:

| Word | Where it came from | Used in the game? | Recommendation |
|---|---|---|---|
| Baffo | approved, the cat's name | yes (existing) | keep |
| gondola | approved | yes (existing) | keep |
| Carnival | approved (English spelling) | yes (mask names, lines) | keep |
| acqua alta | research name of the tide | **no**: "high water" | keep English; the owner may want it as a one-time Baffo line (his call) |
| Murano | research name for the glass | **no**: "the glassmaker" | keep out (a place name, heritage rules) |
| cicchetti, vaporetto, campanile, calle, Carnevale | research | **no** | none needed |

---

## C. Build order

1. **PR 1, the save step** (its own small PR, behind nothing: it shows nothing): format 15, `seen`, the bit map, the six `wear` rows, the pin test, the `firstweek` guard, the docs line. Lands first so every later PR is format-neutral. Gate it with the full suite twice (once on a clean copy of a format-14 save fixture to prove "old saves load unchanged").
2. **PR 2, cut scenes slice 2** (cutscenes design section 5): `seen` read and written (`writePlaceStory` `seen`), the derived rule of 3.3, `journal.scenes`, the Watch button, replay as a one-shot walk intent. Behind `?scenes=1`. No save change.
3. **PR 3 to 6, S5a, S5b, S5c, S5d**, each behind `?carnival=1`, one at a time, each with its pictures; each adds its flag/`keeps` bits only (no bump). The order is by risk and size: a is the new look (a sheet), b is the cheapest and exercises the keepsake path, c needs the follow and the day key, d is the job and the two keepsakes. After d, the owner decides the default (D6).
4. The `?carnival=1` switch on for everyone: a one-line follow-up PR, only on the owner's yes after the four pictures.

Dependencies: PR 1 before everything. PR 2 and S5a are independent (S5 never reads `seen`; S5 adds no scene), so they may run in parallel after PR 1, on different Macs.
`src/jobs/needstwo.js` is not touched by S5; `src/placestory/list.js` is touched by PR 1 only (the six rows), so S5 slices cannot conflict there.

---

## D. Risks and questions only the owner can decide

1. **D1. Six ids with no drawn pieces yet.** Putting the six `wear` rows in the save step means each id needs a cat-side mesh to pass the accessory tests (`test/catmodel.test.js` `ACCESSORY_DELTA`, `foundlive`/`foundwearfit` for found ones). If a mesh is required, PR 1 grows by six small meshes and the pictures. **Recommendation:** the builder tests first; if meshes are required, PR 1 ships **only `seen` and the bit map** (docs), and each S5 slice adds its own `wear` row and mesh with no bump (the `keeps` bits survive an older build, so ownership is rebuilt; precedent: format 9's `shepherdsbell`/`bloompin`). You asked for "all the ids, no later bump"; this keeps that promise for the number, not for the catalogue.
2. **D2. Who takes 15.** Format 15 is also wanted by the den packs (#584, open: its `save-keys.json` entry is built on 14) and #778 (a fingerprint of every accepted id set) is open. **Recommendation:** this step lands first (it is small and the owner approved it today); #584 renumbers to 16 and #778 re-records its fingerprint after it, both told in their PRs.
3. **D3. Rooftops.** The "rooftop chase" is a run on the ground with the kitten drawn on the rooftop line. Real walkable roofs are a new technology (est. +6 to +10 kB, big reachability test). **Recommendation:** the ground run; revisit only if the owner wants it.
4. **D4. Glass bell: a collar bell, not a den item; no "Murano".** A den item needs the den record's cap and ids (a second area of the save). **Recommendation:** a collar to wear. The owner (Italian reader) checks the six English names in B before the words ship.
5. **D5. No Carnival procession.** A crowd needs a new rig. **Recommendation:** leave it out of S5; if wanted, a cut scene ending (no new tech) with the masks she owns.
6. **D6. Default.** Off behind `?carnival=1` until the owner has seen all four on a device. **Recommendation:** on for everyone after the pictures, as Venice was.
7. **D7. Children who finished the story before S5 get S5 at once** (nothing retroactive is awarded; they start from the masks). A child **with two devices** sees the same on both (bits are OR-ed). Confirm the "tide only after the story" rule (the owner may want it for everyone).
8. **D8. A `seen`-only record exists.** A child who has only seen an opening scene (never started the story) has a `venice` record. All "has a record" checks are listed in A.5; the pin test fixes it. If the owner would rather the scenes' `seen` lived outside the record, it is option B (a new top-level key, more merge work): not recommended.

*Not decided here and not touched:* the live Supabase project; privacy or legal wording; any save write. This is a design: the save step itself is PR 1.
