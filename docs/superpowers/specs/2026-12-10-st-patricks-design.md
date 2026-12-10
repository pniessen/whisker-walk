# St Patrick's Day as "Lucky Week": a green-and-clover week (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no save change. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash. Equal care with the other holidays: one earned keepsake, a small shelf, a quiet greeting, the same machinery.

Sister designs: Spring Bloom (`2026-12-09-spring-bloom-design.md`, the template and the neighbour: it covers 15 to 25 March), Friendship Day (`2026-12-09-valentine-design.md`), Lantern Season (`2026-12-09-lunar-new-year-design.md`), and the year view `2026-12-10-holiday-calendar-design.md` (called **the calendar** below). This spec fits into the calendar and does not change it.

Pictures (flat 2D mock-ups, not renders; HTML in git, `*.png` gitignored by `.gitignore:76`, named in the PR): `tools/verify/st-patricks/home.png` (header, greeting, strip, badge), `shelf.png` (the three shop pieces and the earned keepsake), `park.png` (the rainbow and green Park, colour and shader only).

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']` (the calendar's D7 order will append the others); `:16` `SHELF_LEAD_DAYS = 7`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive, `null` for an unknown id; `:80` `parseOverride` accepts any listed id, so `?holiday=stpatricks` works the moment the id is listed.
- `src/monthly.js:18`: `2027-03`, 1 to 31 March, **Park**, `look: 'clover'`, 5 finds, piece `clovercap` (head, `:33`). Behind `?monthly=1`, **default off**; rows exist for 2027 only; progress lives in the `monthly` save key.
- `src/foundwear/holidaywear.js`: `earned(...)` (`:20`) and `sold(...)` (`:23`) rows; `HOLIDAY_WEAR_HELD` (`:58`) holds the ids the save already knows (format 9); `:121` `SAVE_HOLIDAYS` and `:122` `KEY_RE` name the holidays a save key may use (`harvest`, `spring`, `summer`, `valentine`, `masquerade` besides the three live ones). `stpatricks` is **not** among them.
- `src/world/monthlyfinds.js`: a monthly find is drawn from a `LOOKS` shape (a few primitives, about 100 triangles) at hand-placed spots (`spotsOf`); the holiday finds use `src/world/holidayfinds.js` (`FINDS_A_WALK = 2`) and `holidayspots.js`.
- Budgets (`docs/beauty-backlog.md:111-129`, measured 2026-11-26; re-measure at build): Neighborhood has room (about 29.6k triangles left); **Park is triangle-tight** (28.2k of 40k, and `:165` says the last Park pass left it 17 triangles under its row with the most holiday decor on); Farm is **mesh-tight** (36 left); Seaside, Pines, Gorge, Fair, Greenhouse are tight too. Colour and shader passes are fine anywhere.
- Spring Bloom's Park decor (its D10, 600 triangles) already needs the Park row re-pinned. This spec adds **no triangles to the Park**, so it does not make that worse.

## Decisions (each one line; answer yes or change it)

### D1. What it is, and what it is called
Recommend a **secular week of luck and green**, id `stpatricks` (lowercase letters only: it passes `KEY_RE`, `?holiday=` and `clampEnum`), shown on screen as **"Lucky Week"** and never as a religious festival: green ribbons, clover, a rainbow, a little pot of gold coins as scenery, a hunt for three gold coins. Reason: the players are 11 and 9, and the day is a family day for some and a green-clothes day for others; a name that is about luck and green asks nothing of anyone. The saint is not named on screen. The owner may prefer the real name ("St Patrick's Day"): a one-line phrase change, nothing else moves.

### D2. What it never is (the culture-light rule)
Allow: clover, green ribbon, rainbow, a pot of gold coins as decor, shamrock-shaped leaves, rain that is only a mood. Ban, tested as a banned-word scan: the winter list (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) **plus** `drink, beer, pub, drunk, leprechaun, irish, paddy, luck of the irish, pinch, kiss me` in any string a child sees. No people, no costumes, no beard, red hair, hat-and-buckles figure, no accents or "begorra" speech, no cat in costume (the cat wears its own pieces only, never a "leprechaun hat": a tall hat with a buckle is the stereotype this rule exists to avoid). **Nothing is for green-only players**: a family that does not keep the day sees a green week with coins, and it never says "wear green or else". Palette: clover green, cream, gold, sky blue and the soft rainbow; no orange-white-green flag colours, no national symbols.

