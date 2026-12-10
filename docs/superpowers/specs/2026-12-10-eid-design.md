# Eid as a gentle season of sharing and new clothes (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no `src/`, no `features/` changed. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`, the rules every holiday inherits), the Lunar New Year spec (`2026-12-09-lunar-new-year-design.md`) and the Valentine one (`2026-12-09-valentine-design.md`): kind, nothing scary, no countdown pressure, no real money, no new place, built from what exists. This season takes the **same equal care as Christmas and Hanukkah** (D13): the same number of pieces, the same price tiers, the same weight of decor, the same length of words.

**OWNER READ REQUIRED BEFORE ANY BUILD (D12).** Eid is a real tradition, kept by Muslim families in many countries in different ways, and a child who keeps it will notice a wrong detail at once. Every word and picture in this design that touches it (the name, the greeting, the crescent-and-star, the piece names, the thank-you line, the date windows) needs the owner's read, and ideally the read of someone who keeps Eid, before slice E2 is built. The whole wording list is in D12. Nothing here should be built from this document alone. This is privacy/legal-style wording in the sense of CLAUDE.md: the owner is promising a family something about their festival.

Pictures: `tools/verify/eid/` (six flat 2D mock-ups, `*.png` gitignored by `.gitignore:76`; the throwaway page is `tools/verify/verify-eid-mockups.html`, ignored by `verify-*.html`; named in the PR): `home.png` (header, greeting, strip, lantern badge), `phone.png` (the same on a phone), `market.png` (bunting, crescent-and-star lanterns, a sweets table, two cats), `shelf.png` (the five new-clothes pieces and the earned one), `sharing.png` (a treat plate at a neighbour's door), `keepsake.png` (the earned lantern glow on a cat). HTML and SVG sketches, not 3D renders. The home mock-up shows "Eid Mubarak!" so the owner can compare it with the recommended "Happy Eid!" (D11).

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`; `:55` `holidayWindow(id, y)` (one `{from, to}` per call, `to` exclusive); `:27-38` `HANUKKAH_FIRST_NIGHT` (a frozen table by year, "a table, never a calculation", each row checked against Hebcal) with `HANUKKAH_FALLBACK`; `TABLE_YEARS_AHEAD = 8`; `:80` `parseOverride` (any id in `HOLIDAY_IDS`); `:102` `holidayOn` (scans the year before, this and the next); `:16` `SHELF_LEAD_DAYS = 7`; `shelfOpen`, `activeHolidays`, `holidayYear`.
- Wear: `src/foundwear/holidayapi.js:16` `earnHolidayPiece` (an earned piece is a bit in the `holidays` record for the window's year, kept for good); `src/foundwear/holidaywear.js:219` `withHolidayBit` (accepts only years `20xx`, which holds to 2099) and `:76` `KEY_RE`; `HOLIDAY_WEAR` rows (`sold(...)` and `earned(...)`).
- Decor and finds: `src/world/holidaydecor.js` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville; the file is at the 800-line cap, so new decor is a new module, `docs/file-splitting.md`); `src/world/holidayfinds.js` `HOLIDAY_FIND_KINDS`, `FINDS_A_WALK = 2`; hand-placed spots in `holidayspots.js`.
- Monthly events (`src/monthly.js:17-27`, behind `?monthly=1`, **2027 only so far**): Jan mitten, Feb **notes in the Market** (Kindness Cap), Mar **clover in the Park** (Clover Cap), Apr egg (Farm), May petal (Park), Jun shell, Jul firefly, Aug kite, Sep acorn, Oct pumpkin, Nov leaf. No monthly piece is a lantern, a crescent, a star, a plate or a sweet, so **no month's prize is duplicated** by this design (D6, D9 check each).
- The winter piece names already taken: Lantern Charm (collar), Snow Cap, Light-string Scarf, Star Topper Halo, Little Gold Star (back float), Menorah Glow (back float). The Fairground is full (95.8 of 100 kB, 74.3k of 75k triangles) and is not dressed. Triangle-tight places (`docs/beauty-backlog.md` section 4: Woods, Pines, Gorge, Seaside, Fair, Moon, Docks stage) get **nothing here**; of the six decor places the Farm is mesh-tight (36 meshes left), so it gets two meshes at most.
- Save: `SAVE_FORMAT = 10` today (`src/saveformat.js:10`); `holidays` and `holidayFinds` are already top-level keys. `docs/save-format.md`: a new catalogue id is a bump even with no new key.
- Budgets (re-read at build): start-up 625.93 kB gz (`test/fixtures/startup-kb.json`, ceiling 720, slack 0.5 kB).

## Decisions (each one line; answer yes or change it)

### D1. What it is, and which Eid
Recommend **"Eid"**, a holiday id `eid` on the existing machinery, covering **Eid al-Fitr** (the feast that ends Ramadan). On screen the season is just "Eid" (Settings row, badge, shelf: "New clothes shelf"). Idea: for about five days the lit places wear green-and-gold bunting and crescent-and-star lanterns, a **new clothes shelf** opens in the shop, and the cat **shares treats with the neighbours** (D9), earning one keepsake. A calendar holiday (`holidays.js`), not a gift event.
**Eid al-Adha is left out of release 1, as a second window it is a decision, not an oversight:** (1) its heart is a sacrifice and sharing of meat, which a game for a girl of 11 and a boy of 9 cannot show gently or correctly, and a cartoon sheep would be wrong in both directions; (2) Eid al-Fitr already carries the two things the game can show with care, new clothes and sharing sweets; (3) it would double the date table, the words and the owner's read for little new. If the owner wants it later it is **one more table row per year** on the same machinery (`eidadha`, about 70 days after, a three-day window), with sharing food with neighbours as the only theme and its own read. Ramadan itself (fasting, evening prayer) is **not shown at all** (D12): the window opens the day before Eid.

### D2. How the date is held (and why it is the hardest part)
A **table of first-day dates by year, never a calculation**, in the style of `HANUKKAH_FIRST_NIGHT`. Eid al-Fitr is the first day of the month of Shawwal, which begins at a **moon sighting**, so it differs by country and can be a day either side of any published date; `Intl`'s Islamic calendars differ by device (the three variants in my cross-check below disagree by a day in most of the ten years), which is exactly why nothing is computed on the device. `EID_FIRST_DAY` = `{ year: [[month, day], ...] }`, **an array per year** because Eid al-Fitr falls twice in 2033 (3 Jan and 23 Dec), frozen, 2026 to 2035 (`TABLE_YEARS_AHEAD` is held by the same test as Hanukkah's). The comment in the code says: *"The EXPECTED date (astronomical / Umm al-Qura), not an announcement: a family may keep Eid a day either side, so the window is a few days wider than the feast."* Rows below are **estimates, and the doc says so** (the session that wrote it had no network):

| Year | First day (expected) | Weekday | Source and status |
|---|---|---|---|
| 2026 | 20 Mar | Fri | (est.) Umm al-Qura run offline; also matches my memory of the published date; **no published calendar read** |
| 2027 | 9 Mar | Tue | (est.) Umm al-Qura run offline (civil variant says 10 Mar) |
| 2028 | 26 Feb | Sat | (est.) Umm al-Qura run offline (civil says 27 Feb) |
| 2029 | 14 Feb | Wed | (est.) Umm al-Qura run offline (civil says 15 Feb) |
| 2030 | 4 Feb | Mon | (est.) Umm al-Qura run offline (civil says 5 Feb) |
| 2031 | 24 Jan | Fri | (est.) Umm al-Qura run offline (civil says 25 Jan) |
| 2032 | 14 Jan | Wed | (est.) Umm al-Qura run offline; all three variants within a day |
| 2033 | 3 Jan **and** 23 Dec | Mon, Fri | (est.) Umm al-Qura run offline; two windows in one year |
| 2034 | 12 Dec | Tue | (est.) Umm al-Qura run offline |
| 2035 | 1 Dec | Sat | (est.) Umm al-Qura run offline (civil says 2 Dec) |

How the rows were made: `Intl.DateTimeFormat` with `islamic-umalqura`, `islamic-civil` and `islamic-tbla` in Node, searching for the day Shawwal 1 begins, 2026 to 2035, on 2026-12-09. That is a **cross-check, not a source**: the Umm al-Qura calendar is Saudi Arabia's official civil calendar, but the *religious* date is set by sighting. **Every row must be read by the E1 builder off a named published calendar** (the Umm al-Qura table at ummulqura.org.sa, and a second source such as timeanddate.com), and the commit names the source per row, as the Hanukkah rows were checked against Hebcal. A row that cannot be confirmed is **left out**. Because Eid drifts about 11 days earlier a year, year-by-year drift also means rows more than a few years out are the less reliable; the owner refreshes the table in an ordinary release (the test holds it).

**Window:** the day before the first day through two days after it, both inclusive: **first day minus 1 to first day plus 3 = 5 days** (the feast is three days; "a family may keep it a day either side" gives one more each side; `from = at(y, m, d - 1)`, `to = at(y, m, d + 4)`, `to` exclusive). **Shelf:** open from 7 days before the window (`SHELF_LEAD_DAYS`) until the window ends, so a family sees it coming. Compare Hanukkah's nine-day window: Eid is shorter because the feast is shorter; the decor weight is the same while it is up (D13).
**Fallback outside the table: no window at all** (closed), unlike Hanukkah's fixed fortnight. A fixed fortnight would be wrong in most years because Eid moves 11 days a year; a closed season is honest and costs nothing. The table-years test makes sure a current build always has rows.
**Code note for E1:** a table with two rows in one year needs `holidayWindow` to return one window per row, and `holidayOn` to look through all of them (a small helper `eidWindows(y)`; `holidayWindow('eid', y)` returns the first, the others are tried by `holidayOn`). One test: the 2033 double year opens in January and again in December.

### D3. The switch
`?holiday=eid` (id `eid`: lowercase, one word, fits `KEY_RE`'s shape and `parseOverride`, appended after the other ids). No flag, the window is the gate; `?holiday=off` already turns every holiday off; the Settings "Holiday decorations" row gains `eid` (clamped to `auto` when unknown). No companion parameter.

### D4. How it sits beside the other windows (the clash check, 2027 to 2035)
All windows over the table's span, computed from the designed windows (Winter Lights 1 Dec to 6 Jan, Christmas 1 to 26 Dec, Hanukkah per its table, Valentine 11 to 17 Feb, Lunar New Year eve to Lantern Festival per its spec's table, Spring Bloom 15 to 25 Mar, Summer Splash 14 to 28 Jun, Harvest Moon 22 Sep to 15 Nov, Masquerade 28 Oct to 3 Nov; Diwali is queued as a separate design in Oct/Nov and cannot reach any row below, the nearest being 2035 where Eid is 30 Nov; the Lunar rows are the ones **its spec lists, several marked "verify"**, so these clashes inherit that doubt):

| Year | Eid window (est.) | Clashes | What the game does |
|---|---|---|---|
| 2026 | 19 to 23 Mar | Spring Bloom (15 to 25 Mar) | past, listed only for completeness |
| 2027 | 8 to 12 Mar | none designed; the **March clover monthly** (Park, whole month) | no clash with a holiday; the clover hunt is a different errand in the Park (keep its spots 8 m from Eid's, tested) |
| 2028 | 25 to 29 Feb | none | clear |
| 2029 | 13 to 17 Feb | **Valentine (11 to 17 Feb) and Lunar New Year (12 to 27 Feb)**, three at once | the three-way rule below |
| 2030 | 3 to 7 Feb | Lunar New Year (2 to 17 Feb) | the two-way rule below |
| 2031 | 23 to 27 Jan | Lunar New Year (22 Jan to 6 Feb) | the two-way rule below |
| 2032 | 13 to 17 Jan | none | clear (Winter Lights ended 6 Jan) |
| 2033 (Jan) | 2 to 6 Jan | Winter Lights tail | Winter Lights is the umbrella: it yields (below) |
| 2033 (Dec) | 22 to 26 Dec | Winter Lights, Christmas (to 26 Dec), Hanukkah (16 to 24 Dec) | four at once, the December rule below |
| 2034 | 11 to 15 Dec | Winter Lights, Christmas, Hanukkah (6 to 14 Dec) | four at once, the December rule below |
| 2035 | 30 Nov to 4 Dec | Winter Lights and Christmas from 1 Dec | Winter Lights and Christmas, the December rule below |

Beyond 2035 Eid keeps moving earlier (about 20 Nov in 2036, and so on through Harvest Moon, Masquerade, Summer Splash and the rest); the table ends at 2035 so none of that is designed now, and the same rule below applies unchanged.
**The rules (one rule set for every clash, the same as Lunar New Year's D4 and Valentine's, written once for whoever lands first):**
1. **Both run; nothing blocks.** Windows are independent; each holiday's shelf, finds and keepsake work on their own days.
2. **Home flair shows one: the nearer holiday** (winter D24: the one whose own day is nearer, a tie to the one that opened first); **the Winter Lights umbrella always yields to a named holiday**; the others go in the Menu header line. The Settings pick overrides. `pickHoliday` must honour any id (the same generalisation Valentine's D12 and Lunar's D11 ask for; whoever lands first does it once).
3. **Decor: at most two decor sets in a place at once** (the two nearest by rule 2, the umbrella dropped first), so the Neighborhood and Market never carry four sets in a December like 2033 (the cap keeps draws at the winter plan's "at most 4 added in any place").
4. **Finds: the walk's total stays `FINDS_A_WALK = 2`**, shared across kinds, the kind picked by the room seed so both devices agree.
5. **Equal care in a clash:** the rule never makes Eid the first to give way merely because it is the newest (rule 2 is by date, not by id).

### D5. Which places change
Same weight as Christmas and Hanukkah (winter D17: six places, about 12 kB, about 4,000 triangles, at most 4 added draws in any place), each one merged geometry or one `InstancedMesh` per kind per place, hand-placed spots in their own seeded stream, **no colliders, no text, no figures**, a closed window builds nothing, in a new lazy module because `holidaydecor.js` is full. In order, cheapest first:
1. **Neighborhood:** green-and-gold bunting on door fronts, two **crescent-and-star lanterns** over doors, a lit window or two; about 2.2 kB, 700 triangles, 3 draws.
2. **Old House:** a lantern on the mantel, a tray of sweets on the table, bunting on the shelf; about 1.6 kB, 500 triangles, 3 draws.
3. **Market Square:** bunting across the stall rows, five hung lanterns, a **sweets table** (decor only, nothing bought); about 2.4 kB, 800 triangles, 3 draws (the Market is at 75 of 100 kB: this stays inside the winter plan's own figure for it).
4. **Appletree Farm:** a lantern by the farmhouse door and bunting on the porch, **two meshes at most** (mesh-tight); about 1.0 kB, 350 triangles, 2 draws.
5. **City Park:** a larger lantern string along the bandstand and a bench with a plate of sweets; about 2.6 kB, 900 triangles, 4 draws.
6. **Snowville:** a lantern over each cabin door (the village already glows); about 1.4 kB, 500 triangles, 2 draws (waits for the Snowville build to land, as in winter D17).
**Not dressed:** the Fairground (full), the Seaside, the Docks and every triangle-tight place. Colour-or-shader-only is the rule anywhere that is tri-tight, and there is nothing to do there. Reduced motion: lanterns static, no sway, no glow pulse; the low rungs draw fewer lanterns. **Not used on any decor:** a mosque or minaret or dome, a prayer rug or any figure at prayer, calligraphy or Arabic-looking writing.

### D6. What is for sale: the new clothes shelf (5 pieces, same tiers as Hanukkah)
Recommend **five shop pieces**, the Hanukkah price set exactly (25, 25, 30, 30, 35; none over 35; paws only, no real money, no bundles, no "last chance" words), all cat-side meshes under 120 triangles, no text on any piece, each readable by shape and not only by colour. The theme is "new clothes for the feast" (a custom many families keep), drawn in emerald, gold, cream and deep teal:

| Piece | Slot | Price | Look |
|---|---|---|---|
| **Pearl-trim Cap** (`pearlcap`) | head | 25 | a soft green round cap with a band of cream beads |
| **Gold-thread Scarf** (`goldscarf`) | neck | 25 | a cream scarf with a gold edge |
| **Crescent Bell Collar** (`crescentcollar`) | collar | 30 | a green band with a tiny crescent and a bell; **owner yes or no on the crescent on a worn piece (D12); fallback "Little Bell Collar", no crescent** |
| **Treat Pouch** (`treatpouch`) | back | 30 | a cream pouch with three sweets showing (not coins: no money and no gift of cash) |
| **Emerald Waistcoat** (`emeraldvest`) | body | 35 | a green waistcoat with gold buttons |

Names, ids and looks avoid: a cap that copies a prayer cap, any robe or headscarf on the cat (a costume of a person's religious dress is not for a cat), and any figure. Checked against the monthly pieces: none is a beanie, clover cap, kindness cap or a lantern collar (the existing Lantern Charm is on the collar slot, so the earned piece is on the back, D7; the new collar is a crescent bell, a different silhouette). The shelf is open for the window and the week before, closed the rest of the year, reopens each year; once bought, kept forever. Seasonal shelves in the same row as Christmas and Hanukkah.

### D7. One earned keepsake: Little Lantern Glow
Recommend **one piece, the Little Lantern Glow** (`lanternglow`, slot `back` as a float, emoji 🏮, `earned('lanternglow', 'back', '🏮', 'eid', 0, () => phrase('wear.lanternglow.name'))`; the picture `keepsake.png`): a small floating crescent-and-star lantern, steady glow, under 120 triangles, no text, the same weight as Menorah Glow and Little Gold Star. `prize: true`, price 0, never sold, traded or in a code; a `PRIZE_LINES` entry "Earned at Eid". Kept forever, wearable all year (winter D5). **How earned: D9.** Not a collar (Lantern Charm), not a Valentine or Lunar piece (the Lantern Tassel is a neck piece with a paper lantern; this one floats and is a metal-and-glass lantern, so the two are told apart by shape and slot).

### D8. Equal care checklist against Christmas and Hanukkah
| | Christmas | Hanukkah | Eid (this design) |
|---|---|---|---|
| Shop pieces | 5 | 5 | 5 (D6) |
| Earned pieces | 1 | 1 | 1 (D7) |
| Price tiers | 25 to 35 | 25, 25, 30, 30, 35 | 25, 25, 30, 30, 35 |
| Decor places | 6 | 6 | 6 (D5) |
| Decor weight | about 12 kB, 4,000 tri | the same set | about 11 kB, about 3,750 tri (D14) |
| Greeting length | 40 characters | 35 | 42 (D11) |
| Home flair | one badge, one strip, one tint | the same | the same (D11) |
| Shelf | window plus a week | window plus a week | window plus a week (D2) |
| Errand | three ornaments | dreidels and gelt | three treats shared (D9) |

### D9. What the child does: share treats with the neighbours (and how the piece is earned)
Recommend **find-and-share, not carry** (a carried item adds a state and a drop rule to a save the game cannot afford to change): a new find kind `plate: 'eid'` in `HOLIDAY_FIND_KINDS`, the same pipeline as the Christmas ornament and Valentine's heart: a small plate of sweets set on a neighbour's step, about 0.35 across, twinkling from 20 m, the existing chime within 6 m, never within 15 m of spawn. Walking up to it **shares** it: the neighbour (an existing figure or a wandering cat; no new character) is shown a moment with the plate, a calm line "A treat shared: 2 of 3". Three hand-placed spots in each of **Neighborhood, Market and Park** (`holidayspots.js`), on open ground off colliders; at most two a walk (`FINDS_A_WALK`); each sharing counts on its own walk. When three are shared the Little Lantern Glow is hers. Nothing is lost if she misses it, "Back again next Eid" outside the window (winter D5), no countdown on the last day, no "you missed it". **Checked against the monthly events:** the February Market notes are paper notes in the same place; plates are visibly plates, the spots are kept 8 m from the monthly spots (tested), and the counters are separate keys, so neither can complete the other.
The **save for the count**: `holidays.eid<year>: 1` (bit 0) for the piece and `holidayFinds.eid<year>` (0 to 3) for the count, the same top-level keys as the rest. Because 2033 has two windows the **second window of a year counts into the same `eid<year>` key**, and a piece earned in January is simply already hers in December (a prize, kept forever); nothing is lost or doubled. No paws are earned or spent, no sparks, no Light-the-Lights tie.

### D10. Greeting, badge and strip
See D11. In short: one steady strip in green, gold and cream, a lantern badge (`aria-hidden`), a deep-teal-to-emerald header with white text, a greeting line of real text.

### D11. Home flair and Settings (greeting: owner choice between two)
Recommend the greeting **"Happy Eid! Share a treat with a neighbour."** (42 characters, in plain English, the same in both word sets, like "Merry Christmas!" and "Happy Hanukkah!"), with **"Eid Mubarak!" as the alternative the owner may prefer**: it is the greeting many families say, but a game that says it makes a claim of belonging that a family who keeps Eid should be asked about. **Flag:** the owner picks, ideally with someone who keeps Eid; the mock-up shows "Eid Mubarak!" for comparison. A steady strip (no flashing), a lantern badge, a header `#0f4c5c` to `#1f7a5a` with white text; Start stays the one pink button. Settings: "Holiday decorations" gains Eid. Phone: strip 6 px, badge 28 px, TV scale as in winter D28.

### D12. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording about a real tradition needs your read before any build. Mark: OWNER READ REQUIRED BEFORE ANY BUILD.** Specifically:
- **Who reads it:** the owner first, ideally a person who keeps Eid (a friend or family member, or a children's-book editor), before E2 (the words). Their changes win over this document.
- **The wording choices to flag, one by one:** (1) the name "Eid" and the Settings row; (2) the greeting "Happy Eid!" or "Eid Mubarak!" (D11); (3) "New clothes shelf" and the five piece names (D6); (4) the crescent-and-star on lanterns (decor and the keepsake) and whether it appears on a worn collar (D6); (5) the sharing line "A treat shared: 2 of 3" and the keepsake line "Earned at Eid" (D9, D7); (6) the "Back again next Eid" line; (7) the window: five days, a day either side (D2); (8) Eid al-Adha left out and Ramadan not shown (D1); (9) the date table as "expected, a family may keep it a day either side" in a code comment, and whether to say so to families anywhere in the game (recommend: **no**, the game never tells a child what day Eid "is").
- **Avoid:** prayer, scripture or sacred words, Arabic script or calligraphy or "Arabian-style" fonts (a wrong or decorative character is the commonest harm), images of people at prayer (none, anywhere), any depiction of a person at all, a mosque or minaret or prayer rug, "Eidi" gift money and any cash or coin (D6), a cat in a robe or headscarf, fasting or Ramadan wording ("the end of fasting", "iftar"), animal sacrifice (D1), "exotic" or "oriental" wording, "Arabian nights" and genie or lamp imagery, any claim about what a symbol means or brings, a "customs" list, a quiz a child could get wrong. **Nothing a child could get wrong:** no question, no date test, no right or wrong answer; the game never asks which day Eid is.
- **Allowed:** lanterns, bunting, green, gold and cream, sweets on a plate, new clothes, "family", "together", "share", "neighbour", "treat", "lantern", "happy", fixed short lines the owner has read.
- **Words:** the same fixed lines in both word sets (a series word has no place here), brought by the lazy chunk with `addPhrases`, a banned-word scan as in Valentine's D4 plus `prayer, pray, mosque, minaret, ramadan, fasting, iftar, sacrifice, eidi, money, coin, genie, arabian, oriental, exotic, holy, blessed` in any child-visible string. About eight lines (greeting, badge label, the sharing line, three lines for the sharing story beat, the keepsake name, the prize line, the closed-window line), each **the same length of words** as the Christmas and Hanukkah equivalents (D8). **Every one goes to the owner's read before E2 starts.**
- **No claim of authority:** nothing says what the game "knows" about Eid; it is a decorated season of lanterns and sharing, not a lesson.

### D13. Equal care, in the design's own terms
The same count, tiers, weight and word length as Christmas and Hanukkah (the D8 table). The Winter Lights umbrella and Christmas have a fixed date and Hanukkah a table; Eid has a table and a one-day-either-side window, the honest way to hold a moon-sighted date. No holiday gets a better shelf, a bigger badge or longer words than another.

### D14. Start-up and lazy size (a cost table against the 720 kB ceiling, all lazy)
| Part | Start-up | Lazy | Triangles | Draws |
|---|---|---|---|---|
| id, window branch, 11-row table (`eidWindows`), `KEY_RE`, settings enum, `PRIZE_LINES` | about +0.2 kB | none | 0 | 0 |
| six catalogue rows and names (5 sold, 1 earned) | about +0.5 kB, **lazy it by `addPhrases` and a lazy catalogue where the winter plan did** | the six meshes about 3 kB | under 120 each, 720 total on the cat | 0 |
| decor, six places (D5) | 0 | about 11 kB in the new lazy module | about 3,750 over six places | at most 4 in any one place |
| home flair, strip, badge, header | about +0.1 kB (the `import()` hook already exists) | about 0.8 kB | none (DOM) | 0 |
| words, about eight lines, both sets | 0 | about 0.8 kB | none | 0 |
| plate find mesh and the share beat | 0 | about 0.9 kB | about 100 | 1 |
| **Total** | **about +0.3 kB (under the 0.5 kB slack)** | **about 16.5 kB** | **about 4,570** | **at most 4 per place** |

Start-up stays at about 626.2 of 720 kB, far under the ceiling, and under the 0.5 kB growth allowance. If it overshoots the lever is the winter plan's: keep only the id and the table in start-up and move names to the lazy chunk. `node scripts/recordstartup.mjs` only with the reason in the commit, never past 720. A closed window builds nothing, so outside Eid the cost is zero.

### D15. The save step (a proposal only: a save change is the owner's)
**State of play:** the piece is a bit in the existing `holidays` record (`eid<year>`) and the count in `holidayFinds.eid<year>`, both existing top-level keys; **no new top-level key, no SQL, no live database.** It does **widen the key shape** (`KEY_RE` takes `eid`) and adds **six catalogue ids** (`pearlcap`, `goldscarf`, `crescentcollar`, `treatpouch`, `emeraldvest`, `lanternglow`), so by `docs/save-format.md` it is a **`SAVE_FORMAT` bump (10 to the next number)** with its `save-keys.json` entry equal to the previous one plus the new keys, and a sanitizer change. **Proposal:** batch it with the other pending holiday widenings (Valentine, Harvest, Lunar and the rest each widen the same regex and add ids; one widening and one bump for all of them, E4 in the Lunar spec, not a bump per holiday). That batching and the bump are **for the owner to approve in principle first** (CLAUDE.md, the 2026-12-07 rule); this job, and slices E1 to E4 below, do not do it. Slices up to and including the shelf and decor can be built save-free (the table, the words, decor and flair need no id in `KEY_RE`); the **shelf and the earned piece wait for the bump**.

### D16. Co-walk, accessibility, no pressure
Host's clock decides the room's holiday; plate spots come from the room seed, so both devices agree; a treat either cat shares counts for both. No flashing, no loud sound (the existing chime only), every piece readable by shape, VoiceOver names via `wear.lanternglow.name`, badge and strip `aria-hidden`, greeting real text, pad and TV reachable. No money, no streak, no missed-day message, nothing expires for what she owns. A late-night device clock only moves a window; nothing is lost.

### D17. What stays out, on purpose
Eid al-Adha (D1), Ramadan and any fasting or prayer (D12), a mosque, minaret or any figure (D5, D12), Arabic or Arabic-looking writing, Eidi and any money or coin (D6), a carried item (a new save field), a new place or world, the Fairground (full) and every triangle-tight place, a countdown to Eid, a "what day is Eid" question, a shelf that shows a different price to a child, a calendar screen, a date announcement.

## Tests (the winter, Lunar and Valentine lists, trimmed)
The date table: every year present for `TABLE_YEARS_AHEAD`; window edges (the eve open, first day plus 3 open, plus 4 closed, the day before the eve closed; a table year; a year off the table is **closed**, D2); the 2033 double year opens in January and again in December; the shelf opens 7 days before; the override pins `eid`; sanitize and union with `eid` keys (hostile keys dropped); every new id has a base and an everyday entry; the banned-word scan (D12) on every child-visible string; the five prices are exactly 25, 25, 30, 30, 35; plate spots in bounds, off colliders, 15 m from spawn, 8 m from the monthly spots; the clash rules (D4: nearer-holiday flair, at most two decor sets, finds cap 2 shared, seeded choice, both devices agree) for the 2029, 2033 and 2034 rows; the keepsake and pieces fit the dressing room (`giftwearfit` pattern); the Fairground builds nothing in the window; **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; Settings `off` builds nothing; `test/htmlsink.scan.test.js` unchanged; co-walk agreement; `features/editions.json` has the line (D18) so `test/editions.test.js` passes.

## Build order (five finishable jobs, all behind the window and `?holiday=eid`)
Each leaves the game releasable (a closed window builds nothing). Save step: **proposal only, needs the owner's yes in principle (D15).**
1. **E1: the calendar.** `eid` in `HOLIDAY_IDS` (appended), the `EID_FIRST_DAY` table with **each row read off a named published calendar and the source named in the commit**, `eidWindows`, the window and shelf edges, the closed fallback, the two-window 2033 test, the override, the Settings enum, the `editions.json` line. No visible change, **no `KEY_RE`, no catalogue id, no format bump**.
2. **E2: the words. BLOCKED until the owner has read them (D12).** The eight fixed lines in a lazy chunk by `addPhrases`, the everyday-set entries, the banned-word and parity tests. No visible change.
3. **E3: home flair, the clash rules and decor.** Greeting, strip, badge, header; `pickHoliday` generalised (nearer holiday, umbrella yields, Settings pick wins); the two-decor-sets cap; decor in the three cheapest places (Neighborhood, Old House, Market), reduced-motion and low-rung rules, phone and TV pictures. Save-free.
4. **E4: the shelf, the pieces and the rest of the decor. Waits for the save-format bump (D15).** The five shop pieces and Little Lantern Glow (`KEY_RE` and `PRIZE_LINES` inside the batched widening), meshes, the dressing-room fit test, decor in the Farm, Park and Snowville. Starts by re-reading `docs/save-format.md` and **stops and reports if the bump has not landed**.
5. **E5: sharing and the release pass.** The `plate` find kind and spots, the counter, the share beat, the keepsake errand, the clash checks for 2029, 2033 and 2034, co-walk, flat-trace unchanged, the picture review with the owner's reader.

### D18. The `features/editions.json` line (written when it is built, not in this job)
One new row, `holiday-eid`, `kind: "feature"`, desc "Eid: lanterns, bunting, the new clothes shelf, three treats shared and the Little Lantern Glow (about five days, a day either side)", `switches: ["?holiday"]`, `default: "off outside the window; the window itself turns it on"`, status web, ios, android, board, family `on`, swift `missing` with the note "not built; the Swift calendar has no holiday ids" (a guess; the E1 builder checks Swift). `test/editions.test.js` fails without the line. `weather-time` already lists `?holiday` and `holidayDecor`.

## Not in scope
Real-world money, trading, Eid al-Adha, Ramadan, any prayer or worship content, a new place or world, a Fairground change, any change to Light the Lights or the monthly events, a calendar screen.

## What the owner must decide
(1) **Read the wording and the idea (D12), say who else reads it, before anything is built.** (2) The **greeting** "Happy Eid!" or "Eid Mubarak!" (D11), and the **crescent-and-star** on a worn collar (D6). (3) **Eid al-Fitr only, no Eid al-Adha, no Ramadan** (D1). (4) The **window**: five days, a day either side, closed outside the table (D2), and that it can overlap Valentine, Lunar New Year, Winter Lights, Christmas and Hanukkah, with the nearer holiday on the home screen and at most two decor sets a place (D4). (5) **Equal care** as Christmas and Hanukkah: 5 + 1 pieces, Hanukkah's tiers, six decor places (D8). (6) The **dates**: every row is an estimate; the E1 job reads each off a published calendar (D2). (7) The **save step**, a bump batched with the other holiday widenings (D15). Everything else (colours, places, shapes) is a default.
