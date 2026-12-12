// =============================================================================
// The Pine Highlands, as data. Pure: no THREE, nothing drawn here (the bridge is
// drawn by gorgebridge.js, the hollow and the floor by gorgelog.js).
//
// The Highlands are the Gorge's west top (9 m, under the 12 m clifftop, so the
// view from the clifftop goes over them). They were drawn as rock with pines on
// it and nobody could stand there. Now there are two ways up:
//
//   * THE SCRAMBLE: a slot in the west rim's foot, 2.5 m wide, climbing from the
//     Narrows (a few paces from the spawn) in three rises of 1 in 2 with a rest
//     ledge between each, to the Highlands' north-west corner. Every rise is a
//     ground ramp the cat walks (it is the one strip over 1 in 3: the Gorge's
//     ground spec allows 1 in 2), so a small child on a thumb-stick gets up
//     with no hop to time.
//   * THE HANGING BRIDGE: planks on ropes from the Highlands' edge (9 m) to the
//     clifftop (12 m), 20 m across the gorge, sagging 0.7 m (nowhere steeper
//     than 1 in 3). The walked deck is 1.2 m wide with an unseen wall (0.4 m
//     wide, 0.35 m up) along each rope side, so it is a wall both ways, like
//     every edge in the Gorge: a gentle mistake stops at the ropes, and nothing
//     can be fallen off (there are no falls in the Gorge: every drop is a wall,
//     ground.js R2). It sways as she walks (gorgebridge.js): only the drawing
//     moves, the floor stays put.
//
// The bridge hangs OVER the floor, and the floor must stay open under it, so its
// strips are three floors in plan (deck, sides, and an `under` floor at 0). The
// Gorge's ground is stacked (gorgeshape.js gorgeGround; ground.js `stack`): she
// walks the highest floor no more than 0.45 m over her feet, so the floor under
// the bridge is hers when she is on the floor and the deck is hers when she is
// on it.
//
// Every record is built from the shape helpers of gorgeshape.js, handed in
// (this module is imported by gorgeshape.js and so cannot import it back).
// =============================================================================

// The bridge's lie: the deck's centreline z, its two anchors, its sag and the walked width.
export const BRIDGE = Object.freeze({ z: -26, x0: -18, x1: 2, yWest: 9, yEast: 12, sag: 0.7, segments: 10, width: 1.2, rail: 0.4, railLift: 0.35, landing: 0.4 });
const SPAN = BRIDGE.x1 - BRIDGE.x0;
// The sag is a parabola walked as straight lengths (the ground's strips are straight): these are their ends.
export const BRIDGE_NODES = Object.freeze(Array.from({ length: BRIDGE.segments + 1 }, (_, i) => {
  const u = i / BRIDGE.segments;
  return Object.freeze({ x: BRIDGE.x0 + u * SPAN, y: BRIDGE.yWest + u * (BRIDGE.yEast - BRIDGE.yWest) - 4 * BRIDGE.sag * u * (1 - u) });
}));
// The deck's height at x: the height the ground gives and the planks are drawn at (level past either end).
export const bridgeY = (/** @type {number} */ x) => {
  const at = Math.min(Math.max((x - BRIDGE.x0) / SPAN, 0), 1) * BRIDGE.segments;
  const i = Math.min(Math.floor(at), BRIDGE.segments - 1);
  return BRIDGE_NODES[i].y + (BRIDGE_NODES[i + 1].y - BRIDGE_NODES[i].y) * (at - i);
};
// The planks, west to east: four to a straight length, so none bends, with a small gap between each pair.
export const PLANKS = Object.freeze(Array.from({ length: SPAN * 2 }, (_, i) => Object.freeze({ x: BRIDGE.x0 + 0.25 + i * 0.5, len: 0.42 })));

// The scramble is a scramble: three rises of 3 m at 1 in 2 (the cat's step rule allows far steeper), not a path's 1 in 3.
export const SCRAMBLE_GRADE = 0.5;

