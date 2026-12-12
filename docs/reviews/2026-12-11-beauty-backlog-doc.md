# Review: `docs/beauty-backlog.md` against what has shipped

The backlog was drafted 2026-11-26 against `1b51b9e2`. This checks it at `d8a7ef8b3` (`origin/main`, 2026-12-11). Line numbers
are the ones in the file **before** this PR's edits. Review only: no game code, no test and no baseline changed. The PR does
edit the backlog itself (see the last section).

## How it was checked

- **Merged passes:** `git log origin/main` since 2026-11-20, searched for each entry id (`NBH-1` ... `G-2`) and for "beauty",
  plus `gh pr list` for the pass PRs and their state. Where a commit names an id, the entry is "done" with that commit or PR.
- **Open entries:** for most, the evidence is that no commit and no file name cites the id or the feature. Only a few were
  also searched in the code (weathervane, heather, scorch, fairstages). Treat "open" as "no sign it shipped", not as proof.
- **Sizes:** `npm run build` then `npm run headroom` on this checkout (table below).
- **Not done:** no picture, browser or device was used; the per-area mesh, caster and triangle counts of section 4 were not
  re-measured (the headroom script prints chunk sizes only). Nothing was read from or written to Supabase.

## The ranked list, entry by entry

Statuses: **done** (PR or commit), **open**, **blocked**. "Struck" says whether the backlog already struck it through.

