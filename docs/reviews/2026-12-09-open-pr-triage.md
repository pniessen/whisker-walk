# Open pull requests: what is stuck and a merge order (2026-12-09)

A read-only look at every open pull request, against `main` at `31276961c` (about 21:00 US Eastern, 2026-12-09). Nothing was merged,
closed, commented on or pushed to any of them. The queue moves fast: check a row again before acting on it.

## Summary

**95 open.** 63 are ready (green and mergeable), 7 had CI running, 13 conflict with `main`, 4 have only a red check,
2 are green but waiting (#560 for review fixes, #720 for the owner's pictures), 6 are drafts. (#376 is a draft that also conflicts; #729 is red and also held.)
#657, #676 and #680 merged while this was being written and have no row.

The merge step is full mostly because of PRs that are already green, not because of stuck ones: merging groups A and B below clears
about 28 with no refresh.

Do these first:

1. Merge group A (docs, designs, tests), then group B (types).
2. Merge #390. It is green and it is the base of six other map PRs.
3. Queue jobs for the six with nothing that can run: #409, #410, #412, #560, #590 and #696.
4. Check that the "claimed" jobs really are running somewhere (see below).

## How to read the table

- **Conflicts** were checked with `git merge-tree --write-tree origin/main <PR head>` for every PR.
- **Job**: "queued" is in the box queue and not started; "claimed" is in the box's `skipped.txt` with no agent run on the box, which
  the refill log takes to mean another machine has it. That could not be verified from the box.
- "Stacked" means the branch carries commits of #390.

## Every open PR

| PR | Title | State | What unblocks it | Job |
|---|---|---|---|---|
| #65 | Fun, engagement and retention review (December 2026) | draft | Report only; its body says it is not meant to merge as it stands. Follow-ups are tracked in `docs/review-followups-status.md`. HQ/owner: keep open, or close once read. | none |
| #66 | Player guidance standard and audit of every story and job step | draft | As #65: report and guidance standard, not on `main` in any other form. | none |
| #376 | Android edition: a thin shell around the game (family install, step 1) | draft; conflicting (`src/main.js`) | Refresh. Stays a draft; Android downloads are on the HELD list. | `refresh-376-1209` (claimed) |
| #390 | World map wave 2, S0: seams for the living map (nothing visible) | ready | Nothing. Merge first in the map group. | none needed |
| #394 | Types: noImplicitAny step 12, src/jobs/ (2,655 errors to 0) | conflicting (`src/jobs/places/snowvilleacts.js`) | Refresh. | `refresh-394-12092012` (claimed) |
| #395 | World map wave 2, S3: place flags and the picture card | stacked on #390; green | The red `test (2)` was fixed while this was written. Refresh after #390 (`scripts/tvfonts.mjs`, `src/worldwalk/index.js`). | `fix-pr395-map-story` (finished) |
| #396 | World map wave 2, S2: day and night on the map | stacked on #390; conflicting (`docs/editions.md`, `scripts/tvfonts.mjs`, `src/worldwalk/index.js`, `scene.js`) | Refresh on top of #390. | `refresh-396-1209` (claimed); old `refresh-396` can never start |
| #398 | World map wave 2, S1: the map's landmarks move | ready; stacked on #390 | Green now. Once #390 lands it conflicts in `docs/editions.md` and `scripts/tvfonts.mjs` (both generated): refresh, then merge. | none queued for that second refresh |
| #405 | noImplicitAny step 13: type src/game/ (1,954 → 1) | ready | Nothing. Merge early: 72 files, it has been refreshed more than once. | none needed |
| #409 | World map wave 2, S4: the map remembers, and invites | stacked on #390; conflicting (`scripts/tvfonts.mjs`, `worldwalk/index.js`, `scene.js`) | Refresh after the map PR before it. | **none that can run** (`refresh-409` waits on a skipped job) |
| #410 | World map wave 2, S5: gate reveal and zoom levels | stacked on #390; conflicting (`scripts/tvfonts.mjs`, `src/tv/fonts.css`, `worldwalk/index.js`, `scene.js`) | Refresh after the map PR before it. | **none that can run** (`refresh-410` waits on a skipped job) |
| #412 | World map wave 2, S6: the Board's table map | stacked on #390; conflicting (`scripts/tvfonts.mjs`, `src/tv/fonts.css`, `worldwalk/index.js`, `scene.js`) | Refresh after the map PR before it. | **none that can run** (`refresh-412` waits on a skipped job) |
| #415 | noImplicitAny step 15: type the largest top-level src/ files (42,524 → 39,273) | conflicting (9 `src/` files and 2 score files) | Refresh. | `refresh-415-1914` (claimed) |
| #416 | noImplicitAny step 14: type all of src/ui (1362 errors to 0) | conflicting (9 `src/ui/` files and 2 score files) | Refresh. | `refresh-416-1914` (claimed) |
| #526 | Neighborhood beauty pass: worn pavements and a wet sheen on the puddles after rain (NBH-3) | red check: `test (4)` | `test/waterlooks.test.js`: Neighborhood build draws 4512 random numbers, pinned 4496. Branch has not moved since the job was queued. | `fix-pr526-water-draws` (claimed) |
| #547 | People pass: the Fairground visitors, dressed and carrying things for a day at the fair | ready | Nothing (people pass; forward its pictures). | none needed |
| #560 | New world: Harvest Hollow, slice 1 (the place, behind ?hollow=1) and the world generator | ready by checks; **review fixes outstanding** | The queued generator fixes (typed `build`, apostrophe in names, switch-name clash) are not on the branch. Merge after they are. | **none** (`fix-560-gen` stopped, exit 143, empty result) |
| #572 | noImplicitAny step 43: type the birthday Gathering, the Reef seals and the Moor dressing | conflicting (`scripts/typecheck-nia-baseline.json` only) | Refresh: take `main`'s score file. | `refresh-nia-world-four` (claimed) |
| #573 | Cue language on for everyone (?cues=0 turns it off) | ready | Nothing. The body says two late fixes have no pictures: forward that with the merge note. | none needed |
| #579 | noImplicitAny step 46: type the Neighborhood street, the Rooftops plan and the Crystal seasons | conflicting (`scripts/typecheck-nia-baseline.json` only) | Refresh: take `main`'s score file. | `refresh-nia-world-four` (claimed) |
| #583 | noImplicitAny step 45: type the cosy den, the Moon robots and the house voice | ready | Nothing. Conflicts with #725 in `src/world/housevoice.js`: whichever lands second needs a refresh. | none needed |
| #584 | Den style packs, slice 1: four themed rooms (behind ?denpacks=1) | conflicting (`docs/save-format.md`, `test/holidayformat9.test.js`); save format | Renumber format 10 to 11 (`main` has 10). Save change approved in principle: merge after HQ trap-check, owner has pictures, tell him after. | `refresh-584-fmt11` (claimed); verdict from `review-save-prs` (claimed) |
| #590 | Test diet step 10: fold the Park tests into one contract | red check: `test (1)` cancelled at the 30 min limit | The other three shards took under 11 min. Merge `main` (364 commits behind) and re-run; if it still overruns, find the hang. | **none** |
| #595 | Moon beauty pass: Star Hill cairns, flag shadows and dust (MON-1) | ready | Nothing (beauty pass; forward pictures). | none needed |
| #605 | noImplicitAny step 55: type the Reef lab plan, the Farm beauty pass and the Market plan | conflicting (nia score file, `src/world/farmbeauty.js`) | Refresh; type what `main` added to `farmbeauty.js`. | `refresh-nia-world-four` (claimed) |
| #606 | noImplicitAny step 52: type the Rooftops birds, the Moon robot parts and the Reef selkie | CI running (refreshed on `main`) | Merge when green. | `refresh-nia-world-four` (pushed) |
| #611 | Test diet step 14: fold the small Den tests into one Den contract | ready | Nothing. | none needed |
| #615 | Cat motion: the cat lowers herself into the nap and gets up from it (look only) | ready | Nothing (cat motion: forward its pictures first, lane L3). | none needed |
| #626 | Park beauty pass: sun glints on the duck pond and the fountain basin | ready | Nothing (beauty pass; forward pictures). | none needed |
| #650 | Old House beauty pass: cat toys and scratch wear in the rooms (HSE-2) | ready | Nothing (beauty pass; forward pictures). | none needed |
| #659 | noImplicitAny step 80: type the River clumps, the Snowville sounds and the Snowville vista | ready | Nothing. | none needed |
| #673 | Cat pose(): stop building a 27-field object every frame for every cat (old-iPad memory churn) | ready | Nothing. | none needed |
| #674 | Clarity: the Old House toy-mouse job, Mochi in view at the start and a way up the stairs you can see | conflicting (`test/jobskey.test.js`) | Refresh after #733, which also moves the job tag; the new tag must be higher than both. | `refresh-674-1209b` (queued) |
| #679 | Test diet step 21: fold three small Mochi tests into one Mochi contract | CI running (`main` merged in) | Merge when green. | none needed |
| #684 | Design: Diwali, a festival of little lights (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #685 | Clarity: the Rooftops story, taking the bell is seen, heard and shown on its way to the loft | ready | Nothing. | none needed |
| #686 | noImplicitAny step 82: type the Marsh life, Woods beauty and Treehouse surprise | ready | Nothing. | none needed |
| #688 | noImplicitAny step 81: type Jungle beauty 16, the Crystal deep parts and the Moon sled | ready | Nothing. | none needed |
| #689 | Daily code review 2026-12-10: the merges since #433 | ready | Nothing (review doc). | none needed |
| #690 | Design: the Fjord Harbour, a ferry-and-fish-racks world, and whether to build it (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #691 | Design: the holiday calendar, one year on one page (windows, shelves, clashes, save step and build order) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #692 | Design: Cat Day, a summer day that celebrates the cats (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #693 | Design: Tulip Polder, a spring world of flower fields and windmills (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #694 | Paws: no double charge when two devices merge; walk total counts earnings only | ready | Wait for the save-PR review verdict. Conflicts with #405 in `src/game/walkresume.js`. | `review-save-prs` (claimed) |
| #695 | Tests: den wish and cart buy buttons, place unlock areas, priced ids never silently vanish | ready | Nothing (tests only). | none needed |
| #696 | Save codes: share the cat, not the player secret | conflicting (`src/catkey.js`); needs the owner (privacy wording) | Refresh on #677 (merged). Its body says `docs/PRIVACY.md` will no longer match: only the owner changes that, so ask before merging. | **none** for the refresh; review: `review-save-prs` (claimed) |
| #697 | Test diet: fold four small Fair-story tests into one contract | ready | Nothing (test diet). | none needed |
| #698 | Faster heavy tests, round 3 (same checks, same assertions) | ready | Nothing (test speed). | none needed |
| #699 | Test diet: fold seven small TV tests into one TV contract | ready | Nothing (test diet). | none needed |
| #700 | Test diet: act on the duplicates report, fold the Fair footprints and Gorge meadow tests into their contracts | ready | Nothing (test diet). | none needed |
| #701 | Spike (do not merge): loading screen, flat drawn cat | draft spike; superseded by #729 | Close once the owner has compared the two loading screens. | none |
| #702 | Design: the Den shop on a phone, one thing at a time (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #703 | Walkable map follow-up 3: a Settings row for the map style | ready | Nothing. Merge after #390. | none needed |
| #704 | Spike (do not merge): loading screen, real 3D cat | draft spike; superseded by #720 | As #701. | none |
| #705 | Job cues: no page query and less garbage every frame | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #706 | Walkable map follow-up 5: thumbnails stay true | ready | Nothing. | none needed |
| #707 | noImplicitAny step 83: type the Rooftops beauty, the Reef eel ride and the Pines beauty | ready | Nothing. | none needed |
| #708 | Walkable map follow-up 1: locked-place look trial (?maplocks=) | ready | Green now; conflicts once #390 lands (map files). Refresh then. | none queued for that refresh |
| #709 | Design: the Postcard Album, one true fact and one thing to look for in every place (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #710 | First walks: the cat to say hello to shows as the corner map's one dot (code review finding 9) | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #711 | noImplicitAny step 84: type the Treehouse parts, the Crystal Cave decor and the Greenhouse plants | ready | Nothing. | none needed |
| #712 | Woods fireflies hold still with reduced motion (no more dots stuck to the camera) | ready | Nothing. | none needed |
| #713 | Walkable map follow-up 2: list-first fast path and Back to the last place | ready | As #708. | none queued for that refresh |
| #714 | noImplicitAny step 85: type the Jungle beauty 6, the Market fruit and the Crystal vista | ready | Nothing. | none needed |
| #715 | Less garbage per frame: the errands list, the greet cue and the two-cat moment | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #716 | Story cue marks: no per-frame garbage in the stars and the card check (code review finding 12) | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #717 | Cue language: a story goal that walks moves the help pin without restarting the help clock | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #718 | Cat walk and idle moves: stop making new objects every frame | ready | Nothing. | none needed |
| #719 | Fair co-op: the helter-skelter chute is taken from the moment a cat leaps for it | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #720 | Loading screen: the player's own cat walks in (3-D, behind ?splash=3d) | ready by checks; held by HQ for the owner's pictures | Owner sees the pictures. After #390 it needs `docs/editions.md` regenerated. | none |
| #721 | Fairground leaps: a straight-up leap keeps the cat's facing, as other ride leaps do | ready | Nothing. | none needed |
| #722 | Source-pin files: one-line annotations in the fight and world-map files, and a ratchet against new multi-line blocks | ready | Conflicts with #405 (`src/game/clanfightstage.js`) and #390 (`worldwalk/index.js`). Refresh after both. | none queued for that refresh |
| #723 | Design: Kwanzaa, seven nights of candles and colour (with picture mock-ups) | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #724 | Save format log: format 9 also covers the Moonflower Pin and the Shepherd's Bell | ready | Nothing (docs). | none needed |
| #725 | Festival sparkles: pick their colours once, not once per particle per frame | ready | Nothing. See #583. | none needed |
| #726 | Design: the next three cat motions (a curious head tilt, a meerkat peek, a sunny roll) with picture mock-ups | ready | Nothing (design doc; the owner reads it before any build, not before merge). | none needed |
| #727 | World map: no per-frame garbage in the hop and the camera glide (code review finding 12) | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #728 | Errand cues: no page query and less garbage every frame | ready | Nothing. | none needed |
| #729 | Loading screen: the player's own cat walks in (2-D, behind ?splash=flat) | red check: CodeQL; held by HQ for the owner's pictures | Fix `js/bad-tag-filter` at `test/splashshow.test.js:217`, then owner pictures. | `fix-pr729-codeql` (queued) |
| #730 | Round-up and Moonflower episodes: reuse their lists instead of making new ones every frame | ready | Nothing. | none needed |
| #731 | Walkable map follow-up 4: map accessibility pass | red check: CodeQL | Fix `js/incomplete-multi-character-sanitization` at `test/worldwalk.views.test.js:195`; then refresh after #390. | `fix-pr731-codeql` (queued) |
| #732 | Carried job items: the held boost no longer sticks after put-down (code review finding 6) | ready | Green. Shares status lines or code with others in its group (see merge train C). | none; HQ merge train |
| #733 | Rooms on the Rooftops: everyone is offered the same job (the Long Leap job stays solo) | ready | Nothing. Merge before #674 is refreshed. | none needed |
| #734 | Cat motion: a settled napping cat kneads the ground with her fore paws before she goes still (look only) | ready | Nothing (cat motion: forward its pictures first, lane L3). | none needed |
| #735 | World cue marks: reuse their points instead of making new ones every frame | ready | Nothing. | none needed |
| #736 | Blackbirds: the third-meow hint is said once per stage, even when meows are slow | CI running | Merge when green. | none needed |
| #737 | Source-pin files: one-line annotations in the interact handler and the reef lab dressing | CI running | Merge when green. | none needed |
| #738 | Bonus episodes: the 'what next' pointer no longer sends her back to the Farm or Greenhouse on the day she already did that stage | ready | Nothing. | none needed |
| #739 | Cat motion: stop the per-vertex Math.hypot garbage in the stride, landing and stretch normals (same numbers, far less garbage per walking cat) | ready | Nothing. | none needed |
| #740 | Design: Upstairs rooms 2 and 3 (with mock-ups to ask the children) | ready | Nothing (design doc). | none needed |
| #741 | Cat motion: the whiskers fan forward when she sniffs or stalks and lie back when she is scared (look only) | ready | Nothing (cat motion: forward its pictures). Conflicts with #734 in `src/cat/catlife.js`: whichever lands second needs a refresh. | none needed |
| #742 | Den beauty pass: dust drifting in the light at the den's entrance | CI running | Merge when green (forward its pictures). | none needed |
| #743 | Story cue marks: stop building new points and lists every frame | CI running | Merge when green. | none needed |
| #744 | Long Dry deep water: free its goal Pillar when the walk ends | CI running | Merge when green. | none needed |
| #745 | Design: the skateboard, a board mode for the walk | draft; needs the owner | Design only; its body holds it until the owner approves the design. | none |

## 1. Suggested merge order

Checked by merging the heads one after another with `git merge-tree` (a simulation, not a test run: each PR still needs its own green
checks, and only the score-file re-record is left to the merge queue).

**A. No overlaps, merge now (any order):** #689, #724, #684, #690, #691, #692, #693, #702, #709, #723, #726, #679 (when green), #697, #699,
#700, #611, #695, #698, #712, #740.

**B. Types:** #606 (when green), #659, #686, #688, #707, #711, #714, then #405. #583 goes here only if #725 can be refreshed
afterwards; otherwise merge #725 first and refresh #583 (types only, the cheaper of the two to redo).

**C. Small fixes from the code reviews.**
- Clean one after another: #673, #718, #730, #735, #725, #728, #736, #737, #721, #733, #719, #738, #739, #743, #744.
- One merge train, because they edit neighbouring status lines in `docs/reviews/2026-12-09-code-review.md`:
  #705, #732 (also `src/jobs/cuejob.js` with #705), #715, #716, #727, #710, #717 (with #719). Merged singly, each one after
  the first needs a refresh.
- #722 after #405 and #390.

**D. World map, one at a time:** #390, #703, #398, #395, #396, #409, #410, #412. Each from #398 on needs a refresh after the one before
it: they all edit the same `src/worldwalk/` files, `scripts/tvfonts.mjs` and `features/editions.json`. One job that walks the stack in
order will waste less than six jobs that each refresh against a `main` about to change.
Then #708, #713, #731 (after its CodeQL fix), one at a time: each conflicts with #390 and with the others.

**E. Player-facing:** #547, #595, #626, #650, #685, #706, #741, #742, #615, #734 (after #741, or the other way round: they conflict), #573 (forward pictures where the table says so).
#694 after its review and after #405. #733 then #674. #560 after its fixes. #729 then #720 after the owner has seen the pictures.

**F. Waiting on refresh, independent of the rest:** #572, #579, #605, #394 (types); #415 and #416 (types, large: do them early
once refreshed, they go stale quickly); #526; #590; #584; #696; #376.

