# The two solstice evenings: Lantern Evening in June, Star Evening in December (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no save change; nothing added to `src/` or `features/`. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

Why this holiday: the sun's two turning points are fixed by astronomy, belong to no religion or country, and every family can share them: **the longest light** (late dusk, fireflies, lanterns at the water, around 21 June) and **the longest night** (stars, a lantern walk, around 21 December). Two gentle evenings, one design, the same pieces of machinery. Nothing earlier covers it (`grep -ril solstice docs/superpowers/specs` and the HQ briefs: no hit). Summer Splash, Cat Day and Harvest Moon are different moments; the clash check is D3 and section "Dates".

**OWNER READ REQUIRED BEFORE ANY BUILD (D2, D4, D5).** Solstices are kept in many ways by many peoples (Midsummer in the Nordic countries, Dongzhi in East Asia, Yule, Inti Raymi, Shab-e Yalda, and more). This design keeps **none** of them by name: no maypole, bonfire, wreath, crown, feast or ritual, and the word "Midsummer" never appears on screen. The owner should read the names (D2), the ban list (D4) and the shop pieces (D5), ideally with a family that keeps one of these traditions, before slice S2 is built. Nothing here should be built from this document alone.

Pictures: `tools/verify/solstice/*.png` (gitignored, named in the PR). They are **mock-ups**: the real Park and Neighborhood builders in the game's own dusk (`render/dusk.js`), with plain lanterns, posts, a blanket and stars added by the throwaway page `tools/verify/verify-solstice-mockups.html` (itself gitignored, copied from `verify-holiday-bling.html`). Not the build.

## What exists today (read before writing)

