# Review: the two open walk-around map pull requests (#1137, #976) and two small map ones (#1281, #1132)

Review only: no code changed. Read at `origin/main` `6da3bef0d` (2026-12-11). Line numbers are in each pull request's own branch.
Earlier reviews (`2026-12-10-map-lock-thumbs.md`, `2026-12-09-walkmap-a11y.md`) are not repeated; G12 and G14 of the second
are referred to where these pull requests touch them.

## How it was checked

- Each pull request fetched (`pull/N/head`) and its diff read in full, then **merged for real** into a throwaway branch of `main`:
  #976 alone, #1137 alone, and both together (conflicts resolved by hand). Nothing was pushed from those branches.
- On main + #976 + #1137: `typecheck` (0), `typecheck:nia` (9388, at baseline), `anycheck` (589, at baseline), `filesize`,
  `cycles`, `fnlength`, `lint` all pass; `npm run build` and `headroom` pass; `vitest` on `test/worldwalk*`, `tvcss`, `editions`,
  `htmlsink`, `noages`: 16 files, 249 tests pass. On main + #976 alone, `test/worldwalk*`: 11 files, 209 tests pass.
  The full suite was not run (these are the pull requests' own areas; the review itself adds only a document).
- Sizes (gzip, from `headroom`): see the table at the end.
- **Not done:** nothing was drawn or tried in a browser or on a device. Layout claims below that depend on pixels say so.

## What is really in each pull request

- **#976 is smaller than its file list says.** GitHub shows 22 files and `CONFLICTING`, but `main` has since taken the places'
  miniature chunk, the `landmarks` hand-in and the `MAPLANDMARK_*` budget (commit `43f6a973a`), which #976's branch carries too.
  Merged with today's `main` it changes eight files: `geography.js` and `water.js` (new), `terrain.js`, `scenery.js`, `scene.js`
  (one line), `board.js`, `model.js`, and `test/worldwalk.geography.test.js`. **It touches neither `src/worldwalk/index.js` nor
  `scripts/buildjson.mjs` any more**, so the overlap the brief fears is gone. `git merge` of `main` into it is clean.
- **#1137 is the one that conflicts, and only with `main`**, in four files: `scripts/tvfonts.mjs`, `src/tv/fonts.css`,
  `src/worldwalk/worldwalk.css` and `src/worldwalk/input.js` (`main` took arrow keys into `arrows.js` and moved the focus-ring
  rules; #1137 still edits `held` and the old rule). Merging #976 first adds **no** further conflict. All four are mechanical.
  `scripts/buildjson.mjs` and `src/worldwalk/index.js` auto-merge with both, because #1137 only adds a ceiling (`MAPCONTROLS_*`)
  and lines inside `createWalkMap`, and #976 no longer edits them.

## Findings

| # | PR | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1137 | `scripts/tvfonts.mjs:17`, `src/tv/fonts.css:250`, `src/worldwalk/worldwalk.css:20`, `src/worldwalk/input.js:152-163` | Four conflicts with `main`. `input.js` is the only one with meaning: #1137's `onKeyUp` and `release` use the removed `held` set, so the Space-to-grab state and `arrows` must be joined by hand. | Nothing yet: the pull request cannot merge. | Medium | open: refresh needed (done by hand in a scratch branch; tests pass) |
| 2 | #1137 | `src/worldwalk/input.js:139-140` | The new keys (`PageUp`, `PageDown`, `Home`, `C`, and Space) are taken from the whole page whenever the map is on screen and the target is not a text box or the List. A keyboard player's `PageDown`, `Home` or Space therefore no longer scrolls the open place card (`card.css` has `overflow-y: auto`) or the sheet that scrolls at 320x568 (a11y audit check 25); they tilt, go back to the cat, or grab the map instead. Space on a card button also grabs the map instead of pressing it while the mouse rests over the map (`over`). | At a small window, the card's lower lines cannot be reached with `PageDown`; Space does nothing to a button while the mouse is over the map. | Medium | open |
| 3 | #1137 | `src/worldwalk/index.js:87` | The group of round buttons is `role="group"` with no name. | A screen reader says "group" then the five buttons, with no hint that they are the map's zoom and tilt. | Low | open |
| 4 | #1137 | `src/tv/fonts.css:250`, `src/worldwalk/controls.css:3` | On a TV the text floor makes the button's glyph `24px * --tv-s` (up to 48 px at 3840 wide), but the circle stays 44 px and the two tilt pictures stay 24 px. | On a 4K TV the cat, plus and minus glyphs are as big as the circle (clipped or crowded); the tilt pictures look small next to them. Not measured. | Low | open |
| 5 | #1137 | `src/worldwalk/words.js:7` | The keys hint now says "+ - zoom, [ ] tilt, Space-drag looks around" and drops the wheel and trackpad ways (which still work, and changed, `gestures.js:140-155`); the touch hint (`:6`) does not mention the new buttons. | The hint under the map is a shorter list than what the map does. | Low | open |
| 6 | #1132 | `src/gamepad.js:95` | `stickWalks()` (`walkMapIsTop`, `gamepadnav.js:39`) runs every poll frame in menu mode while no d-pad is pressed, **before** the stick is tested against `STICK_NAV`. It reads `topLayer` (two `querySelectorAll`, an array copy, and `getClientRects` per layer). Hot-path rule. | Nothing visible; a few DOM reads per frame for every pad player on every menu, not only on the map. | Medium | open |
| 7 | #1132 | `src/gamepadnav.js:39`, `src/worldwalk/input.js:106` | `walkMapIsTop` is true while the map's **List** is open, but the map's own stick walking is off then (`steer` drives 0 when `listOpen()`). The stick now does nothing in the List. | A pad player on the List can only use the d-pad; the stick, which worked before, is dead. | Low | open |
| 8 | #976 | the PR page (file list and `CONFLICTING`) | The pull request's text and flag are stale: it lists `index.js`, `buildjson.mjs` and four tests that `main` already carries, and shows conflicts that `git merge` does not. | Nothing. The risk is a reviewer thinking it clashes with #1137. | Low | open: merge `main` into it to clear the flag |

Everything else asked for was checked and found fine; see the list below. #1281 has no finding.

## Verdicts

- **#1281 (failed Board style download): can land as is.** Two lines in `createDoor` (`src/worldwalk/index.js:315`: the kept map
  remembers the Settings choice, not whether a Board scene came back) plus a test that walks failed, changed, and working again.
  Merges clean with `main`; it edits `createDoor`, while #1137 edits `createWalkMap`.
- **#1132 (game controller stick on the map): needs a refresh because** of findings 6 and 7. The idea is right and the diff is
  small; ask `stickWalks` only after the stick has passed `STICK_NAV`, and make it false while the List is up. Merges clean.
- **#976 (geography): can land as is** (after `main` is merged into it to clear the stale flag, finding 8). One geography for
  both maps, as `test/worldwalk.geography.test.js` holds it; map tests pass; start-up and ceilings unchanged.
- **#1137 (zoom and angle controls): needs a refresh because** of finding 1 (four conflicts with `main`). Findings 2 to 5 are
  better fixed in the same refresh. Its logic does not depend on #976's terrain or place list (see "Checked").

## Best landing order

1. **#1281**, then **#1132** (after its two fixes). Tiny, independent, and #1132 changes the pad that #1137's buttons live beside.
2. **#976**, after merging `main` into it. It merges clean today and #1137 does not conflict with it, so it can go before the refresh.
3. **#1137**, refreshed against `main` (which will then include #976). Last, because it is the only one that must be edited.

Either order of #976 and #1137 works technically (both orders were considered; the same four conflicts appear, none new). #976
first keeps the author of #1137 from rebasing twice.

## Checked, nothing found

- **Both raise the same size ceiling?** No. #976 raises none (it adds ~2 kB to the world map's chunk, under its 34 kB ceiling);
  #1137 adds one new, own ceiling (`MAPCONTROLS_GZIP_CEILING_KB = 3`, real 2.0 kB). Neither edits an existing ceiling.
- **Start-up size:** `main` 614.3 kB, with #976 614.4, with #1137 and #976 614.3 (ceiling 720; the 0.5 kB rule holds).
- **Camera against the new terrain.** `camera.js` takes the coast as an argument (`land`) and its fixed centre `{93, 36}` is the
  same before and after: the new coast keeps the old west (x 12) and north (z 2) edges, so the whole-map framing and pan limits
  follow it. #1137's `atNear/atFar/atLow/atHigh/tiltLocked` read only the rig's own numbers.
- **Controls against the place list.** `controls.js` knows no place; #976's camps, lake and island are scene geometry only and
  enter no hit test (`scene.pick` still lands on the ground). `?mapstyle=board` keeps `tiltLocked`, which hides the two tilt buttons.
- **The two maps agree on where places are.** #976 reads `LAYOUT` and `AFAR_IDS` from `src/worldmap.js` and the river, lake,
  island, pond, bridge and camp offsets from `src/territories.js`; `test/worldwalk.geography.test.js` pins them. Stops are still
  placed by `graph.js` from `LAYOUT`, which #976 does not touch. Camps are stepped off roads, water and plazas (`campSites`).
- **Hot path in #1137.** `loop.js` calls `sync()` once per frame: it reads five getters, packs a bit mask, and returns when nothing
  changed; it allocates nothing (the arrays in it are built only after a change). `camera.js` additions are getters. `gestures.js`
  and the wheel handler allocate one object per **event**, not per frame. The hold timer fires about six times a second while a
  button is held.
- **Buttons reachable and named.** Five real `<button>`s with `aria-label`, `title`, `aria-disabled` at a limit, a visible
  3 px focus ring (and `body.pad-focus`), Enter and Space (with repeat), and the keys do the same steps (`keyIntent`). One press is
  one step: nothing needs a hold (this answers a11y audit G14). The back button hides itself when she is near, and the focus moves
  to zoom-in first, so it is not lost.
- **Touch targets:** every round button is 44 x 44 with 6 px between them, in a 2-column block of about 94 x 144 px at the bottom
  left; with the card open on a phone (under 760 px) they move to the top (`controls.css:10`). That meets 44 px; the earlier G12
  (aim for 48) still stands and is not worse. Whether the tall card can reach the top block (it has a higher stacking order) at
  320x568 was not measured.
- **Reduced motion.** Steps go through `zoomBy`/`tiltBy`/`backToCat`, which `snapTo` the target when `reduced` is on
  (`camera.js:123-170`); `setReduced` is called on attach. Held repeat in that mode is a series of jumps, not easing.
- **`features/editions.json`.** Neither adds a switch or setting; no line is needed.
- **The Board console build (`src/board/`)** does not load the map. **TV text floor:** `tvcss.test.js` passes with `controls.css`
  listed in `scripts/tvfonts.mjs`; only the circle's size is open (finding 4).
- **#976's board-game style.** Fewer printed waves (40 to 30) and flowers (110 to 80) make room for the lake and camps; its
  triangle budget tests (`worldwalk.board`, `worldwalk.seams`) pass. A deliberate look change, not a defect.
- **Import cycles:** `geography.js` imports `worldmap.js` and `territories.js`, which the map's model already needs and start-up
  already carries; `npm run cycles` is clean on the combined tree.
- **Security and privacy:** no HTML is built from player text in either (`escapeHtml` on every label; the `htmlsink` scan passes);
  no save, Supabase or privacy wording is touched.

## Suggested fix jobs

```
worldmap-1137-refresh | src/worldwalk/input.js, src/worldwalk/worldwalk.css, src/tv/fonts.css, scripts/tvfonts.mjs | origin/main merged into #1137's branch; one input.js with arrows.js and Space-grab together; test:quick and test/worldwalk.controls.test.js pass; no conflict markers
worldmap-keys-keep-scroll | src/worldwalk/input.js, test/worldwalk.controls.test.js | PageUp, PageDown, Home, Space and C are not taken when the key's target is in the place card or a button outside the map's own buttons; a test shows PageDown in the card does not tilt, and with the mouse over the map Space still presses a focused button
worldmap-ctl-group-name | src/worldwalk/index.js, src/worldwalk/words.js | the group of round buttons has an accessible name ("Map view"); a test reads it
worldmap-ctl-tv-size | src/worldwalk/controls.css, src/tv/fonts.css | under html.tv the round buttons' size and tilt pictures scale with --tv-s, so a glyph never fills its circle; checked at --tv-s 1 and 2 in a built page
worldmap-hint-words | src/worldwalk/words.js, test/worldwalk.controls.test.js | the keys hint names wheel, + -, [ ] and Space-drag together, and the touch hint mentions the buttons; wording tests pass
pad-stick-hot-path | src/gamepad.js, test/gamepad-menu.test.js | stickWalks() is asked only after the stick is past STICK_NAV (not every frame); a test counts calls over 100 idle frames and expects none
pad-stick-in-list | src/gamepadnav.js, test/gamepad-menu.test.js | walkMapIsTop is false while the map's List is open, so the stick moves through the list as before; a test shows both states
worldmap-976-refresh | whole branch | origin/main merged into #976 to clear the stale conflict flag, and the description rewritten to the eight files it really changes
```

## Sizes (gzip, `npm run headroom` after `npm run build`)

| What | main | + #976 | + #976 + #1137 | Ceiling |
|---|---|---|---|---|
| start-up | 614.3 kB | 614.4 | 614.3 | 720 |
| world map | 27.8 kB | 29.9 | 30.5 | 34 |
| board map | 7.8 kB | 7.8 | 7.8 | 12 |
| map places | 6.6 kB | 6.6 | 6.6 | 14 |
| map card | 5.7 kB | 5.7 | 5.7 | 6 |
| map buttons (new, #1137) | - | - | 2.0 | 3 |
