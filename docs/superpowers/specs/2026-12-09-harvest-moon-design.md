# Harvest Moon, the autumn holiday (design)

Status: DESIGN ONLY, 2026-12-09. No code. Row H9 of `docs/superpowers/plans/2026-11-27-holiday-merch.md` ("Later wave: Harvest Moon, Spring Bloom, Summer Splash on the same machinery, +1.5 kB start-up, about +6 kB lazy") and D12 of `docs/superpowers/specs/2026-11-27-holiday-merch-design.md` name it. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec: kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

Sister specs: Spring Bloom and Summer Splash had **not landed** when this was written (`ls docs/superpowers/specs | grep -iE "spring|summer"` is empty). So this follows the **winter spec's** section order and numbering style (decisions `D1` onward, each with a one-line recommendation and its reason). When the other two land, their season ids (`spring`, `summer`) are added to the same `HOLIDAY_IDS` list and the shared parts (D2, D6, D20, D23) must be made to agree; nothing here depends on them.

Pictures: `tools/verify/harvest-mockups/*.png` (gitignored, named in the PR). They are **flat 2D mock-ups** (the home and Menu use the real `style.css` and flair classes with harvest colours added; the shelf and the park are SVG sketches), not 3D renders.

## What exists today (read before writing)

- `src/holidays.js`: `HOLIDAY_IDS = ['winter','christmas','hanukkah']`, a window function `holidayWindow(id, year)` returning `{from, to}` (local midnight, `to` exclusive), `holidayOn`, `shelfOpen` (window plus `SHELF_LEAD_DAYS` = 7), `activeHolidays`, `holidayYear`, `parseOverride` (`?holiday=winter|christmas|hanukkah|off`, and `&night=` only with hanukkah).
- Wear: `src/foundwear/holidaywear.js` `HOLIDAY_WEAR` (earned pieces with `holiday` and `bit`, shop pieces with `season` and `price`), the save record `holidays: { winter2026: bitmask }` keyed by a regex that names the three ids (`KEY_RE`), the errand counter `holidayFinds`, `HOLIDAY_FINDS_NEEDED = 3`. `src/foundwear/holidayapi.js` (`earnHolidayPiece`) is generic over the id.
- Decor and finds: `src/world/holidaydecor.js` (`DECOR_PLACES`: neighborhood, house, market, farm, park, snowville), `holidayfinds.js` (`planHolidayFinds`, own salted stream, two a walk, `FINDS_A_WALK`), `holidayspots.js` (hand-placed spots).
- Flair: `src/ui/holidayflair.js` (`pickHoliday`, `greeting`, strip, badge, menu tint; lazy; reduced motion freezes it); Settings `holidayDecor` = `auto | christmas | hanukkah | off` (`src/settings.js:58`).
- Monthly events (`src/monthly.js`) already cover the same weeks (see D3): **September** `acorn` finds in the **Treehouse** giving the **Acorn Satchel** (back), **October** `pumpkin` in the **Farm** giving the **Pumpkin Hat** (head), **November** `leaf` in the **Park** giving the **Leaf Scarf** (neck). Five finds each, one piece, a calendar month.
- Budgets (`docs/beauty-backlog.md` section 4, measured 2026-11-26): Neighborhood 402/450 meshes, 40,386/70,000 triangles (room); Park 178/210 meshes, 28,214/40,000 triangles (room); **Farm 244/280 meshes (36 left, mesh-tight), 53,259/62,000 triangles**; Treehouse not tabled. **Triangle-tight places** (Seaside 3.8k left; Woods, Pines, Gorge, Moor, River on the 70k clan rows; Fairground and Moon/Reef stage A BLOCKED) get nothing from this spec. Start-up 665.7 of 720 kB (the plan's figure; re-read `test/fixtures/startup-kb.json` at build).

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Harvest Moon**, a fourth holiday id `harvest` on the same machinery, a **secular season of thanks**: harvest, lanterns, falling leaves and one big warm moon. Reason: row H9 names it; it needs no religious or national content, so it can have the same equal care as the others with no sensitivity review beyond "is it gentle". It is **not Halloween** (D17).

### D2. Date window, as a fixed table (the same style as `src/holidays.js`)
Recommend a **fixed calendar window, 22 Sep to 15 Nov inclusive** (`from` 22 Sep local midnight, `to` 16 Nov, exclusive), shelf open from **15 Sep** (the usual 7 days of lead). No Hebrew-style table is needed because nothing moves:

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `harvest` | 22 Sep | 16 Nov | 15 Sep | 55 days |

Why these dates: **22 Sep** is the northern autumn equinox (22 or 23 Sep) and the night of the real Harvest Moon (the full moon nearest the equinox) falls within a few days of it in every year; starting on a fixed day avoids a moon-date table that would need two sources. **15 Nov** ends the window two weeks before Winter Lights' shelf opens (24 Nov, 1 Dec minus 7) so the home never shows two holidays at once and the family gets a quiet fortnight. It leaves out US Thanksgiving (22 to 28 Nov) on purpose: Thanksgiving is one country's day, and the November leaf event (to 30 Nov) already carries the last weeks of autumn. Code: one more branch in `holidayWindow`: `if (id === 'harvest') return { from: at(y, 9, 22), to: at(y, 11, 16) };`. **Escape:** `parseOverride('?holiday=harvest')` works as soon as `'harvest'` is in `HOLIDAY_IDS` (it already tests `HOLIDAY_IDS.includes`); `?holiday=off` already turns it off. Known limit, said plainly: the window follows the **device's calendar, northern autumn**; a family in the southern hemisphere sees it in their spring. `?holiday=harvest` is the escape (the owner's, for testing and for such a family). No hemisphere detection (that would be a location guess on a children's app).

### D3. How it differs from the monthly events already running
Recommend: Harvest Moon is the **season's shop and scenery**; the monthly events stay the **hunts**. They overlap in time and must not duplicate each other:

| | Monthly (Sep acorn, Oct pumpkin, Nov leaf) | Harvest Moon |
|---|---|---|
| length | one calendar month each | 22 Sep to 15 Nov, all three months |
| places | Treehouse, Farm, Park, one each | Neighborhood, Farm, Park |
| earned piece | Acorn Satchel (back), Pumpkin Hat (head), Leaf Scarf (neck) | Little Harvest Moon (back float) |
| finds | acorn, pumpkin, leaf, five a month | moon lantern, three kept in all |
| shop | none | five pieces |
| home flair | none | strip, badge, greeting, tint |
| decor | none | lantern strings, sheaves, hay, leaf drift, low moon |

No find looks like an acorn, pumpkin or leaf; no worn piece uses those three shapes (D5). The window ends two weeks before the November event does; that is fine: the leaf hunt keeps its Park to 30 Nov, and the Park's Harvest decor is simply gone from 16 Nov while leaves can still be found. The two hunts' counters are separate keys, so neither can complete the other.

### D4. Who it is for, and what it never is (no frights)
Recommend a short **allow list and a ban list**, written into the build and tested as a banned-word and a banned-shape scan: allowed: wheat, sheaves, hay, apples, gourds and **plain** pumpkins, baskets, paper lanterns, plaid, knit, leaves, a large warm full moon, stars, soft mist. Banned: any ghost, bat, spider, web, skeleton, witch, grave, cauldron, **carved or faced pumpkins**, black-and-orange palettes, fog that hides things, flicker, dim or dark "spooky" lighting, trick-or-treat or any tricks. Palette: amber, gold, rust, cream, plum and sage. Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) plus `ghost, bat, spider, web, skeleton, witch, trick, spooky, boo`. Reason: the daughter is 11, the son 9, and the Pumpkin Hat already exists in a friendly form; the holiday must read as cosy, never as the other October holiday.

