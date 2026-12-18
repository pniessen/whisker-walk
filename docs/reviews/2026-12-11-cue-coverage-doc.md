# Review: does `docs/cue-coverage.md` still match the cue marks now that they are on for everyone?

Checked against `main` at `6da3bef0d` (2026-12-11). The doc was written 2026-12-10 while `cuesOn()` was default off. No code was
changed. Four plainly stale sentences in `docs/cue-coverage.md` were corrected in the same pull request (marked "fixed" below).

## Claims against the code

| Doc claim (line) | What the code says | Verdict |
|---|---|---|
| `cuesOn()` is default off, `=== '1'`, `src/cues.js:10`; PR #573 turns it on (6) | `cues.js:10-13`: on unless `?cues=0`; #573 merged 2026-12-09 | **stale**, fixed |
| "Review findings of #573 ... are queued jobs" (7-8) | #705, #728, #735, #743, #759, #799 (frame garbage, chunk failure) are merged; nothing left to say | stale, sentence removed with the paragraph |
| `pillar` :42, `callRings` :65, `burst` :115 in `cuemarks.js` (10-11) | those three live in `src/cuesigns.js:14,38,64`; `cuemarks.js` has `twinkle` :93, `pawTrail` :130 | **wrong**, fixed |
| 38 `!cuesOn()` sites in 23 files (101, 115) | `grep -rn "!cuesOn()" src`: 21 sites in 14 files (some went in the stalk, Reef, Crystal and clarity work) | **stale**, fixed |
| about 107 "?cues=1" comments (101, 115) | `grep -rn "?cues=1" src`: 106 lines in 94 files | right (about), fixed to the recount |
| Row G "after #573 merges and the owner is happy" (115) | #573 is merged | stale, fixed |
| `cuejob.js` `createCueJob` (:125), `stepTargets` :69, `TAKE_HERE` :34 (20) | file is `src/jobs/cuejob.js`; `stepTargets` :70, `TAKE_HERE` :35 | stale line numbers (file path wrong) |
| `createStoryCues` `cuestory.js:32`, `host.js:172` (21) | `src/placestory/cuestory.js:34`, `host.js:173` | stale line numbers |
| `createCueErrands` made at `errands/index.js:121` (25) | :124 | stale line number |
| `createCueCollectibles` made at `game/walk.js:705` (24) | `walk.js:698` | stale line number |
| Crystal Cave goal ring not converted (gap A, 22, 95, 109) | `src/world/crystallife.js` has no `goalPillar`; `crystaldeeperrandlive.js` has no cue reference | right, still open |
| Reef wreck hunt has no mark (gap B, 110) | `reefhuntlive.js` and `reefwrecklife.js`: no cue reference | right, still open |
| World map has no pin (gap C, 111) | `drawCuePin` is called only from `ui/mappin.js`; nothing under `src/ui/territorymap.js` or `src/worldwalk/` reads `cuePin` | right, still open |
| Jungle, Snowville, Treehouse, Moon, Lighthouse, Roofs, House finds have no mark (gap D, F; 23, 112, 114) | only `reeffinds.js` and `crystalfinds.js` import `cues.js` among `src/world/*finds.js`; Market and Greenhouse use `marketcues.js`, `greenhousecues.js` | right, still open |
| `brave.js:91` reports `take: goal.position` (99; gap E) | unchanged at `brave.js:91` | right, still open |
| `stalk.js:111` prey is only a `to` (100; gap E) | now `stalk.js:138`, still `cue: () => ({ to: prey?.position })`. The stalk errand has since been changed to show a mark at the spot and the prey from the start (commit `f8a9b7d61`), so the "prey" mark may now be drawn by the errand itself | line stale, claim needs a recheck (see follow-up 2) |
| Goal places converted to the Pillar, list in section 4 (93-95) | `goalPillar` is `cuegoal.js:18`; Crystal still the one not converted | right |
| 22 places, 48 jobs (13-14) | `PLACE_LOADERS` is now at `registry.js:6` (doc says :5) | right (line stale) |

Open pull requests that touch the same ground, so the follow-ups below do not repeat them: #1078 `cue-fallback-story-glints`
(open), #1335 Reef lanterns, #1336 Reef camera job, #1308 errand star after done. Merged and already reflected: #1248, #1246 (pause
card), #1029 (job column fallback), #759 (chunk failure).

## Checked, nothing found

- Place count (22) and the rows of `ERRAND_SPOTS`; job count per place (the recipe lines were not re-read one by one).
- The decoration rule (`deco`, `decoHex`, `decoRgb`, `isCueGold`) at `cues.js:28-41`: matches the row, though the doc's `cues.js:30-41` is now `:28-41`.
- `takeMarks` / `findMarks` return null with `?cues=0` (`cues.js:24,26`), as the doc's table 1 says.
- `TAKE_HERE` still names the same three steps (`fair-juggler`, `park-feathers`, `gorge-glitter`).
- The mark-kind meanings in the spec table against `cuesigns.js` and `cuemarks.js` names.

Not checked: the per-story step lists in table 3 (read from each `cue()`), the line numbers of rows 38-59 in table 2, and `crystallife.js:262-380`.
Nothing was run in a browser.

## Suggested follow-up jobs

1. **`cue-coverage-doc-line-refresh`**: re-anchor the file:line references in `docs/cue-coverage.md` (tables 1-4; they have drifted by one to a few lines, and `cuejob.js` lacks its `jobs/` path) after the current clarity PRs land. Weight 1, docs only.
2. **`cue-stalk-prey-recheck`**: after the stalk clarity change, read `src/errands/stalk.js:89-138` and `src/jobs/cuejob.js` hunt step and decide whether the prey gets a Twinkle in both or neither (gap E, second half). Weight 1.
3. **`cue-retire-old-looks`** (gap G, already in the doc): now unblocked in principle since #573 is merged and only 21 sites in 14 files remain, so it is smaller than the doc says (weight 2 rather than 3). Needs the owner's "happy with the cues" first.

Gaps A to F are unchanged and still correctly described; no new job is needed for them.
