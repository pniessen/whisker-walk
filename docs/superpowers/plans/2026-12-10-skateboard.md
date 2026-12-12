# The skateboard: implementation plan

> **For agentic workers:** each task below is one builder job and one pull request, run by the production line (HQ's job
> queue). Steps use checkbox (`- [ ]`) syntax for tracking. Read the spec first; this plan argues from it.

**Goal:** a free-roaming board mode on hard ground in four areas, with found boards, a riding pose and four tricks, behind `?skate=1`.

**Architecture:** a pure board simulation (no THREE, no clock, no random number) stepped by a live wrapper that takes over the
walk's movement while she rides, the way the sleds' live wrappers take over `session.fair` (`src/world/snowvillesledlive.js`),
plus a look-only pose layer drawn after `pose()` like the swim stroke (`src/cat/swimpose.js`). Everything lazy, in `src/skate/`.

**Tech stack:** plain JavaScript with one-line JSDoc types, three.js, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-skateboard-design.md` (approved by the owner 2026-12-10).

## Global constraints

- Behind `?skate=1`, off by default; one line `skateboard` in `features/editions.json` (`kind: feature`, status per edition, `switches: ["?skate"]`).
- No save change; nothing about skating is stored. STOP and report if one seems needed.
- `test/fixtures/flat-trace.*.json` byte-identical with the switch off.
- Start-up grows at most 0.5 kB; `src/skate/` loads only in a skate area with the switch on.
- Board mesh under 300 triangles; inside each area's row of `test/fixtures/area-budgets.json`.
- Never a crash or a fall: a bump at speed is a wobble and a soft step-off. No damage, no scars, no lost paws.
- Reduced motion: no speed lines, tricks as a held pose, the board still moves.
- All CI gates in CLAUDE.md; no function over 300 lines, no new file over 800 lines.

## Review focus

1. **She can always get off**: from any spot, at any speed, mid-trick, against a wall, when the walk ends, a door opens or a
   story moves her. Test: flood every reachable cell of the Neighborhood's rideable ground with a ride that ends there; each
   ends with her standing on a free, walkable spot (Task 1).
2. **Tunnelling at board speed**: at 1.6x her run she must not pass through a thin collider (a fence post, a bench leg) in one
   frame. Test: a 0.1 m collider across her line at top speed and the longest frame (`dt` 0.1 s) stops her (Task 1).
3. **Edges of rideable ground**: the board never rolls onto grass, sand, water or steps; at the edge she steps off on the
   hard side and the board stops at the edge. Test rows per surface kind (Task 1).
4. **Co-walk**: a partner sees her riding at her real speed; two cats on two boards never push each other. Test with the coop
   sim (Task 4).
5. **Every breed and outfit**: the pose layer works on the kitten, the Maine Coon and the Persian with a tall hat and a cape,
   paws on the deck, nothing through the board. Picture sheet plus a test that each paw's lowest point sits within 0.02 m of
   the deck top in the riding stance (Task 2).

---

### Task 1: Board movement and getting on and off (the Neighborhood)

**Files:**
- Create: `src/skate/boardsim.js` (the pure simulation), `src/skate/boardlive.js` (the live wrapper: takes over the walk while
  she rides, sets her down), `src/skate/boardmesh.js` (the deck, trucks and wheels), `src/skate/spots.js` (found-board spots per
  area), `src/skate/words.js` (the prompt lines).
- Modify: the Neighborhood's lazy stage (load `src/skate/` there when `?skate=1`), `features/editions.json`, the area budget row.
- Test: `test/skate.boardsim.test.js`, `test/skate.spots.test.js`, `test/skate.live.test.js`.

**Interfaces (produces):**
- `createBoard({ x, z, heading }) -> BoardState` with `{ x, z, heading, v, lean, mode }`, `mode` one of `'ride' | 'air' | 'wobble' | 'off'`.
- `stepBoard(state, input, dt, world) -> BoardState` (a new object): `input = { fwd, side, jump, flip, spin, brake }` in [-1, 1]
  or booleans; `world = { rideable(x, z) -> boolean, blocked(x0, z0, x1, z1) -> { x, z } | null, slope(x, z) -> number }`.
- `BOARD = Object.freeze({ topSpeedOfRun: 1.6, buildSeconds: 1, coastSeconds: 2, ... })` (the builder tunes the rest).
- `SKATE_SPOTS = Object.freeze({ neighborhood: [...], market: [...], docks: [...], fair: [...] })`, two spots each.
- `createBoardLive(session, kit) -> { update(dt), dispose() }`; riding sets `session.fair.riding = { id: 'skate' }`.

- [ ] **Step 1: Write the failing tests** in `test/skate.boardsim.test.js`: `builds to 1.6 x run in about 1 s`; `coasts to a stop
  in about 2 s with the stick released`; `a tighter turn at speed leans more and slows more`; `uphill slows, downhill speeds up
  within the cap`; `rolling onto unrideable ground sets mode 'off' on the hard side`; `a thin collider at top speed and dt 0.1
  stops her` (Review focus 2); `a bump at speed gives 'wobble' then 'off', never anything else`.
- [ ] **Step 2: Run** `npx vitest run test/skate.boardsim.test.js`; expected: fail (module missing).
- [ ] **Step 3: Implement** `createBoard` and `stepBoard` in `src/skate/boardsim.js`; move in sub-steps no longer than 0.25 m.
- [ ] **Step 4: Run** the same; expected: pass.
- [ ] **Step 5: Spots and the live wrapper**: write `test/skate.spots.test.js` (each spot clear of spawn, colliders, paths'
  people and perches, on rideable ground) and `test/skate.live.test.js` ("Hop on the skateboard" near a board, "Hop off" while
  riding, she is set down on a free spot when the walk ends, and the flood test of Review focus 1); then implement
  `spots.js`, `boardlive.js`, `boardmesh.js`, `words.js`, with a placeholder sitting pose.
- [ ] **Step 6: Gates and pictures**: every gate in CLAUDE.md, the full suite; a picture sheet of a board at its spot and her
  riding (headless shell, `scripts/record-page.mjs`, saved under `tools/verify/`, not committed).
- [ ] **Step 7: Commit, push, open the PR** "Skateboard 1: ride a found board in the Neighborhood (behind ?skate=1)".

### Task 2: The riding pose (the new cat motion)

**Files:**
- Create: `src/skate/boardpose.js` (look-only: turns drawn parts after `pose()`, reads nothing back).
- Modify: `src/skate/boardlive.js` (call the pose layer instead of the placeholder).
- Test: `test/skate.pose.test.js`.

**Interfaces:**
- Consumes: `BoardState` from Task 1.
- Produces: `applyBoardPose(cat, board, t, { reducedMotion }) -> void`, with phases `stance`, `lean`, `push`, `crouch`, `pop`,
  `tuck`, `land`, `wobble`, selected from `board.mode`, `board.lean`, `board.v` and a trick clock.

- [ ] **Step 1: Write the failing tests**: `each paw sits within 0.02 m of the deck top in the stance` for the six base breeds,
  the kitten, the Maine Coon and the Persian (Review focus 5); `the body tilts into a turn in proportion to lean and the tail
  swings the other way`; `reduced motion holds the stance with no push and no tuck`.
- [ ] **Step 2: Run** `npx vitest run test/skate.pose.test.js`; expected: fail.
- [ ] **Step 3: Implement** `applyBoardPose` in `src/skate/boardpose.js`.
- [ ] **Step 4: Run** the same; expected: pass.
- [ ] **Step 5: Gates, and before/after picture sheets and a short film** of riding, a carve and a wobble, on the six base breeds,
  with a hat and a cape, on phone portrait, iPad and desktop.
- [ ] **Step 6: Commit, push, open the PR** "Skateboard 2: the cat's riding pose (behind ?skate=1)".

### Task 3: Tricks

**Files:** modify `src/skate/boardsim.js`, `src/skate/boardpose.js`, `src/skate/boardlive.js` (button mapping); test
`test/skate.tricks.test.js`.

**Interfaces:** consumes `stepBoard` input fields `jump`, `flip`, `spin`, `brake`; produces `board.trick` one of
`null | 'ollie' | 'kickflip' | 'spin' | 'tailstop'` and `board.trickT` in [0, 1].

- [ ] **Step 1: Write the failing tests**: `jump gives an ollie that clears what the walk's jump clears and lands riding`;
  `swipe gives a kickflip: the board turns once, she lands riding`; `pounce gives a 180: she lands riding the other way`;
  `brake pulled hard gives a tail stop to v = 0 without leaving the board`; `a trick that would land on unrideable ground lands
  her standing beside the board`; `there is no failed trick: every trick ends in 'ride' or 'off', never anything else`.
