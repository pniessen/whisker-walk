// =============================================================================
// The Pine Highlands, as data. Pure: no THREE, nothing drawn here (the log, the
// hollow and the floor are drawn by gorgelog.js).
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
//   * THE FALLEN PINE: a giant pine, torn up by its roots on the Highlands'
//     edge, lying across the gorge to the clifftop (12 m down to 9 m: 1 in 8.3).
//     Its deck is 1.2 m wide with a bark ridge (a lip, 0.4 m wide, 0.35 m up)
//     down each side, so it is a wall both ways, like every edge in the Gorge:
//     a gentle mistake on the log stops at the ridge, and nothing can be fallen
//     off (there are no falls in the Gorge: every drop is a wall, ground.js R2).
//
// The log lies OVER the floor, and the floor must stay open under it, so its
// strips are three floors in plan (deck, rails, and an `under` floor at 0). The
// Gorge's ground is stacked (gorgeshape.js gorgeGround; ground.js `stack`): she
// walks the highest floor no more than 0.45 m over her feet, so the floor under
// the log is hers when she is on the floor and the deck is hers when she is on
// it.
//
// Every record is built from the shape helpers of gorgeshape.js, handed in
// (this module is imported by gorgeshape.js and so cannot import it back).
// =============================================================================

// The log's lie: the deck's centreline z, its ends, and its width.
export const LOG = Object.freeze({ z: -26, x0: -23, x1: 2.4, yWest: 9, yEast: 12, width: 1.2, rail: 0.4, railLift: 0.35 });
export const logY = (x) => LOG.yWest + ((x - LOG.x0) / (LOG.x1 - LOG.x0)) * (LOG.yEast - LOG.yWest);

// The bark ridges (the rails) start 2 m onto the Highlands, where the trunk first stands a hand's breadth over the rock.
export const RAIL_X0 = -21;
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
    rect(EAST, -18, LOG.z - 1, LOG.z + 1, Y, 'logSeat'), // the rim's rock the log lies over, between the rims
  ];

  // ---- the rims: the scramble's east side, the Narrows' edge, the gorge's edge (open where the log lies), the den's block ----
  const lips = [
    lip(-37.5, -37, z5, SOUTH, 'rimScr'),
    lip(-37.5, -18, SOUTH, SOUTH + 0.5, 'rimNarrows'),
    lip(EAST, -18, NORTH, -35.75, 'rimEastN'),
    lip(EAST, -18, -29.5, LOG.z - 1, 'rimEastA'),
    lip(EAST, -18, LOG.z + 1, SOUTH, 'rimEastB'),
    lip(-22.5, -22.25, -35.75, -29.5, 'rimBlockW'),
    lip(-22.25, -18, -35.75, -35.5, 'rimBlockN'),
    lip(-22.25, -18, -29.75, -29.5, 'rimBlockS'),
  ];

  // ---- the clifftop's own lip, open where the log comes in ----
  const lipTop = [
    rect(2.0, 2.4, -40, LOG.z - 1, CLIFFTOP + LIP_H, 'lipTop', 'lip'),
    rect(2.0, 2.4, LOG.z + 1, -18, CLIFFTOP + LIP_H, 'lipTop2', 'lip'),
  ];

  // ---- the log: ground strips (the shapes the rock builder does not draw) ----
  const rail = (zc) => ({ x0: RAIL_X0, z0: zc, x1: LOG.x1, z1: zc, width: LOG.rail, y0: logY(RAIL_X0) + LOG.railLift, y1: LOG.yEast + LOG.railLift });
  const logStrips = [
    { x0: LOG.x0, z0: LOG.z, x1: LOG.x1, z1: LOG.z, width: LOG.width, y0: LOG.yWest, y1: LOG.yEast }, // the deck
    rail(LOG.z - (LOG.width + LOG.rail) / 2),
    rail(LOG.z + (LOG.width + LOG.rail) / 2),
    // the floor under the log (x -18 .. 2): a floor in its own right, so the stacked ground leaves it open to her below
    { x0: -18, z0: LOG.z, x1: 2, z1: LOG.z, width: LOG.width + 2 * LOG.rail, y0: 0, y1: 0 },
  ].map((s) => Object.freeze(s));
  // for the corner map
  const logBox = Object.freeze({ minX: LOG.x0, maxX: LOG.x1, minZ: LOG.z - 0.6, maxZ: LOG.z + 0.6, tone: 'ledge' });

  // ---- the places to be ----
  // The view point is on the gorge's edge beside the log's foot: the best look back at the clifftop and down the gorge.
  const HOLLOW = Object.freeze({ x: -31, z: -41.5, r: 2.3 });
  const scenics = [
    { id: 'highlands-view', x: -20.6, z: -21.5, label: 'the clifftop and the gorge, from the Pine Highlands' },
    { id: 'needle-bed', x: HOLLOW.x, z: HOLLOW.z, label: 'a quiet bed of pine needles' },
  ].map((s) => Object.freeze(s));

  // Nothing grows or stands on these (the pines keep 4 m off, a tor 3 m): the log's line over the floor
  // (a floor pine's collider under the deck would block the log).
  const keepClear = [];
  for (let x = -18; x <= 2.01; x += 2) keepClear.push([x, LOG.z]);

  return Object.freeze({
    scramble: Object.freeze(scramble), roam: Object.freeze(roam), lipTop: Object.freeze(lipTop),
    walks: Object.freeze([...scramble, ...roam]), rims: Object.freeze(lips),
    logStrips: Object.freeze(logStrips), logBox, scenics: Object.freeze(scenics), hollow: HOLLOW,
    keepClear: Object.freeze(keepClear.map(([x, z]) => Object.freeze({ x, z }))),
  });
}
