# Nowruz, a gentle spring-equinox new year (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no save change. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`) and the Lunar New Year and Harvest Moon designs (`2026-12-09-lunar-new-year-design.md`, `2026-12-09-harvest-moon-design.md`, whose order and numbering this follows): kind, nothing scary, no countdown pressure, no real money, nothing sold, no new place, built from what exists (the Old House, the existing decor machinery, the existing find pipeline). No earlier doc covers Nowruz (grepped `docs/superpowers/specs` and `src` for `nowruz`, 2026-12-10: no hit).

**OWNER READ REQUIRED BEFORE ANY BUILD (D12).** Nowruz is a real new year, kept by many families and peoples (Iranian, Afghan, Kurdish, Azerbaijani, Tajik, Uzbek, Turkmen, Kazakh, Kyrgyz and others, of several faiths and of none), each in their own way. Every word and picture here that touches it needs the owner's read, and ideally the read of someone who keeps it, **before slice N2 is built**. Nothing here should be built from this document alone. Their changes win over this document.

Pictures: `tools/verify/nowruz/*.png` (six, gitignored by `.gitignore:76`, named in the PR), drawn by the throwaway page `tools/verify/verify-nowruz-mockups.html` (copied from `verify-holiday-bling.html`; gitignored like every `verify-*.html`, `.gitignore:23`). They are **3-D stand-ins on the real Old House** (plain shapes laid on the house's own table spot, in the game's own light rig) plus one flat home mock-up: the look a build would aim for, not a built feature. Shots: `table-day`, `table-dusk`, `table-close`, `fish`, `home`, `keepsake`.

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`; `:27` `HANUKKAH_FIRST_NIGHT` (a frozen table by year, "a table, never a calculation": the shape a year table copies) with `HANUKKAH_FALLBACK` for years off the table and `TABLE_YEARS_AHEAD = 8` (a test holds the owner to it); `:55` `holidayWindow(id, y)` returns `{from, to}` at local midnight, `to` exclusive; `parseOverride` accepts any listed id, so `?holiday=nowruz` works the moment the id is listed.
- Lights: `src/holidaylights.js` is **Light the Lights**, the winter sparks (`SPARKS_PER_PLACE`, `PIECE_AT`, the `winter` map). It is a winter reward and **stays one**; Nowruz does not reuse it. How a holiday's decor is drawn is `src/world/holidaydecor.js` (`DECOR_PLACES = neighborhood, house, market, farm, park, snowville`; one solid and one glow mesh a place, lazy chunk; **796 lines against the 800 cap**, so new decor goes in a new module, `docs/file-splitting.md`) and the hand-placed `holidayspots.js`.
- Finds: `src/world/holidayfinds.js` `HOLIDAY_FIND_KINDS`, `FINDS_A_WALK = 2`, twinkle from 20 m, chime within 6 m, 15 m clear of spawn. The Old House already has find spots (`HOLIDAY_FIND_SPOTS.house`, the kitchen) and a Hanukkah table spot at (10.5, 7.0), table top 0.62 (`holidayspots.js:505`): the mock-ups put the Nowruz table there.
- Wear: `src/foundwear/holidaywear.js` `earned(...)`, `HOLIDAY_WEAR_HELD`, `SAVE_HOLIDAYS` (`:121`), `KEY_RE` (`:122`, names eight ids; `nowruz` is not one).
- Save: `SAVE_FORMAT = 12` (`src/saveformat.js:10`, 2026-12-10); format 11 is reserved for the den packs. `docs/save-format.md`: a new catalogue id is a bump even with no new key.
- The sister designs on March: Spring Bloom (`2026-12-09-spring-bloom-design.md`, 15 to 25 Mar, secular by its own D1, tend-a-seed errand, Blossom Crown), the holiday calendar plan (`2026-12-10-holiday-calendar-design.md`, C0's own-day rule, the shared 2-find cap, the format step), and the open designs St Patrick's (`holiday-st-patricks-design`, Lucky Week 14 to 20 Mar) and Holi (`holiday-holi-design`, colour day plus or minus 3, table 2027 to 2030 est.).
- Budgets: start-up 625.93 kB gz (`test/fixtures/startup-kb.json`, slack 0.5, ceiling 720); the Fairground is full; the Old House is indoors and mesh-light but its row is re-measured at build.

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Nowruz**, id `nowruz`, a **gentle spring-evening season of a table, green shoots and a fresh start**: the Old House has a table set with seven small dishes, a dish of sprouted green shoots, a goldfish bowl that shimmers and one candle; the cat helps set it (three finds); the home says "Happy Nowruz!". Calendar holiday (`holidays.js`), not a gift event. Reason: the name families use is the right name; the picture book is the table, the green and the fresh start, which are the parts kept (D12).

### D2. How the date is held
A **table by year, never a calculation** (the `HANUKKAH_FIRST_NIGHT` model; no `Intl` Persian calendar, which differs by device and cannot be trusted offline). `NOWRUZ_DAY = { year: [3, day] }`: the **calendar day of the spring equinox in Tehran time (UTC+3:30; Iran has had no summer time since 2022), moved to the next day when the equinox falls at or after 12:00 Tehran time** (the Iranian calendar's own rule), frozen, 2026 to 2035, reaching `TABLE_YEARS_AHEAD` (8) past the clock's year, one test as for Hanukkah. Many families fix it at 21 March (Afghan, Central Asian, Kurdish) and some at 20 or 21 (Azerbaijani): the window (below) covers **both 20 and 21 March every year**, and the table only places the middle.

Every row below is **(est.)**: this session had no web access, so **no row was read off a named published calendar**. How they were made: the March equinox computed offline with Meeus, *Astronomical Algorithms*, ch. 27 (mean value plus the 24 periodic terms, Delta-T taken as 69 s, so good to about a minute), shifted to UTC+3:30, and the noon rule applied (a throwaway node script, not committed; its output is the table).

| Year | Equinox (UTC) | Equinox, Tehran time | Nowruz day | Weekday | Source |
|---|---|---|---|---|---|
| 2026 | 20 Mar 14:45 | 20 Mar 18:15 (after noon) | 21 Mar | Sat | (est.) Meeus, offline |
| 2027 | 20 Mar 20:24 | 20 Mar 23:54 (after noon) | 21 Mar | Sun | (est.) Meeus, offline |
| 2028 | 20 Mar 02:17 | 20 Mar 05:47 (before noon) | 20 Mar | Mon | (est.) Meeus, offline |
| 2029 | 20 Mar 08:01 | 20 Mar 11:31 (**29 min before noon**) | 20 Mar | Tue | (est.) Meeus, offline; **closest call, verify first** |
| 2030 | 20 Mar 13:51 | 20 Mar 17:21 (after noon) | 21 Mar | Thu | (est.) Meeus, offline |
| 2031 | 20 Mar 19:41 | 20 Mar 23:11 (after noon) | 21 Mar | Fri | (est.) Meeus, offline |
| 2032 | 20 Mar 01:22 | 20 Mar 04:52 (before noon) | 20 Mar | Sat | (est.) Meeus, offline |
| 2033 | 20 Mar 07:23 | 20 Mar 10:53 (67 min before noon) | 20 Mar | Sun | (est.) Meeus, offline; verify |
| 2034 | 20 Mar 13:17 | 20 Mar 16:47 (after noon) | 21 Mar | Tue | (est.) Meeus, offline |
| 2035 | 20 Mar 19:03 | 20 Mar 22:33 (after noon) | 21 Mar | Wed | (est.) Meeus, offline |

The N1 job reads **each row off two named public sources** before merge and its commit says which (suggested: the Iranian official calendar from the University of Tehran's Calendar Center; timeanddate.com's Nowruz pages; the US Naval Observatory or IMCCE equinox tables for the moment). **A row that cannot be confirmed is left out** and the fallback covers it. The rule's two weak spots are written down so the builder checks them first: **2029** (29 minutes from noon: a one-minute difference in the source's equinox cannot flip it, but a different noon convention could) and the fact that **if Iran ever restored summer time (UTC+4:30)** the 2029 and 2033 rows would move a day. The window (below) is wide enough that a one-day error is invisible to a child.

**Window:** the Nowruz day **minus 2 through plus 4**, both inclusive: **7 days** (`from = at(y, 3, d - 2)`, `to = at(y, 3, d + 5)`, `to` exclusive). Reason: the table is set a day or two before the new year, and the first days of the new year are the visiting days; the thirteenth-day outing and the weeks of spring cleaning before are left out (D12). In the table's years it runs **18 to 24 Mar or 19 to 25 Mar**, always inside one calendar year and **always holding both 20 and 21 March**. **Fallback** outside the table: one fixed week, **19 to 25 Mar** (the `HANUKKAH_FALLBACK` model, `{ month: 3, day: 19, days: 7 }`; a stale install still gets a quiet week, nothing breaks). **Shelf: none** (nothing is sold, D6).

### D3. The switch
`?holiday=nowruz` (lowercase, one word, fits `KEY_RE`'s shape, appended after the others). Nothing else: no flag, the window is the gate; `?holiday=off` already turns every holiday off; the Settings "Holiday decorations" row (`holidayDecor`) gains `nowruz` (clamped to `auto` when unknown). No `&night=` companion.

### D4. Its own window, or part of Spring Bloom? The clash check
**Recommend its own window and its own id**, kept small. The dates, 2026 to 2035 (Nowruz window, then each neighbour; Holi's rows are its own spec's estimates and exist for 2027 to 2030 only; Eid al-Fitr is 8 to 12 Mar in 2027 per its design and earlier after, 19 to 23 Mar only in 2026):

| Year | Nowruz window | Spring Bloom (15 to 25 Mar) | Lucky Week (14 to 20 Mar) | Holi window (est., its spec) | Eid al-Fitr (est., its spec) | Lantern Season |
|---|---|---|---|---|---|---|
| 2026 | 19 to 25 Mar | inside | 19 to 20 Mar | not built | 19 to 23 Mar (year before any build) | none |
| 2027 | 19 to 25 Mar | inside | 19 to 20 Mar | **19 to 25 Mar: the same seven days** | none (8 to 12 Mar) | none |
| 2028 | 18 to 24 Mar | inside | 18 to 20 Mar | none (8 to 14 Mar) | none | none |
| 2029 | 18 to 24 Mar | inside | 18 to 20 Mar | none (26 Feb to 4 Mar) | none | none |
| 2030 | 19 to 25 Mar | inside | 19 to 20 Mar | 19 to 23 Mar | none | none |
| 2031 to 2035 | 18/19 to 24/25 Mar (by the table) | inside | 18/19 to 20 Mar | no row yet | none | none |

Lantern Season ends by 5 Mar at the latest, Valentine is 11 to 17 Feb, Summer Splash is June, Harvest and Masquerade are autumn: **no other overlap**. So the March crowd is Lucky Week, Spring Bloom, Holi (2027 and 2030) and the March clover monthly (Park, `?monthly=1`, default off). **The worst days are 19 and 20 March 2027 and 2030: Spring Bloom, Lucky Week, Holi and Nowruz all open, plus the clover month.** That is four holidays and a monthly on one day, more than the calendar plan's own limit ("four is too much if all four ask for something", `holiday-calendar-design.md` section 5).

**Why still its own window, not a part of Spring Bloom.** (a) **Spring Bloom is secular by its own D1** ("no religious or national content, no sensitivity review beyond is-it-gentle"): putting a real people's new year inside it either breaks that rule or flattens Nowruz into a sprout. (b) The window always sits inside Spring's 15 to 25 Mar, so a table inside Spring Bloom would work date-wise, but on the day itself the home would say "Happy Spring Bloom" to a family keeping Nowruz, which is the thing to avoid. (c) A family that keeps it should get its **name, a greeting and a keepsake of its own**, as Hanukkah has, however small. (d) The cost of being separate is low because Nowruz asks for little: **one place (the Old House, which no neighbour dresses), no seed errand (Spring owns tend-a-seed; D7), no shop, three finds that do not look like anyone else's**.

**What keeps the crowd gentle (all rules, no new system):**
1. **Home flair shows one.** With the calendar's C0 own days (Lucky Week 17 Mar, Spring 20 Mar, Holi its colour day, **Nowruz its table's day**), the nearest own day wins. **One gap to hand to the C0 job:** in 2028, 2029, 2032 and 2033 Nowruz's day is **20 Mar, which is Spring Bloom's own day, so they tie and the earlier window (Spring) would win on Nowruz's own day**. Recommend C0 break a tie between ids it adds **toward the shorter window** (Nowruz 7 days beats Spring 11), applied only among the new ids so Christmas and Hanukkah are untouched (a rule applied to them would change a live day in 2035). The Menu names the other open holiday, as today.
2. **Decor does not collide.** Nowruz dresses **only the Old House** (D5). Spring dresses Neighborhood and Park, Lucky Week Neighborhood and Market, Holi Neighborhood, Park, Market and Farm (its spec says the Old House is not dressed). **No two designs share a place.**
3. **The walk offers at most 2 holiday finds in all** (C0, D6c of the calendar plan), so on the crowded days a child is offered two things in a walk whichever are open. Nowruz's three table dishes are finds in the Old House only (D8): a child in the street sees none of them.
4. **No shared prize shape.** The keepsake is a collar piece with shoots and a ribbon (D6); Spring's Blossom Crown is a head piece, Lucky Week's Little Rainbow a back piece, Holi's a back float. Nowruz adds nothing to the shop.
5. **Honest option B, for the owner:** if March still feels too busy, the fallback is **no id, no save, no keepsake: one greeting line inside the Spring Bloom window and the Old House table as part of Spring's decor**. It is cheaper, and it loses the named holiday (the reasons above). Recommended only if the owner decides March cannot take a fourth holiday.

### D5. Which places change
**Only the Old House** (`house`), indoors, behind the window; nothing in the Fairground (full) or anywhere else. One merged solid mesh and one glow mesh in a **new lazy module** (not `holidaydecor.js`), hand-placed on the table spot at (10.5, 7.0) (the Hanukkah table spot; Nowruz and Hanukkah never overlap), no colliders, no text, no figures:
- **The table:** a cream cloth with a green runner and **seven small dishes** (the picture `table-close`): a dish of **sprouted green shoots** (the centre of the table; the green is the point), an apple, garlic, a red spice, vinegar, a sweet pudding and a small bowl of dried fruit; plus a hyacinth in a pot and a small round mirror. Four dishes stand on it from the first day (shoots, apple, garlic, vinegar); the other three are the finds (D8) and **appear on the table as she finds them**, so a child can *see* "4, 5, 6, 7 of 7".
- **The goldfish bowl** (picture `fish`): a glass bowl with one small orange fish and a few soft glints. The shimmer is a handful of tiny additive flecks drifting slowly in the glow mesh, **never flashing**; reduced motion freezes them. A picture of a pet in a bowl only: **no fish to catch, buy, feed or "release"** (D12).
- **One candle**: a steady warm glow on the cloth, the glow mesh's one soft pulse under 1 Hz (frozen under reduced motion); the low rung draws it flat, the bare rung shows nothing. No flame mesh a child could read as a fire hazard line.
- **Evening** (picture `table-dusk`): the room is warmer, not darker; the candle and the bowl are the lit things.

Optional, **left out by default** (a second place means a second look at March's crowd): a pot of green shoots on three Neighborhood doorsteps. The owner can add it; it would be a small instanced mesh and shares nothing with Spring's bed.

### D6. One small earned keepsake (the "something new to wear", no costume)
Recommend **one piece, the Shoot Ribbon** (id `shootribbon`, slot `collar`, emoji 🌱, `earned('shootribbon', 'collar', '🌱', 'nowruz', 0, ...)`; picture `keepsake`): a fresh green ribbon with a small bow and three tiny shoots, under 120 triangles, no text, no figure, not a costume. `prize: true`, price 0, never sold, traded or in a code; a `PRIZE_LINES` entry "Earned in Nowruz". It stands for "new clothes" the plain way: **something fresh to wear for the new year**, with **no outfit, no national or "traditional" dress, no hat or mask** (a stereotyped costume on a cat is the commonest harm). Not a duplicate: Lucky Week's design names a `greenribbon` (a different id, still a green ribbon on the same family of slots), so the build job keeps the two apart by look (this one has the three shoots and a cream bow) and checks the dressing-room rows side by side; if that spec lands first with a collar, this one moves to `neck`. **No shop** (no money, nothing sold in a real family tradition, a fortnight-sized shelf would only add to March). An optional second and third (a hyacinth clip for `head`) are **left out**: one is plenty.

### D7. The errand: set the table (not a seed)
Recommend **the table is the errand and it is not a tended thing**: Spring Bloom already owns the once-a-day seed bed in the same week, so Nowruz is the quick, indoor, find-three kind. A hunt in a room, not a chore on a clock: no timer, no daily step, nothing wilts, nothing is lost. If the owner wants *her own dish of shoots* to grow on the table over the window (the real custom is to sprout them for about two weeks beforehand), that would copy Spring's `stage*1000+day` counter and its save branch: **left out on purpose**, the shoots are simply already green on the table.

### D8. The three finds
A new find kind `dish: 'nowruz'` in `HOLIDAY_FIND_KINDS`, the same pipeline as the Christmas ornament: about 0.3 across, a small dish with its food (a red-spice pot, a bowl of dried fruit, a sweet pudding; each about 100 triangles), twinkling from 20 m, chime within 6 m, never within 15 m of spawn, no skill needed. **Three hand-placed spots in the Old House only** (`holidayspots.js`, on open floor off colliders and clear of every other find, errand start and monthly spot, tested; the existing house find spots are in the kitchen, so Nowruz takes the living room and the hall, and the build job proves the 15 m rule against the house plan). Line: "A dish for the table: 1 of 3"; the third: "The table is set. Happy Nowruz!" Nothing lost; outside the window "Back again next Nowruz" (winter D5). On the last day nothing special: no countdown, no "last chance". A walk shows at most two (shared cap).

### D9. How the keepsake is earned
Three dishes kept (`HOLIDAY_FINDS_NEEDED = 3`), each counting on its own walk, one earned bit per year: `holidays.nowruz<year>: 1` (bit 0), the count in `holidayFinds.nowruz<year>` (0 to 3), **the existing shape: no new sanitizer branch** (unlike Spring's). The earned piece is kept forever and wearable all year; the next year's count starts again and the piece is already hers. No paws, no sparks, no Light-the-Lights tie.

### D10. Home flair and Settings
One line, plain words, the same in both word sets: **"Happy Nowruz! A new spring begins."** (`holidayflair.js` gains a branch); a steady strip of green, cream, gold and rose dots (the picture `home`), a badge of a small dish of green shoots (`aria-hidden`, no writing, no symbol), a green-to-gold header (`#1b6b46` to `#8a6a1c`, white text, both ends checked above 4.5:1 at build). **Colour care:** several peoples' flags carry green, white and red, so the strip is **never three bands in that order and never red-white-green**; it uses rose, not red, and the order is mixed. No flags, no emblems, no national colour block. `pickHoliday` already honours any listed id once C0 lands.

