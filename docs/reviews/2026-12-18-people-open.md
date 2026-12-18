# Review: the people-pass pull requests (2026-12-18)

Scope: nine people passes read together, for what a picture cannot show: the person budgets, the one shared test file
(`test/people.contract.test.js`) and the rules in `docs/superpowers/specs/2026-12-10-people-build-plan.md` sections 3 and 4.
Report only: nothing under `src/` or `test/` was changed. Checked on `origin/main` at `c5495ea0d` (which holds #1645, #1614,
#1609, #1597, #1595 and #1582) and, for the one open PR, on #1606's own head `7b468822b` (its two changed source and test files
dropped onto `main` in my own worktree, then put back).

The brief says nine passes but lists seven pull requests, and these are the ones read: #1645, #1614, #1609, #1606, #1597, #1595, #1582.
Earlier passes (for example the Docks fishmonger #1438 and the Neighbourhood grandpa #1439) were not in the list and were not read.

## Numbers, measured

| Check | Result |
|---|---|
| `PERSON_REAL_DRAWS` (`src/people/figure.js:19`) | 36, unchanged; every dress below takes exactly 36 real `Math.random` draws |
| Near / far triangles, Seaside fisherman as the PR's `FISHER_DRESS` (older) | 2,352 / 418 |
| Near / far triangles, Seaside fisherman as the game really builds him (recipe dress, adult) | 2,242 / 434 |
| Venice baker (new dress) / default adult | 2,410 / 466 against 2,348 / 438 (+62 near) |
| Fair teller (coat, skirt, long hair, bobble hat) / old dress | 2,522 / 486 against 2,348 / 438 (+174 near) |
| Lighthouse keeper (#1606: bob, cardigan) / old dress | 2,428 / 434 against 2,604 / 462 (−176 near) |
| Person ceilings | 2,800 near, 600 far: every figure is under both (the tallest is the teller at 2,522) |
| Market square people (`test/marketlive.test.js:416`) | 23,382 of 23,640, 34 meshes of 34, 0 casters. None of the seven touch the Market, so the number did not move |
| Contract tests on `main` | `people.contract` 33/33, `marketlive` 76/76, `venice.contract` 76/76, `jobskey` 2/2, `treehouse.contract` 226/226, `snowville.contract` 262/262. With #1606's two files laid over: `people.contract` 37/37 |
| `npm run filesize`, `npm run fnlength` on `main` | both ok. Touched files: `seasideacts.js` 538, `veniceacts.js` 168, `fairprops.js` 326, `lighthouseacts.js` 369 (372 on #1606), `greenhousegardener.js` 226, `treehousefolk.js` 160, `treehousevillagers.js` 109 lines; none is in a baseline, all under 800 |

## Findings

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1645 | `src/jobs/places/seasideacts.js:46-51` and `:532`; `src/jobs/places/seaside.js:94-97`; `src/jobs/kindslive.js:82` | `registerPersonDress('fisher', FISHER_DRESS)` is never used. `makeActor` applies a registered dress only when the spec has no `dress` (`!opts.dress`), and the Seaside recipe's `fisher()` spec already carries its own inline `dress` (and `kind: 'adult'`). So the PR changes nothing in the game. The contract rows pass because they read `FISHER_DRESS` straight into `personFor`, with `kind: 'older'`, which the actor never gets (`createPersonActor` puts the spec's `kind` after the dress) | The same fisherman as before (blue jumper `0x3e5a7a`, dark cap, no glasses, an adult), not the grey-haired older man with glasses in the PR's pictures | High | Open |
| 2 | #1609 | `src/jobs/places/fairprops.js:78-80` (the teller's `lookAt`) | The condition was turned round: it was `if (mode !== 'peer') base.lookAt(p)`, it is now `if (mode === 'peer') base.lookAt(p)`. The 'look' act (which puts her in `peer`) is what the job calls every frame with the cat's position (`kindslive.js:231`). So while she peers for her lost ball at the stand and the midway she now stares at the cat, fighting her own 2.2 s look timer, and while she waves the cat on (`wait`) she no longer looks at the cat | A fortune teller who is meant to search the empty stand and the midway keeps snapping her head to the cat; when she waves the cat over she looks past her | Medium | Open |
| 3 | #1609 | `src/jobs/places/fairprops.js:57,73,75,84` | The new `reveal` act and the `reveal` counter are dead: nothing in `src/` sends `act: 'reveal'`, and `reveal` is only written, never read | Nothing | Low | Open |
| 4 | #1606 | `test/jobskey.test.js:9`; `src/jobs/jobflag.js:31` | The job recipes changed (the ending function's source is in the hash) and the PR re-pinned the hash without bumping `JOBS_KEY`; the test's own message says to bump it. It is also now CONFLICTING with `main` (the key there is `j42:fc37d87a`), so the pin must be redone after a merge anyway | Two co-walkers on different builds are not told apart, so one may be offered the keeper ending the other does not run | Medium | Open |
| 5 | #1606 | `src/jobs/places/lighthouseacts.js` (head) `:303`, `:349` | The comment promises the keeper "reaching her hand up and putting them on with a small weight shift", but the code adds none: only `keeper.faceTo(cat)` each frame and a `reached` flag. `catDist` (`:349`) is computed and never used. `'cardigan'` is not a top kind the parts builder knows: `parts.js:247` treats any top that is not `tshirt` as a long-sleeve jumper, so the cardigan draws as a jumper | A keeper who turns to the cat, wears teal and has a grey bob; no reach, no weight shift, no cardigan edge | Low | Open |
| 6 | #1595 | `src/world/treehousevillagers.js:92` | The head tilt rotates every vertex with `py > 0.6`, about a point at 0.78. The shoulder ball (y 0.54 to 0.66), the collar (0.628) and, once raised, the waving arm all sit above 0.6, so they tilt with the head and slide away from the coat below them: up to about 3 cm at the 0.2 rad the baker uses. No test or picture covers a waving frame | A small tear or shear at the neck and shoulders while a villager waves | Medium | Unchecked (needs a waving-frame picture) |
| 7 | #1595, #1582 | `test/treehouse.contract.test.js:892-907`; `test/snowville.contract.test.js:2436-2446` | The Treehouse row is named "each villager differs from the others in at least two fields" but only asserts five meshes with vertices, so it passes with five identical villagers. The Snowville row compares the two kids but only checks the postman exists. #1582 is also a test-only change: the look it names was not made in that diff | Nothing today; a later change that makes villagers identical would pass | Low | Open |
| 8 | #1614, #1645 | `test/people.contract.test.js:392-436`; `test/venice.contract.test.js:237-248`; `src/jobs/places/veniceacts.js:54-58` | The baker rows copy `BAKER_DRESS` into the test (it is not exported), so the test cannot notice the real dress drifting; its draw rows use `<= 36` although the measured count is exactly 36 (`:47` uses `toBe`); `m` and `defaultLook` are unused; the baker's "faces north" is not asserted (the Venice test checks only the actor type) and `opts.yaw ?? Math.PI` never applies, because the recipe passes `yaw: 0`. The fisherman rows sit inside the describe named "Venice baker pass", and `FISHER_DRESS` is a static import of a jobs module at the top of the people contract file (the Lighthouse rows use a dynamic import) | Nothing | Low | Open |
| 9 | #1645, #1614 | `tools/verify/people-seaside-fisherman-shot.mjs:32`; `tools/verify/people-venice-baker-shot.mjs:32` | The flag is `--use-angle=swiftswift` (a typo for `swiftshader`). In both pages the "point" and "wave" views are `mode: 'wave'`, not the job's `show` pose | The pictures in these PRs may not be of what the game shows (see finding 1) | Low | Open |
| 10 | #1597 | `src/world/greenhousegardener.js:104,113-115` | The new bend lowers only the apron dot (`- bend`), not the face or hat, so the "forward bend" reads as the apron sinking under the head; there is no test for any of the new motion. The motion itself is correctly all behind `!still` | A gardener whose middle sinks a little while the barrow rolls | Low | Unchecked (needs a picture) |

## Ready for the owner's picture check

- **#1645** (Seaside fisherman): **no**, because the look is not what the game builds (finding 1); his pictures show the table dress, not the in-game one.
- **#1614** (Venice baker): **yes**: the dress goes through `createPersonActor`'s `dress`, the baker is posed by the pose module only, and the figures are under the ceilings (2,410 near).
- **#1609** (Fair teller): **no**, because the look is fine but the `lookAt` condition is reversed (finding 2) and a still picture will not show it.
- **#1606** (Lighthouse keeper): **no**, because it conflicts with `main` and needs the jobs key bumped and re-pinned first (finding 4); the look itself (bob, grey, teal, 2,428 near) is within budget.
- **#1597** (Greenhouse gardener): **yes**, with one frame of the barrow at its peak, since the apron-only bend (finding 10) is a look question.
- **#1595** (Treehouse villagers): **yes**, provided one picture is of a waving villager close to the neck (finding 6).
- **#1582** (Snowville villagers): **yes**: it is a test-only change, there is nothing to see.

## The rules in sections 3 and 4

Gait and the sky glance (`gait`, `calm`) are not in the code yet (`PoseSpec`, `src/types/people.d.ts:87`, has no such field; slice 1 of the plan is not built), so no pass can break "gait only on walking" or "calm: false". What can be checked today:
- No pass writes a pose by hand: all four person passes (#1645, #1614, #1609, #1606) go through `createPersonActor`, which calls `pose()`, `applyPose()`, then `stepGaze()` in that order (`src/jobs/actors.js:232-244`), so section 3's layer order holds.
- The job actor's idle glance runs only when `spec.mode === 'stand'` and no look target is set (`actors.js:190,241`), which is the "idle only on standing" rule in advance; a person with a gaze target does not get it. #1606's keeper now always has a target in the ending (the cat) and #1609's teller in `peer`, so both are correct on this point.
- No pass puts a coat or skirt on someone who walks: the teller and the keeper only turn, wave and stand (clash 7 does not apply).

## Checked, nothing found

- `PERSON_REAL_DRAWS` stays 36 and every changed dress takes exactly 36 real draws.
- Near and far triangle ceilings (2,800 / 600) hold for every dress above; the Market square's people total is unchanged at 23,382 of 23,640.
- Rows do not collide: no two rows added by these passes share a name, and every new person row is a row in `test/people.contract.test.js` (or the area's own contract file), not a new test file. (`an explicit kind decides the pair, not the spot hash` appears twice in that file, at `:125` and `:231`; both were already there, neither is from these passes.)
- Nothing is created every frame: no new object, array or closure in any per-frame path of #1606, #1609, #1597 or #1595 (the dress objects are made once per actor or at module load; `FISHER_DRESS` and `KEEPER_DRESS` are frozen). `treehousevillagers.js` `set()` still builds its cache key string each call, as before.
- Reduced motion: #1606's `faceTo` snaps under reduced motion (`actors.js:80-83`) and the glasses are on at once; #1597's new bend, head turn and can lift are all behind `!still`; #1595's head tilt is zero when still (the lighter is hidden when still); #1609's `reveal` runs nothing.
- `filesize` and `fnlength` are green on `main`; no touched file is near a limit.
- No children's names, ages or grades in any of the seven diffs; no `src/` change outside the files named; start-up size was not measured (the people code is lazy, and no start-up file is touched).

## Suggested fix jobs

- **people-fisher-dress-wired** | src/jobs/places/seaside.js, src/jobs/places/seasideacts.js, test/seaside.contract.test.js (or the area's jobs contract), test/people.contract.test.js | the Seaside lunch job's fisherman is built with the hand-made dress (jumper `0x5a7a9a`, cap, glasses, grey hair): drop the recipe's inline `dress` or the dead `registerPersonDress`, keep one; a jobs-level test builds the actor and checks its `look`; the `kind` the game really gives is what the row asserts; the picture is taken from the game's own actor
- **people-teller-look-fix** | src/jobs/places/fairprops.js, test/fair.contract.test.js | in `peer` she looks at the stand and the midway and ignores the cat; in `wait` she looks at the cat; the dead `reveal` is removed or wired; a test calls `lookAt(cat)` in each mode and checks where she looks
- **people-keeper-rebase** | src/jobs/jobflag.js, test/jobskey.test.js, src/jobs/places/lighthouseacts.js | #1606 merges `main`, bumps `JOBS_KEY` and pins the new hash, the cardigan is either a real top kind or called a jumper, the unused `catDist` is removed, and the comment matches what the code does
- **people-treehouse-head-tilt** | src/world/treehousevillagers.js, test/treehouse.contract.test.js | the head tilt moves only head vertices (the shoulders, collar and raised arm stay joined to the coat), a row measures the largest vertex gap between a waving and a still villager under 1 cm, and the "told apart" row compares the five villagers' coat, apron and hat fields
- **people-contract-rows-tidy** | test/people.contract.test.js, test/venice.contract.test.js, test/snowville.contract.test.js, tools/verify/people-seaside-fisherman-shot.mjs, tools/verify/people-venice-baker-shot.mjs | the baker and fisherman rows read the real dress (export it), draw rows use `toBe(PERSON_REAL_DRAWS)`, unused variables go, the fisherman rows get their own describe, the `swiftshader` flag is spelled right, and the Snowville row compares the postman too
