# Summer Splash, a gentle summer fortnight (design)

Status: DESIGN ONLY, 2026-12-09. No code, no test, no save change in this pull request. Row H9 of `docs/superpowers/plans/2026-11-27-holiday-merch.md:21` ("Later wave: Harvest Moon, Spring Bloom, Summer Splash on the same machinery, +1.5 kB start-up, about +6 kB lazy"), `docs/superpowers/specs/2026-11-27-holiday-merch-design.md:17` ("Spring Bloom, Harvest Moon and Summer Splash stay later (D12)") and `:53` (`### D12. Build order`) name it, and `docs/research/2026-12-08-world-pack-ideas.md:301` lists "Summer Splash" in the seasonal keepsake sets (bundle 1, section 7.3). Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec: kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

Sister designs: Harvest Moon (`docs/superpowers/specs/2026-12-09-harvest-moon-design.md`, branch `holiday-autumn-design`) and Spring Bloom (branch `holiday-spring-design`, `docs/superpowers/specs/2026-12-09-spring-bloom-design.md`) are the templates for order and numbering. New Year and Valentine's had **not landed** when this was written, so this spec promises only the shared parts in D14. Ids stay lowercase and fit one list: `winter, christmas, hanukkah, harvest, spring, newyear, valentine` plus this one: **`summer`**.

Pictures: `tools/verify/summer-mockups/{home,pool,dusk}.html`, rendered to `.png` beside them (pictures are gitignored by `.gitignore:76`; the HTML is committed; paths named in the PR). They are **flat 2D mock-ups** (a home strip, an SVG sketch of the Neighborhood sprinkler and paddling pool, an SVG sketch of the Park at dusk), not 3D renders.

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive, `null` for an unknown id; `:80` `parseOverride` (`:85` accepts any id in `HOLIDAY_IDS`, so `?holiday=summer` works the moment the id is listed); `:102` `holidayOn` (scans the year before, this and the next, `:108`); `:16` `SHELF_LEAD_DAYS = 7`; `:117` `shelfOpen`; `:126` `holidayYear`. The file's own rule: dates are the device's local calendar, so a wrong clock only moves a window (`:1` to `:5`).
- Wear: `src/foundwear/holidaywear.js:21` `earned(...)`, `:24` `sold(...)`, the save record `holidays: { winter2026: bitmask }` keyed by `KEY_RE` at `:76` (names the ids), `HOLIDAY_MASK = 0xff` (`:73`), `HOLIDAY_FINDS_NEEDED = 3` (`:119`), `sanitizeHolidayFinds` (`:125`, clamps a non-winter count to 3). `src/foundwear/holidayapi.js` (`earnHolidayPiece`) is generic over the id.
- Decor and finds: `src/world/holidaydecor.js:39` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville); that file is **796 lines against the 800-line cap**, so new decor goes in a new module (`docs/file-splitting.md`). `src/world/holidayfinds.js:24` `HOLIDAY_FIND_KINDS`, `:25` `FINDS_A_WALK = 2`.
- Flair: `src/ui/holidayflair.js:25` `pickHoliday` (lazy; its `on` list is `HOLIDAY_IDS.filter(...)` at `:27`); Settings `src/settings.js:58` `HOLIDAY_DECOR = ['auto','christmas','hanukkah','off']`.
- **The season look already exists.** `src/world/treehouseseason.js:8` `SEASONS = spring, summer, autumn, winter`, `:10` `STARTS = [59,151,243,334]` (summer begins 1 June, day 151), `:11` a 10-day cross-fade, `:37` `seasonWeights`. `src/world/treehouselight.js:79` calls `sky.setSeason(seasonWeights({ season, now }))`, "the year's own look (beauty pass 4: spring blossom, **summer green**, autumn gold, winter frost), by the date". From about 11 June (1 June plus the fade) to 20 August the Treehouse weights are fully summer.
- **Fireflies already exist** in the Treehouse (`src/world/treehousecritters.js:2`, "fireflies that drift and blink", place list at `:53`, reduced motion draws them once and holds still, `:6`).
- **Monthly events already cover June to August** (`src/monthly.js:22` to `:24`, behind `?monthly=1`): June **shell** at the **Seaside** giving the Shell Charm (collar); July **firefly** at the **Neighborhood** giving the Firefly Lantern (collar, `src/monthly.js:23`, `:40`); August **kite** at the **Fair** giving the Kite Tail (back). Five finds each, a calendar month.
- Face slot today: `src/progcatalogue.js:293` Round Glasses, `:294` Cool Sunglasses (25 paws, shop), `:318` Star Sunglasses (prize).
- Switch row: `features/editions.json:74` `weather-time` carries `?holiday` and the `holidayDecor` setting.
- Start-up: `test/fixtures/startup-kb.json` says 625.93 kB (slack 0.5) against the 720 kB ceiling.
- Budgets (`docs/beauty-backlog.md` section 4; the Harvest spec quotes them): Neighborhood has room (29,600 triangles, 48 meshes), Park has room (11,786 triangles, 32 meshes). Triangle-tight places (Seaside, Fairground, Reef, Moon and others) get nothing from this spec.

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Summer Splash**, id `summer`, a **secular fortnight of sun and water**: ice-lolly colours, a sprinkler and a paddling pool, long evenings with fireflies, one earned keepsake. No religious or national content, so no review beyond "is it gentle". It is not a "last day of school" or a "holiday from" anything: it is just the sunny fortnight.

