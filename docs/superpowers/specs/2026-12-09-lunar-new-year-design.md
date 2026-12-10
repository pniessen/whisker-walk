# Lunar New Year as a gentle lantern season (design)

Status: DESIGN ONLY, 2026-12-09. No code, no test, no fixture changed. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`) and the Valentine one (`2026-12-09-valentine-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold, no new place, built from what exists (lanterns and lights, the Market, Snowville, the Fairground's existing glow).

**OWNER READ REQUIRED BEFORE ANY BUILD (D12).** Lunar New Year is a real tradition, kept by many families and peoples (Chinese, Vietnamese, Korean, and others) in different ways. Every word and picture in this design that touches it needs the owner's read, and ideally the read of someone who keeps it, before slice L2 is built. Nothing here should be built from this document alone.

Pictures: `tools/verify/lunar-new-year/` holds three flat 2D mock-ups (HTML in git, `*.png` gitignored by `.gitignore:76`, named in the PR): `home.html` (header, greeting, strip, lantern badge), `market.html` (bunting, lanterns, a paper lion and a cat watching), `keepsake.html` (the keepsake on a cat, three lanterns). HTML and SVG sketches, not 3D renders.

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`; `:55` `holidayWindow(id, y)`; `HANUKKAH_FIRST_NIGHT` (a table by year, "a table, never a calculation", each row checked against Hebcal) with `HANUKKAH_FALLBACK` for years off the table and `TABLE_YEARS_AHEAD = 8` (a test holds the owner to it); `parseOverride` accepts any id in `HOLIDAY_IDS`; `activeHolidays`, `holidayOn`, `shelfOpen`.
- Winter Lights (`holidayWindow('winter')`) runs 1 Dec to 6 Jan. Lunar New Year never falls before 21 Jan, so **the two never overlap**. Valentine (design, 11 to 17 Feb) **can** overlap (D4).
- Decor: `src/world/holidaydecor.js` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville), `decorSet(pick, now)` returns `{christmas, hanukkah, night}`; lazy chunk, one solid and one glow mesh per place; hand-placed spots in `holidayspots.js` (`WINTER_STRINGS` are the strings of lights).
- Finds: `src/world/holidayfinds.js` `HOLIDAY_FIND_KINDS` (`ornament`, `dreidel`, `gelt`, `snowstar`), `FINDS_A_WALK = 2`, twinkle 20 m, chime 6 m, 15 m clear of spawn.
- Wear: `src/foundwear/holidaywear.js` `HOLIDAY_WEAR` (earned and sold rows; slots seen: head, collar, neck, back, body); `lanterncharm` (collar, Winter Lights bit 0) **already exists**, so the new piece must not be another lantern charm on the collar (D6).
- Light the Lights (`2026-12-03-light-the-lights-design.md`, approved): in the winter window, finishing things lights 4 strings a place in six places and a tree; per-area `winter` map in `holidayFinds`. Its sparks, order and cap belong to Winter Lights only.
- Budgets (per the Valentine and winter specs; re-read at build): start-up 625.93 kB gz (`test/fixtures/startup-kb.json`, ceiling 720, slack 0.5 kB); **the Fairground is full** (95.8 of 100 kB, 74.3k of 75k triangles, winter spec D17); Market near its chunk limit (about 75 of 100 kB); Snowville and the Neighborhood have room.
- Save: `SAVE_FORMAT = 8` (`src/saveformat.js:10`); `holidays` and `holidayFinds` are already top-level keys; `KEY_RE` (`holidaywear.js:76`) names the three ids. `docs/save-format.md`: a new catalogue id is a bump even with no new key.

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **"Lantern Season"**, a fourth-and-after holiday id `lunar` on the existing machinery. On screen the greeting says **"Happy Lunar New Year!"** (the real, widely used name; never "Chinese New Year", because Vietnamese and Korean families keep it too and the picture book is "lunar"), the season is "Lantern Season" in the Settings row and the badge. The idea: for about two weeks the lit places wear red-and-gold bunting and paper lanterns, a small paper-lion moment happens in the Market, the cat finds three paper lanterns, and earns one keepsake. Calendar holiday (`holidays.js`), not a gift event.

### D2. How the date is held
A **table by year, never a calculation** (the `HANUKKAH_FIRST_NIGHT` model; `Intl`'s Chinese calendar differs by device and by time zone, and my own cross-check with it came out a day off for two years purely from the time zone, which is exactly why it is not shipped). `LUNAR_NEW_YEAR` = `{ year: [month, day] }`, the date of New Year's Day (the new moon) in the family's local calendar, frozen, 2026 to 2035, reaching `TABLE_YEARS_AHEAD` (8) past the clock's year with a spare year; one test holds that, as for Hanukkah. Proposed rows, **each to be checked by the L1 job against a named public calendar source before merge** (the Hong Kong Observatory Gregorian-Lunar Calendar Conversion Table, hko.gov.hk, and its data.gov.hk yearly files; second source timeanddate.com):

| Year | New Year's Day | Weekday | Checked so far (2026-12-09) |
|---|---|---|---|
| 2026 | 17 Feb | Tue | time.now (Hong Kong holidays) |
| 2027 | 6 Feb | Sat | fedratecalc.com citing the HKO 2027 table; gov.hk 2027 holidays |
| 2028 | 26 Jan | Wed | weekday matches time.now; date from memory, **verify** |
| 2029 | 13 Feb | Tue | weekday matches time.now; date from memory, **verify** |
| 2030 | 3 Feb | Sun | **not found in any source I read; verify** |
| 2031 | 23 Jan | Thu | weekday matches time.now; date from memory, **verify** |
| 2032 | 11 Feb | Wed | weekday matches time.now; date from memory, **verify** |
| 2033 | 31 Jan | Mon | topmarks.co.uk, weekday time.now |
| 2034 | 19 Feb | Sun | topmarks.co.uk |
| 2035 | 8 Feb | Thu | topmarks.co.uk, weekday time.now |

Honest status: only 2026, 2027, 2033, 2034 and 2035 have a named-source date in my notes; the other five are weekday-consistent but must be read off the HKO table by the builder, and the commit says which source each row was read from. A row that cannot be confirmed is **left out**, and the fallback covers it.

**Window:** from the **eve** (New Year's Day minus 1) through the **Lantern Festival** (New Year's Day plus 14), both inclusive: **16 days**, "about two weeks from the new moon" (`from = at(y, m, d - 1)`, `to = at(y, m, d + 15)`, `to` exclusive). It can start on 22 Jan and end on 5 Mar, always inside one calendar year. **Fallback** outside the table: one fixed fortnight, 1 to 15 Feb (the HANUKKAH_FALLBACK model; a stale install still gets a season, nothing breaks).

### D3. The switch
`?holiday=lunar` (the id is `lunar`: lowercase, one word, fits `KEY_RE`'s shape, appended after the others). Nothing else: no flag, the window is the gate; `?holiday=off` already turns every holiday off, and the Settings "Holiday decorations" row (`holidayDecor`) gains `lunar` (clamped to `auto` when unknown). No `&night=`-style companion.

### D4. How it sits beside Winter Lights, Valentine's and the lit places
- **Winter Lights**: no overlap (ends 6 Jan; this opens 22 Jan at the earliest). The lit places are *not* re-lit by this: **Light the Lights is a winter reward and stays one**. This season dresses the **same six decor places** but only where cheap (D5) and the lit strings are **not** a progress system here: no sparks, no dark-to-lit, nothing to finish (the owner wants no new chore list). The existing steady-string look is reused in red and gold so it reads as kin.
- **Valentine's (11 to 17 Feb)**: overlaps in most years (2027: both from 11 Feb; 2032 fully). Recommend **both run, nothing blocks**: decor places differ (Valentine: Neighborhood and Park; this one: Market, Snowville, Neighborhood strings only, so one place can show both with two small merged meshes), the **home flair shows one**: `pickHoliday`'s nearer-holiday rule (winter D24), a tie going to the one that opened first; the Settings pick overrides. Finds: the walk's **total cap stays 2** (`FINDS_A_WALK`), shared between kinds, the kind chosen by the room seed, so both devices agree. This is a rule the L5 job writes and tests; Valentine's V5 must use the same rule (flag to whoever builds either).
- **Hanukkah, Christmas**: no overlap. **The Market's February monthly event** (`2027-02`, Kindness Cap, notes, `?monthly=1`) is a separate errand; it may coexist (different finds and piece); the monthly spots are kept at least 8 m from the lantern spots (tested), as Valentine's D3 does.

### D5. Which places change
Small, and all behind the window. **Nothing in the Fairground** (it is full: 95.8 of 100 kB, 74.3k of 75k triangles, nothing is added there; it is simply not dressed, and the design says so). Per place, one merged solid mesh plus one glow mesh in the existing lazy `holidaydecor` chunk, no colliders, no text, no figures:
1. **Market Square** (the main place): red-and-gold **bunting** (small triangle flags) across the stall rows, **paper lanterns** hung (about 8, round, red with gold caps and a soft glow), and the **paper lion moment** (D7). Market is near its limit: the bunting and lanterns are one shared small geometry, count held under 120 triangles per lantern, and the lion lives in its own lazy bit loaded only in the window.
2. **Snowville**: a **string of lanterns** across the square (the village already glows; reuse the string look, red and gold) and a lantern over each cabin door.
3. **Neighborhood**: lantern **strings** on a few doors and the street, the same pieces as the Valentine bunting count (one place can show both).
4. House, Farm, Park: **nothing** (Park carries Valentine's; Farm is mesh-tight; House has little reason to).
Cost shape: about 500 triangles over three places, at most +1 draw a place, about 2.5 kB gz in the lazy chunk (D14). Reduced motion: lanterns static, no sway; the low rungs draw fewer lanterns and no glow pulse.

### D6. One small earned keepsake
Recommend **one piece, the Lantern Tassel** (id `lanterntassel`, slot `neck`, emoji 🏮, `earned('lanterntassel', 'neck', '🏮', 'lunar', 0, () => phrase('wear.lanterntassel.name'))`; the picture `keepsake`): a thin red cord, one small round paper lantern and a gold tassel, under 120 triangles, no text, not a mask, not a figure, not a character or lucky symbol. Not a collar (the Winter Lights Lantern Charm is on the collar), not money (a red envelope is deliberately **not** used: it is cash given in a family custom, the game sells and sells nothing for money, and a child could read it as a purse). `prize: true`, price 0, never sold, traded or in a code; a `PRIZE_LINES` entry "Earned in Lantern Season". **Three pieces at most; recommended one.** Optional second/third (a gold bunting clip for `head`, and a "lion cap" would need the owner's read) are **left out**: one is plenty. **How it is earned (D9):** find three paper lanterns, two a walk at most, over as many walks as it takes; nothing is lost if missed.

### D7. The paper-lion moment (small, optional, gentle)
In the **Market**, once a walk when the cat first comes within about 10 m of the square's middle in the window, a **paper lion** (a simple red-and-gold frame, one soft drum tap, a short bow-and-shake of about 5 seconds, no scary face, no chase) appears and goes. It is a **picture and one soft sound**, no text, no prompt, no reward, no timer, nothing to miss, and it never chases or looms. Reduced motion: shown standing still for 5 seconds, then gone. **Owner read needed on the whole idea** (D12): a lion dance is a real performance by trained dancers with meaning; a cat-friendly, cartoon "paper lion that bows" is the gentlest form, but it may not be wanted at all, and **the safe fallback is to drop D7 and keep bunting, lanterns and the three finds**. The Fairground does not host it (full).

### D8. Paper lanterns to find or carry
Recommend **find, not carry** (a carried item adds a state and a drop rule to a save the game cannot afford to change): a new find kind `lantern: 'lunar'` in `HOLIDAY_FIND_KINDS`, the same pipeline as the Christmas ornament: about 0.35 across, red or gold, twinkling from 20 m, chime within 6 m, never within 15 m of spawn, no skill. Three hand-placed spots in each of **Market, Snowville, Neighborhood** (`holidayspots.js`), on open ground off colliders. Line: "A paper lantern: 2 of 3", nothing lost, "Back again next Lantern Season" outside the window (winter D5). On the Lantern Festival day (the last day) the game adds nothing special: no countdown, no "last chance".

### D9. How the keepsake is earned
Three paper lanterns kept (`HOLIDAY_FINDS_NEEDED = 3`), each counting on its own walk, one earned bit per year: `holidays.lunar<year>: 1` (bit 0), count in `holidayFinds.lunar<year>` (0 to 3). **The earned piece is kept forever and wearable all year** (winter D5); the next year's count starts again but the piece is already hers (nothing to re-earn, nothing lost). No paws earned or spent, no sparks, no Light-the-Lights tie.

### D10. Animal of the year: **none**
Decision: **no animal-of-the-year story**. Reasons: (1) twelve animals a year means twelve one-line stories, each a small claim about a tradition (which people are "born" in which animal, luck, temperament, which animal is "unlucky") that the owner would need to read, and a wrong or flippant line costs more than the idea earns; (2) the zodiac is a real belief system for some families, and a child should not be told a cat-friendly, simplified, or silly version of it; (3) the cat: the legend of the missing cat is a popular but contested story and **must not be used** (it casts a cat as a loser or a villain, which is the opposite of the game's mood); (4) it costs a year-by-year copy task for ever. **Left out on purpose.** If the owner wants it later, it is a separate pass with the owner's read and a family member who keeps the tradition writing the twelve lines, one table row a year.

### D11. Home flair and Settings
One line, plain words, same in both word sets: **"Happy Lunar New Year! Find the paper lanterns."** (`greeting`, `holidayflair.js:43` gains a branch); a steady strip in red, gold and cream (no flashing), a lantern badge (`aria-hidden`), a red-to-amber header (`#b3261e` to `#d98a1c`, white text; the picture `home`). Colour care: red and gold are warm and festive; **no red-and-black** (D4 of the Valentine ban list), no dragon, no zodiac animal, no Chinese characters on any item (a wrong or decorative character is the commonest harm; none is used). `pickHoliday` must honour the Settings pick for any id in the list (the same generalisation Valentine's D12 asks for; whoever lands first does it once).

### D12. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording about a real tradition needs your read before any build.** Specifically:
- **Who should read it:** the owner first; ideally a person who keeps the tradition (a friend or family member of the family, or a children's-book editor), before L2 (words) and before L3 (the lion). Their changes win over this document.
- **Avoid:** "Chinese New Year" as the one name; any claim about what a symbol "means" or "brings" ("lucky", "wealth", "fortune"); the zodiac and the cat legend (D10); red envelopes and money (D6); characters, fake writing or "Asian-style" fonts; costume, a cat in a stereotyped outfit, any yellow-face or mask character; fireworks and firecrackers (loud, and scary for some players); a calendar of "do and don't" customs; food words that stereotype; any "exotic" or "oriental" wording.
- **Allowed:** lanterns, bunting, red and gold, a paper lion that bows, "family", "together", "new year", "lantern", "light", "happy", fixed short lines the owner has read, a "Back again next Lantern Season" line.
- **Words:** the same fixed lines in both word sets (a series word has no place here), brought by the lazy chunk with `addPhrases`, a banned-word scan as in Valentine's D4 plus `chinese, oriental, asian, lucky, luck, fortune, wealth, zodiac, firecracker, dragon, envelope, ang pao, hongbao` in any child-visible string. About six lines in all (greeting, badge label, the find line, the keepsake name, the prize line, the closed-window line). **Every one goes to the owner's read before L2 starts.**
- **No claim of authority:** nothing says what the game "knows" about the holiday; it is a decorated season with paper lanterns, not a lesson.

### D13. The save
**None expected for the key list**: the piece is a bit in the existing `holidays` record (`lunar<year>`) and the count in `holidayFinds.lunar<year>`, both already top-level keys (`save-keys.json:32-33`). It does **widen the key shape** (`KEY_RE` takes `lunar`) and adds one catalogue id (`lanterntassel`), so by `docs/save-format.md` it **is a `SAVE_FORMAT` bump**, and a sanitizer change. **That bump is batched with E4 (the combined holiday widening: `valentine`, `harvest`, `lunar`, `newyear` in one regex, one bump), not done by this job and not by any slice here before the owner approves it in principle** (CLAUDE.md, the 2026-12-07 exception). Until E4 lands, slices L1 to L4 are all "no visible change" or save-free (L1 can carry the id and the table with the regex and the id left to E4), and only L5 (the finds and the piece) waits for it. No SQL, no live database, no new top-level key.

### D14. Start-up and lazy size
Allowance: **under 0.5 kB** of start-up for the whole season, and I expect about +0.25 kB: the id, the window branch and the 10-row table (about 0.12 kB gz), the `KEY_RE` and settings enum change (0.03 kB), one catalogue row and name (0.1 kB). Everything else is lazy: the lanterns, bunting and lion in the `holidaydecor` chunk (about 2.5 kB gz), the six lines and the flair via `addPhrases` and the lazy flair (about 0.8 kB), the lantern find mesh and the tassel mesh (about 0.9 kB). If start-up overshoots, the lever is the winter plan's: keep only the id and the table in start-up and move the display name to the lazy chunk. The recorded start-up figure changes only with `node scripts/recordstartup.mjs` and the reason, never past 720. Triangles: about 500 over three places plus under 120 on the cat; the Fairground adds nothing.

### D15. The `features/editions.json` line
One new row, `holiday-lunar`, `kind: "feature"`, desc "Lunar New Year: lanterns, bunting, a paper lion, three paper lanterns and the Lantern Tassel (about two weeks from the new moon)", `switches: ["?holiday"]`, `default: "off outside the window; the window itself turns it on"`, status web, ios, android, board, family `on`, swift `missing` with the note "not built; the Swift calendar has no holiday ids" (a **guess**; `test/editions.test.js` fails without the line; the builder checks Swift). `weather-time` (line 76) already lists `?holiday` and `holidayDecor`.

### D16. Co-walk, accessibility, no pressure
Host's clock decides the room's holiday; lantern spots come from the room seed, so both devices agree; a lantern either cat takes counts for both. No flashing, no loud sound (one soft drum tap at most, and the Settings sound choices apply), every piece readable by shape, VoiceOver via `wear.lanterntassel.name`, badge and strip `aria-hidden`, greeting real text, pad and TV reachable. No money, no streak, no missed-day message, nothing expires for what she owns. The lion moment never blocks movement.

### D17. What stays out, on purpose
The zodiac and any animal story, the cat legend, red envelopes and money, firecrackers and loud effects, a lion costume for the cat, characters or fake writing, a shop shelf, a carried lantern (a new save field), a new place or world, the Fairground (full), re-lighting the lit places as a progress system, a countdown to the new year, any "Chinese" label.

## Tests (the winter and Valentine lists, trimmed)
The dates table: every year in the table is present for `TABLE_YEARS_AHEAD`; window edges (eve closed the day before, eve open, Lantern Festival open, the next day closed; a table year, a year off the table → fallback); the override pins `lunar`; sanitize and union with `lunar` keys (hostile keys dropped); the banned-word scan (D12) on every child-visible string, every new id with a base and an everyday entry; lantern spots in bounds, off colliders, 15 m from spawn, 8 m from the monthly spots; the Valentine overlap rule (D4: cap 2 total, seeded choice, both devices agree); the keepsake fits the dressing room (`giftwearfit` pattern); the Fairground builds nothing in the window; **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; Settings `off` builds nothing; `test/htmlsink.scan.test.js` unchanged (no player text in HTML); co-walk agreement; `npx vitest run test/editions.test.js` passes.

## Build plan (five slices, one builder job each, all behind the window and `?holiday=lunar`)
Each leaves the game releasable (a closed window builds nothing).
1. **L1: the calendar.** `lunar` in `HOLIDAY_IDS` (appended), the `LUNAR_NEW_YEAR` table and its `holidayWindow` branch with the 10 rows each **read off the HKO table and the source named in the commit**, the fallback, the window and table tests, the `editions.json` row, the Settings enum. No visible change. No `KEY_RE`, no catalogue id, no format bump (E4).
2. **L2: the words. BLOCKED until the owner has read the lines (D12).** The six fixed lines in a lazy chunk by `addPhrases`, the everyday-set entries, the banned-word and parity tests. No visible change.
3. **L3: home flair and decor.** Greeting, strip, badge, header, `pickHoliday` generalised; Market and Snowville and Neighborhood bunting and lanterns, reduced-motion and low-rung rules, phone and TV pictures. The lion moment is a **separate, last piece of this slice and may be dropped on the owner's word** (D7).
4. **L4: the lion (optional).** Only if the owner reads and keeps D7.
5. **L5: lanterns, the keepsake, the release pass. Waits for E4's save-format bump.** The `lantern` find kind and spots, the counter, `lanterntassel` mesh and row, `KEY_RE` and `PRIZE_LINES` (inside E4's one widening), the Valentine overlap rule, co-walk, flat-trace unchanged, the picture review. Starts by re-reading `docs/save-format.md` and stops and reports if E4 has not landed.

## Not in scope
Real-world money, trading, a shop, a calendar screen, any animal or zodiac story, a new place or world, a Fairground change, any change to Light the Lights or the monthly event.

## What the owner must decide
(1) **Read the wording and the idea of a paper lion (D7, D12) before anything is built**, and say who else reads it. (2) The **window** (eve to Lantern Festival, 16 days, D2) and that Valentine's can overlap it (D4). (3) **No animal of the year** (D10). (4) The **table dates**: the five rows with no named source in my notes are verified by the L1 job against the HKO table (D2). (5) The one piece (the Lantern Tassel) and that the save bump waits for E4 (D13). Everything else (colours, places, the name "Lantern Season") is a default.
