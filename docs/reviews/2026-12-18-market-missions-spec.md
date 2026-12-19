# Audit: the Market missions spec against main (2026-12-18)

Spec: `docs/superpowers/specs/2026-11-27-market-missions.md`. Code on `main` at 9b9e3097b. Documentation only; nothing under `src/`, `test/` or `scripts/` was changed.
History: the stray fix and missions 1-3 landed in `2b0bfb586`; missions 4-6 in `66f1539a4` ("Market missions 4-6"). `gh pr list --state all --search "market missions"` finds no job on this spec (only unrelated PRs #23 place jobs, #93 jobs-on, #426 clarity prompts).

Verdict: **everything the spec asks for is built.** The spec is a design note written before the code, so it is short rather than wrong. What it lacks is what the code grew around it: couch-play cat two, glints, the one-job gate, and one small edge on resumed walks.

Files: `M` = `src/world/marketerrands.js`, `L` = `src/world/marketerrandlive.js`, `A` = `src/world/marketerrandactors.js`, `T` = `test/marketerrands.test.js`, `P` = `src/world/marketplan.js`. Line numbers are as read on 2026-12-18.

## Status table

| Item | State | file:line checked |
|---|---|---|
| Stray fix: every solid circle is also a keep-out capsule, r + 0.35 | BUILT | `P:422` (STRAY_BODY), `P:424` (solidCapsule), `P:427` (in MARKET_KEEPOUT); test `test/marketplan.test.js:187` |
| Six pure step machines, one table of numbers | BUILT | `M:16` (ERRAND_IDS), `M:26-47` (ERRAND), `M:87-140` (apply) |
| Carried out inside the Market's life, no new buttons | BUILT | `L:127` (createErrands), `src/world/marketlife.js:102,279-280,310` |
| Mouse: three darts when she is within 1.6 m, the fourth ducks into the cheese | BUILT | `M:27-28,87-91`, `A:26-62`, `L:234-240` (mouseNear); `T:44`, `T:119` |
| Mouse: nothing caught or hurt | BUILT | `A:45,51` (it shrinks into the cheese) |
| Glove: the one by the east bench, carried to the flower seller within 1.3 m, goes on her counter | BUILT | `P:583` (`market-glove-1`), `M:29-31`, `M:92-100`, `L:204` (showAt), `L:252-258`; `T:51`, `T:128` |
| Glove: dropping it elsewhere loses nothing | BUILT | `M:93-97` (held false goes back to stage 0, effect 'lost'); `T:51` |
| Pigeons: three, one per cafe table, sent up within 1.7 m, all gone and the waiter nods | BUILT | `M:32-34,101-107`, `A:64-100` (flights, no random), `L:259-261`; `T:58`, `T:140` |
| Bell: landing in the basket starts a 30 s run; three different awnings (roof perches) count; too slow just stops | BUILT | `M:35-36,108-123`, `M:50` (AWNINGS), `L:268-275`, `src/world/marketlife.js:282` (bellRung); `T:37`, `T:64`, `T:148` |
| Stray: sits behind the fish stall, a real cat model, drawn only near | BUILT | `M:37`, `A:102-122` (buildCat), `A:18` (SHOW_R 40 m is "near") |
| Stray: seen within 4 m, a fish head appears by the fish stall's back corner, carryable, never sent | BUILT | `M:38,41`, `M:124-129`, `L:217-220`, `A:155-161`; `T:161` |
| Stray: fed within 1.6 m, eats, purrs, sits | BUILT | `M:39,127`, `L:221-225`, `A:124,148-150` |
| Stray: fed once ever (journal `mkstray` above 0), then follows 2.2 m behind, kept off props | BUILT | `L:143-145` (follower), `A:131-146` (FOLLOW_GAP, keepOutPoint), `M:42`; `T:178` |
| Fiddle: within 3.2 m and under 0.25 m/s for 14 s; moving restarts; toast at 2 s | BUILT | `M:43-46,130-139`, `L:118-124` (song ear), `L:282-287`; `T:78`, `T:259` |
| Fiddle: a fountain drink does not count | BUILT | `L:120` (rest kind 'drink' makes speed 99) |
| Each pays `AWARDS.marketjob` (25) once a walk | BUILT | `src/discoveries.js:49`, `L:147-156` (pay, awardOnce); `T:119`, `T:269` |
| Each counts on its own journal page first time and every later walk | BUILT | `L:155` (recordSighting when paid), `src/marketpages.js:23,26-31`, `src/progcatalogue.js:92`, `src/ui/storycard.js:29` |
| Default: no partner credit, nothing sent | PARTLY | Nothing is sent (no sender in `L`). But a second local cat now does the missions: see below |
| Default: repeat every walk, stray fed once ever | BUILT | `L:139-145` |
| Default: no gold mice | BUILT | no gold-mouse code in `M`, `L` or `A` |
| Default: both word sets read one table | BUILT | `src/world/marketerrandwords.js:5-12`, `src/clanphrases.js:717-745` (plain strings, no series word) |
| Default: spots on free cobbles, 0.9 m clear of solids, outside zones and hides, 1.5 m from golden finds | BUILT | `T:16-31` |
| Default: props made in the life, build unchanged; chunk under 100 kB; start-up under 720 kB | BUILT, size not re-measured | `L:74-82` (props made in the life), `T:96-104` (at most 4 meshes, under 1000 triangles). No build was run in this docs-only job. `scripts/buildjson.mjs:132` now holds the market stage ceilings (80 landing, 150 total) |
| Default: only six journal counts, no new save key | BUILT | `src/progcatalogue.js:92` lists the six ids; `L:143` reads `journal.mkstray`; no save key found |

## What the spec says but the code does not

1. **"No partner credit" / "Each child finishes her own."** (spec line 24). Cat two in couch play (`L:176-182`, `L:292-307`, `src/coop/finds.js:14`) does the mouse, glove, pigeons, stray and the song, and a mission done once is done for the household. Nothing is sent, but "her" now also means a second cat on the same device.
2. **"Chunk stays under 100 kB."** The check is now per stage (`scripts/buildjson.mjs:132`: market stages 80 kB landing, 150 kB total). The old figure is no longer what a build tests.
3. **Bell start.** The spec says landing in the basket rings the bell. That still holds, but the owner's one-button change (2026-12-10) added E to hop into the basket and E again to ring (`src/world/marketlife.js:373`), so the bell has a button now.
4. **"Pays once a walk" on a resumed walk.** `markDone` (`L:65-71`) marks only mouse, glove, pigeons and stray as done. For the bell and the fiddle the id is in `finished` (no second pay, `L:148`) but the machine is not marked done, so on a walk picked up after a paid bell the bell can still ring and say "Ding ding! Quick, onto three awnings!" (`L:212`, `bellRung` at `L:310`) and then pay nothing. Small and harmless.
5. **The fish head's place.** The spec says "in the bin by the fish stall's back corner". The code makes a hidden carryable at `fromStall(FISH, 1.5, -3)` (`M:41`) the first time he is met (`A:155-161`, `L:219`). No bin prop was found by this audit. It is a different thing from the fish stall's own treat (`P:125`).

## What the code does but the spec does not say

- **Cat two (couch play)** takes part in all six missions (`L:176-182`, `L:292-307`); the stray follows whichever cat is nearer (`A:126-127`).
- **Cues:** a glint over the glove and over the basket, the flower seller looking toward the glove, a tiny bell ring as she passes (`src/world/marketcues.js:3-6`, `L:163-164,248`; `T:197`, `T:227`). No words, no HUD arrows.
- **One job at a time:** each mission takes a `jobGate` (`L:136`), so nothing points at or advances a mission while another job holds the gate (`L:248`, `T:247`). On a job-set walk the missions are made only when their turn comes (`src/world/marketlife.js:280,288`), and the welcome card lists those still open (`:286`).
- **A sight line for the mouse** within 8 m (`L:29`, `L:234-238`), before it ever darts.
- **Pay path:** `noteFinish(progression, 'market', ...)` feeds the jobs record (`L:150`); the stray's journal page doubles as the "fed ever" flag.
- **Reduced motion:** a pigeon vanishes at once instead of flying (`A:88`).
- **Speed filter:** a step faster than 12 m/s (a perch snap or respawn) is ignored by the song (`L:30`, `L:264-267`).
- **Edition line:** `features/editions.json:9` lists "six missions" under the Market.

## For the owner

- Is it right that couch play's cat two does the missions and shares one credit? The spec says "no partner credit"; the code gives the household one credit. A design call, not a bug.
- Edit the spec to match, or keep it as the record of the first design? Suggested: add a short "as built" footer rather than rewrite it.

## Suggested jobs (each small, none started)

1. Mark the bell and the fiddle done on a walk that already paid them. Goal: no bell prompt after the paid walk. File `src/world/marketerrandlive.js:65-71` (markDone). Size: XS, a few lines plus one row in `test/marketerrands.test.js`.
2. Add an "as built" footer to the spec: couch play, cues, job gate, per-stage budgets, E to ring. File `docs/superpowers/specs/2026-11-27-market-missions.md`. Size: XS, docs only (after the owner's answer above).
3. Check whether the six missions' lines are covered by the series-words snapshot; if not, add a row. File `test/serieswords.test.js` or `test/clanphrases.test.js`. Size: XS.
