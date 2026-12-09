# Valentine's Day as a friendship day (design)

Status: DESIGN ONLY, 2026-12-09. No code, no test, no fixture changed. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold. This one adds a fifth rule: **friendship and kindness, not romance**. No couples, no "crush", no "be mine", no kissing; a heart here is a card, a small gift, a thank-you.

Sister designs: winter (in main, `2026-11-27-holiday-merch-design.md`) and Harvest Moon (open PR, `docs/superpowers/specs/2026-12-09-harvest-moon-design.md` on `origin/holiday-autumn-design`). A New Year design is queued (`holiday-new-year-design`). Ids are lowercase and appended, so the three agree (D2, D13).

Pictures: `tools/verify/valentine-mockups/` holds three flat 2D mock-ups (HTML in git, `*.png` gitignored by `.gitignore:76`, named in the PR): `home.html` (the header, greeting, strip and badge), `card.html` (a card on a bench, a stray reading the note), `keepsake.html` (three hearts in the park, the Friendship Charm). They are HTML and SVG sketches, not 3D renders.

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` `holidayWindow(id, y)` returns `{from, to}` in local midnight, `to` exclusive, `null` for an unknown id; `:80` `parseOverride` (`?holiday=<id>|off`, accepts any id in `HOLIDAY_IDS`); `:102` `holidayOn`; `:117` `shelfOpen` (window plus `SHELF_LEAD_DAYS`); `:119` `activeHolidays` (the ids in window, in `HOLIDAY_IDS` order); `:126` `holidayYear`.
- Wear: `src/foundwear/holidaywear.js:26` `HOLIDAY_WEAR` (`earned(...)` rows with `holiday` and `bit`, `sold(...)` rows with `season` and `price`); `:76` `KEY_RE` names the three ids; `:119` `HOLIDAY_FINDS_NEEDED = 3`; `:156` `holidayPiecesOwned` rebuilds owned pieces from the `holidays` record; `:167` `withHolidayBit`; `:186` `PRIZE_LINES` ("Earned at Christmas").
- Gift events: `src/giftevents.js:57` `eventWindowOpen(id, now)` reads local time; the only event is the birthday (`:20`), switched on by a redeem code. A Valentine window is a **calendar** window, so it uses `holidays.js`, not this table (D1).
- Finds and decor: `src/world/holidayfinds.js:24` `HOLIDAY_FIND_KINDS` (`ornament`, `dreidel`, `gelt`, `snowstar`), `:25` `FINDS_A_WALK = 2`; `src/world/holidaydecor.js:39` `DECOR_PLACES` (neighborhood, house, market, farm, park, snowville); hand-placed spots in `src/world/holidayspots.js`.
- Flair: `src/ui/holidayflair.js:25` `pickHoliday` (its `on` list is every id except `winter`; the Settings pick is honoured only for the literals `christmas` and `hanukkah` at `:29`), `:43` `greeting`; Settings `holidayDecor` and its list at `src/settings.js:58`.
- Gifts already exist: `src/gifts.js:1-30` (v18 "Gift Paws": a gift left at a scenic spot, kept in the save as `state.gifts`, found on a later walk by a **ghost or a wandering stray cat**, at most one found per walk, seeded so a room's clients agree); the cap is `GIFTS_MAX = 8` (`src/progcatalogue.js:221`).
- **The February monthly event already exists.** `src/monthly.js:17` has `2027-02`: five paper `note` finds in the **Market**, piece **Kindness Cap** (`kindnesscap`, head, `src/monthly.js:33`), behind `?monthly=1` (default off, `src/monthly.js:1`); its count is saved in the `monthly` key (`src/monthlysave.js:1`, format 6). The Valentine holiday must not collide with it (D3).
- Word sets: `src/wordset.js` (the ONE door; "a set may also carry PHRASES", `:25`). Lines are `clanphrases.js` entries read through `phrase()` (`src/clanphrases.js:752`); a lazy chunk can bring its own lines with `addPhrases` (`:741`), so they stay out of the start-up download. **There is no `src/words.js`** in this repository: "kind notes via words.js" in the brief means this path (D8).
- Save: `docs/save-format.md` (`SAVE_FORMAT = 8`, `src/saveformat.js:10`; the key list for format 8 is `test/fixtures/save-keys.json:480`). `holidays` and `holidayFinds` are already top-level keys (`save-keys.json:32-33`). A new catalogue id with no new key is **also a bump** (`docs/save-format.md`, "What the number does" section above it), the test cannot see it.
- Budgets: start-up `test/fixtures/startup-kb.json` = 625.93 kB gz with 0.5 kB slack (the Harvest spec quotes 665.7; the file is the truth, re-read at build); Neighborhood 402/450 meshes and 40,386/70,000 triangles, Park 178/210 and 28,214/40,000 (`docs/beauty-backlog.md:113-114`, measured 2026-11-26); Farm is mesh-tight (`:123`); Market is at 75 of 100 kB (per the Harvest spec, not re-measured here).

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **"Friendship Day"**, a fourth holiday id `valentine` on the existing machinery. Its name on screen is **Friendship Day**, not "Valentine's Day" (the id is lowercase `valentine` for the calendar and the `?holiday=` switch, never shown to the child). The idea: for a week, the cat writes cards and leaves small gifts for friends and strays, finds three paper hearts, and earns one keepsake. Reason: the players are 11 and 9; "friendship" is real for both, and a card or a gift is something a child can do, where romance is not the game's business. It is a **calendar holiday** (`holidays.js`), not a gift event (`giftevents.js:57` is for a one-off party a code switches on).

### D2. Window, switch, yearly recurrence
Recommend a **fixed window, 11 Feb to 17 Feb inclusive** (7 days, three either side of the 14th), local clock, every year, **no shelf lead** (nothing is sold, so `shelfOpen` is unused):

| id | from | to (exclusive) | length |
|---|---|---|---|
| `valentine` | 11 Feb | 18 Feb | 7 days |

One more branch in `holidayWindow` (`src/holidays.js:55`): `if (id === 'valentine') return { from: at(y, 2, 11), to: at(y, 2, 18) };`. Nothing moves, so no table. The window sits inside one calendar year, so none of the New-Year-spanning handling is needed (`holidayOn` already tries `y-1, y, y+1`, `:102`). **No overlap** with any other holiday: Winter Lights ends 6 Jan (`:55`), Harvest Moon ends 15 Nov, Hanukkah and Christmas are December; a New Year design ends in January. `HOLIDAY_IDS` gains `'valentine'` **appended at the end** (so `activeHolidays` order for the old ids is unchanged and the Harvest and New Year ids can append in either order). **Switch:** `?holiday=valentine` works the moment the id is in the list (`parseOverride`, `:80`, tests `HOLIDAY_IDS.includes`); `?holiday=off` already turns every holiday off. Known limit: the device's calendar decides, as for the others; a wrong clock only moves the week, nothing is lost.

### D3. How it differs from the February monthly event
The `2027-02` monthly errand (Market notes, Kindness Cap) runs 1 to 28 Feb, **behind `?monthly=1`**, and is a different errand. Recommend they **coexist and never share anything**: different places (Market vs Neighborhood and Park), different finds (a plain paper note vs a paper heart), different piece (Kindness Cap, head, vs Friendship Charm, collar), different save (the `monthly` key vs `holidayFinds.valentine<year>`, D6). The Friendship Day text never calls itself a note hunt; the monthly one never says heart. If the owner would rather have **one** February errand, the alternative is to fold Friendship Day into the monthly one (reuse its `note` look and the `monthly` key, no regex widening, D6 option A) and lose the holiday flair; I recommend against it, because the holiday gives the home flair, the cards and the Settings row, and the two together cost little.

### D4. The ban list (friendship, nothing romantic, nothing scary)
Recommend an allow list and a ban list, tested as a banned-word scan (the winter D9 list: scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) **plus** `kiss, love you, crush, date, boyfriend, girlfriend, sweetheart, be mine, valentine` in any string a child sees (the id `valentine` never appears on screen). Allowed: hearts as cards and gifts, friend, thank you, kind, share, together, paper, ribbon, cocoa. Palette: coral, rose, butter, cream, sky and sage; no red-and-black.

## Pieces

### D5. What the child does (three small things, all optional)
1. **Cards** (D7): at a scenic spot the cat leaves a card; a stray or a friend's ghost finds it later and a kind note shows.
2. **Three hearts** (D9): paper hearts hidden in the Neighborhood and the Park; the third gives the keepsake.
3. **Kind notes** (D8): a short line from a fixed list shown with a card; never typed by the player.
No paws earned or spent, no timer, no streak, no "you missed it". Once earned the keepsake is kept forever and wearable all year (winter D5).

### D6. The save: one additive key range, or "none expected" with a caveat
The keepsake needs two durable facts: **which heart count she is at** and **that the piece is hers**. Two options:

- **Option B (recommended): reuse the holiday machinery.** The earned piece is a bit in the existing `holidays` record (`valentine2027: 1`, bit 0) and the heart count is `holidayFinds.valentine2027` (a whole number 0 to 3, `HOLIDAY_FINDS_NEEDED`, `holidaywear.js:119`; merge keeps the larger, `mergeHolidayFinds`). **No new top-level key** (`holidays` and `holidayFinds` already exist, `save-keys.json:32-33`). It does **widen the key shape**: `KEY_RE` (`holidaywear.js:76`) takes `valentine`, and the key range is `valentine20xx`, one key a year per record, within the existing `HOLIDAYS_MAX = 96` (`:75`) and `HOLIDAY_MASK = 0xff` (bit 0 only). The new accessory id is catalogue content, so **`SAVE_FORMAT` goes 8 to 9** (`docs/save-format.md`), with the format-9 entry in `test/fixtures/save-keys.json` the format-8 one byte for byte (no key added). That is **a save-sanitizer change, so the build job for it needs the owner's approval in principle before merge** (CLAUDE.md, "Supabase is live production", the 2026-12-07 exception). It is the same widening Harvest Moon proposes, so **land one combined widening** (`valentine`, `harvest`, `newyear` in one regex and one format bump) rather than three bumps in a row.
- **Option A (fallback, "none expected" for the key range):** own the piece in `unlocked.accessories` the way the monthly pieces are (`src/monthly.js:5`, `earnMonthlyPiece`) and finish the hearts **within one walk** (hand-placed, so a walk that finds fewer keeps nothing and starts over, as `monthly.js:6` says). No `holidays` or `holidayFinds` key and no regex change. **Caveat:** it is still a new accessory id, so `SAVE_FORMAT` still goes 8 to 9 by the rule above. Option A also loses the "two a walk, over several walks" gentleness.

Cards (D7) add **no new key**: they use `state.gifts` (cap `GIFTS_MAX = 8`, `progcatalogue.js:221`). Whether a card needs a new value in a gift's own shape (and so a sanitizer change) is the one thing I could not settle by reading; slice 4 begins by reading `src/proggifts.js` and `src/progfields.js` (the gifts sanitizer) and **stops and reports** if a card needs more than a re-skin of an existing gift. No SQL, no live database, nothing outside the existing JSON save.

### D7. Cards and small gifts for friends and strays
Recommend the card is the **existing gift** (`src/gifts.js`), re-dressed for the week: a small cream card with a coral heart (the picture `card`). The cat leaves it at a scenic spot (the existing Gift Paws action, no new control); a wandering stray, or a befriended ghost pet when one visits (`gifts.js` "found ... by a ghost ... and otherwise a wandering stray cat"), finds it on a later walk, **at most one a walk** (`pickFoundGift`, `gifts.js:181`, seeded so both co-walk clients agree), and a kind note shows (D8). Cards left in the window stay and are found after it (a stray does not mind the date). Outside the window the gift prop is the ordinary one. Reason: no new interaction to learn, the privacy shape is already reviewed (a gift holds a fixed id, never player text), and it honours "small gifts for friends and strays". "Friends" here means the **family's own cats and the strays already in the game**; no player-to-player send, no wire event (the same scope ruling as `gifts.js:3-20`).

### D8. Kind notes, and the word sets
Recommend **a fixed list of about 12 short notes** (examples: "You make every walk nicer." "Thank you for sharing your fish." "I am glad you came by." "Want to walk together?"), each a `phrase('valentine.note.<n>')` entry **brought by the lazy chunk with `addPhrases`** (`clanphrases.js:741`), so they cost no start-up bytes. The note shown is picked by a seeded index (like `pickFoundGift`), never typed and never built from the child's cat name or any player text, so **nothing from a player reaches HTML** (CLAUDE.md, `escapeHtml` rule; `test/htmlsink.scan.test.js` must not need an allowlist line). Family and everyday sets (`src/wordset.js:25`): the notes, the card name, the find line, the greeting and the Settings label are **plain words, the same in both** (friendship is not a series word); every id gets an everyday-set `PHRASES` entry in `src/offclanwords.js` so the set-parity test sees no fallback, and the family set needs no sealed-vault line. Only the greeting's place line may colour ("camp" vs "street"), never an item name. Banned-word scan per D4. The word-set structure test and `test/clanphrases.test.js` (every literal id exists) run as for any new line.

### D9. The heart-shaped find
Recommend **three paper hearts**, a new find kind `heart: 'valentine'` in `HOLIDAY_FIND_KINDS` (`src/world/holidayfinds.js:24`), the same pipeline as Christmas ornaments: about 0.35 across, soft colours (coral, butter, sky) so they read as three different friends' hearts, twinkling from 20 m, the existing chime within 6 m (the numbers in `holidayfinds.js`, copied not imported, held by the existing equality test), never within 15 m of the spawn, no skill needed. **Two a walk at most** (`FINDS_A_WALK = 2`, `:25`), in **Neighborhood and Park** only (both have room, `beauty-backlog.md:113-114`; not Farm, mesh-tight, not Market, near its chunk limit), one counted per walk, three kept give the keepsake. Line: "A heart for a friend: 2 of 3", **no paws, no timer, nothing lost if missed**, and "Back again next February" after the window (winter D5). Spots hand-placed in `holidayspots.js`, three per place, on open ground and off colliders, at least 8 m from the monthly spots in the same place (tested). The Market's monthly notes are not touched.

### D10. The one earned keepsake
Recommend the **Friendship Charm** (id `friendcharm`, slot `collar`, emoji 💛, `earned('friendcharm', 'collar', '💛', 'valentine', 0, () => phrase('wear.friendcharm.name'))` in `HOLIDAY_WEAR`, `holidaywear.js:26`): a rose cord with **two small hearts side by side, one pink and one cream** (two friends), under 120 triangles, no text on it. Mesh in `src/cat/foundneck.js` FOUND_COLLARS, the way `lanterncharm` is. `prize: true`, price 0, never sold, never traded, never in a code. Not a body or hat piece, so no crowding of the winter slots. A `PRIZE_LINES` entry (`holidaywear.js:186`): "Earned on Friendship Day". **No shop shelf at all** (a deliberate departure from Christmas and Hanukkah): friendship is not bought, and the brief asks for one earned keepsake.

## Reuse and what is genuinely new

| Reused as is | Changed a little | Genuinely new |
|---|---|---|
| `holidayOn`, `holidayYear`, `activeHolidays`, `parseOverride` and `?holiday=off` (`holidays.js`) | one `holidayWindow` branch and one id (D2) | the fixed note list, in a lazy chunk (D8) |
| `earnHolidayPiece` and the bitmask union (`holidaywear.js`) | `KEY_RE`, `PRIZE_LINES` and the `holiday` field on one row (D6, D10) | the heart mesh and its spots (D9) |
| gift save, `pickFoundGift`, ghosts and strays (`gifts.js`) | the gift prop's look in the window (D7) | one cat-side mesh, `friendcharm` (D10) |
| the find pipeline, `FINDS_A_WALK`, the chime (`holidayfinds.js`) | `HOLIDAY_FIND_KINDS` gains `heart` | nothing in the save but the id range (D6) |
| the flair, `holidayDecor` Settings and clamp (`holidayflair.js`, `settings.js:58`) | `pickHoliday` stops naming ids (D12) | the greeting, badge and tint (D12) |

## Everything else

### D11. Decor
Recommend **very little**: a short paper-heart bunting on a few doors in the **Neighborhood** and on the **Park** bandstand, one merged geometry per kind per place, no colliders, a seeded stream of its own, a closed window builds nothing (the winter D19 rules). About 150 triangles and 1 draw a place, about 0.8 kB gz in the lazy `holidaydecor` chunk. Not in the Market, Farm or any triangle-tight place. Reduced motion: it is static anyway (no sway). The bare quality rung builds none (as today's decor). Nothing animated, nothing flashing.

### D12. Home flair and Settings
Recommend one line in the same position as the others, plain words in both sets: **"Happy Friendship Day! Leave someone a kind note."** (`greeting`, `holidayflair.js:43` gains a branch). A steady strip in rose, cream, butter and coral (no flashing), one badge (two small hearts, `aria-hidden`), a rose-to-coral menu header (`#b4476b` to `#e8856c`, white text above 4.5:1; the picture `home`). `pickHoliday` (`holidayflair.js:25`) needs `valentine` handled: its `on` list is already every non-winter id, but the honoured Settings pick is the two literals at `:29`; a build job makes it `on.includes(pick)` so Harvest, New Year and this one all work with no more edits. Settings: the "Holiday decorations" list (`settings.js:58`) gains `valentine` (`clampEnum` already clamps unknowns to `auto`). It hides flair and decor, never an owned piece.

