# Review: den style packs design (2026-12-09) against what is built (checked 2026-12-18)

Docs only. Checked on `main` at `c5495ea0d`. Design: `docs/superpowers/specs/2026-12-09-den-style-packs-design.md`. No code, look or save change here.

**Short version:** slices 1 and 2 are built (behind `?denpacks=1`, off by default). Slice 3 is partly built (the "Use it / Put away" cards exist, the style strip and "Dress the den" do not). Slices 4 to 7 (the pieces) are not built: there are no builders, so the shop offers no pack piece yet, only the four papers and floors.

## Slices (section 11)

| # | Slice | State | Evidence |
|---|---|---|---|
| 1 | Save, catalogue, switch | **Built**, with differences below | 48 rows `src/denpacks.js:1-33`, appended in `src/den.js:49-50`; `pack` / `surface` tags `src/types/save.d.ts:176-179`; `DEN_OWNED_MAX` 128 `src/denrecord.js:18`; pseudo-spots in `ALL_DEN_SPOT_IDS` `src/denrecord.js:21` and `canPlaceDen` `src/den.js:60-61`; switch `src/denpackflag.js:6-17`; `denForSale` `src/den.js:73`; editions line `features/editions.json:75`; refund via the `den` line of `PAID` `src/catmerge.js:82`; sentinels `test/denpacks.test.js:31-90`, `test/catmerge.paws.test.js:44`. Save format landed as **16** (now 17), see section 8 below. |
| 2 | Wallpaper and floor | **Built** | palettes `src/world/denstyles.js:12-22`, `styleOf` `:24-32`; parameterised `wallpaper()` `src/world/dencosy.js:257`, `repaperCosy` `:466`; live `restyle` `src/world/den.js:749`; "Use it / Put away" `src/ui/denshop.js:67-73` and `src/ui/denstyleact.js:9-24` (wired `src/ui/denshopview.js:258,283`); tests `test/denpacks.test.js:91-130`. Whether the Star Nook colours were chosen by looking at pictures is not checked here. |
| 3 | Style strip, "Dress the den", style lines | **Not built** (only the card actions of slice 2 exist) | No strip, counter, badge, "Dress the den", spot table or undo: the Shop tab is still one flat list (`src/ui/denshop.js:171`). No style line in `src/denwishwords.js`, `src/denwishrules.js` or `src/denwishes.js`. Pack rows are not filtered out of the flat list by tag (the design's "Everything else"); instead `isDrawn` hides every piece without art. |
| 4 | Cabin pieces | **Not built** | `PACK_DEN_BUILDERS` is `Object.freeze({})`, `src/world/denpackart.js:12`; no icons (`test/den.contract.test.js:120-121` exempts pack rows). |
| 5 | Seaside Cottage pieces | **Not built** | same |
| 6 | Star Nook pieces | **Not built** | same |
| 7 | Tea Garden pieces | **Not built** | same |

How "no art" is handled (a change from the design): slice 1 said pieces would show the icon fallback. What was built is stricter: `isDrawn` (`src/world/denpackart.js:14-17`, used `src/ui/denshop.js:14,171`) means a piece with no builder is **not offered at all** (no Buy, no price), while an already-owned one stays owned (`test/denpacks.test.js:131-190`). A new piece appears in the shop by itself when a builder is added to `PACK_DEN_BUILDERS`. Slices 4 to 7 are therefore independent of each other, as the design said.

Other differences from the design text:
- The switch file is `src/denpackflag.js` (design: `src/denpacksflag.js`); the query is still `?denpacks`.
- Palettes live in `src/world/denstyles.js` (design said inside `dencosy.js`), imported lazily with the den chunk.
- `src/denpacks.js` builds the 48 rows from a compact table (commit `488689a84`, start-up -0.1 kB) instead of 48 literal rows.
- Section 6 (style lines) is not built (slice 3); section 9's budget re-check has nothing to measure until pieces exist.

## Section 2: the four styles against `src/denpacks.js`

All 48 ids, names and prices match the design tables exactly. The four packs are `cabin` (`cab`), `sea` (`sea`), `star` (`star`), `tea` (`tea`) (`src/denpacks.js:21-26`); the ids are `cab`, `sea`, `star`, `tea` plus: logs, jar, cones, quilt, stool, rug, shelf, chair, stove, bunk, wall, floor; shell, jar, net, buoy, bench, rug, pot, deck, light, boat, wall, floor; string, jar, pouf, atlas, table, rug, cot, chair, telescope, moon, wall, floor; tins, cup, bloom, fern, seat, mat, table, screen, fountain, tree, wall, floor. Design ids check: `starstring`, `startelescope`, `teacup`, `teatins` and the rest all match. The prices are `[15,15,20,20,25,30,35,40,50,55,60,40]` (`:18`): 305 for the ten pieces, 405 a style. The display names are "Cabin wallpaper", "Seaside wallpaper", "Star Nook wallpaper", "Tea Garden wallpaper" (and "floor"). The owner's likely swap (a Warrior Cats pack in place of Tea Garden) has **not** been made.

## Section 8: the save change against `docs/save-format.md` and `src/savekeys.js`

- **The design said format 8 to 9. Reality: format 16.** Numbers 9 to 15 were taken by other work while the packs waited, and 11 was held for them (`docs/save-format.md:81`). The packs landed as 16 (`docs/save-format.md:86`, dated 2026-12-15), and `SAVE_FORMAT` is now **17** (`src/saveformat.js:9`; 17 is the redrock/other place ids step).
- The design said the owner had not approved the shape. The save-format entry now records "owner approved the shape in principle, 2026-12-09" (`docs/save-format.md:86`). I did not verify that approval beyond that line.
- Matches the design: no new top-level key (format 16's key list is format 15's byte for byte, `test/fixtures/save-keys.json:1040`); two reserved spots `style-wall` / `style-floor`; cap 64 to 128; the refund goes through the existing `den` line in `PAID`, so no 48-row `REFUNDED` table was needed (the design's `REFUNDED` name has since become `PAID` in `src/catmerge.js`); older build drops the new ids.
- **Is any pack id already saved?** Not by the game today: with the switch off (the default, `src/denpackflag.js:6`), `denForSale` is false for a pack row (`src/den.js:73`), so no one can buy one, and no pack piece has art, so even with `?denpacks=1` only the eight papers and floors can be bought. A save made with the switch on can hold the eight paper and floor ids and `style-wall` / `style-floor`; nothing in the repository's source writes one. The ids are listed as allowed in `test/fixtures/save-keys.json` (e.g. `cabwall` at `:6576`, `cabstove` at `:6575`, `style-wall` at `:6661`), and in the sanitizer through `DEN_ITEMS`. `src/savekeys.js` is the list of localStorage keys and holds no pack id. Because the sanitizer keeps all 48 ids even with the switch off, a save that someone made on the web with `?denpacks=1` could hold them: unknowable from the repository, and it is the reason the ids are append-only (`src/denpacks.js:6-7`).
- No save change is proposed.

## What is left, in order

1. Slice 3: the style strip, "Dress the den", the style lines. It needs no new save (it writes `den.placed` only).
2. Slices 4 to 7: a builder per piece in `PACK_DEN_BUILDERS`, an icon, and a check of the den's budget (`test/budget.test.js:464,479`). Independent of each other.
3. Only then consider turning `DENPACKS_DEFAULT_ON` on. Before that, the shop would sell only four papers and four floors.