### D2. The window: a fixed date range, no moving-feast table
Recommend **14 June to 28 June inclusive** (`from` 14 Jun local midnight, `to` 29 Jun exclusive), shelf open from **7 June** (the usual 7 days). Fifteen days centred on the northern midsummer (20 to 21 June), so the longest evenings, the ones the fireflies want, fall in the middle.

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `summer` | 14 Jun | 29 Jun | 7 Jun | 15 days |

Nothing moves, so there is **no table** (unlike Hanukkah, `src/holidays.js:26`). It recurs every year with no code change (`holidayOn` scans three years, `:108`). Code: one branch in `holidayWindow`: `if (id === 'summer') return { from: at(y, 6, 14), to: at(y, 6, 29) };`. It overlaps no holiday (Spring Bloom ends 25 Mar; Harvest Moon begins 22 Sep; Winter Lights 1 Dec). It **does** sit inside the June shell month (D3) and the shelf week touches nothing else. The whole window is inside the Treehouse's full summer weight (`treehouseseason.js:10`, `:11`): no cross-fade lands in it.

### D3. How it differs from the monthly events already running
Recommend: Summer Splash is the **fortnight's shop and scenery with one errand of its own**; the monthly hunts stay as they are.

| | June shell (monthly) | July firefly (monthly) | Summer Splash |
|---|---|---|---|
| length | 1 to 30 Jun | 1 to 31 Jul | 14 to 28 Jun |
| place | Seaside | Neighborhood | Neighborhood, Park |
| earned | Shell Charm (collar) | Firefly Lantern (collar) | Lolly Shades (face) |
| what she does | find five shells | find five fireflies | find three ice lollies |

No find looks like a shell, firefly or kite; no worn piece uses those shapes or the collar slot for the keepsake (D5, D6). **Fireflies in this holiday are scenery only** (D8), never a find and never a worn piece, because July already owns that. The Seaside (triangle-tight) gets nothing. Counters are separate keys, so no event can complete another.

### D4. What it never is
Allow: sun, sunshine yellow, sprinklers, shallow paddling pools, bunting, ice lollies, beach balls, rubber ducks, sun hats and shades, long light evenings, fireflies at a distance. Ban: sunburn, heat that hurts, thirst or "dry" warnings, deep water or anything that implies swimming alone, waves, jellyfish, storms and thunder, wasps and bees close up, any "dark" evening (dusk stays warm and bright, D9), real-money language, any countdown. Palette: sunshine yellow, aqua, lolly pink, mint, coral. Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) plus `burn, drown, sting, thirst`.

## Pieces

### D5. Shop items (three, kept small)
Recommend **three shop pieces**, on the shelf only (7 to 28 June), kept for good once bought, prices in the 20 to 45 tiers and none over 30:

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Ice-Lolly Collar | collar | 25 | a mint band with one small pink lolly charm | Shell Charm, Firefly Lantern (earned collars) |
| Sun Visor | head | 25 | a soft yellow visor cap, no crown | Sprout Sunhat (Spring), Harvest Straw Hat (hats) |
| Duck Ring | body | 30 | a small yellow rubber ring with a duck head, worn round the middle | nothing in `body` from the other holidays but the Harvest vest |