### D13. Compatibility with the other two designs
`'valentine'` is lowercase, appended, one word, fits `KEY_RE`'s shape (a lowercase id, then a four-digit year, `holidaywear.js:76`) and `parseOverride`; the key is `valentine2027`. If New Year names `newyear` and Harvest `harvest`, the three append in any order and share D6's single regex widening and one `SAVE_FORMAT` bump. The window is the only fact the three must agree on: this one is 11 to 17 Feb, between New Year's end (Winter Lights, 6 Jan) and Harvest's start (22 Sep), with no overlap, so `pickHoliday`'s nearer-holiday rule is never exercised.

### D14. Co-walk, accessibility, no pressure
Co-walk: the host's clock decides the room's holiday (winter D7); hearts come from the room seed so both devices agree; a heart either cat takes counts for both; a card is local to whoever left it (`gifts.js:5-20`). Accessibility: no flashing, every piece readable by shape (a heart is a heart, a card is a card), VoiceOver via `wear.<id>.name`, badge and strip `aria-hidden`, the greeting and the note are real text, pad and TV reachable. No money, no streak, no missed-day message, nothing expires for what is owned.

### D15. What stays out, on purpose
Romance of any kind, a shop shelf, bundles, a player-to-player card (it would need the wire, `gifts.js:3-20`), free-text notes, a "who sent most" count, any new place or world, a sound beyond the existing chime, any change to the February monthly event.

