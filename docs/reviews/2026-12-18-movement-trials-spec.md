# Review: the movement skill trials spec, what is built and what is left, 2026-12-18

Read against `main` at `9b9e3097b`; line numbers are at that commit. Report only: nothing under `src/`, `test/` or `scripts/` was
changed. The spec is `docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md` ("spec §n"). `gh pr list --state all
--search "skill trials"` shows the build already merged (#265 design, #268 slice 1 + step 0, #281 slice 2, #280 and #294 keyed
rewards, #675 test-diet fold of the rewards tests); no open job repeats this one.

**In short.** All six trials (three of slice 1, three of slice 2) are built, with courses, hazards, wants, keyed spots and rewards.
Step 0 is built and runs at every load. **None of the six is on for the player**, because `TRIAL_LIVE` in `src/trialswitch.js:9`
is `[]`. The spec is silent on that switch. Today only Long Leap is a trial; the other skills still arrive silently at their star.
Slice 3 (the six helper skills) is cut on purpose (D2).

## What an empty `TRIAL_LIVE` means for the player today

- `src/skills.js:511` sets `trial = true` only for ids in `TRIAL_LIVE`. With `[]`, only Long Leap (`trial: true` in the catalogue
  itself, `skills.js:361`) is a trial skill, so `TRIAL_SKILL_IDS` (`skills.js:611`) is `['long-leap']`.
- `hasSkill` (`skills.js:547`) reads the cat's record only for a trial skill. For the other six (Spring Paws, Tightrope Tail, Sure
  Claws, Sea Legs, Fence Runner, Long Zoomies) it still says yes the moment the star is reached: **held silently, as before**.
- `trialReady` (`skills.js:621-623`) is false for a non-trial skill, so there is no offer, no "Trial ready!" line and no marker for
  those six. `trialOfferDue` and the chunk gate (`src/game/trialhook.js:23-36`) work from `TRIAL_SKILL_IDS`, so the six courses never
  load on a walk. The course and want files are dormant code, exercised by tests that mock `TRIAL_LIVE` (`trialswitch.js:8`).
- Wants (`src/trials/keywants.js:30`) filter on `!hasSkill`, so a cat that already holds the skill sees no badge and no "can't".
  The keyed spots (nest perch, drey seat, hayloft door, line-3, seal rock, acorn stash) exist in the world; a cat with the star can
  simply use them as shortcuts, with no trial in front.
- Flipping a skill live is adding its id to the list and nothing else (`trialswitch.js:6-7`). The file's comment says to wait until
  step 0 has been out a week or more. Step 0 landed with #268 on 2026-12-07, so that wait is over. Whether to flip is the owner's call.

## Status table

Verdicts: BUILT, PARTLY, NOT BUILT, CUT-ON-PURPOSE. "Dormant" means built but unreachable until `TRIAL_LIVE` lists the skill.

### Section 2: the skills and their trials

