// =============================================================================
// PLACE JOBS, THE OLD HOUSE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south, y the level's height (ground 0, upstairs 2.4, attic 4.2).
// Read with src/world/houseplan.js (rooms, stairs, HOUSE_KITTEN_HOME) and src/world/housealive.js (the old dog's rug), and test/jobshouse.test.js, which holds the numbers to the plan's
// own and walks every leg of Mochi's three ways. No step needs a skill: the main stair, the bedroom and the back stair are plain stairs.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const list = (/** @type {{ x: number, z: number }[]} */ ...pts) => Object.freeze(pts.map((p) => Object.freeze(p)));
const sided = (/** @type {readonly { x: number, z: number }[]} */ route, /** @type {number[]} */ sides) => Object.freeze(Object.assign([...route], { sides })); // a route with how far left of each point Mochi runs (0 where the way is tight)

export const SPAWN = P(0, 9.5); // the hall, facing the main stair
export const LEVEL_Y = Object.freeze({ ground: 0, upstairs: 2.4, attic: 4.2 });
// Mochi's circle in the hall (world/houseplan.js HOUSE_KITTEN_HOME): she is somewhere on it when the walk begins.
export const KITTEN_HOME = P(0, 7.5);

// STEP 1: she trots to the foot of the main stair and up it to the landing (where the stair meets the bedroom floor), and the squeak she heard is somewhere above.
export const STAIR_FOOT = P(0, 3.4);
export const LANDING = P(0.9, -7.6); // (a little off the stair's line, so the cat does not stand on her)
export const LANDING_WHERE = Object.freeze({ x: 0, z: -7.2, r: 1.8 });
export const ROUTE_STAIR = sided(list(P(0, 3.4), P(0.9, -7.6)), [0.6, 0]);
// When the job is noticed she trots to MEET_GAP metres in front of the cat, on the way to `to` (the stair foot), so the cat's own camera sees her mew there.
export const MEET_GAP = 1.6;
export function meetSpot(/** @type {{ x: number, z: number }} */ cat, /** @type {{ x: number, z: number }} */ to) {
  const dx = to.x - cat.x, dz = to.z - cat.z, d = Math.hypot(dx, dz);
  return d < MEET_GAP ? { x: to.x, z: to.z } : { x: cat.x + (dx / d) * MEET_GAP, z: cat.z + (dz / d) * MEET_GAP };
}

// STEP 2: across the bedroom and up the back stair to the attic (the old toys by the north wall); Mochi runs the way and waits there.
export const ATTIC_WHERE = Object.freeze({ x: -17, z: -13.4, y: LEVEL_Y.attic, r: 2 });
export const ATTIC_RETRY = P(-15.5, -11.7); // the attic end of the back stair
export const MOCHI_ATTIC = P(-15.6, -13.3); // where she sits and mews
export const ROUTE_UP = sided(list(P(-0.3, -8.4), P(-8, -10.5), P(-15.5, -11.75), P(-15.6, -13.3)), [0, 0.6, -0.4, 0]);
export const TOYS = P(-17.6, -14.75); // the old toys (the attic's 'toys' discovery, housethings.js)
export const MOUSE_AT = P(-17.2, -14.5); // the toy mouse among them

// STEP 4 and 5: the way back, down both stairs and through the hall and the parlour door to the rug, where Mochi lies by the old dog.
export const ROUTE_DOWN = sided(list(P(-15.5, -11.75), P(-14.25, -11.5), P(-3.75, -9.75), P(-0.75, -6.5), P(1.25, 4.25), P(3.75, 6.75), P(7.9, 8.6)), [0.6, 0.6, -0.4, -0.4, 0.6, 0.6, 0]);
export const MOCHI_REST = P(7.9, 8.6);
// The old dog sleeps on the parlour rug (world/housealive.js: DX 10.6, DZ 8.2, head to the east). The job's dog lies in the same spot, head to the west, toward the hall.
export const DOG_AT = P(10.6, 8.2);
export const DOG_YAW = Math.PI / 2; // the model faces -z; this faces it west (-x)
// His two looks: west along the rug (toward the hall door and Mochi) and north (head turned the other way, eyes shut). Both are the watcher's yaw: atan2(dx, dz).
export const DOG_YAWS = Object.freeze([-Math.PI / 2, Math.PI]);
export const SNEAK_WHERE = Object.freeze({ x: 7.9, z: 8.2, r: 0.7 });
export const SNEAK_RETRY = P(2.4, 8.2); // the hall's east side: out of his reach (7 m) while she is not stalking
export const DELIVER = Object.freeze({ x: 8, z: 8.5, r: 1.5 });
export const ROUTE_LEAD = Object.freeze({ far: 6, near: 3.5, speed: 2.3, side: 0.6, look: 0.8 }); // Mochi waits when the cat is further behind than far, and goes on within near
// Where Mochi runs for leg `i` of a route: the waypoint, a little to the left of her way (so she is not on the camera's line behind the cat). The last point is her own spot, exact.
export function routeTarget(/** @type {readonly import('../../types/jobs.js').JobPoint[] & { sides?: readonly number[] }} */ route, /** @type {number} */ i) {
  const p = route[i], side = route.sides?.[i] ?? ROUTE_LEAD.side;
  if (i === route.length - 1 || side === 0) return p;
  const a = i === 0 ? route[0] : route[i - 1], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
  const b = route[i + 1], ex = b.x - p.x, ez = b.z - p.z, e = Math.hypot(ex, ez);
  const ux = d > 1e-6 ? dx / d : ex / e, uz = d > 1e-6 ? dz / d : ez / e; // (the first point has no leg before it: the next one gives the way)
  return { x: p.x - uz * side, z: p.z + ux * side };
}

