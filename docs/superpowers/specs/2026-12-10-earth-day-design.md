# Earth Day, a tidy-up-and-plant week (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no save change in this pull request. Sister of Spring Bloom (`2026-12-09-spring-bloom-design.md`) and Summer Splash (`2026-12-09-summer-splash-design.md`): same Decisions style, same order and numbering. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash. Id stays lowercase and one word, like the others: **`earthday`**.

Pictures: flat 2D mock-ups, **not 3D renders**, in `tools/verify/earth-day/*.png` (gitignored by `.gitignore:76`, never committed; the page that drew them was a throwaway copy of `tools/verify/verify-holiday-flair.html` and is not committed either). Paths and what to judge in each are in the pull request text.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing below is built, and **no build job (E1 to E4) may start** until you have read this block and answered it. Four things are yours:

1. **The save change (D8).** Earth Day needs the holiday id named in the save and a new catalogue id set, so a new `SAVE_FORMAT` step (a proposal only; `docs/save-format.md` says the owner decides). It is a save-format change under `CLAUDE.md`: a yes in principle first. Best taken in one step with any other holiday that still wants its id named (Lunar New Year's design asks the same), so the regex is widened once.
2. **The window (D2):** 18 to 26 April, shelf from 11 April, and the southern-hemisphere answer (none needed: the date is the same worldwide, D2).
3. **"Not a chore" (D4, D7):** two ways to the one keepsake, no counter on screen, no daily reminder, nothing lost if skipped, and the child's one real choice is **which seed** (D7). Say if you want the choice dropped (it costs one extra number in the save, D8) or want a bigger one.
4. **The three places and the pieces (D5, D6, D10):** Park, Neighborhood, Market Square; three shop pieces at 20, 25 and 30 paws; one earned piece, the Seedling Pot (back).

Everything else is a default. Privacy and legal wording are not touched. No live database is touched. The 720 kB start-up ceiling is not touched (D16).

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive, `null` for an unknown id (where a fixed-date branch goes); `:80` `parseOverride` (accepts any id in `HOLIDAY_IDS`, so `?holiday=earthday` works the moment the id is listed); `:102` `holidayOn` (scans the year before, this and the next, `:108`); `:16` `SHELF_LEAD_DAYS = 7`; `:117` `shelfOpen`. The file's own rule: dates are the device's local calendar, so a wrong clock only moves a window (`:1` to `:5`).
- Wear: `src/foundwear/holidaywear.js` rows `earned(...)` and `sold(...)` (the Spring, Summer and masquerade rows are already there, held), the save record `holidays: { winter2026: bitmask }`, `KEY_RE` (`:122`, names `winter|christmas|hanukkah|harvest|spring|summer|valentine|masquerade`) and `SAVE_HOLIDAYS` (`:121`). **`earthday` is in neither.** `sanitizeHolidayFinds` (`:171`) clamps a count to `HOLIDAY_FINDS_NEEDED` (3), and has the one `spring` branch for the bed's `stage*1000 + day` number (`:186`). `src/foundwear/holidayapi.js:16` `earnHolidayPiece(holiday, bit, now)` is generic over the id and gives one piece, once.
- Decor and finds: `src/world/holidaydecor.js` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville) is **796 lines against the 800-line cap**, so new decor goes in a new module (`docs/file-splitting.md`). `src/world/holidayfinds.js:24` `HOLIDAY_FIND_KINDS`, `:25` `FINDS_A_WALK = 2`; hand-placed spots `src/world/holidayspots.js:72` (`HOLIDAY_FIND_SPOTS`: neighborhood, park, market, house).
- Flair: `src/ui/holidayflair.js:25` `pickHoliday` (lazy chunk; its `on` list follows `HOLIDAY_IDS`); Settings `src/settings.js:58` `HOLIDAY_DECOR = ['auto','christmas','hanukkah','off']`.
- **The season look already exists.** `src/world/treehouseseason.js:9` `SEASONS`, `:11` `STARTS = [59,151,243,334]` (spring from 1 March, a 10-day cross-fade, `:12`); 18 to 26 April is wholly inside spring's full weight (no cross-fade lands in it). Earth Day adds **no season weights and no sky code**.
- **Monthly events already cover April and May** (`src/monthly.js:18` to `:21`, behind `?monthly=1`): April **egg** in the **Farm** giving the Egg Bonnet (head), 1 to 30 April; May **petal** in the **Park** giving the Petal Collar (collar). The Farm already has ducklings (`src/farmducklings.js`) and is mesh-tight.
- Spring Bloom (15 to 25 March, `spring`) and the winter, summer and harvest windows are all clear of 18 to 26 April. Spring Bloom's seed bed is a **Neighborhood** flower bed visited over three days; Earth Day's seedling is in the **Park** (D3).
- Triangle-tight and mesh-tight places (`docs/beauty-backlog.md` section 4): Seaside, Woods, Pines, Gorge, Fairground, Reef, Moon, Crystal, Farm, Greenhouse. **None of them is touched.** Headroom for the three places used: Neighborhood 402 of 450 meshes, 40,386 of 70,000 triangles; Park 178 of 210 meshes, 28,214 of 40,000; Market 145 of 280 meshes, 47,544 of 62,000 and 75.0 of 100 kB (figures from the table of 2026-11-26; the build job re-measures).
- Start-up: `test/fixtures/startup-kb.json` says 625.93 kB against the 720 kB ceiling (slack 0.5).

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Earth Day**, id `earthday`, a **secular week of looking after the place**: tumbled sprigs to tuck back, one seedling to water as it grows, one keepsake. A fixed-date, no-table holiday (22 April), no religious or national content, so no review beyond "is it gentle". It is a **moment**, not a job: the cat is a good neighbour of the place for a few days. Reason: the rest of the holiday family is kind and quiet, and this is the same note.