| Item | State | Proof |
|---|---|---|
| Spring Paws: garden hop, Neighborhood, sprinkler and dozing dog | BUILT, dormant | `src/trials/courses/neighborhood.js:23-36` (`sprinkler` line 32, `sleeper` line 34, perch finale line 36) |
| Spring Paws want (nest glint, "can't", badge) and keyed perch | BUILT, dormant | `src/trials/wants/neighborhood.js:12`; `requires: 'spring-paws'` at `src/world/neighborhood.js:325` |
| Tightrope Tail: washing-line run, Rooftops, gusts and pigeons | BUILT, dormant | `src/trials/courses/roofs.js:28-47` (`wind` line 43, `flock` line 45, `{ crossing: 'ridge-5' }` line 47) |
| Tightrope want and keyed line to the nook | BUILT, dormant | `src/trials/wants/roofs.js:16`; `line-3` with `requires: 'tightrope-tail'` at `src/world/roofsnookplan.js:17` |
| Sure Claws: park climb, squirrels and a swaying branch | PARTLY, dormant | `src/trials/courses/park.js:22-34`; squirrels are `flock` hazards (lines 31-32). **No swaying-branch hazard exists** |
| Sure Claws want (squirrels up the tree) and drey seat | BUILT, dormant | `src/trials/wants/park.js:16`; keyed perch `src/world/park.js:409`, find `drey-find` `park.js:469` |
| Sea Legs: rock hop, waves and gulls, `washed` rule | BUILT, dormant | `src/trials/courses/seaside.js:28-42` (`wave` lines 37-38, `gulls` line 40, `rule: 'washed'` line 30, `{ swim }` line 42) |
| Sea Legs want (buoy) and the seal's rock rewards | BUILT, dormant | `src/trials/wants/seaside.js`; `bottle-find` `src/world/seaside.js:796`, `seal-rock` `seaside.js:817`; water exception `test/water.test.js:238,335` |
| Fence Runner: paddock fence, goats butt and hens | BUILT, dormant | `src/trials/courses/farm.js:21-34` (`butt` line 30, `flock` line 32, `{ perch }` line 34) |
| Fence Runner want and hayloft chain | BUILT, dormant | `src/trials/wants/farm.js`; keyed perch `src/world/farm.js:421` (`requires: 'fence-runner'`); `hayloft-find` pinned `test/climbing.test.js:543` |
| Long Zoomies: squirrel race, jogger bell, clock only | BUILT, dormant | `src/trials/courses/park.js:46-57` (`rule: 'clock'` line 48, 8 s line 51, `racer` line 54, `crosser` line 55, `{ run }` line 57) |
| Long Zoomies want and the acorn stash find | BUILT, dormant | `src/trials/wants/park.js:49-61`; `acorn-find` `src/world/park.js:470`; `test/trials.contract.test.js:273` |
| Missing props added as small data edits at the keyed spot | BUILT | the nest, line-3, drey seat, hayloft door, seal rock and stash above |
| The six helper skills have no trial (D2) | CUT-ON-PURPOSE | spec §8 "DECIDED"; no helper course exists in `src/trials/courses/` |
| Sea Legs "shortcut, never a key" with a named exception | BUILT | `test/water.test.js:238,335` exempt only `gm-sea-4`, `bottle-find`, `seal-rock` |

### Section 3: build slices

| Item | State | Proof |
|---|---|---|
| Step 0, write-ahead for every owned cat | BUILT, running | `keepEarnedSkills` `src/skillwrites.js:102`, called at every load `src/progression.js:75`; walked-cat part `src/game/bornskills.js:30` |
| Slice 1: generalised runner | BUILT | `src/trials/index.js:55-64`; `course.rule ?? 'ground'` at line 219 |
| Slice 1: per-place course chunks | BUILT | `src/trials/places.js:8-24` (five lazy files) |
| Slice 1: the sprinkler hazard | BUILT | `src/trials/hazards.js:60`; prop `src/trials/props.js:66-77` |
| Slice 1: `requires` on crossings | BUILT | `src/traversal.js:89,221,327` |
| Slice 1: `requires` on perches reused | BUILT | `src/climbing.js:206` (`perchRequirement`) |
| Slices 1 and 2 switched on | NOT BUILT (not flipped) | `src/trialswitch.js:9` |
| Slice 2: "washed back" rule | BUILT | `src/trials/index.js:219,238-239` |
| Slice 2: "clock only" rule | BUILT | `src/trials/index.js:220` |
| Slice 2: goat butt hazard | BUILT | `hazards.js:60`; `props.js:78` |
| Slice 2: crossing jogger hazard | PARTLY | prop at `props.js:89`, but it only dresses the course: `hazards.js:63`. Matches spec §2.1 ("only the clock can fail her"), not §5.2 |
| Slice 2: swim-to-a-point finale | BUILT | `src/types/trials.d.ts:69`; `src/trials/index.js:44` |
| Slice 2: `test/water.test.js` named exception | BUILT | `test/water.test.js:335` (`SWIM_KEYED`) |
| Slice 3, helper skills | CUT-ON-PURPOSE | spec §8 D2 (b) |
| "Each slice ends with a playtest" | NOT KNOWN | no playtest note for these trials was found (`docs/reviews/playtest/` was listed, not read) |

### Section 5: one runner, many courses, hazards, keys

