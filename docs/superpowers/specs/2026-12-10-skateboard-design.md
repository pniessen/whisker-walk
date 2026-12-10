# The skateboard: a board mode for the walk (design, 2026-12-10)

## Intent and the why

The owner asked (2026-12-10) for a cat skateboard in some areas. What the kids should get from it, in his words: **getting
around faster and doing a few tricks, but not on a set area**. So this is not a ride on a track like the sleds: the cat rides
freely wherever the ground is hard, glides, leans into turns, hops off whenever she likes, and can show off a handful of tricks.

The players are a girl of 11 and a boy of 9. The game's standing aim (owner, 2026-12-03) is a game, not a toy box: things to do,
rewards, reasons to return. This first build is the toy (found boards); her own board, the reward, is the second build.

## Goals

- A **board mode**: a third way of moving beside walking and wading/swimming, with its own feel: speed builds up, she glides,
  she carves (leans) through turns, and she slows down gradually when the stick is let go.
- **Faster than running** at full speed, so it is worth using to cross an area.
- **A few tricks**: an ollie (the jump), and two or three more (see "Tricks").
- **Free roaming** on hard ground in the skate areas; no track, no set area.
- **Found boards** (build 1): a board leans at one or two spots in each skate area; she walks up, the prompt says "Hop on the
  skateboard", and she rides. When she hops off, the board stays where she left it for the rest of the walk.
- A new **cat pose** for riding: standing on the board, front paws forward, a low balancing crouch, leaning into turns, a deeper
  crouch before an ollie, and a tuck in the air.

## Non-goals (this build)

- **Her own board** (earned once, brought out in any skate area, colours and stickers later). That is build 2 and it needs a
  save step, which comes to the owner then. Build 1 saves nothing.
- A skate park, ramps, rails or grinds. A later idea; not in either build.
- Scoring, combos or a trick timer. Tricks are for fun and showing off, not points (speed never scores in this game).
- Skating in areas whose ground is mostly grass, sand, snow, rock or water.

## Anti-goals (a failure even if it works)

- The cat **falls, gets hurt or looks hurt**. A bump into something is a wobble and a soft step-off, never a crash or a tumble
  onto her side. No damage, no scars, no lost paws.
- A child gets **stuck**: on the board in a corner, unable to get off, or the board blocking a path or a person.
- It plays like **fast walking with a board drawn under her** (that was option B, which the owner turned down).
- It breaks a place's job, story, co-walk or the fixed gameplay fixture when nobody is skating.
- It makes an older iPad stutter.

## Constraints (from the project)

- **Behind a switch first**: `?skate=1`, with its line in `features/editions.json` (status per edition), off by default; the
  default flip is a separate owner yes after the kids have tried it.
- **No save change** in build 1. Nothing about skating is stored.
- The frozen gameplay fixture (`test/fixtures/flat-trace.*.json`) is byte-identical with the switch off.
- **Reduced motion**: no speed lines, no spin in the air (the trick plays as a held pose), the board still moves.
- **Size**: the board and its pose code load lazily, only in a skate area with the switch on; start-up grows by at most 0.5 kB.
  The board mesh is small (a deck, four wheels, two trucks: well under 300 triangles) and fits each area's triangle budget
  (`test/fixtures/area-budgets.json`).
- All CI gates (CLAUDE.md), including function length (no function over 300 lines) and file size (new files under 800 lines).
- Co-walk: a partner sees her riding (the same "riding" event the sleds use: `session.fair.riding = { id }`), and her height.
- The Board edition (two kids at a table) and the game controller work with the same buttons they use for walking.

## Approaches considered

1. **A real board mode (chosen by the owner).** A new way of moving with momentum, carving and gliding, a new riding pose and
   a few tricks; rides anywhere with hard ground in the skate areas. Biggest build (medium to large), but the glide and the lean
   are what make it feel like skating.
2. **Speed boost plus tricks.** The board drawn under her, a higher top speed, steering exactly like walking, tricks as short
   emotes. Cheaper, but it would play like fast walking. Turned down by the owner.
