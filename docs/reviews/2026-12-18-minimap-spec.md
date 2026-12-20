# Review: the minimap design (2026-10-31) against the code today

Review only: no code changed. Read at `origin/main` `1d0c6d92d` (2026-12-18/19). Spec: `docs/superpowers/specs/2026-10-31-minimap-design.md`
(148 lines). Code: `src/ui/minimap.js` (+ `minimapmath.js`, `minimapworld.js`), the HUD and walk-frame wiring.

## Short answer

The corner map the spec describes **is built, and is in use** (the same file names the spec guessed, `src/ui/minimap.js`). Nearly every claim
holds. What changed is additions (compass letters, trees, Gorge rock, cave mouths, camp, border posts, ladder, guide dot, cue pin, a
keyboard path, a split-screen copy), plus a few deliberate changes in the "my call" items. **The walk-around map (`src/worldwalk/`) did not
replace the corner map.** It is a different thing: a small world you walk to *choose a place* (`src/worldwalk/index.js:1-5`), opened from
the place sheet. Nothing in the spec's claims was taken over by it. The spec's non-goal "no full-screen or pull-up map" is still true of
the corner map, but a full-screen world map now exists for a different job (picking where to go).

## Rows

Spec line numbers are from the spec file. Verdicts: **built**, **changed**, **not built**, **out of date**.