### D2. The window: a fixed date range, no moving-feast table
Recommend **18 April to 26 April inclusive** (`from` 18 Apr local midnight, `to` 27 Apr exclusive), shelf open from **11 April** (the usual 7 days). Nine days with 22 April in the middle (day 5), so a family that plays on weekends gets one in most years (2027: Sun 18 to Mon 26 holds the weekend of 24 and 25; 2028: Tue 18 to Wed 26 holds 22 and 23).

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `earthday` | 18 Apr | 27 Apr | 11 Apr | 9 days |

Nothing moves, so there is **no table** (unlike Hanukkah, `src/holidays.js:26`). It recurs every year with no code change (`holidayOn` scans three years). Code: one branch in `holidayWindow`: `if (id === 'earthday') return { from: at(y, 4, 18), to: at(y, 4, 27) };`. It overlaps no holiday (Spring Bloom ends 25 March; Summer Splash starts 14 June; Winter Lights ends 6 January). It **does** sit inside the April egg month (D3). **Easter** moves and sometimes falls in these days (2028: 16 April; 2030: 21 April): the game has no Easter content (Spring Bloom D13 says so), so nothing collides.

**Southern hemisphere (as Spring Bloom D2, but the answer is easier here):** Earth Day is a **date**, 22 April, everywhere, not a season. A southern family sees the same week on the same days, in their autumn. The look is **season-neutral on purpose** (fresh green leaves, a seedling, no blossom, no snow, no sunburn colours), so it is not wrong in autumn and **no hemisphere logic or pin is needed**. `?holiday=earthday` stays for testing and for any family that wants it out of the window. No location guess on a children's app.

### D3. How it differs from the April egg, the May petal, and Spring Bloom
Recommend: Earth Day is **a short shop-and-scenery week with one gentle errand of its own**; the monthly hunts and Spring Bloom stay as they are.

| | April egg (monthly) | May petal (monthly) | Spring Bloom | Earth Day |
|---|---|---|---|---|
| length | 1 to 30 Apr | 1 to 31 May | 15 to 25 Mar | 18 to 26 Apr |
| place | Farm | Park | Neighborhood bed, Park pond | Park seedling, Neighborhood, Market |
| what she does | find five eggs | find five petals | tend a flower bed three days | tuck back sprigs, or water a seedling three days |
| earned | Egg Bonnet (head) | Petal Collar (collar) | Blossom Crown (head) | Seedling Pot (back) |