### D11. Words
About six fixed lines, the same in both word sets (a series word has no place here), brought by the lazy chunk with `addPhrases`: the greeting (D10), the badge label, the find line ("A dish for the table: 1 of 3"), the set-table line, the keepsake name ("Shoot Ribbon"), the prize line, the closed-window line. **Plain English only, no Persian or other script, no fake writing, no transliterated phrase** (a wrong or decorative character is the commonest harm). Whether to add the name of the table, or a greeting in a family's own language, is the owner's and the reader's call (D12), never a default. Banned-word scan on every child-visible string, beside the winter list: `persian, iranian, arab, oriental, exotic, lucky, luck, fortune, wealth, blessing, symbol, means, brings, fire, jump, bonfire, haji, firuz, uncle, coin, money, egg, quran, prayer`. **Every line goes to the owner's read before N2 starts.**

### D12. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording about a real tradition needs your read before any build.**
- **Who should read it:** the owner first; ideally a person who keeps Nowruz (a friend or family member, or a children's-book editor), **before N2 (the words) and before N3 (the table is a picture of something real)**. They may say it is not wanted at all; the design survives that (option B in D4, or drop it).
- **Kept, on purpose:** the **table** of seven small dishes with a dish of sprouted green shoots; the **green** and the spring; the **fresh start** (a new year, a new ribbon, "a new spring begins"); a goldfish in a bowl as a picture; one candle; a hyacinth and a mirror as shapes; "family", "together", "new", "spring", "happy".
- **Left out, on purpose:**
  - **Chaharshanbe Suri**, the fire-jumping on the last Wednesday evening of the old year (fire and a stunt; loud, and a child could try it); no bonfire, no jumping, no fireworks, no firecrackers, no "fire festival" line anywhere.
  - **Any real person or religion:** no named figure, no scripture or prayer book on the table (a holy book and a poetry book are put on some tables and are left off), no priest, no prophet, no king, no founder, no claim about origins or faith. The holiday is kept by people of many faiths and none; the game says nothing about that.
  - **Haji Firuz** and every costumed character of the season (a character in blackface-style make-up and red clothes; **never**), and Uncle Nowruz or any "figure" at all.
  - **The meanings of the table's things** ("this one means health"): no claim of what any dish "brings" or "stands for". Lists of seven differ by family, and a child should not be taught a simplified or silly version of a real belief. The dishes are objects, not lessons.
  - **Money:** the coin on the table and the gifts of money to children are left out (the game sells and pays nothing in cash, and a child could read a coin as a purse).
  - **Painted eggs** (they read as Easter; Spring D13 keeps eggs out), **new clothes as a costume**, a "traditional dress" for the cat, a "lion and sun", **any flag**, maps, country names, ethnic labels ("Persian", "Iranian", "Arab").
  - **The goldfish as a duty:** no buying, feeding, naming or "letting go" a fish; it is a picture, because a live fish given at the new year is a welfare worry the game should not model.
  - **Sizdah Bedar**, the thirteenth-day outing, and the spring cleaning before the year: not a window, not an errand; the window ends on day five.
  - **The Parsi Navroz** of India (summer, a different calendar) and any other new year: this design is the March equinox one only, and says nothing that implies it is the only one.
  - **Political ground:** no word about any country, government or conflict; nothing that picks a side in a dispute over who owns the holiday. The holiday belongs to everyone who keeps it.
- **Allowed:** a table, dishes, shoots, a bowl, a candle, a hyacinth, a mirror shape, green, cream, gold, "happy", "new", "spring", "together", fixed short lines the owner has read.
- **No claim of authority:** nothing says what the game "knows" about Nowruz; it is a decorated room with a set table, not a lesson.

### D13. The save (a proposal only; nothing is built or merged here)
`nowruz` is **not** in `SAVE_HOLIDAYS` or `KEY_RE` (`holidaywear.js:121-122`) and `shootribbon` is not in `HOLIDAY_WEAR_HELD`, so a build needs **one step**: add `nowruz` to the two lists and the one catalogue id, count shape unchanged (0 to 3), **no new top-level key, no new sanitizer branch, no SQL**. By `docs/save-format.md` a new catalogue id is a **`SAVE_FORMAT` bump** (12 today; the next free number at build, since 11 is reserved for the den packs), with the new `test/fixtures/save-keys.json` entry equal to the previous one byte for byte. **Batch it** with the other pending holiday names the calendar plan's section 3 collects for one step (Lunar, Diwali, Cat Day, Kwanzaa; St Patrick's and Holi each ask for the same widening): families' saves change once, and the owner approved holiday save steps in principle on 2026-12-09, so it merges after HQ's review. **Latest date:** before N4 is built. Slices N1 to N3 are save-free. This job proposes it and does not do it.

