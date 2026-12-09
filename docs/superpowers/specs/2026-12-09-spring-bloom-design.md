# Spring Bloom, a gentle spring week (design)

Status: DESIGN ONLY, 2026-12-09. No code. Row H9 of `docs/superpowers/plans/2026-11-27-holiday-merch.md:21` ("Later wave: Harvest Moon, Spring Bloom, Summer Splash on the same machinery, +1.5 kB start-up, about +6 kB lazy") and the keepsake-set idea at `docs/research/2026-12-08-world-pack-ideas.md:299` ("Spring Bloom") name it. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

Sister designs: Harvest Moon (`git show origin/holiday-autumn-design:docs/superpowers/specs/2026-12-09-harvest-moon-design.md`) is the template for order and numbering; Valentine's Day (queued as `holiday-valentine-design`) had **not landed** when this was written, so this spec only promises the shared parts listed in D14 and nothing depends on it. Ids stay lowercase and fit the list: `winter, christmas, hanukkah, harvest, newyear, valentine`, plus this one: **`spring`**.

Pictures: `tools/verify/spring-mockups/{home,seed,park}.html`, rendered to `.png` beside them (pictures are gitignored by `.gitignore:76`; the HTML is committed; paths named in the PR). They are **flat 2D mock-ups**, not 3D renders.

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive; `:80` `parseOverride` (`:85` accepts any id in `HOLIDAY_IDS`, so `?holiday=spring` works the moment the id is listed); `:102` `holidayOn`; `:16` `SHELF_LEAD_DAYS = 7`, `:117` `shelfOpen`.
- Wear: `src/foundwear/holidaywear.js:21` `earned(...)` and `:24` `sold(...)` row helpers, `:26` `HOLIDAY_WEAR`, the save record `holidays: { winter2026: bitmask }` keyed by `KEY_RE` at `:76` (names the ids), the errand counter at `:119` `HOLIDAY_FINDS_NEEDED = 3`. `src/foundwear/holidayapi.js` is generic over the id.
- Decor and finds: `src/world/holidaydecor.js:39` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville); **that file is 796 lines against the 800-line cap**, so new decor goes in a new module (`docs/file-splitting.md`). `src/world/holidayfinds.js:24` `HOLIDAY_FIND_KINDS`, `:25` `FINDS_A_WALK = 2`.
- Flair: `src/ui/holidayflair.js:25` `pickHoliday` (lazy chunk); Settings `src/settings.js:58` `HOLIDAY_DECOR = ['auto','christmas','hanukkah','off']`.
- **The season look already exists.** `src/world/treehouseseason.js:9` `SEASONS`, `:11` `STARTS = [59,151,243,334]` (spring begins 1 March), `:12` a 10-day cross-fade; `:37` `seasonWeights`. `src/world/treehouselight.js:79` calls `sky.setSeason(...)` ("spring blossom, summer green, autumn gold, winter frost"). The Jungle has its own spring orchid blossoms and nesting parrots (`src/world/junglebeauty13.js:5`). Around 20 March the Treehouse weights are fully spring (1 Mar plus the 10-day fade is over by 11 March).
- **Monthly events already cover March to May** (`src/monthly.js:18` to `:21`; behind `?monthly=1`): March **clover** in the **Park** giving the Lucky Clover Cap (head); April **egg** in the **Farm** giving the Egg Bonnet (head); May **petal** in the **Park** giving the Petal Collar (collar). The Farm already has ducklings (`src/farmducklings.js`).
- Switch row: `features/editions.json:74` `weather-time` carries `?holiday` and the `holidayDecor` setting.
- Start-up: `test/fixtures/startup-kb.json` says 625.93 kB against the 720 kB ceiling (slack 0.5).

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Spring Bloom**, id `spring`, a **secular week of new growth**: blossom, baby animals, one seed to plant and watch grow, one keepsake. No religious or national content, so no sensitivity review beyond "is it gentle". It is **not Easter** (D13: no eggs, no bunny ears; the April egg hunt stays the April event).

### D2. The window: a fixed date range, no moving-feast table
Recommend **15 March to 25 March inclusive** (`from` 15 Mar local midnight, `to` 26 Mar exclusive), shelf open from **8 March** (the usual 7 days). Eleven days: a week around the northern equinox (19 to 21 March, the 20th falls in the middle) plus two days each side so a family that plays on weekends gets one.

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `spring` | 15 Mar | 26 Mar | 8 Mar | 11 days |

