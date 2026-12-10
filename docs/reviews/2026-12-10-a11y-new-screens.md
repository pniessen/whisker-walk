# Accessibility review of this week's new screens, 2026-12-10

Scope: the screens and cards added since `docs/a11y-audit.md` (P3-11, 2026-11-29): the save-code / "Use my cat on another device"
sheet (`src/ui/catlogin.js`, `src/ui/homecloudsheets.js`), the Undo-after-Load-from-cloud prompt (`src/ui/settingssheet.js`,
`src/ui/confirmcard.js`), the Den shop with its Wishes and Cart tabs (`src/ui/denshop*.js`, `denwish*.js`, `dencart*.js`), the
holiday decorations and holiday piece cards (`src/holidays.js:102` `holidayOn`, `src/ui/holidayflair.js`, the dressing-room shelf),
the bonus-episode pointer text (`src/nextjob/pointer.js`), the story card and the job help cues. Not repeated here: the map
(job `map-a11y-audit`) and reduced motion in the cue marks (job `cues-honour-os-reduced-motion`). No `src/` or test file was changed.

Method: code read, plus a real headless Chrome run (`chrome-headless-shell`, the `scripts/record-page.mjs` helpers `connect` /
`evaluate`) against `vite` on this branch, at 390x844 touch. A dummy, non-live Supabase URL was set in a throwaway `.env.local` (deleted)
so the cloud sheet draws; nothing talked to a server. Names, focus, tap sizes (`getBoundingClientRect`) and contrast (text colour and
the background composited down the parent chain; the ratio is WCAG 2.x) were measured in the page.

**What could not be done** (say so rather than guess):
- The **walk** (story card, job cues, end-of-walk pointer line) hung the headless renderer under software GL twice, so those are
  **code-read only**; their numbers below are worked out from the styles, not sampled.
- The **200% zoom (195x422)** and **1280x800** runs of the cloud sheet and Den shop stalled (the headless browser got stuck after the
  walk attempts, and I could not clear it). Reflow at 195 px is therefore **not verified** here; at 390 px nothing overflowed
  horizontally on any screen driven (`scrollWidth` 390). The 390 px pictures are below.
- Den **Wishes** tab and the wish confirm: my seeded save did not produce a tamed cat, so the tab never appeared. Code-read only.
- The Undo card was not opened (it needs a kept cloud copy); it is the shared `confirmcard.js`, which the old audit already found good.
- No real screen reader, no real gamepad.

## Findings

Severity: **medium** a keyboard, screen-reader or pad player is lost or misled; **low** a nitpick or a small miss.