## Pieces

### D5. Shop items (five, in the existing tiers, none a duplicate)
Recommend **five shop items**, sold on the Harvest Moon shelf only (15 Sep to 15 Nov), kept for good once bought, prices inside the 20 to 45 tiers and none over 35 (as D16 of the winter spec):

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Moon Lantern Collar | collar | 25 | a rust band with one small paper lantern, steady glow | no earned autumn collar |
| Harvest Straw Hat | head | 30 | a soft straw hat, wheat-coloured band, one small sunflower | Pumpkin Hat (a pumpkin) |
| Plaid Scarf | neck | 30 | brick-and-cream plaid, one tail | Leaf Scarf (leaves) |
| Apple Basket | back | 30 | a small wicker basket with three apples | Acorn Satchel (a satchel with acorns) |
| Harvest Knit Vest | body | 35 | mustard knit vest, cream stitch marks | nothing; the only body piece |

Ids: `moonlanterncollar`, `harveststrawhat`, `plaidscarf`, `applebasket`, `harvestvest`. All added to `HOLIDAY_WEAR` with `season: 'harvest'` (the `sold(...)` helper). Under 120 triangles each; no text on any piece. Reason: one piece per slot gives the dressing room a full harvest outfit and each differs by silhouette from the three monthly pieces. No discounts, no bundles, no "last chance" wording (winter D11).

