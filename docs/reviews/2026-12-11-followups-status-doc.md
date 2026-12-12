# Review: where do the fun-review and guidance-audit follow-ups stand now?

Checked on 2026-12-11 against `main` at `23ea914f2`. Every row of `docs/review-followups-status.md` (last checked 2026-12-09 at
`8e69e3c68`) was looked up again in the code, `features/editions.json`, `gh pr list --state all` and `~/tripq-laptop/jobs.txt`.
No code, test or baseline was changed. A claim I could not open says "unverified".

## Result

**One big change; the rest mostly stands.**

1. **The cue language is now on for everyone (five rows stale).** `src/cues.js:10-12`: `cuesOn()` is true unless `?cues=0`; the
   `cue-language` line in `features/editions.json:74` says "on for everyone". The 2026-12-09 doc called it "DONE behind a flag"
   (`?cues=1`, off) in rows C3, C4, section E and follow-up 2. Those are now **DONE on main**. The children have still not played it.
2. **Several named jobs left the laptop list.** `clarity-bugs`, `cues-stories-a`, `cues-snowville`, `cues-finds-errands`,
   `cues-decor` and `lighthouse-kitten-home` are not in `~/tripq-laptop/jobs.txt` any more (`quest-signals` is, and a
   `cues-on-for-all` line). I could not read the mini's list (the `ssh ... cat` needed an approval nobody could give), so for those
   names the mini is **unverified**. No pull request has any of those branch names.