Nothing moves, so there is **no table** (unlike Hanukkah, `src/holidays.js:26`). It recurs every year with no code change: `holidayOn` already scans the year before, this and the next (`:108`). Code: one branch in `holidayWindow`: `if (id === 'spring') return { from: at(y, 3, 15), to: at(y, 3, 26) };`. Device local clock, so a wrong clock only moves the window (the file's own rule, `src/holidays.js:3`). It overlaps no holiday (Winter Lights ends 6 Jan; Valentine's is February; Harvest Moon begins 22 Sep). It **does** sit inside the March clover month (D3). Known limit, said plainly: the window follows the device's calendar, northern spring; a southern-hemisphere family sees it in their autumn. `?holiday=spring` is the escape (testing and such a family). No location guess on a children's app.

### D3. How it differs from the March clover event and the April and May hunts
Recommend the Spring Bloom week is **a short shop-and-scenery week with one errand of its own**; the monthly hunts stay as they are.

| | March clover (monthly) | Spring Bloom |
|---|---|---|
| length | 1 to 31 Mar | 15 to 25 Mar |
| place | Park | Neighborhood (the bed), Park (pond), nothing in the Farm |
| errand | find five clovers | plant one seed, visit it on three days |
| earned | Lucky Clover Cap (head) | Blossom Crown (head) |

No find looks like a clover, egg or petal; the seed bed is **not** a hidden find and is not in `monthlyfinds.js`. Counters are separate keys, so neither can complete the other. Two head pieces in March is fine (a clover cap versus a crown of blossom: different silhouette, D5).

### D4. What it never is
Allow: blossom, petals, seeds, sprouts, lambs, ducklings, chicks, butterflies, bees at a distance, watering cans, pastel and fresh green, soft rain that is only a mood. Ban: any sting or biting animal close up, thorns, "weeds", mud that hides things, thunder, flood, anything wilting, dying or "failed" (D7: nothing wilts), eggs and bunny ears (D1), real-money language. Palette: blossom pink, cream, fresh green, butter yellow, sky blue. Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) plus `wilt, die, rot, weed, sting`.

## Pieces

### D5. Shop items (three, kept small)
Recommend **three shop pieces** on the shelf only (8 to 25 March), kept for good once bought, in the 20 to 45 tiers and none over 30:

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Daisy Chain Collar | collar | 25 | a ring of white daisies, one yellow centre | Petal Collar (May, earned petals) |
| Little Watering Can | back | 30 | a small green can on a strap | nothing in `back` |
| Sprout Sunhat | head | 30 | a soft straw hat with one green sprout | Lucky Clover Cap, Egg Bonnet |

Ids: `daisycollar`, `wateringcan`, `sprouthat`; `sold(..., 'spring', price, ...)` rows in `HOLIDAY_WEAR` (`holidaywear.js:24`). Under 120 triangles each, no text on any piece, no discounts or "last chance" wording (winter D11).

### D6. The one earned keepsake: the Blossom Crown
Recommend **Blossom Crown** (head: a ring of pink-white blossom and two green leaves), `prize: true`, price 0, never sold or traded: `earned('blossomcrown', 'head', '🌸', 'spring', 0, ...)` (`holidaywear.js:21`), bit 0 of `holidays.spring<year>`. Kept forever, wearable all year. The "flower collar" option is already taken by the May Petal Collar, hence a crown.

### D7. The errand: plant a seed that grows through the week
Recommend **one garden bed in the Neighborhood** (a hand-placed spot on open ground, off colliders and the spawn, in the same hand-placed-spots style as `holidayspots.js`). Each day she walks in the window and visits the bed it grows one stage: **seed (1 of 3) → sprout (2 of 3) → bud (3 of 3 next visit) → bloom**, and the bloom gives the crown. One stage per **local calendar day**, so it really takes three separate days inside an 11-day window; she can visit any time of the day, a missed day costs nothing, and the next visit simply continues. A kind line with the count ("A seed is planted: 1 of 3"), **no paws, no timer, nothing lost if missed, no wilting**: if the window closes first the seed **sleeps** (the saved stage is kept) and continues next spring ("Your seed is sleeping until next spring"). A new year starts a new key (D8). The bed stands only inside the window. See `tools/verify/spring-mockups/seed.png`.

Why a bed and not "finds": it is an errand she tends rather than a hunt, which is distinct from the clover event, and it fits a short week. It needs no skill and is reachable on pad and TV (D12).

### D8. Save: one additive key shape, needs the owner's yes in principle
Recommend: **two additive entries in records that already exist; no new top-level key.**
- `holidays.spring<year>`: the bitmask, bit 0 = Blossom Crown. Widens `KEY_RE` (`holidaywear.js:76`) to name `spring`; range 1 to 255 (`HOLIDAY_MASK`, `:73`). Merge is the existing bit union.
- `holidayFinds.spring<year>`: the bed's progress, **one integer `stage*1000 + dayOfYear`** (`stage` 1 to 3, `dayOfYear` 0 to 365 of the last visit, using `dayOfYear` from `treehouseseason.js:14`), so "once a day" needs no second field. Range 1000 to 3365. Merge keeps the **larger** integer (more stages, then later day), which is the existing "larger count" rule (`holidaywear.js:114` comment). `sanitizeHolidayFinds` (`:125`) today clamps every non-winter count to `HOLIDAY_FINDS_NEEDED` (3); it needs one branch for `spring` that accepts that range. **This is a changed sanitizer shape.**

