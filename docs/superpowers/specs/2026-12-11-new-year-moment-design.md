# A New Year moment inside Winter Lights (design)

Status: DESIGN ONLY, 2026-12-11. No code under `src/`, no test, no fixture, no save change. Players: two children. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`), the day rules (`2026-12-10-holiday-day-rules-design.md`) and the Lunar, Valentine and Kwanzaa designs: kind, nothing scary, no countdown pressure, no real money, nothing sold, no new place, built from what exists.

This is the design the calendar plan names and nobody wrote (`2026-12-10-holiday-calendar-design.md:49` row `newyear`: "no spec, no branch, no PR"; D3 at `:103`: "no `newyear` id ... a Winter Lights greeting line for 31 Dec and 1 Jan: no id, no save, no shelf"). **Answer in one line: it can be done with no new id and no save key, but not as a *Winter Lights greeting*. It has to be a small layer that sits beside whichever holiday owns the home line (D2), because Winter Lights' own greeting is hidden on exactly the days that matter.**

**OWNER READ REQUIRED BEFORE ANY BUILD (D1, D3, D9).** (1) The words (D1): "New Year" is the January 1 new year of the civil calendar, one of several new years families keep (Lunar New Year, Nowruz and others have their own days and names). Read the lines, and say whether the bare "Happy New Year!" on 1 January is right for every family you want it to be right for. (2) The sparkle is a picture only: no fireworks, no bang, no countdown, nothing about staying up (D3). (3) That it is a layer and not a holiday (D2), so the home line on 31 Dec and 1 Jan stays with Hanukkah (2027, 2035) and Kwanzaa (when built), never with New Year. Nothing here should be built from this document alone.

Pictures (stand-in pages in `tools/verify/new-year-moment/mock.html`, a copy of `tools/verify/verify-holiday-flair.html`; the real `src/ui/holidayflair.js` draws the home, the New Year pill and the sparkle are written in the page; PNGs below are in git under `docs/superpowers/specs/img/new-year-moment/`):

| Picture | What it shows |
|---|---|
| ![Winter Lights home, New Year's Eve](img/new-year-moment/winter-eve.png) | 31 Dec (1 Jan is the same with the day line), Winter Lights is the home: the New Year line takes the place of "Happy Winter Lights!" (strip and snow stay) |
| ![The sparkle, frozen mid-rise](img/new-year-moment/winter-sparkle.png) | the once-only sparkle, caught mid-rise over the stage (18 soft dots, gold and cream, about 4 s) |
| ![Hanukkah night 8 with the New Year line](img/new-year-moment/hanukkah-sparkle.png) | 31 Dec 2027: Hanukkah keeps the home line, badge, strip and candle count; the New Year line is a second, smaller pill under it |
| ![Reduced motion: a still line](img/new-year-moment/winter-sparkle-still.png) | reduced motion: no sparkle, the line alone |
| ![Kwanzaa stand-in with the New Year line](img/new-year-moment/kwanzaa-day.png) | the same layering with Kwanzaa (night 7 is 1 Jan). **Stand-in**: Kwanzaa is designed, not built, so the page borrows Winter Lights' strip and writes its greeting by hand |

These are HTML sketches around the real home markup, not a build; the sparkle is frozen in the picture and moves once in the real thing.

## What the code says today (read before writing, checked 2026-12-11)

- `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`. `:60` Winter Lights is `at(y, 12, 1)` to `at(y + 1, 1, 7)` (to exclusive): 1 Dec to 6 Jan, so **31 Dec and 1 Jan are always inside it, every year.** `:75-78` `OWN_DAY_FIXED` has no New Year row (and should not get one, D2).
- Christmas ends 26 Dec (`:61`), so it never overlaps these two days. Hanukkah overlaps in **2027 and 2035** (section "Dates"). Kwanzaa (designed, window 26 Dec to 1 Jan) overlaps **every** year if it is built.
- **The finding that shapes the design:** the home shows ONE holiday, chosen by `pickHoliday` (`src/ui/holidayflair.js:23-40`), and **Winter Lights shows only when no other holiday is open** (`holidayflair.js:22`; day rules rank 5). So on 31 Dec 2027 the home says "Happy Hanukkah! Tonight is night 8." and Winter Lights' line is not on screen; once Kwanzaa is built, the home on both days says Kwanzaa every year. A "Winter Lights greeting for 31 Dec and 1 Jan" would be invisible in 2027, 2035 and every year after Kwanzaa. It would show only in the years nothing else is open, which is the years the plan was happy to leave alone.
- **`src/holidaylights.js` draws nothing.** It is the pure rules of Light the Lights (sparks, `PIECE_AT`, `sanitizeWinterMap`, no THREE, no DOM; `holidaylights.js:1-3`). The lit strings are drawn by `src/world/holidaydecor.js`. So "reuse `holidaylights.js`" cannot mean reusing a draw. What this design reuses is the **home flair's own technique**: DOM and CSS only, soft dots made with `box-shadow` (as `.hf-snow::after`, `holidayflair.js:88`), the strip's gold `#f2c14e` and ice `#9ad0f0`, and the flair's reduced-motion switch (`html.hf-still`). No canvas, no image, no THREE, no new texture, no world mesh.
- Settings (`src/settings.js`): `holidayDecor` (`'auto'`, a holiday id, or `'off'`), `reducedMotion`, `quality` (resolved to a tier by `src/render/quality.js`, with a lite rung). All are per-device, none in the save.
- Budget: start-up **614.11 kB** gz of a 720 kB ceiling (`test/fixtures/startup-kb.json`, slack 0.5). `SAVE_FORMAT = 14` (`src/saveformat.js:10`).