Ids: `lollycollar`, `sunvisor`, `duckring`; `sold(..., 'summer', price, ...)` rows in `HOLIDAY_WEAR` (`holidaywear.js:24`). Under 120 triangles each, no text on any piece, no discounts, bundles or "last chance" wording (winter D11). Why only three: the two sister seasons ask three or five, and Summer's fortnight is the shortest of the long ones; the world-pack idea (`docs/research/2026-12-08-world-pack-ideas.md:301`) says "4 to 6 outfit pieces" per set, which three shop plus one earned plus the July and June collars the families already own reaches.

### D6. The one earned keepsake: Lolly Shades
Recommend **Lolly Shades** (face: round sunglasses, one pink and one mint lens like two ice lollies, a sunshine-yellow frame), `prize: true`, price 0, never sold or traded: `earned('lollyshades', 'face', '😎', 'summer', 0, ...)` (`holidaywear.js:21`), bit 0 of `holidays.summer<year>`. Kept forever, wearable all year. It is **not** the Cool Sunglasses (`progcatalogue.js:294`, black, a shop piece) or the Star Sunglasses (`:318`, star-shaped): the shape (round) and the two-colour lenses differ at a glance. A **sun hat** was the other option; Spring already has a Sprout Sunhat and Harvest a Straw Hat, so shades keep the three keepsakes in three different slots (spring head, summer face, harvest back). Mesh: the glasses builder (`src/cat/glasses.js`), no new rig. The lenses are opaque tints (no see-through lens that could hide her eyes).

### D7. The errand: three ice lollies
Recommend **ice lollies** as the finds: a small lolly (about 0.35 high, pink or mint) stuck upright in a mound of grass, twinkling from 20 m, chime within 6 m, never within 15 m of the spawn, no skill needed (the numbers of `holidayfinds.js`, copied not imported, held by the existing equality test). Two a walk at most (`FINDS_A_WALK`, `holidayfinds.js:25`), in the **Neighborhood and the Park** only, **three kept give Lolly Shades**, counter `holidayFinds.summer<year>` (3 at most: the same shape the sanitizer already clamps to, `holidaywear.js:125`). A kind line with the count ("A lolly for the sun: 2 of 3"), **no paws, no timer, nothing melts or is lost if missed**; the errand reopens next year. `HOLIDAY_FIND_KINDS` (`holidayfinds.js:24`) gains one row, `lolly: 'summer'`.