Under `docs/save-format.md:7` a new catalogue id (the four new accessory ids) is catalogue content an older build would not know, so the build job **bumps `SAVE_FORMAT` (8 → 9, `src/saveformat.js:10`)**, with its `test/fixtures/save-keys.json` entry copied from the previous one byte-for-byte (no top-level key is added). Per `CLAUDE.md` this is a **save-format change: the owner approves it in principle before the build merges** (ideally together with Harvest Moon's, Valentine's and Summer's, which widen the same regex; land the widening once). Nothing live (no SQL, no Supabase change): the cloud already carries the save object. An older build ignores the keys (unknown ids and keys are dropped, `save-format.md`'s own rule), losing nothing on a device that has the newer one.

### D9. Greeting and home flair
Recommend one line in the existing slot: **"Happy Spring Bloom! The blossom is out."** Strip of steady dots in pink, white, green and butter yellow; one badge (a five-petal blossom on a stem); a green-to-rose menu header (`#2f6b4f` to `#b24f79`, white text above 4.5:1). Picked by `pickHoliday` (`holidayflair.js:25`), which takes `spring` into its `on` list (its `HOLIDAY_IDS.filter` already follows the list); the Settings choice gains `spring` (D11). Picture: `home.png`.

## The places

### D10. Decor: how it rides on the season look, and what is new
Recommend the **season look needs no change**: in the Treehouse the sky already shows spring blossom from the date (`treehouselight.js:79`), and the 15 to 25 March window sits wholly inside spring's full weight, so Spring Bloom adds **no new weights and no new sky code**. What is genuinely new, all small, merged or instanced, **in a new lazy module** (not `holidaydecor.js`, D14), a closed window builds nothing:

| Place | What | gz kB | Triangles | Draws | Headroom now (`docs/beauty-backlog.md:114` area; re-measure) |
|---|---|---|---|---|---|
| Neighborhood | the garden bed (D7), blossom branches along two roof edges, a petal drift in the air | 1.4 | 500 | 3 | Neighborhood has room (29,600 triangles) |
| Park | a duckling line paddling behind a mother duck on the pond, one blossom arch on the bandstand, petal drift | 1.8 | 600 | 3 | Park has room (11,786 triangles; 32 meshes left) |

