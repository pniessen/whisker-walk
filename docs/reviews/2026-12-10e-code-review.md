# Code review: the merges to `main` after #959

First-parent merges on `main` after `a6714f863` (#959) up to `b57d177ce` (#1121), merge trains opened up where a finding or a
question led into one. It starts where `2026-12-10d-code-review.md` (PR #1121) stopped. Findings of that review and of the
other `2026-12-10` reviews are not written out again; the ones seen to still hold are listed by number below. Line numbers are
at `b57d177ce`.

## How it was checked

- **Scope found by parsing:** every changed `.js` file under `src/` was parsed before and after, ignoring comments and layout
  (`scripts/codeonly.mjs`). 65 are the same code, 176 differ and 44 are new.
- **Read** (diffs, most of them in full): saves and sync (`catsync.js`, `cloudsync.js`, `cloudpayload.js`, `catmerge.js`, the
  sanitizers, save formats 13 and 14, `reservedplaces.js`), `public/sw.js`, the loading screen's boot path (`index.html`'s
  scripts, `gate.js`, `boot.js`, `show.js`, `store.js`, `coatof.js`, `flat.js`, `render3d.js`), the home screen, Settings and
  Change place changes, the walk-around map's names and miniatures, the walk's lazy start (`walkcore.js`), the E-button and
  errand changes, the ear seam and the kneading, the Seaside gull body, the clock tower, and the baselines and build budgets.
- **Reproduced:** finding 1 (a throwaway test, not committed) and finding 2 (a text search; the guard test passes). Findings 3
  and 4 come from reading. Nothing was tried in a browser or on a device.
- **Gates**, on `b57d177ce` plus this file: `typecheck` (0), `typecheck:nia` (9924, at baseline), `anycheck` (590, at
  baseline), `filesize`, `cycles`, `fnlength`, `lint`, `build` and `headroom` (start-up 613.0 kB of 720) pass. The full suite
  ran in five shards: 1267 files, 26,343 tests, all passed.
- **Not read, or only partly:** most of the `src/world/` files that differ (the Crystal, Market, Moon, Reef, Lighthouse and
  Treehouse typing and beauty work); Aurora Ice Bay and Venice (dev switches); `src/skate/` and the couch's skateboard seat
  (`2026-12-10-skate-3-4.md` and `2026-12-10-skateboard.md`); the Fair visitors; most of `splash3d*.js` and the splash CSS and
  SVG; the walkable map's `names.js` layout maths (read, not measured); the test diffs, design documents, pictures and
  `tools/verify/`. A search found no added `skip`, `only` or `todo`.
- **Repository rules:** no baseline entry was raised or added, no flat-trace fixture, `supabase/`, `.github/`,
  `docs/PRIVACY.md` or `.github/SECURITY.md` change is in the range. The save grew twice (formats 13 and 14), each with the
  owner's approval recorded in `docs/save-format.md`.

Severity: **high** breaks play for many players, or a CLAUDE.md privacy rule; **medium** a player can get stuck or sees
something clearly wrong; **low** rare, cosmetic, or a cost with no visible effect.

## New findings

| # | PR | Where file:line | Input | Wrong result | Severity | How checked |
|---|---|---|---|---|---|---|
| 1 | #1149 (with the size fix in train #1187) | `src/errands/stalk.js:28-30` against `src/crittermodels.js:275`; `test/errandstalk.test.js` | A creeping errand (cues on, the default) in a real walk | Some prey is drawn bigger than the cat the rule names. The size test measures the old plain shapes, which no walk draws, so it passes. | low | **Reproduced** |
| 2 | #837 (train #1189) | left out on purpose (a design document) | Read `main`, a public repository | Two new lines state a child's age. `test/noages.scan.test.js` passes: it does not match this wording and does not scan that folder. | **high** (CLAUDE.md privacy rule) | **Reproduced** |
| 3 | #1133 (train #1194) | `src/clanwords.js:323` | Clan Edition, a role card locked because no Clan is chosen | It says to choose in Change place. The choice moved to Settings. The PR left it on purpose: the family word set is sealed and needs the owner's key. | low | Read |
| 4 | #1012 (train #1183) | `src/worldwalk/index.js:307-315` | Map style "Board", and the board style's file fails to download | `madeBoard` stays false while the choice is "board", so every redraw of Change place throws the map away and builds it again, losing an open place card or the camera. | low | Read |

Finding 2's lines are left out, as in the last review, so this file does not point at them. They are in the job's report.

### 1. Prey size

`game/walkcritters.js` imports `crittermodels.js`, which replaces the mouse, rat, rabbit, bird and crab shapes. `PREY_SCALE`
and `PREY_SCALES` were chosen for the plain ones. Measured in world units, length and height, with the test's own three cats
(the clan kit is 0.86 long and 0.56 tall, the birthday kitten 0.96 and 0.73):

| Prey | Plain shape (what the test sees) | Rounded shape (what is drawn) | Breaks |
|---|---|---|---|
| mouse | 0.61 long, 0.44 tall, rises to 0.66 | 0.87 long, 0.49 tall, rises to **0.74** | longer than the kit sitting; rises over the kitten |
| rabbit | 0.60, 0.48, rises to 0.72 | 0.57, 0.51, rises to **0.77** | rises over the kitten |
| bird | 0.58, 0.48, rises to 0.72 | 0.85, **0.58**, rises to **0.86** | taller than the kit sitting; rises over the kitten |
| rat | 0.83, 0.20 | 0.61, 0.29 | within the rule (smaller than meant) |
| crab | 0.75, 0.19 | 0.81, 0.35 | within the rule |

Adding `await import('../src/crittermodels.js')` before the import of `stalk.js` in the test makes 12 of the 14 places fail.

## Earlier findings seen to still hold

| Review | Finding | Note |
|---|---|---|
| `2026-12-10d-code-review.md` | 1 (the ages guard is too narrow) | The test is unchanged in the range, and finding 2 above is new text it misses. |
| `2026-12-10d-code-review.md` | 2 (`display: none` on the skill card's kicker and feat) | `src/style.css:1253`. |
| `2026-12-10c-code-review.md` | 4 (nit: `ci.yml` says four machines) | `.github/workflows/ci.yml:42`. |
| `2026-12-10-splash-wire.md` | 6 (the loading screen ignores the game's own Reduced motion switch) | `src/splash/show.js` reads only the device setting. |

Findings 1 and 3 of `2026-12-10c-code-review.md` are fixed on `main` (the lost save's defaults, the header logo offline). Finding
5 of `2026-12-10-gamepad-tv.md` (B did not answer the visit celebration) is fixed. The other findings of the `2026-12-10`
reviews were not rechecked.

## Nothing found

- **Save and sync:** the sync base is no longer moved past a save that could not be written; "Sync now" says when the device is
  full; "Change my cat code" names this cat's row before it rotates and moves the device secret only when the server moved the
  same cat; reserved place ids are kept through load and merge and are never walked to; a Playroom buy is pushed at once.
- **Service worker:** a new page is stored only when every file it names is cached, and both shells are refreshed.
- **Loading screen:** off until chosen; a failed or slow download falls back and the 12 s cap holds; `ww.splash` holds an ending
  number, a style and colours only. The content-security policy hash changed with its one inline script and nothing else.
- **Nit:** `src/ui/homebaseclick.js:141` still says the dusk switch is in Change place.

## Fix briefs

- fix job: prey-size-real-shapes | Make `test/errandstalk.test.js` load `src/crittermodels.js` so it measures the shapes a walk draws, see it fail, then retune `PREY_SCALE` / `PREY_SCALES` in `src/errands/stalk.js` (a mouse scale will be needed; the "mice are drawn as before" test pins the old rule and changes with it). Done: no prey is longer or taller than the smallest cat sitting, or taller than the kitten rising, in all 14 places, and every prey is still over 0.5 long. Before and after pictures of a mouse and a bird patch.
- fix job: noages-guard-wider (the last review's, still open) | Reword every statement of a child's age to "a young reader" or "two children", the new design-document lines included, then widen `test/noages.scan.test.js` to the "N-year-old" wording and to `design/` and the other tracked text files, so that it fails before the rewording and passes after.
- fix job: clan-needhome-settings (needs the owner: `npm run series:seal` uses their key) | Change `role.ui.needHome` in `src/clanwords.js` to say Settings, re-seal, re-record the series word fixtures.
- fix job: map-board-fail-keep | In `src/worldwalk/index.js` remember the style that was asked for, not the one that loaded, so a failed board download keeps the plain map until the choice changes. Done: a test where the board import rejects mounts twice and builds one map.