3. **New clarity work landed that the old doc did not know**: see the rows (#1362, #1411, #1326, #1336, #1283 and others).

## A. The 13 ranked changes (fun review)

| # | Item | Status now | Proof |
|---|---|---|---|
| 1 | Jobs on by default, next job named | **DONE on main** | `src/jobs/jobflag.js:4` (`JOBS_DEFAULT_ON = true`). The keyboard premise caption (`clarity-bugs`) is not in the laptop list: **unverified** whether it is queued on the mini |
| 2 | Co-walks pay both cats | **DONE on main** | Not re-opened this time (**unverified** since 2026-12-09; files `src/game/netevents.js`, `src/coop/words.js`) |
| 3 | Apprentice path | **HELD** | Save-format decision; no apprentice-by-deeds code found |
| 4 | One paw sink | **DONE on main** (den wishes); **DONE behind a flag** (cart, upstairs) | `features/editions.json:87` den-wishes `on`; `:88` paw-cart `flag`; `:63` den-upstairs `flag`; `src/cart.js`, `src/denwishes.js` exist |
| 5 | Fewer, bigger rewards | **HELD** | Playtest first; nothing built |
| 6 | "Needs two" per job | **DONE behind a flag** | `src/jobs/needstwo.js:2-3` (default off); `features/editions.json:75` |
| 7 | Couch co-op own cat and paws | **HELD** | Save-format decision. Couch mode is on with a shared cat (`features/editions.json:107`) |
| 8 | First-week path | **DONE behind a flag** | `src/ui/firstweek.js:19`; `features/editions.json:81` |
| 9 | Small monthly events | **DONE behind a flag** | `src/monthly.js` exists; `features/editions.json:53`. Winter path still unverified |
| 10 | Weekly race best | **DONE behind a flag** | `src/raceweek.js:11` (`WEEK_PRIZE = 5`); `features/editions.json:79` |
| 11 | First-walk and text fixes (four) | **DONE on main** | Not re-opened line by line this time: **unverified** since 2026-12-09 |
| 12 | Prune by use | **HELD** | `src/usage.js` exists; needs both children's devices |
| 13 | Pause new places | **HELD** | A decision, not a job. Places kept landing (design PRs #1082 Pirate Cove, #1077 Lavender Valley) |

## B. The five cheapest fixes (guidance audit)

| # | Status now | Proof |
|---|---|---|
| C1 wrong-way signals | **DONE on main** | `src/world/moonplan.js:95` (`PIP_LEAD`), `src/world/junglewinglive.js:165-167` (the supper's `begin`). Not played |
| C2 story card opens as designed | **DONE on main** | `src/ui/storycard.js:246` (`#overlay:not(.hidden)`) |
| C3 help-ladder rungs for every story | **DONE on main** (newly; was "behind a flag") for stories with a `cue()`; **OPEN** for the goal places (Moon, Reef, Crystal, Jungle, Treehouse) | `docs/cue-coverage.md` table 3 lists a `cue()` for every list story, Mochi and Lantern Night; table 4: goal places have a Pillar only, "no ladder timings". Jobs `cues-stories-a`, `cues-snowville`: not in the laptop list |
| C4 next goal announces itself | **DONE on main** (newly) for jobs, errands and list stories; **OPEN** for finds in Jungle, Snowville, Treehouse, Moon, Lighthouse, Roofs, House, Farm, Fair, and for the Crystal goal ring | `docs/cue-coverage.md` gaps A, D, F (written before the flag went on; PR #1358 asks whether it still matches). No job for them in the laptop list |
| C5 characters stand where the step is | **DONE on main** for the Market and Moon (Pip); Snowville's hearth: PR #1283 `clarity-snowville-hearth` is **OPEN** (not merged); Lighthouse mother: brief `~/tripq-laptop/briefs/lighthouse-kitten-home.md` exists, no job line, no pull request (**unverified** on the mini) | `src/world/marketcues.js` |

## C. The worst ten steps

| # | Status now | Proof |
|---|---|---|
| 1 Snowville hearth | Half done: **DONE on main** (flare, prompt, Tilly); the shown-and-heard warm-up is in open PR #1283 | `src/world/snowvillewinglive.js:3,29,81` |
| 2 Jungle Rain Supper | **DONE on main**, since improved by #1411 (one gold column at a time) and #869 (Mossy and the first mango seen from the way in) | `src/world/junglewinglive.js:165-167` |
| 3 Lighthouse kitten home | **OPEN** (a brief, no job line found; was "QUEUED") | `src/world/lighthousecats.js:48-51` (offer 7 m, home 4 m, unchanged). Related merged: #858, #1334 |
| 4 Farm job offers | **OPEN, no job** | `src/farmjobids.js:25` (`OFFER_R: 3`), `:31` (`GOAT_OFFER_R: 4.5`), unchanged |
| 5 Moon first cell | **DONE on main** | `src/world/moonplan.js:95`; also #1362 (moonling job: first step walked, way home marked) |
| 6 Crystal Echo Deep | **OPEN, no job** | `src/world/crystaldeeptinklive.js:32-33,101` (still `REST` / `HANG`). #1326 is the bat job, not the deep |
| 7 Reef wreck | **OPEN, no job** | `src/world/reefwreck.js:6-12` (clue bits, no direction); `docs/cue-coverage.md` gap B proposes `cue-reef-wreck-hunt`, in no list. Related merged: #1335, #1336 |
| 8 Market bell and glove | **DONE on main** | `src/world/marketcues.js` exists; #882 |
| 9 Jungle banana and cacao | **OPEN, no job** | `src/world/junglemission.js:90` (`ICON`: one `fruit` icon, unchanged) |
| 10 Reef shell on the ledge | **OPEN, no job** | Nothing new found; unverified in play |

## D. The audit's two tables

- "Signals: inventory and clashes": job `quest-signals` is still in the laptop list (brief `briefs/quest-signals.md`). **QUEUED**.
- "Guidance tools underused": now reach list stories and place jobs for everyone. `src/world/moonidle.js` still exists with its own clock: **OPEN, no job**.

## E. Flags still off

`?needstwo`, `?firstweek`, `?raceweek`, `?monthly`, `?cart`, `?upstairs`. `?cues` leaves the list: on for everyone.

## G. Per-frame garbage review rows (2026-12-10)

1. Errand cue pause-card timer: PR #1246 ("a pause card that closed while the cue was away no longer holds the help clock") is merged: **DONE on main** by its title; I did not open `src/errands/cueerrands.js` again (**unverified**).
2. Festival colour tests: PR #1291 is **OPEN**.
3. Mochi marks without a scene: unchanged, **OPEN**, info only.

## Suggested follow-ups (none queued here)

1. Read the mini's list: do `lighthouse-kitten-home`, `clarity-bugs` and `cues-snowville` still exist? Re-queue the first if not.
2. Queue a pass for the four stories where a child may still stall: Farm job offers, Jungle fruit steps, Crystal Echo Deep, Reef wreck.
3. Retire the stale "?cues=1" comments and `!cuesOn()` branches (`docs/cue-coverage.md` gap G) once the owner is content.