## Decisions (each one line; answer yes or change it)

### D1. The words (two short lines to pick from for each day; nothing else)
Recommend the first of each, in plain words, the same in both word sets (no series word on a calendar day), each a phrase with an entry in both sets, brought by the lazy flair:

| Day | Pick | Alternatives |
|---|---|---|
| 31 Dec (eve) | **"Almost a new year! Happy walking."** (33 characters) | "The last day of the year. Thank you for walking!" (48) |
| 1 Jan (day) | **"Happy New Year! Here's to a year of walks."** (42) | "Happy New Year! Your first walk of the year." (44) |

All four pass the one banned-word list (`HOLIDAY_BANNED_WORDS` in `test/helpers/holidaywords.js`, PR #1234: scary, dark, lost, trapped, hurt, dead, grave, haunted, fight, with endings), checked 2026-12-11 with `holidayBannedIn` (all `null`). Rules for any later change: no countdown ("3 more sleeps", "10, 9, 8"), nothing about staying up or midnight in the words, no resolutions or "new you", no year number (calendars differ, and a stale clock would print the wrong one), no "party", no drink, no "last chance", no point-giving words. The shorter picks fit the greeting pill on a phone (the existing pill clips with an ellipsis at `max-width: calc(100% - 24px)`); the longer eve line is the one most likely to clip. Real text, not a picture, so a screen reader reads it.

### D2. It is a layer, not a holiday and not a Winter Lights greeting
Recommend **no `newyear` id** (agreeing with the calendar plan D3, and with format 9's choice, PR #570) **and no change to `pickHoliday`'s result.** A new pure helper (`newYearDay(now)`: `'eve'` for 31 Dec, `'day'` for 1 Jan, else `null`, true only when Winter Lights is open) is read **beside** `pickHoliday`, the way the Solstice layer is described in the day rules ("a layer ... never takes the home line", `day-rules:44`). It is unranked: no own day, no row in `OWN_DAY_FIXED`, no entry in `HOLIDAY_IDS`, no Settings choice, not in the Menu's "others" list (that would call it a holiday). Where it shows:
- **Winter Lights is the home** (nothing else open): the line **replaces** "Happy Winter Lights!" in the same pill, same place, same size (picture 1). Strip, snow and badge stay.
- **Another holiday is the home** (Hanukkah night 8, Kwanzaa nights 6 and 7): that holiday's greeting, strip, badge and tint stay **exactly as they are**, and the New Year line is a **second, smaller pill under the greeting** (pictures 3 and 5).
Reason: one rule, no new state, nothing ranked against a family's own holiday.

### D3. The visual: one calm sparkle, once, and never at a set hour
Recommend **a soft rise of about 18 small gold-and-cream dots over the home stage, once, about 4 seconds, fading as they rise**, plain DOM and CSS in the lazy flair (the `hf-snow` technique, D2's finding). Rules:
- It plays **once per page load per day** the first time the home screen is shown on 31 Dec and again on 1 Jan, **not at midnight**. A child who is asleep or at school loses nothing and a family is never invited to stay up.
- **If the game happens to be open when the device's local clock passes midnight** from 31 Dec to 1 Jan, a single timer (set to the next local midnight, recomputed from the clock, never counting down on screen) swaps the eve line for the day line and plays the sparkle once. It is never announced, shown as a countdown, or needed. A wrong device clock only moves it.
- **No sound, no fireworks, no bang, no flash**, nothing above 1 Hz, nothing over the header badges (the sparkle is confined to the stage, below the pills, so the menorah and the Kwanzaa holder stay clear, picture 3).
- On a **walk** (NY2, optional): the same line once through the existing hint line (`src/hints.js`) when the walk starts on those two days; no world draw, no lit-string change (the lit strings are Light the Lights' progress and stay its own).
- A "first walk of the year" line on 1 January is the second alternative in D1; it is only words, and it is the fallback if the owner dislikes any motion at all (D5: the still line already is that).

### D4. Kwanzaa, Hanukkah and equal care
Recommend **the layer never outranks, replaces or dims a family's own holiday** (the holiday-merch "equal care" rule, D1 and D24):
- 2027: Hanukkah's night 8 is on both days (31 Dec 2027 and 1 Jan 2028). Home line, menorah (all eight lit), strip and Menu line are Hanukkah's, unchanged. The New Year pill is second. 2035 is the same on 31 Dec (night 7) and 1 Jan 2036 (night 8). The Hanukkah table shows these rows (`holidays.js:26-37`), not an estimate.
- Kwanzaa (when built): night 6 on 31 Dec and night 7 (the last) on 1 Jan, every year. Kwanzaa's home line, kinara and strip stay. The New Year pill is second and says nothing about "last chance" (the Kwanzaa spec bans that wording for 1 Jan, D9). If both Kwanzaa and Hanukkah are open (2027, 2035) the home holiday is whichever the day rules pick; the New Year pill is still second and the same size.
- Pill size, place and type match the home greeting's family (a second line of the same kind), so no holiday gets a larger or brighter line than another. The Menu header line is unchanged (no New Year in `others`).
- Christmas never overlaps (ends 26 Dec). Nothing here touches Hanukkah's or Kwanzaa's finds, decor, shelf, pieces or save keys.
- A Settings pick of a single holiday is honoured as today for the home line; the New Year line still shows under it, because it is the civil calendar's day, not a competing holiday. `holidayDecor: 'off'` shows **nothing** (no pill, no sparkle).

### D5. Reduced motion, the Lite profile, sound
- **Reduced motion** (`settings.reducedMotion`, or the OS setting; `html.hf-still`): no sparkle at all; the New Year line shows alone, still (picture 4). Also no midnight timer animation: the line just changes.
- **Lite profile** (the lowest quality rungs): the flair is DOM, so there is no mesh to drop. The sparkle drops to 8 dots with no glow shadow (cheap on a weak GPU), same single play. The walk line (NY2) is text only.
- **Sound:** none, ever. No chime, no fireworks. A family with sound on or off hears the same (nothing). This satisfies "sound off by default" by construction; there is no sound setting to add.

### D6. A family without the winter holidays
Recommend this stays neutral, and it does: Winter Lights is the shared secular umbrella (winter D1: "lights, stars, snow and a New Year's note that belong to everyone"), and the home for 31 Dec and 1 Jan when nothing else is open. The line has no tree, menorah, candle, star-of-anything, saint, gift or food. It names a date on the calendar, not a belief. It is shown to a family that has chosen Off in neither way except by the Off switch (D4). **Cultural care, plainly (the point of D1 and the owner read):** the lines say "a new year" and "Happy New Year!" for January 1 only; they never say it is *the* new year. Families whose year turns on another day have their own lines (Lunar New Year, "Happy Lunar New Year!", `2026-12-09-lunar-new-year-design.md` D1; later ones likewise), and nothing here makes them second. Allowed words: new year, year, walk, happy. Avoided: resolution, midnight, countdown, party, celebrate-like-everyone-does, "last chance", any custom described as universal (the Kwanzaa spec's rule, D12).

### D7. Which keys it reads, and why this is no save change
It **reads**: the device clock (`now`); `holidayOn('winter')` and the result of `pickHoliday` (both pure, in `src/holidays.js` and `src/ui/holidayflair.js`); the per-device Settings `holidayDecor`, `reducedMotion` and `quality`. It **writes nothing**: the once-per-day flag is a variable in the page (a closed-over string like `'2027-12-31'`), gone on reload, never in `localStorage`, never in the save, never in a Settings key.
It does **not** read or write: the `holidays` record, `holidayFinds`, `winter<year>` (Light the Lights' map), any `catalogue` id, `SAVE_FORMAT`, `KEY_RE`, `SAVE_HOLIDAYS`, `HOLIDAYS_MAX`. So: no new top-level key, no new key inside a record, no new catalogue id, no new Settings key, no migration, no SQL. By `docs/save-format.md` that is not a bump. **If the owner wants "first walk of the year" to be *remembered* across reloads, or a keepsake for it, that needs a stored bit and is a save change (the owner's, with `newyear<year>` in `KEY_RE`, per `2026-12-09-lunar-new-year-design.md` D13's batching): I recommend against it.** Nothing in this design needs it.
The one thing that is **not** zero-touch: a test override. `?holiday=winter&day=eve|first` (kept only with `winter`, as `&night` is kept only with `hanukkah`, `parseOverride`, `holidays.js:100`) lets the owner and the tests see both days in July. It is a start-up edit of about 0.1 kB (D8). If the owner prefers no start-up change, tests pass `now` directly (`mountFlair` already takes it) and the owner checks the pictures here.

### D8. The cost (all lazy but one optional parse)
See the table below. Everything lives in the lazy flair (loaded only inside a holiday window and not for Off). Recommend a sibling lazy module `src/ui/newyear.js` (the helper, the two lines, the sparkle) called from `mountFlair`, so `holidayflair.js`, a file the gates watch, grows by only a few lines (re-check `npm run filesize` at build).

### D9. The `features/editions.json` line
One new row when it is built (not now): `holiday-newyear`, `kind: "feature"`, desc "New Year: a greeting line and one soft sparkle on 31 Dec and 1 Jan (no holiday id, no save)", `switches: ["?holiday"]` (with `&day=`), `default: "on 31 Dec and 1 Jan; off with Holiday decorations Off"`, web, iOS, Android, Board and family `on`, Swift `missing` ("not built"; a guess the builder checks). `weather-time` (line 94) already lists `?holiday`. `test/editions.test.js` fails without the line.

### D10. Co-walk, accessibility, no pressure
Host's clock decides the room's day as it decides the room's holiday today; each device shows its own home screen line from its own clock (the line is decoration, not a shared game state, so no agreement is needed). Greeting line is real text; the sparkle is `aria-hidden`; nothing takes focus; pad and TV reachable (the pill scales with `--tv-s` like the greeting). No money, no streak, no "you missed it", nothing expires, nothing earned.

### D11. What stays out, on purpose
A `newyear` id, a shop, a find, an earned piece, a window of its own, a countdown, a midnight "event", fireworks or any sound, a year number, resolutions, a new place, any save key, a Settings key, a change to Light the Lights or to Winter Lights' strings, a re-lit world at midnight, anything that ranks above Hanukkah or Kwanzaa.

## Dates: 31 Dec and 1 Jan against the windows, 2026 to 2035

Read from `src/holidays.js` by calling `holidayOn` and `nightOf` for each date at noon local time (2026-12-11). Winter Lights is open on all 20 days. Christmas is closed on all 20 (ends 26 Dec). Kwanzaa (window 26 Dec to 1 Jan, fixed, `2026-12-10-kwanzaa-design.md` D2) is **designed, not built**, so its column is the design's rule, not code: marked "(design)". "Home today" is what `pickHoliday` shows on `main` now; "home after Kwanzaa" is by the day rules' tie-break and is an estimate.

| Year of 31 Dec | 31 Dec | 1 Jan | Hanukkah (table) | Kwanzaa (design) | Clash named | Home today / the New Year line goes |
|---|---|---|---|---|---|---|
| 2026 | Thu | Fri 2027 | closed (ended 12 Dec) | night 6 / night 7 | Winter + Kwanzaa (design) | Winter Lights; line **replaces** its greeting. After Kwanzaa: Kwanzaa home, line second (est.) |
| 2027 | Fri | Sat 2028 | open, night 8 both days | night 6 / night 7 | **Winter + Hanukkah + Kwanzaa (design)** | Hanukkah; line second. After Kwanzaa: Hanukkah or Kwanzaa by the day rules (est.), line second |
| 2028 | Sun | Mon 2029 | closed (ended 20 Dec) | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2029 | Mon | Tue 2030 | closed (ended 9 Dec) | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2030 | Tue | Wed 2031 | closed (ended 28 Dec) | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2031 | Wed | Thu 2032 | closed | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2032 | Fri | Sat 2033 | closed (began 27 Nov, ended before Winter Lights' dates) | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2033 | Sat | Sun 2034 | closed | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2034 | Sun | Mon 2035 | closed | night 6 / night 7 | Winter + Kwanzaa (design) | as 2026 |
| 2035 | Mon | Tue 2036 | open: night 7 on 31 Dec, night 8 on 1 Jan 2036 (first night 25 Dec) | night 6 / night 7 | **Winter + Hanukkah + Kwanzaa (design)** | as 2027 |

Two facts the calendar plan's table did not state: **2035 clashes too** (Hanukkah 25 Dec 2035 to 2 Jan 2036), and the Hanukkah rows used are the table's own (Hebcal-checked, `holidays.js:26-37`), so no row here is an estimate. The Kwanzaa nights are counted as 25 Dec + n (Kwanzaa D2). Every row of the table needs the layer to sit second; it never takes the home line in any year, and never needs a rule beyond D2 and D4. `holidayWindow('winter', 2035)` ends 6 Jan 2036; the table's 2036 Hanukkah row does not exist (outside the 2026 to 2035 table) and is not needed: 1 Jan 2036 is the 2035 window's.

## Cost table

Against the 720 kB start-up ceiling (`test/fixtures/startup-kb.json`: 614.11 kB, slack 0.5). Estimates are (est.): a builder measures with `npm run build && npm run headroom`.

| Piece | Where | Start-up | Lazy | Job |
|---|---|---|---|---|
| `newYearDay(now)` helper, two lines, once-a-day flag | `src/ui/newyear.js`, lazy | 0 | about 0.4 kB gz (est.) | NY1 |
| Home pill (replace or second), `mountFlair` call | `holidayflair.js` (lazy), 3 or 4 lines | 0 | about 0.1 kB (est.) | NY1 |
| Sparkle (CSS and 18 dots, Lite 8, still when reduced) | lazy, in `newyear.js` | 0 | about 0.5 kB (est.) | NY1 |
| `&day=eve\|first` in `parseOverride` | `src/holidays.js` (start-up) | about 0.1 kB (est., optional, D7) | 0 | NY1 |
| Walk hint line and midnight timer | lazy hook beside `src/hints.js`; the timer in `newyear.js` | 0 to 0.1 kB (est.) | about 0.2 kB (est.) | NY2 |
| Words: four phrases in both sets | lazy `addPhrases` | 0 | about 0.15 kB (est.) | NY1 |
| **Total** | | **0 to 0.2 kB; under the 0.5 kB slack, so no re-record** | **about 1.4 kB gz** | |
| Triangles, draws, textures, meshes | none (DOM only) | 0 | 0 | |
| Save, SQL, Settings keys | none | 0 | 0 | |

## Tests it would need (rows in existing files, never a new test file)

- `test/holidayflair.test.js`: **dates** (`newYearDay`: 31 Dec and 1 Jan true for every year 2026 to 2035; 30 Dec and 2 Jan false; true only with Winter Lights open; an invalid `now` is `null`; a DST-edge local midnight); **words** (the four lines join `strings()` at `:93` so `holidayBannedIn` runs on them, the `bannedIn` series list too, lengths held under a limit so the phone pill clips never); **layer** (`pickHoliday` returns the **same** `{id, others}` with and without the layer on 31 Dec 2027 and 1 Jan 2028, so Hanukkah stays home; `others` never contains New Year); **placement** (Winter home: one pill with the New Year text and no "Happy Winter Lights!"; another holiday home: its greeting kept plus a second pill; `mountFlair` twice adds one pill); **sparkle** (18 dots; 8 on lite; none with `reduced`; none with `pick: 'off'`; played once for a given day string, again for the next day); **no storage** (no `localStorage` or `sessionStorage` call is made: the test hands a throwing `Storage` stub and passes).
- `test/holidays.test.js` (if the `&day=` parse is built): `&day=eve` is kept only with `holiday=winter` and dropped with anything else; an unknown value is no override.
- `test/editions.test.js` passes with the new row (D9).
- `test/alltext.test.js` / `test/allwords.test.js` pass for the new phrases in both word sets (the existing parity tests: nothing new to write).
- **No save change, proven:** `test/fixtures/save-keys.json` and `SAVE_FORMAT` (14) byte-identical in the diff (the existing save-keys and save-format tests stay green unchanged); a row in `holidayflair.test.js` greps `src/ui/newyear.js` with `readSource` (`test/helpers/readsrc.js`) for `localStorage`, `sessionStorage`, `holidays`, `holidayFinds`, `catalogue`, and expects none (annotations one line, per CLAUDE.md); the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical.
- The usual gates: typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, `scripts/balanced-run.sh npx vitest run`, `npm run build && npm run headroom`.

## Build order (two finishable jobs, both behind 31 Dec and 1 Jan)

1. **NY1: the line and the sparkle on the home screen.** The owner's read of D1 first (the words). `src/ui/newyear.js` (lazy), the pill and sparkle, reduced motion and Lite, the four phrases in both word sets, the optional `&day=` parse, the editions row, the rows above, before/after pictures of the real home on both days with Winter Lights, Hanukkah night 8 (the `?holiday=hanukkah&night=8` shot) and, if Kwanzaa has landed, Kwanzaa. Finishable alone: the game is complete and releasable without NY2.
2. **NY2 (optional): the same line once on a walk, and the midnight swap if the game is open.** Only after NY1 is seen by the owner. Stops and reports if a hint or timer would need a stored value.

Neither job needs the owner's save approval, because neither writes a key (D7). If either does, **stop and report** instead of building.

## Not in scope
A `newyear` id or window, a shop or shelf, a find, an earned piece, a save or Settings key, a sound, fireworks or a bang, a countdown, a year number, a new place, any change to Hanukkah's, Kwanzaa's, Christmas's or Light the Lights' behaviour, or to `pickHoliday`'s ranking.

## What the owner must decide
(1) **Read the four lines (D1) and the wording note (D6)** before anything is built. (2) **Yes to a layer, not a holiday and not a greeting variant (D2)**; the plan's own wording ("a Winter Lights greeting line") would be hidden behind Hanukkah in 2027 and 2035 and behind Kwanzaa every year once it is built. (3) **Once, not at midnight (D3).** (4) **Whether `&day=` may touch start-up by about 0.1 kB (D7)**, or the owner prefers the pictures alone. (5) That NY2 is optional. Everything else (the dot count, the pill's gold edge, the file name) is a default.