### D14. Start-up and lazy size
Allowance: **under 0.5 kB** of start-up for the whole holiday, expected about +0.3 kB. All code is lazy except the catalogue row and the table.

| Part | Start-up (gz) | Lazy (gz) | Triangles | Draws |
|---|---|---|---|---|
| `nowruz` id, window branch, 10-row table, fallback, settings enum | +0.15 kB | 0 | 0 | 0 |
| `KEY_RE` / `SAVE_HOLIDAYS` widening (batched, D13) | +0.03 kB | 0 | 0 | 0 |
| 1 catalogue row and its name (both word sets) | +0.12 kB | 0 | 0 | 0 |
| flair (strip colours, shoots badge, tint, greeting) | +0.02 kB | about 0.4 kB | 0 | 0 |
| the table, dishes, bowl, candle, hyacinth, mirror, glow (new module) | 0 | about 1.6 kB | about 650 (shoots as 24 flat blades, not 90 cones) | 2 |
| three dish finds (mesh, 3 spots, errand glue) | 0 | about 0.8 kB | about 300 | 1 |
| the ribbon mesh | 0 | about 0.3 kB | under 120 | 0 |
| the lines (both sets) | 0 | about 0.5 kB | 0 | 0 |
| **Total** | **about +0.32 kB** (625.93 now, recorded ceiling 720, slack 0.5) | **about 3.6 kB** | about 1,100 | at most 3 in the house |

