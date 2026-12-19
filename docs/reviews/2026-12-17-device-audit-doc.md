# Review: which device-audit defects (D1 to D12) are still open on main

Second pass over `docs/device-audit-2026-11-22.md` (124 lines), after the first
(`docs/reviews/2026-12-11-device-audit-doc.md`, main at `86ce45697`). This one is against `main` at `266d57674`
(2026-12-18). Line numbers are at that commit, in `src/style.css` unless named. Docs only: no code changed, nothing was
rendered, no pictures. "Unknown" stays unknown.

## What the 12-12 PRs settled

None of them changed a rule the audit names; all three are documents.

- **#1569 phone-small-remeasure** (`dffcb9e5a`): re-measured the smallest-phone HUD; touched `docs/phone-hud-proposal.md` and the phone small-screen spec only. D7's phone numbers are better evidenced, D2/D3/D4 are untouched.
- **#1571 tablet-walk-trim-measure** (`d287a1766`): a design with measurements and mock-ups for the iPad walk screen (`docs/superpowers/specs/2026-12-17-tablet-walk-trim-design.md`), recommends a light CSS trim (one voice at a time); a mock-up file under `tools/verify/` only. Nothing is built. It does not cover D5 or D6.
- **#1564 phone-left-handed-recheck** (`aa7832d75`): a text check of left-handed mode (`check-left-handed-2026-12-17.txt`). Not an audit defect.
- Also in the window: `e6803598e` (touch buttons: one action per tap) and `f31d7a89a` (a11y focus). Neither touches an audit defect.

## One row per defect

| Id | Audit claim | Now (file:line) | Verdict |
|---|---|---|---|
| D1 | TV pause card key list clipped at 1080p; panel cap `tv.css:165`, hint `:181` | Cap `src/tv/tv.css:188` (`max-height: calc(100vh - 2 * var(--tv-safe-y, 5vh))`); panel and padding `:187`; hint grid `:203`; segments `:204` (28 px x `--tv-s`); odd last piece spans `:206`. The card now comes from `pauseCardFor` in `src/game/walkcards.js:51` (re-exported at `src/game/walk.js:97`) | **Still open, unverified.** The list was reshaped (sentence case, spanning last row) but the cap is unchanged and nothing measures the height. |
| D2 | Phone action labels 10 px; `style.css:500-502` | `.tui-label` `style.css:501-505`, `font-size: 10px` at `:503`; shown by `.tui-labelled` `:506`; words written in `src/ui/touchui.js:129-131`. No `html.phone` override. | **Still open.** |
| D3 | Phone dress-up labels 10-11 px; six cites | Fixed to 12 px: `.dr-label` `:1552`, `.dr-slot small` `:1575`, `.dr-pick small` `:1617`. Still 11 px: `.dr-spin-hint` `:1535` (opacity .45), `.dr-pick.prize-surprise` `:1622`, `.dr .dr-pick-buy` `:1629-1630` | **Mostly fixed; three rules still open.** (The spin hint is hidden on the home view, `src/ui/homefit.css:27`.) |
| D4 | Phone settings group headers 11 px; `style.css:814` | `.settings-group` `:822`, `font-size: 11px` | **Still open.** |
| D5 | Landscape tablet dress-up capped at 1080 px; `:1437-1438`, rule at `:1933` | `.dr { max-width: 1080px }` `:1464-1465`; the narrow rule is `:1958` (max 600 px, or portrait up to 1100 px) | **Still open (low).** TV lifts the cap in `src/tv/tv.css:18`. |
| D6 | Tablet hub stays a 900 px column; `:623` | `.homebase-scroll { max-width: 900px }` `:631` | **Still open, perhaps by design** (`src/ui/homefit.css` tunes the tablet home on purpose). Low. |
| D7 | Walk HUD bottom stacks on touch; `:291-303`, `:1054`, `:1131` | Mechanisms in `src/ui/phonehud.css` (one toast, goals pill, cards in turn); re-measured by #1569 at 12% or under for the smallest phone (`docs/phone-hud-proposal.md`) | **Fixed in part, unverified.** The audit's own case (fight + toast + chat tray open) was never pictured. Tablet is only measured, not changed (#1571 design). |
| D8 | TV pause card at 3840 unverified | `src/tv/scale.js:20` writes `--tv-s`; same cap as D1 (`tv.css:188`) | **Still open** (no picture). Shares D1's fix. |
| D9 | Confirm card 380 px max at 390 px; `:1715` | `.confirm-card { max-width: 380px }` `:1744`; its host `.colony-news` has 16 px padding (`:1366-1370`), so it shrinks to 358 px or less | **Stale** (the gutter holds by code). |
| D10 | Input mode fixed at boot; `main.js:182-187`, `touchui.js:24-30` | Words still boot-once: `detectTouch()` `src/ui/touchui.js:27-33`, `isTouch = detectTouch()` `src/main.js:167`, `onFirstTouch` `:312` (upgrade only). The layout profile re-decides on resize and turn (`src/profile.js:24`). | **Fixed in part.** Keyboard words ("Start exploring (click)", `src/game/walkcards.js:30-31`) still follow the boot flag. |
| D11 | Den shop hint hover-only; `:2233-2240` | `@media (hover: hover) and (pointer: fine)` `:2249`, hint `.den-shop-hint` `:2247` | **Still open (low).** |
| D12 | Laptop key chip small; `:182-184` | `.hud-hint.chip .hud-hint-keys kbd` `:185`, 12 px | **Still open (minor)**; meets the 12 px floor. |

Screen-grid cites that moved (updated in place in the audit): `pauseCardFor` is `src/game/walkcards.js:51`, not
`walk.js:2788`; its copy is `walkcards.js:28-31`, not `walk.js:237`; "Home again!" is `src/game/walk.js:872`.
The grid's "unknown" cells are all still unknown (no picture of tablet, 3840, Fairground, Market, Old House).

## Still open, ordered by player impact

1. **D1 + D8, TV pause card list fit** (1080p, 3840): a pad player may not reach the last rows. Picture first, then tighten `tv.css:203-204`. Look job.
2. **D2, D3 (three rules), D4, phone label floor**: raise `.tui-label` (`:503`), `.settings-group` (`:822`), `.dr-spin-hint` (`:1535`), `.dr-pick.prize-surprise` (`:1622`), `.dr-pick-buy` (`:1630`) to 12 px under `html.phone`; keep the 44 px targets. Look job. D2 is the most seen (every walk).
3. **D7 picture**: a fight with a toast and the chat tray open at 390x844 and 360x640. Picture job, maybe a layout fix.
4. **D10, words follow the profile**: let the "(click)" words follow `onProfile` rather than the boot flag (`main.js:167`, `:312`). Code job, hybrid devices only.
5. **D5, D6, tablet pass**: with touch emulation; decide whether the 1080 px dress-up cap and 900 px hub are wanted. Fold in the #1571 trim decision, which waits for the owner.
6. **D11, D12**: tail; leave unless passing by.

## Doc-only follow-up

The audit's Milestone 1 table (l.94-100) still lists D9 as open and D3 whole; the status line at the top now points at this
review as well as the first.
