# Review: the holiday keepsakes spec (2026-11-27, revision 2) against the code, 2026-12-18

Read against `main` at `9b9e3097b`; line numbers are at that commit. Report only: nothing under `src/`, `test/` or `scripts/` was changed,
and no save or id list was touched. The spec is `docs/superpowers/specs/2026-11-27-holiday-merch-design.md` ("spec Ln" below). The two later
designs are `2026-12-10-holiday-calendar-design.md` ("calendar") and `2026-12-10-holiday-day-rules-design.md` ("day rules").
Earlier reviews not repeated here: `2026-12-10-holiday-designs.md` (the set of 17 designs), `2026-12-10-holiday-calendar-step.md`,
`2026-12-17-holiday-windows-doc.md` (the generated table matches the code). Open holiday PRs at the time: #1621 (Lunar calendar slice) and
#1653 (Kwanzaa calendar slice); neither touches the three live ids.

**In short.** The spec is almost entirely built, and built close to its words: three ids, a dated calendar with a ten-year Hanukkah table,
ten shop items and three earned grand prizes plus the four Winter Lights pieces, a save record, lazy decor in all six places, finds,
home flair and a Settings row. What a reader would be misled by is the spec's *status text* (it says "No code" and "no holiday calendar
exists"), a few file names, and two promises that are not kept: the "Back again next year" note (D5) and "the host's clock decides the
room's holiday" (D7, D22). The 12-10 designs (calendar, day rules) have replaced the spec's two-holiday overlap rule with a list-based
rule; the spec's nearer-holiday rule (D24) is built, and the later "C0" step that the 12-10 review found missing is now on main.

