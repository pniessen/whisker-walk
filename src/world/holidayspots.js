// Where the holiday decor stands (H6): hand-placed data, one block per place, in the lazy `holidaydecor` chunk with its
// drawing (nothing here is read outside a holiday window). Pure: no three.js, no clock.
//
// Every spot sits on a wall, a sill, a roof edge or the lawn BESIDE the path, and no spot has a collider (a cat walks
// through decor; nothing here needs climbing, so the reach test with no skills is trivially met). The houses' frames are
// builder.house's: front door on local +z, windows at x -1.6 and +1.6 (pane 1.35 to 2.25 high), body 5 x 3 x 4, front
// gables with their rakes from (+-2.8, 2.8) up to (0, 5) at z 2.3. A yaw turns local +z the way three.js does: local
// (lx, lz) lands at (lx cos + lz sin, -lx sin + lz cos).
//
// Snowville (H8) is the last block below: a lit tree in the village square, a wreath on each cabin window, a menorah on a cabin
// sill and lights along the notice board. Its cabin table is copied from snowvilleplan.js COTTAGES (a test holds them equal, so
// this chunk never imports the village).

// Neighborhood: the eight lots (x, z), the two near-spawn front-gable houses that carry the strings and the windows.
export const NEIGHBORHOOD = Object.freeze({
  doors: Object.freeze([[-12, -30], [-12, -15], [-12, 15], [-12, 30], [12, -30], [12, -15], [12, 15], [12, 30]]),
  doorY: 1.3,
  treeWindow: Object.freeze({ x: 12, z: 30, lx: 1.6 }),
  menorahWindow: Object.freeze({ x: -12, z: 30, lx: -1.6 }),
});

// City Park: the fountain is at (0, 20) with its rim at r 2.6, y 0.7. There is no bandstand in the Park (the Fairground's is
// the only one), so the lights go round the fountain's rim.
export const PARK = Object.freeze({
  tree: Object.freeze({ x: -14.5, z: 17, s: 2.4 }),
  menorah: Object.freeze({ x: -9.2, z: 8.6, yaw: 0.64, s: 2.6 }), // the pond's east shore, facing the path
  ring: Object.freeze({ x: 0, z: 20, r: 2.68, y: 0.8, bulbs: 24 }),
});

// Appletree Farm. The farmhouse is at (-20, 8) turned east; the barn's big doors face +z at z -10.5.
export const FARM = Object.freeze({
  barn: Object.freeze({ x: 0, y: 1.4, z: -10.35, r: 0.75 }),
  tree: Object.freeze({ x: -15.8, z: 11, s: 1.7 }),
  house: Object.freeze({ x: -20, z: 8, yaw: Math.PI / 2 }),
  menorahLx: 1.6, // the right window (the left has the flower box)
  stockings: Object.freeze([-0.6, 0, 0.6]), // local x along the porch beam's front (z 2.8, hung from y 2.3)
});

// Market Square: every stall's plan (copied from marketplan.js STALLS: the test holds them equal, so the decor chunk never
// imports the Market's own chunk). [id, x, z, face x, face z, w, d]. The cafe has no counter and no wreath.
export const MARKET_STALLS = Object.freeze([
  ['fish', -11, 2, 0.9839, -0.1789, 3, 2],
  ['baker', -7, -10.5, 0.5547, 0.8321, 3, 2],
  ['cheese', 7, -10.5, -0.5547, 0.8321, 2.6, 1.8],
  ['milk', 8, 11.5, -0.5711, -0.8209, 2.2, 1.4],
  ['flowers', 12, 0, -1, 0, 2.6, 1.6],
  ['fruit', 0, -17, 0, 1, 3, 1.8],
  ['toys', -19, -6, 0.9536, 0.3011, 2.8, 1.8],
  ['plants', 15, 7, -0.9062, -0.4229, 2.6, 1.6],
  ['bric', -13, 12, 0.7348, -0.6783, 2.4, 1.6],
  ['butcher', 14, -9, -0.8412, 0.5408, 2.8, 1.8],
]);
export const MARKET = Object.freeze({
  tree: Object.freeze({ x: -4.5, z: -5.5, s: 1.5 }),
  // the dreidel-and-gelt stall: decor only, nothing bought, against the east edge, its counter facing west
  stall: Object.freeze({ x: 20.2, z: -13, yaw: -Math.PI / 2 }),
});

