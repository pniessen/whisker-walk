# Review: which findings of the 2026-11-22 device audit are fixed, open or stale

`docs/device-audit-2026-11-22.md` (122 lines) named twelve defects (D1 to D12) and a 27-row screen grid. This review marks each
against `main` at `86ce45697` (2026-12-11). Line numbers are at that commit, in `src/style.css` unless named.

## How it was checked

- **Read:** the CSS and code each defect names, plus `src/profile.js`, `src/ui/touchui.js`, `src/main.js`, `src/ui/phonehud.css`,
  `src/tv/tv.css`, `src/tv/fonts.css`, `docs/phone-hud-proposal.md`, `docs/a11y-audit.md`, `docs/reviews/2026-12-10-phone-ux.md`,
  and `git log --since=2026-11-22 -- src/ui src/tv src/profile.js`.
- **Not done:** nothing was rendered, measured or tried on a device. "Open" means the code still has what the audit named;
  "fixed" means the rule is gone or changed; "unverified" means the code changed but a picture is needed to know.
- The audit's two code claims still hold, with moved lines: touch is `matchMedia('(pointer: coarse)')` at
  `src/ui/touchui.js:26-27`, and the layout profile starts at `src/main.js:184` (`src/profile.js` is the one writer). The floors
  are unchanged: 12 px on phone, tablet and laptop, 24 px on TV (`src/tv/fonts.css`).

## The audit's findings