## Switch, edition line, tests

**Switch:** `?holiday=valentine` (D2); nothing else, no flag (the window is the gate, as for Harvest Moon).

**`features/editions.json`:** the row `weather-time` (line 74) already lists `?holiday` and the `holidayDecor` setting and is `on` in every edition, Swift included. Recommend **one new row**, `holiday-valentine`, `kind: "feature"`, desc "Friendship Day: cards, kind notes, three hearts and the Friendship Charm (11 to 17 Feb)", `switches: ["?holiday"]`, `default: "off outside the window; the window itself turns it on"`, status web/ios/android/board/family `on`, swift `missing` with a note "not built; S, the Swift calendar has no holiday ids" (`test/editions.test.js` fails without the line; I could not read the Swift holiday code, so the swift status is a **guess the builder must check**).

**Tests** (the winter and Harvest lists, trimmed): window edges (10 Feb closed, 11 Feb open, 17 Feb open, 18 Feb closed, a leap year, the next year); the override pins it; sanitize and union with `valentine` keys (hostile keys dropped); every note id has both a base and an everyday entry; banned-word scan (D4) on every string; the keepsake fits the dressing room (`giftwearfit` pattern); hearts in bounds, off colliders, clear of the spawn and of the monthly spots; **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; Settings `off` builds nothing; no player text in any HTML (`htmlsink` scan unchanged); co-walk agreement.