// ---- HOUSE-ROBIN: a robin is shut in upstairs and the cat leads it down to the hall window ----------------------------------------------------------------
// The robin begins on the landing (the top of the main stair), hops down the stair behind her and across the hall, and at the end hops to the hall window's sill and flies out. The hall's lamp table
// (HOUSE_LAMPS 'table' at -2.9, 10.6) stands under the window; it is no perch, so the last step is a floor reach beside it.
export const ROBIN_AT = P(0.9, -7.6); // the landing (LANDING above): the same spot, the robin's own name for it
export const ROBIN_LISTEN = Object.freeze({ x: 0, z: -1.4, r: 1.8 }); // up the stair's foot, where its chirp is heard and it is seen on the landing
export const ROBIN_LANDING = Object.freeze({ x: 0, z: -7.2, y: LEVEL_Y.upstairs, r: 1.8 });
export const ROBIN_HOME = P(-0.5, 7.0); // where the lead step is done: the hall, a little short of the window (she walks on past it to the table)
export const ROBIN_WAY = Object.freeze([P(0, 3), P(-3.3, 7)]); // a bot's way for the lead step: down the stair to the hall, then across it from the west (the generic no-text bot ends its lead by walking east of home)
export const ROBIN_TABLE = Object.freeze({ x: -2.2, z: 10.4, r: 1.3 });
export const ROBIN_RETRY = P(0, -4.2); // up the stair, a good way from the landing
export const ROBIN_SILL = Object.freeze({ x: -2, y: 0.95, z: 11.5 }); // the hall's west window (HOUSE_WINDOWS: south wall, x -2), its sill inside the glass
export const ROBIN_OUT = Object.freeze({ x: -2, y: 2.6, z: 14.5 }); // out over the lawn
export const ROBIN_LEAD = Object.freeze({ near: 2.2, far: 7, call: 12, speed: 1.9 });
export const ROBIN_ID = 'house-robin';

// ---- HOUSE-CHEESE: a mouse took the cheese down to the cellar and Mochi is too scared to go ---------------------------------------------------------------------
export const HOLE = P(4.6, -0.9); // the kitchen's mouse hole (housealive.js: x 4.24, z -0.9, the wall's face)
export const MOCHI_KITCHEN = P(6.5, 0.1); // by the lamp table (5.6, 0.4), where she hides
export const CHEESE_LISTEN = Object.freeze({ x: 6.5, z: 0.1, r: 0.9 }); // right up to Mochi, who calls her over; wholly in the kitchen: its south wall is at z 2
export const STAIR_TOP = P(13.4, -5); // where the cellar stair leaves the kitchen (HOUSE_STAIRS 'cellar': 14 to 20 at z -5)
export const CELLAR_FOOT = Object.freeze({ x: 21.4, z: -5, y: -1.8, r: 1.8 });
export const CELLAR_RETRY = P(13, -4.4); // the kitchen at the top of the stair
export const MOUSE_SPOTS = Object.freeze([P(27, -6.8), P(23, -2.6), P(27.8, -2.2), P(22.8, -7.2)]); // 6 m from the stair's foot, so she is not on it the moment she arrives; between the shelves, barrels, crates and mats of the cellar
export const MOUSE_RETRY = P(21.2, -4.6);
export const MOUSE_GONE = P(29.2, -9.4); // where it bolts to when she has caught it, and is gone
export const CELLAR_LAMPS = Object.freeze([P(21.6, -1.6), P(28.4, -8.4)]); // HOUSE_LAMPS 'cellar'
export const CHEESE_DELIVER = Object.freeze({ x: 6.7, z: 0.5, r: 1.6 });
export const CHEESE_ID = 'house-cheese';
export const MOUSE_SPEED = 3.2;