**Baby animals:** ducklings in the Park only (the Farm already has its own, `farmducklings.js`, and is the mesh-tight place, so Spring Bloom adds nothing there). Total about 3.2 kB gz lazy, about 1,100 triangles, at most 3 draws a place. The winter rules hold (winter D19): one merged geometry or InstancedMesh per kind per place, hand-placed data, a seeded stream of its own, **no colliders**, no text, nothing she can bump into. Petal drift is one `Points` with a slow vertex-shader fall (under 1 Hz sway, no flashing); reduced motion makes it a static scatter and the ducklings stand still; low tier drops the drift and keeps one flat-coloured blossom set; bare tier shows nothing (as today's decor does). Picture: `park.png` (flat sketch).

### D11. Settings
Recommend the "Holiday decorations" row gains one choice: **Automatic, Christmas, Hanukkah, Spring Bloom, Off** (`HOLIDAY_DECOR`, `settings.js:58`, a widened enum; `clampEnum` already clamps unknowns to `auto`, `:109`). It hides flair and decor, never the shelf or anything owned. A pick outside the window falls back to Automatic (existing rule).

### D12. Co-walk and accessibility
Recommend: as winter D7 and D22: the **host's clock decides the room's holiday**; the garden bed's state is **each player's own save** (a guest sees the bed, tends their own); ducklings and petals are decor only. No flashing; the bed, crown and watering can read by shape as well as colour; VoiceOver names via `wear.<id>.name`; badge and strip `aria-hidden`, greeting real text; the bed is reachable on pad and TV with no skill.

### D13. Out of scope
Easter as such (eggs, bunny ears), a moving date table, the Farm and the Jungle (own seasons, `junglebeauty13.js:5`), hemisphere detection, any new world or place, any new sound beyond the existing find chime, real-money items.

## Everything else

### D14. How it reuses the holiday machinery, and what is genuinely new
Reused unchanged: `holidayOn`, `shelfOpen`, `holidayYear`, `parseOverride` (they follow `HOLIDAY_IDS`), the shelf, `earnHolidayPiece` (generic over the id, `holidayapi.js`), `pickHoliday`, the flair chunk, Settings, `holidaydecor` binding and quality tiers. **New:** the `spring` window branch; one `KEY_RE` and sanitizer branch (D8); four small meshes (three shop, one earned); the bed's errand (a daily-stage counter, not a find kind: `HOLIDAY_FIND_KINDS` is unchanged); a new decor module. **Shared parts to agree with Harvest, Valentine, Summer:** the single `KEY_RE` widening, the `HOLIDAY_DECOR` enum, `pickHoliday`'s ids; whichever lands second rebases onto the first.

### D15. Word sets (`src/wordset.js`)
Recommend every new string is a `clanphrases.js` entry (the four `wear.<id>.name`, the greeting, the bed lines "A seed is planted: 1 of 3", "A little sprout: 2 of 3", "A bud: 3 of 3 next visit", "Your seed is sleeping until next spring", the Settings label) **and** an everyday-set `PHRASES` entry (the structure test requires every id in a set, `wordset.js` header). Plain words in both; the Clan set may colour only the place line ("The camp is in bloom" / "The street is in bloom"), never an item name. Banned-word scan per D4.

### D16. Cost: start-up and lazy size
All code is lazy except catalog rows and phrases (the way the first holidays did).

| Part | Start-up (gz) | Lazy (gz) |
|---|---|---|
| `spring` id, window branch, regex and settings enum | +0.1 kB | 0 |
| 4 catalog rows with phrase entries in both sets | +0.6 kB | 0 |
| flair colours, badge, greeting | +0.05 kB | about 0.4 kB |
| 4 meshes | 0 | about 1.8 kB |
| decor (2 places, bed, ducklings, drift) | 0 | about 3.2 kB |
| errand glue and counter | 0 | about 0.6 kB |
| **Total** | **about +0.75 kB** (the brief's cap is 0.5 kB per job, so the names move to the lazy chunk with ids-only catalog rows if the measured figure is over; row H9 allowed +1.5 kB; the 720 kB ceiling is untouched at 625.93) | **about 6 kB** |

Re-measure at build (`npm run build && npm run headroom`); nothing in the budget table is raised.

### D17. `features/editions.json`
Recommend extending the `weather-time` row's note (`features/editions.json:74`) with "spring bloom (?holiday=spring)" **and** a new row `{"id":"holiday-spring","kind":"feature","desc":"Spring Bloom week (15 to 25 Mar): blossom decor, plant-a-seed errand, Blossom Crown","switches":["?holiday"],"default":"real calendar","status":{web/ios/android/board/family on, swift missing},"why": ...}`. `test/editions.test.js` fails without the line. Switch: `?holiday=spring` pins it (and `?holiday=off` turns every holiday off), as the other ids.

### D18. Tests
Window edges (14 Mar closed, 15 Mar open, 25 Mar open, 26 Mar closed, a leap year, the next year; shelf from 8 Mar); save sanitize and merge with `spring` keys and the `stage*1000+day` range; one stage per local day (same day twice does nothing, a skipped day does not wilt, the window closing keeps the stage); `SAVE_FORMAT` entry test; shelf only in season but owned items stay; every piece fits the dressing room; the bed in bounds, off colliders, clear of spawn and monthly spots; flat-trace fixtures byte-identical; Settings `off` builds nothing; reduced-motion pass; word-set parity; banned-word scan; new rows go in the area's `*.contract.test.js` (CLAUDE.md), not a new test file.

## Build order (four finishable jobs, all behind the window and `?holiday=spring`)

1. **S1: calendar, ids and save.** `spring` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, the sanitizer branch, `SAVE_FORMAT` 9 and its fixture entry, settings enum, `editions.json`, window and sanitize tests; no visible change. **Needs the owner's approval in principle first (D8).**
2. **S2: the shop and the crown.** Four meshes, four rows, both word sets, dressing-room fit, a picture page for the owner, banned-word scan.
3. **S3: home flair and Settings.** Greeting, strip, badge, tint, Settings choice, reduced-motion and phone and TV pictures.
4. **S4: decor and the seed errand, then the release pass.** New decor module (Neighborhood first, then Park), the bed and its daily stages, co-walk, budget rows re-measured, flat-trace unchanged, owner picture review.

## What the owner must decide
D2 the window (15 to 25 March, shelf from 8 March) and the southern-hemisphere answer (the `?holiday` pin); D5 the three shop items and prices; D6 a crown rather than a flower collar; D7 a once-a-day tended seed (not a hunt); D8 the save change (needs a yes in principle, best taken together with the other holidays); D10 the two places. Everything else is a default.
