# Review: `docs/beauty-backlog.md` ranked list and log against `main` (second pass)

The first review (`docs/reviews/2026-12-11-beauty-backlog-doc.md`) was checked at `d8a7ef8b3`. This one is checked at `9bd01d560`
(`origin/main`, 2026-12-18). Line numbers are the backlog's **before** this PR's edits. Docs only: no game code, test or baseline
changed. The PR also makes plain fixes to the backlog itself (last section).

## How it was checked

- `git log origin/main --grep` for each entry id, plus `git log --since=2026-12-05 --grep=eauty` (the 13 commits named in the brief
  are the first rows below, together with the other beauty commits that landed 2026-12-11 to 2026-12-17).
- Code presence by file name or keyword in `src/world/` for entries no commit names. "Open" means no sign it shipped.
- Sizes: `npm run build` then `npm run headroom` on this checkout. The script prints chunk sizes only, so mesh, caster and triangle
  counts in section 4 are **not re-measured** (as in the first review). `gh pr list` for open beauty pull requests.

## The ranked list (section 3), what changed since 2026-12-11

Rows done before 2026-12-11 and already struck are unchanged and not repeated (see the first review). Rows that changed, or that
are still open:

| Entry (line) | Verdict | Evidence |
|---|---|---|
| NBH-1 (56) | open | No commit cites it; the 2026-11-27 street round was logged "not NBH-1 as drawn". Top open H/S entry with CMP-1 |
| MOR-1 (62) | **conflict, still unresolved** | Heather tint is in `src/world/moordress.js` since `6ba4ba3c9`; the backlog (lines 62, 92) and `moorbeauty.js:7-9` say the owner parked it. Follow-up `check-moor-heather-1211` has not landed |
| CMP-1 (70) | open | No commit or file (`camp.js`, `camplayout.js`, `campdenfade.js`, `camprock.js` only) |
| FRM-2 (78) | open | No commit or file for farm dusk window glows |
| G-1 (90) | open | No shared water sparkle shader on main |
| MON-4 (section 5, 291) | done | `7fc91dae1` and fixes `f4f72007e`, `fcdd59d5d`, `91b6bc086`; merged by train #1270 (`49261fdb8`, 2026-12-11). Struck in section 5 but **missing from section 8** and the "Open on 2026-12-11" sentence (379) is now wrong |
| WDS-2 (297) | still open PR | #765 `beauty-woods-shafts`, last updated 2026-12-10, not merged (checked with `gh pr list`) |

No other section 3 row changed status: every struck row still points at a merged commit, none was un-done.

## Entries only in section 5 that changed since 2026-12-11