| Entry (line) | Status | Evidence / note |
|---|---|---|
| PIN-2 (53, 83) | done | `9334303c3`, 2026-11-27. Struck. |
| PIN-1 (54, 68) | done | `e0c37fad7`, 2026-11-27. Struck. Section 8 has no row (see below). |
| WDS-1 (55, 88) | done | `cadbe2b78`, 2026-11-27. Struck. WDS-3 only partly (fairy rings, twigs, anemones). |
| NBH-1 (56) | open | The 2026-11-27 street round logged as "not NBH-1 as drawn" (fuller flower patches only). Per-house clumps in four hues are not built. |
| NBH-2 (57) | done | `a84997f20`, #144. Struck. |
| PRK-1 (58) | done | `7a16e9e7`, 2026-11-27 (`parkbeauty.js`). Struck. |
| MKT-2 (59) | done | `cc158109e`, #132. Struck. |
| LGT-1 (60) | done | `740124651`, #136. Struck. |
| SEA-1 (61) | done | `c6227fa5d`, #133. Struck. |
| MOR-1 (62) | **conflict, see finding 1** | Code is in `src/world/moordress.js:375-395` (`6ba4ba3c9`, 2026-11-27), yet three places say the owner parked heather for good. |
| RIV-1 (63) | done | `d0ed95ae3`, 2026-11-27. Struck. |
| FRM-1 (64) | done | `85493a13f`, 2026-11-27. Struck. |
| ROF-1 (65) | done | `99a2cfe17`, #146. Struck. |
| GRN-1 (66) | done | `0c7fffc20`, 2026-11-27. Struck. |
| HSE-1 (67) | done | `houseair.js`. Struck. |
| PIN-1 (68) | done | Duplicate of line 54. |
| GRG-1 (69) | done | `0d68374f9`, #138. **Not struck** at line 69 (struck in section 5). |
| CMP-1 (70) | open | No commit or file (`camp.js`, `camplayout.js`, `campdenfade.js` only). Top open H/S entry. |
| DCK-1 (71) | done | `766a06d06`, 2026-11-27. Struck. |
| DCK-2 (72) | done | Same commit. Struck. |
| PRK-2 (73) | done | `2b367538d`, #470. **Not struck** (lines 73 and 164). |
| NBH-3 (74) | done | `6c251458f`, #526, fix `ad449d81e`. **Not struck** at line 74 (struck in section 5). |
| MKT-1 (75) | done | `248a0967b`, #495. **Not struck** (lines 75 and 228). |
| MKT-3 (76) | done | `a5f470d39`, #1235 (`src/world/marketawnings.js:1`). **Not struck**, not in the log. |
| LGT-2 (77) | done | `f2d1bee61`, #620 (`lighthousethrift.js`). **Not struck** (lines 77 and 249). |
| FRM-2 (78) | open | No commit or file cites farm dusk window glows. |
| ROF-2 (79) | done | `92544c0e3`, 2026-11-27 (moss, grit, pot-plant clumps). **Not struck** (lines 79 and 219). |
| ROF-3 (80) | done | `097e931cd`, #481. **Not struck** (lines 80 and 220). |
| HSE-2 (81) | done | `426692115`, #650. **Not struck** (lines 81 and 239). |
| RIV-2 (82) | done | `70e69fd1e`, #159. Struck. |
| GRN-2 (84) | done | Found already done. Struck. |
| DEN-1 (85) | done | `02c70ad46`. Struck. |
| SEA-2 (86) | done | `cc970abf0` (kite, #148); also the pier, `b218cb24d`, #1113. Struck. |
| SEA-3 (87) | done | `a1d5239b0`. Struck. |
| WDS-1 (88) | done | Duplicate of line 55. |
| MOR-2 (89) | done | `086256fa0`, #463 (and `309a53dda`). **Not struck** at line 89 (struck in section 5, logged). |
| G-1 (90) | open | No shared water sparkle shader on main. Entry says H/M and touches `water.js`. |
| GRG-2 (91) | done | `afe715e97` (2026-11-27 floor round) and `d9b90445a`, #520 (hanging ferns). **Not struck** (lines 91 and 310). |
| MOR-3 (92) | done | `6417c35ae`, #499. Struck. |
| MKT-4 (93) | done | Found already done. Struck. |
| REF-3 (94) | done | `486727c89`, #149. Struck. |
| REF-4 (95) | done | `799e25141` (2026-12-09). **Not struck** (lines 95 and 271), not in the log. |
| MON-1 (96) | done | `8bc1d420d`, #595. Struck. |
| MON-2 (97) | done | `0496b11bb`, #1218. Struck, logged. |
| CRY-1 (98) | done | `b640b52f5`, #638 (`crystalglint.js`). **Not struck** (lines 98 and 278). |
| DEN-2 (99) | done | `02c70ad46`. Struck. |

Entries that are only in section 5 (not in the ranked table), and what became of them:

| Entry (line) | Status | Evidence / note |
|---|---|---|
| NBH-4 (156) | open | No bunting or window-pumpkin date switch found. |
| PRK-3 (165) | done | `4a3dd2263`, #626. Struck. |
| PRK-4 (166) | open | No picnic-blanket, kite or dropped-hat prop. |
| DCK-3, DCK-4 (175-176) | done | `2b4a43c07`, #465. Struck, logged. |
| SEA-4 (186) | open | No shells and starfish scatter found. |
| DEN-3 (195) | done | `52a292b05`, #742. **Not struck**, not in the log. |
| FRM-3 (204) | done | `85493a13f` (2026-11-27) and `a2f596205`, #613. **Not struck.** |
| FRM-4 (205) | **half done** | Chimney smoke: `8b9202c74`, #1300 (`farmsmoke.js`). The text says "Done" for it. Weathervane: no farm weathervane found, still open. Not in the log. |
| FAI-0 (211) | done, probably | `src/world/fairstages.js` exists and the Fair is now 74.2 of 110 kB (was 96.4 of 100). Not logged anywhere. |
| FAI-1, FAI-2, FAI-3 (211) | open, **no longer blocked by size** | The "blocked until `fairstages.js`" reason is gone. The balloon bunches sway (`3375090f8`, #1288) is the one Fair beauty pass since; it fits none of the three ids. |
| ROF-4 (221) | done | `69423b527`, #642. **Not struck**, not in the log. |
| HSE-3, HSE-4 (240-241) | open | No front-garden hedges or hearth-flicker commit found. |
| LGT-3, LGT-4 (250-251) | open | Numbered Lighthouse passes added a lantern-lit fishing boat (pass 25) and many creatures, but no beam dust, fog-bell mist or far boats under these ids. |
| GRN-3, GRN-4 (260-261) | open | Only the numbered Greenhouse passes; no hanging planters or pollen shafts by id. |
| REF-1, REF-2 (268-269) | open, **no longer blocked** | Reef stage A is now 46.8 of 65 kB (was 65.0). |
| CRY-2 (279) | open | No floor light pools by crystal hue. |
| MON-3 (288) | open, **no longer blocked** | Moon stage A is now 52.7 of 65 kB (was 64.7). |
| MON-4 (289) | **open pull request** | #1270 `beauty-moon-launchscorch`, not merged. The brief lists it as missing from the log: correct, because it has not landed. |
| WDS-2 (297) | **open pull request** | #765 `beauty-woods-shafts`, open since 2026-12-10 (last update). |
| WDS-3 (298) | partly done, rest blocked | Fairy rings, twigs and anemones went in `cadbe2b78`. Leaves still need triangle room (Woods 69,379 of 70,000, last measured then). |
| WDS-4 (299) | done | `d7458884b`, #479. Not struck, not in the log. |
| RIV-3 (302) | done | `7199db2b0`, #586. Struck. |
| PIN-3 (308) | open | No mushrooms and ferns commit. |
| GRG-3 (311) | done | `e9ff2816a`, #773. **Not struck**, not in the log. |
| CMP-1, CMP-2 (312-313) | open | No camp glow, spark or bedding commit. |
| G-2 (317) | **partly done** | River only: `03b23847d`, #1215 (`river.js`, 2026-12-11). Moor was MOR-2. The entry says "all open areas" and `clouds.js`; the other open areas have none. |

## Merged passes the log (section 8) does not have

Section 8 has 15 rows. Merged ids with no row, from the commits above (hashes and PRs as in the tables; kB are not in the
rows because the build sizes were not recorded by those commits):

- 2026-11-27: RIV-1, PIN-1, PIN-2, WDS-1 (WDS-3 part), DEN-1 and DEN-2, DCK-1 and DCK-2, FRM-1 and FRM-3, ROF-2, GRG-2 (floor round), MOR-1.
- 2026-12-09: PRK-2, PRK-3, ROF-3, ROF-4, MKT-1, WDS-4, GRG-2 (ferns), GRG-3, MOR-3, NBH-3, REF-4, MON-1, RIV-3, FRM-3 (yard wear), LGT-2, CRY-1, HSE-2, DEN-3.
- 2026-12-10: SEA-2 (pier, #1113).
- 2026-12-11: **MKT-3** (#1235), **G-2** for the River (#1215), **FRM-4** smoke (#1300). The brief names MON-2 (#1218): it is already logged.
- No id: the Docks net and float colours (`4d88d1d8b`, #1304), the Fair balloon sway (#1288), the Seaside gull (#1143), Venice passes 1 to 3 (#1170).
- Outside the id scheme: the numbered passes of 2026-11-28 and 11-29 (Greenhouse 8 to 55, Old House 5 to 40, Lighthouse 13 to 37,
  Treehouse, Snowville, Jungle, Market, Fair, Reef, Crystal). The backlog never mentioned them. They are small creature and
  detail passes, listed in `git log --grep "beauty pass"`.

A log row also sits **outside the table**: the 2026-12-05 MKT-2 row and the rows after it (lines 350-360) come after the
sentence "Past rounds before this file are listed ..." (line 349), so they render as loose text, not as table rows.

## Section 4 (headroom) against `npm run headroom`

Measured on this checkout (build then headroom), gzip kB. The file's numbers date from 2026-11-26 and use a 100 kB area ceiling; the ceiling is now 110.

| Item | File says | Measured now | Meaning |
|---|---|---|---|
| start-up | 661.0 of 720 | 614.4 of 720 | room grew |
| moon stage A | 64.7 of 65, BLOCKED | 52.7 of 65 | MON-3 unblocked |
| reef stage A | 65.0 of 65, BLOCKED | 46.8 of 65 | REF-1 and REF-2 unblocked |
| fair (area) | 96.4 of 100, BLOCKED | 74.2 of 110 | FAI-1 to FAI-3 unblocked |
| market (area) | 75.0 | 73.6 of 110 | fine |
| roofs (area) | 57.9 | 67.2 of 110 | fine |
| house (area) | 54.0 | 64.9 of 110 | fine |
| greenhouse (area) | 37.1 | 106.7 of 110 | **tight now** (3.3 left); the number may count more than the file's did |
| crystal (all stages) | 57.7 of 120 | 120.1 of 122 | **tight** (1.9 left) |
| snowville story / jungle story | not listed | 63.8 / 60.8 of 65 | Snowville story tight (1.2 left) |

The script does not print Neighborhood, Park, Docks, Seaside, Den, Woods, River, Moor, Pines, Gorge, Farm or Lighthouse, so those
rows of section 4, and every mesh, caster and triangle count, are **unchecked** and still the 2026-11-26 figures.

## Checked, nothing found

- The ids struck through in section 3 and section 5 all point at a merged commit; no entry is marked done that is not.
- Start-up is 614.4 kB, under the 661.0 the backlog quotes and the 720 ceiling, so no logged pass is contradicted by it.
- No entry's brief asks for something against the rules (no new worlds, no save change, no Supabase).

## Findings and suggested follow-up jobs

1. **MOR-1 is built, but the file and a code comment say it was parked for good.** `moordress.js:375` tints the ground with
   heather and gorse drifts since 2026-11-27 (`6ba4ba3c9`). `docs/beauty-backlog.md` lines 62 and 92 and the header comment of
   `src/world/moorbeauty.js:7-9` say the owner parked heather. Either the drifts are live against the owner's wish, or the
   comments are wrong. Follow-up **`check-moor-heather-1211`**: render the Moor with and without the drift tint, show the owner,
   and either remove the tint or fix the three comments.
2. **Many done entries are not struck, and 40-odd merged passes are not logged.** This PR strikes the section 3 rows and
   adds the log rows. Follow-up **`beauty-backlog-keep-1211`**: have each beauty PR add its own log row and strike (a line in the
   job brief), because the file fell behind within two weeks.
3. **Two beauty PRs are open.** #1270 (MON-4) and #765 (WDS-2, open since 2026-12-10). Follow-up **`beauty-open-prs-1211`**: check
   each against current `main`, merge-train them if green, then log them.
4. **Next real targets** (open, unblocked): CMP-1 (H/S, camp fire glow and sparks, one pass for five territories),
   NBH-1 (H/S, the first screen every player sees), FAI-1 (M/S, Fair confetti and litter), MON-3 and REF-1 (unblocked by the
   staging moves), G-1 (H/M). Follow-up **`beauty-camp-glow-1211`**: CMP-1 as written in section 5.
5. **Section 4 is stale.** Follow-up **`headroom-areas-1211`**: make `scripts/headroom.mjs` print the street and clan area
   chunks (and the measured triangle rows) so section 4 can be replaced by the script's output, as its own header promised.
6. **Greenhouse (3.3 kB) and Crystal (1.9 kB) stages are nearly full.** Entries GRN-3, GRN-4 and CRY-2 need a staging move first.
   Follow-up **`beauty-greenhouse-room-1211`**: find what moved the Greenhouse figure from 37.1 to 106.7 and whether it is real.
7. **Rank table is not a ranking any more.** Its first three rows carry dates where the rank belongs, and struck rows keep their
   old scores. Follow-up **`beauty-backlog-rerank-1211`**: rebuild section 3 from the open list (the task of section 6).

## What this PR changes in the backlog

- Strikes section 3 rows 69, 73-77, 79-81, 89, 91, 95 and 98 that were done but not struck, and notes MOR-1 and G-2 and FRM-4.
- Adds log rows (section 8) for the merged ids above; moves the loose "Past rounds" sentence below the table.
- Does not change the briefs, the measured numbers of section 4 or any history. Section 4 gets one dated pointer to this review.
