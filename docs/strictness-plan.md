# Strictness plan (P3-14): what each stricter TypeScript flag costs

> **Status, 2026-12-17:** `strictNullChecks` and the seven cheap flags of section 2 are on in `jsconfig.json`; `npm run typecheck` is at
> zero errors (baseline `{}`). `noImplicitAny` is under way (section 9): 8,892 errors in 509 files today, ratcheted by `npm run typecheck:nia`
> in CI. Not on: `noImplicitAny` itself, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`. Sections 1-8 and the step results in
> section 9 are dated measurements and plans, not today's numbers. The per-file `strictnull` guard was retired on 2026-12-01.
> Per section: [reviews/2026-12-10-typing-docs.md](reviews/2026-12-10-typing-docs.md), [reviews/2026-12-17-strictness-plan-doc.md](reviews/2026-12-17-strictness-plan-doc.md).


Measured on the tree as it stands (1,100 `.js` files under `src/`, 190 errors in 54 files in
`scripts/typecheck-baseline.json`). Method: for each flag, a copy of `jsconfig.json` with exactly that one flag added
(same `compilerOptions`, `include` pointed at this repo's `src` by absolute path), then
`npx tsc -p <copy> --pretty false`, counting `error TS` lines. Nothing in the repo was changed except this file.
Counts are **new total errors** (the 190 already there are included), so "added" = total - 190.

## 1. The flags

| Flag (alone) | Total errors | Added | Files with errors | Verdict |
|---|---:|---:|---:|---|
| (baseline, non-strict) | 190 | 0 | 54 | |
| alwaysStrict | 190 | 0 | 54 | free, turn on |
| strictBindCallApply | 190 | 0 | 54 | free, turn on |
| useUnknownInCatchVariables | 190 | 0 | 54 | free, turn on |
| noFallthroughCasesInSwitch | 190 | 0 | 54 | free, turn on |
| noImplicitReturns | 192 | +2 | 55 | trivial (`src/main.js:1367`, `:1377`: `walkFrame` and a callback return `false` on one path, nothing on another) |
| noImplicitThis | 209 | +19 | 56 | small: `src/nametag.js:629-678` (18, a function using `this` as a Sprite/Object3D), `src/world/builder.js:3493` (1). Fix with `@this {Type}` |
| strictFunctionTypes | 198 | +8 | 59 | small: tuple-destructuring callbacks `([x, z]) =>` passed to `.map/.filter` over `number[][]` in `cat/hen.js:494-495`, `world/moonfigures.js:108-109`, `world/pines.js:409,421`, `world/pinesstrips.js:114`, `clancats.js:505`. Fix by typing the tables as tuples or the callback as `number[]` |
| strictPropertyInitialization | n/a | n/a | n/a | TS5052: refuses to run without `strictNullChecks`. Also meaningless for plain JS (there are no class field declarations to initialise in checkJs). Skip. With SNC on: +0 (9,080 same as SNC alone) |
| exactOptionalPropertyTypes | n/a | n/a | n/a | TS5052: needs `strictNullChecks`. With SNC on: +11 (9,091). Cheap but only after SNC; low value |
| noUncheckedIndexedAccess | 190 | 0 | 54 | **No effect without SNC** (`undefined` is absorbed). With SNC on: 19,298, i.e. +10,218 on top of SNC. Do last, probably never repo-wide |
| **strictNullChecks** (SNC) | **9,080** | +8,890 | 528 | the valuable one; see section 3 |
| **noImplicitAny** | **46,252** | +46,062 | 1,015 | huge but mechanical, low value per error; see section 4 |
| `strict: true` (all) | 47,038 | +46,848 | 1,005 | roughly = SNC + noImplicitAny, NOT their sum (9,080 + 46,252 = 55,332): under SNC, `let x = null` stops being implicit `any` (the 4,753 TS7005 "Variable X implicitly has an 'any' type" errors turn into SNC errors instead), so the two overlap heavily |

All seven cheap flags together (alwaysStrict, strictBindCallApply, useUnknownInCatchVariables, noFallthroughCasesInSwitch,
noImplicitReturns, noImplicitThis, strictFunctionTypes) = 219 errors in 62 files (+29). Cheap flags + SNC = 9,108.

Zero-delta flags are zero because the code already behaves: no `catch (e)` reads `e.message` unguarded (164 catch
clauses, none break under `unknown`), no `.call/.apply/.bind` misuse, no switch fall-through, and every module is already
strict-mode ES (`module: ESNext`, so alwaysStrict is implied anyway).

### Per top-level directory (errors, flag alone)

| dir (js files) | baseline | SNC | noImplicitAny | strict |
|---|---:|---:|---:|---:|
| src/ root (220) | 21 | 1,713 | 7,360 | 7,063 |
| src/world (650) | 132 | 4,917 | 29,907 | 30,690 |
| src/ui (47) | 2 | 1,173 | 2,061 | 2,458 |
| src/game (42) | 8 | 579 | 1,975 | 1,842 |
| src/coop (25) | 6 | 379 | 865 | 788 |
| src/render (31) | 5 | 174 | 1,291 | 1,369 |
| src/cat (32) | 16 | 109 | 2,180 | 2,194 |
| src/people (9) | 0 | 22 | 395 | 409 |
| src/foundwear (30) | 0 | 4 | 124 | 126 |
| src/tv (11) | 0 | 10 | 93 | 98 |
| src/family (3) | 0 | 0 | 1 | 1 |

Per-directory counts for the cheap flags are the same as baseline except: noImplicitThis adds root +18 (nametag.js) and
world +1; strictFunctionTypes adds cat +2, root +1, world +5.

Top 15 files, strictNullChecks: ui/homebase.js 415, main.js 410, world/moonscope.js 210, ui/minimap.js 208,
coop/index.js 188, game/clanfight.js 175, game/guidewalk.js 128, audio.js 116, intruders.js 115, world/moonatlas.js 100,
world/houseparts.js 97, world/junglebeauty13.js 88, ui/catstage.js 79, ui/touchui.js 78, world/moonlaunchlive.js 78.

Top 15 files, noImplicitAny: world/builder.js 729, world/houseparts.js 669, world/roofs.js 659, main.js 518,
world/fairrides.js 475, ui/homebase.js 446, game/walk.js 336, cat/hats.js 331, world/marketparts.js 330,
world/moonscope.js 317, cat/model.js 305, world/farmparts.js 301, world/gorge.js 301, world/market.js 291,
world/caveroom.js 290.

Top files for the small flags: noImplicitThis nametag.js 18; strictFunctionTypes world/greenhousevoice.js 34 (baseline
already, flag adds nothing there), clancats/hen/moonfigures/pines/pinesstrips as listed above.

Distribution (how many files you can lock down cheaply):

| | SNC | noImplicitAny |
|---|---:|---:|
| files with 0 errors (clean today) | 572 of 1,100 (52%) | 85 (8%) |
| files with 1-3 errors | 173 | 107 |
| files with <= 10 errors | 318 | 273 |
| files with <= 30 errors | 450 | 562 |
| files with > 100 errors | 9 (1,965 errs, 22%) | 93 (18,583 errs, 40%) |

## 2. Recommended order

1. **Now, one PR, no code changes: alwaysStrict, strictBindCallApply, useUnknownInCatchVariables,
   noFallthroughCasesInSwitch** in `jsconfig.json`. Delta is 0, so it cannot regress anything, and it stops the
   silent-wrong patterns for new code (a `.bind` with the wrong argument list, an unguarded `e.message` in a catch,
   an accidental switch fall-through). Effort: 15 minutes.
2. **noImplicitReturns, strictFunctionTypes, noImplicitThis** (+2, +8, +19 = 29 errors, 8 files). One small PR, about
   1-2 hours (the `nametag.js` `this` needs one `@this` tag; the tuple callbacks need a `@type` on the tables).
   Do the noImplicitReturns pair first: `walkFrame` returning `false` vs nothing is a genuine API inconsistency
   (a caller that tests the result gets `undefined` on the second path; harmless today, confusing tomorrow).
3. **strictNullChecks** (+8,890). The only expensive flag that pays for itself: it is the one that finds
   "may be absent, then dereferenced". Reasoning for doing it before noImplicitAny: half the files (572) are already clean
   so the ratchet locks them on day one; the 9 files with > 100 errors hold only 22% of the errors; and most fixes are
   annotations that also help noImplicitAny later.
4. **noImplicitAny** (+46,062). Mostly missing parameter annotations (67% of the sample). It adds the least
   safety per error (an `any` parameter is no worse than the status quo), so do it as background work, driven by the
   ratchet, directory by directory, smallest dirs first, and only flip the repo-wide flag when the baseline is empty (that
   may be a year-scale goal or may never be worth it for `src/world`).
5. **exactOptionalPropertyTypes** (+11 after SNC) and **noUncheckedIndexedAccess** (+10,218 after SNC): only after SNC
   is repo-wide. noUncheckedIndexedAccess is the noisiest flag measured here (every `arr[i]` in hot geometry loops);
   recommend enabling only on `src/` rules/save modules via the per-flag ratchet (below) if at all.
6. `strictPropertyInitialization`: skip. `strict: true` becomes a one-line swap once 1-5 are done (it also turns on
   `strictFunctionTypes`, `strictBindCallApply`, `noImplicitThis`, `useUnknownInCatchVariables`, `alwaysStrict`).

## 3. strictNullChecks: what the 9,080 errors are

Error-code mix: TS2339 "property does not exist on type X" 3,961 (3,744 of them on type **`never`**), TS18047
"'x' is possibly 'null'" 3,116, TS2322 not assignable 879, TS2345 371, TS18048 "possibly undefined" 292,
TS2349 80, TS2531/2532 ~116.

Sample: 30 errors picked with a seeded pseudo-random draw over all 9,080 (seed 7), each read in context.

| Class | n of 30 | Share | Examples |
|---|---:|---:|---|
| Typing gap: module/closure variable declared `let x = null` (or `= []`) and assigned later, so TS narrows it to `null`/`never` and every later use is an error | 19 | 63% | `main.js:1618 session.tippables` (`never`), `coop/index.js:552/670`, `world/river.js:592`, `ui/visitcelebration.js:259`, `weather.js:459 prevFill`, `world/greenhouseguidelive.js:78`, `world/reefparts.js:56`; also `gatecross.js:255` (`isObj(ev)` is not a type guard) |
| DOM / canvas lookup that returns `T \| null` | 4 | 13% | `ui/minimap.js:405 ctx`, `world/moonscope.js:480 g`, `ui/homebase.js:1087 root`, `:1229 nearbyEl` |
| `find`/`Map.get` on a static table, possibly `undefined` | 4 | 13% | `world/snowvillesmall20.js:28`, `world/treehousecritters.js:219`, `world/treehousetrim.js:104`, `world/treehousestory.js:29` |
| Noise (cannot go wrong) | 2 | 7% | `junglebeauty13.js:120` (TS2358 instanceof), `reefwreck.js:87` (optional `g.z` that is always set) |
| Probable-safe on inspection, but not provable by TS | 1 | 3% | `game/clanfight.js:698 spot`: `stagePoses` only runs in `mode === 'fight'`, after `spot` is set |
| **Real bug** | **0** | **0%** | |

So about 63% are annotation work on `let x = null` declarations (there are ~969 unannotated `let x = null;` lines in
`src/`), 26% are lookups that need a guard or a cast, 7% noise, and **none of 30 was a real crash**. With 0/30 the
true real-bug rate is plausibly anywhere from 0 to about 10%; do not promise the flag will find a pile of bugs. Using
the whole error list instead of the sample: 3,744 (41%) are `never` errors, 3,564 (39%) are explicit "possibly
null/undefined", 1,772 (20%) other (assignments to `null`-typed vars, argument mismatches).

### Probable crash sites (honest list: none confirmed reachable)

I went through the whole error list looking for dereferences of values that can really be absent at runtime
(`getElementById`/`querySelector` chains, `.find()`/`.get()` results, `.at(-1)`, `.closest`). Result: no site that
crashes in a normal run. These are the **latent** ones, i.e. they throw if an invariant someone could break is broken
(missing markup id, renamed table row, empty list). Ordered by how easy the invariant is to break:

1. `src/world/traversalyard.js:236` `xs.get(c.id).points`: throws if `area.traversal.crossings` has an id that
   `YARD_TRAVERSAL.crossings` lacks (two tables kept in sync by hand).
2. `src/world/snowvillefolk.js:64,111`, `snowvillenight.js:56`, `snowvillesmall21.js:16`, `snowvillefestival.js:23`:
   `P.COTTAGES.find(c => c.id === 'x').yaw/.x`: throws at area build if a cottage id is renamed.
3. `src/world/pines.js:1057` and `src/world/moor.js:737`: `beds.find(([n]) => n === name)[1]`: same pattern.
4. `src/world/marketweather.js:258`: `SHOPS.find(s => s.id === 'fish').at` (and `'flowers'`).
5. `src/world/marketsound.js:69`: `MUSIC.notes.at(-1).at`: throws if the tune is ever empty.
6. `src/main.js:410`: `document.getElementById('homebase').classList` inside `homeClear` (the TV
   context's "is the home screen bare" check); the id is in `index.html` today.
7. `src/main.js:139-140,160-161`: `canvas`/`overlay` from `getElementById` used unguarded (`overlay.classList` in the
   no-WebGL branch). If `index.html` is edited or the script is ever loaded in another shell, the WebGL-failure message
   itself is what throws.
8. `src/ui/hud.js:344,359,360,418` and `src/ui/touchui.js:277`: `root.querySelector('#hud-viewfinder' | '#hud-crosshair'
   | '#hud-hint-pic' | '#hud-objective' | '#tui-pause')` used without a guard; I checked that every id is defined in the
   same module's template today, so a typo in a future edit is the only trigger.
9. `src/world/treehousefest.js:47,59` and `treehouseglow.js:45`/`treehousetrim.js:49`: `line.at(-1).x` on bridge
   line tables: throws on an empty line.
10. `src/ui/homebase.js:2185,2583`: `e.target.closest(...)` in a click listener on `root`. Safe because click targets
    on `root` are Elements; would break if the listener moved to `document` and fired for a `Document`/`Window` target.

Things that look scary in the error list but are NOT bugs: `audio.js` `ac` possibly null (88 errors: `ensure()`
either returns a context or the factory throws), `main.js` `renderer` possibly null (175-190, inside the `else` of
`if (!renderer)`, TS loses the narrowing across `init()`), `thumbnails.js` renderer (assigned inside `try` before use),
`ui/perfhud.js:143,154` and `ui/homebase.js:1469` (element created just above).
Treat this list as "worth guarding while annotating", not as defects found.

## 4. noImplicitAny: what the 46,252 errors are

Error-code mix: TS7006 "Parameter X implicitly has an 'any' type" 30,852 (67%), TS7005 variable implicitly `any`/`any[]`
6,702 (14%), TS2339 2,569, TS7031 binding element 2,098, TS7034 1,676, TS7053 index-with-string 1,395, TS7018 null-initialised
object property 593.

Sample of 30 (seeded draw, seed 11), classified:

| Class | n of 30 | Share | Examples |
|---|---:|---:|---|
| Parameter / destructured parameter needs an annotation | 20 | 67% | `player.js:638 dt`, `river.js:585 z`, `beachdress.js:530 a`, `farmsim.js:517 dt`, `world/holidayfinds.js:131 progression` |
| `let x = null` / `= []` variable (same pattern as SNC) | 6 | 20% | `weather.js:616 rain`, `coop/index.js:193 pick`, `main.js:1790 session`, `farmparts.js:379 P` |
| Object literal property initialised to `null` | 2 | 7% | `fight.js:41 won`, `tvseam.js:9 padConnect` |
| Index a table by a string/number key | 2 | 7% | `fairpals.js:245 due[id]`, `render/waterdress.js:858` |
| Fixable by one global declaration | 0 | 0% | |
| Real bug | 0 | 0% | |

Takeaway: it is almost all legitimate "write the type" work; very little is automatable by a global declaration. Two
partial automations exist: (a) the TypeScript "infer parameter from usage" codefix (`getCodeFixesAtPosition`
`inferFromUsage`) can fill many numeric `(x, z, dt)` parameters; review the diff, it guesses; (b) the same `let x = null`
annotation work needed for SNC removes ~20% of these for free, which is another reason SNC goes first.

## 5. Global declarations: what `src/globals.d.ts` can and cannot remove

Tested empirically with a scratch copy of `globals.d.ts` plus extra overloads (`Document.getElementById` returning
`HTMLElement` instead of `HTMLElement | null`, `HTMLCanvasElement.getContext('2d')` returning a non-null context, and
`ParentNode.querySelector` returning `E` not `E | null`): SNC dropped from 9,080 to **9,009, i.e. -71 (0.8%)**. The
reason is above: the dominant pattern is `let x = null` assigned later, which no global can express, and most `ctx`/`g`
errors (285 + 195) are such variables (`ui/minimap.js` alone has 195 `ctx`).

Ranked by what could actually move the number:

1. Nothing global beats annotating the late-bound `let`. The practical mass fix is a codemod that turns
   `let x = null;` into `/** @type {Foo | null} */ let x = null;` (about 969 sites; the `Foo` must be written by hand or
   inferred from the first assignment). For sites that are always set before use, `/** @type {any} */` is the pragmatic
   escape: it kills all `never` errors (3,744) for 1 line per variable but also kills the checking. Note this is
   **not monotone**: converting a `never` error into `Foo | null` turns it into "possibly null" errors at each use, so
   expect the post-annotation count to go DOWN less than the 41% `never` share suggests. Re-measure after every
   batch.
2. A tiny typed DOM helper (not a global): `byId(id)` / `qs(root, sel)` that throws a clear error when missing, used at
   the ~45 `getElementById` and ~100 `querySelector` sites that chain a method straight off the result. This is the one
   place where adding a guard is also a robustness win (the error would name the missing id instead of
   "Cannot read properties of null").
3. `e.target` (135 errors, `'e.target' is possibly 'null'`): a global cannot fix it (interface merging cannot change
   `Event.target`'s declared type). A `targetEl(e)` helper, or `/** @param {MouseEvent & {target: HTMLElement}} e */`
   on handlers.
4. Lazily injected `THREE` (138 errors; `let THREE = null` filled by `reef.js`/`holidaydecor.js` and friends): a
   `/** @type {typeof import('three')} */` on each module-level `THREE`.
5. Keep the existing `globals.d.ts` additions (querySelector defaults to `HTMLElement`, `EventTarget` optional members);
   they already did the global work for the baseline. Do not make `getElementById`/`querySelector` non-null globally:
   it buys only 71 errors and silently hides the 10 latent sites above.

## 6. Rollout mechanism (reusing the ratchet)

Findings that constrain the design:

- tsc flags are **global** to a config. There is no built-in per-directory strictness, and `include` does not limit
  where errors are reported: tsc type-checks every file reachable by import and reports errors in all of them. So a
  "strict config that includes only `src/ui`" would still report errors in `src/world/*.js` that `ui` imports. The only
  thing that works without a plugin is the existing per-file baseline.
- Hence: **one extra config per flag, each with its own per-file baseline**, reported only for files whose count rose.
  Directory progress is a view over the baseline, not a separate tsc run.

Steps:

1. Generalise `scripts/typecheck.mjs` to take `--project <jsconfig>` and `--baseline <json>` (defaults stay as today),
   so `npm run typecheck` is unchanged and a second script runs the strict one. About 20 lines; the count/compare
   functions are already exported.
2. Add `jsconfig.snc.json`: `{ "extends": "./jsconfig.json", "compilerOptions": { "strictNullChecks": true } }`, plus
   `scripts/typecheck-snc-baseline.json` generated by `--write`. Day one: 528 files listed, 572 clean files locked.
   Later `jsconfig.noimplicitany.json` the same way (1,015 files listed, 85 clean). Add both as `npm run typecheck:snc`
   and `typecheck:nia`, wired into CI as non-blocking until a dir is clean, then blocking.
3. Track progress per directory with a 10-line reporter reading the baseline (files and errors per top-level dir). Work
   in this order for SNC: `src/family`, `foundwear`, `tv`, `people` (0-22 errors each, minutes), `cat` (109), `render`
   (174), `coop` (379), `game` (579), `ui` (1,173), root (1,713), `world` (4,917, in sub-batches by file prefix
   such as `moon*`, `treehouse*`, `snowville*`, which are the generated-looking families with repeating patterns).
4. Flip a flag into the main `jsconfig.json` only when its baseline file is empty (`{}`), then delete the extra config.
   Each flip is a one-line change that cannot fail because CI already proved zero errors.
5. Optional, only if per-directory enforcement is wanted before the baselines hit zero: `typescript-strict-plugin`
   (`// @ts-strict-ignore` per file). It is a new dependency and a tsc wrapper; the baseline approach gives the same
   guarantee with no new tooling, so recommend against unless the team wants ignore-comments.

Test-suite caveat from `docs/typing-plan.md` step 2: some tests read source text and strip comments by regex;
JSDoc annotations broke 7 pins before. Run the full suite after the first annotation batch in each pinned file
(`main.js`, `game/walk.js`, `ui/homebase.js`, `awayfight`, `clanfight`, `progression`, ...); those files are also among
the biggest SNC and noImplicitAny offenders, so expect to do them last.

## 7. Effort estimates

Assumptions: one engineer, annotation by hand with a codemod for the `let x = null` pattern, review-able PRs of
roughly 300-500 fixed errors. Rates are guesses from the sample, not measurements.

| Step | Errors | Estimate |
|---|---:|---|
| Zero-delta flags | 0 | 15 min |
| noImplicitReturns + strictFunctionTypes + noImplicitThis | 29 | 1-2 h |
| Ratchet generalisation + SNC config + baseline | n/a | 2-3 h |
| SNC, small dirs (family, foundwear, tv, people, cat, render) | ~320 | 0.5-1 day |
| SNC, coop + game | 958 | 1.5-3 days |
| SNC, ui + root | 2,886 | 4-7 days (homebase 415, main 410, minimap 208, audio 116, intruders 115, dominate) |
| SNC, world | 4,917 | 6-10 days (repeating `let x = null` pattern per feature family; the codemod pays off most here) |
| SNC total | 9,080 | roughly 3-5 working weeks; lower if the `{any}` escape is used for late-bound lets, higher if each is typed properly |
| noImplicitAny, all | 46,252 | 8-15 weeks by hand; maybe 4-8 with the inferFromUsage codefix and review. Recommend rolling it per directory as a background ratchet, not a project |
| exactOptionalPropertyTypes (after SNC) | +11 | 1 h |
| noUncheckedIndexedAccess (after SNC) | +10,218 | not recommended repo-wide; evaluate for rules/save modules only |

## 8. Uncertainty

- **Flag interactions.** Counts above are each flag alone. Together they are not additive: `strict` (47,038) is far below
  SNC + noImplicitAny (55,332); the cheap flags plus SNC (9,108) were measured, others were not. `exactOptionalPropertyTypes`,
  `strictPropertyInitialization` need SNC, and `noUncheckedIndexedAccess` does nothing without it.
- **Counts move as annotations land.** Annotating a `let x = null` replaces `never` errors by "possibly null" errors at
  each use (and may expose new `any` flows), so SNC may fall by far less than the share of `never` errors, or temporarily
  rise in a file. Always re-run the ratchet baseline; do not plan from the 9,080 as a fixed number. Likewise
  adding types for noImplicitAny can surface new SNC or baseline errors in callers.
- **The 30-error samples are small.** 0 real bugs in 60 sampled errors means the real-bug rate is probably under ~5%
  of errors, but I could not rule out a handful hidden in the 9,000. The list in section 3 came from targeted searches
  (DOM lookups, `find`/`get`/`at`, `closest`, `match`/`exec`, `getItem`), not an exhaustive review of 9,080 sites;
  `TS2322`/`TS2345` argument-nullability errors in particular were only skimmed.
- **Effort figures** are order-of-magnitude. The biggest unknown is how many of the ~969 `let x = null` need a real
  type versus an `any` escape; I did not count distinct declarations that cause errors, only the declarations overall.
- TypeScript version and lib typings affect counts (DOM `lib` is the TS bundled one; `types: []` in jsconfig). A
  TypeScript upgrade can move the numbers by dozens even with no code change.


## Status (2026-11-29)

Turned on in `jsconfig.json`, all at zero added errors (typecheck stays at 190): `alwaysStrict`, `strictBindCallApply`, `useUnknownInCatchVariables`, `noFallthroughCasesInSwitch`, and then `noImplicitReturns` (2 sites in `main.js`: one return-type annotation on `walkFrame`), `noImplicitThis` (19 sites: `@this {Object3D}` on three render hooks in `nametag.js` and `builder.js`) and `strictFunctionTypes` (8 sites: tuple-destructuring callbacks given `number[]` parameter types in `hen.js`, `moonfigures.js`, `pines.js`, `pinesstrips.js`, `clancats.js`). Remaining: `strictNullChecks`, `noImplicitAny` and the flags that need them.

## 9. noImplicitAny: the plan, re-measured (2026-12-06, step 1)

`strictNullChecks` is done (section 2 status), so this is the next flag. The 2026-11 figure of 46,252 was measured *before*
SNC; with SNC on (the tree today) the flag alone adds **44,879 errors in 1,278 of 1,551 `src/` files** (273 are clean today).
Method as in section 1: a config extending `jsconfig.json` with `noImplicitAny: true`, `tsc -p ... --pretty false`, count `error TS` lines per file.

Code mix: TS7006 parameter 34,808 (78%), TS2339 2,724, TS7031 destructured parameter 2,318, TS7005 variable 2,308,
TS7053 string-indexed 1,484, TS7034 993, the rest small.

### Counts per directory (errors after step 1's 25 fixes)

| dir | files with errors | errors |
|---|---:|---:|
| src/family | 1 | 1 |
| src/trials | 5 | 15 |
| src/placestory | 7 | 57 |
| src/board | 5 | 70 |
| src/tv | 10 | 86 |
| src/foundwear | 9 | 121 |
| src/boot | 9 | 169 |
| src/people | 9 | 390 |
| src/coop | 25 | 470 |
| src/render | 32 | 1,199 |
| src/ui | 51 | 1,354 |
| src/game | 71 | 1,942 |
| src/cat | 34 | 2,130 |
| src/jobs | 102 | 2,711 |
| src (root files) | 232 | 5,961 |
| src/world | 651 | 28,178 |

Distribution by file (before step 1): 47 files with 1 error, 184 with <= 3, 410 with <= 10, 829 with <= 30; 78 files
over 100 errors hold 15,031 errors (a third of the total).

### Order

1. **Fewest errors first, file by file** (this is what makes each pull request small and safe): all 1-error files (mostly one
   parameter), then 2-3, then the small directories whole (`family`, `trials`, `placestory`, `board`, `tv`, `foundwear`,
   `boot`, `people`, `coop`), then `render`, `ui`, `game`, `cat`, `jobs`, root, and `world` last in sub-batches by file
   prefix (`moon*`, `treehouse*`, `snowville*`: repeating patterns).
2. Fix in place with a **one-line** JSDoc (`/** @param {string} id */`, `/** @type {X} */`). Prefer a real type or
   `unknown` over `any` (`npm run anycheck` must not rise). Files that tests read as text (`docs/pin-tests.md`): one line only, never a block.
3. The big pinned files (`main.js`, `game/walk.js`, `ui/homebase.js`, `builder.js`) come last; run the full suite after each.
4. Flip `noImplicitAny` into `jsconfig.json` only when `scripts/typecheck-nia-baseline.json` is `{}`; then delete
   `jsconfig.noimplicitany.json`, the baseline, the npm script and the CI step. Whether `src/world` ever gets there is
   the owner's call; the ratchet is useful even if it stops at 90%.

### How the baseline holds it

`npm run typecheck:nia` is `scripts/typecheck.mjs` pointed (`--project`, `--baseline`) at `jsconfig.noimplicitany.json`
(`extends` the main config, adds the flag) and `scripts/typecheck-nia-baseline.json` (file -> error count; clean files absent,
so they cannot regress). It runs in CI next to `npm run typecheck` and fails when a file has **more** errors than its
baseline, including a new file with any. When counts fall, run `npm run typecheck:nia -- --write` and commit the lower numbers; never raise them.
A new file must therefore be written with typed parameters from the start.

### Step 1 result

44,879 -> **44,854** errors, 1,278 -> 1,253 files with errors: 25 files each fully cleaned (the 1-error files that need no
new `any`: eight `set<Place>(value)` test flags, four `<place>PageId(id)` helpers, `plainobject`, `enemies`, `chatkeys`,
`fairwords`, `walkkeys`, `quality`, `telehook`, `hoops`, `toasttime`, `toastlife`, `nameideas`, `pawicon`, `menu`, `indoor`).
Left for step 2 among the 1-error files: the four `boot/*` factories (a `d` of dependencies, needs an interface),
`family/index.js`, `savekeep.js`, `greenhousepages.js` (string-indexed table), and the rest.

### Step 2 result

45,064 -> **44,970** errors, 1,260 -> 1,210 files with errors (50 files fully cleaned; the 45,064 figure includes the 150 `src/worldwalk` errors recorded on merge). The seven 1-error files step 1 left are done: the four `boot/*` factories now take `BackWiringDeps`, `DeviceLogsDeps`, `OverlayClicksDeps`, `PageLifeDeps` (`src/types/bootdeps.d.ts`, built from `ReturnType<typeof createX>`), plus `family/index.js`, `savekeep.js`, `greenhousepages.js`. Then the 2-error files, mostly one-line parameter types (the `P(x, z)` point helpers of `jobs/places/*data.js`, the `set<Place>`/`resumable*` flag files, `clan(everyday, flavoured)` word helpers, `rng.js`, `regions.js`, ...). Left: the other ~30 two-error files, then 3-error files.

### Step 13 result (src/game/)

42,540 -> **40,556** errors in the baseline, 1,072 -> 1,001 files with errors. `src/game/` apart from `walk.js` and `jumpclock.js`
(left alone: other work was open on them) went 1,954 -> **1**. Shapes are in `src/types/gamefights.d.ts`, `gamenet.d.ts`,
`gameplay.d.ts` and `gamewalkparts.d.ts`. The one left is `pauseCardFor`'s `s` (`walkcards.js`): `boot/overlayclicks.js` passes a
session that may be null, so the fix belongs on the caller's side. Many JSDoc casts mark places where `WalkSession` declares a rig more
narrowly than the code uses it; widening `src/types/session.d.ts` would let them go.
