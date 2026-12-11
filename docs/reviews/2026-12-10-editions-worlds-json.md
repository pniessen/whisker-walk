# Review: features/editions.json and features/worlds.json against the code (2026-12-10)

Read on `origin/main` at `daf7e7727`. Review only: nothing was fixed.

**Lines checked: 638** (`features/editions.json` 102 lines, 97 entries; `features/worlds.json` 536 lines, 27 rows).

## In short

- **No stale switch and no unlisted switch.** Every `?switch` and build constant read in `src/` has a line, and every listed one is still read. All 24 settings keys are claimed.
- **`features/worlds.json`: no findings.** Every row's map node, jobs file, modules, flag, gate, region, budget, walks key and story record agree with the hand tables (`test/worldmanifest.test.js`, green).
- **`features/editions.json`: seven findings (1 to 7)**, plus a stale generated page (8). They are in wrong statuses, wrong wording and one missing line, which the guard test cannot see.

## Findings

| # | Where | What is wrong | Evidence | Suggested fix job (one line) |
|---|---|---|---|---|
| 1 | `features/editions.json:36` (`cloud-saves`), `:37` (`cat-codes`) | **Wrong status:** `board` is `na`, but the public Board build has cloud saves and the cat key. | `vite.config.js:106` and `:114` refuse a public Board build without the cloud settings; `scripts/packboard.mjs:17` refuses one with no cloud origin; `test/boardcloud.test.js`. Only the family build is cut off (`src/net.js:528`, `src/cloud.js:372`). | Set `board: "on"` on both lines (`board-family` stays cloudless; say so in `note`). |
| 2 | `features/editions.json:68` (`birthday-surprise`) | **Stale:** status `flag` and "?bday" suggest it can still be switched on. The event ended on 2026-11-23, and `?bday=1` now does nothing. The `default` text also says a calendar date turns it on; in code it is a gift-code event. | `src/birthday.js:28` (end date), `:61` (the end is checked before the switch), `:64` (`hasEvent`). | Decide: retire the switch and its dead gathering code, or mark the line `off` with a note "ended 2026-11-23"; either way fix the `default` text. |
| 3 | no line (would sit near `features/editions.json:52`) | **Missing feature:** the Secret Garden (its own walkable area behind the den's cat flap, with planting) has no line. It is a row in `features/worlds.json`. | `src/world/denflap.js:20` (`DEN_HOP`), `src/world/garden.js`, `src/gardenseeds.js`. No switch, setting or catalog row, so no test asks for it. | Add a `secret-garden` line (`web/ios/android/board/family: on`; check `swift` in the native repo). |
| 4 | `features/editions.json:37` (`cat-codes`) | **Wrong wording, and maybe a wrong status:** "gift codes redeemed against the server". Gift codes are matched on the device against hashes, with no server call. So `family: "off"` is likely right only for cat codes. | `src/redeem.js:1` to `:20`, `src/redeemcodes.js`, `src/ui/homesettingsclick.js:123`. The family case was read from code, not run. | Split into `cat-codes` and `gift-codes`, after checking the family build shows the gift-code box. |
| 5 | `features/editions.json:87` (`music-two`) | **Stale note:** `why.swift` says "nothing in the game loads it". `?music2=1` loads it. Also, `why` is only meant for `differs`, and `swift` here is `na`. | `src/boot/sound.js:19` imports `src/music2live.js`. | Move the text to `note` and drop the "nothing loads it" claim. |
| 6 | `features/editions.json:51` (`map-locks`) | **Status disagrees with the code (minor):** `on`, but what ships is `all`, which is the old behaviour. `next` and `hidden` are reached only by `?maplocks=`; there is no Settings row. The like trial `map-list-first` (`:49`) is `flag`. | `src/ui/walkmaphook.js:40`; `src/ui/homesettingsview.js` has rows for the walk-around map and map style, none for locks. | Set `flag` for web, ios, android, board and family. |
| 7 | `features/editions.json:2` and every `android` status; `:85` (`dadShowSigns`) | **Describes an edition `main` does not have (minor):** there is no `android/` folder or Android build mode (the shell is open PR #376, conflicting). The `android` value of `dadShowSigns` is never read: the build reads `web` for any web build. | `vite.config.js:147` to `:153` (`editions` is `ios`, `board`/`family` or `web`). | Add one line to `docs/editions.md`'s generator header saying `android` is planned (PR #376) and follows `web` until it lands. |
| 8 | `docs/editions.md` (generated from the JSON) | **Stale:** three entries are missing (`world-hollow`, `skateboard`, `dadShowSigns`) and the gap counts are low (web flag-only 19 should be 21; swift missing 34 should be 37). | `npm run editions -- --md` changes 15 lines (not committed here). | Regenerate it, and make `test/editions.test.js` compare the file with the generator's output. |

## What the guard tests do not check

`test/editions.test.js`:

- **No status is checked against the code.** It only checks that each of the six is a known word. Findings 1, 2 and 6 pass it.
- `desc`, `default` and `note` text is never checked (findings 4 and 5).
- A feature with no switch, no settings key and no `CATALOG.areas` row can be left out (finding 3). Dev-switch worlds are caught only through their switch.
- It does not check that `docs/editions.md` is up to date (finding 8).
- Switches are found by three patterns (`scripts/editionslib.mjs`). A read through `location.hash` or a helper would be missed. I found none in `src/` today. `index.html` is not scanned (relevant to the `?splash` PRs below).
- `area` is only compared for `kind: "place"`, and one switch may be listed by several entries.

`test/worldmanifest.test.js` compares `worlds.json` with the hand tables only: not that a world has an `editions.json` line, not that a child can reach it (roads, gates), and not that a dev-switch world's switch works.

## Open pull requests (looked at, not findings on `main`)

| PR | What to watch |
|---|---|
| #970 Aurora, #979 Venice, #980 Bonebrook | Each adds its `editions.json` line and `worlds.json` row. All three write at the same anchors, so expect conflicts after the first merge (build ladder, rule 1). |
| #970 Aurora | Builds `aurora` as its own world with `?aurora`; the build ladder (section 1, row 5) says a wing of Snowville with `?bay`. Confirm which the owner chose and update the ladder. |
| #895 (also #857, #871) Skateboard | Updates the `skateboard` line to match the new places. Fine; on `main` "the Neighborhood so far" is correct. |
| #838, #863 Skyreach | Line is `id: "place-skyreach"` with `kind: "feature"`; the generator uses `world-<id>`. Harmless, but align on promotion. Uses its own flag file rather than `src/devworlds.js` (ladder rule 5). |
| #584, #774 Den packs | The `den-style-packs` note says "save format 11"; `main` is already at 12 (`src/saveformat.js:10`). Update at merge. |
| #720, #729, #784 Loading screens | Between them they add three lines for one switch, `?splash` (`loading-screen-flat`, `loading-screen-choice`, `splash-3d`), with different `swift` values (`missing` and `na`). Fold into one or two before merging #784. |

## Not checked

- **The `swift` column.** The native app is a separate repository that this session could not read.
- No build was run to look at any edition on a device; statuses were read from the code.
- One thing seen on the way, not about these two files: the family build tries to register a service worker that the build deletes (`src/main.js:90` excludes only `ios` and Board; `vite.config.js:19` prunes `sw.js`). One-line fix job: also skip registration when `__PRIVATE_FAMILY__`.