## 2. Superseded or duplicated

| PR | Replaced by | Evidence | Suggested action |
|---|---|---|---|
| #704 (3-D loading-screen spike) | #720 | #720's body says it is "built from the #704 spike as real modules"; both carry `tools/verify/splash-3d-shoot.mjs` | Close when the owner has seen #720's pictures |
| #701 (2-D loading-screen spike) | #729 | #701 is one demo page under `tools/verify/` titled "do not merge"; #729 is the built 2-D loading screen with the design doc and tests | Close when the owner has seen #729's pictures |

Neither replacement is merged yet. No other open PR was found to be superseded:

- No head is a no-op against `main` (every clean merge changes the tree).
- The conflicting type PRs still have errors to remove: `main`'s nia score file still counts errors in their files.
- #590 is still wanted: `main` still has `test/parkoak.test.js`.
- #65 and #66 are the only copies of their reports; `07f84937c` tracks their follow-ups but does not replace them.
- #673 and #718, and #722 and #737, are pairs on one theme that touch different code; both of each are wanted.

## 3. Stuck with no job

| PR | Why nothing will happen | Job to queue |
|---|---|---|
| #409, #410, #412 | `refresh-409`, `-410`, `-412` wait in a chain behind `refresh-398`, which is in `skipped.txt` | One `refresh-map-stack-1210`: after #390 and #398, refresh #409, #410, #412 in turn (it can take #396 too if `refresh-396-1209` is not running) |
| #560 | `fix-560-gen` started 09:09 and stopped at 09:16 with exit 143 and an empty result; the branch has not moved since 08:02 and its `scripts/newworld.mjs` still has the old name check and untyped `build` | `fix-560-gen-1210` (the same brief). Every later world is built from this generator |
| #590 | No job names it | `refresh-590-park-oak`: merge `main`, re-run `test (1)`, find the hang if it overruns again |
| #696 | `review-save-prs` reviews it but pushes nothing | `refresh-696`: merge `main`, resolve `src/catkey.js` against #677. Ask the owner about the privacy wording before merging |

**Claimed, branch not yet moved: HQ please confirm these are running.** #376 (`refresh-376-1209`), #394 (`refresh-394-12092012`),
#396 (`refresh-396-1209`), #415 and #416 (`refresh-415-1914`, `-416-1914`), #526 (`fix-pr526-water-draws`), #572, #579 and #605
(`refresh-nia-world-four`, which has already pushed #606, so it looks to be running), #584 (`refresh-584-fmt11`), and the `review-save-prs` review.

**Needs the owner (CLAUDE.md "Ask the owner first"):** only #696, for the privacy wording its change makes out of date. #584 changes
the save format but is already approved in principle. No open PR changes `supabase/`, `.github/` or a secret.
