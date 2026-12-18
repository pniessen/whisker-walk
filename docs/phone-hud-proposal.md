# Simpler phone walk screen: measure and propose (step 1)

Status (2026-12-11): built. All eight items are live (#278 and later); item by item in `docs/reviews/2026-12-11-phone-hud-proposal-doc.md`. The 12% walk-start target on 360x640 and 640x360 was re-measured on 2026-12-17: walk starts remain at 17.7–20.0%, still over 12% (see `docs/superpowers/specs/2026-12-09-phone-small-screen-design.md`). The text below is the original of 2026-12-06: proposal only. No product code changed, no pull request. Written 2026-12-06 on branch `phone-hud-proposal`, on top of `origin/main` as fetched that day.

The ask (one of the owner's children, on a phone): the walking screen is cluttered; messages take about a quarter of the screen. This page measures what a phone shows today, proposes a simpler layout, and shows a mockup of it running over the real game.

## Short answer

- The quarter is real, but only in a few moments. On a 390x844 phone the **start of a walk in a story place** covers **22.9 to 26.4%** of the screen with HUD and messages (Reef, Moon). On a 360x640 phone the same moment covers **41%**. A plain walk (Neighborhood) is 7 to 9%, and the busy steady states in a guided place are 13 to 14%.
- The earlier phone passes worked: map 88 px, one toast at a time, the goals folded to one pill, small toasts (see "What already landed"). What is left is **a stack of voices that say the same thing**, plus three big cards: the **story card** (312x153 px, 14.5% of a 390x844 screen on its own), the **"Your cat's stars" skill card** (195x140, 8.3%), and a **job box** (220x81, 5.4%).
- A mockup of the proposal, injected as CSS over the real game, brings every 390x844 moment to **7 to 12%** (was 8 to 26%). On a 360x640 phone it brings them to **10 to 15%** (was 16 to 41%): much better, but not under 12% everywhere. The "Result" section says where it falls short and what else would do it.
- Cost: CSS in a lazy phone sheet, about 3.7 kB raw / 1.2 kB gzipped, nothing in the start-up bundle but one dynamic-import line (about 0.1 kB, inside the 0.5 kB headroom). Three small JS changes in lazy modules finish the job; the CSS alone does most of it.

## Method

- Real game, not a mock-up page: `npm run dev` (Vite), headless Chrome (swiftshader) driven over the DevTools protocol with the repo's own `scripts/record-page.mjs` helpers. Touch emulation on, so the page runs the real phone profile (`html.phone body.touch-mode`) and the real HUD, story card, guides, job box and skill card.
- A saved game was seeded in `localStorage` (all places open, first-walk hints used up), then **Explore** was clicked in the Reef, the Moon, the Farm and the Neighborhood. Sizes: 390x844, 360x640 (phones) and 820x1180 (iPad).
- Moments: walk start with the story card up; after the card closed (OK tapped); a burst of three finds (`bus.emit('discovery')`, the event the game itself raises); a skill toast; the co-walk partner chip (the HUD part of a partner, `#hud-roster`); the skill card (`createUnlockCelebration` from `src/game/celebrate.js`); a job step (`createJobBox` from `src/jobs/jobbox.js` with the Farm's own words). The corner map is in every picture. The Reef and Moon direction line and speech chip are the real guide modules.
- **Measure**: every visible, painted (background, border or text) element in the HUD layer (`position: fixed/absolute`), outermost first. The share is the **union** of their rectangles over the screen, painted onto a canvas, so overlaps count once. CSS animations are finished before measuring. The corner map is counted as its full square (a circle is 79% of that). Not in the number: the touch control cluster (joystick, pounce, meow, photo, pause), reported on its own as "controls", because it is the same in every moment and must stay 44 px.
- **After** = the same real game with the CSS in the appendix injected after the walk starts. Same save, same moments.
- Limits. One run per cell: the game's own barks ("A little crab waves a claw") arrive at random times, so a cell can move by about 2 points between runs. The world-anchored speech chip ("Say hello to Marlo") is counted although it moves with the animal. The co-walk partner's name tag over its cat is a 3D sprite (`src/nametag.js`), not HUD, and is not in the numbers. The mockup cannot show the JS parts (tap-to-close, auto-close time); those are costed from the code. The headless Chrome has no real iPhone font metrics; widths can differ by a few pixels on a device.

## What already landed (checked in the source and in the pictures)

- Device profiles M2 (2026-11-22, `src/style.css` "Phone cleanup", about line 2860): map 88 px on phones, **one toast at a time** on a phone (`hud.js` cap), the goals folded to **one pill** you tap (kept open by `:focus`), a smaller hint card, a 44 px hit area round every small thing.
- Phone messages pass (`155e16b7`, `style.css` "Phone messages", about line 2903): toasts are 0.8rem pills cut at two lines, the stack is capped at 14% of the height, and the story card has a phone size inline in `ui/storycard.js`.
- Recent: one goal at a time for new players (PR #235; every picture here shows a single goal pill), plain skill toasts (PR #231: "Quiet Paws: you can sneak up on things now" is one 279x23 pill), the pause menu fix (PR #230), the Board's text scale (TV only).
- A toast alone is no longer the problem: one toast is 1.4 to 1.9% of the screen.

## Measurements

Share of the screen covered by HUD and messages (controls excluded), before and after the mockup. One run per cell, about plus or minus 2 points of noise.

| Moment | Phone | Before | After | Change |
|---|---|---|---|---|
| Walk start, story card up | Reef 390x844 | 26.4% | 10.2% | -16.2 |
| Walk start, story card up | Moon 390x844 | 22.9% | 9.8% | -13.1 |
| Walk start, story card up | Reef 360x640 | 41.1% | 13.4% | -27.7 |
| Walk start, Farm card | Farm 390x844 | 18.4% | 11.8% | -6.6 |
| Walk start, Farm card | Farm 360x640 | 27.3% | 15.1% | -12.2 |
| Walk start, no story card | Neighborhood 390x844 | 16.9% | 11.2% | -5.7 |
| After the card: goals, line, chip, toast | Reef 390x844 | 13.1% | 8.5% | -4.6 |
| After the card: goals, line, chip, toast | Reef 360x640 | 21.1% | 11.1% | -10.0 |
| A burst of three finds | Reef 390x844 | 12.9% | 10.0% | -2.9 |
| A burst of three finds | Reef 360x640 | 20.8% | 13.8% | -7.0 |
| A burst of three finds | Neighborhood 390x844 | 8.3% | 7.0% | -1.3 |
| A skill toast | Reef 390x844 | 13.1% | 8.7% | -4.4 |
| A skill toast | Reef 360x640 | 20.8% | 11.6% | -9.2 |
| The skill card ("Your cat's stars") | Reef 390x844 | 19.4% | 11.2% | -8.2 |
| The skill card ("Your cat's stars") | Reef 360x640 | 25.6% | 13.7% | -11.9 |
| A job step (job box) | Farm 390x844 | 10.9% | 8.3% | -2.6 |
| A job step (job box) | Farm 360x640 | 15.6% | 10.3% | -5.3 |
| Co-walk partner chip | Reef 390x844 | 14.0% | 9.0% | -5.0 |
| Co-walk partner chip | Neighborhood 390x844 | 9.3% | 7.6% | -1.7 |

Tablet, for reference (unchanged by the proposal): iPad 820x1180 walk start in the Reef 18.8%, after the card 8.1%, a burst of finds 9.1%; Neighborhood walk start 14.3%.

Controls cluster (joystick, three action buttons, pause): 7.8% on 390x844, 11.2% on 360x640, 2.7% on the iPad. Unchanged and not counted above.

Pictures (before on the left, after on the right, the share in the header), in `tools/verify/phone-hud-pics/` in the working copy (gitignored; also in the session scratchpad):

- `walk-start-reef-390.png`, `walk-start-reef-360.png`, `walk-start-moon-390.png`: the walk start.
- `after-card-reef-390.png`, `after-card-reef-360.png`: the steady busy state (line, chip, toast).
- `toast-reef-390.png`, `toast-reef-360.png`: a burst of finds.
- `skill-card-reef-390.png`, `skill-card-reef-360.png`: the skill card.
- `job-step-farm-390.png`, `job-step-farm-360.png`: a job step.
- `partner-reef-390.png`, `partner-neighborhood-390.png`: the co-walk partner chip.

### Every element, with its size (before)

Reef, 390x844, walk start (26.4%). The card, the direction line, the chip and the toast all say "say hello to Marlo".

| Element | Size | At | Share |
|---|---|---|---|
| `DIV` "Marlo and the ReefA shy little" | 312x153 | 39,260 | 14.5% |
| `DIV` "Say hello to Marlo, the little" | 340x30 | 25,138 | 3.1% |
| `.hud-map-disc`  | 88x88 | 286,16 | 2.4% |
| `#hud-goals.hud-goals` "○ Visit 2 special places — 0/2" | 226x27 | 16,92 | 1.8% |
| `.toast` "A little crab waves a claw. Sa" | 228x23 | 81,204 | 1.6% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 1.4% |
| `DIV` "Say hello to Marlo" | 147x29 | 16,256 | 1.3% |
| `.hud-points` "🐾 500" | 67x32 | 70,16 | 0.7% |
| `#hud-area.hud-area` "The Reef" | 61x18 | 313,109 | 0.3% |
| `.hud-badge` "🦘" | 24x24 | 16,137 | 0.2% |
| `.hud-badge` "👃" | 24x24 | 60,137 | 0.2% |
| `.hud-badge` "🐱" | 24x24 | 104,137 | 0.2% |

Reef, 360x640, walk start (41.1%). The same pieces on a short screen; the direction line wraps to two lines (328x48) and the badge row (y 137) touches it (y 138).

| Element | Size | At | Share |
|---|---|---|---|
| `DIV` "Marlo and the ReefA shy little" | 312x153 | 24,260 | 20.7% |
| `DIV` "Say hello to Marlo, the little" | 328x48 | 16,138 | 6.8% |
| `.hud-map-disc`  | 88x88 | 256,16 | 3.4% |
| `#hud-goals.hud-goals` "○ Visit 2 special places — 0/2" | 226x27 | 16,92 | 2.6% |
| `.toast` "A little crab waves a claw. Sa" | 228x23 | 66,204 | 2.3% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 2.0% |
| `DIV` "Say hello to Marlo" | 147x29 | 16,234 | 1.8% |
| `.hud-points` "🐾 500" | 67x32 | 70,16 | 0.9% |
| `#hud-area.hud-area` "The Reef" | 61x18 | 283,109 | 0.5% |
| `.hud-badge` "🦘" | 24x24 | 16,137 | 0.3% |
| `.hud-badge` "👃" | 24x24 | 60,137 | 0.3% |
| `.hud-badge` "🐱" | 24x24 | 104,137 | 0.3% |

Reef, 390x844, after the card closed (13.1%): the steady state of a place with a guide.

| Element | Size | At | Share |
|---|---|---|---|
| `DIV` "Say hello to Marlo, the little" | 340x30 | 25,167 | 3.1% |
| `.hud-map-disc`  | 88x88 | 286,16 | 2.4% |
| `#hud-goals.hud-goals` "○ Visit 2 special places — 0/2" | 226x27 | 16,92 | 1.8% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 1.4% |
| `.toast` "Spotted a dolphin family +5 🐾" | 203x23 | 93,204 | 1.4% |
| `DIV` "Say hello to Marlo" | 147x29 | 16,255 | 1.3% |
| `.hud-points` "🐾 505" | 67x32 | 70,16 | 0.7% |
| `#hud-area.hud-area` "The Reef" | 61x18 | 313,109 | 0.3% |
| `.hud-badge` "🦘" | 24x24 | 16,137 | 0.2% |
| `.hud-badge` "👃" | 24x24 | 60,137 | 0.2% |
| `.hud-badge` "🐱" | 24x24 | 104,137 | 0.2% |

Moon, 390x844, walk start (22.9%).

| Element | Size | At | Share |
|---|---|---|---|
| `DIV` "Pip on the MoonA little robot " | 312x153 | 39,233 | 14.5% |
| `DIV` "Wake Pip, the little robot asl" | 336x30 | 27,138 | 3.1% |
| `.hud-map-disc`  | 88x88 | 286,16 | 2.4% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 1.4% |
| `.hud-points` "🐾 500" | 67x32 | 70,16 | 0.7% |
| `#hud-area.hud-area` "The Moon" | 68x18 | 306,109 | 0.4% |
| `.hud-badge` "🦘" | 24x24 | 16,100 | 0.2% |
| `.hud-badge` "👃" | 24x24 | 60,100 | 0.2% |
| `.hud-badge` "🐱" | 24x24 | 104,100 | 0.2% |

Farm, 390x844, a job step (10.9%). The job box (220x81) is 5.4% by itself. (In this picture it overlaps the badge row: the badge row's `top` was last set before the box came up, because the box was added by the picture script, so read the overlap as a harness artifact; the size is real.)

| Element | Size | At | Share |
|---|---|---|---|
| `.hud-job.tap` "The barn cat's kitten wandered" | 220x81 | 16,92 | 5.4% |
| `.hud-map-disc`  | 88x88 | 286,16 | 2.4% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 1.4% |
| `.hud-points` "🐾 500" | 67x32 | 70,16 | 0.7% |
| `#hud-area.hud-area` "Appletree Farm" | 97x18 | 277,109 | 0.5% |
| `.hud-badge` "🦘" | 24x24 | 16,191 | 0.2% |
| `.hud-badge` "👃" | 24x24 | 60,191 | 0.2% |
| `.hud-badge` "🐱" | 24x24 | 104,191 | 0.2% |

Reef, 390x844, the skill card on top of the line, the chip and the goals (19.4%).

| Element | Size | At | Share |
|---|---|---|---|
| `.skill-unlock-inner` "NEW ABILITY UNLOCKED 🐾 Quiet P" | 195x140 | 98,219 | 8.3% |
| `DIV` "Say hello to Marlo, the little" | 340x30 | 25,167 | 3.1% |
| `.hud-map-disc`  | 88x88 | 286,16 | 2.4% |
| `#hud-goals.hud-goals` "○ Visit 2 special places — 0/2" | 226x27 | 16,92 | 1.8% |
| `#hud-rank.hud-rank` "🏆 Neighborhood Legend" | 171x27 | 70,52 | 1.4% |
| `DIV` "Say hello to Marlo" | 147x29 | 16,256 | 1.3% |
| `.hud-points` "🐾 505" | 67x32 | 70,16 | 0.7% |
| `#hud-area.hud-area` "The Reef" | 61x18 | 313,109 | 0.3% |
| `.hud-badge` "🦘" | 24x24 | 16,137 | 0.2% |
| `.hud-badge` "👃" | 24x24 | 60,137 | 0.2% |
| `.hud-badge` "🐱" | 24x24 | 104,137 | 0.2% |

Other sizes seen: the first-walk hint card (cream, a save that has not used up its hints) is 358x48 = 5.2% of 390x844; the co-walk partner chip is 63x22 (0.4%) and sits at y 138 at the right, **under the right end of the direction line** (the line is 340 wide from x 25), so on a co-walk in a guided place the two overlap; one toast is 203 to 279 by 23 (1.4 to 1.9%).

## What is cluttered (findings)

1. **One fact, four voices.** In the Reef at the start of a walk: the story card ("A shy little crab named Marlo needs a new shell. Say hello to him..."), the direction line ("Say hello to Marlo, the little crab by the ladder."), the toast ("A little crab waves a claw. Say hello!") and the chip ("Say hello to Marlo") all say it. With a first-walk hint up, the cream hint ("Someone small waits near the ladder. Say hello!") is a fifth. The Moon is the same with Pip.
2. **The story card is the biggest single thing**: 312x153, 14.5% of a 390x844 screen and 20.7% of a 360x640 one. It has a title, up to four chapter lines (the third and fourth are about later steps: the seals, the Sealab) and an OK button.
3. **The skill card** ("Your cat's stars") is 195x140 (8.3%) with a kicker, a name, an effect and the feat; the same words also arrive as a toast ("Quiet Paws: you can sneak up..."), so they are said twice.
4. **The top-left is two rows tall**: the points pill, then the rank pill with the words "Neighborhood Legend" (171x27, 1.4%), then the goals pill, then the badges row: four rows before the scene starts (to y 160).
5. **A short phone has no room**: at 640 px tall the same pieces cover twice the share, and the map (88 px) is 3.4% alone.
6. **Small collisions**: the badge row touches the direction line at 360x640; the partner chip sits under the line.

## Proposal (phones only: touch plus a narrow width)

All rules are scoped `html.phone body.touch-mode`, so the tablet, the laptop and the TV/Board are untouched (the profile code makes `html.phone` and `html.tv` exclusive, `src/profile.js` `apply()`).

1. **One voice at a time while the story card is up.** The card first; the line, the chip, the hint and the toast wait (they come back when it closes). Nothing is cancelled: the toast queue already holds toasts during a card (`setToastHold`). Mockup: CSS `:has([data-story-card]:not([style*="display: none"]))`. Worth about 6 to 8 points at the start.
2. **The story card is two lines on a phone**: no title, the first two lines only, **no OK button**: a tap anywhere on the card closes it (48 px tall already), and it leaves by itself after 12 s instead of 30 (the pause card's Story button still brings the whole card back). 153 px becomes 48 px. Needs a small change in `ui/storycard.js` (phone branch of `paint()` and `size()`, a click handler, a phone `SHOW_SECS`); the mockup does it with CSS.
3. **Top-left becomes one row**: the points pill and a trophy only; the rank's words live on the pause card, the summary card and the rank-up toast. The goals pill moves up 34 px, and the badge row with it (its `top` is computed by `skillbadges.js` from the pills' heights, so it follows). Pure CSS.
4. **The direction line is one small line and yields to the chip.** 12 px, 21 px tall; once the guide's speech chip is on screen next to the thing it names, the line steps aside (the chip is the "where", the line was only needed to find it). Mockup: CSS `:has` on the chip's `display: block`. Proper version: `guideroom.js` `placeLine()` hides the line on a phone while `chipOn` (one place for the Reef, Moon, Crystal and Greenhouse guides).
5. **The hint card is a smaller pill** (13 px, no picture, 3 px padding). The M2 pass already took it to 15 px; this is one step more. CSS.
6. **A new skill is one pill, not a card**: name and effect only (kicker and feat hidden), and **either** the pill **or** the toast, not both: `skillbadges.js` should not toast what the pill says. 140 px becomes 69 px (and no second toast). CSS for the pill; one condition in `skillbadges.js` for the toast.
7. **A job box is a band**: 12 px words with the stamps beside them (not under), as wide as the room left of the corner map; the whole box stays the 44 px "ask for help" target (hit area `::before`). 81 px becomes about 48 px. CSS.
8. **A short phone (under 700 px tall) gets a 72 px map.** (`VALUES.phone.map` stays 88; the 72 is an extra rule for short screens.) Not done in the mockup: fold the badge row into one chip while a message is up (about 1 point on a 640 px screen), and drop the area caption under the map on short phones (0.5 point).

Kept as they are: 44 px targets (controls, the goals pill's hit area, the toast's hit area, the badges' hit areas), one toast at a time, the TV/Board rules, tablets. Nothing is removed from the game: every line that is hidden is shown at its turn or on the pause card.

## Result (the mockup over the real game)

Highlights, 390x844: walk start in the Reef 26.4% to 10.2%; Moon 22.9% to 9.8%; after the card (Reef) 13.1% to 8.5%; a burst of finds 12.9% to 10.0%; the skill card 19.4% to 11.2%; a job step 10.9% to 8.3%; a co-walk partner chip 14.0% to 9.0%.

The target of about 12% is met on every 390x844 moment measured (the highest is the Farm's walk start, 11.8%). On a 360x640 phone it is met in three of seven moments and missed in the others: Reef walk start 13.4%, a burst of finds 13.8%, the skill card 13.7%, Farm walk start 15.1%. What stays there is the map (72 px), the points pill, the goals pill and the badge row, about 8% together, which this proposal does not remove. If the owner wants 12% there too: fold the badges into one chip, drop the area caption, or let the goals pill hide while a toast is up.

## Files and CSS each change would touch

New (lazy, phone only):

- `src/ui/phonehud.css`: the CSS in the appendix, every selector starting `html.phone` (a pin test checks that). About 3.7 kB raw / 1.2 kB gzipped.
- Loaded by one line in `createHud()` (`src/ui/hud.js`): `if (getProfile() == 'phone') import('./phonehud.css');` (hud.js already imports `getProfile`). The line must be line-neutral for `npm run filesize` (join it to an existing line). The `skillbadges.js` precedent (`import './skillbadges.css'`) is the same idea, but that module only loads once a badge exists, so it cannot carry this.

Small JS changes in lazy modules (each a few lines, none in the start-up bundle):

- `src/ui/storycard.js`: phone branch of `paint()` (title off, two lines), the OK button hidden on a phone and the card takes the tap (a `click` closes it; the card already switches `pointerEvents` for a long card), a phone `SHOW_SECS` of 12. `src/ui/storycardwords.js` needs no change (the lines are already an array: the story, then the task).
- `src/world/guideroom.js` `placeLine()`: hide the line on a phone while the guide's chip is on (`live.chipOn` is set in `reefguidelive.js`, `moonguidelive.js`, `crystalguidelive.js`, `greenhouseguidelive.js`, which already call `placeLine`; they pass it one more flag).
- `src/ui/skillbadges.js`: no toast when the skill card is going to show the same words on a phone (leave the toast when it is not).
- `src/game/celebrate.js`: none (the card's markup stays; CSS shortens it). Use a visually-hidden clip rather than `display: none` for the kicker and the feat, so a screen reader still reads them.

Not touched: `src/style.css` (its M2 and Phone messages blocks stay; the new sheet comes after them in the cascade), `src/tv/*`, `src/board/*`, the tablet and laptop rules, `profilevalues.js`.

## Risks: pins and tests that read HUD source

- `test/phonemessages.test.js` slices `style.css` from the last `/* Phone messages` to the end of the file: **do not append to `style.css`**; the new sheet avoids it.
- `test/profilevalues.test.js` pins `html.phone body.touch-mode { --map-size: 88px` and `VALUES.phone` as `{ map: 88, toasts: 1, cap: 1.5 }`: unchanged; the short-screen 72 px is a separate rule in the new sheet (with a new pin).
- `test/touchlint.test.js` and `test/touchtargets.test.js` read the CSS for sub-44 px interactive selectors: the job box (`.tap`, role button) keeps a `::before` hit area; the goals pill, toasts and badges keep theirs; the 20 px job stamps are not interactive. Add the new sheet to the lint's file list, and the story card's tap target (48 px tall).
- `test/storycardroom.test.js`, `storycards.test.js`, `phonecard.test.js`, `guideroom.test.js`, `hudrooms.test.js`: the geometry of where the card, the line, the toast and the chip stand. They read live rectangles, so moving the goals pill up is followed, but they pin the card's phone size, and `phonecard.test.js` pins that **a job's line wraps instead of ending in an ellipsis**: the mockup keeps that (it does not clamp the words).
- `test/hud.test.js`, `hudpass.test.js` (pins on `hud.js`): only the one `import()` line is added.
- `test/celebrate.test.js`: `cardHtml` markup unchanged.
- `test/tvcss.test.js`, `boardtext.test.js`, `hudjobbox.test.js`: untouched by the scoping; add a pin test that every selector in `phonehud.css` begins with `html.phone`.
- The `:has()` rules need iOS 15.4 or later; `style.css` already relies on `:has`. `visibility: hidden` on the toast stack while the card is up takes it out of screen readers for those seconds; the card itself is `role="status"`.
- Left-handed mode mirrors `.hud-top`; the mockup was only run right-handed (check `body.left-handed` before building).

## Start-up cost

About zero. The sheet is a lazy chunk (Vite emits a separate CSS file for a dynamic `import()`), so `npm run headroom` and `test/fixtures/startup-kb.json` do not see it. The one `import()` line in `hud.js` is about 0.1 kB, under the 0.5 kB allowance (re-record with `node scripts/recordstartup.mjs` only if the number moves). The JS changes are in lazy modules (`storycard.js`, `guideroom.js`, `skillbadges.js`). To get exactly zero, put the `import()` in a lazy module that already runs on every phone walk instead of `hud.js`.

## Open questions for the owner

- Is the rank's name worth keeping on the walking screen for a child who earned it? (The proposal moves it to the pause card, the summary and the rank-up toast.)
- Story card: is it right that a tap closes it and it leaves after 12 s on a phone? (It stays one tap away on the pause card.)
- Do we want the same trim on the iPad? (The tablet start moment is 18.8% in the Reef and 14.3% in the Neighborhood; not proposed here.)

## Appendix: the mockup CSS (injected over the real game; becomes `src/ui/phonehud.css`)

The `!important`s are there because the story card, the guide line and the chip are styled inline by their modules; the real version moves those sizes into the modules (`size()` in `storycard.js`, the guide `make()` calls) and drops most of them. The card's `top: 124px` is only the mockup's: the real card keeps `clearOfTheTop()`.

```css
/* AFTER mockup: the proposed phone walk HUD, injected over the real game. html.phone only. */

/* 1. Top-left: points and a cup on ONE row (the rank's words live on the pause card); the goals pill moves up under it. */
html.phone body.touch-mode .hud-top { flex-direction: row !important; align-items: center; gap: 6px; }
html.phone body.touch-mode .hud-top .hud-rank { padding: 4px 8px; margin: 0; }
html.phone body.touch-mode .hud-top .hud-rank .rank-title { display: none; }
html.phone body.touch-mode .hud-goals { top: calc(max(16px, env(safe-area-inset-top)) + 42px) !important; }

/* 2. The story card is two lines: no title, no extra chapters, no OK button (a tap anywhere on the card closes it). */
html.phone [data-story-card] { font-size: 12px !important; padding: 6px 10px !important; line-height: 1.2 !important; top: 124px !important; max-height: none !important; overflow: visible !important; }
html.phone [data-story-card] > div:nth-child(1), html.phone [data-story-card] > div:nth-child(3), html.phone [data-story-card] > button { display: none !important; }
html.phone [data-story-card] > div:nth-child(2) > div:nth-child(n+3) { display: none !important; }
html.phone [data-story-card] > div:nth-child(2) > div:first-child { font-size: 1em !important; }

/* 3. One voice at a time: while the card is open, the line, the chip, the hint and the toast wait. */
html.phone:has([data-story-card]:not([style*="display: none"])) :is([data-guide-line], #hud-hint, #hud-toasts, [data-reef-guide] > div[aria-hidden="true"]:nth-child(3), [data-moon-guide] > div[aria-hidden="true"]:nth-child(3)) { visibility: hidden !important; }

/* 4. The guide's direction line is one small line. */
html.phone [data-guide-line] { font-size: 12px !important; padding: 2px 10px !important; border-width: 1.5px !important; border-radius: 12px !important; line-height: 1.25 !important; max-width: calc(100vw - 32px) !important; }

/* 5. The hint card is a smaller pill, one or two lines. */
html.phone #hud:not(.lesson-on) .hud-hint:not(.chip) { font-size: 13px !important; padding: 3px 10px !important; border-width: 1.5px !important; border-radius: 12px !important; }
html.phone #hud:not(.lesson-on) .hud-hint:not(.chip) .hud-hint-pic { display: none; }

/* 6. A new skill: one pill (name and what it does), not a card. */
html.phone .skill-unlock { top: 22% !important; }
html.phone .skill-unlock-inner { padding: 5px 12px !important; border-radius: 14px !important; box-shadow: none !important; animation: none !important; }
html.phone .skill-unlock-kicker, html.phone .skill-unlock-feat { display: none !important; }
html.phone .skill-unlock-name { font-size: 0.95rem !important; margin: 0 !important; }
html.phone .skill-unlock-effect { font-size: 0.78rem !important; margin: 0 !important; }

/* 7. A job: the words in two lines, the stamps beside them. */
html.phone .hud-job:not(.hidden) { max-width: calc(100vw - 32px - var(--map-size) - 12px) !important; padding: 3px 8px !important; display: flex !important; align-items: center; gap: 8px; }
html.phone .hud-job .job-head { font-size: 12px !important; margin: 0 !important; line-height: 1.2; }
html.phone .hud-job ol { margin: 0 !important; flex: none; }
html.phone .hud-job li { min-width: 20px !important; height: 20px !important; line-height: 20px !important; font-size: 13px !important; }

/* 8. A short phone (under 700 px tall) gets a 72 px map; the written line steps aside once the guide's chip stands by the thing it names. */
@media (max-height: 700px) { html.phone body.touch-mode { --map-size: 72px; } }
html.phone:has(:is([data-reef-guide], [data-moon-guide]) > div[aria-hidden="true"]:nth-child(3)[style*="display: block"]) [data-guide-line] { visibility: hidden !important; }
```
