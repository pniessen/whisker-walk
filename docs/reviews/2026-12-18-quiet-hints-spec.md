# Review: the quiet-hints design against the code (2026-12-18)

Spec: `docs/superpowers/specs/2026-12-12-quiet-hints-design.md` (QH). Checked on `main` at `85b26a4d5`. Slices on `main`: 1 (#1478), 2 (#1480), 3 (#1484),
4a (#1506, goal tags, Crystal pillar, star pin), 4b (#1516 and the three finds commits). Branches `quiet-hints-slice4a`, `4a2`, `4a3`, `4b` are in
`~/tripq/started.txt`; only `4a3` and `4b3` reached `main`.

## The headline finding

The tier **decision** is built (`src/cuetier.js` `decide`, called from `limitMarks`, `src/cuemarks.js:75-79`), and the **tags** are on nearly every maker.
But **nothing reads the result**. `grep -rn "\.tier\b" src` finds no reader of `Mark.tier` outside `cuetier.js`; the show/hide loop in `limitMarks`
(`cuemarks.js:82-91`) still uses the old rule (2 stars, 1 ring set, `STARS`, `STAR_RANGE`, `RING_RANGE`). `quietLayer` is an empty placeholder
(`cuetier.js:80-83`: "tier 2/3 rendering is Slice 2+"), so **no tier-2 ring and no tier-3 pip is ever drawn**. A child sees today what the
2026-12-10 cap gave: at most two stars, so the "five stars in the Market" request (QH Why) is **not yet answered**, only prepared. The design's
section 2 is therefore "decided, not drawn".

## Rows

| QH section | Statement | Verdict | Proof |
|---|---|---|---|
| Why, "not reproduced" / slice 0 census | a headless census of the Market with a Race, every mark named | **not built** | no census table in any merged slice; nothing under `docs/` or `test/` names it |
| 1a rows 1-7 | cue language in `cuemarks.js` / `cuesigns.js` | **built** (as before the spec) | `twinkle` `cuemarks.js:110`, `pillar` `cuesigns.js:14`, `callRings` `cuesigns.js:41`; `pawTrail` and `burst` unchanged |
| 1a, `Mark` gains `tag` and `tier` | | **built** | `cuemarks.js:33` (`tag?`, `tier?`) |
| 1a, defaults derive from `job` | default tag `{cls:1,next:true}` for job else `{cls:3}` | **built** | `cuemarks.js:122`; Pillar default `{cls:2,next:true}` `cuesigns.js:25`; rings `{cls: job?0:4}` `cuesigns.js:49` |
| 1b rows 8-13 (Race, errand marks) | race hoops left alone (risk 3) | **built as designed** (nothing to do) | `race.js` untouched by tier work; errand Twinkles carry `{cls:2, task:'errand:<kind>', next:true}` `errands/cueerrands.js:112` |
| 1c rows 14-20 (jobs) | stars tagged `cls 1`, first of `stepTargets` is next; troubles ambient | **built (tags)** | `jobs/cuejob.js:187` (`task: recipe.id, next: n === 0`), Pillar `:201`, troubles `{cls:4}` `:278` |
| 1d row 21 (stories) | `syncStars` `{cls:0, task, next: i===nearest}`, caller rings, Pillar | **built (tags)** | `placestory/cuestory.js:52`, `:138`, `:180` |
| 1d, "all down while a job is open" removed from `cuestory.js` | | **built** (the special case is gone from the file) | no job reference in `cuestory.js` outside the glimpse imports; but the shared rule that was to replace it does not draw anything (see headline) |
| 1e row 22 (goal Pillar) | `goalMarkNow` passes `{cls:2,next:true}`; "step aside" replaced by the shared rule | **partly** | `GOAL_TAG` `cuegoallive.js:11`, used `:27`; the old `other()` / `busy` step-aside is **still there** (`cuegoallive.js:19,24`) |
| 1e row 23 (Crystal meow ring, gap A) | becomes the Pillar | **built** (4a) | `docs/cue-coverage.md` section 4 and table 2; "deeper" errand Twinkles still open (gap A rest) |
| 1e row 24 (goal lines, DOM) | kept | built (unchanged) | n/a |
| 1e row 25 (find Twinkles) | tag class 3; finds for places that have none | **partly** | class 3 `cuetakes.js:45`, `greenhousecues.js:62`; Jungle, Snowville, Treehouse added in 4b (`junglefinds.js`, `snowvillefinds.js`, `treehousefinds.js`); House, Farm, Fair, Lighthouse, Moon, Roofs still none (gap F, owner's yes, risk 4) |
| 1e row 26 (collectibles) | class 3 | **built** | `cuecollectibles.js:51` |
| 1e row 27 (place errand glints) | class 2 | **built** (Market) | `world/marketcues.js:62-63` (`errand:glove`, `errand:bell`); Crystal glove, Reef shell not checked one by one |
| Slice 2 file `jungleclarity.js` | a tag | **built** | `world/jungleclarity.js:23` (`cls:0`, a mango as story-class: differs from the spec's class 3, harmless until tiers draw) |
| Slice 2 errands `brave.js:91`, `stalk.js:111` | only if owner answers gap E | **not built** | both lines still as in `cue-coverage.md` section 5 |
| 1f rows 29-30 (decoration) | untouched; Market lantern dim (risk 5, owner's yes) | **built** (4b) | `world/marketdusk.js:11-21` dims to 0.3 when `hintsVisible`; `marketlifeparts.js:99` reads `cue:twinkle` visibility (it reads what **shows**, so it works without tiers) |
| 1g (worlds without marks) | nothing to do | built (nothing) | n/a |
| 2.2 tier 1 look + opacity-only pulse that survives reduced motion | | **not built** | Twinkle still scales, and is still under reduced motion: `cuemarks.js:124,129`; risk 2 is undecided |
| 2.2 tier 2 (ground ring) and tier 3 (pip) | | **not built** | `quietLayer` placeholder `cuetier.js:80-83`; no `RingGeometry` / instanced layer exists |
| 2.3 cap of 1 (2 in reach) | | **partly** | `FULL_MAX=1`, `FULL_MAX_REACH=2.5` `cuetier.js:5`; but `tier` is not applied, so the live cap is still 2 stars (`cuemarks.js:29`). `reach` is never set by any maker (grep `reach:` in tags finds none), so the "in reach" case is dead |
| 2.3 class order, task winner | | **built in `decide`**, not drawn | `cuetier.js:28-40` |
| 2.3 loser drops one tier | | **built in `decide`**, not drawn | `cuetier.js:55` |
| 2.3 distance bands 6 m / 15 m with hysteresis | | **built in `decide`**, not drawn | `cuetier.js:5,6,50-54`. Note: the hysteresis keeps the last tier only when both distance and time have barely moved, a simpler rule than the spec's |
| 2.3 `tierOf` pure helper | | **partly** | `cuetier.js:76`: ignores `tag` and `held`, so it cannot give tier 1 |
| 2.3 `decide` also sets "0: off" | | built | `d > PIP_FAR` gives 0 `cuetier.js:23`. This is stricter than the spec's "pip beyond 15 m": beyond 15 m a tagged mark is **off**, not a pip (differs from QH 2.2 tier 3) |
| 2.4 `?cues=0` never loads the module | | **built** | import only inside `if (cuesOn())` `cuemarks.js:75`; fallback test `test/cuetierfallback.test.js` |
| 2.4 TV scale / Board | 1.4 x ring, opacity floor | **not built** | no quiet layer |
| 2.4 star pin | no module outside the mark files builds a four-point star | **built** | `test/cuedeco.test.js:196-218`; `docs/pin-tests.md:156`; exception list holds `jobs/sparkle.js` |
| 3 `src/cuetier.js` exports | `CLASS`, constants, `decide`, `tierOf`, `quietLayer` | **partly** | file exists, 83 lines; `quietLayer` empty |
| 3 lazy loading, start-up 0 kB | | **built** | `cuetier.js` is imported dynamically from `cuemarks.js:78`; `cues.js` untouched |
| 3 `createTakeMarks.set(id, at, tag)` | | **built** | `cuetakes.js:45` |
| Slice 1 tests | rows in `cuelimits.test.js` for cap 1, class order, hysteresis, reduced-motion pulse, Market fixture | **not built** | no test calls `decide` or `tierOf` (only `cuetierfallback.test.js` and the star scan mention `cuetier`); `cuelimits.test.js` has no tier row |
| Slice 3 tests | story with five takes shows 1 star + 4 rings; trouble pip at 20 m | **not built** | same reason; cannot hold until rings are drawn |
| Slice 4 Crystal ring to Pillar, pin test | | **built** | see rows above |
| Slice 4 finds for the six places without | | **not built** | gap F |
| Owner picture-checks (slices 1, 2, 3) | | **not on record** here | nothing to check yet: no look changed in slices 1-3 |

## What is left, in order (each one job)

1. **Read the tier.** In `limitMarks`, show a mark at full strength only if `m.tier === 1` (keeping the 8 m range and view test), so the cap of 1 is real. Add the rows to `test/cuelimits.test.js`: cap 1, class order story > job > errand > find, distance bands, the Market-with-a-Race fixture. Keep `STARS`, `STAR_RANGE`, `RING_RANGE` exported. Weight 2. Needs the owner's answer to risk 6 (cap 1 or 2); default 1.
2. **The census** (slice 0): a headless picture of the Market with a Race running, every mark named. Report only, no code. Weight 1.
3. **Build `quietLayer`**: tier 2 ring (`RingGeometry(0.42,0.5,24)`) and tier 3 pip as two instanced meshes per scene, still, family colours, dark outer edge. Weight 3, a look job: pictures at phone and TV size. Do not hide the old marks until job 4.
4. **Hand tier 2 and 3 marks to the layer** and hide their sprites; the cross-fade on promotion (0.4 s, 0.15 s under reduced motion). Weight 2, look job.
5. **Settle beyond 15 m**: `decide` turns marks off past `PIP_FAR` where the spec says a pip. Decide (risk 4, the owner's yes) and fix `cuetier.js:23`. Weight 1.
6. **Pulse under reduced motion** (risk 2, owner's yes needed): opacity-only breath on tier 1, no scale. `cuemarks.js:124,129`. Weight 1.
7. **Reach**: no maker sets `tag.reach`, so a thing she can press is not forced to tier 1. Pass `reach` from `cueerrands.js` (press reach) and the take marks. Weight 1.
8. **Goal places on the shared rule**: delete `other()` / `busy` in `cuegoallive.js:19,24` once job 1 is in. Weight 1.
9. **`tierOf`**: make it use the tag and `held`, or delete it and the export. Weight 1.
10. **Gap E**: `brave.js:91` and `stalk.js:111` (needs the owner's answer). Weight 1.
11. **Gap F finds** for House, Farm, Fair, Lighthouse, Moon, Roofs (owner's yes, risk 4). One place per job.
12. **Gap A rest and gap B** from `docs/cue-coverage.md` (Crystal "deeper" errand, Reef wreck hunt): not quiet-hints, but they are the marks that will need tags.

Order reason: 1 changes what shows with no new art; 3 and 4 need pictures; 5 to 7 are small and can run beside them.

## How this was checked

Read, not run: `src/cuetier.js`, `cuemarks.js`, `cuesigns.js`, `cuegoallive.js`, `cuetakes.js`, `cuecollectibles.js`, `placestory/cuestory.js`, `jobs/cuejob.js`,
`errands/cueerrands.js`, `world/marketdusk.js`, `marketcues.js`, `jungleclarity.js`; greps for `.tier`, `tag:`, `reach`, `cuetier` in `src/` and `test/`;
`git log origin/main --grep` for the slices. No pictures were taken, so what a child sees was reasoned from code, not looked at.
