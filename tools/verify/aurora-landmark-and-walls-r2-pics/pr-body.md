Aurora Ice Bay beauty pass: landmark and walls

Round two of the landmark-and-walls pass. Round one's cave frame, ice blocks, ledge shelves, rail and lantern hats are unchanged; this round only fixes the lookout deck.

**What changed in round two**
- The new lookout boards were thicker than the old deck, so they stood above the surface the cat walks on and buried her paws. They are now lowered so their tops meet the old deck top exactly (top at 0.059 against the deck's 0.060); nothing the cat walks on is higher than before.
- Looking at the lowered boards, board ends poked past the deck's 16-sided edge as pale slivers. Boards are now cut to stay inside the deck edge, the last board is trimmed to fit.
- Merged origin/main (the big-plants pass in `aurorastaged.js`): kept both sides.

**Cost against main (both rounds):** about +1,270 triangles (31,947 to about 33,213 in the arrival view), +1 draw call (one merged mesh). Within 1,500 / 2 budget. Start-up 632.0 kB against 720 (unchanged). No collider, light or save change.

**Five biggest things in the three path views (rough share of the picture):** 1) sky and aurora ~35%, 2) snow ground and trail ~30%, 3) spruce trees ~15%, 4) ice lumps and the ice cave ~8%, 5) lookout deck with rail ~5%. The cave is the landmark and got the work in round one; this round the deck.

**What I saw and changed**
1. Round 1 look: paws of the cat inside the boards at the lookout -> lowered boards flush with the deck top.
2. Round 2 look: pale wedge slivers at the deck rim -> boards cut inside the rim; gone in the new pictures.

**Still weak:** the deck itself is a plain 16-sided drum, so the rim reads faceted; the cave mouth is still a painted disc with a frame round it.

**Checks:** mapframe, editions, budget, newworld.smoke, solidprops, silhouette and aurora.contract tests pass (409); typecheck, nia, anycheck, filesize, cycles, fnlength, lint, build and headroom pass. Full suite left to GitHub.

**Pictures** (not committed): tools/verify/aurora-landmark-and-walls-r2-pics/before/ and after/, same names: arrival, cross-west, cave-path, lookout-path, lookout-cat, lookout-close, cave-close, overview (1280x800); arrival, cave-path, lookout-cat (390x844).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