### D6. The one earned piece, and how it is stored
Recommend **Little Harvest Moon** (back float, a small warm moon hovering over the shoulders with a soft steady halo, `prize: true`, price 0, never sold, never traded). It is the harvest equivalent of the Little Gold Star: same float machinery (`foundbody.js` FOUND_FLOATS), so no new rig code. `earned('littleharvestmoon', 'back', '🌕', 'harvest', 0, ...)`, bit 0. Stored exactly like the others: the `holidays` record gains the key `harvest<year>`. This **widens one regex** (`KEY_RE` in `holidaywear.js` takes `harvest`) and is the same additive shape as `christmas<year>`, but it is still a **save-sanitizer change**, so under CLAUDE.md the build job for it (job 1 below) needs the owner's approval in principle before merge (the same gate Spring and Summer will need; they should land the widening once, together). Merge is the existing bitmask union; no SQL, nothing live. Kept forever, wearable all year (winter D5).

### D7. The errand (finds)
Recommend **moon lanterns** as the finds: a small paper lantern (cream and amber, about 0.4 across) standing on the ground, twinkling from 20 m, chime within 6 m, never within 15 m of the spawn, no skill needed (the numbers of `holidayfinds.js`, copied not imported, held by the existing equality test). **Two a walk at most** (`FINDS_A_WALK`), in **Neighborhood, Farm and Park** only, one counted per walk, **three kept give Little Harvest Moon**, counter `holidayFinds.harvest<year>` (3 at most, the same shape as `christmas<year>`). A kind line with the count ("A lantern for the moon: 2 of 3"), **no paws, no timer, nothing lost if missed**; the errand reopens next year ("Back again next year"). Spots hand-placed in `holidayspots.js`, three per place, all on open ground and off colliders. Reason: it re-uses the Christmas ornament pipeline (a new `kind` in `HOLIDAY_FIND_KINDS`), and a lantern is not an acorn, pumpkin or leaf. Farm and Park already host monthly finds; the harvest lantern spots are kept at least 8 m from the monthly spots in the same place (tested).

### D8. Greeting and the home flair (both word sets)
Recommend one line, in the same position as the others: **"Happy Harvest Moon! The lanterns are lit."** Both word sets carry it as the same plain words (it is a real season, not a series word); the Clan set may say "The camp is lit with lanterns" and the everyday set "The street is lit with lanterns" in the place line only (winter D9, D25), never in item names. Flair: a strip of steady dots in amber, cream, rust and gold; one badge (a cream moon beside a small amber lantern); a plum-to-amber menu header (`#5a2f55` to `#9a5418`, white text above 4.5:1). Picked by the existing `pickHoliday`, which needs `harvest` in its `on` list; the nearer-holiday rule is unaffected (windows never overlap Winter Lights, Christmas or Hanukkah). See the pictures `home`, `home-phone` and `menu`.

## The places

### D9. Where the decor goes, and what it costs
Recommend **three places**, each a short list of small things, each kind merged or instanced, **colour or shader only where a place is tight** (none of the three is triangle-tight today). Planning numbers, gz in the lazy `holidaydecor` chunk, triangles added, draws added, measured then set, never raised:

| Place | What | gz kB | Triangles | Draws | Meshes (budget row) | Headroom now |
|---|---|---|---|---|---|---|
| Neighborhood | a lantern string along two roof edges, a wheat sheaf at four door fronts, a basket of apples on one step | 1.6 | 600 | 3 | merged, +3 of 48 left | 29,600 triangles |
| Farm | hay-bale stack by the barn, sheaves on the fence line, a harvest table with apples, one lantern string on the barn | 1.9 | 650 | 3 | merged, **+3 of 36 left (mesh-tight: instance, never a mesh per object)** | 8,741 triangles |
| Park | the big low **harvest moon** over the pond, a lantern string along the bandstand, a leaf drift (D10), a hay-bale bench | 2.1 | 700 | 4 | merged, +4 of 32 left | 11,786 triangles |

