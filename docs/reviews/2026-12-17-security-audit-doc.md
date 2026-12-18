# Review: does docs/security-audit.md's status block still hold, now the loading screens are on main?

Checked at `9bd01d560` (main, 2026-12-17/18). Read only: no code changed, no Supabase touched. Compared `docs/security-audit.md`
(status block `:5-20`, Layer 1 `:74-90`, Layer 2 `:90-107`, Regression check `:118`) with `eslint.config.js`, `test/htmlsink.scan.test.js`,
`test/htmlsink.allow.json`, `src/` (all HTML sinks), `src/splash/*`, `index.html`, `ios/WhiskerWalk/GameViewController.swift`.
Line numbers for `docs/security-audit.md` are before the small status fixes in this PR. Not duplicated here: `docs/htmlsink-check.md` (another review).

## Status rows

| Claim (docs/security-audit.md line) | Says now | Proof | Verdict |
|---|---|---|---|
| 1 (`:9`): CSP fixed, `onerror=` replaced by `data-hide-on-error` | holds | `index.html:9` has the CSP meta; `grep onerror=` in `src/` and `index.html` finds 0 attributes; `src/ui/placecard.js:20-31` is the listener | true |
| 2 (`:10`): `sanitizePetName` used in `progsanitize.js` | holds | `src/progsanitize.js:577` `petName: sanitizePetName(parsed.petName)` | true |
| 3 (`:11`): `colony.js` uses `safeRemoteName` | holds | `src/colony.js:436` (partner), `:580` (joiner) | true |
| 4 (`:12`): "mostly fixed", local copy remains in `src/ui/denshop.js` | **stale: no local copy** | `src/ui/denshop.js:10` imports `escapeHtml` and uses it (30 uses); no `const esc` or `function esc` anywhere in `src/`; `holidayflair.js:10` and `denshopview.js:26` import it too | **now fully fixed** |
| 5 (`:13`): `fetchFriendships` uses `friendships_of` RPC | holds | `src/cloud.js:12, 103-106` | true |
| 6 (`:14`): `journal.js`, `usage.js`, `hud.js` interpolate without escaping | **partly stale** | The files moved/changed: `src/journal.js:165` `escapeHtml(c.name)`, `src/usage.js:94` `escapeHtml(r.name)`, `src/ui/hud.js:414` `escapeHtml(g.text)`. Left bare: `${c.art \|\| c.emoji}` (`src/journal.js:~165, 174`), catalog constants, allowlisted (`test/htmlsink.allow.json:124-`) | names and goal text fixed; art/emoji stands (constant) |
| 7, 8, 9 (`:15`): stand | not re-traced in depth | `padHtml` still used in `src/ui/hud.js:128, 181`; findings unchanged in kind | stand (not re-audited) |
| 10 (`:16`): `NavigationRule.decide` only opens externally on a tapped main-frame navigation | holds | `GameViewController.swift:279-280, 316-317` pass `tapped:` (`.linkActivated`) and `mainFrame:` | true |
| `:18`: `outerHTML =` is in `src/ui/homecolony.js` | holds | `src/ui/homecolony.js:187`; the only `outerHTML` in `src/` | true |
| `:18`: walk-ended `insertAdjacentHTML` is in `src/boot/frameloop.js` | holds | `src/boot/frameloop.js:61`, inserts the constant `WALK_ENDED_LINE` (`src/game/recovery.js`) | true |
| `:18`: "about 73 `innerHTML` assignments now" | **stale** | Today: **80** `innerHTML =` assignments in 42 files (4 are `= ''` clears), plus 0 `+=`. `insertAdjacentHTML`: 4 (`freshcat.js` x3, `frameloop.js` x1). `outerHTML =`: 1. The original table said 64 in 29 files. The scan test (`test/htmlsink.scan.test.js`) is what guards the growth, not these counts | count updated |
| `:18`: cat key, family words key, reports, `sanitizeNearby`: nothing found | files exist | `src/catkey.js`, `logsend.js`, `perfupload.js`, `crashlog.js` present; not re-read | unchanged |
| `:20`: "loading screens (#720, #729) were not on main yet and are not reviewed" | **stale** | On main now: `src/splash/` (18 files, 3-D default from `e46da744c`). Reviewed below | **now reviewed** |
| Sinks table `:112`: `insertAdjacentHTML` 4, `main.js` x1 | **stale location** | The fourth is in `src/boot/frameloop.js:61`, none in `src/main.js` | location only |
| Sinks table: `outerHTML =` in `homebase.js` | stale location | `src/ui/homecolony.js:187` | location only |
| Layer 1 (`:74-90`) bans | holds | `eslint.config.js:10-14` has `outerHTML`, `innerHTMLPlus`, `insertAdjacent`, `urlAttrs`, `setAttrDynamic` | true |
| Regression check `:118`: exceptions "`outerHTML =` in `src/ui/homebase.js`, `insertAdjacentHTML` in `freshcat.js` and `main.js`" | **stale** | `eslint.config.js` overrides: `src/ui/homecolony.js` lifts `outerHTML`; `freshcat.js`, `main.js`, `boot/frameloop.js` lift `insertAdjacent` (see `docs/htmlsink-check.md:7`) | fixed in the doc |
| Layer 2 / `:118`: `KNOWN_FINDINGS` has `F3` today | **stale** | `test/htmlsink.scan.test.js:16` `const KNOWN_FINDINGS = []`: empty | fixed in the doc |

## Loading screens (`src/splash/`, `index.html` splash markup)

No player text reaches HTML there.

- `grep innerHTML|outerHTML|insertAdjacentHTML|document.write` in `src/splash/`: **0 hits**. The markup is static in `index.html` (`#splash`, `#splash-stage`).
- The one text copy, the edition line, uses `textContent` both ways (`src/splash/flat.js:20`); the source is the game's own edition name.
- The record in `localStorage` (`ww.splash`) is read through `readSplash`/`cleanCoat` (`src/splash/store.js:47-65`): `style` must be exactly `flat` or `3d`, `next` goes through `cleanEnding`, each colour must match `HEX`, `pattern` must be in `PATTERNS`. These values then reach `style.setProperty` and `setAttribute('data-pat', ...)` (`flat.js:48-59`) only after that check, so a hand-edited value cannot become CSS or markup.
- `show.js:19` reads `reducedMotion === true` from the settings JSON (a boolean test only).
- The Settings row for the loading screen (`src/ui/homesettingsview.js:98`) builds a `<select>` from two constants and the validated `splash` value.
- No pet name, friend name or cloud text is used by the splash.

## Checked, nothing found

- No `outerHTML`, `insertAdjacentHTML` or `document.write` outside the four places above; no `+=` on `innerHTML` (the lint ban stays green).
- No inline `on...=` attribute anywhere in `src/` or `index.html`.

## New sink findings

None. **No new finding, no player text reaching HTML unescaped.** Residual (unchanged): `${c.art || c.emoji}` in `src/journal.js` is catalog art, allowlisted.

## For the owner

Nothing in this PR touches `docs/PRIVACY.md` or `.github/SECURITY.md`. No privacy or legal wording was found that needs a decision.

## Follow-up

1. Optional: delete `main.js` from the `insertAdjacent` override in `eslint.config.js` if it has no `insertAdjacentHTML` (code change, not done here).
2. The scan test is the live guard for sink counts; the doc's counts will age again, so the doc now points to it rather than promising a number.