## Cost against the 720 kB start-up ceiling

Now 625.93 kB gz (`startup-kb.json`), ceiling 720, **allowance for this work: under 0.5 kB** (the brief). Planned:

| Part | Start-up (gz) | Lazy chunk (gz) |
|---|---|---|
| id, window branch, `KEY_RE`, settings enum, `PRIZE_LINES` | +0.1 kB | none |
| one catalog row and its name (both sets) | +0.15 kB | none |
| the 12 notes, the greeting, the find and gift lines | 0 (via `addPhrases`, lazy) | about 0.7 kB |
| flair (strip colours, badge SVG, tint) | +0.05 kB | about 0.4 kB |
| `friendcharm` mesh, heart mesh, bunting decor in 2 places | 0 | about 1.8 kB |
| **Total** | **about +0.3 kB (inside 0.5; the 720 kB ceiling is untouched)** | **about 2.9 kB**, all well inside the 100 kB chunk guard |

Triangles: about 300 added over two places (decor 150 each) plus under 120 on the cat piece; draws at most +1 a place. Both places have room (`beauty-backlog.md:113-114`). If start-up overshoots, the lever is to keep only the id and the row's id in start-up and move the display name to the lazy chunk (winter plan's lever). The recorded start-up figure is raised only by `node scripts/recordstartup.mjs` with the reason in the commit, and never past 720.