If start-up overshoots 0.5 kB, the lever is the winter plan's: keep only the id and the table in start-up and move the display name to the lazy chunk. The recorded figure changes only with `node scripts/recordstartup.mjs` and a reason, never past 720. The Old House's triangle and mesh rows are **re-measured at the build job** against `docs/beauty-backlog.md` and never raised.

### D15. The `features/editions.json` line (when built, not now)
One new row, `holiday-nowruz`, `kind: "feature"`, desc "Nowruz: a set table in the Old House, three dishes to find, the Shoot Ribbon (a week around the March equinox)", `switches: ["?holiday"]`, `default: "off outside the window; the window itself turns it on"`, status web, ios, android, board, family `on`, swift `missing` ("not built; the Swift calendar has no holiday ids", a guess the builder checks). `test/editions.test.js` fails without the line. **Not added in this job** (nothing is built).

### D16. Co-walk, accessibility, no pressure
The host's clock decides the room's holiday; the dish spots come from the room seed, so both devices agree; a dish either cat takes counts for both. No flashing (shimmer and candle slow, under 1 Hz, frozen under reduced motion), no sound beyond the existing find chime, every piece readable by shape (the dishes are different shapes, not only colours), VoiceOver via `wear.shootribbon.name`, badge and strip `aria-hidden`, greeting real text, pad and TV reachable, the house is already reachable with no skill. No money, no streak, no missed-day message, nothing expires for what she owns.