export function highlandsRecords({ rect, rampZ, WEST_TOP, CLIFFTOP, LIP_H }) {
  const Y = WEST_TOP;
  const L = Y + LIP_H;
  // The Highlands' lips are rock MASSES 0.35 m over the Highlands (a wall both ways, as a lip is), not 'lip' shapes: the rock
  // builder dresses every lip with a stone every metre or so, and its caps (test/builder.test.js) have no room for that.
  const lip = (minX, maxX, minZ, maxZ, tag) => rect(minX, maxX, minZ, maxZ, L, tag, 'rock');

  // ---- the scramble: x -40 .. -37.5 against the 20 m west rim, z -16 (the Narrows) to -37 ----
  const SX0 = -40;
  const SX1 = -37.5;
  const run = 3 / SCRAMBLE_GRADE; // 6 m for each 3 m of rise
  const rest = 1.5;
  const z1 = -16 - run; // -22
  const z2 = z1 - rest; // -23.5
  const z3 = z2 - run; // -29.5
  const z4 = z3 - rest; // -31
  const z5 = z4 - run; // -37
  const scramble = [
    rampZ(SX0, SX1, -16, 0, z1, 3, 'scrR1'),
    rect(SX0, SX1, z2, z1, 3, 'scrRest1'),
    rampZ(SX0, SX1, z2, 3, z3, 6, 'scrR2'),
    rect(SX0, SX1, z4, z3, 6, 'scrRest2'),
    rampZ(SX0, SX1, z4, 6, z5, Y, 'scrR3'),
  ];

  // ---- the Highlands: the north mass, z -50.5 (the map's edge is -50) to -16.75, x -40 to -18.5, but for a block round
  // the den under its east edge (denW2, x -20.6..-18, z -34..-31.4), which stays rock, shut by three rims ----
  const NORTH = -50.5;
  const SOUTH = -16.75;
  const EAST = -18.5;
  const roam = [
    rect(-40, -37, NORTH, z5, Y, 'highlandsNW'), // the scramble's top
    rect(-37, -22.5, NORTH, SOUTH, Y, 'highlands'),
    rect(-22.5, EAST, NORTH, -35.75, Y, 'highlandsEN'),
    rect(-22.5, EAST, -29.5, SOUTH, Y, 'highlandsES'),
    rect(EAST, -18, BRIDGE.z - 1, BRIDGE.z + 1, Y, 'bridgeSeat'), // the rim's rock the bridge starts from, between the rims
  ];

  // ---- the rims: the scramble's east side, the Narrows' edge, the gorge's edge (open where the bridge starts), the den's block ----
  const lips = [
    lip(-37.5, -37, z5, SOUTH, 'rimScr'),
    lip(-37.5, -18, SOUTH, SOUTH + 0.5, 'rimNarrows'),
    lip(EAST, -18, NORTH, -35.75, 'rimEastN'),
    lip(EAST, -18, -29.5, BRIDGE.z - 1, 'rimEastA'),
    lip(EAST, -18, BRIDGE.z + 1, SOUTH, 'rimEastB'),
    lip(-22.5, -22.25, -35.75, -29.5, 'rimBlockW'),
    lip(-22.25, -18, -35.75, -35.5, 'rimBlockN'),
    lip(-22.25, -18, -29.75, -29.5, 'rimBlockS'),
  ];

  // ---- the clifftop's own lip, open where the bridge comes in ----
  const lipTop = [
    rect(2.0, 2.4, -40, BRIDGE.z - 1, CLIFFTOP + LIP_H, 'lipTop', 'lip'),
    rect(2.0, 2.4, BRIDGE.z + 1, -18, CLIFFTOP + LIP_H, 'lipTop2', 'lip'),
  ];

  // ---- the bridge: ground strips (the shapes the rock builder does not draw) ----
  const ends = [...BRIDGE_NODES, { x: BRIDGE.x1 + BRIDGE.landing, y: BRIDGE.yEast }]; // a level step through the clifftop lip's gap
  const along = (/** @type {number} */ zc, /** @type {number} */ width, /** @type {number} */ lift) => ends.slice(1).map((b, i) => ({ x0: ends[i].x, z0: zc, x1: b.x, z1: zc, width, y0: ends[i].y + lift, y1: b.y + lift }));
  const side = (BRIDGE.width + BRIDGE.rail) / 2;
  const bridgeStrips = [
    ...along(BRIDGE.z, BRIDGE.width, 0), // the deck
    ...along(BRIDGE.z - side, BRIDGE.rail, BRIDGE.railLift),
    ...along(BRIDGE.z + side, BRIDGE.rail, BRIDGE.railLift),
    // the floor under the bridge: a floor in its own right, so the stacked ground leaves it open to her below
    { x0: BRIDGE.x0, z0: BRIDGE.z, x1: BRIDGE.x1, z1: BRIDGE.z, width: BRIDGE.width + 2 * BRIDGE.rail, y0: 0, y1: 0 },
  ].map((s) => Object.freeze(s));
  // for the corner map
  const bridgeBox = Object.freeze({ minX: BRIDGE.x0, maxX: BRIDGE.x1, minZ: BRIDGE.z - 0.6, maxZ: BRIDGE.z + 0.6, tone: 'ledge' });

  // ---- the places to be ----
  // The view point is on the gorge's edge beside the bridge's end: the best look back at the clifftop and down the gorge.
  const HOLLOW = Object.freeze({ x: -31, z: -41.5, r: 2.3 });
  const scenics = [
    { id: 'highlands-view', x: -20.6, z: -21.5, label: 'the clifftop and the gorge, from the Pine Highlands' },
    { id: 'needle-bed', x: HOLLOW.x, z: HOLLOW.z, label: 'a quiet bed of pine needles' },
  ].map((s) => Object.freeze(s));

  // Nothing grows or stands on these (the pines keep 4 m off, a tor 3 m): the bridge's line over the floor
  // (a floor pine under the deck would stand in the way).
  const keepClear = [];
  for (let x = -18; x <= 2.01; x += 2) keepClear.push([x, BRIDGE.z]);

  return Object.freeze({
    scramble: Object.freeze(scramble), roam: Object.freeze(roam), lipTop: Object.freeze(lipTop),
    walks: Object.freeze([...scramble, ...roam]), rims: Object.freeze(lips),
    bridgeStrips: Object.freeze(bridgeStrips), bridgeBox, scenics: Object.freeze(scenics), hollow: HOLLOW,
    keepClear: Object.freeze(keepClear.map(([x, z]) => Object.freeze({ x, z }))),
  });
}
