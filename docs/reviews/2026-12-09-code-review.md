# Daily code review, 2026-12-09

Everything merged to `main` (first parent) in the 24 hours before 2026-12-09 03:00 UTC: 40 merges, `380b9f0` (#360) to
`796ca2b` (#433). Every merge's `src/` diff was read (`git show -m --first-parent`), with moved code compared as moved,
and every finding was re-checked against `main` at `796ca2b`. Line numbers are at that commit. Tests and docs were only
skimmed. Only real defects are listed; style is out of scope.

Static gates on `main` at `796ca2b` (typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint): all green.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #403 job-pin-fix | `src/jobs/kindslive.js:277`, `:306` | The juggler job's search step only gives the pin it remembers as carried (`s.carry`). A job pin can be put down with E (`game/interactprompts.js:589`); the next pin found takes over `s.carry`, and the first can never be handed over. | Finds pin 1, puts it down, finds and gives pin 2: pin 1 is never taken, the job stalls for the rest of the walk. | medium | Fixed: #442 |
| 2 | #369 map-boardgame-spike | `src/worldwalk/scene.js:271` | `cam.step(dt) \|\| … \|\| style.step(dt)`: the style's step (the hop and the dice) runs only once the camera has stopped, and the camera glides after the walking cat every frame. | On `?mapstyle=board` the cat slides along the roads instead of hopping space to space; dice tapped during a glide freeze mid-tumble. | medium | Fixed: #443 |
| 3 | #422 cues-stories-b | `src/placestory/cuestory.js:113-115` | A story step's camera beat sets `session.glimpseHold` and only `afterCamera()` ends it. While a couch second cat is in, the host passes no cue and skips `afterCamera`, and the no-cue branch does not stop the beat. | With `?cues=1`: a second cat joining during the beat freezes cat one until cat two leaves. | medium (behind `?cues=1`) | Fixed: #444 |
| 4 | #287 blackbirds | `src/placestory/park/magpiestage.js:41` | The visibility line lists tell/hop/driven/gone but not `rest`, the phase the deciding visit (third chase or sixth miss) sets for its fly-off. | On the visit that wins the day the magpie vanishes on the spot instead of flying away. | low | Fixed: #445 |
| 5 | #379 (merge train) | `src/placestory/park/help.js:56`, used at `park/index.js:120` | `thirdAsk` is `asks.length >= 3`, so every meow after the third within the minute reopens the story card ("the third: … read once"). | A child who keeps meowing near the oak gets the Blackbirds card popping up on every meow. | low | Fixed: #446 |
| 6 | #433 (merge train) | `src/jobs/cuejob.js:113-124` against `src/carryfit.js:48` | `showHeld` sets the held job item's scale each frame before `carry.items.update`, so carryfit's `!mesh.scale.equals(m.set)` is always true: it re-measures every frame and records the boosted (2.4×) scale as the item's own size, which `leaveMouth` restores on put-down. | A small job item, put down, lies at 2.4× size until the next cue update (which is skipped during a failed-step hop, a glimpse, or needs-two); per-frame measuring while carrying. | low (behind `?cues=1`) | Reported. Not fixed: deciding which of the two sizers stays (`carrylook.js` says it is the only one) is for the cue work's author. |
| 7 | #422 cues-stories-b | `src/placestory/cuestory.js:129` | Every 2 m of goal drift calls `h.setTarget`, which restarts the help ladder's idle clock; #433 added `moveTarget` for this in jobs, stories still use `setTarget`. | With `?cues=1`, on steps whose goal walks (moor race, gorge meet and climb), the head turn and the Pillar may never come from waiting alone. | low, possible | Reported |
| 8 | #372 / #374 cat-board-leap | `src/fairlive.js:157`, `src/coop/rides.js:164` | "Chute in use" is checked at take-off but the slide starts at landing, so during either cat's 0.3–0.5 s leap the other may leap on too. | Couch co-op only: the first cat snaps back to the top of the helter-skelter and both ride it overlapped. | low | Fixed: #719 |
| 9 | #235 one-goal | `src/game/greetcue.js:43` | `greetCue.dot` (the nearest ungreeted cat, "the map's one dot") is computed every frame but nothing reads it; its `dispose()` is never called from `walkend.js` (no leak: the walk-end traversal frees its ring). | On the first one-goal walks the corner map shows no dot for the cat to greet; the ring and the view turn work. | low (unfinished) | Fixed: #710 |
| 10 | #397 cleanup-tick | `supabase/migrations/0003_limits_v10.sql:817-824` | The `ww_cleanup_tick` WHERE fix was made by editing an existing migration file, not by adding a new one (CLAUDE.md: "A schema change is a new file in `supabase/migrations/`"). The owner applied it live, per the doc. | Nothing. A fresh database built from the migrations gets the fixed function; the history no longer shows the change. | low (process) | Reported; Supabase is the owner's |
| 11 | #430 (merge train), #363 map-camera | `src/game/clanfight.js:409-416`, `src/game/clanfightstage.js:307-314`, `src/worldwalk/index.js:56` | Multi-line JSDoc blocks in files that tests read with `readSource` (CLAUDE.md: one-line annotations there). No pin fails today. 25 of the 169 files read that way already have such blocks, so this is a wider drift, not these PRs alone. | Nothing. | low (rule) | Reported |
| 12 | several | see below | Per-frame allocation in update loops (new arrays, objects, closures, strings, `querySelector`) in new code. | Nothing directly; garbage-collection pressure on older iPads. | low | Reported |

Per-frame allocations (finding 12), for whoever next touches these files:
- `src/worldwalk/boardhop.js:52`, `boardturn.js:45`, `placeStops`/`quietCrowded` (#369, board map only). The hop and the turned board's `to`/`back`: Fixed: #727. `placeStops`/`quietCrowded`: still open.
- `src/worldwalk/camera.js:150`, `:157` (#363, the map's camera loop). Fixed: #727.
- `src/game/greetcue.js:36-39` (#235, first three walks). Fixed: #715.
- `src/errands/index.js:100-102` `syncRows` (#406, every walk frame). Fixed: #715.
- `src/placestory/park/scene.js:121`, `park/index.js:99` (#287, the Park story).
- `src/jobs/needstwo.js:36` (#314, while a moment waits). Fixed: #715.
- `src/jobs/cuejob.js:21`, `:176` (Fixed: #705); `src/placestory/cuestory.js:100`, `:131`, `:140`; `src/placestory/market/marketlivemouth.js:31` (#421, #422, #433, behind `?cues=1`).

Notes, not defects:
- #317 monthly-events: `src/monthly.js`'s header still says "No new save key", but the PR adds `monthly` (with `SAVE_FORMAT` 5 to 6, correctly).
- #404 home-trim, #433: the My cats sheet, home's story line and "carried things drawn big" have no `features/editions.json` line. None is a switch, setting or place, so `test/editions.test.js` does not ask for one.
- #251 pick-help: "Not yet" now stores a walk count; devices that saved the old `'1'` see the clan card offered again once.
- Also seen (#372, #374, possible): `fairleap.js:34` and `coop/rides.js:93` set the cat's facing every frame of a near-vertical leap, where the facing is a fixed 0; `rideleap.js` guards this with its `turn` flag.

## Checked, nothing found

| PR | What it changed |
|---|---|
| #433 (merge train) | carrylook/carryfit, every world's carried items to `carryAt`, stepnear, cue marks for every place job, rank pill removed (apart from 6 and 12). |
| #432 (merge train) | `features/worlds.json` and `src/types/worlds.d.ts` only. |
| #430 (merge train) | Splits of six long functions and four factories (progression, quality adapter, cloud sync, clan fight, strip tiles, six helpers): live state read through getters, no method-name clashes, order kept (apart from 11). |
| #421 cue-language | cueladder, cuemarks, cuebeat, the map pin and the meow ask; listeners and dispose paths sound. |
| #404 home-trim | My cats page, home's story line, prompt and place card; all HTML through `escapeHtml`, no save change. |
| #424 (merge train) | Net events, colony sync and couch play split into modules; start-up diet 5 (`walkrival`, `chaseAllowed`, `sheetTopFrom`). |
| #423 (merge train) | `tools/verify/story-clarity/` drivers only. |
| #401 board-leap-rest | Camera hand-back after a ride in all nine ride lives; the Moon perch hop. |
| #392 board-portrait | The board turns a quarter on an upright screen; turn and inverse consistent, old land geometry disposed. |
| #361 monthly-2027 | Eight monthly pieces, `SAVE_FORMAT` 8, documented in `docs/save-format.md`. |
| #388 startup-diet-4 | Four walk modules made lazy; used only inside `startWalk`. |
| #407 strays-simple | Stray tiles and card, swaps moved to Play together; names escaped. |
| #406 errands-one-list | One errands list (apart from 12). |
| #402 test-diet-0 | Test tooling only. |
| #399 cat-tail-head | Tail mood and head glance; editions line present. |
| #374 cat-leap-2, #372 cat-board-leap | Ride leaps; every ride life calls `leap.finish()` on dispose (apart from 8). |
| #391 (merge train) | Water ends (instanced, disposed by walk end), wade-line tint, adopted actor's look. |
| #377 world-pack-ideas | Research docs only. |
| #356 Dependabot | prettier 3.10.1 to 3.10.2. |
| #350 den-playroom | Upstairs landing, Playroom, room purchase and merge refund; `SAVE_FORMAT` 6 to 7; `?upstairs` listed; sign textures freed. |
| #373 mom-spin-2 | The woods kitten ending's mother walks to the kitten. |
| #383 (merge train) | Typing pass over render/ (casts only); greenhouse colliders. |
| #382 (merge train) | Edition / Cloud saves line in Advanced settings; escaped. |
| #381 (merge train) | World-map code moved into `soup.js`, `terrain.js`, `scenery.js`, `landmarkkit.js`, `landmarks2.js`; roads drape on the hills; landing give. Moving parts' geometries disposed. |
| #256 startup-diet-2 | Together, friend code, pets, strays, backups and online delete moved into the lazy sheet kit; every `kitNow()` caller guarded. |
| #251 pick-help | Lazy quiz and sniff suggestion on the clan card; text escaped. |
| #379 (merge train) | homecue, pause card, glimpse, park idle help, guide ring, haptics (apart from 5). |
| #287 blackbirds | The Park's Blackbirds story; all through `host.add`, `?nestday` listed, no save change (apart from 4 and 12). |
| #347 cat-idle-3 | Per-cat idle clock for breathing, tail, ears and lids. |
| #363 map-camera | Zoom, pan and tilt camera, gestures, pad camera; the right stick is consumed while the map is open. |
| #317 monthly-events | `?monthly` find errand, save key `monthly`, `SAVE_FORMAT` 5 to 6, sanitizer wired everywhere. |
| #263 world-map-walk-2 | No change against its first parent (already in `main` through an earlier merge). |
| #314 needs-two | `?needstwo` moments; `job-two` event validated like `job-step`; paw marks and moved prop disposed. |
| #360 flaky-tests | Two tests only. |

No merge added an inline `on…=` handler, `eval`, a new inline script, or player text reaching HTML without `escapeHtml`.
Each save-format change came with its new format number (6, 7, 8). Each new `?switch` has its `features/editions.json` line.
