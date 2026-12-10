# The ride kit: one shared way to board, ride and hop off (design only, 2026-12-09)

Status: design. No code, test, feature or save change. Lane L8 d: World Tour Venice stop 1 is listed as needing "the calendar helper and the ride kit". The calendar helper belongs to the holiday calendar plan (PR #691) and is not covered here. The L8 list points at `.superpowers/PLATFORM.md` for the ride kit; that file is not in a checkout, so **I have not read it and this design may disagree with it**. There is no separate Venice design: the source for the gondola and the water bus is `docs/research/2026-12-08-world-landmarks-pack.md` section 8.

Tags: **[E]** read in code this session, **[J]** judgment, **(est.)** an estimate to be measured.

## 1. In short

- **[E]** The game already shares the two hard parts: the path motion (`src/world/pathride.js`) and the jump on and off (`src/game/rideleap.js`).
- **[E]** What is still copied is the glue between them: taking over the walk's `session.fair`, the board and hop-off steps, the seat record, the ride camera and the clean-up when a walk ends. Six path rides each carry their own copy.
- **Proposal:** one lazy module, `src/world/ridekit.js`, holding that glue. A new gondola or water bus then writes only its path, spec, drawing, words and hop-off spots.
- Move the Snowville sled first, one ride per job. Leave the Crystal rides: that place has no room under its size ceiling.

```
 stand by it      press            lands            ride                        press again, or the run ends
 [promptAt] ---> [leap on] ------> [seated] ------> stepPath + seat + camera --> [leap off to hopOffSpot] --> idle (park / glide home / carry on)
                  rideleap          seat record      pathride                     rideleap
```

## 2. The rides today

### 2.1 Path rides (the ones the kit is for)

All **[E]**. "Camera" is the seat frame as `camOut / camUp / camEase / lead`. All six board with `createRideLeap`, hold `session.perched` and `session.perchHold` on a seat record, and set `player.perchY`.

| Ride (live file) | Board | Camera | Stops and end | Hop off | Second cat | Reduced motion | Lazy stage |
|---|---|---|---|---|---|---|---|
| Crystal boat (`crystalriverlive.js`) | only while it waits at a dock | 0.12 / 0.2 / 2.4 / none | closed loop, two docks, 8 s wait; never ends | any bank or dock spot; a walk's end uses a dock | pillion | flow, fall, bob still; boat moves | `crystalwingc` |
| Crystal cart (`crystalcartlive.js`) | only while it waits on a platform | 0.12 / 0.2 / 2.4 / none | open, bumpers, waits at each end; never ends | nearest spot; a walk's end uses a platform | pillion | halo still | `crystalplay` |
| Snow sled (`snowvillesledlive.js`) | parked at the top | 0.4 / 0.45 / 2.4 / 1.5 | open run, ends itself; sled glides home | nearest spot | pillion | no lean, speed lines held | `snowvilleb` |
| Skis (`snowvilleskislive.js`) | at the rack (standing pose) | 0.35 / 0.4 / 2.4 / 1.6 | open run through gates, ends itself | nearest spot | pillion; a partner's skis are drawn | no lean, no snow puffs | `snowvilleb` |
| Snowmobile (`snowvillemobilelive.js`) | at the garage, or behind a partner | 0.45 / 0.45 / 2.4 / 1.4 | closed ring, ends after two laps | nearest spot | back seat, and pillion | no lean, no engine ticks | `snowvillec` |
| Moon sled (`moonsledlive.js`) | parked in its rack | 0.4 / 0.45 / 2.4 / 1.6 | closed lane, counts laps; never ends | nearest spot; sled glides home | pillion | no bob, glow still | `moonstation` |

Under reduced motion `rideleap` also turns every jump into a quick slide with no jump pose.

### 2.2 Other rides (the kit is not for these)

| Ride | Why it is different **[E]** |
|---|---|
| Reef mounts (`reefridelive.js`, `reefride.js`) | free steering, not a path; two mounts; `dismountSpot`; its camera (0.4 / 0.45 / 2.4 / 1.2) is the same shape as the table above |
| Reef seal (`reefsealride.js`) | follows a swimming seal's circle, 40 s, claimed by one cat per seal |
| Moon rover (`moonroverlive.js`) | free steering, two seats |
| Docks punt (`src/placestory/docks/punt.js`) | moorings chosen one at a time, driven by a story |
| Fairground rides (`fairlive.js`, `fairrides.js` for example `merryGoRound`) | positions are a pure function of the clock; seats are on turning groups; cat two is in `src/coop/rides.js` |

Second cat, **[E]**: `src/coop/seatpillion.js` hops cat two on behind cat one for the ids in `PILLION_RIDES` (all six path rides); `src/coop/seats.js` lists which places load it. `src/coop/seatmoon.js` and `src/coop/seatreef.js` are the rover and seal versions.

### 2.3 What each path ride repeats

**[E]** by reading the files side by side. About 100 to 130 lines each **(est.)**:

1. **The fair takeover:** `install` copies `session.fair` with the ride's own `update`, `late`, `jump`, `pawKind`, `canBoard`, `groundSpot`; `dispose` puts the old one back.
2. **The offer:** `want`, `wantOn`, `wantOff`, `decide`, `promptAt`, `interact`.
3. **Board:** `leap.begin`, then on landing set `fair.riding` and seat the cat.
4. **Seat:** the `seatRec` object, `player.perchY`, the cat's position and heading, `idleTime = 0`.
5. **Stick:** turn `player.inputDirection()` into forward and side along the heading.
6. **Camera:** carry it with her, grow the weight `camW`, widen and raise, optional floor and look-ahead, `createCameraHandback` on the way off.
7. **Hop off:** `hopOffSpot`, clear the perch, jump down.
8. **Walk ends:** hop off, `leap.finish`, restore.
9. **Not ticked:** if the walk's hook did not run this frame, `frame` still moves the vehicle.

The copies have drifted in small ways, and a migration must keep each one **[E]**: the boat and cart have no camera floor and no look-ahead; the boat does not call the previous fair's hooks; the look height is 0.54 on some and 0.5 on others; the boat and cart shorten a long wait to 1.5 s once she is aboard.

## 3. The proposed module: `src/world/ridekit.js`

**[J]** Two functions. No drawing, no words, no ids of any place. It imports only `pathride.js` and `game/rideleap.js`.

```js
/** @typedef {{ camOut: number, camUp: number, camEase: number, lead?: number, lookY?: number, floor?: number | null }} RideFrame */

// The ride camera. lead 0 and floor null give the boat's and cart's framing.
export function createRideCamera(
  /** @type {RideFrame} */ frame,
  /** @type {(x: number, z: number) => number} */ ground,
) -> {
  follow(dt, camera, before, cat, heading, speedFraction): void, // move with her (before = her position last frame), then frame; remembers it for the way off
  release(dt, camera, cat): void,                                // each frame while not riding: hand the framing back
  w: number,                                                     // 0..1, for `state`
}

// One path ride: the fair takeover, the offer, the leap on, the seat, the stick, the camera, the hop off, the clean-up.
export function createPathRider(ctx, def) -> {
  promptAt(catPos): string | null,
  interact(): 'on' | 'off' | null,
  frame(dt, catPos, camera, session): void, // the area life's own frame; installs the hooks the first time
  install(session): void,
  hooks,                                    // as every live exposes today
  riding: boolean,
  ride,                                     // the pathride state, for the drawing
  dispose(): void,                          // sets her down, restores the fair; the caller then removes its own meshes
}
```

`ctx` is what a live already gets: `{ ground, player, reducedMotion }`.

`def` is the ride's own data and its few choices:

```js
{
  seatId: 'venice-bus',                    // session.fair.riding.id
  path, spec, startS,                      // pathride's
  frame,                                   // the RideFrame
  steer: 'speed' | 'both',                 // the stick nudges speed only, or speed and side
  seat(ride) -> { x, z, y, yaw, pose },    // where she sits, y above the ground
  canBoard(ride, catPos) -> boolean,       // waiting at a landing, or parked and near
  idle(ride, dt) -> ride,                  // what the empty vehicle does: carry on (stepPath), glide home, or reset
  arrived(ride, travelled) -> boolean,     // optional: the run ends by itself
  spots: { hop, end },                     // for "Hop off", and for a walk that ends while she rides
  lines: { board(), off() },               // the two prompts
  onBoard(), onOff(finished),              // optional: journal sighting, cheer, paws
}
```

The choices are small functions, not mode flags, so a ride that does something odd writes its own function and the kit does not grow a switch for it.

**Left per ride:** the looks (parts file, `place`, flows, lamps, speed lines), the words file, the plan (path, spec, spots, camera numbers), finds and rewards, and anything about a partner's vehicle. The snowmobile's second seat is the hardest case; the kit does not try to cover it in the first slices.

**For a new world:**

- **Water bus:** a closed loop with `withStops` landings; `canBoard` only while it waits; `idle` is `stepPath`; hop-off spots on the quays every few metres, flood-tested like the river's banks.
- **Gondola:** the same, on its own fixed path (open with bumpers, or a loop), with two landings. Choosing a canal at a junction (research section 8.1) is not in the kit; see question 1.
- **Second cat:** add the seat id to `PILLION_RIDES` and a row in `SEATS`. No new code.
- **Moving boats as ground** (boat-hopping) is a different problem and is not part of this.

## 4. Size effects

- **Start-up: no change.** The kit is imported only by stage chunks. `npm run headroom` and the lazy-chunk check in `scripts/buildjson.mjs` would catch a slip.
- **[E]** Built from `origin/main` (`04f9aebfb`): start-up 623.5 kB gzipped; the existing shared chunks are `pathride` 3.1 kB and `rideleap` 1.5 kB (raw, minified).
- **Per place (est.):** the kit costs a place about 1.5 kB gzipped; each moved ride gives back about 1 kB. A place with one moved ride grows by about 0.5 kB. With two or more it is about level or smaller.

| Place | Today, all stages / ceiling **[E]** | Effect (est.) |
|---|---|---|
| Snowville | 124.8 / 150 kB | +0.5 after the sled, about 0 after the skis |
| Moon | 134.5 / 150 kB | +0.5 after the moon sled |
| Crystal Cave | **121.9 / 122 kB** | **no room**: moving the cart alone goes over |

Triangles, meshes and textures do not change: the kit draws nothing.

## 5. How a move is proved unchanged

**[E]** The frozen flat-trace fixtures (`test/fixtures/flat-trace.gameplay.json`) cover the eight outdoor maps and no ride. They must stay byte-identical, and they cannot prove a ride unchanged. So each moving job does this:

1. **First commit, before any source change:** record a ride trace from the current code, `test/fixtures/ride-trace.<ride>.json`: with a fixed stick script, every 10th frame, the cat, the camera position and direction, the vehicle, `session.perched`, `fair.riding` and the prompt line; for a full run, a "Hop off" part way, a walk that ends while riding, and reduced motion. Compare with `test/helpers/closeto.js`.
2. **Second commit:** move the ride. The trace and the ride's existing tests pass without edits.

Existing tests that guard each ride **[E]**: `test/snowvillesled.test.js`, `test/moonsled.test.js`, `test/snowvilleskis.test.js`, `test/snowvillemobile.test.js`, `test/crystalriver.test.js`, `test/crystalcart.test.js`, `test/catleaprides.test.js` (every leap on and off), `test/coopseatsmore.test.js` (the pillion), `test/pathride.test.js` (the motion).

Care points **[E]**: tests import `SEAT_FRAME` from some live files, so each file keeps exporting it; some tests read a live file's source text (for example `test/crystalcart.test.js` checks for random numbers and clocks, `test/moonsled.test.js` reads `moonsledlive.js` with `readSource`), so the same source checks should also cover `ridekit.js`.

## 6. Build slices (one job each, one ride at most)

| Slice | Content | Needs |
|---|---|---|
| K1 | `ridekit.js` and its own test on a made-up path; the snow sled moved onto it, trace first | PR #721 landed (it edits `src/game/rideleap.js`) |
| K2 | the moon sled moved: proves a closed lane that never ends | K1 |
| K3 | the skis moved: proves the standing pose and the run that ends itself | K1 |
| V (Venice plan's V2) | the water bus and the gondola use the kit; no old ride changes | K1 and K2 (K2 proves the loop) |
| K4, optional | the snowmobile moved, if two seats fit `def` cleanly; otherwise leave it | K1 to K3 |
| K5, only with measured room | the Crystal cart, then in a later job the boat | a measurement showing Crystal stays at or under 122 kB; the ceiling is not raised for this |

The free-steering rides, the seal, the punt and the Fairground stay as they are. They could later use `createRideCamera` alone; no job is proposed for that.

If only a new world matters, K1 and K2 are enough.

## 7. Questions for the owner

1. **The gondola:** one fixed route first (recommended), or should she pick a canal at each junction?
2. **Hop off on the water:** anywhere, with a long jump to the nearest quay, as the Crystal boat does (recommended), or only at landings?
3. **A second cat on the boats:** ride behind cat one, as on the sleds (recommended), or get a seat she can board by herself?
4. **Old rides:** move the two sleds and the skis onto the kit (recommended), or use the kit only for new worlds and leave the old copies?
5. **Crystal Cave:** leave its two rides as they are while the place is at its size ceiling (recommended)?
