# Code review: the `?skate=1` skateboard, slices 1 and 2 (2026-12-10)

PR #814 (`skate-1`: ride a found board in the Neighborhood) and PR #857 (`skate-2`: the riding pose), both open, read as one
feature against the design `docs/superpowers/specs/2026-12-10-skateboard-design.md` before skate-3 and skate-4 stack on them.
Line numbers are at `skate-2` `d5da571bc` (it contains `skate-1` `01b7306f2`). Files under `src/skate/` are not on `main` yet.
Every check on both PRs was green when read. Report only: no code is changed.

How a point was checked is in the table: **run** means a throwaway probe drove the `skate-2` code (not committed);
**read** means it follows from the code and was not run. Nothing here was ridden on a device or in a browser.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect. The whole feature is off unless the address has `?skate=1`.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #814 | `src/skate/boardsim.js:99-109` (with `:55-70`) | A bump is judged by `s.v`, and `s.v` keeps building while she is pinned: a head-on slide has no sideways part, so she does not move, but nothing takes the speed away. After about 0.45 s of holding the stick it passes the bump speed (0.7 × run). **Run:** from rest, 5 cm short of a round collider, stick held at it, the real board world: `wobble`, `why: 'bump'` after 14 frames. | A child who stops against a lamp, car or person, or hops on facing one, and pushes the stick that way is wobbled off the board without having moved. The design says that at low speed she slides along. She is not stuck. | medium | Reported |
| 2 | #814 | `src/skate/boardlive.js:180-193` against `src/coop/index.js:279`, `:333` (`src/coop/sharedcam.js:57`) | On the couch's shared screen, `sharedView` frames both cats in `coop.frame`; the board's `follow()` runs later (in `fair.update`) and re-aims the camera at cat one only, pulled out 30%. At the same time `session.fair.riding` switches the leash off, and cat two's follow-when-idle (`src/coop/moves.js:148`). The sleds do the same, but cat two gets a pillion seat on them; the board has none. **Read.** | Two children on one screen: while cat one skates (faster than running), cat two drops out of the picture and stays behind. | medium (couch play, not split) | Reported |
| 3 | #814 | `src/skate/boardlive.js:109-110`; `src/boot/walkframe.js:345-348`; `src/remotecats.js:36-42`; `src/game/avatar.js:229`, `:457` | In a room only `seat: 'skate'` and a height of 0.13 m go over the wire. `speed` is 0 (she is perched), the pose is `follow`, and no device is told where a board is. Each device keeps its own two boards. **Read.** | A friend sees a standing cat glide with still legs, with no board under it, while both boards still stand at their lamps. Both children can hop on "the same" board, and after a ride the two screens disagree about where it was left. | medium (rooms only). The pose and speed are Task 4's; **where the boards are is in no planned job** | Reported |
| 4 | #814 | `src/skate/boardlive.js:45-46` | `movers()` holds villagers, strays and clan cats, not `session.remotes`: a co-walk partner and the couch's cat two are missing. The file's own header says the board never goes through "a person or another cat". **Run:** a partner 4 m ahead, closest distance 0.05 m. | She rides straight through her friend's cat. | low | Reported |
| 5 | #814, #857 | `src/skate/boardlive.js:46`, `:159-164`, `:168`; `src/skate/boardsim.js:125`; `src/skate/boardworld.js:40`, `:48`, `:58-68`; `src/skate/boardpose.js:53`, `:72`, `:84-85`, `:99`, `:121`, `:139` | New objects every riding frame: the input object and a fresh `Vector3` from `player.inputDirection()` (its own comment says "Not for every frame"; `stickInput(out)` is the reusing one); a copy of the whole board state; the movers' arrays and objects, rebuilt for every `blocked()` call (once or more per sub-step); the closures and hit object in `blocked()`; the push and shape objects; a closure and four option objects for the legs. Also not an allocation but a cost: `pawLow` walks every paw vertex each frame (392 bare, 616 dressed). | Nothing directly; garbage-collection and frame-time pressure on an older iPad. The design's anti-goal is stutter there. **A frame-time reading needs a device.** | low | Reported |
| 6 | #814 (design) | `src/skate/boardlive.js` (no audio anywhere in `src/skate/`) | The design's "soft rolling sound that follows speed, a clack on landing" is not built, and neither Task 3 nor Task 4 of the plan names it. **Read.** | A silent board (the hop on has the ordinary landing thump). | low (design gap) | Reported |

## For whoever builds skate-3 and skate-4 (not defects today)

- `boardworld.js:40` counts only the flat strips as hard ground, not `surfaceAt` and the `SURFACES` table the design names. Base ground
  is never rideable, so the Docks' stone ground (`render/pawprints.js`, `docks: ground 'stone'`) would refuse the board, and a deck
  over water counts as wet (`wetAt`). Market Square and the Fairground need their rideable ground checked before spots are placed.
