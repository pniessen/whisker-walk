# Review: which findings in docs/a11y-audit.md are fixed on main, 2026-12-17

Read against `main` at `2f8a02c2e`. Code and tests read only: nothing was run in a browser, on a device or with a screen reader, and no
`src/` or test file was changed. Line numbers are at that commit. Findings the 2026-12-11 note ([`2026-12-11-a11y-audit-doc.md`](2026-12-11-a11y-audit-doc.md))
already showed fixed were not re-audited; only their evidence is repeated so the table is complete.

**In short:** of the 14 ranked findings, 8 are fixed (1 to 7 and 13), 1 is changed (14, the map: the Go-button contrast and the card focus
are done, the arrival announcement is not), 1 is half fixed (9), 1 is unchecked (10) and 3 are still open (8, 11, 12). Since 2026-12-11 the queue
closed three things that note listed as open: the job's trouble is spoken (#1282), a walk reads the device's reduced-motion setting (#1213) and
the skateboard's buttons carry their own names (#1450). Two follow-ups from that note are still not built: the new-skill card and the story card are
silent to a screen reader.

## The ranked findings

| # | Finding | Status 2026-12-17 | Evidence (file:line, test row) |
|---|---|---|---|
| 1 | Pause / Ready card: focus, dialog, inert HUD | **fixed** (Escape still does not resume, as the row chose) | `src/ui/pausecard.js:18` (focus, `inert`); `src/game/walkcards.js:68` (`role="dialog" aria-modal aria-labelledby`). Pinned by `test/pausecard.test.js:103` and `:46`, and `test/a11y-names.test.js` (pause card in each mode). `src/game/walkkeys.js:105` handles Escape for the chat wheel only. |
| 2 | Escape from the dressing room drops focus | **fixed** | `src/ui/dressingroomview.js:238-246` (`focusAfter = '[data-dr-wardrobe]'` from Escape). Since 2026-12-11, opening Dress up from a key or pad also lands on the first slot (`:267`, `test/dressingroomcontroller.test.js:935` and `:940`). I found no test row that presses Escape and checks the landing; the `back()` rows (`:355`) check what closes, not where focus goes. |
| 3 | Canvas has no name | **fixed** | `index.html:23` (`role="img"` and `aria-label`). No test row names it. |
| 4 | HUD pill contrast | **fixed**, one pill left (see the next-job list) | Five rules at `.7` (`src/style.css:34`, `:54`, `:94`, `:281`). `.hud-roster-chip` is still `rgba(20,26,38,0.55)` at `src/style.css:74`. No test row. |
| 5 | `#hud-goals` focusable with no role | **fixed** | `src/ui/hud.js:156` (`role="group"`, `aria-label`). No test row names the role. |
| 6 | Settings sliders 22 px | **fixed** on touch screens | `src/style.css:806-808` (`body.touch-mode`, not TV mode). A mouse still gets the thin slider; no test row. |
| 7 | Pause switches 42 px | **fixed** (the measurement was the hidden checkbox) | The tap target is the label with `min-height: 44px` (`src/style.css:952`, `src/game/pausebits.js:20`). |
| 8 | Dressing room helper text contrast | **open** | `.dr-spin-hint` is `font-size: 11px; opacity: .45` (`src/style.css:1535`); `.dr-slot small` is `opacity: .6` (`:1575`). No contrast row. |
| 9 | Visit celebration focus | **half fixed** | The present button takes focus (`src/ui/visitcelebration.js:306`). Closing (`:171-185`, `teardown`/`finish`) returns focus nowhere. |
| 10 | "Explore" clips at 195 px | **unchecked** | Needs a browser; not re-measured. |
| 11 | Sheets are regions, not dialogs | **open** (nitpick, by choice) | Menu and settings sheets unchanged; the audit itself says not to add a trap. |
| 12 | Map turning has no keyboard route | **open** | `src/ui/minimap.js:178-181`. |
| 13 | Walk-around map pass | **fixed** | Pinned by the `describe` at `test/worldwalk.views.test.js:230` ("the map for a keyboard, a screen reader and reduced motion"), including `:253` and `:258`. |
| 14 | Walk-around map, gaps G1 to G14 | **fixed** G1, G2, G6 (announcement and focus); open G4–G5, G8–G14 | #731 and #1132 merged after the 2026-12-11 note. The card takes focus when a place is picked (`src/worldwalk/card.js:164`, `src/worldwalk/index.js:139`) and closing gives it back (`index.js:156`; `test/worldwalk.views.test.js:253`): that is G2 and the focus half of G6. The Go-button contrast (G1) is fixed (`src/worldwalk/card.css:12`). The arrival announcement (G6): a polite line (`src/worldwalk/index.js:88`, `role="status" aria-live="polite" aria-atomic="true"`) shows the place's name and status ('is open', 'is locked', 'can open for X 🐾') when a card opens or the walker arrives (`src/worldwalk/index.js:102-110`, `announcePlace`). Words from `src/worldwalk/cardwords.js:15-17`. Tests: `test/worldwalk.cards.test.js:144-169`. Still open: G4, G8 to G14. G3 and G5 need a browser. |

## Changes since the audit, not rows of it

| Item | Status | Evidence |
|---|---|---|
| A job's trouble is said to a screen reader (#1282, a11y-job-trouble-announce) | **fixed** | `src/jobs/jobtext.js:38` (`createPremiseVoice`, polite live region), used at `src/jobs/live.js:190`; `test/jobslive.test.js:134`. |
| A walk reads the device's reduced-motion setting (#1213) | **fixed** (the audit's reduced-motion note) | `src/game/walk.js:434`, `:867`; `test/walkreducedmotion.test.js`. |
| Skateboard buttons are named for what they do (#1450) | **fixed** | `src/ui/ridebuttons.js:24`, `src/skate/boardlive.js:81`; `test/touchui-controls.test.js:42-49`. |
| "Can't afford" contrast (a11y-cannot-afford-contrast) | **fixed**, merged before 2026-12-11 | Noted in the 2026-12-11 note. |
| Dress up puts focus on the first slot (a11y-dressup-focus, #1447) | **fixed** | See row 2. |
| Map place labels are easier to read (#1504) | **fixed** | Merge `6c98a34c6`. |
| New-skill card is announced | **open** | `src/game/celebrate.js:93-95` appends a `div` with no `role` or `aria-live`; no test row. |
| Story card is announced (a11y-story-card-announce) | **open on main** | `src/ui/storycard.js` has no live region or role; the queue's job has not landed. |

## Next jobs: the still-open findings, ranked

1. **Say a new skill** (medium, new): a live region that exists before the words go in. Change `src/game/celebrate.js`, with a row in `test/celebrate.test.js`.
2. **Say the story card** (medium): the same, for `src/ui/storycard.js`, with a row in `test/storycards.test.js`. (The queue's a11y-story-card-announce.)
3. **Helper text contrast, finding 8** (low, a look change, so pictures): `.dr-slot small` and `.dr-spin-hint` to 4.5:1 in `src/style.css:1535` and `:1575`, with a contrast row.
4. **Co-walk name chip pill, finding 4 leftover** (low, one line): `.hud-roster-chip` to `.7` in `src/style.css:74`.
5. **Visit celebration close, finding 9** (low): return focus to `#btn-start` or the "next thing" line in `src/ui/visitcelebration.js` (`teardown`, `:171`).
6. **Keyboard route to turn the map, finding 12** (low): a toggle button in `src/ui/minimap.js`.
7. **Map G4 and G8–G14** (open): keyboard shortcuts and focus handling on the map (G4), and the list row announcements (G8–G14).
8. **A browser pass** (needs a machine where the walk renders): finding 10, map G3 and G5, and the screens no review has driven (TV mode, split screen, fight sheets, album, journal, cat builder, grown-ups).
9. **Sheets as dialogs, finding 11** (nitpick, optional): `role="dialog"` on `.hb-sheet`; the audit advises against a trap.