## Build order (five slices, one builder job each, all behind the window and `?holiday=valentine`)

Each slice leaves the game releasable (a closed window builds nothing).

1. **V1: calendar, ids, save shape.** `valentine` in `HOLIDAY_IDS`, the window branch, `KEY_RE`, `PRIZE_LINES`, the settings enum, the `editions.json` row, the window and sanitize tests, `SAVE_FORMAT` 8 to 9 with its `save-keys.json` entry (equal to format 8). **Needs the owner's approval in principle first (D6); ideally combined with Harvest and New Year.** No visible change.
2. **V2: kind notes and their words.** The lazy notes chunk, `addPhrases`, the everyday-set entries, the banned-word and parity tests. No visible change yet.
3. **V3: home flair and Settings.** Greeting, strip, badge, tint, `pickHoliday` generalised, reduced-motion, phone and TV pictures.
4. **V4: cards.** Read the gifts sanitizer first (D6); the card prop in the window, a stray's note shown on finding it. Stops and reports if a card needs a save change.
5. **V5: hearts and the keepsake, then the release pass.** The heart mesh and 6 spots, the counter, the `friendcharm` mesh and row, the bunting, co-walk credit, flat-trace unchanged, the picture review.

## Not in scope
Real-world purchases, trading, a shop, a calendar screen, romance, free text, a player-to-player send, any new place or world.

## What the owner must decide
The three I would expect to change: **(1) the window (11 to 17 Feb, D2)**: it could be the whole of February or just 13 to 15 Feb; **(2) no shop at all (D10)**: Christmas and Hanukkah have five shop items each, this has none; **(3) the save route (D6)**: Option B widens a regex and bumps the format (needs the owner's yes), Option A needs neither a regex nor a counter but still bumps the format and loses multi-walk hearts. Everything else (the name "Friendship Day", the colours, the note list, the two places, the Friendship Charm) is a default.