| Spec line | Claim | Proof / break | Verdict |
|---|---|---|---|
| 8-11 | A small always-on map answers "which way is ring 2" | Ring markers pinned to the rim: `minimapmath.js:123-129`, `minimap.js:269` | built |
| 17 | Small round map in a corner of the walk screen | Round clip `minimap.js:243-246`; top-right `style.css:39-45` | built |
| 18 | "Always on" | Hidden while not engaged (Ready?/pause cards): `boot/walkframe.js:378-382`. Spec 108 also asks for this | built |
| 20 | North-up mode: map still, arrow turns | `minimapmath.js:27-31`; nose follows heading `minimapworld.js:190-191` | built |
| 21-22 | Turns-with-the-cat mode: cat points up, map rotates | `minimapmath.js:21-26`, `minimapworld.js:190-191`; `drawWorld` rotates `minimapworld.js:28` | built |
| 23-24 | Shows area shape, cat, rings, quest target, scenic spots | `buildMapLayer` `minimap.js:36-76`; `mapMarkers` `minimapmath.js:112-146` | built |
| 25 | Costs nothing on the iPhone's 3D budget | Own `<canvas>` (`minimap.js:175`); no scene objects. `buildMapLayer` reads the scene once (`:58`, `:75`) | built |
| 29-32 | Non-goals: no full-screen or pull-up map, no routes, no fog, no map in the den | Corner only; no route code in `minimap*.js`. Den: `walkstart.js:91` (`isDen ? null`) | built |
| 29 | (same) "No full-screen map" | A full-screen world map exists in `src/worldwalk/`, but it picks a *place*, not where you are in one | out of date (the sentence still holds for the corner map; read it as "in a walk") |
| 36-38 | Hidden finds never appear (golden mice, secrets, gifts, collectibles, carryables, critters, strays) | `mapMarkers` reads only named keys (`minimapmath.js:108-111`); `buildMapLayer` names only its keys (`minimap.js:31-33`). Tests: `test/minimap.test.js:144`, `test/minimapmath.test.js:155-156` | built |
| 39-40 | Never covers the cat or controls, either handedness | Left-handed pause moved beside the map `style.css:564-568`; roster below `style.css:65-69`. Pictures of every combination not re-checked in this review | built (layout read from CSS only) |
| 41-42 | No 3D draw calls; 2D page UI, not in the scene | `minimap.js:175`; header `minimap.js:1-3` | built |
| 43-44 | Nothing blinks except the next ring in a race | The ring does **not** pulse (`minimap.js:290-302`). The camp mark beats on the first camp walk (`minimap.js:341-351`) and the cue pin has a beat (`minimap.js:161`, `mappin.js`); both are later, opt-in guidance, and the camp one honours reduced motion (`still`) | changed |
| 47-49 | Area: ground tone, paths, water, building footprints, edge | `minimap.js:37-70`; drawn `minimapworld.js:24-80` | built |
| 47-49 | (same) | Added since: trees (`minimap.js:75`, `86-115`), Gorge rock and ledges (`:61`), cave mouths (`:67`), bridge/pier decks and island holes (`:47-57`), an evolving floor plan via `mapVersion` (`:64`, `77-82`) | changed (more than the spec) |
| 50 | Your cat: dot with nose | `minimapworld.js:189-210` | built |
| 51-52 | Next ring bright with number, the one after dimmed | `minimapmath.js:123-129`; drawn `minimap.js:290-302`, dim `:289` | built |
| 53 | Race start pad, flat ring, when race idle (builder's call) | `minimapmath.js:130-132`, `minimap.js:315-319`. Built; hidden during the guided first walk | built |
| 54 | Quest target only while quest is `active` | `minimapmath.js:133-135` | built (marker is a teal drop, `minimap.js:320-330`) |
| 55 | Scenic star, hollow until visited, filled after | `minimapmath.js:136-138`, `minimap.js:331-340`; the visited set is `session.scenicsVisited` (`walkframe.js:304`, set at `game/interactprompts.js:636`) | built |
| 56 | Co-walkers: small dot, no nose, coat colour, nothing on the wire | `minimapmath.js:139-141`, `minimap.js:383-391`, coat colour `walkframe.js:313` | built |
| 58-60 | "Visited" reuses the walk's own scenic signal | `interactprompts.js:636` is the scenic award's own add | built |
| 62-65 | Tap flips mode; rim badge shows "N" in north-up, an arrow in turning mode | Tap: `minimap.js:202-213`. Badge is **always** an "N" at north's bearing, plus small E, S, W letters that swing round in turn mode (`minimapworld.js:211-228`, `minimapmath.js:79-86`) | changed (no arrow; a compass ring instead) |
| 66-67 | Same choice in Settings, plain words | "Map" select: North up / Turns with me, `homesettingsview.js:77-82`, handler `homesettingsclick.js:211` | built |
| 68-72 | Stored with the save (progression state), additive, sanitised, default north, SAVE_VERSION stays 4 | `progsanitize.js:296-302` and `:604`; setter `progchoices.js:17`; merge rule `catmerge.js:354`; in the save-choice signature `saveformat.js:64` | built |
| 73-74 | Tap must not start a camera drag or reach the joystick; `#hud` is `pointer-events: none`, map opts in | `minimap.js:189` (`pointerEvents = 'auto'`), events stopped `:198-226`; `touch-action: none` `style.css:48`; z-index note `style.css:32-36`. Tests `test/minimap.test.js:470-500` | built |
| (not in spec) | Keyboard: Enter/Space flips the mode, `role=button`, `aria-pressed`, label says what the next tap does | `minimap.js:177-187`, `:215-222` | not in spec (added, accessibility) |
| 78-80 | Centred on the cat in both modes, fixed radius about 35 m | `minimapmath.js:4`, `toMap` `:15-33` | built |
| 80-81 | Radius tuned per area | Hook exists, `AREA_RADIUS_M = {}` is **empty** (`minimapmath.js:7`): every area uses 35 m | not built (the hook is there; no area tuned) |
| 81-83 | Off-circle targets pinned to the rim at their bearing | `pinToRim` `minimapmath.js:51-57`, used `minimap.js:269`. Extra: markers slid from under the badge `:267-286` | built |
| 84-86 | Turning mode rotates by the camera's heading, not the body's | `walkframe.js:299-300` (`player.forward()`, `atan2(-f.x,-f.z)`), doc `minimapmath.js:14` | built |
| 90-91 | About 110 px phone, 150 px desktop | `minimap.js:24-25`; `style.css:18-19` (`--map-size`) | built |
| 92-94 | Cream disc, thin dark rim, HUD pill style | `CREAM` `minimapworld.js:12`, `RIM` `minimap.js:11`, `RIM_W` `:26` | built |
| 95-96 | Per-area ground tone from `groundBounce` or ground colour | `minimap.js:37` (`mapGround ?? groundBounce ?? 0x6cb058`); laid at half strength `minimapworld.js:37-40` | built (an optional `mapGround` override was added) |
| 97 | Cat strongest mark; rings in the race gold | `CAT` `minimapworld.js:13`; `GOLD` `minimap.js:13` | built |
| 98-100 | Top-right; `.hud-area` becomes a caption under the map | `style.css:39-63` (`.hud-map` holds disc and `.hud-area`) | built |
| 101-102 | Roster moves below the map and its caption | `style.css:65-69` | built |
| 103-105 | Left-handed pause sits left of the map | `style.css:564-568` | built |
| 105-106 | Other corners unchanged | Not re-checked in pictures | not checked |
| 108 | Hidden while the viewfinder is up, while paused, and on the summary | Viewfinder: `ui/hud.js:377` (`mapEl` hidden in `setCamera`); paused: `walkframe.js:378-382`; summary: the map is disposed by `endWalk` (`walkframe.js:376-377`) | built |
| 112-113 | 2D canvas in the HUD, new module, `{ update, dispose }` shape | `minimap.js:169`, `:407-446`; host `ui/hud.js:277-278` (adds `setMode`, `mode`, `show`, `hide`) | built |
| 115-119 | Static layer drawn once per walk from bounds, waters, `flatFootprints`, colliders | `buildMapLayer` `minimap.js:36-76`, built once at `walkstart.js:91-92` | built |
| 115-119 | Static layer drawn "into an offscreen canvas" | The layer is data (metres), not a bitmap. It is **redrawn on the visible canvas every repaint** (`minimapworld.js:24`). An offscreen cache was never built | not built (cheap enough so far; throttled instead) |
| 120-122 | Per frame only transform and markers change; at most ~30 per second, only when something moved | `MIN_FRAME_MS` `minimap.js:27`, gate `:416-417`, change test `:422-429`. Tests `test/minimap.test.js:503-545` | built |
| 123-125 | Rings from the race controller, quest from the walk, scenics from `areaData.scenics`, co-walkers from remotecats | `walkframe.js:301-318` | built |
| 126 | Purely local: no wire events, never `walkRng` | No network or rng use in `minimap*.js` (checked by reading; `minimap.js` imports above) | built |
| 128-131 | Reduced motion: keep the player's choice | No reduced-motion branch for the mode (`minimap.js` has none beyond the camp pulse `:341-351`) | built |
| 135-138 | Pure helpers unit-tested (transform both modes, rim pinning, markers by state, save field) | `test/minimapmath.test.js`, `test/minimap.test.js`, `test/mapframe.test.js`; save field `test/catmerge.test.js:129-133` | built |
| 139-140 | Test that hidden things are never passed to or drawn | `test/minimap.test.js:144`, `test/minimapmath.test.js:155-156` | built |
| 141-142 | Seen in the real game, four outdoor areas, both modes, both hands | Not something code can show. The map now covers far more than four areas (`test/minimap.test.js:352`, a dozen) | not checked |
| 144-148 | Left to the builder | Settled in code as above | built |

## Things in the code the spec never mentions

- **Compass ring** (N, E, S, W): `minimapworld.js:211-228`, `minimapmath.js:79-86`.
- **Markers added later:** the clan camp (`minimap.js:341`), border posts (`:368`), the Reef's ladder (`:303`), the guide or greet-cue dot (`:141`, `:382`), the cue pin (`mappin.js`).
- **Split-screen co-op** draws two more corner maps with the same kit: `walkstart.js:102`, `coop/splithud.js:210`.
- **Keyboard and screen-reader access** (see the row above).
- **Gorge-only layers** (rock, ledges, cave mouths) and the Old House's floor plan that grows (`mapVersion`).

## Which claims the walk-around map replaced

**None.** `src/worldwalk/index.js` is the "change place" world you walk to pick a destination (its header, lines 1-5, cites
`docs/research/walkable-world-map-2026-12.md`). It has its own settings (`walkMap`, `mapStyle`: `homesettingsview.js:83-84`) and shares no code
with `src/ui/minimap.js`. The only overlap is the word "map": the Settings page now has a **Map** row (this spec's mode) next to **Walk-around map**
and **Map style** (the world map). A reader of the spec should not assume the spec's "no full-screen map" non-goal covers the world map.

## What looks open

1. **Per-area radius** (spec 80-81): `AREA_RADIUS_M` is empty, so a large area (Pines, Moor) still shows 35 m. Not wrong, a missing tuning pass.
2. **Offscreen static layer** (spec 115): never built; the world is redrawn from data each repaint. Worth a look only if a phone profile shows the map's cost.
3. **"Nothing blinks"** (spec 43-44) is no longer literally true (camp and cue pin); both are tutorial or opt-in, and the spec should say so.
4. The spec's badge description (spec 64-65, an arrow) is out of date.

Nothing here needs a code change now. The spec got a short status block at the top (claims untouched).
