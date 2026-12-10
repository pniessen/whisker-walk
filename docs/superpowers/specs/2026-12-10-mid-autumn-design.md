# Mid-Autumn Festival, a night of lanterns and moon-gazing (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no save change. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`) and its siblings (Lunar New Year, Diwali, Harvest Moon): kind, nothing scary, no countdown pressure, no real money, nothing sold for money, no new place, built from what exists. `grep -rli "mid-autumn" docs/superpowers/specs` was empty before this file (checked 2026-12-10).

**OWNER READ REQUIRED BEFORE ANY BUILD (D12).** The Mid-Autumn Festival is a real festival, kept by Chinese and Vietnamese families (Tết Trung Thu, a children's lantern festival) and others, each in their own way. Every word and picture here that touches it needs the owner's read, and ideally the read of someone who keeps it, before slice MA2 (the words) and MA3 (the look). Nothing here should be built from this document alone.

Pictures (flat HTML and SVG sketches, not 3D renders; HTML in git, the `.png` beside them gitignored by `.gitignore:76`, named in the PR): `tools/verify/mid-autumn/pond.html` (the moon-gazing spot), `lanternpath.html` (the lantern path and the plate of round treats), `shelf.html` (the three keepsakes). Shared drawing helpers in `common.js`; rendered at 1280x800 / 1280x640 with `scripts/record-page.mjs`.

## What exists today (read before writing)

- `src/holidays.js:15` `HOLIDAY_IDS` (winter, christmas, hanukkah; the other designed ids are appended by their builds), `:26` the moving-date table style (`HANUKKAH_FIRST_NIGHT`, "a table, never a calculation"), `:39` `HANUKKAH_FALLBACK`, `:55` `holidayWindow`, `TABLE_YEARS_AHEAD = 8` (a test holds the owner to it).
- The one-year calendar (`2026-12-10-holiday-calendar-design.md`): D1 / C0 gives every id an "own day" for the home flair; D6c the walk's shared find cap of 2; section 3 the one batched save step; section 5 the gaps (**12 Aug to 21 Sep is a gap**) and the crowding table.
- Harvest Moon (`2026-12-09-harvest-moon-design.md`): fixed window 22 Sep to 15 Nov, shelf from 15 Sep, dresses the **Neighborhood, Farm and Park**; in the Park a big low harvest moon over the pond, a lantern string on the bandstand, a hay-bale bench; moon lantern finds; `moonlanterncollar`, `littleharvestmoon`. Ban list: no faces on the moon, nothing dim or spooky.
- Lunar New Year (`2026-12-09-lunar-new-year-design.md`): `lanterntassel` (neck, earned), `lanterncharm` (collar, Winter Lights); lantern find kind; ban on characters, zodiac, the cat legend, fireworks, money.
- Monthly finds (`src/monthly.js:16-27`, behind `?monthly=1`): September `acorn` in the **Treehouse** (Acorn Satchel, back), October `pumpkin` in the **Farm** (Pumpkin Hat, head); July `fireflylantern` is a neck piece in July only.
- Moonlit Masquerade (28 Oct to 3 Nov) and Diwali (earliest first day 14 Oct, 2028).
- The Moon world is flag-only (`src/world/areas.js:71`, `?moon=1`, no catalogue row), so nothing is placed on it. Decor goes in **Park, Neighborhood, Seaside** (all public, none a BLOCKED row in `docs/beauty-backlog.md`; Seaside is triangle-tight, 3.8k left, so it gets colour only).
- `SAVE_FORMAT = 10` (`src/saveformat.js:10`): format 10 went to Snowville's story record (`docs/save-format.md:60`), so the holiday step this design needs is **format 11 or later**, not "10" as the calendar spec says.

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **"Mid-Autumn"**, on screen **"Happy Mid-Autumn!"** (greeting), "Mid-Autumn" in the Settings row and the badge. A night, not a season: the moon is full, paper lanterns hang along a path, a plate of round treats is left out, and the cat sits and looks up. **Not** "Moon Festival" as the one name (it is the same festival, but "Mid-Autumn" is the name used in both Chinese and Vietnamese families' English). Korea's Chuseok and Japan's Tsukimi are related but different festivals; the game names neither and claims nothing about them.

### D2. How the date is held
A **table by year, never a calculation** (the Hanukkah model; `Intl`'s Chinese calendar differs by device and time zone, see Lunar D2). `MID_AUTUMN_NIGHT = { year: [month, day] }`: the date of the full-moon night (the 15th day of the 8th lunar month) in the family's local calendar. Frozen, 2027 to 2036 at build, one test holds `TABLE_YEARS_AHEAD`.

**Honest status of every row.** This session had **no web access** (search and fetch were refused), so **no row is checked against a published calendar**. Each was computed offline: new moons by Meeus, *Astronomical Algorithms* ch. 49 (mean phase plus the main periodic terms), taken on the China Standard Time (UTC+8) day; the 8th month taken as the lunar month containing the September equinox (Meeus ch. 27); the night = new-moon day + 14. The script is a throwaway (`/tmp/ma.mjs`, not committed). Every computed date also matches the one I remember from public calendars; that is memory, not a source. **MA1 must read every row off a named source before merge** (suggested, as Lunar D2: the Hong Kong Observatory Gregorian-Lunar Calendar Conversion Table, hko.gov.hk, plus timeanddate.com's Mid-Autumn Festival page) and name the source per row in the commit. A row that cannot be confirmed is **left out** and the fallback covers it.

| Year | Full-moon night | Weekday | Window (night -2 to +2) | Status |
|---|---|---|---|---|
| 2026 | 25 Sep | Fri | 23 to 27 Sep | computed + remembered; **verify** (not built: before any build can land) |
| 2027 | 15 Sep | Wed | 13 to 17 Sep | computed + remembered; **verify** |
| 2028 | 3 Oct | Tue | 1 to 5 Oct | computed + remembered; **verify** |
| 2029 | 22 Sep | Sat | 20 to 24 Sep | computed + remembered; **verify** |
| 2030 | 12 Sep | Thu | 10 to 14 Sep | computed + remembered; **verify** |
| 2031 | 1 Oct | Wed | 29 Sep to 3 Oct | computed + remembered; **verify** |
| 2032 | 19 Sep | Sun | 17 to 21 Sep | computed + remembered; **verify** |
| 2033 | 8 Sep | Thu | 6 to 10 Sep | **uncertain**: the new moon (23 Sep) and the equinox fall on the same China day, so my month rule gave 7 Oct; 8 Sep is what I remember and what the 2033 leap-month arrangement implies. **Verify first**; if it cannot be settled, leave the row out |
| 2034 | 27 Sep | Wed | 25 to 29 Sep | computed + remembered; **verify** |
| 2035 | 16 Sep | Sun | 14 to 18 Sep | computed + remembered; **verify** |

(Weekdays in the table are computed from the dates; the 2033 weekday above is for 8 Sep.) Rows for 2036 onward (and 2026 if wanted) are the builder's, from the same source. **Fallback** outside the table: one fixed five days, **20 to 24 Sep** (`MID_AUTUMN_FALLBACK = { month: 9, day: 20, days: 5 }`, the `HANUKKAH_FALLBACK` model; inside the festival's usual range, 8 Sep to 7 Oct).

### D3. The window and the switch
Recommend **five days: the night minus 2 through the night plus 2**, inclusive (`from = at(y, m, d - 2)`, `to = at(y, m, d + 3)`, `to` exclusive). Reason: families keep the night itself, some the day before or after; two days either side also absorbs a one-day error in the table, as Diwali's wider week does. **No shelf** (D6): nothing is sold, so `shelfOpen` does not apply. It never crosses a year end (earliest 6 Sep, latest 5 Oct). Switch: `?holiday=midautumn` through `parseOverride` the moment the id is listed (lowercase letters only, safe for `KEY_RE`); `?holiday=off` already closes it; the Settings "Holiday decorations" row gains **Mid-Autumn** (`HOLIDAY_DECOR`, clamped to `auto`). No `&night=` companion. The game never says "night 3 of 5" and nothing counts days.

### D4. Its own id, a night inside Harvest Moon, or not worth one? Recommend: **its own id `midautumn`**
The three options, one line each:
1. **A night inside Harvest Moon's window: rejected.** Harvest's window is fixed (22 Sep to 15 Nov). The festival's night moves between 8 Sep and 7 Oct, so over 2027 to 2035 its five-day window lies **wholly outside Harvest in 2027, 2030, 2032, 2033 and 2035**, partly inside in 2029 (20 to 21 Sep before, 22 to 24 inside), and wholly inside only in 2028, 2031 and 2034. A moving night cannot live in a fixed window, and Harvest's own spec forbids a calculated moon date (its D17).
2. **Not worth a separate id (a Harvest greeting line): rejected.** It would be a Harvest line that shows in only three of nine years and names a real festival inside a holiday whose D1 says "no religious or national content". It would also lose the 12 Aug to 21 Sep gap-filler (below), and give a family who keeps the festival no moment of their own.
3. **Its own id: recommended.** Reasons: (a) it fills the calendar's September gap in four years of nine (the calendar spec, section 5); (b) it has the same machinery as Diwali (a moving table, a short window, a flair), so it is cheap; (c) it needs no new place, no find kind and no shared cap (D7); (d) it keeps Harvest's ban list and Lunar's ban list intact instead of stretching either.

**What it does not duplicate.** Harvest's moon (a decor disc) is **shared, not doubled** (D9): one moon per place. Harvest's lantern *finds* and Lunar's lantern *finds* are finds; this has none (D7). Lunar's `lanterntassel` is a neck piece; none of the three pieces here is a lantern on the neck or a lantern charm on the collar (D5). The July firefly lantern is a July collar piece, and its shape (a glowing jar) is not repeated.

### D5. Pieces (three, all earned, none sold)
Recommend **three earned keepsakes, no shop shelf** (the picture `shelf`). A shelf would put a fifth open shop on the busy autumn and ask paws of a family for a festival they may keep; Lunar's D17 and the winter rules also say "earned, not sold" for a keepsake of a tradition. Each is `prize: true`, price 0, never sold, traded or in a code; each gets a `PRIZE_LINES` entry "Earned at Mid-Autumn". Under 120 triangles each, no text, no writing, no figures. Meshes in the existing `hats.js`, `foundneck.js`, `foundbody.js`.

| Piece | id | Slot | Bit | Look | Not a duplicate of |
|---|---|---|---|---|---|
| **Moon Clip** | `moonclip` | head | 0 | a small cream full-moon disc on a rust band, soft steady halo, no face | Little Harvest Moon (a back float); Pumpkin Hat is a head piece too, but a pumpkin, and earned in October |
| **Round Treat Charm** | `roundtreatcharm` | collar | 1 | a small round golden cake on a cord, a ring and six dots pressed into it (a pattern, **no writing or characters**) | Moon Lantern Collar and Lantern Charm are lanterns |
| **Moonlit Knit** | `moonlitknit` | body | 2 | a night-blue soft knit with one cream moon and a few stars | Harvest Knit Vest (mustard); no garment of any culture |

Slots chosen to avoid the neck (Lunar Tassel, Leaf Scarf, Plaid Scarf) and the back (Little Harvest Moon, Acorn Satchel, Apple Basket, Diwali's pieces). **How they are earned (D7):** three quiet deeds, one per piece. The Moon Clip is also the one most likely to be picked up by a player who only does one thing. Three pieces is the middle of the "3 to 5" range on purpose: this is a night, not a season. Kept forever, wearable all year (winter D5).

### D6. No shop, no paws
Recommend **no shelf, no paws earned or spent**. Reason above (D5). The home shows no "shop" mention for this holiday; the Menu header and flair do.

### D7. How the pieces are earned: three quiet deeds, no finds
Recommend three deeds instead of the find-three-things pipeline (no find kind, so **no share of the walk's 2-find cap**, calendar D6c, and no `holidayFinds` count):
1. **Look at the moon** (Moon Clip): the cat sits still on the pond bank at the moon-gazing spot (idle for about 6 s inside 2 m; the existing idle state, the builder checks which). A soft line, "A quiet look at the moon", and the clip is hers.
2. **Sit by the treats** (Round Treat Charm): sit beside the plate of round treats on a Neighborhood front step. **Nothing is eaten, handed out or bought**; it is to look at (as Diwali's sweets stall).
3. **Walk the lantern path** (Moonlit Knit): pass all seven posts of the lantern path in one walk, in either direction.

Each deed is one walk's action, so **no progress is saved between walks**; the only thing that persists is the earned bit (D13). Nothing is lost if missed; outside the window "Back again next Mid-Autumn". No paws, no timer, no "last night" message; the night itself is not special in code (all five days are equal). Spots are hand-placed in `holidayspots.js`, in open ground, off colliders, 15 m from spawn, and at least 8 m from the Park's and Neighborhood's Harvest and monthly spots (tested).

### D8. Greeting and home flair (both word sets)
One line, plain words, the same in both word sets (it is a real festival, not a series word): **"Happy Mid-Autumn! The moon is full."** (`greeting`, `holidayflair.js:43`, one branch). A steady strip of dots in cream, amber and night blue (no flashing); a badge of a cream moon beside one small paper lantern (`aria-hidden`); a night-blue to amber menu header (`#16213f` to `#b36b1a`, white text, above 4.5:1 at the amber end; the greeting sits on the existing dark pill). Colours are cream, amber and night blue, **not red and gold** (that is Lunar's, and a different tradition's look). The Clan and everyday sets differ only in the place line (winter D9).

### D9. The places: where the decor goes and what it costs
Recommend **three places**, colour or shader only where tight. Numbers are planning estimates (as Harvest D9), measured at MA3 and then pinned, never raised; each is merged or instanced, no colliders, no text, no figures, a seeded stream of its own, a closed window builds nothing.

| Place | What | Triangles | Draws | Note |
|---|---|---|---|---|
| **Park** (pond) | the big moon over the pond with a soft **moon path** on the water; the **lantern path** (seven posts, one lantern each, flat glow pools on the ground); the moon-gazing bank | about 520 | +3 | **one moon per place**: if Harvest's low pond moon is also open (D10), this does not add a second disc, it adds the water path and tints the existing one |
| **Neighborhood** | one short string of paper lanterns along one roof edge; **a plate of round treats** on one front step (about 8 m from Harvest's apple basket) | about 300 | +2 | merged; Harvest's string is on other roof edges |
| **Seaside** | **colour only**: a soft moon-path tint on the existing water material, no new geometry, no new draw | 0 | 0 | Seaside has 3.8k triangles left (`docs/beauty-backlog.md`): nothing is added; if even a tint is not free at MA3, drop Seaside |

Nothing in the Farm (mesh-tight, Harvest's), the Treehouse (September's acorn place), the Market and Old House (Lunar, Diwali), the Fairground (full), the Moon (flag-only), or any triangle-tight place. About **3 kB gz** in the existing lazy `holidaydecor` chunk. The Park and Neighborhood have room (Harvest D9: 11,786 and 29,600 triangles of headroom before Harvest, about 2,400 and 600 after it).

### D10. Harvest Moon's moon and lanterns: shared, not doubled
In the years the two windows meet (2028, 2029 for 22 to 24 Sep, 2031, 2034), the Park already carries Harvest's moon and a lantern string on the bandstand. Rule, one line: **one moon disc per place; Mid-Autumn adds only its water path, its lantern path and its tint; it replaces nothing of Harvest's and never stacks a second moon.** When Harvest is closed (2027, 2030, 2032, 2033, 2035) the Mid-Autumn build draws the disc itself with the same builder. The Neighborhood roof string is a different edge from Harvest's and is tinted from the same lantern palette. Test: in a year with both open, the Park holds exactly one moon mesh.

### D11. Reduced motion, quality rungs and gentleness
- **Reduced motion:** nothing in this holiday moves except the water path's very slow shimmer (under 0.5 Hz); it is a static soft strip with reduced motion. Lanterns are steady, never swaying. The moon never moves.
- **Low rung (`sparse`):** four of seven lanterns on the path, the water path is a flat strip, lantern glows become one flat colour on the lantern (no additive sprite, one draw fewer), the Neighborhood string is dropped. **Bare rung:** decor off entirely, as Harvest D10 and today's decor, and the three deeds stay off with it (nothing to see; the pieces come next year, nothing is lost). The iPad 7 lowest-rung smoke (as Harvest H9e) runs at MA5.
- **Gentle:** moon has no face (craters only); lanterns are steady and warm, never dim or flickering; nothing near the cat's path that can be knocked over; no sound beyond the one soft find-style chime at a deed (reusing the existing chime); no fireworks, no firecrackers, no flames the cat can touch (the lanterns are paper-and-glow, as Diwali's rule), nothing that "goes out".

### D12. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording and pictures about a real festival need your read before any build.**
- **Who should read it:** the owner first, then **one person who keeps the festival, ideally two, from different traditions** (a Chinese family and a Vietnamese family keep it differently; a teacher or a children's-book editor also works), before MA2 (words) and MA3 (look). Their changes win over this document.
- **Name it kindly and accurately:** "Mid-Autumn", the name families use; never "Chinese Moon Festival" as the only label, never "Asian", "oriental" or "exotic". The game never says what the festival is "about" (no story, no legend of a moon lady or hare, no history), never says "everyone does" anything, and never claims it is a harvest festival (it is also that for some; the game leaves it).
- **Avoid:** any legend or character (the moon lady, the moon hare, the archer), a cat or rabbit in costume, any traditional garment or hat, characters, fake writing or "Asian-style" fonts anywhere (the round treat has a **pattern, never characters**), red-and-gold as a "Chinese" palette, naming any treat on screen ("mooncake" is the real word and is used only in the code and this document; whether to show it is the owner's choice), egg yolk or any filling named, **alcohol or tea-wine** of any kind (none appears), real brands or a box that could read as one, fireworks, lantern riddles, a lantern shaped like an animal, "reunion" or "wish" as a claim about what a lantern does, "lucky", "luck", "fortune", "wealth", money or red envelopes.
- **Allowed:** "Mid-Autumn", "happy", "moon", "full", "lantern", "paper lantern", "round", "treats", "family", "together", "quiet", "look up", cream and amber and night blue, a plate of round treats **to look at**, a path of steady lanterns.
- **Words:** about **eight** fixed lines (greeting, badge label, the settings label, the gaze line, the plate line, the path line, the closed-window line, the three piece names and prize line), the same in both word sets, brought by the lazy chunk with `addPhrases`, a banned-word scan as Lunar D12 and Diwali D13 plus `chinese, vietnamese, oriental, asian, exotic, mooncake, chang, hare, rabbit, wine, wish, lucky, luck, fortune, reunion, firework` in any child-visible string. **Every line goes to the owner's read before MA2 starts.**
- **No claim of authority:** the game is a decorated night with a quiet look at the moon, not a lesson.

### D13. The save step (a new holiday id touches the sanitizer and the save format; **not built here**)
A new id **does** touch the record sanitizer: `midautumn` must join `SAVE_HOLIDAYS` and `KEY_RE` (`src/foundwear/holidaywear.js:121-122`), three rows join `HOLIDAY_WEAR_HELD` (`moonclip`, `roundtreatcharm`, `moonlitknit`), and by `docs/save-format.md` a new catalogue id is a `SAVE_FORMAT` bump. **No new top-level key**: the bits live in `holidays.midautumn<year>` (a 0 to 7 mask, bits 0 to 2, mask of three deeds); **no `holidayFinds` count** (D7). Recommend it rides the **one batched holiday step** (the calendar spec's section 3: `lunar`, `diwali`, Cat Day, Kwanzaa) as an extra token and three rows, so families' saves change once. **Format 10 is already Snowville's**, so the step is **format 11**; the build says so and re-reads `docs/save-format.md` first. Needs the owner's approval in principle (CLAUDE.md, the 2026-12-07 and 2026-12-09 holiday exceptions). No SQL, no live database. The slices that need no save (MA1 to MA4) are releasable without it; only MA5 (the deeds and the pieces) waits.

### D14. Settings, co-walk, accessibility, no pressure
- **Settings:** one more choice in "Holiday decorations", hides flair and decor, never anything owned (D3).
- **Co-walk:** the host's clock decides the room's holiday; decor and deed spots come from the room seed so both devices agree; a deed done by either cat counts for that player only (the spots are the same, each player's bit is their own save). A guest outside the window sees the host's decor and keeps what they earn.
- **Accessibility:** no flashing; every piece readable by shape (a disc, a round cake, a knit); badge and strip `aria-hidden`, the greeting real text; VoiceOver names via `wear.<id>.name`; a deed is not a reflex test, so pad and TV can reach it; the sit deed has a visible, calm cue (a gentle halo around the spot), no countdown.
- **No pressure:** no streak, no missed-day message, no "last night", nothing expires for what is owned, no money.

### D15. Where it sits in the one-year calendar
Added row for `2026-12-10-holiday-calendar-design.md` section 1: `midautumn` | Mid-Autumn | designed | night -2 to +2 (five days, 6 Sep to 5 Oct) | **no shelf** | **moving**: `MID_AUTUMN_NIGHT`, every row "verify" | Park, Neighborhood, (Seaside colour) | three deeds, no finds | three earned pieces, no shop.
- **Against Harvest Moon:** overlap (D4) in 2028, 2031, 2034 fully, 2029 on 22 to 24 Sep. **Both run**; no shared find cap because Mid-Autumn has no finds; the decor rule is D10. For the home flair the calendar's C0 gives `ownDay('midautumn')` = the night from the table; Harvest's own day is 22 Sep, so the short window wins every day it is open (the night is at most 8 days from 22 Sep in 2029, and the window's days are nearer the night than Harvest's own day except 20 to 21 Sep, which are before Harvest opens anyway). The Menu header names both (`other` is a list in C0).
- **Against Moonlit Masquerade (28 Oct to 3 Nov):** **no overlap** (latest window end 5 Oct). **Against Diwali** (earliest first day 14 Oct, 2028): none.
- **Against the monthly finds:** September's acorn hunt (Treehouse, back) overlaps every September window: different place, different slot, no clash. October's pumpkin hunt (Farm, Pumpkin Hat, head) overlaps 1 to 5 Oct 2028 and 29 Sep to 3 Oct 2031: different place (Farm vs Park/Neighborhood); the **Moon Clip and Pumpkin Hat are both head pieces** earned in the same week: different silhouettes (a disc clip vs a pumpkin), recommend keep. November's leaf hunt does not overlap. July's firefly lantern does not.
- **What it does to the busiest nights:** **nothing on the worst one**: the 28 Oct to 1 Nov four-way crowd is untouched (nothing here after 5 Oct). It **adds a third open thing** on 2028 1 to 5 Oct, 2029 22 to 24 Sep, 2031 29 Sep to 3 Oct and 2034 25 to 29 Sep (Harvest, a monthly hunt, Mid-Autumn): three is what December already is, and Mid-Autumn asks for no find, so a 9-year-old has only deeds to do if they want them. It **fills the gap** of 12 Aug to 21 Sep in 2027, 2030, 2033 and 2035 (windows wholly inside it) and part of 2032.
- **Shop:** adds nothing to any shelf, so the busy-shelf weeks (21 Oct to 1 Nov) are unchanged.
- **`HOLIDAY_IDS` order:** appended in build order after the ids ahead of it; nothing on screen depends on order once C0 lands (calendar D7).

### D16. `features/editions.json`
One new row at build, `holiday-midautumn`, `kind: "feature"`, desc "Mid-Autumn: a night of paper lanterns, a moon over the pond and three quiet keepsakes (five days around the full moon)", `switches: ["?holiday"]`, `default: "off outside the window; the window itself turns it on"`, status web, ios, android, board, family `on`, swift `missing` ("not built; the Swift calendar has no holiday ids", a guess the builder checks). `test/editions.test.js` fails without it.

### D17. What stays out, on purpose
Any legend, story or character; mooncake as a named, shown or eaten thing; alcohol and tea-wine; fireworks; lantern riddles; animal lanterns; red-and-gold; any writing; a shop shelf; finds or a carried lantern; a calculated date; hemisphere detection (the date follows the device's calendar; a southern-hemisphere family sees the festival on its real day, since it is lunar, not seasonal, so no note is needed); a new place or world; the Moon (flag-only); the Fairground; any change to Harvest Moon, Lunar New Year, the monthly events or Light the Lights.

## Tests (the winter, Lunar and Diwali lists, trimmed)
Table: every year from the build's year to `TABLE_YEARS_AHEAD` present; window edges (night -3 closed, -2 open, +2 open, +3 closed; a table year; a year off the table goes to the fallback 20 to 24 Sep); no shelf; override pins `midautumn`, `off` closes it; sanitize and union with `midautumn` keys (hostile keys dropped, mask 0 to 7); banned-word scan (D12) on every child-visible string and base plus everyday entries; spots in bounds, off colliders, 15 m from spawn, 8 m from Harvest and monthly spots; one moon per place with Harvest open (D10); nothing builds in the Farm, Treehouse, Market or Fairground, or outside the window, on the bare rung, or with Settings `off`; reduced motion builds a static water path; every piece fits the dressing room (`giftwearfit` pattern); co-walk agreement; **the frozen flat-trace fixtures byte-identical**; `test/htmlsink.scan.test.js` unchanged; `npx vitest run test/editions.test.js`.

## Cost against the 720 kB start-up ceiling
Allowance for the whole festival: **under 0.5 kB start-up**, expected about **+0.2 kB** (the id, the 10-row table and window branch about 0.12 kB gz; three catalogue rows and names about 0.08 kB); everything that draws is lazy: decor about 3 kB gz in `holidaydecor`, the lines and flair about 0.9 kB, three cat meshes about 1.4 kB. About 820 triangles over two places and 0 in Seaside, at most +3 draws in a place. The lever if start-up overshoots: keep only the id, the table and the ids in start-up and bring the names in the lazy chunk. The recorded figure changes only with `node scripts/recordstartup.mjs` and the reason, never past 720.

## Build plan (five slices, one builder job each, all behind the window and `?holiday=midautumn`)
Each leaves the game releasable (a closed window builds nothing). **Merge by** the day before the first window opens: first useful year **2027 (13 Sep, merge by 12 Sep 2027)** if the owner has read it by August and the Harvest H9a to H9b and C0 builds are in; otherwise **2028 (1 Oct, merge by 30 Sep 2028)**.
1. **MA1: the calendar.** `midautumn` appended, `MID_AUTUMN_NIGHT` (each row read off two named sources, named in the commit; an unconfirmed row left out; 2033 first), fallback, window branch, window and table tests, Settings enum, `editions.json` row. No visible change.
2. **MA2: the words. BLOCKED until the owner (and the reader, D12) has read the lines.** Lazy `addPhrases`, everyday entries, banned-word and parity tests.
3. **MA3: flair and decor. BLOCKED until the owner has seen the pictures.** Greeting, strip, badge, header, `pickHoliday` generalised (C0); Park and Neighborhood decor, Seaside tint if free; one-moon rule; reduced motion and low rungs; budget rows re-measured; phone and TV pictures.
4. **MA4: the three meshes** (Moon Clip, Round Treat Charm, Moonlit Knit) in the held list, dressing-room fit, pictures. No save.
5. **MA5: the deeds and the release pass. Waits for the batched holiday save step (format 11).** Spots, the three deeds, the bit, `PRIZE_LINES`, co-walk, flat-trace unchanged, iPad 7 lowest-rung smoke, owner picture review. Starts by re-reading `docs/save-format.md` and stops and reports if the step has not landed.

## Not in scope
Real-world money, trading, a shop, a calendar screen, any story of the festival, any new place or world, any change to the other holidays, any code.

## What the owner must decide
(1) **Read the words and the idea (D12)** and say who else reads it, ideally one Chinese and one Vietnamese family. (2) **Its own id `midautumn` (D4)**, not a night inside Harvest Moon. (3) **The dates (D2)**: every row is "verify" (no web access here); 2033 is the uncertain one. (4) **The window**: five days around the night (D3). (5) **Three earned pieces and no shop (D5, D6)**. (6) **The save**: approve in principle the one extra token and three rows in the batched **format 11** step (D13). (7) First year: **2027 if you read it by August, else 2028**. Everything else (colours, the Seaside tint, the three places) is a default.
