# Lively worlds: families, anchors, and what a plan must say

The lively layer (`src/world/lively/`) dresses a world with small things: clusters, climbable stacks, boxes and finds. It used to give every world the
same crate, sack, bucket and pale-box stack, spread on open grass, and that read as litter. Two ideas fix that, and every plan follows them.

## Families: one word picks the kind of small things

`src/world/lively/families.js` has eleven families: `village`, `market`, `harbour`, `dig`, `farm`, `wild`, `grove`, `pueblo`, `desert`, `wet` and `snow`.
A family:

- turns the kit's general pieces into its own (`swap`: a farm's crate is an apple crate, a wild wood's crate is a stump);
- builds the climbable stacks from its own pieces (`stacks`: a grove's bales are bamboo poles, a wild wood's `high` stack is boulders);
- says what an open box is (`box`: a parcel, a nest box or a hollow log);
- colours the soft shadow under its things (`shade`);
- lists what a cluster is made of (`palette`: large, middle, small and leaner pieces).

A plan names its family with `family: 'wild'`. Without that word, the family comes from `DEFAULT_FAMILY` (for example hollow is `farm`, fjord is `harbour`),
and a world in neither falls back to `village`. A single cluster or stack may name its own family. Bonebrook's dig-camp stacks are `family: 'dig'` crates,
inside a `wild` world.

The pale parcel stack (`parcelc`, with tape, a label and worn corners) belongs only to families where parcels make sense: `village`, `market` and `dig`.
Pick a family whose things a child would expect to find there. If none fits, add a family. Do not stretch one to cover a world it does not suit.

## Anchors: nothing stands loose on open grass

A cluster leans on something: a trunk, a rock, a post, a wall stone, or one of the plan's stacks. It is built the way a real heap is
(`src/world/lively/anchor.js`):

- one large piece against the anchor;
- two different middle pieces beside it;
- up to three small pieces in front (only stones may repeat);
- a leaner (a broom, a tool or a stick).

Each piece is turned its own way and sunk a little, and each solid piece gets a tight contact shadow. Clusters never stand on a path.
`test/lively.contract.test.js` checks that every cluster on the ground has an anchor within reach (`anchorOf`). A cluster up on a roof (one with its own `y`)
is exempt.

Pressable and climbable things stay easy to tell apart: stacks and boxes keep their own shapes, and clusters keep clear of prompts, finds and stacks they do
not lean on.

## Baking a plan's clusters

Do not hand-place clusters. Run:

```
node scripts/livelyplace.mjs <world>            # rewrite the plan's clusters block
node scripts/livelyplace.mjs <world> --dry      # print what it would place, write nothing
node scripts/livelyplace.mjs <world> --tris N   # use a different triangle ceiling for the lively meshes
```

The script builds the world and takes its anchors: its colliders of 0.25 to 3 m, plus the plan's stacks. It tries spots round each anchor and keeps a
spot only if:

- it is off the paths, the water, the slopes and the spawn;
- it is clear of story places, prompts, finds, animals and scenics;
- it keeps at least 7 m from the next cluster;
- it does not cut her walk off from any ground she reached before.

The output is seeded, so the same plan bakes the same clusters every run. The script then trims pieces until the lively meshes fit the world's ceiling.

A new world needs a line in the script's `WORLDS` with these fields:

| Field | What it holds |
|---|---|
| builder | how to build the world (its stages loader and its build) |
| `inWater` | the world's water check |
| `ceiling` | its triangle ceiling |
| `was` | the cluster count before the first bake |

The script aims for about two thirds of `was` (never fewer than 8), so a re-bake does not cut the count again.

## What a plan must say

- `family`, if the world's kind is not its default (or it has no default).
- `stacks`, as before. A stack may name its own `family`. Pick the stack kind for its height, and let the family build it.
- Clusters only through the bake script, re-run after the stacks or the world's colliders move. Roof and ledge clusters with their own `y` are kept as written.
- Everything else as `docs/new-world.md` lists: finds, scenics, animals, tips, boxes, moments, strays and playthings.
- A box (the open thing she climbs into) is the family's `box` piece, and must stay under 0.3 m tall: `test/solidprops.test.js` fails on a taller open prop.

## When the stage is full

The kit adds about 7.5 kB gzipped to whichever chunk imports it. If that pushes a world's stage over its ceiling (`npm run build` prints each stage), do not raise the ceiling. Give the lively layer a stage of its own, as Harvest Hollow and the Souk do:

- `src/world/<w>stagelively.js` fills `ST.lively = Object.freeze({ lively: livelyStage(PLAN) })`.
- `<w>stages.js` adds `lively?` to `ST`'s type, adds the file to `<W>_STAGE_MODULES`, and adds it to the `Promise.all`.
- The world calls `ST.lively?.lively?.(scene, area) ?? area`.
- The world's card (`features/worlds/<w>.json`, `staged.stages`) adds `["<w>lively","lively",["src/world/<w>stagelively.js"],"…"]`.