- The edge line says "The board won't roll on grass." It is right in the Neighborhood, wrong at water or sand.
- `jump()` returns true while she rides (`boardlive.js:208`), so each jump press meows and counts as the guide's "pounce" while nothing
  happens. Task 3's tricks replace it.
- Task 3 will be the first to use a non-zero leg bend (`applyStride`) from the riding pose. The restore check below covers bend 0 only,
  so check the paw geometry after getting off mid-trick.
- Couch cat two cannot take the second board yet (the Neighborhood has no row in `src/coop/seats.js`); that is Task 4's.

## Checked, nothing found

| Looked for | Result |
|---|---|
| No way off the board | "Hop off" is set before every other offer (`interactprompts.js`), and only a fight or a crossing comes first. A fight, a chase, a scare, a walk-on and being moved by something else each set her down. The repo's tests cover the flood of the rideable ground and rides at many speeds. |
| Board kept after leaving the Neighborhood | The board is never a carried item. `dispose()` ends a leap, gets her off, restores the `session.fair` that was there and frees the meshes, mid-ride and mid-leap. Nothing is saved; a walk saved while riding names a free spot (`groundSpot`). |
| Gates | A gate is a button prompt, and while riding the button is "Hop off", so no crossing card can come up under a rider (read). |
| Input and camera after getting off or after the walk | `perched`, `perchHold`, `perchY`, `riding`, `hopOff`, `rideTilt` and `rideDo` are all cleared; the camera is handed back over a few frames. |
| A huge frame time after a tab switch | `walkFrame` caps `dt` at 0.05 and `stepBoard` at 0.1; moves are swept in 0.25 m sub-steps; the repo tests a thin collider at `dt` 0.1. |
| The riding pose left on the cat | **Run:** eight breeds, bare and dressed: every transform after a ride equals the same walk before it (zero differences, and zero in the control). |
| The pose rewriting geometry every frame (as in #781) | At bend 0 `applyStride` returns early, and the ride never uses the seated chest: no per-frame upload in slices 1 and 2. |
| Strings | The three lines are in `src/skate/words.js` (lazy), the same in both word sets; the prompt and the tips read them or stand down. |
| CSP and escaping | No inline handler, no `eval`, no new HTML sink in `src/`. |
| Reduced motion | No wobble sway, no deck lean, no push or tuck: the stance only; the leaps are instant. The camera still eases out, as on the sleds. |
| Editions, types, start-up | `skateboard` has its line in `features/editions.json`; `src/types/skate.d.ts` matches what is read; `src/skate/` is a lazy import behind the switch, and the PRs' build check is green. |

## What cannot be checked without a ride or a device

How the carve, the coast and the camera feel; whether the camera (pulled 30% further than the walk's, after its wall pull-in) goes into
a house or a hedge; the look of the pose with outfits in motion; frame time on an older iPad; the controller and the Board's buttons.

## Suggested fix jobs

One per finding, for HQ to queue. None is fixed in this PR. Fix them on the skate branches, or straight after they merge.

| Job | Finding | Files | Done when |
|---|---|---|---|
| `skate-pinned-no-bump` | 1 | `src/skate/boardsim.js`, `test/skate.boardsim.test.js` | A hit takes speed off by how squarely it faces (a bump needs real speed from rolling). A test from rest against a collider with the stick held stays `ride` for 3 s; the existing top-speed bump still wobbles. |
| `skate-couch-camera` | 2 | `src/skate/boardlive.js`, `src/coop/index.js` (and its test) | With two cats on the shared screen, a ride leaves both framed: either the board does not move the shared camera and the leash holds, or cat two comes along. A coop test shows the camera still looks at the midpoint while cat one rides. |
| `skate-room-boards` (fold into skate-4) | 3 | `src/skate/boardlive.js`, `src/skate/boardpose.js`, `src/remotecats.js` (or a lazy skate module) | A partner sees a board under a rider, the riding pose and her speed, and the board it came from is not still standing at its spot; after she hops off, both screens show it in the same place. Tested with the coop sim. |
| `skate-partner-bump` | 4 | `src/skate/boardlive.js`, `test/skate.live.test.js` | `movers()` includes the placed co-walkers (couch cat two among them); a test rides at a partner and keeps more than 0.6 m. |
| `skate-frame-alloc` | 5 | `src/skate/boardlive.js`, `boardsim.js`, `boardworld.js`, `boardpose.js` | A ride frame builds no new object or array in these files (state stepped in place or into a second reused one, `stickInput`, a reused movers list), and `pawLow` is computed once per cat and leg pose. The skate tests are green. |
| `skate-sound` (or add to skate-3) | 6 | `src/skate/boardlive.js`, `src/audio*.js` | A rolling sound follows speed and stops on hop off and walk end; a clack on landing; the mute setting silences both. |