// The Old House (world frame, the parlour is the ground-level room x 4..14, z 2..12): the fireplace on the east wall (its
// mantel's front face is at x 13.46, top 1.3), a small tree in the north-east corner, a menorah on the sill of the south
// window at x 5.7 (wall section parlour-s-0, sill 0.9).
export const HOUSE = Object.freeze({
  mantel: Object.freeze({ x: 13.43, y: 1.24, zs: Object.freeze([6.5, 6.8, 7.2, 7.5]), yaw: -Math.PI / 2 }),
  tree: Object.freeze({ x: 13.2, z: 3.3, s: 0.55 }),
  sill: Object.freeze({ section: 'parlour-s-0', x: 5.7, y: 0.92, z: 11.78, yaw: 0, s: 0.75 }),
});

// The errand's finds (H7): hand-placed ground spots, four a place (three in the Old House), of which a walk shows at most two (an
// ornament in the Christmas window, a dreidel or a gelt coin in the Hanukkah window). Ground level, on open ground a cat reaches on
// foot from the spawn with no skill, none within 15 m of the spawn, none on a collider, collectible, golden mouse or found-outfit
// spot of its place, and well clear of the decor (test/holidayfinds.test.js proves each against the built place).
export const HOLIDAY_FIND_SPOTS = Object.freeze({
  neighborhood: Object.freeze([[-7, 3], [20, 22], [-20, 12], [-14, -38]]),
  park: Object.freeze([[8, 22], [-18, 26], [-5.5, 12], [16, -16]]),
  farm: Object.freeze([[-9, 14], [10, 14], [-3, -4], [9, -18]]),
  market: Object.freeze([[5, -3], [9, 3], [-15, 5], [3, -13]]),
  house: Object.freeze([[11.5, -6], [7, -6], [12.5, -3.5]]), // the kitchen, on the ground level
});

// Snowville (H8). Cabins: [id, x, z, yaw, w, d, h, dy] with dy the snow's height at the door (rounded), so a wall piece does not
// float or sink. A cabin's door is local +z; its two front windows sit at local x +-0.32 w, y 0.55 h, on the front wall at z d/2.
// The village square is flat ground (y 0), so the tree needs no height. The notice board stands at (-9.5, 11) turned 0.5.
export const SNOWVILLE = Object.freeze({
  cabins: Object.freeze([
    Object.freeze(['baker', 11, 1, -1.272, 6, 4.6, 2.7, 0.04]),
    Object.freeze(['west1', -16, 14, 1.893, 5, 4, 2.5, 0]),
    Object.freeze(['west2', -17, 3, 1.344, 5, 4, 2.5, 0]),
    Object.freeze(['east1', 9, 15, -1.92, 5, 4, 2.5, -0.02]),
    Object.freeze(['north1', -10, -5, 0.588, 5.4, 4, 2.6, -0.02]),
    Object.freeze(['gate1', -22, 21, 1.326, 4.6, 4, 2.4, 0.18]),
    Object.freeze(['gate2', 17, 24, -1.272, 4.6, 4, 2.4, -0.08]),
  ]),
  menorahCabin: 'baker', // on the right window's sill (local +x), which the snow already caps
  tree: Object.freeze({ x: 0.5, z: 13, s: 1.5 }),
  board: Object.freeze({ x: -9.5, z: 11, yaw: 0.5, y: 2.42, half: 1.1 }), // a string just above the board's snow cap (WINTER_STRINGS.snowville)
});