| # | Screen | Issue (measured unless noted) | Sev | File:line | Proposed fix job (one line) |
|---|---|---|---|---|---|
| 1 | Load cat: the compare-and-confirm card | After "Find my cat" the sheet re-renders and `#sync-load` is replaced by `.sync-preview`. Focus has no twin to return to (`homerender.js` `refocus` is by id), so it drops to `body`, and nothing announces the new "This device / Cloud / Loading will overwrite everything" block (no `role`, not in a live region). A keyboard or screen-reader child is left at the top of the page with a destructive confirm somewhere below. | Med | `src/ui/catlogin.js:407-410` (focus), `:203-215` (markup) | After `cl.preview = ...; a.render()` focus `#sync-cancel-load` (the safe answer, as `confirmcard.js:96` does) and give `.sync-preview` `role="group" aria-label` plus the warning `role="alert"`. |
| 2 | Den shop opened from the menu or "My den" | (a) Verified: after **Done**, focus is on `body`, not on the My den button that opened it; the menu behind it stays in the tab list (the audit script listed all 10 menu buttons while the shop was up). (b) The sheet is `role="dialog"` with a name and focus goes to Done on open (good), but it has no `aria-modal`, so a screen reader can still wander into the menu under it. | Med | `src/ui/denshopview.js:44-46` (dialog), `:146-153` `hide()`, `src/boot/systems.js:149` `onHomeClosed` | In `hide()` for `home`, focus `#btn-visit-den` / `#btn-my-den` after `onHomeClosed()`; add `aria-modal="true"` to `#den-shop`. |
| 3 | Dressing room shelf: "(can't afford)" and Unlock rows (holiday pieces such as Red Cozy Hat, Reindeer Antlers sit in these) | `.dr-pick.locked .act`: `#8c9bb4` on `#2c3d58`, **3.9:1** at 12 px, under the 4.5:1 line. Same family as the old audit's finding 8 (slot captions), which fixed other captions but not this one. | Low | `src/style.css:1622` (`.dr-pick.locked .act { color: var(--muted) }`) | Raise `--muted` use here to a colour of at least 4.5:1 on `#2c3d58` (about `#a9b6cc`). |
| 4 | Load cat: the code box | At 390 px the placeholder is cut off ("WORD · WORD · WORD · W"; picture below). The field itself measures 187x19 px, so a poor tap target by the 44 px rule in `docs/phone-hud-proposal.md` (the neighbouring "Find my cat" is 121x44). The label above it is a real `<label for>` (good), the font is at least 16 px (no iOS zoom). | Low | `src/ui/catlogin.js:125-128`, `src/style.css:846` (placeholder), `.sync-code-input` | `min-height: 44px` on `.sync-code-input`, and a shorter placeholder or `text-overflow` so the four words are not cut. |
| 5 | Dress up (and the dressing-room shelf) | On opening Dress up focus stays on `body` (verified); the 2026-11-29 fix covered closing it, not opening. Locked prize and "Found in ..." cards are plain `div`s with the gift emoji hidden: fine to read, but cannot be reached by Tab (acceptable, no action). | Low | `src/ui/dressingroomview.js` open path | Focus the first slot button when the room opens from a keyboard or pad press. |
| 6 | Job help cues (the beams, beckoning, wisps, perches) | By design "No text anywhere" (`src/jobs/showcues.js:3`, `notice.js:3`); they are sound plus light. Nothing in `src/jobs/` sets `role` / `aria-live`. A child using a screen reader gets no cue that a trouble is nearby or what the step is; a deaf child gets only the light. Not driven (walk hung). Code-read only. | Med | `src/jobs/showcues.js:3`, `src/jobs/notice.js:3` | Say the job's one-line premise (already built for the welcome card, `src/jobs/card.js`) once into the existing `#hud-hint` `role="status"` when a trouble is noticed. |
| 7 | Story card | A `div` with `role="status"` is created hidden-then-shown by toggling `display`; many screen readers do not announce a live region that appears by display change, so the card may be silent. Its own hint line is `0.75em` at `opacity .75` (10.5 px on a 14 px phone card, 13.5 px on desktop; shown only for keyboard or pad, so desktop). The OK button has a 44 px hit area (`storycard.js:185-190`, good) and Esc / E / Enter close it (`:282-288`). Contrast worked out from styles: white on `rgba(30,24,40,.9)` about 15:1; OK `#1e1828` on `#ffd98a` about 12:1; hint white at .75 about 9:1. Note: the brief's `screencards.js:22` is `prefersReducedMotion`; the story card is `src/ui/storycard.js`. | Low | `src/ui/storycard.js:172-173`, `:179-180`, `:219-220` | Set the text into an already-attached `role="status"` node (create it once, fill it on open) and use `0.85em` for the hint. |
| 8 | Pointer line (home "next thing" and the end-of-walk line) | The line is built as `` `${NEXT_TIME} ${p.pic} ${p.text}` `` so a screen reader reads the emoji name ("open book", "basket") before the sentence; on the home screen the same pic is inside the button's name (the home button measures 362x44, 12.66:1: `#f1e0c2` on `#18202d`, good). The end-of-walk copy is a plain `div.best-line` (`#a8c0e0`, about 8:1 on the dark card, estimated). | Low | `src/ui/nextthing.js:91`, `:36-39`; text from `src/nextjob/pointer.js:101,106` | Wrap the pic in `<span aria-hidden="true">` (build the string with `escapeHtml` on the text only, respecting `test/htmlsink.scan.test.js`). |
| 9 | Holiday decorations | `.hf-greet` is a `p`: white on `#181f2b` **16.6:1**, 13 px. It is `white-space: nowrap` with an ellipsis and `max-width: calc(100% - 24px)` on phones, so at 200% zoom (195 px) the line ("Merry Christmas! Lights are up all over.") will be cut: **not rendered, code-read**. The strip, badge and snow are `aria-hidden` and take no focus. `holidayOn` (`holidays.js:102`) is date logic with no UI of its own. | Low | `src/ui/holidayflair.js:76-78` (`.hf-greet` rules) | Allow `white-space: normal` under a narrow width so the greeting wraps instead of ending in "...". |
| 10 | Settings > Holiday decorations | The select sits inside a `<label>` with a visible name (good); the name is "Holiday decorations" and the options read Automatic, Christmas, Hanukkah, Off. No finding; listed in "fine" too. | -- | `src/ui/homesettingsview.js:62-65` | none |

Rows 1, 2 and 6 are the ones worth a job each.

## Previously ranked findings (`docs/a11y-audit.md`) that touch these screens