### D3. The window: 14 to 20 March, no table, shelf from 7 March
Recommend a **fixed window, 14 March to 20 March inclusive** (7 days: three either side of the 17th), local clock, every year: `{ from: at(y, 3, 14), to: at(y, 3, 21) }`. One more branch in `holidayWindow`, no moving-feast table. Shelf open from **7 March** (`SHELF_LEAD_DAYS`, the usual week before). Pinned by `?holiday=stpatricks`. Known limit, said plainly (as for the others): the device's calendar decides; a wrong clock only moves the window.

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `stpatricks` | 14 Mar | 21 Mar | 7 Mar | 7 days |

### D4. Clash check against the neighbours (2027 to 2030)
| Holiday | Its window | Overlap with 14 to 20 Mar | What happens | Recommendation |
|---|---|---|---|---|
| Friendship Day (`valentine`) | 11 to 17 Feb | none (24 days apart) | n/a | keep |
| Lantern Season (`lunar`) | eve to Lantern Festival; can run 22 Jan to **5 Mar** at the very latest (lunar D2) | none (the latest end is 5 Mar, 9 days before 14 Mar) | n/a | keep |
| **Spring Bloom** (`spring`) | **15 to 25 Mar**, shelf from 8 Mar | **15 to 20 Mar** (six of Lucky Week's seven days; Lucky Week's shelf week is wholly inside Spring's shelf) | both run; with the calendar's C0 own days (Spring 20 Mar, Lucky Week 17 Mar) the home shows Lucky Week on 14 to 18 Mar and Spring Bloom on 19 to 25 Mar, the Menu names the other | **keep both**; they must not share a find, a place's decor spot or a head piece (D5, D8) |
| **Holi** (no spec, no id, no branch; **(est.)** from the public calendar, each year to be verified when a spec exists) | about 22 Mar 2027, 11 Mar 2028, 1 Mar 2029, 20 Mar 2030 | 2030 only (a Holi window around 19 to 21 Mar would touch 19 to 20 Mar); 2027 sits one day after the window; 2028 ends before it opens | the calendar has no Holi row. If it is designed, it is a moving feast like Lunar: C0's own day decides the home | **not a problem today.** One note for the Holi spec: keep its colour decor out of the Market and the Neighborhood bunting rows in the weeks they overlap (D7); Lucky Week keeps its coins in the Neighborhood and the Market only |
| Cat Day, Summer, Harvest, Masquerade, Diwali, Kwanzaa, Winter Lights | June to January | none | n/a | keep |

Home flair needs C0 (the calendar's D1: every id gets an own day; here **17 March**). Without C0, `ownDay` (`src/ui/holidayflair.js:16-20`) falls through to Hanukkah's first night for any unknown id, and Spring (earlier start, 15 Mar) would beat Lucky Week on every shared day. So **this holiday's flair build is blocked on C0** (due 31 Jan 2027, before any of these), exactly as Friendship Day's is.

### D5. THE MARCH CLOVER MONTH: replace, extend, or stay distinct?
Recommend **stay distinct, with a firm division of what each owns, and no duplicated prize**:

| | March clover hunt (monthly, existing) | Lucky Week (this) |
|---|---|---|
| when | 1 to 31 March, only if `?monthly=1` | 14 to 20 March |
| where | Park only | Neighborhood and Market (the finds); Park gets colour only |
| errand | find five clovers | find three gold coins |
| piece | Lucky Clover Cap (**head**), earned | Little Rainbow (**back float**), earned; three small shop pieces |
| save | `monthly` key | `holidays.stpatricks<year>` and `holidayFinds.stpatricks<year>` |

Why not **replace** the clover month: the clover month is a whole-month, every-year-kind errand behind its own switch; shrinking it to a week removes a month's reason to return and edits an entry that is not ours. Why not **extend** it (reuse the `clover` look and the `monthly` key, ride on `monthly.js`): the holiday would inherit "default off" and the 2027-only table, so most families would never see Lucky Week, and the holiday flair, shelf and Settings row would be lost. The cost of staying distinct is small and managed: **no second clover prize** (Lucky Week sells and earns no clover hat, cap, crown or clover charm; its clover is scenery only), **no clover find** (a standing 3D clover to pick up would read as the Park's hunt, so Lucky Week's clover is ground colour and leaf-shaped patches, not a pickup), and **different places for the two errands** (Park vs Neighborhood and Market), so a child in the Park on 17 March sees clover patches and a rainbow and no second hunt. The one visible echo, "clovers" in the home greeting, is scenery wording, not an errand ("The clovers are out"). If `?monthly=1` is on, the child has two March things at once; with the calendar's shared 2-find walk cap (D6c) at most two of them are offered on one walk. **Owner decision** if they would rather fold the two into one (then the Park hunt becomes the week's errand and the three shop pieces move to the Park-less shelf), say so before any build.

### D6. Pieces: three shop, one earned (four in all)
Recommend **three shop pieces** (shelf 7 to 20 March, kept for good once bought) and **one earned keepsake**; ids lowercase and letters only, `sold(..., 'stpatricks', price, ...)` and `earned(..., 'stpatricks', bit, ...)` rows, each under 120 triangles, no text on any piece, in the 20 to 45 tiers:

| Id | On screen | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|---|
| `greenribbon` | Green Ribbon Scarf | neck | 25 | a soft clover-green ribbon tied in a bow, two tails | Candy Scarf, Blue Scarf (stripes, not a bow); Masquerade Bow (a bow tie, other colours, other week) |
| `luckycoin` | Lucky Coin Collar | collar | 25 | a green cord with one gold coin (plain, no pattern) | Jingle Collar (bells), Moon Lantern Collar |
| `coinpot` | Little Coin Pot | back | 30 | a small green clay pot on a strap, three gold coins on top | Gelt Pouch (a bag, Hanukkah); Apple Basket (Harvest) |
| `littlerainbow` | Little Rainbow | back (float) | 0, **earned** | a tiny soft rainbow arc that hovers behind the cat | Little Gold Star, Little Harvest Moon (they are the other floats, different shape and colour) |

Total shelf **80 paws** (the calendar's year total grows from 880 to 960; the calendar's section 5 conclusion, "a year of shelves costs less than a week of walking", holds). **No head piece, on purpose**: March already has the Lucky Clover Cap (monthly) and Spring Bloom's Blossom Crown and Sprout Sunhat, and a tall hat is the costume to avoid (D2). `coinpot` and `littlerainbow` are both `back`: a child wears one or the other, as Hanukkah's Gelt Pouch and Menorah Glow already do. Prices are shown in the shop like every holiday shelf: no discount, no countdown, "last chance" wording banned.

### D7. How the keepsake is earned: three gold coins, one rainbow
Recommend the existing **find-three** machinery (the Christmas ornaments' pipeline, `holidayfinds.js`), not a new counter: a new find kind **`coin`** (about 0.3 across, a flat gold disc with a green clover stamp, about 80 triangles; the existing twinkle-from-20-m and chime-within-6-m rules; never within 15 m of the spawn; no skill needed; on open ground off colliders). **Three hand-placed spots, in two places**: two in the **Neighborhood**, one in the **Market** (`holidayspots.js`; spots at least 8 m from every monthly spot, as the other holidays do). Nothing in the Park (the clover hunt's place, and triangle-tight), none in the Farm or Seaside. Progress is the existing counter, `holidayFinds.stpatricks<year>`, an integer 0 to 3 (`HOLIDAY_FINDS_NEEDED`), kept between walks; at most two coins are offered on one walk (`FINDS_A_WALK`, and the calendar's shared cap); a walk that finds some keeps them. Lines, all kind, nothing lost: "A little gold coin: 1 of 3", "2 of 3", and on the third "A rainbow! You found all three coins." which gives **Little Rainbow** (bit 0 of `holidays.stpatricks<year>`, kept forever, wearable all year). Outside the window: "Back again next Lucky Week" (winter D5). No timer, no "last chance". **Why a find and not a planted thing:** Spring Bloom already owns the tend-it-daily errand in the same week, so Lucky Week is the quick-find kind; two different shapes in one week, not two copies.

### D8. Decor spots per place (colour or shader only in the triangle-tight ones)
Everything is a lazy module of its own (**not** `holidaydecor.js`, which is at its line cap; `docs/file-splitting.md`), built only inside the window, one merged geometry or `InstancedMesh` per kind per place, hand-placed data, its own seeded stream, **no colliders**, no text, nothing the cat can bump into. The winter rules hold (winter D19).

| Place | What | Kind of change | Triangles | Draws | Why this place |
|---|---|---|---|---|---|
| **Neighborhood** | green ribbon bunting along two roof edges and a ribbon bow on four front doors; clover leaf patches in the front lawns (vertex colour on the existing ground); **the pot of gold** (a small green clay pot with gold coins, on a lawn beside the path, the one prop) | geometry (about 500) plus colour | about 500 | 2 | room for about 29.6k triangles; two of the three coin finds are here |
| **Park** (triangle-tight) | the **rainbow**: a soft band written into the sky's fragment shader, standing over the pond; the pond tinted a touch greener; a handful of clover patches and a gold glow where the rainbow lands, all ground vertex colour | **colour or shader only, 0 triangles, 0 meshes** | **0** | 0 | the Park is 17 triangles under its row; Spring Bloom already spends its Park budget; the sky and the ground colour are free |
| **Market** | green ribbon on the awnings and a ribbon string between two stalls (instanced, small); one gold coin find | small geometry (about 200) | about 200 | 1 | Market is at 75 of 100 kB (per the Harvest spec; re-measure); keep to one draw |
| Farm | nothing | n/a | n/a | n/a | mesh-tight (36 left) and has its own spring (ducklings) |
| Seaside, Pines, Gorge, Fair, Greenhouse, Woods | nothing | n/a | n/a | n/a | triangle- or mesh-tight (`beauty-backlog.md:111-129`); Lucky Week is a street week, as Friendship Day is |
| Snowville, the Old House | nothing | n/a | n/a | n/a | Snowville is a winter place; the House is an interior |

Total about **700 triangles, 3 draws**, about **2 kB gz lazy**, start-up 0 beyond ids and rows (D11). **Rainbow note for the builder:** if the sky dome has no usable seam for a band (the Treehouse's `sky.setSeason` colours are per-season, not per-feature), the fallback is a painted band in the **existing cloud layer's vertex colour**, still 0 new triangles; if neither is clean, the Park shows the green pond and clover patches only, and the rainbow appears in the Neighborhood sky (the Neighborhood can afford one arc mesh, about 60 triangles). The low tier drops the bunting and keeps the colour; the bare tier shows nothing (as today's decor does); reduced motion makes the rainbow static (it is static anyway: no flashing, no pulse, no fast change).

### D9. Greeting and home flair
Recommend one line in the existing slot: **"Happy Lucky Week! The clovers are out."** A strip of steady dots in clover green, cream and gold; one badge (a three-leaf clover with a gold centre: a shamrock shape is plain clover here, no saint's mark); a green-to-bronze menu header (`#1f6b3a` to `#8a6d0a`, white text; both ends checked above 4.5:1 at build). Picked by `pickHoliday` (`holidayflair.js:25`) once C0 gives the id its own day, **17 March**. The Settings choice gains `stpatricks` (D10). Picture: `home.png`.

### D10. Settings
The "Holiday decorations" row (`HOLIDAY_DECOR`, `settings.js:58`) gains one choice, **Lucky Week**, a widened enum that `clampEnum` already clamps. It hides the flair and the decor, never the shelf or anything owned. A pick outside the window falls back to Automatic (existing rule). The enum widening is one of the **shared** parts the calendar's C0 batches (the id, the enum, `pickHoliday`'s list).

### D11. Save: a new holiday id (NOT built here)
**This holiday needs a save step, and this design does not build it.** `stpatricks` is not in `SAVE_HOLIDAYS` or `KEY_RE` (`holidaywear.js:121-122`), so today a `holidays.stpatricks2027` key would be dropped by the sanitizer. A build needs, in **one** step:
1. `stpatricks` added to `SAVE_HOLIDAYS` and to `KEY_RE` (the sanitizer for `holidays` and `holidayFinds`; the count shape is the existing 0 to 3, so **no new branch**, unlike Spring Bloom's `stage*1000+day`), the regex stays anchored (`^(...)(20\d\d)$`).
2. Four catalogue ids in `HOLIDAY_WEAR_HELD` (`greenribbon`, `luckycoin`, `coinpot`, `littlerainbow`): a new catalogue id an older build would not know is **a save-format bump** (`docs/save-format.md`), so `SAVE_FORMAT` goes up by one (**9 to 10**, `src/saveformat.js:10`) with the new `test/fixtures/save-keys.json` entry equal to the previous one byte for byte (no top-level key added).
3. `SAVE_HOLIDAYS` is `[...HOLIDAY_IDS, ...]`: once `stpatricks` is in `HOLIDAY_IDS` it is listed twice, which is harmless; de-duplicate in the same line (the calendar's section 3).

**Recommendation: ride the calendar's one "format 10" PR** (section 3 there: Lunar, Diwali, Cat Day, Kwanzaa), so families' saves change once, aimed at **end of January 2027**, with `stpatricks` and its four ids added to that PR's list. The owner approved holiday save steps in principle on 2026-12-09; this one merges after HQ's review (full suite green, keys byte-for-byte). Nothing live: no SQL, no Supabase change, an older build ignores the keys and loses nothing. **Latest date** to have it in: before the first build that earns a piece (the Lucky Week S2 job, **before 6 March 2027**). If format 10 slips, a build that cannot save the piece must not ship (Friendship Day's rule).

### D12. Co-walk and accessibility
As winter D7 and D22: the **host's clock decides the room's holiday**; the coin count is **each player's own save**; the bunting, pot and rainbow are decor only. No flashing; every piece and coin reads by shape as well as colour (a green ribbon, a gold disc, a pot, an arc); VoiceOver names via `wear.<id>.name`; the badge and strip are `aria-hidden`, the greeting is real text. Reachable on pad and TV with no skill. Colour-blind check: the coin's clover stamp and the rainbow's four bands differ in lightness as well as hue.

### D13. Out of scope
The saint, any parade, any person or costume, a leprechaun, drinking, a "green or pinch" rule, a hat, a moving date, any new world or place, any new sound beyond the existing find chime, real-money items, a Holi design (a separate holiday, D4), and the March clover hunt itself (untouched).

## Everything else

### D14. How it reuses the holiday machinery, and what is genuinely new
Reused unchanged: `holidayOn`, `shelfOpen`, `holidayYear`, `parseOverride`, the shelf, `earnHolidayPiece` (generic over the id), `pickHoliday`, the flair chunk, Settings, the decor binding and quality tiers, the find pipeline. **New:** the `stpatricks` window branch; one `KEY_RE` and `SAVE_HOLIDAYS` entry plus four held rows (D11); four small meshes (three shop, one earned); one find kind `coin`; a decor module; the phrases.

### D15. Word sets (`src/wordset.js`)
Every new string is a `clanphrases.js` entry (the four `wear.<id>.name`, the greeting, the three coin lines, the Settings label) **and** an everyday-set `PHRASES` entry (the structure test requires both). Plain words in both sets; the Clan set may colour only the place line, never an item name. Banned-word scan per D2.

### D16. Cost
| Part | Start-up (gz) | Lazy (gz) |
|---|---|---|
| id, window branch, regex and settings enum | +0.1 kB | 0 |
| 4 catalogue rows with phrases | +0.6 kB (names move to the lazy chunk, ids only in the rows, if the measured figure is over the 0.5 kB cap) | 0 |
| flair colours, badge, greeting | +0.05 kB | about 0.4 kB |
| 4 meshes and the coin | 0 | about 1.8 kB |
| decor (three places) | 0 | about 2 kB |
| **Total** | **about +0.4 to 0.75 kB** (cap 0.5 kB per job; the 720 kB ceiling is untouched, `startup-kb.json` is the truth) | **about 4.2 kB** |

Re-measure at build (`npm run build && npm run headroom`); no budget row is raised.

### D17. `features/editions.json`
Extend the `weather-time` row's note with "lucky week (?holiday=stpatricks)" **and** add a row `holiday-stpatricks` (`kind: feature`, "Lucky Week (14 to 20 Mar): green decor, a rainbow, three gold coins to find, Little Rainbow", switch `?holiday`, default "real calendar", web, ios, android, board, family on; swift missing). `test/editions.test.js` fails without it.

### D18. Tests (for the build jobs)
Window edges (13 Mar closed, 14 Mar open, 20 Mar open, 21 Mar closed, a leap year, the next year; shelf from 7 Mar); save sanitize and merge with `stpatricks` keys and the existing 0 to 3 count; `SAVE_FORMAT` entry test; the shelf only in season, owned pieces stay; every piece fits the dressing room; coin spots in bounds, off colliders, 15 m from spawn, 8 m from the monthly spots, none in the Park; **no clover head piece and no clover find anywhere in the Lucky Week rows** (a row test, D5); the Park decor adds 0 triangles (the budget row is unchanged); Settings `off` builds nothing; reduced-motion; word-set parity; banned-word scan (D2); frozen flat-trace fixtures byte-identical; new rows go in the area's `*.contract.test.js` (CLAUDE.md), not a new test file.

## Where it sits in the calendar (the one-year page)
Row to add to the calendar's section 1 table: `stpatricks`, Lucky Week, designed (this spec), **14 to 20 Mar**, shelf 7 Mar, fixed, places Neighborhood, Market, Park (colour only), finds 3 gold coins, earned `littlerainbow` (back float) and 3 shop at **80 paws**. Section 2: no clash with `valentine` or `lunar`; the **Spring Bloom overlap** is 15 to 20 Mar (D4); Holi (no spec) only in 2030. Section 5 crowding: 15 to 20 Mar 2027 holds three things at once (Lucky Week, Spring Bloom, the March clover hunt if `?monthly=1` is on); the home shows one holiday, the walk offers at most two finds, and neither holiday says "last chance". Section 6 build order: **after Spring Bloom (S1 to S4) in the one-at-a-time line**, as **Lucky Week L1 to L4**, merge by **6 March 2027** (the day before its shelf opens), needing C0 and the format-10 PR first.

## Build order (four finishable jobs, all behind the window and `?holiday=stpatricks`; NOT started)
1. **L1: calendar, ids and save** (rides the calendar's format-10 PR): `stpatricks` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, `SAVE_HOLIDAYS`, held rows, `SAVE_FORMAT` and its fixture entry, settings enum, `editions.json`, tests; no visible change.
2. **L2: the shop and the keepsake**: four meshes, four rows, both word sets, dressing-room fit, a picture page.
3. **L3: home flair and Settings**: greeting, strip, badge, tint, Settings choice, phone and TV pictures.
4. **L4: decor, coins and the release pass**: the decor module (Neighborhood first, then Market, then the Park's colour and rainbow), the coin find, co-walk, budgets re-measured, flat-trace unchanged, owner picture review.

## OWNER READ REQUIRED BEFORE ANY BUILD
Nothing in this spec is built until the owner has read it. The owner decides, each with a recommendation:

| # | Decision | Recommendation |
|---|---|---|
| 1 | **The name on screen** (D1): "Lucky Week", or "St Patrick's Day" | **Lucky Week**: secular, asks nothing of any family; one phrase to change |
| 2 | **The idea and the culture-light rule** (D2): green ribbon, clover, a rainbow, a pot of gold as decor; no people, no costumes, **no leprechaun, no hat**, no drinking, no flag colours | yes; read the ban list yourself |
| 3 | **The window** (D3): 14 to 20 March, shelf from 7 March | yes; fixed, no table |
| 4 | **The Spring Bloom overlap** (D4): both run, home shows Lucky Week 14 to 18 Mar and Spring Bloom from 19 Mar | yes, with C0; blocked until C0 |
| 5 | **The March clover month** (D5): stays as it is, distinct places and prizes, no second clover prize | **distinct** (not replace, not extend) |
| 6 | **The four pieces and prices** (D6): Green Ribbon Scarf 25, Lucky Coin Collar 25, Little Coin Pot 30, earned Little Rainbow; no head piece | yes |
| 7 | **The errand** (D7): three gold coins in the Neighborhood and Market, a rainbow at the end | yes |
| 8 | **The places** (D8): Neighborhood and Market built, Park colour and shader only, nothing elsewhere | yes |
| 9 | **The save step** (D11): `stpatricks` joins `SAVE_HOLIDAYS`/`KEY_RE`, four held ids, `SAVE_FORMAT` 9 to 10, inside the calendar's one format-10 PR (end of January 2027) | yes, **in principle** (it is a changed save format: the owner approves before it merges) |

Everything else (colours, line wording, spot coordinates, the shelf order) is a default.