| Entry (line) | Verdict | Evidence |
|---|---|---|
| FRM-4 (207) | **done** (both halves) | Smoke `8b9202c74`; weathervane `b2c48e28f` (merge train #1421, 2026-12-11), `src/world/farmvane.js`. Line 207 and log row 376 still say the weathervane is open |
| LGT-3 (252) | **half done** | Beam dust `65b411174` ("Lighthouse beauty pass 38", `src/world/lighthousedetail38.js`, train #1428, 2026-12-11). Fog-bell mist: nothing in `src/world` |
| PRK-4 (168) | **done** | `be5ac5eae` (2026-12-11), re-done `549cf8008` (2026-12-17, folded into `parkBeauty`, `src/world/parkpicnic.js`), train #1429 |
| CMP-2 (315) | **built but switched off** | `c1e7dfa80`, `src/world/campbedding.js:16` `NEST_BEDDING_ON = false` (the bedding's faces wind the wrong way); hook moved out of `camp.js` by `362520170`. Nothing draws, so the entry is **open** until the flag is on. Train #1435 |
| SEA-4 (188) | probably done long ago | `src/world/seasidebeauty.js` draws starfish, shells and pebbles (`db4dbb65a`, 2026-11-27). No commit names SEA-4. Not struck: needs the owner's look to confirm it meets the brief |
| NBH-4, HSE-3, HSE-4, LGT-4, GRN-3, GRN-4, REF-1, REF-2, MON-3, CRY-2, PIN-3, FAI-1, FAI-2, FAI-3, WDS-3 (leaves) | open | No commit cites any of them; no new file found |
| Jungle stepping stones (`41a33b092`), Venice passes 1-3 and others | no id | Outside the id scheme (the second is logged in the 2026-12-11 row) |

## Section 8 (log): rows missing

Rows to add (done in this PR): **MON-4**; **FRM-4** weathervane (the 12-11 row says smoke only); **LGT-3** beam dust;
**PRK-4** picnic. Not logged, left alone: **CMP-2** (off, not a visible pass) and the Jungle stepping stones
(`41a33b092`, no id, same group as the Venice rows, one line added to the "no id" row).
The "Open on 2026-12-11" sentence (379) names MON-4 as open: wrong since `49261fdb8`. WDS-2 (#765) is still open.
Last log row before this PR was 2026-12-11; nothing from 2026-12-12 to 2026-12-17 other than PRK-4 and CMP-2 is a beauty pass
(the other commits found by `--grep=eauty` are merges or a Venice story commit).

## Section 4 (headroom) against `npm run headroom` (2026-12-18)

| Item (line) | File says | Measured now | Verdict |
|---|---|---|---|
| start-up (111) | 661.0 of 720 (note at 107: 614.4) | 620.2 of 720 | note at 107 is stale by 5.8 kB; room is 99.8 |
| moon stage A (132) | 64.7 of 65, BLOCKED | 53.2 of 65 | not blocked, MON-3 can run (note at 107 says 52.7) |
| reef stage A (133) | 65.0 of 65, BLOCKED | 46.9 of 65 | not blocked, REF-1, REF-2 can run |
| crystal all stages (134) | 57.7 of 120 | 120.1 of 122 | **tight** (1.9 left); GRN/CRY entries needing meshes or stage code are risky |
| fair area (126) | 96.4 of 100, BLOCKED | 74.3 of 110 | not blocked; FAI-1 to FAI-3 can run (`fairstages.js` exists) |
| market / roofs / house area | 75.0 / 57.9 / 54.0 | 73.5 / 67.1 / 65.0 of 110 | fine |
| greenhouse area (131) | 37.1 | 107.2 of 110 | **tight** (2.8 left); GRN-3 must be tiny or follow a staging move |
| snowville story / jungle story | not listed | 64.5 / 61.8 of 65 | snowville story tight (0.5 left) |
| neighborhood, park, docks, seaside, den, woods, river, moor, pines, gorge, farm, lighthouse | 2026-11-26 figures | not printed by the script | **unchecked**; the Park, Farm, Camp and Woods rows have since taken passes |

Mesh, caster and triangle counts: unchecked, 2026-11-26 figures. The sentence at line 5 ("a `npm run headroom` script is being
queued") is stale: the script exists.

## Findings

1. **The next real targets are unchanged**: NBH-1, CMP-1 (and turning CMP-2 on once its winding is fixed), FRM-2, FAI-1, MON-3, REF-1, G-1.
   After 12-11 only PRK-4, LGT-3 (half), FRM-4 (weathervane) and MON-4 left the list.
2. **CMP-2 is a trap**: the entry looks built (code, a commit, a merge) but the flag is false. A job that reads the git log will skip it.
3. **MOR-1 conflict is a week old** and still unanswered.
4. **Section 3 is still not a ranking** (dates in the Rank column, struck rows with old scores). The 12-11 follow-up `beauty-backlog-rerank-1211` did not land.
5. **#765 (WDS-2)** is the oldest open beauty PR (8 days).

## What this PR changes in the backlog

Strikes FRM-4 (both halves) and PRK-4; marks LGT-3 and CMP-2 in place; adds log rows for MON-4, FRM-4 weathervane, LGT-3, PRK-4;
fixes the "Open on 2026-12-11" sentence; adds a dated pointer to this review in section 4. No brief, number or history rewritten.