### D17. What stays out, on purpose
Fire and fire-jumping, any person, scripture or faith, costumes and characters, the meanings of the table's things, money, eggs, flags and country names, any script or fake writing, the goldfish as a pet duty, a shop shelf, a tended seed (Spring owns it), a new place or world, the Fairground, a countdown to the new year, Light the Lights, the Neighborhood doorstep pots (default).

## Tests (the Lunar and Harvest lists, trimmed)
The date table: every year present for `TABLE_YEARS_AHEAD`; **window edges** (day -3 closed, -2 open, +4 open, +5 closed; a table year, a year off the table to the fallback); **a test that the window holds both 20 and 21 March in every table year**; the override pins `nowruz`; sanitize and union with `nowruz` keys (hostile keys dropped); the banned-word scan (D11) on every child-visible string, every new id with a base and an everyday entry; dish spots in bounds, off colliders, 15 m from spawn, clear of the house's other spots; the table builds nothing outside the window and under Settings `off`; every piece fits the dressing room (`giftwearfit` pattern); the C0 tie rule (Nowruz beats Spring on a shared own day); **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; `test/htmlsink.scan.test.js` unchanged; co-walk agreement; `npx vitest run test/editions.test.js` passes. New rows go in the area's `*.contract.test.js` (CLAUDE.md), not a new test file.

