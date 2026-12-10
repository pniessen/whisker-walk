# Kwanzaa, seven nights of candles and colour (design)

Status: DESIGN ONLY, 2026-12-09. No code under `src/`, no test, no fixture changed. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`), the Valentine one and the Lunar New Year one: kind, nothing scary, no countdown pressure, no real money, no new place, built from what exists.

> **OWNER READ REQUIRED BEFORE ANY BUILD (D12).** Kwanzaa is a real cultural holiday, kept by many African American families and by others, and not by all of them in the same way. Every word, picture and object here needs the owner's read, and ideally the read of someone who keeps it, **before any of K1 to K5 is built**. Nothing should be built from this document alone. **Every fact about the holiday below is marked "verify": it is from the writer's general knowledge, and no source was opened.**

## Pictures

In `tools/verify/kwanzaa/` (`*.png` are gitignored; `node tools/verify/kwanzaa/render.mjs` redraws them). The VM that wrote this had **no browser**, so they come from a small software rasterizer: the two place pictures are the real Market and Old House geometry with **no textures, shadows or fog** (the Old House's textures are replaced by one wall and one floor colour), the other four are flat sketches. `mockups.html` is the browser version (a stand-in home with the real flair CSS, the same table in the real places); **it has never been opened**.

| File | Size | Judge |
|---|---|---|
| `home-desktop.png` | 1280x800 | the badge, the strip, the one greeting line |
| `home-phone.png` | 390x844 | the same on a phone: does the line wrap kindly |
| `market-desktop.png` | 1280x800 | the table: holder, mat, fruit, corn, cup; is it calm and respectful |
| `house-phone.png` | 390x844 | the same table indoors, on a phone |
| `nights-desktop.png` | 1280x800 | one more candle each night; the lighting order (D5, verify) |
| `things-phone.png` | 390x844 | the three shop pieces, the earned collar, the cup (table only), the finds |

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`; `:57-61` `holidayWindow` (christmas fixed, hanukkah a table); `:74-87` `parseOverride` (`&night=` is kept only for hanukkah, 1 to 8); `:141-150` `nightOf` (Hanukkah only, read by many places' festive dressing).
- Winter Lights runs 1 Dec to 6 Jan, so all of Kwanzaa is inside it. Christmas runs to 26 Dec, so they share **26 Dec**. Hanukkah by its table overlaps in 2027 (24 Dec to 1 Jan, all seven nights), 2030 (26 to 28 Dec) and 2035 (26 Dec to 1 Jan). `src/monthly.js:17-27` leaves December to Winter Lights; there is no monthly event to collide with.
- Decor: `src/world/holidaydecor.js` (`DECOR_PLACES`, `decorSet` returns `{christmas, hanukkah, night}`), one solid and one glow mesh a place, no colliders, a lazy chunk; spots in `holidayspots.js`.
- Walk: `src/game/walk.js:335` loads the decor only when the Settings choice matches `^(auto|christmas|hanukkah)$`; a new choice must be added there.
- Finds: `src/world/holidayfinds.js` (`HOLIDAY_FIND_KINDS`, `FINDS_A_WALK = 2`; `planHolidayFinds` names christmas and hanukkah).
- Wear and save: `src/foundwear/holidaywear.js`; **`SAVE_FORMAT` is 10** (10 is a Snowville story, merged into main as this was written); format 9 added harvest, spring, summer, valentine and masquerade ids ahead of their builds. **Kwanzaa is not among them** (D13).
- Flair: `src/ui/holidayflair.js` (`pickHoliday` honours only the literals `christmas` and `hanukkah`); `holidayDecor` list at `src/settings.js:58` and `src/ui/homesettingsview.js:63`.
- Budgets: start-up 625.93 kB gz (`test/fixtures/startup-kb.json`, ceiling 720, slack 0.5 kB).

## Decisions (each one line; answer yes or change it)

### D1. A fourth holiday id, not a layer of Winter Lights
Recommend **an id of its own, `kwanzaa`**, appended to `HOLIDAY_IDS`, sitting under the Winter Lights umbrella as Christmas and Hanukkah do. Reason: it is its own holiday, so it should have its own window, name, Settings choice, `?holiday=` switch and earned piece; a "night layer" of Winter Lights would make it a flavour of someone else's season. It **replaces nothing**: Winter Lights' strings, snow-stars and lit places carry on unchanged.

### D2. The window
Recommend a **fixed window, 26 December to 1 January inclusive** (verify), local clock, every year, no table: `{ from: at(y, 12, 26), to: at(y + 1, 1, 2) }`. It crosses New Year, which `holidayOn` and `holidayYear` already handle; the save year is the year of the 26th. Night n is the date 25 December + n (night 7 is 1 January), counted by the calendar date for the whole day, as Hanukkah's is.

### D3. The switch
Recommend **`?holiday=kwanzaa&night=1..7`** through `parseOverride` (a night is kept for hanukkah 1 to 8 and kwanzaa 1 to 7, otherwise dropped; no night means 1). `?holiday=off` already covers it. A **separate `kwanzaaNightOf`** rather than widening `nightOf`: about a dozen places read `nightOf` as "Hanukkah candles". The window is the only gate; no flag.

### D4. Beside Christmas and Hanukkah
Recommend **both show, nothing replaces anything**: each has its own object, at its own spot, at least 6 m apart (tested), and the two candle holders must never be confused (seven in red, black and green on a plain bar; nine lights in blue-silver). Home flair shows one, by the existing nearer-holiday rule, with Kwanzaa's own day taken as 26 December; the Menu header names both. A Settings choice of one hides the other's decor, as today.

### D5. What is on show
Recommend **one low table with**: a **seven-candle holder** (one black in the middle, three red on one side, three green on the other: verify), one more candle lit each night; a **woven mat**; a **bowl of fruit**; **ears of corn**; one plain **wooden cup**. Reason: a few real, quiet things read better than many. These are commonly described as the holder (*kinara*), mat (*mkeka*), crops (*mazao*), corn (*muhindi*) and unity cup (*kikombe cha umoja*) (all verify); the game **shows them and names none** unless the owner wants the names.
- **Lighting order:** black first (verify), then red and green in turn. **Which red and green comes next is told differently in different places (verify)**; the mock-ups go from the middle outwards. The build keeps the order as one frozen list, changed in one line after the owner's read.
- **Candles and the cat:** small steady glows (the glow mesh, not a real light, no flicker), **no collider, no perch, nothing knockable, no interaction**, so the cat cannot climb, burn on or tip them. The table stands by a wall or at the square's edge, off the walking line, so a cat does not pass through it (the mock-ups' positions are for the picture, not final).

