# The walk screen on the smallest phones (360x640 and 640x360): what is still too much, and how to cut it

Status: design only, 2026-12-09 (measurements re-verified 2026-12-17 on main commit 49c98d035). No product code changed (nothing under `src/`, `test/` or `scripts/`). The CSS in this page was only injected over the running game to measure and to draw the mock-ups.

The ask (one of the owner's children): the walk screen is cluttered, messages take a quarter of a phone. `docs/phone-hud-proposal.md` (2026-12-06) measured it and proposed a fix; on a 360x640 phone it reached the 12% target in only three of seven moments ("Result", `docs/phone-hud-proposal.md:190`). Since then several phone passes landed. This page re-measures **today's `main`** on the two smallest shapes (an upright 360x640 and a sideways 640x360), says what is still over 12%, and designs the rest.

## Short answer

- Most of the 2026-12-06 proposal is already live, and it worked: the 360x640 walk start in the Reef went from **41.1%** of the screen to **17.7%** (not exactly comparable: this run also counts the map as a 72 px square and the sound button). On both small shapes the **steady states are all at or under 10.9%**: after the card closes, a burst of finds, a skill toast, a job step upright.
- Three moments are **still over 12%**, on every place measured (Reef, Moon, Farm, Neighborhood):
  1. **The walk-start story card**: 17.7 to 22.4% over the runs (up to 12 s, then it leaves).
  2. **The new-skill pill**: 13.1 to 16.3% in the Reef and Neighborhood (about 4 s).
  3. **The job box sideways** (640x360): 14.7% (it is a strip 524 px wide there).
- Cause: on a small screen the furniture that never goes away (points, sound, map, goals pill, skill badges, the map's caption) is already about 7% of the screen, so a message may take only about 5%. Today the card is 8 to 12% and sits on top of all of it.
- Recommendation (**option B**): the voice rule the game already has ("one message at a time") also covers the furniture while a card or a pill is up, the phone's card says **one sentence**, and the sideways job box is one line. That is **CSS plus one small JS change in a lazy module** (`ui/storycard.js`). Every measured moment then lands at or under **11.3%** on both shapes (table below; the Moon walk start was not run with the one-sentence card, option A alone gives it 10.6 and 9.4%). Two jobs, weight 1 each.
- The proposal's own CSS, injected as written, is **not** enough any more: it brings the walk start only to 12.7 to 16.1%, and it sets type back to 12 px, against the 14 px floor that PR #436 made (and `test/phonequarter.test.js` pins).

## What is already done (checked in the source and by running it)

| What | Where it landed |
|---|---|
| Messages a tenth, not a quarter: the lazy phone sheet `src/ui/phonehud.css`, one toast at a time, the short walk-start card (two lines, no title, no OK button, a tap closes it, leaves after 12 s: `PHONE_SHOW_SECS`, `src/ui/storycard.js:20`) | #278 (merged 2026-12-07) |
| The rank pill is off the walk screen (the proposal's item 3; the goals pill sits under the points) | `e72a7d2ce`, merge train #427 |
| A message never takes more than a quarter; 14 px floor; the order card, toast, hint, direction line; the new-skill pill (kicker and feat clipped, not removed) | #436 (merged 2026-12-09) |
| The job box: 14 px, two lines, stamps beside the words, hit area 44 px, steps aside for a card or a toast | #555 (merged 2026-12-09) |
| 44 px taps: skill badges, settings sliders (the small-taps pass) | #468 (merged 2026-12-09) |
| The pause menu no longer moves under the finger | #230 |
| The direction line steps aside while the guide's chip stands by the thing (`placeLine(..., chipOn)`, `src/world/guideroom.js:55`), the 72 px map under 700 px tall | in `main` |

Not done, and the subject of this page: the card's length, the furniture under a card or a pill, the sideways job strip. Open and unrelated to the walk screen: #702 (the Den shop on a phone).

Proposal item by item: 1 (one voice at a time) live for the toast, hint, line, chip and job box; **not** for the goals pill, badges and caption. 2 (short card) live, but still two paragraphs. 3 (rank off) live. 4 (line yields to the chip) live. 5 (hint pill) live at 14 px. 6 (skill pill) live as a pill; the "no toast as well" half needs nothing, because no unlock toast exists (the pill, the burst and the fanfare are the whole unlock; `src/game/walk.js:197`). 7 (job band) live at 14 px. 8 (72 px map) live.

## Method

Same as `docs/phone-hud-proposal.md` ("Method"): the real game (`npm run dev`), headless Chrome (swiftshader) over DevTools with the `scripts/record-page.mjs` helpers, touch emulation on, so the page runs the real `html.phone body.touch-mode` profile. A saved game with all places open and the first-walk hints used up; **Explore** is clicked; sizes 360x640 and 640x360.

- **Measure**: every visible, painted (background, border, text, or the map's canvas) element in the HUD layer (a `fixed` or `absolute` layer or inside one), outside the touch controls; the share is the **union** of their rectangles over the screen, so overlaps count once. The corner map counts as its full 72 px square. Not counted: the touch controls (joystick, pounce, meow, photo, pause) and the contextual action button (for example "Ride the seal"), because they stay 44 px and appear by chance.
- **Now** = `main` as it is. **Proposal CSS** = the appendix of `docs/phone-hud-proposal.md` injected after the walk starts. **Recommended** = the CSS in "Recommended CSS" below, injected the same way. Option B also runs a three-line script that keeps the first sentence of the card (what the JS change would do).
- New in this run: all variants of a moment are measured **inside one synchronous page call**, so they see the same game state (the game's voices come and go by themselves; one-by-one measuring gave different states per variant).
- Moments: walk start with the card up; after the card (tapped closed: goals, chip or line, a toast); a burst of three finds (`bus.emit('discovery')`); a plain toast ("Quiet Paws: ..."); the new-skill pill (`createUnlockCelebration`); a job step (`createJobBox`, the Farm's words). Places: Reef, Moon, Farm, Neighborhood.
- The harness and its numbers are in `tools/verify/phone-small/` (`run.mjs`, `all.mjs`, `table.mjs`, the CSS under `variants/`, the raw numbers in `results/*.json`). Pictures are gitignored.
- Limits: one run per cell; the game's own barks, prompts and toasts arrive at random, so a cell moves by about 2 points between runs (the same "now" cell measured 19.8% and 22.2% in two runs). The machine was heavily loaded (load average 60 to 170), which slows the game but not the layout.

## Measurements

Re-measured on 2026-12-17 (main commit 49c98d035). Share of the screen covered by HUD and messages (controls excluded). **Bold** = over 12%.

**Answer to the job question**: every walk-start moment measured is **over 12%** on the smallest phones (360x640 and 640x360). Walk starts range from 17.7–20.0% of the screen. A follow-up build (phone-badges-one-chip) is needed to reach 12% or under at walk start by hiding the goal pill, skill badges, and map caption while the story card is up.

### 360x640 (upright)

| Moment | Place | Now | Proposal CSS | Recommended (A) | A + one-sentence card (B) |
|---|---|---|---|---|---|
| Walk start, story card up | Reef | **17.7** | **13.3** | 10.6 | 11.0 |
| Walk start, story card up | Moon | **17.9** | **12.7** | 10.6 | |
| Walk start, story card up | Farm | **18.5** | **16.0** | 10.6 | 8.5 |
| Walk start, story card up | Neighborhood | **18.1** | **15.4** | **13.0** | 11.0 |
| After the card (goals, chip or line, a toast) | Reef / Moon / Farm / Neighborhood | 9.4 / 10.5 / 7.7 / 7.5 | same | same | |
| A burst of finds | Reef / Moon / Neighborhood | 9.7 / 7.7 / 10.4 | same | same | |
| A skill toast | Reef / Moon / Neighborhood | 10.3 / 8.2 / 10.9 | same | same | |
| A new-skill pill | Reef | **14.6** | **14.3** | 11.1 | |
| A new-skill pill | Moon | 10.2 | 10.0 | 11.1 | |
| A new-skill pill | Neighborhood | **13.1** | **12.9** | 11.1 | |
| A job step | Farm | 9.2 | 8.7 | 9.2 | |

### 640x360 (sideways)

| Moment | Place | Now | Proposal CSS | Recommended (A) | A + one-sentence card (B) |
|---|---|---|---|---|---|
| Walk start, story card up | Reef | **19.8** | **14.2** | 9.4 | 11.3 |
| Walk start, story card up | Moon | **19.7** | **13.9** | 9.4 | |
| Walk start, story card up | Farm | **19.9** | **16.1** | 12.1 | 11.3 |
| Walk start, story card up | Neighborhood | **20.0** | **16.1** | **14.8** | 11.3 |
| After the card | Reef / Moon / Farm / Neighborhood | 9.9 / 8.8 / 7.7 / 8.2 | same | same | |
| A burst of finds | Reef / Moon / Neighborhood | 10.2 / 8.0 / 10.4 | same | same | |
| A skill toast | Reef / Moon / Neighborhood | 10.2 / 8.0 / 10.4 | same | same | |
| A new-skill pill | Reef | **16.3** | **15.0** | 9.2 | |
| A new-skill pill | Moon | 10.8 | 10.2 | 9.2 | |
| A new-skill pill | Neighborhood | **13.4** | **12.8** | 9.2 | |
| A job step | Farm | **14.7** | 11.6 | 10.2 | |

Reading the tables:

- "Now" and "Proposal CSS" differ only where the proposal's rules are not yet live (the card, the skill pill, the job strip); in the steady states the proposal's CSS changes nothing, because main already has it.
- The recommended CSS leaves one cell of option A over (Neighborhood walk start, 13.0 and 14.8%): that card's first sentence is three lines. Option B's one-sentence card fixes it (11.0 and 11.3%).
- Moon "after the card" is 10.5% because the Moon guide's chip never came up in the harness, so the written direction line (328x40, 5.7%) stayed; in the game the line steps aside once the chip is up (same as the Reef: 9.4%).
- The "recommended" new-skill pill in the Moon (11.1%) is a little above "now" (10.2%): option A's rule that puts the name and the effect side by side makes the pill wider (328x53). See "What I would not build".

### Where 12% goes on a small screen

At 360x640 the area is 230,400 px (the same at 640x360). Today's furniture, with nothing else up (Reef): the corner map 72x72 (2.3%), the points pill and the sound button (1.6 to 1.9%), the goals pill (2.2%), the three skill badges (0.9%), the map's caption (0.5 to 0.8%): **about 7.5 to 8%**. Only 4 to 4.5 points are left for a message, which is **about 10,000 px: two lines of 14 px text across 330 px**. So at 360x640 the rule is: **a message is two lines, or the furniture steps aside while it is up**. The story card is three or four lines today (324x67 to 364x77, 7 to 12%), and a skill pill is 72 px tall with the goals pill under it.

### What a moment is made of (now)

- Walk start, Reef, 360x640 (17.7%): card 324x77 (10.8%: the first sentence in two lines, the task in one), map 72x72, goals pill 163x27, points, sound, badges, caption.
- Walk start, Farm, 640x360 (19.9%): card 364x77 (12.2%), goals pill 185x29, map, points 85x38, sound, caption.
- New-skill pill, Reef, 360x640 (14.6%): pill 180x72 (5.6%), the toast under it, the goals pill and badges at the top-left, the direction line.
- Job step, Farm, 640x360 (14.7%): job box **524x40** (9.1%, the words in one stretched line plus four stamps; its width is `100vw - 32 - map - 12`), the rest is furniture.

## Three options

### A. CSS only (`src/ui/phonehud.css`, lazy, every selector `html.phone`)

Cost: about 0.9 kB of CSS in the lazy phone sheet, no start-up change, no JS. Rules (full text under "Recommended CSS"):

- R1. While a story card or a new-skill pill is up, the goals pill, the skill badges, the map's caption and the job box wait (`visibility: hidden`, not removed), and so do the direction line, hint and toasts during a pill. The same "one voice at a time" rule the sheet already has for toasts, hints, line and chip (`phonehud.css` rules 2, 4c, 6b), extended.
- R2. The short card shows its first paragraph only (the task line waits; the goal pill and the guide's chip say it a moment later).
- R4. Sideways, the job box is at most 62vw wide with its words cut at one line.

Result: every measured moment at or under 12%, except the Neighborhood walk start (13.0 and 14.8%) and, at the edge, the Farm walk start sideways (12.1%). Risk: the first sentence of a card may not carry the task (the Farm's first sentence says "A busy farm with four small jobs", the task is the next line); the goals pill is hidden for up to 12 s at the start of every walk.

### B. CSS plus one small JS change in a lazy module (recommended)

Everything in A, plus in `src/ui/storycard.js` (lazy: it is loaded by the walk, not at start-up) the phone's short card text is **the first sentence of the card**, not the first two paragraphs: `paint()` for `short` cuts at the first `.`, `!` or `?` followed by a space. And the card is as wide as the screen allows (360x640: `100vw - 16px`; sideways `min(78vw, 520px)`) so one sentence is two lines at most. Cost: about 6 lines in `storycard.js` (keep the edit line-neutral for `npm run filesize`), about 0.2 kB, no start-up change. Result: every walk-start cell measured (Reef, Farm, Neighborhood, both shapes) at **8.5 to 11.3%**. The Reef goes up (10.6 to 11.0 upright, 9.4 to 11.3 sideways) because the card is wider; the Neighborhood comes down from 13.0 and 14.8 to 11.0 and 11.3. Risk: the card says less. Mitigation: nothing is lost, the pause card's Story button still brings the whole card back, and the chip and the goal pill carry the task.

### C. A bigger rethink: one panel at a time

A single message slot on a phone (`src/ui/phoneslot.js`): the story card, the skill pill, a toast, the hint, the direction line and the job box all ask the slot to show them; it keeps a priority order and a queue, and everything else on the walk screen except the map, the points and the controls hides while the slot is occupied. Cost: a new module and changes to `hud.js` (toasts), `storycard.js`, `celebrate.js`, `guideroom.js` and `jobs/jobbox.js`, about 5 files, plus a new test file and the CSS `:has()` rules deleted. Result: the share would be the same as B at best (the card is still two lines) but without the cascade of `:has()` selectors, and a single place to tune. Risk: it moves timing rules that five modules pin in tests (`storycardroom`, `guideroom`, `hudrooms`, `phonehud`, `phonequarter`), and a missed hand-off leaves a message stuck behind another. Weight: 3 jobs. Not needed to hit the number; worth doing only if more voices are added (cue marks, holidays, the postcard album are all queued ideas that add a message).

### Recommendation

**Option B.** It is the smallest change that gets every measured cell to 12% or under on both shapes, it adds no start-up size, and it reuses the voice order that #436 and #555 already pin. Option A alone is a safe first step (the whole CSS can ship by itself) and leaves two cells at 13 to 15% for the Neighborhood's long card. Option C is not worth its risk today.

## Recommended CSS (what was injected; becomes the new rules in `src/ui/phonehud.css`)

```css
/* R1. One voice at a time, for the furniture too: while a story card or a new-skill pill is up, the goals pill, the skill badges, the map's caption and the job box wait. */
html.phone:has([data-story-card]:not([style*="display: none"]), .skill-unlock) :is(#hud-goals, #hud-badges, #hud-area, .hud-job) { visibility: hidden !important; }
html.phone:has(.skill-unlock) :is([data-guide-line], #hud-hint, #hud-toasts) { visibility: hidden !important; }

/* R2. A phone's walk-start card says one sentence. (Option B does this in storycard.js instead, and cuts at the first full stop.) */
html.phone [data-story-card] > div:nth-child(2) > div:nth-child(n+2) { display: none !important; }
html.phone [data-story-card] > div:nth-child(2) > div:first-child { font-size: 1em !important; }
html.phone [data-story-card] { padding: 0.3em 0.7em !important; }

/* R4. Sideways, the job box is one line of words, not a strip across the screen. */
@media (max-height: 500px) { html.phone .hud-job:not(.hidden) { max-width: min(62vw, 400px) !important; } html.phone .hud-job .job-head { -webkit-line-clamp: 1 !important; } }

/* B1 (option B only). The card as wide as the screen allows, so one sentence is two lines at most. */
html.phone [data-story-card] { width: calc(100vw - 16px) !important; max-width: 560px; }
@media (max-height: 500px) { html.phone [data-story-card] { width: min(78vw, 520px) !important; } }
```

(The measured run also had an R3, a rule that put the pill's name and effect side by side. It made the pill wider and no better, see below, so it is **not** part of the recommendation. The numbers above include it: the pill cells are pessimistic by up to about 2 points.) Type stays at 14 px everywhere: nothing here goes under the #436 floor.

### What I would not build

- **R3 (name and effect side by side)**: the pill got wider (328x53) and no shorter than 180x72 in area; it is why the Moon pill is 11.1% instead of 10.2%. The saving in the pill moments comes from R1 (the goals pill, badges, toast and line wait for the 4 seconds).
- **The proposal's 12 px type** (items 2, 4, 5, 7 of its appendix): below the 14 px floor.
- **Hiding the points pill or the sound button**: they are 1.6 to 1.9% together and the points are what a child checks.
- **A phone-only smaller map (under 72 px)**: the map is 2.3%, and it is the thing the older child uses most.

## Build plan (jobs, in order)

One job per file area. Weight 1 = a small, one-sitting job; every job runs the repo gates and the full suite.

| # | Job | Files | Pin tests it must keep green (and the rows it adds) | Weight |
|---|---|---|---|---|
| 1 | `phone-furniture-waits`: R1, R2 (CSS fallback), R4 in the lazy phone sheet | `src/ui/phonehud.css` only | `test/phonehud.test.js:18` (every selector starts `html.phone`: the new `:has()` rules do); `test/phonequarter.test.js` (the one-at-a-time row at line 63: add a row for "goals, badges, caption and job box wait while a card or a pill is up", and a row that the sideways job box is one line and at most 62vw; the 14 px and 25vh rows must not change); `test/touchlint.test.js` and `test/touchtargets.test.js` (read the sheet for sub-44 px tap targets: `visibility: hidden` adds none); `test/hudjobbox.test.js` | 1 |
| 2 | `phone-card-one-sentence`: the short card keeps the first sentence and is as wide as the screen allows | `src/ui/storycard.js` (`paint()` and `size()`, a few lines; `PHONE_W` at line 156 is the phone test), and B1 in `phonehud.css` | `test/phonehud.test.js:43` (says the short card is "two lines": rewrite to "one sentence"), `test/storycards.test.js`, `test/storycardroom.test.js` (card geometry), `test/phonequarter.test.js:78` (the card's 14 px and quarter cap at 360x640 and 844x390: add 640x360), `test/phonecard.test.js` | 1 |
| 3 (optional) | `phone-job-title`: on a phone the job box shows the job's short title ("The barn cat's kitten"), not the premise, so the sideways box is not cut mid-sentence | `src/jobs/jobbox.js`, `src/jobs/live.js:159` (`heading`) | `test/phonecard.test.js` (pins that a job's line wraps rather than ending in an ellipsis: this job changes that on a phone, so it is only worth it if the one-line cut of job 1 looks wrong in a picture), `test/hudjobbox.test.js` | 1 |

Both jobs 1 and 2 are phone-only (`html.phone`, the `short` card), lazy, and change no save, so no `features/editions.json` line is needed (nothing new, no new switch). Start-up size does not move (job 2 is in a lazy module; check with `npm run headroom`). Job 1 can ship alone and takes 10 of the 13 cells that are over 12% today to 12% or under (the Farm walk start sideways stays at 12.1%, inside the noise); job 2 finishes the other three (the two Neighborhood walk starts and that Farm cell). A measuring pin cannot run layout in Vitest, so the new rows compute heights from the CSS caps (the method of `test/phonequarter.test.js`); the real check is the picture harness in `tools/verify/phone-small/` (`node all.mjs now,rec`).

## Mock-up pictures (same game, same moment, before and after)

Gitignored, on the laptop in the working copy of this branch: `tools/verify/phone-small/shots/`. Before = `now`, after = `rec` (option A's CSS), `recB` for the one-sentence card. The picture's CSS is injected the way the proposal's method did it.

Walk start with the story card up (Reef):

- `start-now-reef-360x640.png`: before. Look for: the 324x77 card, and under it nothing else; the goals pill and the three badges at the top-left, the map and caption at the right.
- `start-rec-reef-360x640.png`: after. Look for: one sentence, 324x50; the goals pill, badges and caption are gone for the length of the card; the map and the points stay.
- `start-now-reef-640x360.png` and `start-rec-reef-640x360.png`, `start-recB-reef-640x360.png`: sideways. Before: a 364x77 card with the goals pill; after: one line, 364x50 or less, centred under the points.
- Neighborhood (the long card): `start-now-neighborhood-360x640.png`, `start-rec-neighborhood-360x640.png`, `start-recB-neighborhood-360x640.png`. Look for: three lines before and after A (324x67), two lines after B.

New-skill pill (Moon, because the Reef's random seal prompt clutters it):

- `pill-now-moon-360x640.png`, `pill-rec-moon-360x640.png`, and the same at `640x360`. Look for: the same pill; after, the toast, direction line and goals pill are not under it.

Job step (Farm):

- `job-now-farm-360x640.png`, `job-rec-farm-360x640.png`: little change upright (9.2%).
- `job-now-farm-640x360.png`, `job-rec-farm-640x360.png`: before, a strip across the whole width (524x40); after, one line cut at "The barn cat's kitten wandered into th...", about 400 px, with the stamps beside it. Look for whether the cut words are acceptable (job 3 is the cure if not).

Also in that folder: every other moment, `<moment>-<now|proposal|rec>-<place>-<size>.png` (moments: `start`, `aftercard`, `finds`, `skilltoast`, `skillcard`, `job`). Note: the `skillcard-*` pictures drift from their numbers, because the pill fades while the pictures are taken one after the other; the `pill-*` pictures show the pill again before each shot.

## What I could not measure

- **Real iPhone font metrics.** Headless Chrome used its own font stack; line breaks (and so the card's line count and every number here that depends on it) can differ by a few pixels or a word on a device. The Neighborhood and Farm cells close to 12% (11.0 to 12.1%) could land on either side.
- **A real finger and a real iOS Safari**: touch was emulated; hit areas are checked from the CSS, not from a device. `:has()` needs iOS 15.4 or later (the sheet already relies on it).
- **Real frame timing**: the machine was heavily loaded, so how long a toast or a card stays up in seconds was not measured, only what it covers while it is up. The card's 12 s and the pill's few seconds are read from the code.
- **Left-handed mode** (it mirrors `.hud-top`): not run.
- **One run per cell** (about plus or minus 2 points). The Moon guide's chip did not come up in the harness, so a Moon steady state is shown with the written line.
- The co-walk partner chip, the first-walk hint card and the Board/TV layout were not re-measured; the first two were under 12% in the 2026-12-06 table on 390x844 and have not been touched since, the third is not a phone.

## Open questions for the owner

- Is it fine that, for the 12 seconds the story card is up at the start of a walk (and the 4 seconds of a new-skill pill), the goals pill and the three skill badges go quiet and come back?
- Is one sentence enough for the walk-start card on a phone, with the task said by the chip and the goal pill a moment later? (It is one tap away in full on the pause card.)