No find looks like an egg, petal, clover or autumn leaf (the sprig is two fresh-green leaves on a short stem, D7); nothing in the Farm; the Park seedling is not Spring's flower bed (a different place, a young tree or plant that grows taller, not a bed of blossom). Counters are separate keys, so no event can complete another. Two things in April are fine: the egg errand (Farm) and Earth Day (Park, Neighborhood, Market) never share a place.

### D4. What it never is (and the dark-pattern check)
Allow: leaves, sprigs, seedlings, watering cans and cups, little stones round a plant bed, wooden planter boxes, paper-leaf bunting, soft green and cream, sky blue, earth brown, a gentle breeze. Ban: any message about the planet being in danger, pollution, smoke, rubbish, dirt that hides things, "save the world", guilt of any kind, wilting, dying, drought, anything "failed", thorns, stings, mud, storms, real-money language. Palette: fresh green, cream, sky blue, warm brown, butter yellow. Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) plus `litter, rubbish, trash, pollution, wilt, die, weed, sting, hurry`.

**It must not read as a chore.** The rules, checked against `docs/research/2026-12-08-world-pack-ideas.md` section 5.3.7 (no countdown, no "limited time", no pester power, no price shown to a child, no gated progress) and Spring Bloom D3/D7:
- **No counter on screen.** The only count is one kind line at the moment of a find or a watering ("A sprig tucked back: 2 of 3"), then gone. No badge, no progress bar, no "x days left", no reminder when she opens the game.
- **No "limited time" words, anywhere.** Not "only until", "last chance", "hurry", "don't miss". When the week ends, the shelf and decor close quietly; the seedling **sleeps** (D7) and a one-line note says "Back next April" (winter D5). Nothing is lost, no missed-it message.
- **Two doors to the one keepsake** (D7): a child who likes walking can find sprigs, one who likes tending can water the seedling; neither is required and doing both gives nothing extra, so no one is nudged into a streak.
- **No daily streak.** A skipped day costs nothing; the seedling needs three separate days **in any order of visits** inside nine, so three days of nine means plenty of slack.
- **Nothing is a punishment.** No wilting, no mess she "caused", no sprig left lying is shown as a failure. The tidied place looks the same whether or not she helps.
- **No sibling contest.** Each player has their own seedling and sprig count; the room shows the host's decor only.
- Reward is **chosen, not dealt** (D7 seed choice), paw-free, and not sold for paws, so nothing is bought with pester power; the shop pieces (D5) are separate, plain, and not gated behind the errand.

## Pieces

### D5. Shop items (three, kept small)
Recommend **three shop pieces** on the shelf only (11 to 26 April), kept for good once bought, in the 20 to 45 tiers and none over 30, **matching Spring and Summer (25, 25, 30)** with one at the 20 tier:

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Leafy Collar | collar | 20 | a band of small woven green leaves, no flower | Daisy Chain Collar (flowers), Petal Collar (earned petals) |
| Garden Bandana | neck | 25 | a soft cream-and-green kerchief with a tiny seed pattern | Light-string Scarf, Leaf Scarf (November, earned, autumn colours) |
| Moss Cap | head | 30 | a soft round green cap with one small leaf | Sprout Sunhat (straw), Lucky Clover Cap, Egg Bonnet |

Ids: `leafycollar`, `gardenbandana`, `mosscap`; `sold(..., 'earthday', price, ...)` rows in `HOLIDAY_WEAR`. Under 120 triangles each, no text on any piece, no discounts, bundles or "last chance" wording (winter D11). Why three: the two sister seasons ask three, and the week is the shortest of them.