| Old # | Was | Status now |
|---|---|---|
| 1 pause card focus | High | Fixed 2026-11-29 (the audit's own note); not re-driven (walk hangs here). |
| 2 dressing room focus on Escape | Med | Fixed 2026-11-29. Row 5 above is the opening side, new. |
| 8 dressing-room helper text contrast | Low | Partly: captions fixed; row 3 (the "can't afford" line) is the same kind and still under 4.5:1. |
| 9 visit-celebration focus | Low | Looks fixed: the gift button is the active element on load (`BUTTON.visit-cel-gift` in the 390 px run). |
| 11 sheets are regions, not dialogs | Low | Unchanged. The cloud sheet is the same kind of sheet and behaves well (focus goes to Back, Escape returns focus to its tile: verified); row 1 is the only part that breaks it. |

## Checked and fine

- **Every button has an accessible name** on the cloud sheet, its code box state, the Den shop (Shop / My things / Cart tabs, 20+ Buy buttons "Buy — 30 paw points", Done, points as "900 paw points"), the home screen and the menu (the unlabeled scan: zero unnamed). Emoji-only parts carry `aria-hidden` or a label.
- **Cloud sheet focus on open and close:** opens on "Back to the menu" and Escape returns to its menu tile (verified). Load cat moves focus into the code box (verified, `catlogin.js:389`).
- **Cloud sheet tap targets at 390 px:** Save cat and Load cat 160x64, Find my cat 121x44, More 56x44, New player 120x44, Back 178x44 (only the code box, row 4, is short). No horizontal overflow.
- **Cloud sheet text:** the code label has a real `<label for>`; status and error lines use `role="status"`; chips `aria-live="polite"`; More / Load use `aria-expanded`.
- **Undo prompt and the other confirms** (`catlogin.js:442,458,472`, `denwishact.js:45,54`, `settingssheet.js:62`) go through `confirmcard.js`: `role="alertdialog"`, `aria-modal`, focus on the safe "Not now", a Tab trap, Escape = no, and `returnFocus` back to the button that asked.
- **Den shop:** `role="dialog"` with a name, focus into Done on open, tabs are `role="tab"` with `aria-selected` and roving `tabindex`, panel `aria-labelledby`, plan spots and hand chips carry `aria-label` / `aria-pressed`, and the sheet carries `data-pad-layer` so the pad navigator treats it as the top layer. Buy buttons are 151x44, tabs 115x44, Done 88x48. Contrast: Buy white on `#4a6ea5` 5.17:1, names white on `#2c333f` 12.66:1, hint `#c0ccdd` on `#1c2431` 9.6:1, points 11.48:1. No horizontal overflow at 390 px.
- **Gamepad:** the new screens are plain buttons inside the home root or a `data-pad-layer` sheet, so `gamepadnav.js` reaches them (spec `2026-11-21-gamepad-menus-design.md`); the confirm card and den shop carry pad glyph tags. Not driven with a real pad.
- **Holiday pieces on the shelf:** prize and "Earned at Christmas / Hanukkah / Winter Lights" cards are real text (`#f1e0c2` on `#1a2436`, 11.99:1; the gift emoji is `aria-hidden`); try-on and unlock are real buttons in 126-142 px tall cards. Holiday strip, badge and snow are decorative and `aria-hidden`.
- **Home contrast:** `.dr-story` 12.66:1, the visit bubble text is dark on white (the 1.61 reading in my script was the bubble's tail colour being sampled, not its text), "try something on" caption 6.47:1.
- **Reduced motion for the decorations:** the strip and snow stop under both the OS setting and the in-game switch (`holidayflair.js:97-98`); the cue marks are out of scope.

## Pictures (390x844, gitignored, not committed)

`tools/verify/a11y-new/` (the scripts that drove them are alongside, uncommitted):

- `m-home.png` home with Christmas decorations and greeting
- `m-menu.png` the menu
- `m-cloud.png`, `m-cloud-bring.png` the cloud sheet (the clipped placeholder is in the second)
- `m-den-shop.png`, `m-den-wishes.png`, `m-den-cart.png` the Den shop (the last two show the Shop tab: no tamed cat, so no Wishes tab)
- `m-shelf-head.png`, `m-shelf-collar.png`, `m-shelf-back.png`, `m-shelf-face.png` the dressing-room shelf with the holiday prize cards
- 1280x800 pictures: **none** (the run stalled, see above).

## Proposed fix jobs (one line each)

1. `a11y-load-preview-focus`: focus Cancel and announce the preview after Find my cat (row 1).
2. `a11y-den-shop-close-focus`: return focus to the My den button on close, and `aria-modal` on `#den-shop` (row 2).
3. `a11y-cannot-afford-contrast`: lift `.dr-pick.locked .act` to 4.5:1 (row 3).
4. `a11y-code-box-size`: 44 px code box and a placeholder that fits at 390 px (row 4).
5. `a11y-job-cue-announce`: speak a job's premise into the live hint when a trouble is noticed (row 6).
6. Optional, low: rows 5, 7, 8, 9.
7. A follow-up review job to redo the walk, the 195 px zoom and the 1280 px pictures on a machine where the headless walk renders.