## Build order (five finishable jobs, all behind the window and `?holiday=nowruz`)
Each leaves the game releasable (a closed window builds nothing).
1. **N1: the calendar.** `nowruz` in `HOLIDAY_IDS` (appended), the `NOWRUZ_DAY` table and the `holidayWindow` branch with the 10 rows **each read off two named sources** (the commit says which; an unconfirmed row is left out), the fallback, the window and table tests, the `editions.json` row, the Settings enum. No visible change. No `KEY_RE`, no catalogue id, no format bump.
2. **N2: the words. BLOCKED until the owner (and a reader who keeps the tradition) has read the lines (D12).** The fixed lines in a lazy chunk by `addPhrases`, the everyday-set entries, the banned-word and parity tests. No visible change.
3. **N3: home flair and the table.** Greeting, strip, badge, header, Settings choice; the Old House table, bowl, candle and evening look in a new lazy module, reduced-motion and low-rung rules, phone and TV pictures for the owner. Needs C0 (the own-day rule and the new-id tie break) to be merged first, or the home shows the wrong holiday on 20 March.
4. **N4: the dishes, the ribbon and the save. Waits for the batched format step (D13).** The `dish` find kind and three spots, the counter and lines, the table showing found dishes, `shootribbon` mesh and row, `KEY_RE`/`PRIZE_LINES` inside the one widening, co-walk, flat-trace unchanged. Starts by re-reading `docs/save-format.md` and **stops and reports if the format step has not landed**.
5. **N5: the release pass.** Picture review of every shot on a phone and a TV, the 2029 and 2033 rows re-checked, budget rows re-measured (`npm run build`, `npm run headroom`), iPad 7 smoke at the lowest rung, banned-word scan once more.

