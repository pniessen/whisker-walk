# Daily code review, 2026-12-10

Everything merged to `main` (first parent) since the last review: 63 merges, from `796ca2b` (#433, not included) to
`3c97abb` (#681, 2026-12-09 15:45 -0500), many of them merge trains. Every merge's `src/` diff was read
(`git show -m --first-parent`), with moved code compared as moved. Every finding was re-checked against `main` at `3c97abb`, and line numbers
are at that commit. For the noImplicitAny steps ("nia") and the function splits ("fnlength"), the before and after code was compared
with JSDoc and formatting stripped, and only behaviour changes were checked. Test-only (test-diet) PRs were checked for `src/` changes only.
Merges with no `src/` change were read for what they do change (`supabase/`, `scripts/`, docs). Only real defects are listed; style is
out of scope.

Static gates on `main` at `3c97abb` are all green:
- typecheck: 0 errors.
- typecheck:nia: 23285, equal to its baseline.
- anycheck: 610, equal to its baseline.
- filesize, cycles (7 groups), fnlength (5 listed) and lint all pass.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #575 (merge train), #568 long-leap-job | `src/game/walkjobs.js:56`; `src/jobs/index.js:53`; `src/jobs/pick.js:25-31` | `can('longleap')` is `trialReady(state, 'long-leap')`, from each player's own save. In a room, `planJob` picks from the list that `can` filters, so members with and without the trial ready pick from lists of different lengths with the same seed, and can get different jobs. `jobsAgreed` compares `JOBS_KEY` (plus `g` for grow) only, so nothing catches it (`jobflag.js:28-30`: "all devices pick from the same list"). The job's last step needs the trial offer, and `trialOfferDue` and `wantsTrialChunk` (`game/trialhook.js:29-37`) are solo only. | In a room on the Rooftops, one child gets the pigeon's long-leap job and the friend gets a different job or none. The trial card never comes in a room, so the job cannot be finished and gives up at the idle timeout. | medium (rooms only) | Reported |
| 2 | #453 (merge train), #446 review-fix-thirdmeow | `src/placestory/park/help.js:56`, used at `park/index.js:121-125` | Fixes 2026-12-09 finding 5 only in part. `thirdAsk` is now `asks.length === 3`, but `asks` is pruned to the last 60 s before each push. A child who meows about every 25 s keeps the list at exactly three, so every meow is "the third". | Without `?cues=1`: meowing slowly near the oak reopens the Blackbirds card line on every meow. | low | Reported |
| 3 | #519 (merge train), #479 beauty-woods-fireflies | `src/world/woodsfireflies.js:96-99`, `:110-112`, `:115` | Under reduced motion the anchor's ease `k` is forced to 1 and the companions' angle is fixed. The three companion fireflies therefore copy the camera's position and heading on every render. The file's header says everything holds still under reduced motion. | With reduced motion on, at dusk in the Woods, three dots stay fixed on screen 3.5 m ahead of the camera and turn with it, instead of staying in the world. | low, possible | Reported |
| 4 | #459 (merge train), #448 cues-decor | `src/cues.js:10-13`, called per frame at `src/world/crystalfest.js:199`, `src/world/snowvillefestival.js:87`, `src/fairfest.js:227`, `src/fairalive.js:144`, `src/world/housevoice.js:121` | `deco()` calls `cuesOn()`, which builds a `new URLSearchParams(location.search)` on every call. #448 put `deco(...)` into per-particle, per-frame code, and the colour arrays are built per call. This happens with the flag off too. | Nothing directly. Garbage-collection pressure for every player while the Crystal Cave tree, the Fair bells, Snowville's festival burst or the House specks are up. | low | Reported |
| 5 | #459 (merge train), #448 cues-decor | `src/placestory/longdry/deep.js:30`; `src/placestory/longdry/core.js:150`, `:194-198` | `createDeepHelp` makes a `goalPillar` but returns only `update`, and the story's dispose never frees it. Every other caller (race, hoops, the moon, jungle, treehouse and reef jobs) disposes its Pillar. | Nothing visible. One Pillar's materials leak per Long Dry walk with `?cues=1`. | low (behind `?cues=1`) | Reported |
| 6 | #636 (merge train), #628 bonus-greenhouse; #608 (merge train), #594 bonus-farm | `src/placestory/list.js:65`, `:78`; `src/cat/foundneck.js:742-743` | Two new accessory ids, `bloompin` and `shepherdsbell`, were added to the catalogue without a `SAVE_FORMAT` bump. `docs/save-format.md:18` says "A new catalogue id with no new key … is also a bump". Format 9 (#570, in #639) landed after both, so in practice its gate now covers them. But the format-9 log entry does not name these ids, and a format-8 build that re-saved between the two deploys dropped them. | Almost nothing. A cat wearing the Moonflower Pin or the Shepherd's Bell (behind `?teasel=1` / `?roundup=1`) loses it on a re-save by a tab still running the format-8 build. Ownership is rebuilt from the story record. | low (rule) | Reported |
| 7 | #532 (merge train), #528 beauty-reef-labdress; #621 (merge train), #600 fnlength-interactions | `src/world/reeflabdress.js:52-55`; `src/game/interacthandle.js:23`, `:60`, `:78`, `:144`, `:172` | Multi-line JSDoc blocks were added in files that tests read with `readSource`: `test/reef.contract.test.js:689` and `test/clanmates.test.js:182`. CLAUDE.md asks for one-line annotations there. No pin fails today. This is the same drift as 2026-12-09 finding 11: still 25 of the 171 files that tests read with `readSource`. #497 (nia-24) removed the blocks from `housenooks.js` and #532 added them to `reeflabdress.js`. | Nothing. | low (rule) | Reported |
| 8 | several | see below | Per-frame allocation in new update loops: new arrays, objects, closures, `querySelector` and URL parsing. | Nothing directly; garbage-collection pressure on older iPads. | low | Reported |

Per-frame allocations (finding 8), for whoever next touches these files. Most are behind `?cues=1`, `?roundup=1` or `?teasel=1`:
- `src/errands/cueerrands.js:26` (#455): `cardUp()` runs `document.querySelector('#overlay:not(.hidden) .pause-card')` every frame while an errand cue is open.
- `src/errands/cueerrands.js:43`, `:81`, `:93`, `:106`; `src/cuetakes.js:73-74`, `:86`; `src/world/crystallife.js:360`; `src/world/reefmarlo.js:358`; `src/world/marketcues.js:60-61` (#455).
- `src/placestory/lighthouse/cue.js:21`; `neighborhood/cue.js:31`, `:34`, `:44`; `park/cue.js:16`; `roofs/cue.js:29`; `src/race.js:362`; `src/trials/hoops.js:47`; `src/placestory/longdry/deep.js:60` (#448, #451).
- `src/world/snowvillecue.js:58`, `:66-76` (#488); `src/world/lighthousecats.js:178`, `:185` (#517).
- `src/placestory/farm/rounds.js:97`, `:109`, `:113`, `:119`, `:147`; `farm/index.js:62-63`, `:81`; `farm/scene.js:127` (#594, `?roundup=1`).
- `src/placestory/greenhouse/index.js:132`, `:230`; `greenhouse/cue.js:17-18` (#628, `?teasel=1`).
- `src/cat/gait.js:66-69` (#434, `strideFor` returns a new object for every walking cat); `src/cat/idlelife.js:184` (#630, for every sitting cat), `:259` (#580, during a sneeze).
- `src/world/woodsfireflies.js:100` (#479); `src/world/reeflablive.js:74-75` (#528, about 20 Hz inside the lab); `src/jobs/places/fairacts.js:88` (#439, a small destructure).

### Carried forward from 2026-12-09

| # (12-09) | Where (at `3c97abb`) | Status |
|---|---|---|
| 5 | `src/placestory/park/help.js:56` | Fixed only in part by #446: see finding 2 above. Findings 1-4 are fixed (#442, #443, #444, #445); each fix was re-read at `3c97abb`. |
| 6 | `src/jobs/cuejob.js:113-124` against `src/carryfit.js:47-52` | Still open. Neither file changed in range. The held job item's boosted scale still makes carryfit re-measure every frame and record 2.4× as its own size. |
| 7 | `src/placestory/cuestory.js:136` | Still open (now line 136): a walking story goal still calls `h.setTarget` and restarts the help ladder's idle clock. |
| 8 | `src/fairlive.js:252-256`, `src/coop/rides.js:136`, `:164` | Still open. The chute is still checked at take-off, and the slide still starts at landing (`landLeap`). |
| 9 | `src/game/greetcue.js:35`, `:43`, `:51` | Still open. `greetCue.dot` is still written and never read, and `dispose()` is still never called from walk end. |
| 10 | `supabase/migrations/0003_limits_v10.sql:817-824` | Still open (process; Supabase is the owner's). Also: #419 catlogin-m6 edited `0004`, `0005` and `0006` in place again, but only their comments (a runbook, state lines and line ranges). No SQL statement changed, so no new schema-history gap. |
| 11 | `src/game/clanfight.js:409`, `src/game/clanfightstage.js:42`, `:309`, `src/worldwalk/index.js:58`, `:80`, `:387` | Still open. Still 25 files read by `readSource` with such blocks. See finding 7 for the new ones. |
| 12 | `src/worldwalk/boardhop.js`, `boardturn.js`, `camera.js`, `src/game/greetcue.js`, `src/errands/index.js`, `src/placestory/park/`, `src/jobs/needstwo.js`, `src/jobs/cuejob.js`, `src/placestory/cuestory.js`, `src/placestory/market/marketlivemouth.js` | Still open. Of these, only `boardturn.js`, `errands/index.js`, `park/index.js` and `cuestory.js` changed in range, and none of those changes removed the listed allocations. |

Notes, not defects:
- #419 catlogin-m6 changed `docs/PRIVACY.md`, which is on the owner's ask-first list. Its title says "owner approved 2026-12-09", and the owner's account merged it.
- #419 also writes down a known limit in the v11 runbook (`0004_…sql`, section F): a changed cat code's old entry keeps a stand-in secret that `load_save` hands to whoever types the old code. Supabase is the owner's; it is recorded here only so it is not forgotten.
- #448: with the cue flag off, `crystalfest.js`'s three warm tints (0.60, 0.62, 0.70) became one constant, 0.65. This is a look change for all players, barely visible.
- #452 cat-drink-lap: a plain sniff now zeroes `head.rotation.y` and `.z`, which were left alone before. This looks intended.
- `JOBS_KEY` went from j24 to j27 (#489, #568, #599). It is the room capability tag, not a save key.
- #570 holiday-save-format-9 (`aef6a85`) has no diff against its first parent, because it was already in `main` through #639. Format 9 has its `docs/save-format.md` entry, its `save-keys.json` fixture and sanitizer caps.

## Checked, nothing found

| PR | What it changed |
|---|---|
| #681 (merge train) | #400 fight-flow-1: the `?flow=1` play-fight UI, off by default. It has its editions line, all HTML goes through `escapeHtml` (with an allowlist entry), and its body classes are removed on hide, end and abort. #425 clarity-camera: `viewfade.js` geometry-group fades; clones, groups and dispose are balanced, with no allocation in a frame where no part changes. #640, #645, #646, #647 (nia-67, 70, 72, 73): types; same objects and values. |
| #570 holiday-save-format-9 | Already in `main` through #639. `SAVE_FORMAT` 9 with its doc entry, fixture and sanitizer caps. |
| #585 cloud-test-diet-cavelife-crystal | Tests only. |
| #504 test-diet-dressing, #518 test-diet-fair-gorge | Test folding. In `src/`, only comments naming the new test files changed. |
| #472 cat-sit-down | `sitdown.js`: the channel counts match, the move ends cleanly on any other pose, the shift is undone symmetrically, and the cape cloth is freed. Has the `cat-sit-move` editions line. |
| #596 cat-walk-start-lean | `startstop.js`, a damped pose layer: cats only, nothing under reduced motion, no allocation. |
| #438 line-cloud-gcp, #431 production-line | `scripts/ops/` and their tests only. |
| #420 clarity-bugs | `firstStepWait` (no stuck state), the glimpse caption always on, Mochi's nuzzle flag set and cleared. |
| #641 (merge train) | #635 cat-purr-flutter, #638 beauty-crystal-glint (reduced motion and low tier get 0 amplitude), #637 nia-65 (types). |
| #639 (merge train) | #618 nia-61, #634 nia-66 (types; `?? null` reads give the same values), #633 (design doc), #570 (save format 9, above). |
| #636 (merge train) | #630 cat-sit-scratch (scale reset per frame), #628 bonus-greenhouse (`?teasel`, with editions line; gating complete), #619, #622, #629 (nia, types). Apart from 6 and 8. |
| #631 (merge train) | #624 fnlength-traversal: `traversallive.js` split into `traversalrun.js` with the state in one `rt` object, read live, order kept. #625 nia-62 (types). |
| #621 (merge train) | #600 fnlength-interactions (`handleInteract` moved to `interacthandle.js`, statements identical), #613 beauty-farm-wear (static meshes), #581, #614 nia (types, `audio?.`). Apart from 7. |
| #616 (merge train) | #601, #604, #607 nia (types; one `const` became a hoisted `function`, same behaviour), #603 (doc), #609, #610 (test diet; one new `.d.ts`). |
| #612 nia-56 | Types only. |
| #608 (merge train) | #594 bonus-farm (`?roundup`, with editions line, gated everywhere; `bookHtml` escaped), #599 clarity-fair-juggler (lost pins freed on step exit), #592 fnlength-avatar (bodies identical, call order kept), #597 (test diet). Apart from 6 and 8. |
| #602 (merge train) | #586 beauty-river-stonemoss (build-time vertex colours), #589 nia-49 (types), #591, #587, #593 (tests only). |
| #598 (merge train) | #574 fnlength-homebase-2 (ten `home*.js` modules; state initial values match), #577 fnlength-pose (`posestates.js`, line-identical), #580 cat-sneeze, #582 nia-48, #576 (doc), #588 (test diet). Apart from 8. |
| #575 (merge train) | #567 nia-42 (types), #569 (doc). #568 long-leap-job's leak, editions line and `JOBS_KEY` bump are sound, apart from 1. |
| #571 (merge train) | #562, #565 nia (types), #564 (doc). |
| #566 (merge train) | #561, #563 nia (types; `audio` `null` became `undefined`, read only by `!audio`). |
| #559 world-plan-andean-terraces | Design doc and a mockup page. |
| #557 nia-38 | Types only. |
| #558 (merge train) | #555 phone-job-box-14px (CSS caps, toast tap, "one message at a time" rules on real classes), #556 (doc). |
| #554 (merge train) | #550 (design doc), #551 nia-36 (types, `audio?.`), #552 (test diet). |
| #419 catlogin-m6 | Privacy text, roadmap, iOS readme and migration comments; no SQL change (see the notes and carried-forward finding 10). |
| #549 (merge train) | #544 nia-35 (types), #546, #548 (test diet; two comment edits in farm files). |
| #545 (merge train) | #541, #543 nia (types; equivalent aliases), #542 (test diet). |
| #539 cat-request-pet-lean | `askpet.js`: a look-only head tilt and paw lift; offsets reset each frame. |
| #540 (merge train) | #455 cues-finds-errands (Twinkles on finds, one errand look, paw decals, shared-geometry guard; editions line updated), #535 nia-31 (types), #537 (test diet). Apart from 8. |
| #538 (merge train) | #533 moor-cloudshade-visible (shader patch, module state reset per build), #534 nia-32 (types), #536 (doc). |
| #531 nia-30 | Types only; the same values, read at the same point. |
| #532 (merge train) | #495 beauty-market-cobbles (chained `onBeforeCompile`, cache key), #528 beauty-reef-labdress (index range checked), #529 (doc). Apart from 7. |
| #530 (merge train) | #524, #525 nia (types; `bones?.[q]`, `audio?.`). |
| #527 (merge train) | #520 beauty-gorge-hangingferns (instanced, seeded), #522 (doc), #521 (test diet). |
| #523 (merge train) | #517 lighthouse-kitten-home (`?cues=1` keeper cues, lazy chunk; guarded against a late import, disposed), #516 (doc). Apart from 8. |
| #519 (merge train) | #479 beauty-woods-fireflies (one Points object, hidden by day), #514 nia-25 (types). Apart from 3. |
| #515 (merge train) | #485 people-seaside-folk (one props mesh, disposed), #511 (doc), #512 nia-27 (types). |
| #513 (merge train) | #509 people-market-keepers (trade dress fields match the people kit), #508 nia-26 (types). |
| #510 (merge train) | #481 beauty-roofs-puddles (no collider, low tier disposed), #505 (doc). |
| #507 (merge train) | #500 cat-stalk-creep (look only; the stalk errand's `look` never takes over a job's notice), #499 beauty-moor (cairns and stone ring, triangles paid for), #501, #502, #503 (docs). |
| #506 (merge train) | #496 nia-23 (types), #498 (doc), baselines lowered. |
| #494 nia-22 | Types only. |
| #497 (merge train) | #488 cues-snowville (Lantern Night marks, `?cues=1`, editions line updated, lazy engine with `gone` guard and dispose), #493 nia-24 (types; `housenooks.js` aliases correct). Apart from 8. |
| #491 cat-scared-tremble | `scaredease.js`: look only, a no-op for remote cats and reduced motion, no allocation. |
| #492 (merge train) | #487 cloud-fnlength-boot (`main.js` `init` and `walkFrame` split; pure move, live thunks), #489 clarity-roofs-pigeon (fx registered in `showcues.js`), #490 nia-21 (types). |
| #484 test-diet-grids | Tests and test helpers only. |
| #486 (merge train) | #469 cat-shake-wet (`shakewave.js`, ends at rest), #470 beauty-park-dapple (one mesh, low tier skipped, freed at walk end), #482 nia-20 (types). |
| #483 (merge train) | #477 cat-stretch-wake (`stretchease.js`, acts only when `stretchT` is set), #475 nia-19 (types), #476, #478 (docs). |
| #480 (merge train) | #473 cat-swim (`swimpose.js`, one record per cat, skips Hagrid and the Reef's own swim), #474 (test diet). |
| #471 nia-18 | Types only. |
| #468 phone-small-taps | CSS only: 44 px hit squares. |
| #466 cloud-long-leap-job-design, #462 world-plan-aurora-bay, #460 playtest-script-extras | Docs only. |
| #467 (merge train) | #465 docks-harbour (merged into the docks mesh, animated in the gull shader), #464 goals-variety-places (wider goal draw, each type tested). |
| #461 (merge train) | #457 cloud-fnlength-homebase and #454 cloud-fnlength-ui (handlers and builders split; every old line present, live state through getters; one harmless `!== null` became `!= null`), #458 (doc), #456 (test diet), baselines lowered. |
| #459 (merge train) | #451 cues-stories-a (cue modules for seven stories), #452 cat-drink-lap (`restlook.js`, no allocation), #441 cloud-nia-cat (token streams identical), #450 (test diet). Apart from 4, 5 and 8. |
| #453 (merge train) | #442 to #445 review fixes (each re-read and confirmed), #447 (the 2026-12-09 review doc). Apart from 2 (#446). |
| #449 (merge train) | #439 juggler-look (costume and balls freed on dispose, `setPins` on resume), #440 nia-17 (types). |
| #437 (merge train) | #434 cat-gait-plant (`walkTrot` by ground speed), #435 cat-stair-climb (lazy, look only, no allocation). Apart from 8. |

No merge added an inline `on…=` handler, `eval`, a new inline script, or player text reaching HTML without `escapeHtml`. The new
`?switch`es (`?flow`, `?roundup`/`?roundupday`, `?teasel`/`?moonday`) and the new features (the Long Leap job, the sit-down
movement) have their `features/editions.json` lines. The only save-format change in range is format 9 (#570), with its doc entry.

## Suggested fix jobs

One per real finding, for HQ to queue. None is fixed in this PR.

| Job | Finding | Files | Done when |
|---|---|---|---|
| `long-leap-room-pick` | 1 | `src/game/walkjobs.js` (and/or `src/jobs/index.js`) | `can('longleap')` is false whenever `roomSeed` is set. A test shows `planJobs('roofs', { roomSeed, can })` gives the same pick with a trial-ready and a not-ready save, and never `roofs-long-leap` in a room. |
| `park-hint-once` | 2 | `src/placestory/park/index.js`, `src/placestory/park/help.js` | The card line is latched once per stage, or `asks` is cleared when it fires. A test meowing every 25 s near the oak sees the card once per stage. |
| `woods-fireflies-still` | 3 | `src/world/woodsfireflies.js` | Under reduced motion the companions are skipped, or their anchor is fixed at the first camera position. A test calling `userData.fireflies.update` with two different cameras and `reducedMotion: true` sees the same companion positions. |
| `cues-deco-hoist` | 4 | `src/world/crystalfest.js`, `src/world/snowvillefestival.js`, `src/fairfest.js`, `src/fairalive.js`, `src/world/housevoice.js` (optionally `src/cues.js`) | `deco(...)` colours are computed once per build, not per particle per frame; or `cuesOn()` caches its URL read when not forced. A test counts `URLSearchParams` constructions across 100 frames of the Crystal Cave festival and sees none. |
| `deep-help-dispose` | 5 | `src/placestory/longdry/deep.js`, `src/placestory/longdry/core.js` | `createDeepHelp` returns `dispose()`, which frees its Pillar, and `core.js`'s dispose calls it. A test with `?cues=1` sees no `cue:pillar` object left after the story is disposed. |
| `story-wear-format-note` | 6 | `docs/save-format.md` (doc only, no format change) | The format-9 log entry names `bloompin` and `shepherdsbell` as covered by format 9. `test/saveformat.test.js` stays green. |
| `oneline-jsdoc-readsource` | 7, and 2026-12-09 finding 11 | `src/world/reeflabdress.js`, `src/game/interacthandle.js`, `src/game/clanfight.js`, `src/game/clanfightstage.js`, `src/worldwalk/index.js` | No multi-line `/** … */` block remains in these five files: `grep -nE '^\s*/\*\*[^/]*$'` finds nothing. Prose moves to `//` and tags go on one line. The tests that read them (`reef.contract`, `clanmates`, the clan fight and world-walk pins) are green. |
| `cue-frame-alloc` | 8 (the `?cues=1` part) | `src/errands/cueerrands.js`, `src/cuetakes.js`, `src/placestory/*/cue.js` | `cardUp` reads a session flag instead of `querySelector`. Each `cue()` reuses its result and point objects. `grep querySelector src/errands/cueerrands.js` is empty, and the cue tests are green. |
| `farm-greenhouse-frame-alloc` | 8 (`?roundup`, `?teasel`) | `src/placestory/farm/rounds.js`, `farm/index.js`, `farm/scene.js`, `src/placestory/greenhouse/index.js`, `greenhouse/cue.js` | The hen and target lists are kept as reused arrays updated on change, not built per frame. The farm and greenhouse story tests are green. |
| `cat-pose-frame-alloc` | 8 (every player) | `src/cat/gait.js`, `src/cat/idlelife.js` | `strideFor` writes into a reused object, and the scratch and sneeze arrays are module constants. The cat pose tests are green, and the flat-trace fixtures are byte-identical. |