// WINTER LIGHTS STRINGS: the steady strings of lights drawn in an area whenever the Winter Lights window is open (1 Dec to 6 Jan) and
// Settings is not Off, whatever holiday is chosen. One entry per area id; an area with an empty list draws none. The decor chunk
// (holidaydecor.js) reads this table, wire and bulbs, and lights the bulbs in thirds as the child earns sparks there.
//
// FORMAT: each string is { points: [[x, y, z], ...], n?, sag? }.
//   * Units are metres in the AREA's own world frame, the same x, y, z the area's plan and colliders use (x east, z south, y up from
//     the area's ground; a place with no flat ground, such as the Reef or the Moon, uses the surface the thing sits on).
//   * `points` is a polyline of at least two points. Each point is where the WIRE is, not the bulb: the bulbs hang 0.06 m below the wire
//     and are 0.2 m across, so keep the wire at least 0.3 m off any surface it runs along and off the ground.
//   * Height convention: y is the wire's height at that point's anchor. Give the real height of the thing the string is hung on
//     (an eave, an awning's front edge, a fence top, a post top, a rail), never a guessed round number; between two points the wire
//     sags `sag` metres in the middle (default 0.12; use 0.25 to 0.4 on a span over 4 m).
//   * `n` is the bulbs in each gap between two points (default: about one a metre; the first and last point carry no bulb). The low
//     quality rungs draw half as many.
//   * Choose anchors on real structures a cat can see from the path: eaves and rakes, awning edges, fence and post tops, rails, the
//     tops of lamp posts. Keep each point inside the area's bounds, off the spawn and clear of every collider's top. No string needs a
//     collider and none is reachable to climb: they are look-only. Two to five strings a place are plenty (the draw is one mesh whatever
//     the number; a place with no decor of its own pays one extra draw, the six decor places pay none).
//   * Water and space places: hang them as lanterns or glowing buoys strung on what is there (a rail, a mast, a pole).
export const WINTER_STRINGS = Object.freeze({
  // both rakes of the two front gables near the spawn (the bargeboards at z 32.36, eaves 2.74 up to the ridge 4.98)
  neighborhood: Object.freeze([
    { points: [[-14.78, 2.74, 32.36], [-12, 4.98, 32.36]], n: 8 },
    { points: [[-9.22, 2.74, 32.36], [-12, 4.98, 32.36]], n: 8 },
    { points: [[9.22, 2.74, 32.36], [12, 4.98, 32.36]], n: 8 },
    { points: [[14.78, 2.74, 32.36], [12, 4.98, 32.36]], n: 8 },
  ]),
  // the billboard's two post tops (3.2 high, 3.4 apart), and the nearest lamp post's top out to its left post
  park: Object.freeze([
    { points: [[4.44, 3.3, 37.31], [7.42, 3.3, 38.94]], sag: 0.3 },
    { points: [[2.1, 3.0, 40], [4.44, 3.3, 37.31]], sag: 0.15 },
  ]),
  // the barn's front gable rakes (eaves 4.2 up to the ridge 6.8, big doors at z -10.5) and the farmhouse's front gable
  farm: Object.freeze([
    { points: [[-6.05, 4.25, -10.35], [0, 6.8, -10.35]], n: 8 },
    { points: [[6.05, 4.25, -10.35], [0, 6.8, -10.35]], n: 8 },
    { points: [[-17.64, 2.74, 10.8], [-17.64, 4.98, 8], [-17.64, 2.74, 5.2]], n: 6 },
  ]),
  // the awning's front edge of the baker's, the cheese and the fruit stalls (2.2 m at the ends, a little lower in the middle)
  market: Object.freeze([
    { points: [[-7.54, 2.2, -8.34], [-6.17, 2.2, -9.25], [-4.8, 2.2, -10.17]], n: 3, sag: 0.08 },
    { points: [[5.02, 2.2, -10.14], [6.22, 2.2, -9.34], [7.43, 2.2, -8.53]], n: 3, sag: 0.08 },
    { points: [[-1.65, 2.2, -15.6], [0, 2.2, -15.6], [1.65, 2.2, -15.6]], n: 3, sag: 0.08 },
  ]),
  // the parlour's east wall, above the fireplace's mantel (1.3 high) and a long swag across the room's end
  house: Object.freeze([
    { points: [[13.6, 1.75, 5.9], [13.6, 1.75, 8.1]], sag: 0.15 },
    { points: [[13.6, 2.15, 4.4], [13.6, 2.15, 9.6]], sag: 0.35 },
  ]),
  // along the notice board, just above its snow cap
  snowville: Object.freeze([
    { points: [[-10.36, 2.42, 11.72], [-8.43, 2.42, 10.67]], n: 7, sag: 0.14 },
  ]),
  lighthouse: Object.freeze([]),
  greenhouse: Object.freeze([]),
  moon: Object.freeze([]),
  reef: Object.freeze([]),
  crystal: Object.freeze([]),
  treehouse: Object.freeze([]),
  jungle: Object.freeze([]),
  seaside: Object.freeze([]),
  den: Object.freeze([]),
  docks: Object.freeze([]),
  woods: Object.freeze([]),
  river: Object.freeze([]),
  moor: Object.freeze([]),
  pines: Object.freeze([]),
  gorge: Object.freeze([]),
  fair: Object.freeze([]),
  roofs: Object.freeze([]),
});

