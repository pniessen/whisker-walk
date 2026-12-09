# Moonlit Masquerade, a gentle costume-and-lantern week (design)

Status: DESIGN ONLY, 2026-12-09. No code, no test, no save change in this pull request. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

This is the one calendar moment the holiday designs leave open. Harvest Moon says "It is **not Halloween**" (`docs/superpowers/specs/2026-12-09-harvest-moon-design.md:21`, D1) and lists "Halloween as such" out of scope (`:111`, D17); its ban list forbids carved pumpkins, witches and "trick-or-treat or any tricks" (`:48`, D4). This document is where the question gets its own answer: **a week of costumes and glowing lanterns, with the frights taken out and nothing sold or eaten**. Winter, Christmas and Hanukkah exist in code (`src/holidays.js:15`); Harvest Moon, Spring Bloom and Summer Splash are designed (`2026-12-09-harvest-moon-design.md`, `2026-12-09-spring-bloom-design.md`, `2026-12-09-summer-splash-design.md`); New Year and Valentine's are queued and had **not landed** when this was written, so this spec promises only the shared parts in D14.

Sister specs fix the order and numbering (decisions `D1` onward, a one-line recommendation and its reason each). "Lantern Night" is Snowville's and is not used here.

Pictures: `tools/verify/masquerade-mockups/{home,round,parade}.html`, rendered to `.png` beside them (pictures are gitignored by `.gitignore:76`; the HTML is committed; paths named in the PR). They are **flat 2D mock-ups**, not 3D renders.

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive; `:80` `parseOverride`, whose `:85` accepts any id in the list, so `?holiday=masquerade` works the moment the id is listed; `:102` `holidayOn` (scans last, this and next year, `:108`); `:16` `SHELF_LEAD_DAYS = 7`; `:117` `shelfOpen`. The clock is the device's local calendar (`:3` to `:6`).
- Wear: `src/foundwear/holidaywear.js:21` `earned(...)`, `:24` `sold(...)`, `:26` `HOLIDAY_WEAR`, `:73` `HOLIDAY_MASK` (0xff), `:76` `KEY_RE` (names the ids), `:119` `HOLIDAY_FINDS_NEEDED = 3`, `:125` `sanitizeHolidayFinds`, `:146` `mergeHolidayFinds`. `src/foundwear/holidayapi.js:16` `earnHolidayPiece(holiday, bit)` is generic over the id.
- Decor and finds: `src/world/holidaydecor.js:39` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville), `:41` `decorSet` (reads `activeHolidays`); `src/world/holidayspots.js:15` `NEIGHBORHOOD.doors` (**eight hand-placed door spots**, `[-12,-30] .. [12,30]`, `doorY 1.3`) and `:22` (the Park's fountain at `(0, 20)`; **the Park has no bandstand**, so the Harvest spec's "lantern string along the bandstand" (`2026-12-09-harvest-moon-design.md:83`) needs the fountain instead; noted for that builder); `src/world/holidayfinds.js:23` to `:34` (`HOLIDAY_FIND_KINDS`, `FINDS_A_WALK`, `PICKUP`, `TWINKLE_RANGE`, `CHIME_RANGE`, `SPAWN_CLEAR`, `WALK_KEY`, the per-walk log).
- Flair: `src/ui/holidayflair.js:8` to `:10` (the nearer-holiday rule: "On the days two holidays overlap the home shows the NEARER one ... and the Menu header says both"), `:14` `ownDay` (today only Christmas Day and Hanukkah's first night), `:25` `pickHoliday`. Lazy: `src/ui/homebase.js:287` to `:292`. Settings `holidayDecor` = `auto | christmas | hanukkah | off` (`src/settings.js:44`, `:58`, `:109`, `:159`).
- Wardrobe: slots include `face` (`src/progcatalogue.js:293` Round Glasses, `:306` Fancy Monocle), and a **Wizard Hat** already exists at 35 paws (`:305`). `src/redeemcodes.js:6` and `docs/superpowers/specs/2026-10-25-whisker-walk-redeem-codes-design.md:81` carry a private label "Halloween 2026" with the `wizard` accessory: the owner has already given the family a Halloween-flavoured hat once, by code. This design does not touch redeem codes.
- Monthly events (`src/monthly.js`) overlap the same weeks: **October** `pumpkin` in the **Farm** giving the **Pumpkin Hat** (`:26`, `:43`), **November** `leaf` in the **Park** giving the **Leaf Scarf**. Harvest Moon (22 Sep to 15 Nov, `2026-12-09-harvest-moon-design.md:30`) **contains** the whole week proposed here.
- The Treehouse is in its autumn season from day 243 (`src/world/treehouseseason.js:10` `STARTS`, `:37` `seasonWeights`); this design does not touch it.
- Save: `docs/save-format.md:7` (`SAVE_FORMAT` 8 today, `src/saveformat.js:10`), `:18` (a new catalogue id is a bump), `:53` (the format-8 entry). The seasonal-keepsake idea is `docs/research/2026-12-08-world-pack-ideas.md:301` (row 1, "the cleanest come-back hook", ranked 2 at `:319`).
- Editions: `features/editions.json:74` `weather-time` (`?holiday`, setting `holidayDecor`).

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Moonlit Masquerade**: a costume-and-lantern week with three parts only: a **dress-up** (a few costume pieces and one earned mask), **glowing smiling pumpkin lanterns** at dusk, and a **door round** where the cat knocks at neighbours' doors and is handed a small keepsake picture (a sticker or a tiny toy), never food. No scares, no gore, no darkness that hides things, no tricks: only treats, and the treats are not sweets. It is the gentle cousin of Halloween, written so a nine-year-old and an eleven-year-old both read it as dress-up, not as a fright. Reason: it answers the family's real October question once, kindly, in one place, instead of leaving it to be done piecemeal in Harvest Moon's ban list.

### D2. The window, fixed, local clock, every year
Recommend a **fixed calendar window, 28 October to 3 November inclusive** (`from` 28 Oct local midnight, `to` 4 Nov exclusive), shelf open from **21 October** (the usual 7 days of lead, `src/holidays.js:16`). Seven days, 31 October in the middle, and a weekend always inside it (a seven-day window cannot miss one).

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `masquerade` | 28 Oct | 4 Nov | 21 Oct | 7 days |

Nothing moves, so there is **no table** (unlike Hanukkah, `src/holidays.js:26`); it recurs every year with no code change (`holidayOn` scans three years, `:108`). Code: one branch in `holidayWindow`: `if (id === 'masquerade') return { from: at(y, 10, 28), to: at(y, 11, 4) };`. Local device clock, so a wrong clock only moves the window (`:3` to `:6`). **Southern hemisphere:** 31 October is the same date there, so the week still lands on the real night; unlike the season holidays it needs no hemisphere note. The escape is `?holiday=masquerade`. The shelf week (21 to 27 Oct) falls inside Harvest Moon, which is fine (shelves are per holiday).

### D3. A fifth id, or a variant of harvest? Recommend: its own id `masquerade`
Recommend a **separate id**, not a "Halloween variant" of `harvest`. Reasons, in order:
1. **The windows overlap by design, and a variant would break Harvest's own rules.** Harvest forbids carved or faced pumpkins, witches, any "trick", and dim or dark lighting (`2026-12-09-harvest-moon-design.md:48`, D4); this week needs one smiling lantern pumpkin and dusk glow. Folding it in means rewriting Harvest's ban list and its tests for one week.
2. **A separate id gives it its own save key, shelf, greeting, flair and opt-out** with no new code shape: `holidays.masquerade<year>` (D8), `shelfOpen('masquerade')`, `pickHoliday`, `holidayDecor` all follow `HOLIDAY_IDS`.
3. **Harvest's `off` and the family's opt-out stay independent**: a family who keeps the harvest and not this week (D12) simply turns this one off.
4. Cost is small: one window branch, one regex alternative, one enum value (D14).

So the id list becomes `winter, christmas, hanukkah, harvest, spring, summer, newyear, valentine, masquerade` once all land (the brief's "fifth" is whichever number it lands at; the order in the list is not a rank).

### D4. When Harvest Moon and Masquerade are both open (28 Oct to 3 Nov)
This is the one real conflict, and Harvest's spec says its windows "never overlap Winter Lights, Christmas or Hanukkah" (`:72`) without knowing this one. Recommend the rule **a short named week outranks a long season**:
- **Home flair** (`src/ui/holidayflair.js:25`): `pickHoliday` shows `masquerade`. Today the tiebreak is "the nearer own day" (`:14`, `ownDay` knows only Christmas and Hanukkah), so the build adds `ownDay('masquerade') = 31 Oct` and `ownDay('harvest') = 1 Nov` (a placeholder; any date works because Harvest is 55 days long), and the nearer rule then picks Masquerade for all seven days. The Menu header says both, Masquerade first (`:9`, existing behaviour).
- **Decor** (`holidaydecor.js:41`, `decorSet`): Masquerade's Neighborhood and Park decor **replaces** Harvest's in those two places for the seven days (never both at once: a faced pumpkin must not stand beside a wheat sheaf that Harvest's ban list governs). **Farm** keeps its Harvest decor (Masquerade does not decorate the Farm; the October pumpkin hunt lives there).
- **Errands:** the door round (D7) and Harvest's lantern finds (`2026-12-09-harvest-moon-design.md:69`) are separate counters and can both run.
- **Monthly events** (October pumpkin, Farm; November leaf, Park) are untouched and separate (`src/monthly.js:26`).

### D5. Who it is for, and what it never is (ban list)
Recommend an **allow list and a ban list**, written into the build and tested as banned-word and banned-shape scans:
- **Allowed:** masks (eye masks on a stick or ribbon, decorated with feathers and stars), capes, plumes, paper stars and moons, ribbons, bunting, glowing pumpkin lanterns with a **round-eyed smile** (curved mouth, no teeth), warm window light, soft dusk, doors with a lantern and a basket of keepsakes, a small crescent moon, paper boats and wooden toys as keepsakes.
- **Banned:** any ghost, skeleton, bat, spider, web, cobweb, grave, tombstone, cauldron, zombie, monster, blood, gore, **any pointed (triangle) glaring eye or toothy mouth** on a pumpkin, fog that hides things, flicker, dim "spooky" light, jump or sudden sound, a figure that lurks, **candy or any food** (the keepsakes are not sweets), and any "trick" (nothing ever happens to the cat or the player for not having something).
- Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight, per `2026-12-09-harvest-moon-design.md:48`) **plus** `ghost, bat, spider, web, skeleton, zombie, monster, blood, witch, spooky, boo, creepy, candy, sweets, trick`. In-game the round is called the **Knock-Knock Round**; "trick or treat" never appears on screen (it is the family's word for it, not the game's). The owner may restore the phrase; it is a one-line change in the word sets.
- **The witch-hat collar the brief mentions is left out on purpose**: a Wizard Hat already exists at 35 paws (`src/progcatalogue.js:305`), and a pointed witch hat is the one costume that reads as a scary figure rather than dress-up. The earned keepsake is a mask (D6).
- Palette: plum, deep blue, silver, soft gold and a warm pumpkin orange **with cream and gold, never with black**. Reason: the daughter is 11 and the son 9; the week must read as a masked ball, not a fright night.

## Pieces

### D6. Shop items, and the one earned mask
Recommend **five shop items** on the Masquerade shelf (21 Oct to 3 Nov), kept for good once bought, prices inside the 20 to 45 tiers and none over 35 (as the winter spec D16):

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Parade Plume Hat | head | 30 | a soft plum hat, one tall cream plume, a silver band | Wizard Hat (`progcatalogue.js:305`), Pumpkin Hat (a pumpkin) |
| Masquerade Bow | neck | 25 | a plum silk bow with two silver tails | Leaf Scarf (leaves) |
| Smiley Lantern Collar | collar | 25 | a leather band with one small glowing pumpkin lantern, a round-eyed smile, steady glow | Firefly Lantern (a firefly jar) |
| Starry Cape | back | 30 | a short deep-blue cape with a gold star clasp | Acorn Satchel, Kite Tail |
| Dress-up Coat | body | 35 | a plum coat with silver buttons and a cream cuff | nothing (the only body piece of the week) |

Ids (proposed; the build greps for clashes first): `plumehat`, `masqbow`, `smileylantern`, `starrycape`, `dressupcoat`. All go into `HOLIDAY_WEAR` with `season: 'masquerade'` (`sold(...)`, `holidaywear.js:24`). Under 120 triangles each, no text on any piece. No discounts, no bundles, no "last chance" wording.

**The earned keepsake: the Masquerade Mask** (`face` slot, `prize: true`, price 0, never sold or traded): an eye mask with a gold edge, two small cream feathers and one silver star, on a ribbon that stays out of the cat's eyes. `earned('masquerademask', 'face', '🎭', 'masquerade', 0, ...)`, **bit 0** of `holidays.masquerade<year>`. It is earned by finishing the Knock-Knock Round (D7), kept for ever and wearable all year. The `face` slot is the same one glasses use (`progcatalogue.js:293`), so it needs no rig code and it will not fit with glasses at once: that is the wardrobe's existing rule for a slot.

### D7. The Knock-Knock Round (the errand): five doors, five keepsakes
Recommend a **round of five of the eight Neighborhood door spots** (`holidayspots.js:15`), chosen at build as a loop along both streets, each marked at dusk and by day by a lantern pumpkin on the step. She walks up (pick-up radius `PICKUP.r = 1.0`, `holidayfinds.js:26`, copied not imported and held by the existing equality test), a soft chime (`CHIME_RANGE`, `:28`), and a small **keepsake card** opens: a picture of a sticker or tiny toy with its name (a gold star sticker, a paper boat, a wooden bird, a button badge, a ribbon bookmark, one per door, five of the same set every year). **Nothing to eat, nothing to buy, no paws, no timer, nothing lost if missed.** Five doors give the mask.
- **Per walk, not saved door by door:** the round resets each walk (the same one-per-walk idea as `WALK_KEY`, `holidayfinds.js:33`, with a key of its own, `masquerade-round`). Finishing a round **in one walk** earns the mask. Reason: it keeps the save to the one bit (D8), it is a natural "round", and a child who stops halfway just starts again; no punishment.
- The keepsake cards are **pictures only** (small inline SVG, a few hundred bytes each, in the lazy chunk). They are not inventory. If the owner wants a **sticker book kept for good** (the doors remembered across walks, the cards shown in the Journal), that is Option B in D8.
- Doors stand only inside the window; the lanterns on the steps are decor (D9). A visited door's lantern turns **gold** (a steady colour change, no flash).
- Co-walk: the host's clock decides the round (D13); either cat knocking counts for both.
- No NPC figure is added. The "neighbour" is a door, a lantern and a basket on the step. Reason: no new character to review for gentleness, and no people-rig cost; a friendly hand reaching out of a door was rejected as the one frame that could startle.

### D8. The save: not "none"; two additive entries, and one shared bump
Recommend, plainly: **one additive entry in a record that already exists, plus the shared catalogue bump. No new top-level key.**
- `holidays.masquerade<year>`: a bitmask, **bit 0 = the Masquerade Mask, value 1**, range 1 to 255 (`HOLIDAY_MASK`, `holidaywear.js:73`). Widens `KEY_RE` (`holidaywear.js:76`) to name `masquerade`. Merge is the existing bit union (`mergeHolidays`). A new year is a new key (the same shape as `christmas<year>`).
- The six new accessory ids (five shop, one earned) are **catalogue ids an older build would not know**, so under `docs/save-format.md:18` the build job **bumps `SAVE_FORMAT`** by one, its `test/fixtures/save-keys.json` entry copied from the previous one byte-for-byte (no key added), exactly like format 8's monthly ids (`docs/save-format.md:53`). An older build drops the ids when it re-saves a LOCAL save and the format gate stops it writing over a newer cloud save (`docs/save-format.md`, "What the number does").
- **Per `CLAUDE.md` ("Pull requests and merging", item 1) this is a save-format change: the owner approves it in principle before it merges.** It should be **taken once with Harvest Moon, Spring Bloom, Summer Splash, New Year and Valentine's** (one `KEY_RE` widening, one bump); whichever job lands second only adds its alternative to the regex (the other designs say the same: `2026-12-09-spring-bloom-design.md` D8, `2026-12-09-summer-splash-design.md:76`). Nothing live: no SQL, no Supabase change; the cloud already carries the save object.
- **Option B (a kept sticker book), only if the owner wants it:** `holidayFinds.masquerade<year>` as a **five-bit door mask, value 1 to 31** (one bit per door visited this year; the mask is earned when all five bits are set). It is a changed sanitizer shape (`sanitizeHolidayFinds` clamps every non-winter count to `HOLIDAY_FINDS_NEEDED = 3`, `holidaywear.js:119` and `:125`, so it needs one `masquerade` branch) and its merge is a bit **union**, not the "larger count" rule at `:146`. Not recommended for the first year: it adds a sanitizer branch for a picture the child sees once.
- Settings (D12) add one boolean to the settings object (`settings.js:97` style); an older build ignores the unknown key.

### D9. Where the decor goes, and what it costs
Recommend **two places only**, cheapest and roomiest first, **merged or instanced, one draw per kind**:

| Place | What | gz kB (lazy) | Triangles | Draws | Headroom now (Harvest spec `:81` to `:83`) |
|---|---|---|---|---|---|
| Neighborhood | a lantern pumpkin on each of the five round doors' steps (instanced), a short string of paper stars across the street, a banner on one roof | 1.5 | 700 | 3 | 29,600 triangles, 48 meshes |
| Park | a lantern-lit **parade path** from the gate to the **fountain** (`holidayspots.js:22`): eight lantern posts, a ring of paper stars round the fountain rim, two bunting runs | 1.7 | 650 | 3 | 11,786 triangles, 32 meshes |

Total about **3.2 kB gz lazy, about 1,350 triangles, at most 3 draws added in any place**. Nothing in the Farm (mesh-tight, and the October pumpkin hunt's place), the Treehouse, the Market, or any triangle-tight place. The winter rules hold (`2026-11-27-holiday-merch-design.md` D19): one merged geometry or InstancedMesh per kind per place, hand-placed data beside `holidayspots.js`, a seeded stream of its own, **no colliders**, no text, a closed window builds nothing (cost zero outside the week), each area's budget row re-measured and never raised. Added to `DECOR_PLACES`-style binding as a second set beside `christmas` / `hanukkah` in `decorSet` (`holidaydecor.js:33`, `:41`). Pictures: `parade.png` and `round.png`.

### D10. Lanterns and the dark, done kindly
Recommend: the lanterns **glow at the game's own dusk and night** and are pale by day (the clock decides the sky; this holiday never forces night, as Harvest's moon does not, `2026-12-09-harvest-moon-design.md:88`). Glow is one additive halo sprite per instanced kind (not a light per pumpkin), **steady**, never flicker; the Park path lights are evenly spaced so there is no dark gap between two posts. Reduced motion: nothing animates anyway (steady glow), and the stars do not sway. Low quality rung: halos become a flat tint; `bare`: decor off, as today's decor does on the lowest rung. A `?night` pin (`features/editions.json:74`) shows it for pictures and tests.

### D11. Respect rules
Recommend: every pumpkin smiles (a curve, round eyes, no teeth); nothing sudden, no sound beyond the existing find chime; no figure at a door; a visited door never "closes on" her; the cat can always walk away from a door; nothing is lost for skipping the round or the whole week. The owner's picture review of the shipped decor is the gate (as winter D18).

## Everything else

### D12. Settings and the opt-out for families who do not keep it
Recommend two layers, both already half-built:
1. **The existing "Holiday decorations" row** (`settings.js:44`) gains the choice `masquerade` (`HOLIDAY_DECOR` at `:58` widened; `clampEnum` at `:109` and `:159` already clamps unknown values to `auto`). **Off** already hides every holiday's flair and decor and builds nothing.
2. **A new On/Off row, "Costume week (Moonlit Masquerade)", default On, stored as `costumeWeek`.** When Off: no home flair, no decor, no doors, no greeting for this week; **the shelf is still reachable and owned pieces stay**, nothing is forced. This is the specific opt-out for a family who keep other holidays but not this one (the question the owner is likeliest to be asked), without turning every holiday off.
Nothing pops up unasked in either case: the first sight of the week is the home greeting line, not a card.

### D13. Co-walk
Recommend as winter D7 and D22: the host's clock decides the room's holiday, decor and the five doors come from the room seed so both devices see the same ones, a door knocked by either cat counts for both, each player's shelf and owned pieces are their own save. A guest outside the window sees the host's decor and keeps what they earn.

### D14. How it reuses `src/holidays.js` and the wardrobe's holiday pieces, and what is genuinely new
- **Reused unchanged:** `holidayOn`, `shelfOpen`, `holidayYear`, `parseOverride`, `activeHolidays` (they follow `HOLIDAY_IDS`, `src/holidays.js:85`, `:102`, `:117`), `earnHolidayPiece` (`holidayapi.js:16`), `HOLIDAY_WEAR` and the `sold(...)` / `earned(...)` helpers (`holidaywear.js:21`, `:24`), `HOLIDAY_CATALOG` (the shop and the prize flag), the dressing-room fit test pattern, `pickHoliday`, the lazy flair chunk (`homebase.js:287`), `decorSet`, the pick-up and chime constants (`holidayfinds.js:26` to `:34`).
- **Small additions to shared files:** `masquerade` in `HOLIDAY_IDS`; one `holidayWindow` branch; one `KEY_RE` alternative; `ownDay` for the nearer-holiday rule (`holidayflair.js:14`); the `HOLIDAY_DECOR` value and one settings boolean; `masquerade` in `pickHoliday`'s id lists; one `editions.json` row (D17).
- **Genuinely new:** (1) the **Knock-Knock Round** (five fixed doors, a per-walk counter, five keepsake cards; it is not a `HOLIDAY_FIND_KINDS` kind because the doors are fixed and counted in order, not scattered twice a walk); (2) the **smiling lantern pumpkin** (one small mesh, instanced); (3) the **mask** face mesh and five costume meshes; (4) the **parade-path decor** in the Park; (5) the ban list's pumpkin rule (a smile is allowed here, a face is not in Harvest).
- **Shared with the sister designs (agree once, whoever lands first):** the single `KEY_RE` widening, the `SAVE_FORMAT` bump, the `HOLIDAY_DECOR` enum, `HOLIDAY_IDS`, the `editions.json` note, and **Harvest's overlap line** (D4 here).

### D15. Word sets (`src/wordset.js`)
Recommend: every Masquerade name and line is a `clanphrases.js` entry (`wear.<id>.name` for the six pieces, the greeting, the five keepsake names, the round lines, the Settings labels) **and** an everyday-set `PHRASES` entry; `src/wordset.js:1` to `:20` says a set has every table and may carry `PHRASES`, and the existing structure test runs (no fallback). Plain words in both sets (a costume week is not a series word). The Clan set may colour only the place line ("The camp is lit for the masked night" / "The street is lit for the masked night"), never an item name. Lines: greeting **"Happy Moonlit Masquerade! The lanterns are glowing."**; the round "Knock-knock: 2 of 5"; the finish "A mask for the parade!"; "Back again next year" after the window. Banned-word scan per D5.

### D16. Accessibility
Recommend: no flashing; lights steady; every piece readable by shape as well as colour (a mask is a mask, a lantern a box with a smile); text at the existing reading size; the door round reachable on **pad and TV** and with no skill (flat ground, no jumping); VoiceOver names through `wear.<id>.name`; badge and strip `aria-hidden`, greeting real text; the menu header (plum to gold, `#4a2a6a` to `#c98a1c`) keeps white text above 4.5:1 (measured at build).

### D17. Switch, edition line, tests
Recommend the **`?holiday=masquerade`** pin (D2) and a **new line in `features/editions.json`** (`test/editions.test.js` fails without it): extend the `weather-time` row's note at `:74` with "Moonlit Masquerade (`?holiday=masquerade`)" **and** add `{"id":"holiday-masquerade","kind":"feature","desc":"Moonlit Masquerade week (28 Oct to 3 Nov): costume pieces, lantern decor, Knock-Knock Round, Masquerade Mask","switches":["?holiday"],"default":"real calendar","settings":["holidayDecor","costumeWeek"],"status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not built"}`. The build is behind the window itself (nothing shows outside 21 Oct to 3 Nov except the owner's pin). Tests, as rows in the area's `*.contract.test.js` where an area has one (CLAUDE.md), not new files where avoidable: window edges (27 Oct closed, 28 Oct open, 3 Nov open, 4 Nov closed, the next year, a leap year, shelf from 21 Oct); the overlap rule (Masquerade wins the home and the Neighborhood and Park decor, Farm keeps Harvest, Menu names both); save sanitize and merge with `masquerade` keys; the `SAVE_FORMAT` entry test; shelf only in season but owned items stay; every piece fits the dressing room; the five doors in bounds, off colliders, clear of spawn, and not on the monthly spots; the round's per-walk counter; flat-trace fixtures byte-identical; `costumeWeek` off builds nothing; reduced-motion pass; word-set parity; banned-word and banned-shape scan; pad and TV reach; co-walk.

## Cost against the 720 kB start-up ceiling

All code and data is **lazy** (the existing `holiday`, `holidayflair` and `holidaydecor` chunks); start-up grows only by catalog rows and phrase entries, the way the first holidays did. Start-up now: `test/fixtures/startup-kb.json` (re-read at build; Harvest quotes 665.7 kB, Spring 625.93; the ceiling is 720 and is not for raising).

| Part | Start-up (gz) | Lazy (gz) | Triangles | Draws |
|---|---|---|---|---|
| id, window branch, regex, settings enum and boolean | +0.1 kB | none | 0 | 0 |
| 6 catalog rows and their phrase entries (both sets) | +0.8 kB | none | 0 | 0 |
| 6 meshes (hat, bow, collar, cape, coat, mask) | 0 | about 2.6 kB | under 120 each, on the cat only | 0 |
| flair (strip, badge, tint, greeting) | +0.1 kB | about 0.6 kB | 0 | 0 |
| decor in 2 places | 0 | about 3.2 kB | about 1,350 | 3 per place |
| the round (5 doors, counter, 5 keepsake cards) | 0 | about 1.2 kB | about 60 | 1 |
| **Total** | **about +1.0 kB** (over three jobs, each under 0.5 kB) | **about 7.6 kB**, inside chunks well under the 100 kB guard | | |

The first lever if a job overshoots 0.5 kB: move the six names to the lazy chunk with catalog rows holding ids only (the lever the holiday plan names). Row H9 of `docs/superpowers/plans/2026-11-27-holiday-merch.md` allowed +1.5 kB for the later wave as a whole; **Harvest alone plans +1.4 kB and Spring +0.75 kB (their D16 tables), which is already over it**, so this design's +1.0 kB adds to a later wave that is over row H9's allowance unless the lazy-names lever is used. **The owner should know that before the build.**

## Build order (four finishable jobs, all behind the window and `?holiday=masquerade`)

Each job leaves the game releasable (a closed window builds nothing). The save approval in principle is needed for job 1 only (D8).

1. **M1: calendar, ids and save.** `masquerade` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, the settings enum and boolean, `ownDay`, `editions.json`, the window, overlap and sanitize tests, `SAVE_FORMAT` bump if not already taken by a sibling; no visible change. Smallest, riskiest (save), so first.
2. **M2: the shop and the mask.** Six meshes, six catalog rows, both word sets, dressing-room fit, a picture page for owner review, banned-word and banned-shape scan.
3. **M3: home flair and Settings.** Greeting, strip, badge, tint, the two Settings choices; the overlap with Harvest on the home and Menu; reduced-motion, phone and TV pictures.
4. **M4: decor and the Knock-Knock Round, then the release pass.** Neighborhood decor and the five doors with the keepsake cards, then the Park parade path; per-walk counter, co-walk credit, each place's budget row re-measured, flat-trace unchanged, iPad 7 smoke at the lowest rung, owner picture review.

## Not in scope
Redeem codes (`src/redeemcodes.js:6` is untouched), real-world purchases, trading pieces, any food or sweets, a witch or scary character, an NPC at the doors, any new place or world, any sound beyond the existing chime, any change to Harvest Moon's own rules beyond the overlap line in D4, any change to the monthly events, privacy or legal wording.

## What the owner must decide
D2 the window (28 Oct to 3 Nov, shelf from 21 Oct); D3 a separate id rather than a Harvest variant; D4 the overlap rule (Masquerade replaces Harvest's decor in two places for seven days); D5 the ban list, in particular **a smiling pumpkin allowed here and no "trick or treat" wording on screen**; D6 the five shop pieces and the mask rather than a witch-hat collar; D7 a per-walk round of five doors; D8 the save change (needs a yes in principle, best taken together with the other holidays), and whether he wants Option B's kept sticker book; D12 the extra Costume week switch. Everything else is a default.