### D6. Words about the seven principles
Recommend **show none by default**. If the owner approves them, the greeting may add tonight's one in plain words ("Tonight's idea: unity"), never as a lesson, task or reward. As commonly listed, all verify: 1 Umoja (unity), 2 Kujichagulia (self-determination), 3 Ujima (collective work and responsibility), 4 Ujamaa (cooperative economics), 5 Nia (purpose), 6 Kuumba (creativity), 7 Imani (faith).

### D7. What is for sale
Recommend **three pieces**, paws only (the game's points), the shelf open for the window and the week before (`shelfOpen`), reopening each year, kept for good once bought:

| id | Name | Slot | Paws |
|---|---|---|---|
| `wovenwrap` | Woven Wrap | neck | 25 |
| `cornbasket` | Harvest Basket | back | 30 |
| `wovenvest` | Woven Vest | body | 35 |

Reason: three is the least the brief allows. Handmade gifts and care about commercialism are often described as part of the holiday (verify), so a big shop would be wrong, and **the owner may prefer none at all** (the plan then drops three rows and nothing else changes). No flag worn as clothing, no imitation of kente or any named cloth (it has meanings of its own, verify), no costume.

### D8. The one earned piece
Recommend the **Seven-Bead Collar** (id `sevenbeads`, collar, earned, never sold, traded or in a code): seven small beads, black in the middle, three red, three green, under 120 triangles, no text. "Earned at Kwanzaa". Reason: it carries the colours without putting a ceremonial object on a cat; **the cup and the candle holder are never worn**.

### D9. The finds errand
Recommend **ears of corn and small fruit** (find kinds `corn` and `fruit`, `kwanzaa`), the same pipeline as the Christmas ornament: twinkle from 20 m, chime within 6 m, 15 m clear of spawn, no skill. In the Market and the Old House, from the spots already in `HOLIDAY_FIND_SPOTS`. One counts a walk, **three kept give the collar**, so three of the seven nights are enough; nothing is lost if missed. The walk's cap stays `FINDS_A_WALK = 2`, shared with Hanukkah or Christmas when they overlap (one each); the existing draws keep their order. Line: "For the table: 2 of 3". After the window: "Back again next Kwanzaa". Not on 1 January: any "last chance" wording.

### D10. Greeting, flair and both word sets
Recommend one line, **"Happy Kwanzaa! Tonight is night 4."**, **the same words in the family and everyday sets** (a real holiday gets no series word), each a phrase with an entry in both sets, brought by the lazy chunk where possible (`addPhrases`). A steady strip in red, gold and green; a small badge of the holder with tonight's candles (`aria-hidden`); a deep red to deep green menu header with white text above 4.5:1. The customary greeting *Habari gani* (verify) is **not used** unless the owner asks. Settings "Holiday decorations" gains **Kwanzaa**; `pickHoliday` is generalised to honour any listed id.

### D11. Reduced motion, low tiers, accessibility
Recommend **flames are steady** (no sway; the existing slow glow stops under reduced motion), nothing flashes, no new sound beyond the find chime. On the low rungs (`sparse`) the table keeps the holder, candles and mat and drops fruit and husk detail. The night reads by count and the greeting by real text, so nothing depends on colour alone.

### D12. Cultural care (this is the point of the design)
Recommend **the owner reads every string and picture first, and says who else reads it** (best: someone who keeps Kwanzaa). Their changes win over this document.
- **Never claim a custom is universal:** no "everyone does", no "on Kwanzaa you must"; the game decorates, it does not explain.
- **Not:** a replacement for Christmas or "the other Christmas"; a religious holiday (commonly described as cultural, verify); the words "African costume", "tribal", "ethnic", "exotic"; caricature, face paint, drums-and-masks scenery or invented "African" patterns; a claim about where anything comes from.
- **No history on screen** and no person named. It is commonly said to have been created in the United States in 1966 (verify); an owner who wants to read about its origins should do so before approving.
- **Banned in any child-visible string** (tested): `tribal, tribe, exotic, ethnic, costume, jungle, voodoo`, plus the winter list.
- **Allowed:** family, together, candle, light, night, corn, fruit, mat, cup, share, make, happy Kwanzaa.

### D13. The save: one more bump, needs the owner's yes
Recommend a **`SAVE_FORMAT` bump (the next number: 10 to 11 today)** inside job K5 only: `KEY_RE` and `SAVE_HOLIDAYS` take `kwanzaa<year>`, four new accessory ids, **no new top-level key** (the new key list equals the previous one byte for byte). By `docs/save-format.md` a new catalogue id is a bump. **This changes the saved-game shape, so K5 waits for the owner's approval in principle.** It was not in format 9, so it cannot ride on it. If another holiday still needs ids when K5 is built, widen once for both.

### D14. Co-walk
Recommend **no new wire**: worn pieces already sync, finds come from the room seed so both devices agree, a find either cat takes counts for both, and each child's shelf and pieces stay their own save. The night and the window follow whatever rule the Hanukkah decor follows when K4 is built (the winter spec says the host's clock; K4 checks the code does so and says what it found).