- [ ] **Step 2: Run** `npx vitest run test/skate.tricks.test.js`; expected: fail.
- [ ] **Step 3: Implement** the tricks, reusing the jump's timing and landing (`src/game/leap.js`, `src/cat/jumppose.js`); map
  the walk's own buttons on phone, keyboard, pad and the Board (say in the PR if one mapping is awkward).
- [ ] **Step 4: Run** the same; expected: pass.
- [ ] **Step 5: Gates, and a short film** of each trick, normal and reduced motion.
- [ ] **Step 6: Commit, push, open the PR** "Skateboard 3: ollie, kickflip, spin and tail stop (behind ?skate=1)".

### Task 4: The other areas, co-walk and the Board

**Files:** modify `src/skate/spots.js` (Market Square, the Docks, the Fairground), each area's lazy stage, the area budget rows,
`src/coop/` where riding events are read; test `test/skate.areas.test.js`, `test/skate.coop.test.js`.

**Interfaces:** consumes everything above; produces nothing new.

- [ ] **Step 1: Write the failing tests**: spot rows for the three areas (as Task 1's); `a co-walk partner sees her riding at her
  speed`; `two cats on two boards never push each other` (Review focus 4); `on the Board two kids ride at once`.
- [ ] **Step 2: Run** them; expected: fail.
- [ ] **Step 3: Implement** the spots, the loading in each area, and the co-walk `riding` id `skate`. Drop an area whose ground
  is mostly unrideable and say so in the PR.
- [ ] **Step 4: Run** them; expected: pass.
- [ ] **Step 5: Gates, pictures in each area, and a frame-time reading** on the slowest iPad setting in the Neighborhood while riding.
- [ ] **Step 6: Commit, push, open the PR** "Skateboard 4: Market Square, the Docks, the Fairground, co-walk and the Board (behind ?skate=1)".

## After the four

The default stays off until the owner has seen the films and the kids have tried it. Her own board (earned, brought out in any
skate area) is a new design with a save step for the owner.
