# Landscape map, slice 3: the walk-around 3-D map (plan, 2026-12-22)

Spec: `docs/superpowers/specs/2026-12-21-landscape-map-design.md` (sections 4, 5, 7, 8, 9). Data: `src/mapregions.js` (slice 1).
Owner of this slice: `src/worldwalk/` only. The Board style keeps today's look in this slice (a later pull request).

**Goal.** With `?landscape=1`, the walk-around map is the same land as the 2-D landscape map: one continent with relief (the ranges
as ridges, snow on their tops), the coast and islands, the four rivers and Lantern Lake, the roads and boats of `ROADS`, every place
at its `PLACES` spot with its miniature, and regions coloured so they read from far away. With the switch off, nothing changes.

## Hard limits (from the brief)

- Whole map at most **50,000 triangles** (every place shown), and **no new draw call**: everything new goes into the one land mesh.
- The world map chunk has 1 kB to spare (33.0 of 34 kB), map life 0.5 kB. So the landscape is **its own lazy chunk**
  (`src/worldwalk/landscape/`), fetched by `createDoor` only when `landscapeOn()` and the Board is not chosen. The map chunk
  carries a tiny seam (`src/worldwalk/lsseam.js`) and one guarded line per hook. A failed fetch leaves today's map.
- The chunk must not import `src/render/grass.js` or `src/world/natureplant.js` (a test walks its imports).
- No save change, no Supabase, start-up unchanged, no baseline raised.

## Pieces

1. `lsseam.js`: `seam.parts`, null until `install()`; every hook reads it (terrain, model, scene, life chips, balloon).
2. `landscape/land.js` (pure): scene units = map units / 10 (480 x 328). Coast = `COAST` smoothed, plus `ISLES` as ellipses;
   height = lowland swell + region relief + `RANGES` ridges + a terrace for every `PLACES` row (built or not, so the land never
   changes shape when a world is switched on) - river valleys - lake floor, falling to the sea at the coast. Grid of 4 units
   (about 13,000 triangles over the land; deep-sea cells skipped). Colour: region palettes blended over a wide band by distance
   to each region's places, rock on steep slopes, snow high on the ranges and over the snow region, sand on beaches.
3. `landscape/model.js`: today's `worldMapModel` rows, moved to their `PLACES` spots; World Tour stops leave the land (the
   balloon is their way, spec section 7); links from `ROADS` (road and path walkable, boat a ferry over the water, beam up to the
   sky places, secret only once that place is found), then today's join for anything still apart. Places not on yet become
   **sites** (no plaza, no name, no gate, not a stop); a road from a shown place to a site is a dashed "road later", not walkable.
   A secret place not found has no site, no road and no mark.
4. `landscape/draw.js`: the land, rivers and lake, roads (bridges where they cross a river), boats' dotted lanes, light plazas,
   the landmarks (today's miniatures; a site gets its miniature in scaffolding with an orange flag), region scenery
   (`landscape/scenery.js`: firs and snow firs north, forest west, cactus and rocks in the drylands, palms in the jungle, fields
   in farm country), her lake and island moved with the clan lands as one group.
5. Scene hooks: sea plane and camera frame cover 480 x 328, pan kept over the continent, the life chips show one chip per
   region with its name (`landscapewords.js`), the balloon floats off the east coast.

## Tests first (`test/worldwalk.landscape.test.js`)

- Off: the seam stays empty, importing the chunk does nothing; every hook is guarded (source pin); today's model, land and
  whole-map triangles are unchanged by having imported the chunk.
- On: every `PLACES` row is a stop at its spot, or a site, or (a secret not found) nothing at all; no site is a stop, a gate or
  a name; no World Tour stop on the land; each `ROADS` row between shown places is a link; every stop is reachable from the
  town; fast travel finds a way to every open place and starts at today's place; roads stay above water; ranges stand higher
  than the home lowlands; snow is whiter than the drylands; rivers reach the sea; at most 50,000 triangles with every place
  shown; the scene adds no mesh; the chunk imports neither grass nor natureplant.

## Pictures (not committed; `tools/verify/landscape-3d/`)

Two rounds at least, each with one contact sheet and one close view: arrival, each region from the air, two phone views.

## Left open

The Board style's landscape outline; a frame-time reading on an M1 iPad Air (no device here); region names on the land itself.
