Night Market beauty pass: big plants

## What changed
The Lantern Night Market had no plant at all: its "lantern tree" was a bare pole with a ring of lanterns. The pole now carries a real tree crown (a trunk that forks into branches, leaf clusters with sky between, about 6 m, so it rises over the 4.2 m eaves), and five kumquat and tea bushes stand against the tenement foots where the lanes widen (the gate lane, the square's south wall, its west wall). Kumquat is the stall cat's name and kumquat and tea are what a market town of this kind really keeps in tubs and against its walls. Sizes differ (1.0 to 1.6), the bushes sit in the ground and in pairs of spacing, not rows.

Built from the shared nature kit (`makeTreeCrown` broadleaf, `makeShrub` with blossom tinted orange for the fruit). No own shape. New files: `src/world/nightmarketplants.js`, `src/world/nightmarketplantlife.js` (in the lazy stage; the stage file stays line-neutral). The life drives the kit's wind with its own clock; reduced motion holds the kit's still frame; LOW swaps in the kit's lighter pair; LITE hides all.

## Numbers
- New triangles at HIGH: 2,412 as drawn (tree 832 + five bushes 316 each); the budget test counts the instanced geometry once (+1,148). New draw calls: 2. No light, no collider (the tree stands on the pole's own collider; the bushes lean into the wall collider rows), no shadow caster.
- Budget card (`features/worlds/nightmarket.json`): triangle ceiling 16,400 -> 17,100 (1.125 times the 15,200 of 2026-12-21, under the 1.25 limit); mesh ceiling unchanged at 30. Start-up 631.8 kB (limit 720), no growth.
- Tests: new row in `test/nightmarket.contract.test.js` (seeded plan, in the zone, off paths, stalls and spots, against a wall, counts capped, two draws, LOW lighter, LITE none, reduced motion steady, no light or collider). Full suite left to GitHub.
- Score files: untouched. Counts: typecheck 0 -> 0, nia 8498 -> 8498, any 564 -> 564.

## The five biggest things in the three "before" views (rough share of the picture)
From v-square, v-tree, v-lane (the walk camera, along the lanes):
1. Tenement walls and their lit windows, about 35 %
2. Cobbles and flagstone floor with the light pools, about 30 %
3. The near paper lanterns (very large when close), about 8 %
4. Stalls with awnings and goods, about 7 %
5. The sky strip and far fronts, about 6 % (the lantern tree and every plant: under 1 %)
Walls and floor are other jobs (rock and bark, ground texture); inside "big plants" the biggest thing is the lantern tree in the square, so it came first, then the bushes.

## What I saw and changed
- Round 1: crown on the pole looked right, but the bushes were small, floated on the cobbles (twigs showing under the leaves) and one hid behind a stall. 
- Round 2: bushes sunk into the ground and made bigger (1.0 to 1.6), moved off the stalls; tree to 1.4 scale so its crown rises over the eaves. Bushes now sit on the stone and the big one in v-tree reads at a glance.
- Round 3: moved LOW/LITE handling so the budget (30 meshes) holds; same look, new pictures taken after.

## Pictures (not committed)
Folder `tools/verify/nightmarket-big-plants-pics/`, same names in `before/` and `after/`:
v-square, v-tree, v-lane, v-close, v-gate, v-noodle at 1280x800; v-tree and v-close at 390x844 (`v-NAME-WIDTHxHEIGHT.png`). The cat is in every one; v-close is the close view.

## What is still weak
- Bushes read as faceted low-poly mounds (the kit's style); the orange fruit tint hardly shows at path distance.
- In the ordinary views the tree crown is partly cut off by the frame top (the camera is under it); v-lane and v-noodle show almost no change, because their walls have no bush.
- Only five bushes and one tree fit in the 2,500 triangle cap; the long walls are still bare.
- The bushes are soft kit plants beside the wall colliders, not solid: a cat can walk into one (the kit's plants part around her). `solidprops` sees nothing, because the plants are instanced, but this is a deliberate soft choice.
- The tree's crown covers some of the lantern ring from some angles.
- Nature check: kumquat, tea and a shade tree in a market town of the East and Southeast Asian kind: true to the design. Nothing sacred, no brand, no words.
