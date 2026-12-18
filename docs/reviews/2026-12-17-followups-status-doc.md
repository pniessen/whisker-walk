# Review: is docs/review-followups-status.md still true? (second re-check)

Checked on 2026-12-18 (job started 2026-12-17) against `main` at `9bd01d560`. Every claim in `docs/review-followups-status.md`
(last checked 2026-12-11 at `23ea914f2`) was opened in the code, `features/editions.json`, `gh pr list/view` and
`~/tripq/started.txt` (readable this time: 507 lines). `~/tripq-laptop` is not on the build box, so the laptop list and briefs were not read.
No code, test or baseline was changed; only the status doc was fixed. Verdicts: **TRUE**, **FIXED** (the status doc was wrong or moved and is now corrected), **UNVERIFIED**.

## Result

1. **The "mini unverified" items are resolved.** `started.txt` and `gh pr` show `clarity-bugs` (#420), `cues-stories-a` (#451), `cues-finds-errands` (#455),
   `cues-decor` (#448), `cues-snowville` (#488) and `lighthouse-kitten-home` (#517) all merged. The Lighthouse row (worst ten, 3) was "OPEN" and is now DONE on main by title.
2. **#1283 (Snowville hearth warm-up) and #1291 (festival colour tests) have merged**; the doc called both open or queued.
3. **No flag has flipped.** All six flags the doc lists as off are still `flag` on every edition; `jobs`, `cue-language`, `den-wishes`, `couch-play` are `on`.
4. **Every `features/editions.json:NN` line number was stale** (the file grew by about 30 lines); corrected. Other drifted line numbers also fixed (list below).
5. `quest-signals` is in neither `started.txt` nor the mini's `jobs.txt` and has no PR; the brief is on the laptop: left **UNVERIFIED**.

## Row by row

| Doc line | Claim | Evidence (checked 2026-12-18) | Verdict |
|---|---|---|---|
| 23 (A1) | `JOBS_DEFAULT_ON = true` | `src/jobs/jobflag.js:4`; editions `jobs` `on` (`:81`) | TRUE |
| 23 (A1) | `src/nextjob/pointer.js`, PR #342 | file exists; #342 MERGED; `nextthing.js:25,30` lazy-loads it, `:199-200` `jobNext` takes the hat line's place (doc said 198-200) | TRUE (range nudged) |
| 23 (A1) | keyboard caption job `clarity-bugs`, mini unverified | `started.txt:21`; PR #420 MERGED. Item 4 of its brief not re-opened | FIXED (merged) |
| 24 (A2) | co-walk pays both cats | `src/game/netevents.js:226-232` (comment at `:226-227`, "got there first" at `:232`); `src/coop/words.js:35` `coop.tally` | TRUE (range was 219-226) |
| 25 (A3) | apprentice path HELD, save format | no apprentice-by-deeds code found; `long-dry` mentions an apprentice ceremony only | HELD, listed |
| 26 (A4) | den wishes on; cart, upstairs flags | `src/denwishes.js`, `src/cart.js` exist; editions `den-wishes` `on` `:95`, `paw-cart` `flag` `:96`, `den-upstairs` `flag` `:70` | FIXED (lines were 66, 67) |
| 27 (A5) | HELD, playtest first | nothing built | HELD, listed |
| 28 (A6) | needstwo behind a flag | `src/jobs/needstwo.js:1-3` ("Behind ?needstwo=1"); editions `needs-two` `flag` `:83` | FIXED (line was 55) |
| 29 (A7) | couch co-op HELD; couch mode on | editions `couch-play` `on` `:120` | FIXED (line was 82) |
| 30 (A8) | first week behind a flag | `src/ui/firstweek.js:17-19` (`firstweek === '1'`); call `src/ui/nextthing.js:164`; editions `first-week` `flag` `:89` | FIXED (lines) |
| 31 (A9) | monthly behind a flag | `src/monthly.js:61` reads `monthly`; editions `monthly-events` `flag` `:59`. Winter path | FIXED (line was 45); winter UNVERIFIED |
| 32 (A10) | race best behind a flag | `src/raceweek.js:11` `WEEK_PRIZE = 5`; `src/raceweekhook.js:14`; editions `race-week` `flag` `:87` | FIXED (line was 59) |
| 33 (A11) | four text fixes | `straycare.js:29-30` (1/6 toast); `hud.js:69,71,77`; `reefsealridewords.js:10`; rank pill: `hud.js:279` (was 272); border post `interactprompts.js:561-568` region | TRUE; two lines moved; post fix not re-read line by line |
| 34 (A12) | HELD, both devices | `src/usage.js:4` the counter | HELD, listed |
| 35 (A13) | HELD, a decision | no code | HELD, listed |
| 41 (C1) | wrong-way signals fixed | `moonplan.js:95` `PIP_LEAD` TRUE; Jungle `junglewinglive.js:154` is now `return true;`, the supper `begin` is `:165-167` | FIXED (line) |
| 42 (C2) | story card opens as designed | `src/ui/storycard.js:252` `#overlay:not(.hidden)` (doc said 246; fixed) | TRUE |
| 43 (C3) | ladder for stories; flag on | `src/cues.js:10-12` `!== '0'`; editions `cue-language` `on` `:82`; `cueladder.js:17,28` have `'story'` (doc said 8-10,26); `cues-stories-a` #451, `cues-snowville` #488 merged | FIXED |
| 44 (C4) | next goal announces itself | `cues-finds-errands` #455, `cues-decor` #448 merged; gaps list in `docs/cue-coverage.md` (re-check PR #1358 OPEN) | FIXED (jobs merged) |
| 45 (C5) | characters stand where the step is | `marketcues.js:5` TRUE; `snowvillewinglive.js:29,162`; #1283 MERGED; `lighthouse-kitten-home` = #517 MERGED | FIXED |
| 51 (W1) | Snowville hearth | `snowvillewinglive.js` `WARM_SECS` `:29`; #1283 MERGED | FIXED (was "open PR") |
| 52 (W2) | Jungle supper | `junglewinglive.js:165-167`; #1411, #869 MERGED | FIXED (line, note) |
| 53 (W3) | Lighthouse kitten home OPEN | #517 MERGED (2026-12-09), `lighthousecues.js`, `test/lighthousekittencues.test.js`; radii `lighthousecats.js:50` `OFFER_R = 7`, `:52` `HOME_R = 4` (doc said 48, 50) | FIXED (now DONE by title) |
| 54 (W4) | Farm offers radius 3 m | `farmjobids.js:25` `OFFER_R: 3`, `:31` `GOAT_OFFER_R: 4.5`; `farmjobs.js:231-233` | TRUE |
| 55 (W5) | Moon first cell | `moonplan.js:95` | TRUE |
| 56 (W6) | Crystal deep OPEN | `crystaldeeptinklive.js:32-33,101` still `REST` / `HANG` (doc said 138-141, now `return mesh`) | FIXED (line); still OPEN |
| 57 (W7) | Reef wreck OPEN | `reefwreck.js:8` "anchor clue" bit; `reefhouse.js:140,227` not re-checked | TRUE (second line UNVERIFIED) |
| 58 (W8) | Market bell and glove | `marketcues.js:5` | TRUE |
| 59 (W9) | Jungle fruit OPEN | `junglemission.js:91` `ICON` still maps `mossy` and `fruit` to one `'fruit'` icon (doc said 90) | FIXED (line); still OPEN |
| 60 (W10) | Reef ledge OPEN | `reefmarlo.js:6` shells comment | TRUE |
| 65 (D) | `quest-signals` QUEUED | not in `started.txt` or the mini `jobs.txt`; no PR | FIXED to UNVERIFIED |
| 71 (E) | six flags off | editions: needs-two, first-week, race-week, monthly-events, paw-cart, den-upstairs all `flag` | TRUE |
| 78 (G1) | errand cue pause card | PR #1246 MERGED; `cueerrands.js:46` defines `cardUp`, `:143` calls it first | FIXED (confirmed) |
| 79 (G2) | festival colour tests, PR #1291 | #1291 MERGED | FIXED (was open) |
| 80 (G3) | Mochi marks without a scene | `src/placestory/mochi/index.js:394` `cuesOn() && walk.scene` | TRUE |
| 87 (F1) | blind-test steps | `docs/SESSION-HANDOFF.md:141` (doc said 135) | FIXED (line) |

Note on C2: the selector is at `storycard.js:252`; the status doc said 246 and is corrected.

## HELD rows for the owner (listed, not changed)

- **A3** apprentice path (save format).
- **A5** fewer, bigger rewards (needs a playtest with both children first).
- **A7** couch co-op, each child's own cat and paws (save format).
- **A12** prune by use (needs both children's devices).
- **A13** pause new places (a decision).
- **Flags to switch on** (the owner's call): `?needstwo`, `?firstweek`, `?raceweek`, `?monthly`, `?cart`, `?upstairs`.

## Still open or unverified

- `quest-signals`: no trace on the box; read the laptop's list.
- Open work with no job: Farm offers, Crystal Echo Deep, Reef wreck and ledge, Jungle fruit steps, Moon `moonidle.js` clock.
- Winter Lights path (A9) and the keyboard premise caption (A1) not re-run.