- `src/holidays.js`: `HOLIDAY_IDS` (`:15`, winter, christmas, hanukkah), `SHELF_LEAD_DAYS = 7` (`:16`), `HANUKKAH_FIRST_NIGHT` (`:27`, a table `{year: [month, day]}`, "a table, never a calculation"), `TABLE_YEARS_AHEAD = 8`, `holidayWindow(id, y)` (`:55`, `{from, to}` local midnight, `to` exclusive), `parseOverride` (accepts any listed id), `holidayOn`, `shelfOpen`, `activeHolidays`.
- `src/holidaylights.js`: "Light the Lights" (winter only): finishing things earns sparks, a place with 3 is lit, `PIECE_AT` gives the four winter pieces. Pure rules, no THREE. The solstice **does not reuse its rules** (they belong to Winter Lights); it reuses the *look* of lit strings and lanterns from `src/world/holidaydecor.js` (steady bulbs, a basic material that reads lit at dusk) and the find pipeline of `holidayfinds.js` (`HOLIDAY_FIND_KINDS`, `FINDS_A_WALK = 2`, twinkle 20 m, chime 6 m).
- `src/monthly.js` (behind `?monthly=1`, rows for 2027): **June** `shell` at Seaside (Shell Charm), **July** `firefly` in the Neighborhood (Firefly Lantern, collar), no December row (December is Winter Lights'). No prize here may repeat these (D5).
- Sibling designs: Summer Splash (14 to 28 Jun, **already has dusk fireflies in the Park**, bunting and a sprinkler in the Neighborhood and Park), Cat Day (5 to 11 Aug), Harvest Moon (22 Sep to 15 Nov), and the calendar plan `2026-12-10-holiday-calendar-design.md` (its D1 own-day rule, its D6c shared 2-find cap, its format-10 step).
- Wear: `HOLIDAY_WEAR` and the `holidays` record keyed `<id><year>` by `KEY_RE`; `earnHolidayPiece` is generic over the id. Format 9 (`docs/save-format.md`) already holds five holidays' keys; the solstice ids are **not** in it.
- Budgets (`docs/beauty-backlog.md` section 4, 2026-11-26; re-read at build): Neighborhood 402/450 meshes, 40,386/70,000 triangles; Park 178/210 meshes (32 left), 28,214/40,000 triangles; Docks 527/600 meshes, 76,938/90,000 triangles; **Seaside tri-tight (3.8k left)**, so it gets **nothing but colour or shader** and in fact nothing at all here. Start-up recorded `625.93` kB (`test/fixtures/startup-kb.json`) against the 720 kB ceiling.

## Dates

The solstice is an **instant** (the sun at its extreme), so its calendar date depends on the time zone by up to a day. The game uses the device's local calendar and a window of three days, **the evening date minus one to plus one**, so every zone's date falls inside it (checked below). A table of the evening date by year is kept, in the house style of `HANUKKAH_FIRST_NIGHT`, so the window is centred; the alternative is a fixed `20 to 22` for both months (no table, covers every row) and the owner may choose it (D1).

**Source and honesty.** I could not check these against a published table offline. They are the output of a throwaway node script (not committed) implementing Meeus, *Astronomical Algorithms*, ch. 27 (accuracy about a minute), with a rough Delta-T of 69 s. It reproduces the instants I know from published tables: 2026 June 21 08:24 UTC, 2026 December 21 20:50 UTC (15:50 US Eastern), 2028 June 20 about 20:01 UTC. Every row is therefore **(est.)** until the S1 job checks it against a named source (the US Naval Observatory's "Earth's Seasons" table, aa.usno.navy.mil, and timeanddate.com as the second). The UTC date is the date given; the right-hand columns show the local date in three zones to show why the window is three days.

| Year | June solstice (UTC) | Evening date | Local date: New York / Tokyo | December solstice (UTC) | Evening date | Local date: Los Angeles / Tokyo | Source |
|---|---|---|---|---|---|---|---|
| 2026 | 21 Jun 08:24 | 21 Jun | 21 / 21 | 21 Dec 20:50 | 21 Dec | 21 / 22 | Meeus ch. 27; matches the published instants (est.) |
| 2027 | 21 Jun 14:10 | 21 Jun | 21 / 21 | 22 Dec 02:42 | 22 Dec | 21 / 22 | Meeus (est.) |
| 2028 | 20 Jun 20:01 | 20 Jun | 20 / 21 | 21 Dec 08:20 | 21 Dec | 21 / 21 | Meeus; June matches the published 20:01-20:02 (est.) |
| 2029 | 21 Jun 01:48 | 21 Jun | 20 / 21 | 21 Dec 14:14 | 21 Dec | 21 / 21 | Meeus (est.) |
| 2030 | 21 Jun 07:31 | 21 Jun | 21 / 21 | 21 Dec 20:09 | 21 Dec | 21 / 22 | Meeus (est.) |
| 2031 | 21 Jun 13:17 | 21 Jun | 21 / 21 | 22 Dec 01:56 | 22 Dec | 21 / 22 | Meeus (est.) |
| 2032 | 20 Jun 19:08 | 20 Jun | 20 / 21 | 21 Dec 07:56 | 21 Dec | 20 / 21 | Meeus (est.) |
| 2033 | 21 Jun 01:01 | 21 Jun | 20 / 21 | 21 Dec 13:45 | 21 Dec | 21 / 21 | Meeus (est.) |
| 2034 | 21 Jun 06:44 | 21 Jun | 21 / 21 | 21 Dec 19:34 | 21 Dec | 21 / 22 | Meeus (est.) |
| 2035 | 21 Jun 12:32 | 21 Jun | 21 / 21 | 22 Dec 01:30 | 22 Dec | 21 / 22 | Meeus (est.) |

Every local date in the table lies inside the evening date minus one to plus one. Outside 2026 to 2035 the fallback is a fixed **20 to 22** in both months (`HANUKKAH_FALLBACK`'s model); `TABLE_YEARS_AHEAD` (8) is held by the same kind of test.

**Windows and shelves** (evening date minus 1 to plus 1; shelf = 7 days before, `SHELF_LEAD_DAYS`):

| Year | June window | June shelf opens | December window | December shelf opens |
|---|---|---|---|---|
| 2026 | 20 to 22 Jun | 13 Jun | 20 to 22 Dec | 13 Dec |
| 2027 | 20 to 22 Jun | 13 Jun | 21 to 23 Dec | 14 Dec |
| 2028 | 19 to 21 Jun | 12 Jun | 20 to 22 Dec | 13 Dec |
| 2029 | 20 to 22 Jun | 13 Jun | 20 to 22 Dec | 13 Dec |
| 2030 | 20 to 22 Jun | 13 Jun | 20 to 22 Dec | 13 Dec |
| 2031 | 20 to 22 Jun | 13 Jun | 21 to 23 Dec | 14 Dec |
| 2032 | 19 to 21 Jun | 12 Jun | 20 to 22 Dec | 13 Dec |
| 2033 | 20 to 22 Jun | 13 Jun | 20 to 22 Dec | 13 Dec |
| 2034 | 20 to 22 Jun | 13 Jun | 20 to 22 Dec | 13 Dec |
| 2035 | 20 to 22 Jun | 13 Jun | 21 to 23 Dec | 14 Dec |

## Clash check, 2026 to 2035 (a throwaway node script over `holidayWindow` and the tables; every row is its output)

Against Winter Lights (1 Dec to 6 Jan), Christmas (1 to 26 Dec), Hanukkah (`HANUKKAH_FIRST_NIGHT`), Summer Splash (14 to 28 Jun), Cat Day (5 to 11 Aug), Harvest Moon (22 Sep to 15 Nov), and Kwanzaa (26 Dec to 1 Jan, **est.**: brief only). Spring, Valentine, Lunar, Masquerade and Diwali never reach June or December and are omitted.

| Year | June window sits inside | December window sits inside | Hanukkah window also open | Shelves also open in the December window |
|---|---|---|---|---|
| 2026 | Summer Splash | Winter Lights, Christmas | no (4 to 12 Dec) | Christmas; Kwanzaa (est.) |
| 2027 | Summer Splash | Winter Lights, Christmas | no (starts 24 Dec; its shelf is open) | Christmas, Hanukkah, Kwanzaa (est.) |
| 2028 | Summer Splash | Winter Lights, Christmas | **yes (12 to 20 Dec: 20 Dec)** | Christmas, Hanukkah, Kwanzaa (est.) |
| 2029 | Summer Splash | Winter Lights, Christmas | no (1 to 9 Dec) | Christmas; Kwanzaa (est.) |
| 2030 | Summer Splash | Winter Lights, Christmas | **yes (20 to 28 Dec: all 3 days)** | Christmas, Hanukkah, Kwanzaa (est.) |
| 2031 | Summer Splash | Winter Lights, Christmas | no (9 to 17 Dec) | Christmas; Kwanzaa (est.) |
| 2032 | Summer Splash | Winter Lights, Christmas | no (27 Nov to 5 Dec) | Christmas; Kwanzaa (est.) |
| 2033 | Summer Splash | Winter Lights, Christmas | **yes (16 to 24 Dec: all 3 days)** | Christmas, Hanukkah, Kwanzaa (est.) |
| 2034 | Summer Splash | Winter Lights, Christmas | no (6 to 14 Dec) | Christmas; Kwanzaa (est.) |
| 2035 | Summer Splash | Winter Lights, Christmas | no (starts 25 Dec; its shelf is open) | Christmas, Hanukkah, Kwanzaa (est.) |

Cat Day (5 to 11 Aug) and Harvest Moon never come near either window, so no row is needed for them. What the table says, plainly: **both solstice windows sit wholly inside another holiday, every year.** June is always inside Summer Splash; December is always inside Winter Lights and Christmas (Christmas ends 26 Dec; the December window ends at most 23 Dec), and in three of ten years inside Hanukkah. There is no clean date to choose, because the sun does not care about the calendar. That decides D3.

## Decisions (each one line; answer yes or change it)

### D1. What it is, and the window
Recommend **two evenings of one design**: `eveninglight` in June and `longnight` in December (ids; letters only, for `parseOverride` and `KEY_RE`), each a **three-day window, the evening date minus one to plus one**, from the table above, shelf from **7 days before** (`SHELF_LEAD_DAYS`). Reason: the equal care of every other holiday (a window, a shelf week, a greeting, a keepsake), but short, because one night alone is missed by a child who does not play that day and a fortnight would be a season (Summer Splash already is one). Code: two `holidayWindow` branches reading a `SOLSTICE_EVENING` table `{ year: { june: day, dec: day } }`, frozen, 2026 to 2035, fallback 20 to 22; the alternative (owner's call) is the fixed 20 to 22 with no table: it saves about 0.3 kB and one test and loses nothing but centring. Switch: `?holiday=eveninglight` and `?holiday=longnight` (the existing `parseOverride`); `?holiday=off` turns both off.

### D2. Names and words
Recommend on screen **"Lantern Evening"** (June) and **"Star Evening"** (December), never "Midsummer", "Yule" or any tradition's name, and **never "longest day" or "longest night" on screen**. Reason: the two names say what the family does, not what the sun does, so they stay true in the southern hemisphere, where the June solstice is the shortest day and the December one the longest. Known limit, said plainly (as Harvest Moon D2 does): the window follows the **device's calendar**, so a southern family sees Lantern Evening on their longest night; it still works (lanterns and stars) and `?holiday=` is the escape. No hemisphere detection (a location guess in a children's app). Greetings: **"Happy Lantern Evening! The lanterns are lit by the water."** and **"Happy Star Evening! Come and look at the stars."** (both under 40 characters of the line that matters; re-check the 390-wide phone at build).

### D3. How it sits inside the holidays it overlaps (the real design question)
Recommend the solstice evenings are **layers, not seasons**: they add decor, one errand and one keepsake, but **never take the home screen**. `pickHoliday` (`src/ui/holidayflair.js`) leaves them out, so Summer Splash keeps the June home and Christmas, Hanukkah or Winter Lights keep December's; the home gains **one extra greeting line** on the three days. Reason: the calendar plan's D1 own-day rule would give the evening a 0 to 1 day distance and so win the home from Christmas on 20 to 23 December, silently changing a live holiday's greeting for a minor one, against equal care. A layer takes nothing from anyone. (Summer's own day is 21 Jun in that plan; leaving the solstice out of `pickHoliday` also avoids a tie.) The same rule: the walk's **shared two-find cap** (calendar plan D6c) covers the solstice errand, kind chosen by the room seed, so a 20 December walk never offers more than two holiday finds in all.

### D4. What it never is (ban list)
Recommend an allow list and a ban list, written into the build and tested as a banned-word and banned-shape scan. Allowed: paper lanterns (steady, warm), floating lanterns on water, fireflies, stars, a blanket on grass, a lit path, soft dusk and a clear night sky. Banned: **fire** of any kind (no bonfire, torch, candle flame, flicker), maypole, wreath, flower crown, feast, a sun or moon face, a figure or ritual, "darkest" or "dark" wording, any sound beyond the existing find chime, and anything that hides the cat or the path. Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) with **"longest night"** the one allowed exception in the doc but not in the game (D2). Reason: the longest night is easy to make spooky and the players are 9 and 11; every light here is steady and warm. Owner read required (the block at the top).

### D5. Shop items and the two keepsakes (none a duplicate)
Recommend **three shop pieces per evening, six in all, 75 paws in June and 90 in December**, none over 35, plus **one earned keepsake each**. The slots are chosen where the winter and harvest sets are thin, and no shape repeats the monthly or holiday pieces (the build greps `HOLIDAY_WEAR`, `monthly.js` and `catalog` for each id first):

| Evening | Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|---|
| June | Meadow Ribbon | collar | 20 | a soft ribbon in wildflower colours, no glow | Firefly Lantern (July, a lantern), Lantern Charm (winter) |
| June | Apricot Dusk Scarf | neck | 30 | a scarf fading apricot to dusk blue | Leaf Scarf, Plaid Scarf, Light-string Scarf (other colours and shapes) |
| June | Paper Boat Charm | back | 25 | a tiny folded paper boat riding the back | Shell Charm (June, Seaside) |
| June keepsake | **Twilight Cape** | body | 0 (earned) | a short indigo-to-apricot cape with three steady dots | the only cape; Harvest Vest and Petal Sweater are knits |
| December | Indigo Night Scarf | neck | 30 | deep blue with a few cream dots | the other scarves (colour, dots) |
| December | Star Chart Collar | collar | 25 | a navy band with five tiny steady dots joined by lines | Lantern Charm, Moon Lantern Collar (no lantern) |
| December | Stargazing Blanket | back | 35 | a small rolled blue blanket with a cream cord | Apple Basket, Acorn Satchel (a roll, not a basket or satchel) |
| December keepsake | **Stargazer Specs** | face | 0 (earned) | round little spectacles with a pale star glint in each lens | Lolly Shades, Masquerade Mask (the only spectacles); **not** a star on the head: Star Topper Halo and Little Gold Star exist |

Ids (to grep first): `meadowribbon`, `apricotscarf`, `paperboatcharm`, `twilightcape`, `indigoscarf`, `starchartcollar`, `stargazingblanket`, `stargazerspecs`. Under 120 triangles each, no text on any piece, kept for good, wearable all year, never traded. Reason: the same shape as every holiday (a small shelf, one earned keepsake), priced as the smallest shelves (Spring 85, Summer 80), so the December shelf adds 90 to an already crowded December: the two shelves-open-together rule (calendar plan D4) groups the shop by holiday with the home's holiday first.

### D6. The errands (one each, three kept)
Recommend **one gentle errand per evening, three kept in the year, no timer, no paws, nothing lost if missed**:
- **Lantern Evening: set three lanterns afloat.** Three paper lanterns stand on the shore of the **Park pond** (and at the **Docks** water edge); the cat walks up to one and it drifts out onto the water, glowing. Counter `eveninglight<year>`, three give the **Twilight Cape**.
- **Star Evening: the lantern walk.** A short lit path of three lantern posts in the **Park**, each lit as the cat passes within 3 m, ending at a **blanket** where the cat can sit and the stars shimmer; a second path of the same posts in the **Neighborhood** street. Counter `longnight<year>`, three give the **Stargazer Specs**.
Both use the find pipeline's numbers (twinkle 20 m, chime 6 m, 15 m from spawn, hand-placed spots in `holidayspots.js`, off colliders, no skill needed), count toward the shared 2-find cap (D3), are at least 8 m from the monthly spots (the June shell hunt is at Seaside, so no clash) and from Summer Splash's lollies. A kind line with the count ("A lantern for the water: 2 of 3"), and "Back again next year". Reason: the brief's two images (lanterns at the water, a lantern walk) as the simplest errand each, built from what exists.

### D7. Decor: where, and what it costs
Recommend **three decor kinds in three places**, each one merged geometry or one `InstancedMesh`, hand-placed, a seeded stream of its own, **no colliders**, a closed window builds nothing (the winter D19 rules). **Colour or shader only where a place is triangle-tight; the build job re-measures each place's budget row and never raises it.**

| Place | Evening | What | gz kB | Triangles | Draws | Headroom now |
|---|---|---|---|---|---|---|
| Park | June | seven floating lanterns on the pond, three shore posts (picture `park-june-pond`) | 1.4 | 450 | 2 | 11,786 triangles, 32 meshes |
| Docks | June | five floating lanterns along the quay edge, steady glow (reuses `docksbeauty.js`'s dusk light pools) | 1.1 | 300 | 2 | 13,062 triangles, 73 meshes |
| Park | December | the lantern walk (six posts) and the blanket at the end (pictures `park-dec-walk`, `park-dec-rest`) | 1.2 | 420 | 2 | as above |
| Neighborhood | December | six lantern posts down the street (picture `neighborhood-dec-street`) | 0.9 | 300 | 1 | 29,614 triangles, 48 meshes |
| Sky | December | more and steadier stars: a single `Points` or, if the sky already draws stars, a higher count (picture shows ~420) | 0.4 | 0 | 1 | none (shader) |

Total about **5.0 kB gz lazy, about 1,470 triangles, at most 2 draws a place**. Nothing at Seaside (tri-tight), nothing in the Fairground (full), Farm (mesh-tight) or Market (chunk near its limit). June reuses Summer Splash's **dusk fireflies** in the Park and adds none (they would be a duplicate and a second glow Points). Reduced motion: lanterns on the water stop drifting and rest where they are; stars never twinkle. Low tier: floating lanterns become flat discs without a halo sprite; `bare`: decor off. Reason: the cheapest places that already have water and a path; nothing here needs new art beyond one lantern mesh.

### D8. Settings, co-walk, accessibility
Recommend: **no new Settings choice**: the "Holiday decorations" row's Off hides the evenings' decor and greeting like every holiday's (never the shelf or anything owned); there is nothing to choose between because a layer never competes for the home (D3). Co-walk: **the host's clock decides**; decor and errand spots come from the room seed so both devices see the same ones; a lantern lit by either cat counts for both; each player's shelf and owned pieces are their own save. Accessibility: nothing flashes, every light is steady, every piece reads by shape as well as colour, text at the existing reading size, pad and TV reachable (no skill), VoiceOver names through `wear.<id>.name`, strip and badge `aria-hidden` and the greeting real text.

### D9. Word sets
Recommend every evening name and line is a `clanphrases.js` entry **and** an everyday-set entry (names for the 8 pieces, the 2 greetings, the 2 errand lines), plain words in both; only the place line may colour ("camp" or "street"). The word-set parity test and the banned-word scan run on them.

### D10. No money, no pressure
Recommend paw prices only, a quiet shelf close on the evening after the window, no streak, no missed-day message, nothing expires for what is owned (winter D5, D11).

### D11. What stays out, on purpose
Out of scope: any tradition by name, a bonfire or any flame, a maypole, a calculated sunset time or day-length display, moon or sky phases, hemisphere detection, any new place or world, a new sound, a change to Summer Splash, Winter Lights or the monthly events.

### D12. Switch, edition lines, tests
When built (not in this job): a new line per holiday in `features/editions.json` (`holiday-eveninglight`, `holiday-longnight`, status per edition) or the `weather-time` row's note extended, since `test/editions.test.js` fails without it. Tests, as rows in the area's `*.contract.test.js` where one exists: window edges for every table row (day before closed, first day open, last day open, day after closed), the fallback year, a leap year, shelf from 7 days before; no solstice id ever chosen by `pickHoliday`; save sanitize and union with the two ids' keys; shelf only in season but owned pieces stay; every piece fits the dressing room; decor spots in bounds, off colliders, clear of spawn and of the monthly and Summer Splash spots; Off builds nothing; reduced-motion pass; word-set parity; banned-word and banned-shape scan; **flat-trace fixtures byte-identical**; start-up at most +0.5 kB per slice that adds rows (see cost).

## Cost against the 720 kB start-up ceiling

All new code and data is **lazy** (the existing `holiday`, `holidayflair` and `holidaydecor` chunks, plus one new lazy module `solsticedecor.js` since `holidaydecor.js` is near its 800-line cap); start-up grows only by the table, the ids and the catalogue and phrase rows, the way the first holidays did. Start-up today `625.93` kB; ceiling 720; the recorded-figure guard allows +0.5 kB at a time, so S1 and S2 each re-record with a reason in the commit if they pass it.

| Part | Start-up (gz) | Lazy chunk (gz) | Triangles | Draws |
|---|---|---|---|---|
| two ids, two window branches, `SOLSTICE_EVENING` table (20 rows), regex and layer rule | +0.3 kB | none | 0 | 0 |
| 8 catalogue rows (6 shop, 2 earned) and their phrase entries (both sets) | +1.3 kB | none | 0 | 0 |
| 8 meshes | 0 | about 3.0 kB | under 120 each, on the cat | 0 |
| greetings and the layer line | +0.1 kB | about 0.3 kB | 0 | 0 |
| decor in 4 places and the sky (D7) | 0 | about 5.0 kB | about 1,470 | 1 to 2 a place |
| finds (lantern mesh, drift, lit posts, about 14 spots, errand glue) | 0 | about 1.4 kB | 12 | 1 |
| **Total** | **about +1.7 kB (625.93 to about 627.6 of 720)** | **about 9.7 kB**, every chunk far under the 100 kB guard | | |

The first lever if start-up overshoots: put the eight names in the lazy chunk with the catalogue rows storing ids only (the lever of the other holiday plans). Docs-only job: start-up growth **0.0 kB** (nothing in `src/`).

## Save step (a proposal only; a save change is the owner's)

Format 9 (`docs/save-format.md`) holds five holidays' keys; the two solstice ids are **not** in it. The build needs `eveninglight<year>` and `longnight<year>` added to the `holidays` bitmask record and the `holidayFinds` counter (`SAVE_HOLIDAYS` and `KEY_RE` in `src/foundwear/holidaywear.js`), and the eight catalogue ids in `HOLIDAY_WEAR_HELD`, with a save-keys entry equal to format 9's byte for byte. Propose it **in the calendar plan's one format-10 step** with Lunar, Diwali, Cat Day and Kwanzaa, so families' saves change once; the owner approved holiday save steps in principle on 2026-12-09, a save change not yet approved still waits for the owner. **Latest date:** before the first build that earns a solstice piece: Lantern Evening opens 20 June 2027 (merge by **12 June 2027**), so the step lands by then, and by the end of January 2027 on the plan's own aim. Nothing here is built or applied.

## Build order (five finishable jobs, all behind the window and `?holiday=<id>`)

Each job leaves the game releasable (a closed window builds nothing). First calendar year: **Lantern Evening 2027** (merge by 12 Jun 2027, shelf 13 Jun) or, if the format-10 step slips, 2028; **Star Evening 2027** (merge by 13 Dec 2027). Both come after the calendar plan's C0 (layer rule needs it).

1. **SO1: calendar, ids and layer rule (weight 2).** Two ids, two window branches, the table checked against the USNO and timeanddate rows (replacing every "(est.)"), `pickHoliday` leaving the solstice ids out, `editions.json` lines, window tests. No visible change. **Save widening only after the owner's format-10 yes.**
2. **SO2: the eight pieces (weight 3).** Meshes, rows, both word sets, dressing-room fit, a picture page for the owner's read (the OWNER READ block), banned-word scan.
3. **SO3: Lantern Evening (weight 3).** Park pond and Docks decor, the afloat errand, the greeting layer line, reduced motion and low-tier rungs.
4. **SO4: Star Evening (weight 3).** Park walk and blanket, Neighborhood posts, the sky stars, errand and keepsake, the shared find cap with Winter Lights and Christmas.
5. **SO5: release pass (weight 2).** iPad 7 smoke at the lowest rung, co-walk credit, flat-trace unchanged, owner picture review of the real renders (these mock-ups are not the build), re-record the start-up only with a reason.

## Not in scope
Real-world purchases, trading pieces, a calendar screen, a sunrise or sunset calculation, a Settings clock switch, any change to the other holidays' rows in the calendar plan (this document adds the two solstice rows only, below), any new place.

## Rows to add to the calendar plan's clash table (this document does not edit its other rows)

| Pair | Overlap 2026 to 2035 | Today's code | With the layer rule (D3) | Recommendation |
|---|---|---|---|---|
| **eveninglight / summer** | 3 days inside Summer Splash every year (about 20 to 22 Jun) | n/a | Summer keeps the home; Park decor adds lanterns, **no** second firefly set | both run; the 2-find cap is shared |
| **longnight / winter, christmas** | 3 days inside both every year (about 20 to 23 Dec) | n/a | Christmas or Winter Lights keep the home | both run; shelves grouped by holiday |
| **longnight / hanukkah** | 2028 (20 Dec), 2030 (20 to 22 Dec), 2033 (20 to 22 Dec) | n/a | Hanukkah keeps the home | both run |
| longnight / kwanzaa **(est.)** | none (Kwanzaa from 26 Dec); shelves overlap from about 19 Dec | n/a | none | keep |

## What the owner must decide
D1 the window (three days around the evening date, shelf 7 days before) and whether to use the small table or a fixed 20 to 22; D2 the names "Lantern Evening" and "Star Evening" and the southern-hemisphere answer (`?holiday=` pin); D3 the **layer rule** (the solstice never takes the home from the holiday it sits inside); D4 the ban list (no fire, no tradition by name) and the read by a family that keeps one; D5 the six shop pieces and two keepsakes, names and prices; D6 the two errands; the one-regex save widening inside the format-10 step. Everything else is a default.