Total about **5.6 kB gz lazy, about 1,950 triangles over three places, at most 4 draws added in any one place**. Nothing in the Treehouse (the monthly acorn place), the Old House or the Market (Market at 75 of 100 kB and plans of its own), none in the triangle-tight places. The rules of winter D19 hold: one merged geometry or InstancedMesh per kind per place, hand-placed data in `src/world/spots/holiday.js`, a seeded stream of its own so no other draw moves, **no colliders**, no text, no perches, a closed window builds nothing (cost zero outside the season), each area's own budget row is re-measured and never raised. See the picture `decor` for the look (flat sketch).

### D10. Falling leaves and the big moon
Recommend the **leaf drift** is one `Points` (about 40 leaf sprites on the Park and the Neighborhood sky side, a vertex-shader fall and sway, under 1 Hz sway, **no flashing**) and the **moon** is one camera-facing disc with a soft additive halo, placed low over the Park's pond horizon and as a smaller, higher disc in the Neighborhood sky. Reduced motion: leaves are a **static scatter** on the ground and stop falling; the moon never moves anyway. Low tier (`quality` low/bare): the drift is dropped, the moon stays (one draw), lantern strings become one flat colour with no glow sprite; bare: decor off entirely (as today's decor does on the lowest rung; the build job reads `resolveQuality`). The moon is drawn by day too, pale and large but low in contrast, so it is a landmark, not only a night effect; the game's own dusk and night keep deciding the sky.

### D11. Respect and gentleness rules for the decor
Recommend: lanterns are steady (a pulse under 1 Hz at most, none with reduced motion), warm and never dim; leaves and the moon are never near the cat's path; the moon has **no face** (craters only); no figures, no scarecrow (a scarecrow can look alarming at a glance), nothing sudden, no sound beyond the existing find chime. The owner picture review of the shipped decor is the gate (as winter D18).

## Everything else

### D12. Settings
Recommend the existing "Holiday decorations" row gains one choice: **Automatic, Christmas, Hanukkah, Harvest Moon, Off** (`HOLIDAY_DECOR` in `settings.js` gains `'harvest'`; it is a settings enum widened, `clampEnum` already clamps unknown values to `auto`, and the cloud save carries the settings object). It hides the home flair and decor but never the shelf or anything owned. A pick outside the window falls back to Automatic, as the others do, so a southern-hemisphere family gets the season only through the owner's `?holiday=harvest` pin (D2); a hemisphere switch is left out on purpose (D17). Reason: equal care, and a family can choose Harvest Moon over another holiday if two are ever open at once.

### D13. Co-walk
Recommend: as winter D7 and D22: the **host's clock decides the room's holiday**, decor is built from that holiday, the lantern finds come from the room seed so both devices see the same ones, a lantern picked up by either cat counts for both, and each player's shelf and owned pieces are their own save. Worn pieces already sync. A guest outside the window sees the host's decor and keeps what they earn.

### D14. Accessibility
Recommend: no flashing; lights are steady; every piece readable by shape as well as colour (a lantern is a box with a handle, a basket is a basket, apples are round); text in the basket at the existing reading size; pad and TV reachable; VoiceOver names through `wear.<id>.name`; badge and strip are `aria-hidden` and the greeting is real text; plum-to-amber header meets 4.5:1 with white.

### D15. Word sets (both)
Recommend: every harvest name and line is a `clanphrases.js` entry (`wear.<id>.name` for the six pieces, the greeting, the find line, the Settings label) **and** an everyday-set entry, plain words in both, the existing word-set structure test running (a set has every id, no fallback). Only the place line may colour ("camp" / "street"). Banned-word scan per D4. Everyday-set names read the same ("Harvest Straw Hat" needs no Clan word).

### D16. No money, no pressure
Recommend paw prices only, quiet shelf close on 15 Nov, no streak, no missed-day message, nothing expires for what is owned (winter D5, D11).

### D17. What stays out, on purpose
Recommend out of scope: Halloween as such, Thanksgiving as a day, a calculated Harvest Moon date, a scarecrow, hemisphere detection, any new place, any new world, any change to the monthly events, any sound.