### D8. Save: "none expected" beyond the shared regex, one owner decision
Recommend: **no new top-level key and no new field shape.** Two additive entries in records that already exist, the same as Harvest and Spring:
- `holidays.summer<year>`: the bitmask, bit 0 = Lolly Shades. Widens `KEY_RE` (`holidaywear.js:76`) to name `summer`; range 1 to 255 (`HOLIDAY_MASK`, `:73`). Merge is the existing bit union.
- `holidayFinds.summer<year>`: a count 1 to 3, clamped by the existing branch (`holidaywear.js:125`; nothing new, unlike Spring's stage counter).

The four new accessory ids (three shop, one earned) are **catalogue content an older build would not know**, so under `docs/save-format.md:18` (and its log of bumps, the last being format 8, `docs/save-format.md` "8 (2026-12-08)") the build job **bumps `SAVE_FORMAT`** by one, its `test/fixtures/save-keys.json` entry copied from the previous one byte-for-byte (no key added), exactly like format 8's monthly ids. Per `CLAUDE.md` ("Pull requests and merging", item 1) that is a **save-format change that needs the owner's approval in principle** before the build merges. **Best taken once with Harvest Moon, Spring Bloom, New Year and Valentine's: one `KEY_RE` widening and one `SAVE_FORMAT` bump for all of them**, so Summer does not need a bump of its own if it lands after the others. Nothing live (no SQL, no Supabase change).

### D9. Greeting, home flair and dusk
Recommend one line, in the existing slot: **"Happy Summer Splash! The sprinklers are on."** A strip of steady dots in coral, sunshine yellow, mint, aqua and lolly pink; one badge (a small sun); an aqua-to-coral menu header (`#0b6fa4` to `#e8793a`, white text; **re-measure the contrast at build, 4.5:1 is the bar**: the coral end is the risk, darken if needed). Picked by `pickHoliday` (`holidayflair.js:25`), which takes `summer` into its `on` list (its filter already follows `HOLIDAY_IDS`); the nearer-holiday rule is unaffected because the window overlaps no other. Picture: `home.png`.

## The places

### D10. Decor: how it rides on the season look, and what is genuinely new
Recommend the **season look needs no change**: the Treehouse already shows summer green from the date (`treehouselight.js:79`) and the whole window is at full summer weight (D2), so Summer Splash adds **no new season weights and no new sky code**. In the Neighborhood and Park the look is the area's own. What is **genuinely new**, all small, merged or instanced, in a **new lazy module** (not `holidaydecor.js`, 796 of 800 lines), a closed window builds nothing:

| Place | What | gz kB | Triangles | Draws | Headroom |
|---|---|---|---|---|---|
| Neighborhood | a sprinkler arcing over the lawn on a small paddling pool with a rubber duck, lolly-coloured bunting between two roof edges | 1.5 | 550 | 3 | Neighborhood room (29,600 triangles) |
| Park | the same bunting on the bandstand, a beach ball and a towel on the grass, dusk fireflies (below) | 1.6 | 500 | 3 | Park room (11,786 triangles; 32 meshes) |

**Sprinkler:** one tiny instanced set of droplet quads whose arc is a vertex-shader loop under 1 Hz, no flashing; reduced motion freezes the arc as a still spray. **Dusk fireflies:** one `Points` of about 30 steady-glowing dots near the pond at the dusk clock (the existing `?night` and clock decide; **no new clock code**), a slow drift, no blinking; **never in the dark**: the glow reads against a warm dusk, not a night (D4). The Treehouse keeps its own fireflies (`treehousecritters.js:2`) and gets nothing new. Total about **3.1 kB gz lazy, about 1,050 triangles, at most 3 draws a place**. The winter rules hold (winter D19): one merged geometry or `InstancedMesh` per kind per place, hand-placed data, a seeded stream of its own, **no colliders** (the pool is flat and she walks across it as ground: nothing to fall into, no splash sound, no wet-paws state), no text, nothing sudden. Low tier: the sprinkler is a still spray and the fireflies drop; bare: decor off, as the others do. The owner picture review of the shipped decor is the gate. Pictures: `pool.png`, `dusk.png` (flat sketches).

### D11. Settings
Recommend the existing "Holiday decorations" row gains one choice: **Automatic, Christmas, Hanukkah, Summer Splash, Off** (`HOLIDAY_DECOR`, `settings.js:58`, a widened enum; `clampEnum` already clamps unknowns to `auto`). It hides flair and decor, never the shelf or anything owned. A pick outside the window falls back to Automatic (the existing rule).

### D12. Co-walk and accessibility
Recommend: as winter D7 and D22: the **host's clock decides the room's holiday**, decor and lolly finds come from the room seed so both devices see the same ones, a lolly picked up by either cat counts for both, each player's shelf and owned pieces are their own save. No flashing; lights steady; the pool, ball and lolly read by shape as well as colour; VoiceOver names via `wear.<id>.name`; badge and strip `aria-hidden`, greeting real text; every find reachable on pad and TV with no skill.

### D13. Out of scope
A hemisphere switch (as Harvest Moon did: a southern-hemisphere family gets Summer Splash only through the owner's `?holiday=summer` pin, since 14 to 28 June is their winter and Winter Lights comes in December, which is their summer: left to the owner), swimming or any deep water, Seaside decor, any new world or place, a moving date table, any sound beyond the existing find chime, real-money items, any change to the monthly events.

## Everything else

### D14. How it reuses the holiday machinery, and what is genuinely new
Reused unchanged: `holidayOn`, `shelfOpen`, `holidayYear`, `parseOverride` (they follow `HOLIDAY_IDS`), the shelf, `earnHolidayPiece` (generic over the id), `pickHoliday`, the flair chunk, Settings, `holidaydecor`'s binding and quality tiers, the find stream's numbers, `sanitizeHolidayFinds` (the count branch). **New:** the `summer` window branch; one `KEY_RE` widening; four small meshes (three shop, one earned); one find look (`lolly`); a new decor module with the sprinkler, bunting, ball, and dusk fireflies. **Shared with Harvest, Spring, New Year, Valentine:** the single `KEY_RE` widening, the `HOLIDAY_DECOR` enum, the `SAVE_FORMAT` bump, the `HOLIDAY_IDS` list and the editions note; land those once, whoever builds first, the rest only add their branch.

### D15. Word sets (`src/wordset.js`)
Recommend every new string is a `clanphrases.js` entry (the four `wear.<id>.name`, the greeting, the find line "A lolly for the sun: 2 of 3", the Settings label) **and** an everyday-set `PHRASES` entry (`src/wordset.js:25`: a set has every table; the structure test requires every id in a set, no fallback). Plain words in both; the Clan set may colour only the place line ("The camp is splashing" / "The street is splashing"), never an item name. Banned-word scan per D4.

### D16. Cost: start-up and lazy size

| Part | Start-up (gz) | Lazy (gz) |
|---|---|---|
| `summer` id, window branch, regex, settings enum | +0.1 kB | 0 |
| 4 catalog rows with phrase entries in both sets | +0.6 kB | 0 |
| flair colours, badge, greeting | +0.05 kB | about 0.4 kB |
| 4 meshes | 0 | about 1.8 kB |
| decor (2 places, sprinkler, bunting, fireflies) | 0 | about 3.1 kB |
| lolly find, counter, kind line | 0 | about 0.6 kB |
| **Total** | **about +0.75 kB** (the per-job cap is 0.5 kB, so the names move to the lazy chunk with ids-only catalog rows if the measured figure is over; row H9 allowed +1.5 kB; the 720 kB ceiling is untouched at 625.93) | **about 6 kB**, inside the existing chunks, well under the 100 kB guard |

The first lever if start-up overshoots: ids-only catalog rows, names in the lazy chunk (the plan's lever for H1 to H5). Re-measure at build (`npm run build && npm run headroom`); nothing in a budget table is raised.

### D17. `features/editions.json`
Recommend extending the `weather-time` row's note (`features/editions.json:74`) with "summer splash (?holiday=summer)" **and** a new row `{"id":"holiday-summer","kind":"feature","desc":"Summer Splash fortnight (14 to 28 Jun): sprinkler and paddling pool, lolly errand, Lolly Shades","switches":["?holiday"],"default":"real calendar","status":{web,ios,android,board,family on; swift missing}, "why": ...}`. `test/editions.test.js` fails without the line. The switch: `?holiday=summer` pins it (`?holiday=off` turns every holiday off), as the others do.

### D18. Tests
Window edges (13 Jun closed, 14 Jun open, 28 Jun open, 29 Jun closed, a leap year, the next year; shelf from 7 Jun); save sanitize and merge with `summer` keys; shelf only in season but owned items stay; every piece fits the dressing room; lollies in bounds, off colliders, clear of spawn and the July firefly spots; **flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; Settings `off` builds nothing; reduced-motion pass; word-set parity; banned-word scan; `SAVE_FORMAT` entry equals the previous one byte-for-byte plus nothing; start-up at most +0.5 kB. New rows go to the area's `*.contract.test.js`, not a new test file (`CLAUDE.md`, "Rules that are easy to break").

## Build order: slices of one builder job each (weight 1 to 4: 1 = a few lines, 4 = a long, many-file job)

All behind the window and `?holiday=summer`; each leaves the game releasable (a closed window builds nothing).

1. **SU1: calendar, ids and save (weight 2).** `summer` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, settings enum, `editions.json`, window and sanitize tests, the `SAVE_FORMAT` bump if no sister has bumped. **Needs the owner's approval in principle first (D8).** Smallest, riskiest.
2. **SU2: the shop and Lolly Shades (weight 3).** Four meshes, four rows, both word sets, dressing-room fit, a picture page for the owner, banned-word scan.
3. **SU3: home flair and Settings (weight 1).** Greeting, strip, badge, tint, Settings choice; reduced-motion, phone and TV pictures.
4. **SU4: decor, Neighborhood then Park (weight 4).** New decor module, sprinkler, bunting, ball, dusk fireflies; each place's budget row re-measured; reach test with no skills.
5. **SU5: the lolly errand and release pass (weight 2).** Lolly finds, counter, kind line, co-walk credit, flat-trace unchanged, iPad 7 smoke at the lowest rung, owner picture review.

## What the owner must decide
D2 the window (14 to 28 June, shelf from 7 June) and the southern-hemisphere answer (the `?holiday` pin); D5 the three shop items and prices; D6 face shades rather than a sun hat; D8 the save change (best taken together with the other holidays); D10 the two places and the dusk fireflies (Treehouse's own stay). Everything else is a default.