### D6. The one earned keepsake: the Seedling Pot
Recommend **Seedling Pot** (back: a small clay pot on a soft strap with one green seedling of two leaves riding on the cat's back), `prize: true`, price 0, never sold or traded: `earned('seedlingpot', 'back', '🌱', 'earthday', 0, ...)`, bit 0 of `holidays.earthday<year>`. Kept forever, wearable all year. Slot: `back` was chosen so the keepsake is a different silhouette from the head and collar pieces of the other April and May items; the Spring Little Watering Can is also a `back` piece (shop, a can on a strap versus a pot with a sprout: a different shape at a glance, and no one wears two back pieces). The seed she chose (D7) does **not** change the piece (one id, one shape), only the look of the grown plant in the Park that week.

### D7. The errand: sprigs to tuck back, or a seedling to water
Recommend **two doors to the one Seedling Pot**, the same two-door pattern the owner chose for Winter Lights (`2026-11-27-holiday-merch-design.md` D4), neither required, neither extra if both:

- **Door 1, sprigs.** One new find kind: the **sprig** (two fresh-green leaves on a short stem, about 0.35 high, lying in the grass). Up to **two a walk** (`FINDS_A_WALK`), in the **Neighborhood and the Park only**, twinkling from 20 m, chime within 6 m, never within 15 m of the spawn, no skill (the numbers of `holidayfinds.js`, copied not imported, held by the existing equality test). Picking one up tucks it into a small leaf basket in the scenery (visual only). **Three kept give the Seedling Pot.** Counter `holidayFinds.earthday<year>`, 1 to 3, the shape the sanitizer already clamps (`holidaywear.js:192`). `HOLIDAY_FIND_KINDS` gains `sprig: 'earthday'`. A kind line: "A sprig tucked back: 2 of 3".
- **Door 2, the seedling.** One hand-placed spot on open ground in the **Park** (off colliders, clear of the spawn and of the monthly petal and clover spots): a small ring of stones and **three seed pots** in a row, an acorn, a sunflower seed and a pea. **The child chooses by walking to one:** the first one she reaches is planted (no menu, no text, no skill, reachable on pad and TV; the other two stay as scenery). The seedling grows one stage per **local calendar day** she visits and walks up to it: **seedling → sapling → little tree in leaf**, and the third visit gives the Seedling Pot. A visit is just arriving within about 1.5 m; the watering is a small cup-tip and a soft sound, then a kind line "The seedling had a drink: 2 of 3". Three separate days inside nine days; a missed day costs nothing; two visits the same day count once. If the window closes first the seedling **sleeps** (its stage is kept) and carries on next April ("Your seedling is sleeping until next April"). The seed she chose decides the leaf shape and colour (oak green, sunflower yellow centre, pea tendrils, all fresh and gentle). See `tools/verify/earth-day/park-seedling.png`.

Why the seed choice: the brief wants a reward the child chooses and nothing nagging. One free, visible, no-text choice, made by walking, is the least pressure that still feels like hers. It changes only how the plant looks that week; the keepsake is the same for everyone (no unlucky pick). Why sprigs: a walker gets the keepsake without ever finding the Park spot, and a finds-style errand is already built, tested and reachable by pad. Why the sprig is not a "leaf": November's find look is `leaf` (`src/monthly.js`, the November row, autumn colours); the sprig is fresh green, on a stem, and named differently.

### D8. Save: a proposal only, the owner decides
**Proposal, not a change** (`docs/save-format.md`: the format number is the owner's). Three additive entries in records that already exist, **no new top-level key**:
- `holidays.earthday<year>`: the bitmask, bit 0 = Seedling Pot. Needs `earthday` added to `SAVE_HOLIDAYS` and `KEY_RE` (`holidaywear.js:121`, `:122`), because format 9 named only harvest, spring, summer, valentine and masquerade. Range 1 to 255 (`HOLIDAY_MASK`). Merge is the existing bit union.
- `holidayFinds.earthday<year>`: the sprig count, 1 to 3, the existing clamp (nothing new).
- `holidayFinds.seedling<year>` (a separate key shape, like `snowstar<year>` at `holidaywear.js:168`): one integer `stage*10000 + choice*1000 + dayOfYear`, `stage` 1 to 3, `choice` 0 to 2 (acorn, sunflower seed, pea), `dayOfYear` 0 to 365 of the last visit (`dayOfYear` from `treehouseseason.js:14`). Range 10000 to 32365. Merge keeps the **larger** integer, and the order is the right one: more stages first, then (the choice being fixed by the first visit) the later day. The sanitizer needs one new branch for it, **a changed sanitizer shape**, like Spring's.
- Dropping the seed choice (D7 alternative) removes the `choice` digit and the third key becomes the same `stage*1000 + day` shape as Spring's bed; the merge is then the existing rule.

The four new accessory ids (`leafycollar`, `gardenbandana`, `mosscap`, `seedlingpot`) are **catalogue content an older build would not know**, so the build job **bumps `SAVE_FORMAT`** by one (today 10 in `src/saveformat.js:10`, so 11 or whatever is next at build time), with its `test/fixtures/save-keys.json` entry copied from the previous one byte-for-byte (no key added), as formats 8 to 10 were. Per `CLAUDE.md` this is a **save-format change that needs the owner's yes in principle before the build merges**; a single step shared with Lunar New Year and any other holiday id still unnamed is cleaner than one bump each. Nothing live: no SQL, no Supabase change, the cloud already carries the save object; an older build ignores the keys and ids and loses nothing on a device that has the newer one. **This job changes none of it.**

### D9. Greeting and home flair
Recommend one line in the existing slot: **"Happy Earth Day! The garden is waking up."** A strip of steady dots in fresh green, cream, sky blue and warm brown; one badge (a seedling of two leaves); a green-to-blue menu header (`#1f6a45` to `#1d6b86`; white text measured at **6.55 and 6.00 to 1**, over the 4.5:1 bar; re-measure at build). Picked by `pickHoliday` (`holidayflair.js:25`), which takes `earthday` into its `on` list (the filter follows `HOLIDAY_IDS`); the nearer-holiday rule is unaffected because the window overlaps no other. The Settings choice gains `earthday` (D11). Pictures: `tools/verify/earth-day/home.png`, `phone.png`.

## The places

### D10. Decor: how it rides on the season look, and what is genuinely new
Recommend the **season look needs no change** (spring's full weight already covers the window, see "What exists today"), so Earth Day adds **no new weights and no new sky code**. What is new, all small, merged or instanced, in a **new lazy module** (not `holidaydecor.js`), a closed window builds nothing. **Three places, none triangle-tight:**

| Place | What changes | gz kB | Triangles | Draws | Headroom now (re-measure at build) |
|---|---|---|---|---|---|
| Park | the seedling spot: stone ring, three seed pots, the plant at its three stages; a small leaf basket; a watering cup on a stone | 1.8 | 600 | 3 | room (178 of 210 meshes, 28,214 of 40,000 triangles) |
| Neighborhood | the sprig basket by a front gate, paper-leaf bunting between two roof edges, a sprig tuft or two at the lawn edge (decor, not finds) | 1.3 | 450 | 2 | room (402 of 450 meshes, 40,386 of 70,000 triangles) |
| Market Square | wooden planter boxes with green sprouts at four stall corners, a few paper leaves on the awning strings | 1.1 | 400 | 2 | room (145 of 280 meshes; 47,544 of 62,000 triangles; chunk 75.0 of 100 kB, the tightest of the three, so Market is built last) |

Total about **4.2 kB gz lazy, about 1,450 triangles, at most 3 draws a place**. Nothing in the Farm (mesh-tight, and the April egg is there), the Seaside, the Fairground, the Reef, the Moon or any clan territory. The winter rules hold (winter D19): one merged geometry or `InstancedMesh` per kind per place, hand-placed data, a seeded stream of its own, **no colliders**, no text, nothing she can bump into. Reduced motion holds the plant still and the bunting still; low tier drops the bunting and keeps the seedling as one flat-coloured set; bare tier shows nothing (as today's decor does). Pictures: `park-seedling.png`, `neighborhood.png`, `market.png`.

### D11. Settings
Recommend the "Holiday decorations" row gains one choice: **Automatic, Christmas, Hanukkah, Earth Day, Off** (`HOLIDAY_DECOR`, `settings.js:58`, a widened enum; `clampEnum` already clamps unknowns to `auto`, `:109`). It hides flair and decor, never the shelf or anything owned. A pick outside the window falls back to Automatic (the existing rule). If Spring Bloom, Summer Splash and the others have already widened the enum, this is one more entry.

### D12. Co-walk and accessibility
Recommend: as winter D7 and D22: the **host's clock decides the room's holiday**; decor and sprig finds come from the room seed so both devices see the same ones, a sprig picked up by either cat counts for both; the **seedling is each player's own save** (a guest sees the host's decor and waters their own, once a day). No flashing, nothing under 1 Hz moves fast; the sprig, seedling, pots and bunting read by **shape and not only colour** (the three seed pots differ in outline); VoiceOver names via `wear.<id>.name`; badge and strip `aria-hidden`, greeting real text; every find and the seedling reachable on pad and TV with no skill; no text on screen for the choice of seed.

### D13. Out of scope
Any message about the planet's condition, any "points" or ranking of tidiness, litter or rubbish as an object, recycling bins, a clean-up of the water, hemisphere detection, a moving date table, the Farm (the April egg is there and it is mesh-tight), the Treehouse and the Jungle (own seasons), any new world or place, any new sound beyond the existing find chime and one soft water sound, real-money items, any change to the monthly events or to Spring Bloom.

## Everything else

### D14. How it reuses the holiday machinery, and what is genuinely new
Reused unchanged: `holidayOn`, `shelfOpen`, `holidayYear`, `parseOverride` (they follow `HOLIDAY_IDS`), the shelf, `earnHolidayPiece` (generic over the id), `pickHoliday`, the flair chunk, Settings, `holidaydecor`'s binding and quality tiers, the find stream's numbers, `sanitizeHolidayFinds`'s count branch, Winter's two-door pattern. **New:** the `earthday` window branch; the `earthday` id in `SAVE_HOLIDAYS` and `KEY_RE`; the seedling sanitizer branch; four small meshes (three shop, one earned); one find look (`sprig`); a new decor module (Park, Neighborhood, Market); the seedling's daily-stage counter (the same idea as Spring's bed, a Park spot instead). **Shared with the other holidays:** the single `KEY_RE` widening, the `HOLIDAY_DECOR` enum, the `SAVE_FORMAT` step and the editions note; whoever lands second rebases onto the first.

### D15. Word sets (`src/wordset.js`)
Recommend every new string is a `clanphrases.js` entry (the four `wear.<id>.name`, the greeting, the find line "A sprig tucked back: 2 of 3", the seedling lines "The seedling had a drink: 2 of 3" and "Your seedling is sleeping until next April", the Settings label) **and** an everyday-set `PHRASES` entry (a set has every table; the structure test requires every id in a set, no fallback). Plain words in both; the Clan set may colour only the place line ("The camp is tidy and green" / "The street is tidy and green"), never an item name. Banned-word scan per D4.

### D16. Cost: start-up and lazy size
All code is lazy except catalog rows and phrases. Figures are **estimates from the two sister designs, not measured** (nothing is built); the build job measures with `npm run build && npm run headroom`.

| Part | Start-up (gz) | Lazy (gz) |
|---|---|---|
| `earthday` id, window branch, regex, settings enum | +0.1 kB | 0 |
| 4 catalog rows (**ids only**, names in the lazy chunk) | +0.3 kB | 0.3 kB |
| flair colours, badge, greeting | +0.05 kB | about 0.4 kB |
| 4 meshes | 0 | about 1.8 kB |
| decor (3 places, seedling, basket, bunting, planters) | 0 | about 4.2 kB |
| sprig find, seedling counter, kind lines | 0 | about 0.9 kB |
| **Total** | **about +0.45 kB** (under the 0.5 kB cap per job; with names in the start-up catalog it would be about +0.75 kB, as the sisters said, so the ids-only lever is the plan; the 720 kB ceiling is untouched at 625.93) | **about 7.6 kB**, inside the existing chunks, well under the 100 kB guard (Market's chunk, 75.0, is the one to watch) |

If the measured start-up is over 0.5 kB, the first lever is the same as the sisters': fewer words at start-up. Nothing in a budget table is raised, and `node scripts/recordstartup.mjs` is not run unless the growth is real, intended and under the ceiling.

### D17. `features/editions.json`
Recommend extending the `weather-time` row's note (`features/editions.json:79`) with "earth day (?holiday=earthday)" **and** a new row `{"id":"holiday-earthday","kind":"feature","desc":"Earth Day week (18 to 26 Apr): seedling in the Park, sprigs to tuck back, Seedling Pot","switches":["?holiday"],"default":"real calendar","status":{web, ios, android, board, family on; swift missing},"why":"..."}`. `test/editions.test.js` fails without the line. **Not added by this job** (it comes when the feature is built). Switch: `?holiday=earthday` pins it; `?holiday=off` turns every holiday off, as the other ids.

### D18. Tests
Window edges (17 Apr closed, 18 Apr open, 26 Apr open, 27 Apr closed, a leap year, the next year; shelf from 11 Apr); save sanitize and merge for the three keys and the seedling range; one stage per local day (the same day twice does nothing, a skipped day costs nothing, the window closing keeps the stage and next year starts fresh); either door gives the piece once (both doors do not give it twice); `SAVE_FORMAT` entry equals the previous one byte-for-byte plus nothing; shelf only in season but owned items stay; every piece fits the dressing room; the Park spot and sprig spots in bounds, off colliders, clear of the spawn and of the monthly spots; **flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; Settings `off` builds nothing; reduced-motion pass; word-set parity; banned-word scan; start-up at most +0.5 kB; budget rows for the three places re-measured. New rows go in the area's `*.contract.test.js` (`CLAUDE.md`), not a new test file.

## Pictures

Made from a copy of `tools/verify/verify-holiday-flair.html` as a throwaway `tools/verify/verify-earthday-mockups.html`, rendered with `scripts/record-page.mjs` into `tools/verify/earth-day/` (gitignored, not committed). **Flat sketches**, not renders: the real flair code cannot show `earthday` until the id exists, so the home pictures are a stand-in page (a header, the greeting, the dot strip, the badge) and the places are SVG sketches. Six: `home.png` and `phone.png` (D9), `park-seedling.png` (D7, D10; the three seed pots and the three stages), `neighborhood.png` and `market.png` (D10), `pieces.png` (D5, D6: the four worn pieces as flat icons).

## Build order (four finishable jobs, all behind the window and `?holiday=earthday`; each leaves the game releasable, a closed window builds nothing)

1. **E1: calendar, ids and save.** `earthday` in `HOLIDAY_IDS`, the window branch, `SAVE_HOLIDAYS` and `KEY_RE`, the seedling sanitizer branch, the `SAVE_FORMAT` step and its fixture entry, settings enum, `editions.json`, window and sanitize tests; no visible change. **Needs the owner's approval in principle first (D8).** Smallest, riskiest.
2. **E2: the shop and the Seedling Pot.** Four meshes, four rows, both word sets, dressing-room fit, a picture page for the owner, banned-word scan.
3. **E3: home flair and Settings.** Greeting, strip, badge, tint, Settings choice; reduced-motion, phone and TV pictures.
4. **E4: decor, sprigs and the seedling, then the release pass.** New decor module (Park first, then Neighborhood, Market last), the sprig finds, the seedling and its daily stage, co-walk credit, budget rows re-measured, flat-trace unchanged, reach test with no skills, iPad 7 smoke at the lowest rung, owner picture review. The biggest job (about weight 4); if it runs long, the builder splits it as E4a (Park and the seedling) and E4b (sprigs, Neighborhood, Market), still inside the four-job plan's shape.

## What the owner must decide
D2 the window (18 to 26 April, shelf from 11 April; no hemisphere answer needed); D4 and D7 "not a chore" (two doors, no counter, the seed choice made by walking to a pot, or dropping the choice); D5 the three shop pieces and prices (20, 25, 30); D6 a Seedling Pot on the back; D8 the save step (needs a yes in principle, best taken with the other holidays that still need their ids named); D10 the three places (Park, Neighborhood, Market). Everything else is a default.
