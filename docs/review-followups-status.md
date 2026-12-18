# Review follow-ups: what is done, what is queued, what waits for the owner

Checked against `main` at `9bd01d560` on 2026-12-18 (before that `23ea914f2` on 2026-12-11 and `8e69e3c68` on 2026-12-09; the re-checks are
`docs/reviews/2026-12-11-followups-status-doc.md` and `docs/reviews/2026-12-17-followups-status-doc.md`). **2026-12-18: the "mini unverified" items are resolved**
(from `~/tripq/started.txt` and `gh pr list`): `clarity-bugs`, `cues-stories-a`, `cues-finds-errands`, `cues-decor`, `cues-snowville` and `lighthouse-kitten-home` all merged (#420, #451, #455, #448, #488, #517), as did #1283 and #1291. **Biggest change: the cue language (`?cues`) is now on for everyone**, so
rows that said "behind `?cues=1`" are marked DONE on main below. Several jobs named here are no longer in a `jobs.txt` because they merged (see above); the laptop's `~/tripq-laptop` is not on the build box, so its list was not re-read. Two reviews became work that day: **"Fun, engagement and retention review"**
(PR #65, branch `fun-review-2026-12`, `docs/fun-review-2026-12.md`, the 13-row "Ranked changes" table) and **"Player guidance standard
and audit"** (PR #66, branch `guidance-audit-2026-12`, `docs/guidance-audit-2026-12.md` and `docs/guidance.md`: "The five cheapest
high-value fixes" and "The worst ten steps"). Every row below was looked up in the code on `main`, not copied from the reviews. A claim
I could not open says "unverified".

Status words: **DONE on main** (on for everyone), **DONE behind a flag** (built and merged, off until the owner flips it),
**QUEUED as job NAME** (in `~/tripq-laptop/jobs.txt` or the mini's `~/tripq/jobs.txt`), **HELD** (waits for the owner, with the reason),
**OPEN** (no job exists).

(2026-12-18: nothing is QUEUED now that is known to be unmerged, except where a row says so.) A caution on QUEUED: the mini's `jobs.txt` keeps the names of jobs that already ran, and I could only `cat` it, so a queued name may
since have merged. "Queued" means the name is in a list and its code is not on `main`.

## A. The 13 ranked changes (fun review)

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Jobs on by default, and the home line and end card name the next job | **DONE on main** | `src/jobs/jobflag.js:4` (`JOBS_DEFAULT_ON = true`); `src/ui/nextthing.js:199-200` (a job or story step takes the place of the hat line); `src/nextjob/pointer.js` (PR #342). Tap-to-open the premise on touch: unverified. Keyboard walks and the big premise caption: job `clarity-bugs` merged as PR #420 (2026-12-18 check; I did not re-open item 4 of its brief) |
| 2 | Co-walks pay both cats; "Together you found N" | **DONE on main** | `src/game/netevents.js:226-232` (a find a co-walker made pays this cat too, in rooms that agree on `game/together.js`; "got there first" remains only where they do not); `src/coop/words.js:35` (`coop.tally`) |
| 3 | The apprentice path (clan deeds, warrior ceremony) | **HELD for the owner**: it changes the save format | Review row 3 says so. What exists today: roles by walk count and role quests (PRs #307, #309). No apprentice-by-deeds code found |
| 4 | One paw sink worth wanting | **DONE on main** (den wishes); **DONE behind a flag** (weekly cart, bigger den) | `src/denwishes.js`, `features/editions.json:95` (on); `src/cart.js`, `features/editions.json:96` (`?cart`, off); Playroom upstairs behind `?upstairs=1` (commit `205f91ee8`; `features/editions.json:70`, off) |
| 5 | Fewer, bigger rewards (pay "Spotted a pigeon" once) | **HELD for the owner**: needs the children's playtest first (the younger child may like the drip) | Nothing built; the review row says "playtest first" |
| 6 | One "needs two" moment per job when two cats walk | **DONE behind a flag** | `src/jobs/needstwo.js:1-3`; `features/editions.json:83` (`?needstwo`, off) |
| 7 | Couch co-op: the second child picks their own cat and earns their own paws | **HELD for the owner**: changes the save format | Review row 7 (the couch spec's Option B). Couch mode itself is on (`features/editions.json:120`, `couch-play`, on) with a shared cat |
| 8 | A first-week path for a stranger's child | **DONE behind a flag** | `src/ui/firstweek.js:19` (`?firstweek=1`), called from `src/ui/nextthing.js:163-164`; `features/editions.json:89` (off) |
| 9 | Small monthly events | **DONE behind a flag** | `src/monthly.js:61-67` (`?monthly=1`, or `?monthly=2027-02` to pin a month), `src/world/monthlyfinds.js`; `features/editions.json:59` (off). The review's winter bug (the Winter Lights pieces could not be earned) was answered by "snow-stars" (commit `547777790`, PR #102); I did not re-run it, so the winter path is unverified |
| 10 | Daily race: personal weekly best only | **DONE behind a flag** | `src/raceweek.js:5-16` (own storage key per cat, `WEEK_PRIZE = 5` paws at `:11`), `src/raceweekhook.js:14` (`?raceweek=1`); `features/editions.json:87` (off) |
| 11 | First-walk and text fixes (four) | **DONE on main** (all four) | "1/6" explained on the first meal: `src/game/straycare.js:30`. Locked border post hidden on the guided first walk: `src/game/interactprompts.js` (border-post code near `:561-568`; not re-opened line by line on 2026-12-18). "You spotted You rode a seal!": whole-sentence labels pass through, `src/ui/hud.js:69-71,77` (the seal's line is `src/world/reefsealridewords.js:10`). The rank pill is off the walk screen, so the seal tip no longer sits on it: `src/ui/hud.js:279` (a comment: the walk draws no rank; PR #427) |
| 12 | Prune by use (read "What gets used" on both devices) | **HELD for the owner**: needs both children's devices | The counter exists, `src/usage.js:1-12`. Nothing to fold until it has been read on both |
| 13 | Pause new places until items 1 to 3 are in | **HELD for the owner**: a decision, not a job | No code. Places have kept landing; the owner decides |

## B. The five cheapest high-value fixes (guidance audit)

| # | Item | Status | Evidence |
|---|---|---|---|
| C1 | Fix the signals that point the wrong way (Pip, Jungle supper, Reef tip and hatch, Moon mound toast, Crystal "north-east" and Tink) | **DONE on main** | Commit `34dfc07ba` (merged with `6b50af5d7`, PR #86); Pip's lead `src/world/moonplan.js:95`; Jungle `src/world/junglewinglive.js:165-167`; Reef tip `src/ui/storycardwords.js:29` ("by the ladder" now reads "near" in the tip: unverified in play) |
| C2 | Make the story card open as designed (`blocked()` checks the overlay is visible) | **DONE on main** | `src/ui/storycard.js:252` (`#overlay:not(.hidden)`). The "first two walks" rule: unverified |
| C3 | Every story gets help-ladder rungs 1 and 2 (notice at 40 s, trot at 90 s) | **DONE on main** (2026-12-11: the flag is on for everyone) for the stories with a `cue()` (`docs/cue-coverage.md` table 3); `cues-stories-a` (#451) and `cues-snowville` (#488) have merged. **OPEN** for the goal places Moon, Reef, Crystal, Jungle and Treehouse (a Pillar only, no ladder timings) | `src/placestory/cuestory.js`, `src/cueladder.js:17,28` (`kind: 'story'`), `src/cues.js:10-12` (on unless `?cues=0`; `features/editions.json:82`). The audit's fix was the shared `createLadder`; the build used `cueladder.js` instead |
| C4 | When a step ends, the next goal announces itself once (glint flare plus one positional chime) | **DONE on main** (flag on for everyone since the 2026-12-09 check) for place jobs (PR #428, `src/jobs/cuejob.js`), errands and the list stories; **OPEN** for finds in Jungle, Snowville, Treehouse, Moon, Lighthouse, Roofs, House, Farm and Fair, and the Crystal goal ring (`docs/cue-coverage.md` gaps A, D, F; the jobs `cues-finds-errands` (#455) and `cues-decor` (#448) have merged; the gaps are in `docs/cue-coverage.md`, whose re-check is open PR #1358) | The children have not played it yet |
| C5 | Characters stand where the next step happens | **DONE on main** for Snowville (Tilly to the hearth, then the fir), the Market (seller looks at the glove) and Moon (Pip); `lighthouse-kitten-home` (the mother at the open door, H2 H3 H5) merged as PR #517 (`src/world/lighthousecues.js`); Snowville's hearth warm-up merged as PR #1283 | Commit `974c84cd6`, `src/world/marketcues.js:5`, `src/world/snowvillewinglive.js:29` (`WARM_SECS`), `:162`. Nutmeg glancing at the roots basket: unverified, no job |

## C. The worst ten steps

| # | Step | Status | Evidence |
|---|---|---|---|
| 1 | Snowville: warm up at the hearth, then begin Lantern Night | **DONE on main** (hearth flares, "Warm your paws", Tilly waits under the fir with a glint); the shown-and-heard warm-up merged as PR #1283 | Commit `974c84cd6`; `src/world/snowvillewinglive.js:162` (prompt `snowville.hearth.prompt`). The step still needs a stand-and-wait or Interact near the hearth (`:28`) |
| 2 | Jungle: begin the Rain Supper | **DONE on main** | `src/world/junglewinglive.js:165-167` (begin at the table or beside Mossy, as the card says; since improved by #1411 and #869) |
| 3 | Lighthouse: lead the kitten home (H5), and the offer (H2) | **DONE on main** by its title (PR #517, 2026-12-09, "guidance with ?cues=1 (H2, H3, H5)"; not played) | `src/world/lighthousecues.js`, `test/lighthousekittencues.test.js`. Radii unchanged: offer 7 m `src/world/lighthousecats.js:50` (`OFFER_R`), home 4 m `:52` (`HOME_R`). Related merged: #858, #1334 |
| 4 | Farm: learning there are jobs (F0), finding the chicks (F1) | **OPEN with no job** | Offers still come only within 3 m of the giver, `src/farmjobids.js:25` (goat 4.5 m, `:31`), used at `src/farmjobs.js:231-233`. The place jobs' cue marks (PR #428) cover the Farm's place jobs, not these farm jobs: unverified |
| 5 | Moon: fetch the first power cell (M2) | **DONE on main** | Commit `34dfc07ba` (Pip leads to the first cell's pillars and looks up); `src/world/moonplan.js:95` (`PIP_LEAD`). Not checked by playing |
| 6 | Crystal Echo Deep: the opening and the singing wall (D0, D1) | **OPEN with no job** | The guide still picks `NOOK` or `REST` for the goal, `src/world/crystaldeeptinklive.js:32-33,101` (`REST` / `HANG`); no deep hum found. Unverified in play |
| 7 | Reef wreck: the anchor and the lantern (W2, W4) | **OPEN with no job** | `src/world/reefwreck.js:8` (anchor clue is a bit, no direction on the map found); the only flicker is the main story's coral, `src/world/reefhouse.js:140,227` |
| 8 | Market: the bicycle bell (K4) and the glove's owner (K2) | **DONE on main** | `src/world/marketcues.js:5,52` (glint over the basket, tiny ring as she passes; glint moves to the flower seller); wired at `src/world/marketerrandlive.js:134` |
| 9 | Jungle: the banana and the cacao pod (J3, J4) | **OPEN with no job** | `src/world/junglemission.js:91` (`ICON`: one `fruit` icon for every fruit step); no parrot or head-turn code found |
| 10 | Reef: shell 2 on the ledge (R3) | **OPEN with no job** | The ledge is described at `src/world/reefmarlo.js:6`; no rising bubbles at its foot found. Unverified in play |

## D. The audit's two tables not in the 15 rows

- **"Signals: inventory and clashes"** (13 clashes: two job colours, the same star for a job and a find, the same yellow in four
  places, and so on): **unverified**: job `quest-signals` is in neither `~/tripq/started.txt` nor the mini's `jobs.txt` and has no PR; its brief is on the laptop, which this box cannot read. Nothing from that list is checked here.
- **"Guidance tools that exist but are underused"**: the opening glimpse, the help ladder, positional cue sounds and the shared sparkle
  now reach list stories and place jobs for everyone (`?cues=0` turns it off). The Moon's own `moonidle.js` clock is not merged into the ladder: OPEN, no job.

## E. Flags still off that hold finished work

`?needstwo=1`, `?firstweek=1`, `?raceweek=1`, `?monthly=1`, `?cart`, `?upstairs=1` (`?cues` left this list: on for everyone). All are listed as `flag` in
`features/editions.json`. Nothing in them has been seen by the children. The owner decides when each is switched on.

## G. Review of the per-frame garbage fixes (2026-12-10)

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Errand cues: the pause-card answer can be held up to 0.25 s too long, and its timer stops while there is no cue | **DONE on main** (PR #1246; confirmed in the code on 2026-12-18) | `src/errands/cueerrands.js:46` (`cardUp`), called first at `:143` ("cardUp first"), so the fix is in the code; re-opened 2026-12-18 |
| 2 | Festival colours picked once: only the Crystal one has a test | **DONE on main** (PR #1291 merged, test-only) | `test/crystal.contract.test.js:928`; no test for `src/fairalive.js`, `src/fairfest.js`, `src/world/housevoice.js`, `src/world/snowvillefestival.js` (#1291 pins the Fair, Old House and Snowville ones; lines not re-opened) |
| 3 | Mochi marks skip silently when a walk has no scene (test-only case) | **OPEN with no job** (info, optional) | `src/placestory/mochi/index.js:394` (still `cuesOn() && walk.scene`) |

The gait, Moon Star Hill and festival-colour changes themselves kept behaviour: no finding. Notes: `~/tripq-laptop/out/code-review/2026-12-10-hotpath-fixes.md`.

## F. The five that matter most for the children next

1. **Play the jobs set with both children** (`docs/PLAYTEST-SCRIPT.md`). Jobs are on for everyone, about five blind-test steps still fail
   (`docs/SESSION-HANDOFF.md:141`), and the children have not done it. It also answers item 5 (fewer, bigger rewards).
2. **Watch the cue language (now on for everyone) with both children.** It is the one change that makes the stories and jobs teach
   themselves. Then queue the cue pass for the Moon, Reef, Crystal, Jungle and Treehouse stories (no job
   exists).
3. **Fix the four stories where a child still stalls with no job: the Farm's job offers, the Jungle fruit steps, the Crystal Echo Deep,
   and the Reef wreck and ledge** (C/worst-ten rows 4, 9, 6, 7, 10).
4. **Try "needs two" and the weekly race best with the two of them together** (`?needstwo=1`, `?raceweek=1`). They are the only
   changes built for the pair, both are off, and the race best is built to never set one child against the other.
5. **Decide the apprentice path for the older child** (row 3, a save-format decision). It is the largest thing the review asked for
   that serves what that child loves, and it is waiting only on a yes.
