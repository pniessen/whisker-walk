# Typing plan (checkJs rollout)

**State today (2026-12-18):** steps 1-4 below are done; everything after this paragraph is the plan as first written. `npm run typecheck`
is at 0 errors (baseline `{}`), with `strictNullChecks` on. `npm run anycheck` counts 571 `any` in 306 files (it counts JSDoc `*` too,
so do not compare that with the 725 below). Still open is `noImplicitAny`: 8,828 errors in 506 files (`scripts/typecheck-nia-baseline.json`);
see [strictness-plan.md](strictness-plan.md). None of the six Step 1 calls is still there (re-checked 2026-12-18). Review:
[reviews/2026-12-18-typing-plan-doc.md](reviews/2026-12-18-typing-plan-doc.md) (earlier: [2026-12-10](reviews/2026-12-10-typing-docs.md)).

State when written: `npm run typecheck` ratchet in place (jsconfig.json, scripts/typecheck.mjs, baseline in
scripts/typecheck-baseline.json): 263 errors in 66 files, down from 2,301 in 373. About 725 `{any}` annotations
in `src/` stand in for real types. Rule for every step: no runtime change unless the step says so, one commit per step.

## Step 1: extra-argument calls (possible bugs)
Calls that pass more arguments than the callee takes, which the callee silently drops:
`world/gorge.js:1540` (narrowsTint, `foot`), `world/treehouseliving.js:148` (weather update, 4th arg),
`world/river.js:710` (addRiverDressing, `{}`), `world/holidaydecor.js:405,414` (mergeGeometries, `false`),
`world/marketlife.js:344` (sound update, `t`). Decide each: forgotten parameter (report, do not change behavior
without approval) or leftover (drop the argument, same behavior). The Reef salt bug was already fixed (b750a0bc).

## Step 2: pin tests tolerate type comments
Some tests read source as text and strip `/* */` comments by regex; added type comments broke 7 pins. Fix the pins
(shared helper or per-test), then annotate the files that had to stay untyped: src/main.js, src/game/walk.js,
src/ui/homebase.js, and the pinned callees (awayfight, clanfight, borderfight, interactions, clanphrases,
perfupload, enemies, progression, customcats, fightmoves, dressingroomview).
Depends on: the pin fix lands before the annotation pass (wave 2).

## Step 3: real types for save data and rules modules
Replace `any` with typedefs in the modules that guard saved games: colony, marks, scars, outfits, usage, catrole,
skills, clanhomes, visits, discoveries, den, net, diagnostics, gatecross, straycats, colonypanel. Shared shapes go
in src/types/*.d.ts. The pinned rules modules (progression, customcats, enemies, fightmoves) follow in wave 2.

## Step 4: guardrails
ESLint with a conservative flat config (zero errors on day one, real bugs only: undefined names, duplicate keys,
unreachable code) plus an `{any}` ratchet (count in `src/`, baseline file, fails if it rises). Both run in CI.

## Order
Wave 1 (parallel, disjoint files): step 1, step 2 (tests only), step 3 (two worker groups), step 4.
Wave 2 (after step 2 tests land): annotate pinned files; type the pinned rules modules.
After each wave: full quick suite, bundle comparison, ratchet baseline update, commit, push.
