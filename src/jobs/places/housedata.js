// =============================================================================
// PLACE JOBS, THE OLD HOUSE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south, y the level's height (ground 0, upstairs 2.4, attic 4.2).
// Read with src/world/houseplan.js (rooms, stairs, HOUSE_KITTEN_HOME) and src/world/housealive.js (the old dog's rug), and test/jobshouse.test.js, which holds the numbers to the plan's
// own and walks every leg of Mochi's three ways. No step needs a skill: the main stair, the bedroom and the back stair are plain stairs.
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });
const list = (...pts) => Object.freeze(pts.map((p) => Object.freeze(p)));
const sided = (route, sides) => Object.freeze(Object.assign([...route], { sides })); // a route with how far left of each point Mochi runs (0 where the way is tight)

export const SPAWN = P(0, 9.5); // the hall, facing the main stair
export const LEVEL_Y = Object.freeze({ ground: 0, upstairs: 2.4, attic: 4.2 });
// Mochi's circle in the hall (world/houseplan.js HOUSE_KITTEN_HOME): she is somewhere on it when the walk begins.
export const KITTEN_HOME = P(0, 7.5);

// STEP 1: she trots to the foot of the main stair and up it to the landing (where the stair meets the bedroom floor), and the squeak she heard is somewhere above.
export const STAIR_FOOT = P(0, 3.4);
export const LANDING = P(0.9, -7.6); // (a little off the stair's line, so the cat does not stand on her)
export const LANDING_WHERE = Object.freeze({ x: 0, z: -7.2, r: 1.8 });
export const ROUTE_STAIR = sided(list(P(0, 3.4), P(0.9, -7.6)), [0.6, 0]);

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
export function routeTarget(route, i) {
  const p = route[i], side = route.sides?.[i] ?? ROUTE_LEAD.side;
  if (i === route.length - 1 || side === 0) return p;
  const a = i === 0 ? route[0] : route[i - 1], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
  const b = route[i + 1], ex = b.x - p.x, ez = b.z - p.z, e = Math.hypot(ex, ez);
  const ux = d > 1e-6 ? dx / d : ex / e, uz = d > 1e-6 ? dz / d : ez / e; // (the first point has no leg before it: the next one gives the way)
  return { x: p.x - uz * side, z: p.z + ux * side };
}
