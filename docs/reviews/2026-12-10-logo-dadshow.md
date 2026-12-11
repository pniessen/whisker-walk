# Review: the new logo (#782) and The Dad Show signs (#787), 2026-12-10

Read only. Both pull requests were read in full with `gh pr diff` and checked against `CLAUDE.md`, `docs/csp.md` and
`docs/beauty-backlog.md`. #782 is `logo-apply`; #787 is `dadshow-brand`. Both showed all required checks green
(`static`, `test (1)` to `test (4)`, `build`, CodeQL, analyze) when read. Neither edits `docs/PRIVACY.md` or `.github/SECURITY.md`.
I built #787 myself: start-up is **623.7 kB** (ceiling 720; recorded 625.93), and every other `npm run headroom` row is OK.
#782 adds no JavaScript beyond one `<img>` template in `src/ui/homerender.js`, so its start-up is unchanged; I did not build it separately.
The brief says "a radio in the worlds": the code has a little **television** (`tv`) in the Old House cellar, no radio.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #782 | `index.html:26-58` (`#splash` svg); `ios/WhiskerWalk/LaunchCover.swift:50-55`; `ios/.../LaunchCat.imageset/LaunchCat@3x.png` | Only the words on the splash and the iOS launch cover changed to "Whisker Walk". The cat drawn above them is still the old "waving hello" cat. `docs/logo.md` says the loading screen is separate work, but the PR text says Peekaboo is on the start screen. | The first thing every player sees (the splash, or the iPad launch cover) shows the old cat. The new Peekaboo cat appears only a moment later, in the start screen's heading, the tab and the app icon. | low (mismatch, by design per `docs/logo.md`) | Reported |
| 2 | #782 | `CREDITS.md:79-80` | The "App icon" row is there twice. The old row (commits `3501561`, `2203154`, "Written as SVG code…") was left under the new one. | Nothing. A reader of the credits sees two rows for one icon, one stale. | low | Reported |
| 3 | #782 | `ios/refresh.mjs:2` | The comment still says "rebuild Whisker Walk 2". Nothing reads it as a string. | Nothing. | low | Reported |
| 4 | #787 | `features/editions.json:81` (`dadShowSigns` desc) against `src/world/park.js:422` | The line lists "the Neighborhood and Seaside billboards". The Park's billboard (`park.js:422`, `b.billboard(6, 38, -0.5)`) also changes to the Dad Show. | Nothing. A third billboard shows the sign, and the feature list does not say so. | low | Reported |
| 5 | #787 | `src/world/dadshow.js:95-100` (`signMaterial`, module-level `shared`) | One material and texture are cached for the whole session and shared by every area. If an area's teardown disposes its materials, the texture is freed on the GPU while `shared` keeps pointing at it. three.js re-uploads it on next use, so it still draws. I did not find a teardown that disposes it; this is a risk check, not a seen failure. | Nothing seen. A one-frame stall on the next place with a sign, if it happens. | low, possible | Reported |
| 6 | #787 | `test/fairgames.test.js:14-16`, `test/fair.test.js:8`, `test/house.test.js:4`, `test/market.test.js:3`, `test/silhouette.test.js:4`, `test/warehouselook.test.js:4` | Six older tests now call `setDadShow(false)` so their pinned counts stay as they were; the signs' cost is pinned only in the five `*.contract.test.js` rows (`dadShowBuild` on and off). That follows the "add rows to the contract" rule and no assertion was loosened, but the Neighborhood, Park and Seaside billboards have no on/off row (the billboard now has the fixed `billboardPanel`, 20 `Math.random` draws burned to keep the places' uuid counts). | Nothing. | low (coverage) | Reported |

## Checked, nothing found