### D15. The editions line
Recommend one row, `holiday-kwanzaa`: `kind: "feature"`, desc "Kwanzaa: seven candles, a table in two places, corn and fruit to find, four things to wear (26 December to 1 January)", `switches: ["?holiday"]`, `default: "off outside the window"`, web, iOS, Android, Board and family `on`, Swift `missing` ("not built"; a guess the builder checks). It lands with K1.

## Where, and what it costs

**Two places** (the brief allows two or three): the **Market Square** and the **Old House parlour**. Not the Neighborhood window sills (taken by the Christmas tree and the menorah) and not the Fairground (tight on triangles in the earlier holiday designs). The decor lives in the lazy `holidaydecor` chunk, so the Market's and the house's own chunks do not grow.

| Part | Draws | Triangles | Lazy kB gz | Start-up kB gz |
|---|---|---|---|---|
| Table in the Market | +0 to 2 (joins the place's solid and glow meshes) | about 800 (the sketch table measures 784) | about 1.0, shared by both places | 0 |
| Table in the Old House | +0 to 2 (the parlour's pair) | about 800 | shared | 0 |
| Finds (corn, fruit), two places | as today's finds | under 150 each | about 0.4 | 0 |
| Four worn pieces | on the cat, one worn at a time per slot | under 120 each | about 1.0 | 0 |
| Flair, badge, greeting, words | 0 (DOM) | 0 | about 0.6 | 0 |
| Id, window, night, override, Settings choice (K1, K3) | 0 | 0 | 0 | about 0.15 |
| Four catalogue rows, names, key shape (K5) | 0 | 0 | 0 | about 0.35 |
| **Total** | **at most +2 a place** | **about 800 a place** | **about 3 kB** | **about 0.5, in two steps each under the 0.5 slack** |

All figures but the sketch's triangle count are estimates. The 720 kB start-up ceiling has about 97 kB to spare (622.6 kB measured by npm run headroom on this branch) and is untouched; everything drawn is lazy. If K5 goes over its 0.5 kB slack, the levers are: names in the lazy chunk, then fewer shop pieces (D7). Each place's budget row is re-measured, never raised.

## Build order (at most one builder job each, all behind the window and `?holiday=kwanzaa`)

1. **K1: calendar.** The id, the window, `kwanzaaNightOf`, the override's night, the editions row, window and override tests (25 Dec closed, 26 Dec open, 1 Jan open, 2 Jan closed, the year across New Year). No visible change, no save change.
2. **K2: the words. Blocked until the owner has read them.** The lines in both sets in the lazy chunk, the banned-word and parity tests.
3. **K3: home flair and Settings.** Greeting, strip, badge, header, `pickHoliday` generalised, the Settings choice in both lists and at `walk.js:335`; pictures on phone, desktop and TV.
4. **K4: the two tables.** `decorSet` gains `kwanzaa` and its night; the table in the Market and Old House, spots tested off colliders and 6 m from menorahs; reduced motion and low rungs; the frozen flat-trace fixtures byte-identical; pictures.
5. **K5: finds, pieces and the release pass. Waits for the owner's yes on the save bump (D13).** `corn` and `fruit` finds, the four pieces and meshes, `KEY_RE`, the `SAVE_FORMAT` bump, co-walk, the dressing room, picture review.

K1 to K4 leave the game releasable without K5: tables and greeting, nothing to earn or buy.

## Not in scope
A seven-principles activity or quiz, a feast or gift scene, drums or music, a shared candle-lighting action, a wearable cup or holder, a new place or world, trading, real money, any change to Winter Lights, Christmas or Hanukkah.

## What the owner must decide
(1) **Whether to do this at all, and who reads it** (D12). (2) **The shop: three pieces or none** (D7). (3) **The seven principles' names: none (default) or shown** (D6). (4) **The candle order** after a check (D5). (5) **The save bump** for K5 (D13). Everything else is a default.