Verdicts: **BUILT**, **PARTLY**, **NOT BUILT**, **CUT-ON-PURPOSE** (the spec's own "decided" lines win).

## Status table

| Item | State | file:line checked |
|---|---|---|
| **Calendar** | | |
| D1 three ids: Winter Lights, Christmas, Hanukkah, equal care | BUILT | `src/holidays.js:15` (`HOLIDAY_IDS`), `:8-10` |
| D1 Winter Lights 1 Dec to 6 Jan, spans New Year | BUILT | `src/holidays.js:60` |
| D1 Christmas shelf and decor 1 to 26 Dec | BUILT | `src/holidays.js:61` (`to` is 27 Dec midnight, so 26 Dec is the last day) |
| D2 table of windows, device local clock, recurring, New Year span | BUILT | `src/holidays.js:59-69`, `:124-137` (looks at years y-1, y, y+1) |
| D2 read "once per home screen and per walk start" | PARTLY | `holidayOn` is pure and takes `now`; callers pass `new Date()` per call (`src/game/walkdecor.js:18`, `src/ui/holidayflair.js:33`). Not per frame, which is what matters |
| D2 override `?holiday=winter|off` | BUILT | `src/holidays.js:100-111`; also `christmas`, `hanukkah`, `&night=`, and `&day=eve|day` (New Year, not in the spec) |
| D2 "Settings gets no clock switch for kids" | BUILT | Settings has only the decor pick, `src/settings.js:52,66` |
| D13 Hanukkah table, never a calculation | BUILT | `src/holidays.js:26-37`, header note `:21-25` |
| D13 table rows 2026 to 2030 | BUILT | `src/holidays.js:27-31`, all five match spec L63-67 |
| D13 "from memory, check against two calendars" | BUILT (checked) | `src/holidays.js:25` says every row 2026-2035 was checked against Hebcal on 2026-11-27: one source, not the "two" the spec asked for |
| D13 window = first night + 8 days; falls back to a fortnight from 5 Dec past the table | BUILT | `src/holidays.js:19,39,62-67` |
| D13 test that the table reaches at least +8 years | BUILT | `src/holidays.js:41` (`TABLE_YEARS_AHEAD`); held by `test/holidays.test.js` |
| D21 `nightOf(now)` 1 to 8, whole local day | BUILT | `src/holidays.js:164-179`; also `0` outside the window, so the week before shows no candles |
| **Shop items** | | |
| D14 five Christmas shop items, names, slots, prices (30, 35, 25, 30, 35) | BUILT | `src/foundwear/holidaywear.js:44-48` |
| D15 five Hanukkah shop items (25, 25, 30, 30, 35) | BUILT | `src/foundwear/holidaywear.js:53-57` |
| D16 no item over 35, no discounts, no bundles | BUILT | prices above; `src/progshop.js:153` has no discount path |
| D14/D15 sold in season only, never "missed for good" | BUILT | `canBuy` refuses when the shelf is shut, `src/progshop.js:153`; an owned piece always shows, `src/foundwear/holidaywear.js:239-243` |
| D15 shelf open the window and the week before | BUILT | `src/holidays.js:16,140` (`SHELF_LEAD_DAYS = 7`) |
| D14 Christmas shelf 1 to 26 Dec (no lead mentioned) | PARTLY | the same 7-day lead applies to Christmas, so it opens 24 Nov (`docs/holiday-windows.md` row "christmas ... 24 Nov"). Spec L72 says 1 Dec |
| D10 "Under 120 triangles each", chunk sizes | NOT CHECKED | no size figure was re-measured here; the budget gates (`npm run headroom`) own it |
| **Earned pieces** | | |
| D3/D4 Winter Lights four pieces (Lantern Charm, Snow Cap, Light-string Scarf, Star Topper) | BUILT | `src/foundwear/holidaywear.js:35-38` |
| D3 Christmas earned Little Gold Star (back) | BUILT | `src/foundwear/holidaywear.js:49` |
| D3 Hanukkah earned Menorah Glow (back, shows tonight's count) | BUILT | `src/foundwear/holidaywear.js:58`; lit by `nightOf` per the comment `:55` |
| D4 errand of three finds, one counted per walk | BUILT | `HOLIDAY_FINDS_NEEDED = 3`, `src/foundwear/holidaywear.js` (counter block); one per walk via `WALK_KEY`, `src/world/holidayfinds.js:33,183-186` |
| D4 finds are the holiday's own things (ornament, dreidel, gelt, snow-star) | BUILT | `src/world/holidayfinds.js:24` (`HOLIDAY_FIND_KINDS`) |
| D4 Winter Lights two routes (lit places and snow-stars), every three snow-stars give the next piece | BUILT | `PIECE_AT`, `src/holidaylights.js:11`; snow-stars `src/foundwear/holidayapi.js:27-36`, `SNOWSTARS_MAX = 12` |
| D4 save key `holidayFinds.snowstar<year>` up to 12; `winter<year>` unchanged | BUILT | `src/foundwear/holidaywear.js` (`snowstarKey`, `SNOWSTARS_MAX`), sanitizer branch for `snowstar` |
| D4 "nothing earned is only for sale, nothing for sale is only earned" | BUILT | earned rows have `prize: true`, price 0; shop rows have `season`, `HOLIDAY_CATALOG` in `holidaywear.js` |
| D20 gelt is a counter and a kind line, not paws | BUILT | `handle` writes no paws, `src/world/holidayfinds.js:171-196` (comment `:8-9`) |
| D20 pick-up rules: twinkle 20 m, chime 6 m, 15 m clear of spawn, no skill | BUILT | `src/world/holidayfinds.js:26-32` |
| D20 up to two finds a place in each of six places | PARTLY | find spots exist for five places only: neighborhood, park, farm, market, house, `src/world/holidayspots.js:72-78`. **Snowville has no find spots** (decor only), and no star spots either, `:84-90` |
| **Place decor** | | |
| D17 six places in order (Neighborhood, Old House, Market, Farm, Park, Snowville) | BUILT | `DECOR_PLACES`, `src/world/holidaydecor.js:39`; place data `src/world/holidayspots.js:15-110` |
| D17 not the Fairground, Seaside, Docks | BUILT | not in `DECOR_PLACES` |
| D17 the dreidel-and-gelt stall in the Market (decor only) | BUILT | `MARKET.stall`, `src/world/holidayspots.js:56` |
| D17 City Park big menorah by the pond | BUILT | `PARK.menorah`, `src/world/holidayspots.js:26` |
| D18 menorah of nine lights, shamash higher, lit left to right; no Star of David | BUILT | `menorahSvg`, `src/ui/holidayflair.js:46-53`; snow-star "no Star of David" comment `src/world/holidayfinds.js` (`snowstar`) |
| D19 lazy chunk, closed window builds nothing | BUILT | `src/game/walkdecor.js:12-20` (loads only when the pick is not Off and a window is open) |
| D19 one merged geometry per kind, own seeded stream, no colliders | PARTLY | `mergeGeometries` `src/world/holidaydecor.js:56`; own find stream `holidayfinds.js:23,58`. Not re-measured per place |
| D19 spots in `src/world/spots/holiday.js` | PARTLY | the data is in `src/world/holidayspots.js`; there is no `src/world/spots/` folder for it (the folder in the spec is `src/foundwear/spots/` for found outfits) |
| D19 decor wall-clock budget "re-measured, never raised" | NOT CHECKED | belongs to the build gates |
| **After the window** | | |
| D5 once earned, kept forever, rebuilt on every load | BUILT | `src/progsanitize.js:519-521` rebuilds from `holidays`; `HOLIDAY_CATALOG` rows are `prize: true` |
| D5 not earned in time: the errand reopens next year | BUILT | keys carry the window year, `holidayKey`, `holidayYear` `src/holidays.js:149-160`; a new year is a new key |
| D5 one-line kind note "Back again next year" | NOT BUILT | `grep "Back again\|next year"` finds no player-facing string in `src/`; the spec's "no missed-it message" is met by there being none |
| D11 no streak, no missed-night message, no "last chance" | BUILT | no such strings; `nightOf` simply shows more candles, `src/holidays.js:162-163` |
| **Storage** | | |
| D6 prize family `holiday: '<id>'`, `prize: true`, price 0 | BUILT | `src/foundwear/holidaywear.js` (`HOLIDAY_CATALOG`: `price: record.holiday ? 0 : record.price`) |
| D6 save field `holidays: { winter2026: bitmask }` | BUILT | `src/progsanitize.js:337-340,520,620`; `sanitizeHolidays` in `holidaywear.js` |
| D6 rebuilt into `unlocked.accessories` in `sanitizeState` | BUILT | `src/progsanitize.js:519-521` |
| D6 cloud merge is the union of bitmasks | BUILT | `src/catmerge.js:420` |
| D6 "no new SQL, rides the existing JSON save" | BUILT | no migration; format 9 carried the keys (`docs/save-format.md`) |
| (not in spec) key cap | CODE-ONLY | `HOLIDAYS_MAX = 256`, `holidaywear.js`; set by PR #776 |
| **Co-walk** | | |
| D7 both cats see each other's worn holiday pieces (ordinary accessories sync) | BUILT (by the ordinary path) | no holiday-specific code needed; `grep holiday src/coop/` finds none |
| D7 finds hidden from the room seed, same salted stream as found outfits | BUILT | `HOLIDAY_FIND_SALT`, `src/world/holidayfinds.js:23,58` (the walk's seed is the room seed on a co-walk, `src/game/roomstart.js:50`) |
| D7 a find picked up by either gives the piece to both | PARTLY | a partner's cat reaching a find counts for *this* child's own save (`holidayfinds.js:160-161`, toast "partner" line), as found outfits do. It is counted in each player's own save through that walk, not "given to both" by a shared write |
| D7/D22 host's clock decides the room's holiday | NOT BUILT | `decorSet(pick, now)` and `planHolidayFinds` use the local `now`, `src/world/holidayfinds.js:215`, `src/world/holidaydecor.js:43-52`. Two devices with different dates or different Settings picks can build different decor and different find kinds from one seed |
| D22 each player's own shelf and pieces are their own save | BUILT | per-player progression |
| **Home flair (D23 to D29)** | | |
| D23 light strip, greeting, badge, snow-dust on title, tinted menu header | BUILT | `src/ui/holidayflair.js:84-154` |
| D24 nearer holiday only on overlap days; other named in Menu; tie goes to the one that began first | BUILT | `pickHoliday`, `src/ui/holidayflair.js:25-42` |
| D25 greeting lines (exact words) | BUILT | `greeting`, `src/ui/holidayflair.js:45-49` (same strings as spec L116) |
| D26 lazy module `src/ui/holidayflair.js`, CSS and inline SVG, no canvas | BUILT | `src/ui/holidayflair.js:1-6` |
| D27 Settings row "Holiday decorations": Automatic, Christmas, Hanukkah, Off | BUILT | `src/settings.js:52,66`; `src/ui/homesettingsview.js:93-94` |
| D27 hides flair and decor, never the shelf or owned pieces | BUILT | `src/progshop.js:153` ignores the setting; `src/game/walkdecor.js:18` obeys it |
| D28 reduced motion stills lights and snow-dust; no flashing | BUILT | `.hf-still`, `@media (prefers-reduced-motion)`, `src/ui/holidayflair.js:105-106` |
| D28 TV scale and phone sizes | BUILT | `html.tv`, `html.phone` rules, `src/ui/holidayflair.js:67-72` |
| D9 holiday strings are one table, plain words in both sets | BUILT (differently) | `src/world/holidayfindwords.js:3`: no entry in the everyday set's `PHRASES`; the same words reach both sets from the shared table. Spec L45 said "the everyday set carries a `PHRASES` entry for every id" |
| D9 banned-word scan on every holiday string | BUILT | PR #1234 (one banned-word list checked against every greeting and find name) |
| D8 VoiceOver names via `wear.<id>.name` | BUILT | `name: () => phrase('wear.<id>.name')` on every row, `holidaywear.js:35-58` |
| D12 build order (Winter, Christmas, Hanukkah; other seasons later) | BUILT | three live; the later seasons are held ids, `HOLIDAY_WEAR_HELD`, `src/foundwear/holidaywear.js:73-110` |
| "Not in scope" (no money, no trading, no calendar screen, no holiday-only areas) | BUILT | nothing of these exists |

## The two 12-10 designs against the spec

| Spec rule | What replaced or contradicts it | State |
|---|---|---|
| D24 nearer-holiday rule on 1 to 26 Dec (two holidays) | Calendar D1: one rule for every id, each holiday gets an own day; a list, not a pair. Day rules 1.1 restates it | Spec rule still true for the three live ids and built, `src/ui/holidayflair.js:25-42`; the code reads own days from `holidayOwnDay`, `src/holidays.js:71-85` |
| D14/D15 equal care between two holidays | Day rules section 2: decor in a place is capped at two sets, a third only on an own day; finds a walk are capped at two across any number of holidays | Built for two (`shareFindCap`, `src/world/holidayfinds.js:41-45`); the "at most two decor sets a place" rule and ranked-list decor are **not built**, `decorSet` still knows only Christmas and Hanukkah, `src/world/holidaydecor.js:43-52` |
| D4/D20 one find counts per walk | Day rules section 2 notes one shared walk key (`WALK_KEY`) so on a shared day the first find uses the other holiday's count; flagged as an owner question | Unchanged in code, `src/world/holidayfinds.js:33,183` |
| D27 Settings choices Automatic, Christmas, Hanukkah, Off | Day rules section 3: the list follows the listed ids; a pick outside its window behaves as Automatic | Built: `HOLIDAY_DECOR` follows `HOLIDAY_IDS` (`src/settings.js:66`) and PR #1013 fixed the loader. Not yet more than the three ids |
| D2 override `?holiday=winter|off` | Calendar D8: every id through `parseOverride`; Day rules 3: `?holiday=<id>` closes all others | Built for the three ids, `src/holidays.js:100-111` |
| Spec L10 "No holiday calendar exists" | PR #691 (calendar plan), #851 (shared calendar step), #1208 (windows 2027-2036) | Stale in the spec; the calendar is live |
| D3 New Year as a note under Winter Lights | Calendar D3: New Year is not a fifth window and not an id | Built as a moment, `src/ui/newyear.js`, PR #1623, no id and no save |
| Own days for future ids | Calendar D1 | `OWN_DAY_FIXED` holds seven ids that are **not** in `HOLIDAY_IDS` (`valentine`, `spring`, `summer`, `catday`, `harvest`, `masquerade`, `kwanzaa`), `src/holidays.js:74-77`. It is data waiting for the builds; `holidayOn` returns false for them (`:125`), so nothing shows. Lunar and Diwali rows are left to their builds, `:72-73` |

## Spec says but code does not

1. **"Back again next year" note** (spec D5, L33). No such line. The errand does reopen (new window year, new key), but nobody tells the child.
2. **The host's clock decides the room's holiday** (D7 L39, D22 L103). Each device uses its own clock and its own Settings pick. The seed is shared, so spot choice agrees, but whether a holiday is open, and which kind (dreidel or gelt, ornament) is chosen, can differ on a co-walk across a window edge or with different picks.
3. **A find picked up by either player gives the piece to both** (D7). Code counts a partner's reach for this child's own counter only; each player's three finds are their own.
4. **Finds in six places** (D20 L97 "in each of the six places"). Snowville has decor and no find spots, `src/world/holidayspots.js:72-90`.
5. **Christmas shelf 1 to 26 Dec** (D14). Code opens it a week earlier (24 Nov) as it does for Hanukkah.
6. **Hanukkah dates "checked against two published calendars"** (D13). One source (Hebcal) is cited in code, `src/holidays.js:25`.
7. **Spots file path** `src/world/spots/holiday.js` (D19). The real file is `src/world/holidayspots.js`.
8. **"The everyday set carries a PHRASES entry for every id"** (D9). The holiday strings sit in one shared table and are deliberately absent from the everyday set, `src/world/holidayfindwords.js:3`.
9. **Settings "applies at once"** (D27 L122). Not re-tested here; the flair mounts after a render (`mountFlair`, `src/ui/holidayflair.js:122-154`), so it applies on the next render of home or the Menu. Check on a device before calling it a defect.

## Code does but spec does not say

1. **A fourth, undeclared moment: New Year** on 31 Dec and 1 Jan, `?holiday=winter&day=eve|day`, `src/ui/newyear.js`, `src/holidays.js:109`, PR #1623.
2. **`SHELF_LEAD_DAYS` for both shops**, and the `shelfShows` rule that a locked seasonal piece is hidden unless owned, `src/foundwear/holidaywear.js:239-243`.
3. **Key cap `HOLIDAYS_MAX = 256`** with "newest kept" trimming, `src/foundwear/holidaywear.js` (`newestKept`).
4. **Held pieces for eight other holidays** (Harvest, Spring, Summer, Valentine, Masquerade, plus the Ride pack's six pieces): `HOLIDAY_WEAR_HELD`, `src/foundwear/holidaywear.js:73-110`, and `SAVE_HOLIDAYS` / `KEY_RE` naming them so a save already holds their keys (format 9), `:119-120`. The spec says nothing of any of this.
5. **`OWN_DAY_FIXED` and `OWN_DAY_MOVING`** for ids that are not yet listed, `src/holidays.js:74-79`.
6. **The "Light the Lights" spark route** (lit places) as a second way to the four Winter pieces, `src/holidaylights.js`, `src/game/winterlights.js`; the spec names it once (L27) but the design it points to is a separate document.
7. **The monthly errand** shares the finds chunk, `src/world/holidayfinds.js:17,215`, behind `?monthly=1`.
8. **Pad-and-TV flair rules and the Board layout** (`html.tv:has(.hf-greet)` and the visit celebration clash rules), `src/ui/holidayflair.js:67-100`.
9. **The generated table** `docs/holiday-windows.md`, built by `test/holidays.test.js`.

## What a spec reader would be misled by today

- **L3 "DESIGN ONLY ... No code."** and **L10 "No holiday calendar exists. 'Winter Lights' is not in code yet."** Both false. The calendar, ten items, three earned pieces, finds, six places of decor, flair and the Settings row are all built.
- **L7 "`src/progression.js:285-390`"** and the other pre-build line numbers. The accessories catalogue has moved (`src/progcatalogue.js`), and holiday rows come from `HOLIDAY_CATALOG` (`src/foundwear/holidaywear.js`).
- **L12 budgets** ("665.7 of 720 kB", "up to 5 kB start-up per feature"). Out of date by weeks; read `npm run headroom` and `test/fixtures/startup-kb.json`.
- **L59/L69 table "from memory"**. They are now checked rows and the table runs to 2035, not just 2030.
- **D19's path** `src/world/spots/holiday.js`.
- **D24's "nearer holiday only (the one whose own day is closer)" for two holidays.** True, but the rule now lives in the calendar and day-rules designs as a ranked list with caps. A builder adding Kwanzaa or Lunar must read those, not D24.
- **D9** says the everyday set needs a phrase for every id. It does not.
- **D4 L27-30** is a design for Winter Lights that the text still calls "decided"; it is built exactly as written, so it is the safest part of the spec.
- **Status block** lists "Revision 2 replaces D1, D3, D4 and D9 to D12 and adds D13 to D22"; revision 3 (D23 to D29, home flair) is in the file under its own heading but the opening status line does not mention it.
- **Open questions listed under "What the owner must decide (revision 2)"** (L134) read as undecided. All are decided by being built: D1, D13 to D18, D20, D12, D23, D24, D27. Only the owner's picture-page sensitivity review (D18) is not visible in the repo.

## For the owner

1. **Is the "Back again next year" note (D5) wanted?** It would be one line in the player's face on a closed errand. The spec asked for it; the code and every later design are silent, and "no missed-it message" is also a spec rule. This is a call about what a child sees.
2. **Co-walk across a window edge or with different Settings picks** (D7, D22): should the host's holiday decide the room, as the spec says, or should each device keep its own clock and pick? Today it is each device's own.
3. **A partner's find: shared piece or each player's own three?** (D7 says "gives the piece to both"; code counts for each.) A save-affecting choice, so the owner's.
4. **Snowville finds**: leave Snowville decor-only, or give it find spots (spec D20 says six places)? A look-and-feel decision.
5. **One walk-log key for both holidays** (day rules section 2, `WALK_KEY`): on a day Christmas and Hanukkah are both open, one find counts per walk across both. The day-rules design flags it. Owner's choice.
6. **Second source for the Hanukkah table** (D13 asked for two calendars). Hebcal alone is cited. Owner or a later job can decide whether one source is enough.
7. **Sensitivity check (D18)** before any release: the repo holds no record of it.
8. **Kwanzaa and Lunar** slices (#1621, #1653) change who wins the home line on 26 Dec to 1 Jan (calendar D2). Not a spec D question, but the Hanukkah nights 3 to 8 in 2027 and 2030 lose the home line to Kwanzaa. Owner read first, as both designs say.

## Suggested jobs (each small)

1. **Fix the spec's status and paths** (docs, tiny): mark the spec "BUILT, see `docs/reviews/2026-12-18-holiday-merch-spec.md`", fix L3, L10, L12, L59, D19's path, and the L134 list. File: the spec; ~20 lines.
2. **Add Snowville find spots** (only if the owner says yes to item 4): `src/world/holidayspots.js` `HOLIDAY_FIND_SPOTS`/`HOLIDAY_STAR_SPOTS` rows plus the test that proves each against the built place; small.
3. **Make decor and find kind follow the room's holiday on a co-walk** (only if the owner says yes to item 2): `src/world/holidayfinds.js:215`, `src/game/walkdecor.js`; needs the host's `now` or holiday id in the room event; medium, touches the co-walk wire, so a design first.
4. **A pin test that the seven `OWN_DAY_FIXED` ids stay out of `HOLIDAY_IDS` until their builds land** (docs/pin-tests.md): `test/holidays.test.js`; tiny. (Check first: it may already be covered.)
5. **Reconcile the "one find a walk" key** if the owner chooses to give each holiday its own count: `src/world/holidayfinds.js:33,183`, tests `test/holidayfinds.test.js`; small.
6. **Close the D9 mismatch in the spec text only** (everyday set carries no holiday phrases) to save a future builder adding duplicate rows; part of job 1.