- **Name and microphone only (#787).** `src/world/dadshow.js` paints "The Dad Show" in our own stroke letters plus a studio microphone. No link, URL, QR, address, episode, person or photo anywhere in the diff. The old billboard's "now streaming · very good episodes" and its `📺 🐈 👨` line are gone. Only the Docks' "FRESH CATCH" board keeps the old drawing, and that was never the Dad Show.
- **No external fetch, no inline script, no `on...=` attribute (docs/csp.md).** Signs are `THREE.CanvasTexture` drawn in code (no font file, nothing loaded); the Docks' words panel uses system font names only. `index.html`'s CSP and script hash are unchanged in #787; in #782 `index.html` changed only text and two `<link rel="icon">` lines, not the script, and `test/csp.test.js` passes in CI.
- **Start-up size.** #787: 623.7 kB, under the recorded 625.93 and far under 720; `dadshow.js` rides in the areas' lazy chunks (area rows: market 72.5/110, fair 71.9/110, house 64.5/110, all OK). #782: no code growth.
- **Icon files exist where named (#782).** `public/favicon.svg`, `favicon-32.png`, `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `logo-header.svg`, `ios/AppIcon.svg` and `AppIcon-1024.png` are all in the PR's tree. `index.html` names `./favicon-32.png` and `./favicon.svg`; the manifest names `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`; `Contents.json` still points at `AppIcon-1024.png`. The `<img>` for the heading is `${BASE_URL}logo-header.svg`, built with `escapeHtml`.
- **Offline.** `scripts/precache.mjs` lists only `assets/` files, so the new icons and `logo-header.svg` are not precached. `public/sw.js:300-307` caches same-origin files (icons, manifest) as they are fetched, so the heading logo is cached after its first online load. The iOS app bundles `dist`. No change to `public/sw.js` is needed.
- **Privacy and legal.** `docs/PRIVACY.md` and `.github/SECURITY.md` are untouched by both PRs. `docs/PRIVACY.md` does not use the "Whisker Walk 2" name, so the rename leaves no mismatch there. OWNER: nothing to report.
- **Names, photos, private words.** None in either diff. The old billboard's `👨` is gone.
- **Switch.** The `dadShowSigns` line is in `features/editions.json` with a status per edition; `vite.config.js` turns it into `__DAD_SHOW_SIGNS__`, declared in `src/types/buildflags.d.ts` and `eslint.config.js`. `swift: missing` with a note is how other web-only lines are written.
- **Placement and caps.** Every sign is `noMerge/noCast/noContactShadow`, built as at most two meshes; only the poster (Fairground) adds colliders (two posts, radius 0.2). The contract rows pin the exact cost, with the switch on and off: for example the Farm's painted board costs exactly +2 meshes and +14 triangles and no collider. Each contract test passes in CI, so no place went over its mesh or triangle row. I did not walk the Fairground poster at (-3.3, -22.8) by eye; the test pins colliders, not that a cat's path stays clear.
- **Moved places' random draws.** Signs are built under `withLocalUuids`, and the billboard burns the old 20 draws, so the pinned places do not move. No flat-trace fixture is touched by either PR.
- **Rename.** `Whisker Walk 2` to `Whisker Walk` is changed in `index.html`, the app display name, `LaunchCover.swift`, `clanphrases.js`, `offclanwords.js`, `homerender.js`, the tests and the four word-set fixtures; the remaining hits are history (`CHANGELOG.md`), `ios/refresh.mjs:2`, and `tools/verify/` pages.
- **Overlap.** The two PRs share no file.

## Fix jobs

- `logo-splash-cat | index.html (#splash svg), ios/WhiskerWalk/LaunchCover.swift, ios/WhiskerWalk/Assets.xcassets/LaunchCat.imageset | done when the splash and the iOS launch cover draw the Peekaboo cat (or the owner says the old cat stays until the loading-screen work); pictures of both`
- `logo-docs-tidy | CREDITS.md, ios/refresh.mjs, features/editions.json | done when the stale second "App icon" row is gone, the comment says "Whisker Walk", and the dadShowSigns desc names the Park billboard`
- `dadshow-billboard-rows | test/neighborhood.contract.test.js, test/park.contract.test.js, test/seaside.contract.test.js | done when each has a dadShowBuild on/off row with the cost pinned`
