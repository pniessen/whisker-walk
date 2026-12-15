# Creature census (2026-12-10)

Every living thing and person the game's builders draw, from the side and three-quarter. Redraw with
`node tools/verify/creatures-shot.mjs` (the page is `tools/verify/creatures.html`).

Sheets: [1](after-1.png) [2](after-2.png) [3](after-3.png) [4](after-4.png) [5](after-5.png) [6](after-6.png),
the [walk animals before](before-walk-animals.png) and the [squirrel's poses](squirrel-poses.png). Colours are the
builders' vertex and material colours; textures and the places' lighting are not applied.

## Rebuilt here

Squirrel, mouse, rat, rabbit, frog, songbird, crab and goat (`src/crittermodels.js`). Before, each was bare boxes and
balls. This also covers every job and errand that borrows them (park and neighbourhood squirrels, the mice, the moor
rabbits, the pines frog, the feeder birds).

## Still built of bare boxes, balls or cylinders, worst first

| # | Creature | Where | Built of | Who has it |
|---|---|---|---|---|
| 1 | duck | walks, the Pines job | two balls | fix-pines-duck |
| 2 | mallard and ducklings | the River job | cylinders and boxes | nobody yet (ducks) |
| 3 | seagull | walks, the Fair job | ball and cone | seaside-gull-beauty |
| 4 | robin, lark, kingfisher | Old House, Moor, River jobs | boxes | nobody yet |
| 5 | seaside job gull | Seaside job | boxes | seaside-gull-beauty |
| 6 | butterfly | walks, Park job | two flat slabs | nobody yet |
| 7 | chick, macaw stand-in | Jungle job | boxes | nobody yet |
| 8 | pigeon, greenhouse bird | Roofs and Greenhouse jobs | balls, flat boxes | nobody yet |
| 9 | fox, owl, frog, rabbit at a tunnel mouth | tunnel cues | two balls and ears | nobody yet |
| 10 | toucan, frog, macaw | Jungle | balls and box beaks, wings, tails | nobody yet |
| 11 | octopus, fish school | Reef job | one ball | nobody yet |
| 12 | cock, hen, fledglings, magpie | Park and Roofs stories | balls with box wings and legs | nobody yet |
| 13 | otter, hare, fox, robin | Snowville | rounded balls, few details | nobody yet |
| 14 | owl, blue bird, sleeping cats | Treehouse | balls and boxes | nobody yet |
| 15 | firefly | walks at dusk | ball and two slabs (tiny, glows) | nobody yet |

Boxy on purpose, left alone: the Moon's robots and moonlings, the crystal cave creatures.

Shaped already: the cats (street cats' style is street-cats-beauty), the people kit (Market figures are
market-blocky-bits), the farm animals, the yard dog, the beaver, Pip, Sela, the turtle and the seals.

## Not on the sheet

- Drawn as soft dots, not shapes: the Greenhouse's, the Market's and the Old House's small creatures.
- Nothing to show at rest, or cannot be built outside a walk: the Gorge birds, the fish jumps, the Greenhouse
  butterflies and gardener, the Lighthouse gulls and crabs, the Roofs flock, the Reef divers and wreck life, the
  Snowville folk, the Jungle's second creature set, the playable hen, and job actors that only borrow a place's own
  object.
- Animals baked into a place's scenery as decoration (the docks, the Treehouse nook, Snowville's small details).