| Item | State | Proof |
|---|---|---|
| Runner reads the skill from the course | BUILT | `src/trials/index.js:60-64` |
| Offer, replay and sheet lines take the badge and name | PARTLY | name map `index.js:49`; the sheet line is one fixed string (below) |
| Courses load per place | BUILT | `places.js:8-24`; wants `keywants.js:10-22` |
| Fail rules `ground`, `washed`, `clock` | BUILT | `src/types/trials.d.ts:43,71`; `index.js:219` |
| Finales `gap`, `crossing`, `perch`, `swim` | BUILT, plus a fifth `run` | `src/types/trials.d.ts:69` |
| Perch courses read "on the ground" from the climb state | BUILT | `trials.d.ts:194-195` (`perched`, `climbT`) |
| Clock grows with the skill's own stat | BUILT | `src/trials/clock.js:9-14` |
| Pass grows the stat +0.5 and writes the skill, once | BUILT | `src/trials/hookup.js:44`; `index.js:234` |
| Solo walks only | BUILT | `src/game/trialhook.js:29-36` |
| New hazards `sprinkler`, `butt`, `crosser` | BUILT (`crosser` is dressing only) | `props.js:66,78,89` |
| Fixed rhythm, tell of about 1 s | BUILT | every spec in `courses/*.js` (the racer has none, by design) |
| Hazards exist only while a trial runs | BUILT | `hazards.js:1-4,71` |
| Reduced motion shortens motion, keeps the tell | BUILT | `hazards.js:19`; `props.js:3,44` |
| Keyed perch carries a `vantage` | BUILT | `src/world/park.js:409`; `src/world/farm.js:279` |
| A named `SKILL_KEYED` list per place | PARTLY | one list for perches, `test/climbing.test.js:576`; the line and the rock are pinned in other tests |
| Rewards extend the allowlists | BUILT | `test/trials.contract.test.js:248-274` |
| No story step is keyed | BUILT (not exhaustively searched) | no `requires` on a story step seen in `src/placestory/` |

### Section 4 (guidance ladder, which sections 5 and 9 lean on)

| Item | State | Proof |
|---|---|---|
| Want shown before she can do it | BUILT, dormant | `src/trials/wantkit.js:1-16`; `keywants.js:30` |
| Soft marker only once ready | BUILT, dormant | `src/trials/index.js:55-64` |
| Sheet line per ready skill, with place name | PARTLY | `src/trialreadywords.js:5` is one fixed Long Leap string; `src/ui/skillsheet.js:62-63` shows it for **every** ready trial skill |
| Two trials ready in one place: lower star first | PARTLY | `src/game/trialhook.js:25,30` takes the first in catalogue order, not by star |
| Offer only at a quiet moment | BUILT | `src/trials/hookup.js:14,47` |

### Section 6: saved state

| Item | State | Proof |
|---|---|---|
| No new field, no sanitiser change | BUILT | step 0 writes only `catStats[id].skills`, `skillwrites.js:102` |
| Step 0 at every load for every owned cat, no card | BUILT | `progression.js:75` |
| D4 option (b), `trialRule: 2` | CUT-ON-PURPOSE | spec §8 D4 (a) decided |
| Nothing else saved | BUILT | the only trial write is `onPass`, `hookup.js:44` |
| A pre-step-0 save loses nothing after the switch | BUILT | `test/keepearned.test.js`, named in `trialswitch.js:8` (not re-read) |

### Sections 7 and 8

| Item | State | Proof |
|---|---|---|
| `COURSE_AREAS` table in start-up | BUILT | `src/game/trialhook.js:17` |
| Runner chunk ceiling 25 kB | BUILT | `scripts/buildjson.mjs:363` |
| Per-place chunk ceiling, "proposed 8 kB each" | NOT BUILT | `buildjson.mjs:362` keeps the files out of start-up; no per-file size ceiling found |
| D1 (a) start now | BUILT | slices merged 2026-12-07 |
| D2 (b) seven movement skills | BUILT; helpers CUT-ON-PURPOSE | above |
| D3 (a) Spring Paws waits for the guided first walk | BUILT | `src/trials/index.js:47-51` (`guideOver`) |
| D4 (a) step 0 | BUILT | above |
| D5 (a) one place per skill | BUILT | `trialhook.js:17` (Long Leap keeps two) |

## Spec says, but the code does not

1. **The six trials are live.** The spec reads as if they ship. `TRIAL_LIVE` is `[]` (`trialswitch.js:9`), so nothing in section 2 reaches a player.
2. **Sure Claws' swaying branch** (§2.1): no such hazard or prop (`src/trials/props.js`).
3. **The jogger as a hazard** (§5.2): scenery only, `hazards.js:63`.
4. **A Skills-sheet line naming the skill's badge and place** (§4, §5.1): one fixed Long Leap string (`trialreadywords.js:5`). Once a
   movement skill is switched on, the sheet would send her to the Rooftops for the wrong skill.