3. **A board on a set track** (the sleds' path rides, `src/world/pathride.js`). Mostly reuse, but the owner asked for "not on
   a set area". Ruled out.

## How it works (what the owner decided, and the calls made for him)

### Getting on and off (owner: found first, own later)

- Each skate area has **one or two found boards** at hand-placed spots on hard ground, clear of the spawn, paths, colliders and
  people (the same clearance checks the found outfits and yarn spots use). Hand-placed spot lists per area, with a test that
  floods each spot as the other spot tests do. *(HQ's call: one or two, so a co-walk partner can also ride.)*
- Walking up to a board shows the prompt **"Hop on the skateboard"** on the action button. Riding, the action button becomes
  **"Hop off"**: she steps off beside the board, and the board stays there.
- She **steps off by herself**, gently, when the board would roll onto ground it cannot ride (grass, sand, water, steps, a
  slope that is too steep), and the board stops at the edge. A short "the board won't roll on grass" line the first time only.
  *(HQ's call.)*
- Leaving the area, a door, a ride, a story beat that moves her, a fight or a co-walk hand-off: she is set down on the nearest
  free spot first, as the sleds do.

### Where (HQ's call; the builder confirms from the ground map)

The skate areas are the ones with mostly hard ground: the **Neighborhood** (sidewalks and road), **Market Square** (cobbles),
**the Docks** (boardwalk and quay), and **the Fairground** (paths). Whether the board rolls at a spot is read from the ground's
surface (`surfaceAt` in `src/render/pawprints.js` and the per-area `SURFACES` table), plus the walkable check the player already
uses. The builder may add an area or drop one if its ground is mostly unrideable, and says so in the PR.

### The feel (HQ's call; numbers for the builder to tune)

- **Top speed** about 1.6 times her full running speed; it builds up over about a second of holding the stick, and eases off
  over about two seconds with the stick let go (she coasts).
- **Turning** is a carve: the tighter the turn at speed, the more she leans and the more she slows; at low speed she can turn
  almost on the spot (a little kick-turn).
- **Uphill** slows her (as walking does, `UPHILL_SLOW` in `src/player.js`), downhill speeds her a little, capped.
- **Bumps**: running into a collider, a person or another cat at speed is a wobble and a soft step-off beside the board; at low
  speed she just slides along it as she does when walking. Never a crash.
- Paw prints: none while riding; instead two faint wheel lines on surfaces that take prints. *(HQ's call; optional if cheap.)*
- Sound: a soft rolling sound that follows speed, a clack on landing. Haptics on landing where the game already uses them.
- Camera: pulled a little back and up while riding, as the sleds do.
- Zoomies do not charge while riding.

### Tricks (HQ's call)

- **Ollie**: the jump button. She crouches, pops, the board stays under her paws, she lands rolling. Reuses the jump's timing
  and landing (`src/game/leap.js`, `src/cat/jumppose.js`); it can hop small things the jump can already clear.
- **Kickflip**: the swipe button while riding: an ollie in which the board spins once under her.
- **Spin (a 180)**: the pounce button while riding: she and the board turn half round in the air and land riding the other way.
- **Tail stop**: pull the stick back hard: she presses the tail of the board down and stops with a little scrape. Also how a
  child stops quickly without hopping off.
- On the Board edition and the controller the same buttons do the same things; on a phone the walk's own buttons, no new sheet.
- Under **Easy assist** nothing changes: there is no failing a trick. A trick that would land on unrideable ground lands her
  standing beside the board.

### The cat's new motion (the biggest single part)

A look-only pose layer on top of the walk pose, the way the swim stroke is drawn (`src/cat/swimpose.js`): it turns drawn parts
after `pose()` has written them and reads nothing back.

- **Riding stance**: all four paws on the deck, front pair a little forward, back low, tail out behind for balance, head up and
  looking where she goes, ears slightly back at speed.
- **Lean**: the whole body tilts into a turn in proportion to the carve; the tail swings the other way.
- **Push**: at low speed, now and then one hind paw pushes off the ground (a "kick-push") to build speed, then returns.
- **Ollie**: crouch, pop (the body stretches up, front paws lift first), a tuck in the air, landing crouch.
- **Kickflip and spin**: the same pose as the ollie; the board (and for the spin, the whole cat) turns underneath.
- **Wobble**: a quick side-to-side balance before a soft step-off.
- Works for every breed and size (from the kitten to the biggest cat; the Maine Coon's length, the Persian's fluff) and with
  outfits on; a picture sheet checks it on the six base breeds.

### Co-walk and the Board edition (HQ's call)

- A co-walk partner sees her on the board (one more `riding` id, `skate`), at her real speed. Each cat rides its own board;
  there are two found boards in each skate area for that reason. Riding never pushes a partner.
- On the Board, each kid can ride a board at once.

## Tests and checks (for the builder to fill in)

- Pure board physics (speed build-up, coasting, the carve, uphill, the bump rule) in a module with no THREE and no clock,
  stepped with a fixed input stream, like `src/world/pathride.js`.
- Spot tests: every found-board spot is clear and on rideable ground.
- A test that she can always get off (from every spot, at every speed), that leaving the walk while riding sets her down, and
  that the frozen gameplay fixture is unchanged with the switch off.
- Picture sheets and a short film (headless shell, `scripts/record-page.mjs`): riding, a carve, each trick, a step-off at the
  grass edge, on phone portrait, iPad and desktop, on the six base breeds. These go to the owner before anything turns on.
- A frame-time reading on the slowest iPad setting in the Neighborhood while riding.
- At board speed (about 1.6x her run), check she cannot pass through a thin collider in one frame; step the move in smaller parts if she can (a builder-check note).

## Build order (each a PR, behind `?skate=1`)

1. **Board physics and getting on/off**: the found boards, the prompt, the board mode's movement, the step-off rules, in one
   area (the Neighborhood), with a placeholder sitting pose.
2. **The riding pose**: stance, lean, kick-push, wobble (the new cat motion), with before/after picture sheets.
3. **Tricks**: ollie, kickflip, spin, tail stop.
4. **The other skate areas, co-walk and the Board**.
5. Later, its own design and a save step brought to the owner: **her own board** (earned, then brought out in any skate area),
   colours and stickers.

## Left to the builder

The exact speeds and timings; which buttons map to which trick on each control scheme if the walk's mapping makes one of the
above awkward (say so in the PR); the board's look (a friendly wooden deck with coloured wheels that suits the game's style); the
exact spots; how the wheel lines and sounds are done; how the pure physics is split into modules.