| Finding (audit line) | Status | Where / why |
|---|---|---|
| D1 TV pause card key list clipped at 1080p (l.54) | **open, unverified** | The list was reshaped (sentence case, an odd last piece spans the row; `f6e699560`, 2026-12-05), but the cap the audit blamed is unchanged: `src/tv/tv.css:188` (`max-height: 100vh - 2 * 5vh`) and the panel padding at `:187`. No picture or test measures the height. |
| D2 phone action labels 10 px (l.55) | **open** | `.tui-label` is still `font-size: 10px` (`style.css:503`), no phone override. TV is fine (`fonts.css:22`). The audit's own milestone table left it to a "later phone pass" that has not happened. |
| D3 phone dress-up labels 10-11 px (l.56) | **mostly fixed, three left** | `.dr-label`, `.dr-slot small`, `.dr-pick small` are 12 px now (`:1552`, `:1575`, `:1617`). Still 11 px: `.dr-spin-hint` (`:1535`, at opacity .45), `.dr .dr-pick-buy` (`:1630`), `.dr-pick.prize-surprise` (`:1622`). |
| D4 phone settings group headers 11 px (l.57) | **open** | `.settings-group` is still 11 px (`:822`), no phone rule. |
| D5 landscape tablet dress-up capped at 1080 px (l.58) | **open (low)** | `.dr { max-width: 1080px }` (`:1465`); the narrow-screen rule (`:1958`) still covers only max 600 px or portrait. |
| D6 tablet home hub stays a 900 px column (l.59) | **open, perhaps by design** | `.homebase-scroll { max-width: 900px }` (`:631`). `src/ui/homefit.css` now tunes the tablet home on purpose, so this may be intended. Low. |
| D7 walk HUD bottom stacks on touch (l.60) | **fixed in part, unverified** | One toast at a time, goals folded to one pill, cards that wait for each other (`src/ui/phonehud.css`, `2669a083b`), the fight hint overlap (#1400), touch taps (`74b5ddba6`). The audit's own case (a fight with a toast and the chat tray open) was never pictured. `verify-hud-grid.html` moved to `tools/verify/`. |
| D8 TV pause card at 3840 unverified (l.61) | **open** | Still no picture; `--tv-s` still doubles at 3840 (`src/tv/scale.js`). It shares D1's cap. |
| D9 confirm card at 390 px, 380 px max (l.62) | **stale** | The card sits in `.colony-news` (`confirmcard.js:90`), a grid with 16 px padding (12 px on small screens, `:1370`, `:1396`), so the card shrinks to 358 px or less. The gutter holds by code. |
| D10 input mode fixed at boot (l.63) | **fixed in part** | The layout profile now re-decides on resize and turn, counts `maxTouchPoints`, and a first touch makes touch sticky (`src/profile.js:12-17`, `:72-77`). Still boot-once for the words: `isTouch = detectTouch()` (`main.js:154`) and `onFirstTouch` (`:298`), which upgrades and never downgrades. |
| D11 den shop hint hover-only (l.64) | **open (low)** | `@media (hover: hover) and (pointer: fine)` at `:2249`. No pad or touch equivalent. |
| D12 laptop key chip small (l.65) | **open (minor)** | Chip kbd is still 12 px (`:185`). It meets the floor. |
| Screen grid, "unknown" cells (l.22-50) | **mostly still unknown** | No later job pictured tablet, 3840, or the Fairground, Market and Old House walks. |
| Milestone 1 table (l.92-98) | **partly stale** | Lists D9 and D3 as open (D9 stale, D3 mostly fixed). The M3 tablet pass (D5, D6) and M4 TV round 2 (D1, D8) were not found built. |
| Skill-badge tables (l.113-122) | **true as recorded**, not re-measured | The strip and its "+n" fold exist (`src/ui/skillbadges.js`, `skillbadges.css`). |

## Screens that did not exist on 2026-11-22 (or changed beyond recognition) and were never audited

None has a row in the grid or a picture on all four profiles:

- **Phone layout profile and phone sheet** (`src/profile.js`, `src/ui/phonehud.css`, `phonehud.js`): measured on phones only
  (`docs/phone-hud-proposal.md`); tablet and TV unseen.
- **The layout profile itself:** four profiles, one writer; `html.tablet` values are read by nothing yet (`style.css:20-22`).
- **TV mode additions:** My cats page (`mycatspage.js`), story line (`storyline.js`), world map screens, fight icons, letter
  picker and pad hub. The 24 px floor is checked by a script, not by a picture at 3840.
- **Split screen** (`src/coop/padsplit.js`, the couch view): HUD, names and card placement.
- **Skateboard** (`src/skate/`): its prompts and seat on phone and TV.
- **World map** (`src/worldwalk/`, `src/ui/worldmap.css`, `mappan.js`): the walkable map's card (`.wwm-card`), names and
  teasers. Change place (grid row 8) is now a different screen from the one audited.
- **Loading screen** (`src/splash/`, drawn and 3-D) on tablet, laptop and TV.
- **Home changes:** the new logo, "Where next" cards, place teaser, holiday flair (`homeflair.js`, `holidayflair.js`).
- **Skill sheet, role card, pick help, together sheet, colony sheet, Log in to my cat.**
- **The Board edition** (`src/board/`): its own tray, menu and screens.
- **Flow fights** (`src/ui/flowfight.css`, `flowfightui.js`).

## Checked, nothing found

- The audit's two code claims (touch from `pointer: coarse`; the profile started once in `main.js`) still match.
- TV floors for `.tui-label`, `.settings-group` and `.dr-spin-hint` are in `fonts.css:22,47,103`.
- The confirm-card gutter (D9) holds by code.
- The phone toast cap, goals pill and cards waiting in turn (the mechanisms behind D7) are present.
- `src/profile.js` has no imports and is the one writer of `html.<profile>`; `main.js:302` goes through its `markTouch`.

## Suggested follow-up jobs

1. **phone-label-floor** (D2, D3, D4): raise `.tui-label`, `.settings-group`, `.dr-spin-hint`, `.dr-pick-buy` and
   `.dr-pick.prize-surprise` to 12 px under `html.phone`; keep the 56 px tap target and the 10 px row gap. Look job, needs pictures.
2. **tv-pause-card-fit** (D1, D8): picture the pause card at 1920x1080 and 3840x2160; if the list passes the panel's
   `max-height` (`tv.css:188`), tighten the hint padding. Add a pin for it. Look job.
3. **tablet-pass** (D5, D6): pictures with touch emulation (`?profile=tablet`), then decide whether the dress-up cap and hub width are wanted.
4. **phone-fight-stack-picture** (D7): picture a fight with a toast and the chat tray open at 390x844 and 360x640.
5. **touch-words-follow-profile** (D10): let the keyboard-or-touch words follow `onProfile` instead of the boot flag. Code job in `main.js` and `touchui.js`.
6. **audit-the-new-screens**: a grid in the audit's format for the list above, on the four profiles, with pictures.
7. **audit-status-lines**: refresh the audit's Milestone 1 table (D9 stale, D3 mostly fixed). Doc only.