**Where it sits in the calendar plan's build order** (a row for section 6 of `2026-12-10-holiday-calendar-design.md`, whose other rows are not edited here):

| # | Build | Opens | Merge by | Jobs | Blocked on |
|---|---|---|---|---|---|
| 3b | **Nowruz** (N1 to N5) | 19 Mar 2027 (no shelf) | N1 by **18 Mar 2027**; N3 by 18 Mar; N4 by 18 Mar if the format step landed, else it waits for 2028 | 5 | **owner read plus a reader who keeps it (N2, N3); C0 (N3); the batched format step (N4)**. Recommend **2028** (opens 18 Mar 2028, merge by 17 Mar 2028) unless the owner reads this winter |

It follows Spring Bloom (rows 3, merge by 7 Mar) and is independent of Lucky Week and Holi; it must not land before C0.

## Not in scope
Real-world money, a shop, trading, a calendar screen, a new place or world, a Fairground change, any story about the tradition's origins, a tended seed, any change to Spring Bloom, Light the Lights, the monthly events or the calendar plan's other rows.

## What the owner must decide
(1) **Read the wording and the idea (D12) before anything is built**, and say who else reads it; say whether Nowruz is wanted at all. (2) **Its own window, small (D4), or only a line inside Spring Bloom (option B).** (3) The **window** (the day minus 2 to plus 4, 7 days, D2) and the **table dates**: all ten are estimates until N1 reads them off two named sources. (4) **Only the Old House** and no shop (D5, D6); the doorstep pots stay out unless you say so. (5) The one piece (the Shoot Ribbon) and that its save step is **batched with the other holiday ids** (D13). (6) **First year:** 2027 only if you read it this winter, else 2028. Everything else (colours, the three dishes, the name "Shoot Ribbon") is a default.