// The palette of string `i` of an area's list: its own `palette`, else alternating by position (the first warm, the second bluewhite...).
export const PALETTES = Object.freeze(['warm', 'bluewhite']);
export const paletteOf = (/** @type {{ palette?: string }} */ str, /** @type {number} */ i) => str.palette ?? PALETTES[i % 2];

// TREE LIGHTS (lights-trees): a spiral of Winter Lights bulbs round the crown of a few background trees in an area, by name `TREE_LIGHTS`
// (a table beside WINTER_STRINGS, so the strings' table is not touched). One entry per area id, each tree
// { x, z, base, height, crownR, palette?, cone?, n? } in the area's own world frame (metres, y up from the ground the tree stands on):
//   * x, z       the trunk's foot, read off the built scene (scenery tree groups) or the area's plan (pines, firs, jungle trees, greenhouse spots);
//   * base       the crown's lowest height (where the first bulb of the spiral sits, a little above it), `height` the crown's height
//                from there (the spiral climbs to near the top), `crownR` its widest radius;
//   * cone       a conifer: the spiral narrows to the tip (pines, firs); otherwise it follows an ellipsoid;
//   * n          the bulbs, 25 to 40 (default by crown size); a tight triangle row sets 25 (the Woods)
//   * palette    'warm' or 'bluewhite'; without one the trees alternate warm, bluewhite... down the list (test/holidaytrees.test.js).
// Three to five trees an area, near the spawn, a path or a clearing where a child walking sees them, and never a Christmas decor tree (those
// have their own lights). The bulbs are the strings' bulb (one 8-triangle octahedron each), 25 to 40 a tree, half on the low rungs, and they
// are split over the place's three lit thirds from the low crown to the top, in the place's one glow mesh.
// An area without a row has no suitable tree (TREE_LIGHTS_NONE says why).
export const TREE_LIGHTS = Object.freeze({
  neighborhood: Object.freeze([
    { x: 6, z: 40, base: 1.25, height: 2.25, crownR: 1.73 },
    { x: -20, z: 22, base: 1.25, height: 2.25, crownR: 1.89 },
    { x: -32, z: 38, base: 1.38, height: 2.52, crownR: 1.92 },
  ]),
  park: Object.freeze([
    { x: -6, z: 34, base: 1.92, height: 2.88, crownR: 1.79 },
    { x: 12, z: 36, base: 2, height: 3.2, crownR: 1.32 },
    { x: 4.5, z: 27.3, base: 1.51, height: 2.79, crownR: 2.13 },
    { x: -24, z: 30, base: 2.12, height: 3.68, crownR: 3.12 },
    { x: 24, z: 24, base: 1.92, height: 2.88, crownR: 1.73 },
  ]),
  farm: Object.freeze([
    { x: 9, z: 38, base: 1.16, height: 2.44, crownR: 1.39 },
    { x: -17, z: 41, base: 1.46, height: 3.24, crownR: 1.89 },
    { x: 22, z: 38, base: 1.16, height: 2.44, crownR: 1.27 },
    { x: 9, z: 24, base: 1.26, height: 2.24, crownR: 1.3 },
    { x: 22, z: 24, base: 1.26, height: 2.24, crownR: 1.45 },
  ]),
  fair: Object.freeze([
    { x: -13, z: 42, base: 1.46, height: 3.24, crownR: 1.73 },
    { x: 22, z: 41.5, base: 1.44, height: 3.56, crownR: 2.12 },
    { x: 34, z: 36.5, base: 1.6, height: 3.4, crownR: 2.41 },
  ]),
  woods: Object.freeze([
    { x: 34.1, z: 20.4, base: 1.58, height: 2.72, crownR: 1.77, n: 25 },
    { x: 41.4, z: 26.9, base: 2.08, height: 5.02, crownR: 1.73, n: 25 },
    { x: 32.1, z: 2.6, base: 1.36, height: 3.34, crownR: 1.05, n: 25 },
  ]),
  river: Object.freeze([
    { x: 47, z: 33.5, base: 1.51, height: 2.69, crownR: 1.65 },
    { x: 35.1, z: 44.6, base: 1.33, height: 2.67, crownR: 1.75 },
    { x: 36, z: 33.3, base: 1.6, height: 4, crownR: 1.28 },
    { x: 25.3, z: 48, base: 1.66, height: 3.04, crownR: 1.11 },
    { x: 36, z: 17.6, base: 1.1, height: 3.2, crownR: 0.89 },
  ]),
  moor: Object.freeze([
    { x: -2, z: 38, base: 2.15, height: 4.15, crownR: 3.15 },
    { x: 7.9, z: 10.7, base: 1.25, height: 2.25, crownR: 1.89 },
    { x: 19, z: -32.6, base: 1.19, height: 2.11, crownR: 1.58 },
    { x: 34, z: -41.6, base: 1.08, height: 2.82, crownR: 0.81 },
    { x: -31.2, z: -7.2, base: 1.37, height: 2.33, crownR: 1.97 },
  ]),
  pines: Object.freeze([
    { x: -33.2, z: 47.6, base: 2.16, height: 4.98, crownR: 1.99, cone: true },
    { x: -25.55, z: 20.71, base: 2.17, height: 5.01, crownR: 2, cone: true },
    { x: -16.2, z: 15.24, base: 1.65, height: 3.81, crownR: 1.52, cone: true },
    { x: -25.89, z: 11.78, base: 2.08, height: 4.8, crownR: 1.92, cone: true },
    { x: -12.24, z: 6.2, base: 1.61, height: 3.72, crownR: 1.49, cone: true },
  ]),
  jungle: Object.freeze([
    { x: 13.65, z: 34.86, base: 7.28, height: 5.58, crownR: 3.23 },
    { x: -14.15, z: 35.4, base: 6.15, height: 5.57, crownR: 3.22 },
    { x: 25.71, z: 26.27, base: 4.88, height: 4.17, crownR: 2.41 },
    { x: 36.09, z: 31.64, base: 5.8, height: 4.45, crownR: 2.58 },
    { x: 24.81, z: 4.48, base: 6.35, height: 4.88, crownR: 2.82 },
  ]),
  greenhouse: Object.freeze([
    { x: -20, z: 34, base: 2.35, height: 2.64, crownR: 1.39 },
    { x: 35, z: 29.5, base: 2.78, height: 3.12, crownR: 1.64 },
    { x: -36, z: 32.5, base: 3, height: 3.36, crownR: 1.76 },
    { x: -34.5, z: 12.5, base: 3.85, height: 4.32, crownR: 2.27 },
    { x: 36.5, z: 12, base: 2.57, height: 2.88, crownR: 1.51 },
  ]),
});
export const TREE_LIGHTS_NONE = Object.freeze({
  seaside: 'no trees on the strand: dunes, grass and a beach only',
  docks: 'no tree in the district (docks.js: not a tree or a fence), only quays and crates',
  market: 'a paved square: its one tree is the Christmas decor tree, which has its own lights',
  lighthouse: 'a bare headland and cove: no tree on it',
  moon: 'the lunar surface: no trees',
  reef: 'under the sea: coral, no trees',
  crystal: 'a cave: crystal formations, no trees',
  roofs: 'rooftops over a street: no tree anywhere',
  den: 'a room: its two oaks stand outside the walk (z -18, the room is 16 m square)',
  house: 'indoors: a wonder tree in the nursery only, and the Christmas decor tree has its own lights',
  snowville: 'no room: with its decor the village is 49,291 triangles against the row\'s 48,300 (holidaydecor.test.js), and even three trees would pass it',
  gorge: 'no room: the Gorge is 69,542 triangles built against its 70,000 row, so two trees at most',
  treehouse: 'the one big old tree crowns at 15 m and over (the canopy overhead) and the forest rim stands outside the walk: no crown at a walking child\'s eye',
});