5. **Lower star first** when two trials are ready in one place (§4): catalogue order is used (`trialhook.js:30`). The two may agree on
   the Rooftops; not checked.
6. **A `SKILL_KEYED` list per place** (§5.3): one test-local list (`test/climbing.test.js:576`).
7. **An 8 kB ceiling per place chunk** (§7): none.
8. **A playtest after each slice** (§3, §9): none found.

## Code does, but the spec does not say

1. **`TRIAL_LIVE` itself** (`src/trialswitch.js`), the one-line switch and its "a week after step 0" rule.
2. **A fifth finale `{ run }` and a `racer` kind** (`trials.d.ts:69`, `courses/park.js:54,57`) for Long Zoomies.
3. **`wants/` files per place** (`src/trials/wants/`, `keywants.js`, `wantkit.js`): a second lazy file family beside `courses/`. The
   spec says each course file also holds the want moments (§5.1); in code they are separate (`buildjson.mjs:362`).
4. **`WANTED` and `WANTED_AT`** (`trialhook.js:19,21`): Sea Legs, Fence Runner and Long Zoomies load the chunk on every walk in their
   place so the want shows before the bar is full; Long Leap's lock only on the Rooftops.
5. **Long Leap's courses stay in `courses.js`** with their own two files (`longleap-roofs.js`, `longleap-lighthouse.js`), not in `courses/`.
6. **A replay marker** for a held skill (`index.js:55-64`).
7. **Edition note:** `features/editions.json:96` says the Swift app lacks these trials; the spec names no edition.

## What would mislead a reader of the spec today

- The status line ("slice 1 and step 0 in build") is stale: both slices and step 0 are merged, and dormant.
- §1's "Long Leap is the only trial skill" is still true for the player, but six finished trials sit in the repo. A reader may think
  the work is missing, or that it is live.
- §7's "start-up is 690 kB" was not rechecked here (`test/fixtures/startup-kb.json`).
- §8 keeps D1 to D5 with the old "Recommend" lines after the "DECIDED" paragraph (it says the options are kept for the record).
- §2.1's "she paddles to the shallow line and stops, as she does today" is true only while the cat lacks Sea Legs; with `TRIAL_LIVE`
  empty a cat at Courage 3 already has it.

## For the owner

1. **Turn the six trials on?** Each is one id in `TRIAL_LIVE`. Step 0 has been out well over a week. Which first, or all? (Spring Paws
   reaches new players earliest, behind the guided-walk wait.)
2. **Playtest before or after turning them on?** Nothing found shows the children have tried them.
3. **The jogger:** keep as scenery with the clock as the only fail (as built, and as §2.1 says), or make a crossing hit fail her (§5.2)?
4. **Sure Claws' swaying branch:** stay cut, or build it?
5. **Sheet wording per skill** touches both word sets, so the wording is a content call for the owner before a job writes it.

## Suggested jobs (small)

1. **Per-skill "Trial ready" line.** Goal: the Skills sheet names the right badge and place for each ready skill. Files:
   `src/trialreadywords.js`, `src/ui/skillsheet.js:62`. Size: small. Do it before any flip.
2. **One offer by star.** Goal: offer the lower star first when two trials are ready in one place. File: `src/game/trialhook.js:30`. Size: tiny, plus a row in `test/trialhook.test.js`.
3. **Per-place chunk ceiling.** Goal: the proposed 8 kB check per `courses/` and `wants/` file. File: `scripts/buildjson.mjs:362`. Size: small.
4. **Flip Spring Paws live as a pilot.** Goal: add `'spring-paws'` to `TRIAL_LIVE`. File: `src/trialswitch.js:9`. Size: one line plus a start-up recheck. Owner's yes first (item 1 above), and job 1 done.
5. **Refresh the spec's status line and the D1 to D5 text.** Goal: say slices 1, 2 and step 0 are merged and dormant. File: the spec. Size: tiny, docs only.
6. **Playtest note.** Goal: record which trials the children have tried. File: `docs/reviews/playtest/`. Size: small, owner-driven.