### D18. Switch, edition line, tests
Recommend a `?holiday=harvest` pin (D2) plus a **new line in `features/editions.json`** for the harvest holiday (the file today carries the `weather-time` row with `?holiday` and the `holidayDecor` setting; add `harvest` to its note or a new `holiday-harvest` row, status per edition, `test/editions.test.js` fails without it). The build is behind the window itself (nothing shows outside 15 Sep to 15 Nov except an owner pin); the switch the owner uses is `?holiday=harvest`. Tests, per the plan's list: window edges (21 Sep closed, 22 Sep open, 15 Nov open, 16 Nov closed, the year after, a leap year, shelf from 15 Sep); save sanitize and union with `harvest` keys; shelf only in season but owned items stay; every piece fits the dressing room (`giftwearfit` pattern); decor spots in bounds, off colliders, clear of spawn, finds and the monthly spots; flat-trace fixtures byte-identical; Settings `off` builds nothing; reduced-motion pass; word-set parity; banned-word and banned-shape scan; pad and TV reach; co-walk.

## Cost against the 720 kB start-up ceiling

All new code and data is **lazy** (the existing `holiday`, `holidayflair` and `holidaydecor` chunks); start-up grows only by the catalog rows and the phrase entries, the way the first three holidays did.

| Part | Start-up (gz) | Lazy chunk (gz) | Triangles | Draws |
|---|---|---|---|---|
| `holidays.js` window branch, id in `HOLIDAY_IDS`, regex and settings enum | +0.1 kB | none | 0 | 0 |
| 6 catalog rows (5 shop, 1 earned), their phrase entries (both sets) | +1.1 kB | none | 0 | 0 |
| 6 meshes (hats, neck, collar, body, back, float) | 0 | about 2.6 kB | under 120 each, shop only on the cat | 0 |
| flair (strip colours, badge SVG, tint, greeting) | +0.1 kB | about 0.6 kB | 0 | 0 |
| decor in 3 places, moon, leaf drift | 0 | about 5.6 kB | about 1,950 | 3 to 4 a place |
| finds (lantern mesh, 9 spots, errand glue) | 0 | about 1.0 kB | 8 | 1 |
| **Total** | **about +1.4 kB (row H9 allowed +1.5 kB; the ceiling 720 kB is not touched, 665.7 now)** | **about 9.8 kB**, all inside chunks well under the 100 kB guard | | |

The first lever if start-up overshoots: move the six holiday names to the lazy chunk with the catalog rows storing ids only (the plan's lever for H1 to H5). Each place's budget row is re-measured at its job and never raised; the Farm is the only one near a limit (meshes), hence the instancing rule.

## Build order (five finishable jobs, all behind the window and the `?holiday=harvest` pin)

Each job leaves the game releasable (a closed window builds nothing). Save-format change approval in principle is needed for job 1 only (D6).

1. **H9a: calendar, ids and save key.** `harvest` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, the settings enum, `editions.json`, the window and sanitize tests; no visible change yet. Smallest, riskiest (save), so first.
2. **H9b: the shop and the earned piece.** Six meshes, six catalog rows, both word sets, dressing-room fit, the picture page for owner review, banned-word scan.
3. **H9c: home flair.** Greeting, strip, badge, tint, Settings choice; reduced-motion, phone and TV pictures.
4. **H9d: decor, cheapest first.** Neighborhood, then Park (moon and leaf drift), then Farm; each place's budget row re-measured; reach test with no skills.
5. **H9e: finds and errand, then the release pass.** Lantern finds, counter and kind line, co-walk credit, flat-trace unchanged, iPad 7 smoke at the lowest rung, owner picture review.

## Not in scope
Real-world purchases, trading pieces, a calendar screen, a moon-phase calculation, any change to Spring Bloom or Summer Splash, any new place.

## What the owner must decide
D2 the window (22 Sep to 15 Nov, shelf from 15 Sep) and the southern-hemisphere answer (the Settings pick); D4 the ban list; D5 the five shop items, names and prices; D6 the earned piece and the one-regex save widening (needs the owner's yes, ideally together with Spring and Summer); D7 lanterns as the finds; D9 the three places; D12 Settings choices. Everything else is a default.
