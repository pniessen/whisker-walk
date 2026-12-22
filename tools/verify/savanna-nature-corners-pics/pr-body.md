Sunset Savanna beauty pass: nature corners

## What changed
Three small natural scenes beside the arrival track, each one composed group (a big thing, middle things, a few tiny ones). Two are in the arrival view on desktop and on a phone (390x844); the third is on the walk north-east along the spur.
- **A fallen acacia** (the big thing, 3.1 m): a round weathered trunk with a flared foot and a snapped, pale-heartwood far end; long cracks, sage and ochre crust lichen on its sky side and a dried-mud termite skin under the foot are PAINTED into its surface (vertex colours, no separate lumps); three bracket fungi on the track side, two snapped limb stubs, dry grass at one end, a big empty snail shell and two coiled acacia pods on the ground beside it.
- **An ostrich's nest scrape**: a rim of pushed-up pale sand round a trodden dish, six cream eggs, dry grass behind it.
- **A granite boulder** with a smaller one against it, ochre and sage lichen painted on the sun side, dry grass at its foot, two pebbles.
- Why these: all of them occur together on open East African plain: dead acacia wood is eaten by termites and crusted with lichen, ostriches lay in a communal ground scrape, granite boulders carry lichen, acacia pods lie under the trees. No moss (the savanna is too dry for it), no ferns, no water sheet.
- Grass is the shared plant kit's `makeGrassClump` at scale 1, straw (0xc9b25a) on the gold ground, five clumps packed in drifts at the log's end, behind the nest and at the boulder's foot. The kit halves them on LOW and draws none on LITE; I did not halve again.
- Build: `src/world/savannacorners.js` (new, lazy: loaded with the savanna's stage). One merged mesh (`savanna:corners`) plus one instanced draw (`savanna:corner-grass`): **+2 draw calls, +2,488 net triangles** (measured at the arrival: 59,494 to 61,982), no light. Seeded (hash01), no clock, no random number; the grass sways with the kit's wind, reduced motion holds the kit's still frame, the rest never moves. LOW: plainer shapes, no fungi, stubs, shell or pods, fewer eggs and rings (at most half of HIGH); LITE: none.
- **Colliders**: the brief said none, but `test/solidprops.test.js` correctly finds the log and the boulder solid-looking, so the log (five circles along its length) and the two granite lumps get colliders, only where they are drawn (never on LITE). Seven in all; the two contract-test counts of 27 decor colliders now say "27 + 7" with that reason.
- Wiring: `savanna.js` (one line, line-neutral) passes the rung and reduced motion to the stage's `draw`; `savannastageb.js` draws the corners and moves their grass in the life's update; test rows are in `test/savanna.contract.test.js` (a "nature corners" describe; two mesh counts there ignore the corners' own two meshes because LITE has none).
- Merged `origin/main` (another pass rebuilt the fallen logs, added shade and ground skin): both sides kept.

## The five biggest things in the before pictures (rough share of the picture)
1. Open gold grass floor, 40 to 50 percent
2. Sky and orange horizon band, 20 to 25 percent
3. The sand track, 10 to 15 percent
4. Acacias (trunks and flat crowns), 8 to 10 percent
5. Far hills, kopje and water, 5 percent
The biggest, the open floor, is what had nothing to look at; the corners are placed on it, two of them centred in the arrival view.

## What I saw and changed (one line a round)
1. Round 1: the log, nest and grass read at once in the arrival view, but the log was small and the nest rim a flat pale disc: made the log 3.1 m with a wider foot, raised the nest rim and bigger eggs.
2. Round 2: the boulder was nowhere in any walk view (it stood behind the camera) and drew nothing (an unindexed icosahedron); moved it ahead on the spur and fixed it; it was faceted, so I merged its vertices and made it smooth, with stronger lichen.
3. Round 3: net triangles were 4,526 against the 2,500 cap: cut rings, eggs, pebbles, pods and grass clumps to 2,488 and checked LOW is under half.
4. Round 4: lichen on the log read as angular diamonds; softened the blend and the cracks. Then solidprops forced colliders on the log and the boulder (log turned nearly along its box so the circles cover it).

## Pictures (gitignored, never committed), same file names in both
`tools/verify/savanna-nature-corners-pics/before/` and `.../after/`: `arrival-1280x800.png` (cat in view), `arrival-ne-1280x800.png`, `spur-1280x800.png` (three path views), `close-log`, `close-nest`, `close-boulder` (close views, 1280x800), `arrival-390x844.png`, `arrival-ne-390x844.png` (phone). Before = the same page with the corners removed (`?nocorners=1`), so main's other looks are identical.

## Checks
- Brightness: `python3 ~/tripq/brightness.py` was refused on this machine (python is not allowed), so it was NOT run. The change adds small objects only, no shade or glow, but the figure is unmeasured: HQ, please run it on the folder.
- Passed: typecheck (0, baseline 0), typecheck:nia (8,498, baseline 8,498), anycheck (560), filesize, cycles, fnlength, lint, build + headroom (start-up 633.4 kB of 720, unchanged: the code is in the lazy savanna stage). Score files untouched.
- Tests run by name: savanna.contract, savannalife.contract, solidprops, budget, editions, mapframe, newworld.smoke, silhouette, gorgelife, lazybuild, noages.scan, htmlsink.scan: all pass (588 + 3). Full suite left to GitHub.

## Still weak
- The lichen and cracks are painted at vertex resolution, so close up they are soft blotches, not fine texture.
- The pods are small dark crescents; at the cat's height they read as litter more than fruit.
- Brightness figure not measured (see above). The grass in the corners is small by the kit's rule, so the drifts are modest.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