// THE FAIRGROUND'S RIDES (lights-trees): where the Winter Lights bulbs go on the rides (src/world/holidaytrees.js draws them). Copied from
// fairrides.js (FERRIS, MGR, HELTER) and fair.js (HELTER_AT, HELTER_YAW) so this chunk never imports the Fairground; a test holds them equal.
export const FAIR_RIDES = Object.freeze({
  wheel: Object.freeze({ R: 6.3, half: 0.9 }), // the Ferris wheel's rim radius and half its width; its bulbs ride the turning group
  merryGoRound: Object.freeze({ canopyR: 5.0, canopyY: 3.7 }), // the canopy's scalloped edge, on the turning group
  helter: Object.freeze({ x: -33, z: -33, yaw: Math.PI / 4, baseR: 2.2, topR: 1.45, towerH: 7.0, doorA: Math.PI / 2, doorHalf: 0.34, doorH: 1.7 }),
});

// MORE MENORAHS, DREIDELS AND TABLES, in the places that have a bench, a table or a sill (lights-judaica). One entry per area id, and each
// kind is optional. A spot is { x, z, yaw, lx, ly, lz, s }: the furniture's (or wall's) own frame at (x, z) turned by yaw (a local point lands
// like builder.bench does, (lx cos + lz sin, -lx sin + lz cos)), the local offset lx and lz on it, `ly` the surface's height, `s` the scale.
//   menorahs: Hanukkah window only, the candles by nightOf, like every menorah (never task-gated).
//   dreidels: a small cluster (two dreidels and a stack of gelt) over the whole Winter Lights window; `sp` is its spread in metres.
//   tables:   a small table the decor draws itself where the area has none ({ x, y, z, yaw, w, d, h }: y is the floor under it).
// Benches: builder.bench (seat top 0.54, 1.6 wide, local +z the front). The Fairground's picnic tables (top 0.75, fairparts PICNIC),
// the potting bench (top 0.85), the keeper's cottage window (cottage frame, sill top 7.1 on its south wall), the Old House's parlour side table
// (top 0.62). test/holidayjudaica.test.js holds the lighthouse and the table spots to the area plans.
export const HOLIDAY_EXTRAS = Object.freeze({
  lighthouse: Object.freeze({ menorahs: Object.freeze([{ x: -33, z: -7, yaw: 0, lx: -0.4, ly: 7.1, lz: 2.6, s: 0.85 }]) }),
  treehouse: Object.freeze({
    tables: Object.freeze([{ x: -11.7, y: 1.4, z: 10.6, yaw: 0, w: 1.3, d: 0.6, h: 0.6 }]),
    menorahs: Object.freeze([{ x: -11.7, z: 10.6, yaw: 0, lx: -0.33, ly: 2.0, lz: 0, s: 0.7 }]),
    dreidels: Object.freeze([{ x: -11.7, z: 10.6, yaw: 0, lx: 0.3, ly: 2.0, lz: 0, s: 1, sp: 0.4 }]),
  }),
  seaside: Object.freeze({
    menorahs: Object.freeze([{ x: 18, z: -18, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 0.8 }]),
    dreidels: Object.freeze([{ x: 18, z: 14, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]),
  }),
  docks: Object.freeze({
    menorahs: Object.freeze([{ x: -2.4, z: 8.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 0.8 }]),
    dreidels: Object.freeze([{ x: 2.4, z: -8.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]),
  }),
  greenhouse: Object.freeze({ menorahs: Object.freeze([{ x: 22, z: 14, yaw: 0, lx: -1, ly: 0.85, lz: 0, s: 0.7 }]) }),
  fair: Object.freeze({
    menorahs: Object.freeze([{ x: -20.5, z: 25, yaw: 1.1, lx: 0, ly: 0.75, lz: 0, s: 0.8 }]),
    dreidels: Object.freeze([{ x: -21, z: 14.5, yaw: 0, lx: 0, ly: 0.75, lz: 0, s: 1.3, sp: 0.8 }]),
  }),
  park: Object.freeze({ dreidels: Object.freeze([{ x: -4, z: 14, yaw: 0.7, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]) }),
  farm: Object.freeze({ dreidels: Object.freeze([{ x: -16, z: 3.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]) }),
  house: Object.freeze({ dreidels: Object.freeze([{ x: 10.5, z: 7.0, yaw: 0, lx: 0, ly: 0.62, lz: 0.1, s: 1, sp: 0.3 }]) }),
});
