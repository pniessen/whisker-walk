# Late code review, 2026-12-09: the merges after #681

Commit range: `3c97abb..04f9aebfb` (`git log 3c97abb..origin/main --first-parent`): 27 merges, from #683 to #760. It starts where the
2026-12-10 review (#689, branch `code-review-1210`) stopped, and its findings are not repeated here.

Line numbers are at `ae5ff457c`; the last merge (#760) changes only a script and its test. The save paths were read in full. The file splits (model, crossing, rooms) and the
noImplicitAny steps were compared with comments and imports stripped, so only behaviour changes were read. Test-only merges were
checked for `src/` changes. Only real defects are listed; style is out of scope. Nothing is fixed in this pull request.

## Gates on `main` at `ae5ff457c`

- typecheck: 0 errors. typecheck:nia: 21283 (equal to its baseline). anycheck: 603 (equal).
- filesize, cycles (7 groups), fnlength (2 listed) and lint all pass.
- `npm run test:quick` (in three shards): 1202 files, 25109 passed, 61 skipped, 0 failed.
- Full `npx vitest run` (in five shards): 1272 files, 28710 passed, 61 skipped, 0 failed.
- `npm run build` and `npm run headroom` pass: start-up 623.5 kB (recorded 625.93, ceiling 720).

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity |
|---|---|---|---|---|---|
| 1 | #632 bonus-snowville | `src/placestory/snowville/rounds.js:81`; `src/player.js:200-201`, `:224-225` | Day 3 needs the cat 0.5 m or more above the ground within 2.7 m of the drift (`(p.y ?? 0) - S.y(p) < 0.5` returns). The drift is only a drawing: it has no perch and no collider. The only way up is the pounce hop, which peaks at 0.35 m without Spring Paws, and at 0 m with reduced motion (even with Spring Paws). Measured with `hopOffset(pounceArc(...))`. The test passes because it places the cat at +0.9 m (`test/snowville.contract.test.js:2285`). | With `?pocket=1`, the snowman's day cannot be finished by a cat that has not earned Spring Paws, or by any cat with reduced motion on. Days 4 and 5 and the Hare's Scarf are never reached. | high (behind `?pocket=1`) |
| 2 | #677 save-undo-ring | `src/progpayload.js:92-93`; `src/ui/settingssheet.js:15`, `:62` | While the first copy is fresh (30 days), a later Load from cloud keeps **no copy** of the save it replaces. Undo then goes back to before the first load. It writes the current save to the `restore` copy (`progpayload.js:207`), but `renderBackups` has no button for that kind. The button still says "Undo the last cloud load" and the card says "goes back to what it had before". On a page holding a newer-format save (#669), the second load replaces it with no copy at all. | A child loads on day 1, plays for weeks, loads again, then taps "Undo the last cloud load" expecting to undo today's load. The game goes back to day 1, and nothing on screen gets the weeks back. The paw number on the button is the only hint. | medium |
| 3 | #669 save-guard-sync | `src/progbackups.js:149`; `src/progression.js:55`; `src/game/catsync.js:246` | A local save with a higher format now loads as `keepMain`: nothing is written for the whole page. The only "update the game" line comes from the cloud paths, so a device that is not linked to a cloud save is told nothing. | A stale cached build after a newer one has run: the child plays and shops, and all of it is gone at the next load, with no message. Rare (it needs an older build to run after a newer one). | low |
| 4 | #687 (merge train, the swim chunk retry) | `src/game/avatar.js:519` | The `catch` sets `s.swimMod` back to `undefined`, and the condition runs every frame, so a failing import is retried every frame with no wait. Some browsers cache a failed dynamic import, so the retry cannot succeed there. | Offline on a float place (the Reef): no swim pose, as before, plus an import attempt and a rejected promise about every frame for the rest of the walk. | low |
| 5 | #632, #687, #672, #667, #395 | see below | Per-frame allocation in new update code. | Nothing directly; garbage-collection pressure on older iPads. | low |

Per-frame allocations (finding 5):
- `src/placestory/snowville/rounds.js:144-145` (a `to` object and a cub position every frame of day 5, plus what `place()` makes in `scene.js:41`); the `targets()` arrays (`rounds.js:25`, `:48`, `:79`, `:111`, `:137`); `snowville/cue.js:12-18` (behind `?pocket=1`).
- `src/roofslife.js:280` (`setLights` gets a new object every frame on the Rooftops, for every player).
- `src/jobs/places/docksacts.js:280` (the key glint's point, while the key is carried); `src/jobs/places/treehouseacts.js:186` (a `find` closure while the kite lies).
- `src/worldwalk/features.js:46` (`composeFeatures` copies its list and makes a closure on every `tick`, twice a frame while the walk-around map is open).

## Checked, nothing found

| PR | What it changed |
|---|---|
| #760 smoke-stub | The post-deploy smoke check accepts a script under the size floor only if it ends in a whole `export {…}` statement; cut-off files and empty bodies still fail. Its test passes. |
| #395 map-s3-cards | Walk-around map: place flags, the card in its own lazy chunk (the list opens if it fails), the frame and input split into `loop.js` and `input.js`, window lights in their own mesh, empty seams for later slices, a `?table` editions line. Card HTML is escaped; listeners and the glow mesh are disposed; a lost WebGL context still drops the picture. Apart from 5. |
| #626 beauty-park-pond-glint | One seeded, noCast mesh of water glints; low tier builds half; reduced motion holds still; hidden at dusk. |
| #680 clarity-snowville-ginger | The robin flies down at the follow's end and the brazier brightens; the glow is reset when the job or walk ends; a resumed walk places the robin correctly. |
| #679 | Test diet; no `src/` change. |
| #683 (merge train) | nia steps 50 and 71 and the `player.js` types (no behaviour change; `treehousenight.js` reads the same values), CI (`test` and `build` no longer wait for `static`; `deploy.yml`'s `build` still needs both, so a red job still blocks the deploy). |
| #687 (merge train) | Scratch vectors in `walkframe.js`, `avatar.js` and `interactprompts.js` (each value is read at once, none kept); the gift-spot loop without a `Set`; `C` ignores key repeat; a find a co-walker took is not paid twice; Rooftops string lights (one noCast mesh, low tier and reduced motion handled); `model.js` split into eight `cat/` modules, and `crossingroom.js` and `roomstart.js` split out (every line accounted for; state is read live through accessors). Apart from 4 and 5. |
| #655, #662, #660, #658, #553, #668, #661, #657 | noImplicitAny steps 69, 78, 79, 77, 37, 76, 74, 75. Types only; `netevents.js`'s two wrappers were named and do the same. |
| #664, #665 | Test diet; no `src/` change. |
| #675 | Test diet; in `src/`, only comments naming the new test file. |
| #667 clarity-treehouse-kite | A bigger lying kite (own size restored when held or when the step ends), the child sent up earlier but leading only once the kite is taken; `JOBS_KEY` j27 to j28 for the changed fx lists. Apart from 5. |
| #672 clarity-docks-key | Key drop, rings and glint; the barge door opens ajar and the ending carries on from there; rings, room and glint freed on exit. Apart from 5. |
| #678 clarity-greenhouse-hat | The hat flies and falls (its materials are its own; star and burst disposed; a carried item is made visible again by `carryables.update`). |
| #670 fix-homebase-registry | A duplicate `@param` removed and a comment. |
| #620 beauty-lighthouse-thrift | One seeded, noCast InstancedMesh; the sway reuses scratch objects; reduced motion keeps the still lean. |
| #632 bonus-snowville (the rest) | Save format 10 with its doc entry and key list; story record sanitized and merged like the others; `?pocket` and `?pocketday` in `features/editions.json`; gated in the hook, card and journal. The other four stages use only walking and keeping still. Apart from 1 and 5. |
| #669 save-guard-sync (the rest) | `syncHeld` stops catch-up, push and Sync now after a failed load or `standDown`; a failed load forgets the sync base. |
| #677 save-undo-ring (the rest) | The key copy and save copy are kept or replaced as a pair; the newest unreadable save is always kept. |
| #676 name-safety-2 | `namesafety.js`: `validPetName` is unchanged, so no existing cat is locked out; the stricter list is for new and remote names; rude room codes are redrawn. |

No merge added an inline `on…=` handler, `eval`, a new inline script, or player text reaching HTML without `escapeHtml`. The one
save-format change in range is format 10 (#632), with its doc entry. The new `?switch`es (`?pocket`, `?table`) have their editions lines.

## Suggested fix jobs

One per finding, for HQ to queue.

| Job | Finding | Files | Done when |
|---|---|---|---|
| `pocket-snowman-reachable` | 1 | `src/placestory/snowville/rounds.js`, `test/snowville.contract.test.js` | Day 3 completes with the base hop and with reduced motion (for example: a pounce at the drift counts, or standing on the drift does; no height test). A test drives it with `pounceArc({})` and with `reducedMotion: true`, not a hand-set height. Do this before the kids play `?pocket=1`. |
| `undo-keeps-latest` | 2 | `src/progpayload.js`, `src/ui/settingssheet.js` | A second load keeps the save it replaces in some copy, and the sheet offers it; or the button and card say which save comes back (its date). The button text is quoted in `docs/PRIVACY.md`, so a wording change there needs the owner. A test: load, earn paws, load, and the earned save is still recoverable from the sheet. |
| `newer-save-line-offline` | 3 | `src/progression.js` or `src/boot/` | A page that loads a newer-format or newer-version save shows the "update the game" line once, linked or not. A test with an unlinked device sees it. |
| `swim-retry-backoff` | 4 | `src/game/avatar.js` | A failed swim import is retried at most once every few seconds (or once a walk). A test with a failing loader counts the attempts over 100 frames. |
| `late-frame-alloc` | 5 | `snowville/rounds.js`, `snowville/cue.js`, `src/roofslife.js`, `docksacts.js`, `treehouseacts.js`, `src/worldwalk/features.js` | Points and arrays are reused. The story, job and Rooftops tests are green. |
