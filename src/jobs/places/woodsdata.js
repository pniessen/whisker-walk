// =============================================================================
// PLACE JOBS, THE WOODS: WHERE THINGS ARE (task 22). Plain numbers: no THREE, and nothing imported from src/world/ or the clan files (a lazy jobs chunk must
// not pull a world stage or a start-up module into itself). Every number copied from the Woods' own plan (the camp, the posts, the waters, the clan coats) is held
// equal to its source by test/jobswoods.test.js. x east, z south (north is -z); the Woods' core is x, z +-50, its south strip z 50..90 (bigger areas on).
// =============================================================================
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const ps = (/** @type {number[][]} */ ...a) => Object.freeze(a.map(([x, z]) => P(x, z)));

export const SPAWN = P(44, 12);
export const BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -50, maxZ: 90 });

// ---- the clans' own colours and coats (copied from clancast.js; the test holds them equal) ---------------------------------
export const MOOR_SCENT = 0x9a6aa8; // CLAN_COLOURS.moor: the rival's own colour, used for the strange scent
export const COATS = Object.freeze({
  mother: Object.freeze({ eyes: 'tabby', base: 0xa0703f, belly: 0xe0c49a, accent: 0x6d4622, scale: 1, stripes: true, headStripes: true }), // CLAN_COATS.woods[2]
  kitten: Object.freeze({ eyes: 'tabby', base: 0x8a6a45, belly: 0xd2b98e, accent: 0x5a4129, scale: 1, stripes: true, headStripes: true }), // CLAN_COATS.woods[0]
  warrior: Object.freeze({ eyes: 'tabby', base: 0x6b4f33, belly: 0xb99a72, accent: 0x3e2c1c, scale: 1, stripes: true }), // CLAN_COATS.woods[1]
  moor: Object.freeze({ eyes: 'tabby', base: 0xc8c4bc, belly: 0xeeeceb, accent: 0x9a968e, scale: 1 }), // CLAN_COATS.moor[0]
});

// ---- the water the lead keeps a kitten out of (copied from woods.js; the test holds them equal) ------------------------------
// Each rect is a footprint (minX, maxX, minZ, maxZ) and its decks (the log bridge, the stepping stones): a point is wet in a rect and not on a deck of it.
const rect = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => Object.freeze({ minX, maxX, minZ, maxZ });
export const LOG_BRIDGE = rect(-5.4, -3.6, -15.5, -7.5);
export const STEPPING_STONES = rect(16.5, 24.5, -29.75, -28.25);
export const WET = Object.freeze([
  Object.freeze({ ...rect(-120, 23, -14, -9), decks: Object.freeze([LOG_BRIDGE]) }), // river-west
  Object.freeze({ ...rect(18, 23, -120, -9), decks: Object.freeze([STEPPING_STONES]) }), // river-north
  Object.freeze({ ...rect(-120, -14, -120, -34), decks: Object.freeze([]) }), // the lake
]);
export const POND = Object.freeze({ x: -44, z: -6, r: 6 });
export const SPRING = Object.freeze({ x: -6.2, z: 77.6, r: 1.7 });
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
// Is (x, z) in water a kitten will not walk into?
/** @param {number} x @param {number} z */
export function wetAt(x, z) {
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r) return true;
  if (Math.hypot(x - SPRING.x, z - SPRING.z) < SPRING.r) return true;
  return WET.some((w) => inRect(w, x, z) && !w.decks.some((d) => inRect(d, x, z)));
}

// ---- W1: the lost kitten --------------------------------------------------------------------------------------------------
// The mother cat waits on the short path just west of the spawn (the camp is 60 m off and hidden by the river and the trees), calls, and walks to the
// trailhead where the faint trail leaves the long path at its bend (0, 44). The kitten sits in the sandy hollow, whose 0.72 m bank it cannot climb.
export const MOTHER_START = P(37, 8.75);
export const MOTHER_TRAIL = ps([37, 9], [10, 37], [2, 43.5]); // her walk to the trailhead (clear of every trunk by 0.9 m)
export const TRAILHEAD = P(0, 44);
export const MOTHER_WAIT = P(2, 43.5);
export const GAP_N = P(-13.8, 65.2); // the hollow's north gap, where the faint trail comes in
export const KITTEN_AT = P(-14.5, 70); // in the hollow (HOLLOW (-14, 71): sand rx 5, rz 4.2)
export const HOLLOW = P(-14, 71);
export const KITTEN_SIZE = 0.7; // drawn this big in the hollow and in her mouth (it was 0.62 / 0.6; test/kitsize.test.js holds job kittens near a player kitten, 0.706 at most)
export const MEET_PACE = 4.5; // m/s the mother runs to the log bridge: she is there before a cat walking (3.5 m/s) from the hollow
export const CAMP = P(2, -43); // DISCS.woods
export const MOTHER_CAMP = P(4.6, -41.4); // she waits in the camp's open ground, in sight of the way in from the south
export const KITTEN_HOME = P(3.6, -40.6);
export const CAMP_ROUTE = ps([-2, -7], [-4.5, -6], [-4.5, -18], [-2.5, -30], [2.5, -35], [4.6, -41.4]); // from the trailhead over the log bridge to the camp
// The log bridge's two ends: where the help ladder's trot heads when the straight line to the camp would cross the river (never into water).
export const LOG_VIA = ps([-4.5, -6], [-4.5, -18]);
// W1 as redesigned (the owner's playtest, 2026-12-06): the cat carries the kitten by the scruff, and its mother comes to meet her at the camp-side end of the log bridge
// and waits there calling under a tall column of light (the camp itself is hidden and 110 m from the hollow).
export const MEET = P(-4.5, -19);
export const MEET_R = 2.2; // handing the kitten over: she is within this of the mother
export const MEET_ROUTE = ps([-2, -7], [-4.5, -6], [-4.5, -19]); // the mother's walk to the meeting from the trailhead (the long first leg is straight, as her old run home was)
// A slender beam (about a third of the camp's old column width), 48 m tall (its top stands over the trees from every point of the way), brightest at the foot, brighter the farther off she is so it reads
// from the hollow, and gone within 15 m of Mom so the meeting is not under a wall of light.
export const MEET_SHAFT = Object.freeze({ x: MEET.x, z: MEET.z, scale: 1.4, height: 48, boost: 1.1, grad: 6, goneNear: 15, distBoost: 1.5 });
// The way a cat carries the kitten to her (the hollow's gap, the faint trail, the long path, the log bridge): the paw prints show it from wherever she strays to.
export const MEET_WAY = ps([-13.8, 65.2], [-12.6, 63.6], [-7.5, 59], [-2, 52], [2, 43.5], [-2, -7], [-4.5, -6], [-4.5, -19]);
const hyp = Math.hypot;
// The faint glowing prints that point her to the mother: { pts: [{ x, z, yaw }] at `every` m, the first `skip` m ahead of her, `ahead` m in all, remaining: metres of way left }.
// The way starts at her closest point on MEET_WAY (or at her, when she has strayed, so the prints lead back to it first). Pure.
export function wayPrints(/** @type {JobPoint} */ cat, way = MEET_WAY, { ahead = 9, every = 1.2, skip = 1.4 } = {}) {
  let best = { d: Infinity, i: 0, x: way[0].x, z: way[0].z };
  for (let i = 0; i + 1 < way.length; i++) {
    const a = way[i], b = way[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((cat.x - a.x) * dx + (cat.z - a.z) * dz) / l2));
    const x = a.x + dx * u, z = a.z + dz * u, d = hyp(cat.x - x, cat.z - z);
    if (d < best.d) best = { d, i, x, z };
  }
  /** @type {{ x: number, z: number }[]} */
  const line = [{ x: best.x, z: best.z }, ...way.slice(best.i + 1)];
  if (best.d > 1.5) line.unshift({ x: cat.x, z: cat.z });
  let remaining = 0;
  for (let i = 0; i + 1 < line.length; i++) remaining += hyp(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z);
  const pts = [];
  let walked = 0, next = skip;
  for (let i = 0; i + 1 < line.length && next <= skip + ahead; i++) {
    const a = line[i], b = line[i + 1], l = hyp(b.x - a.x, b.z - a.z);
    while (next - walked <= l && next <= skip + ahead) {
      const u = l ? (next - walked) / l : 0;
      pts.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
      next += every;
    }
    walked += l;
  }
  return { pts, remaining: remaining + best.d };
}
// The way a cat walks the kitten home (the faint trail, the long path, the log bridge, the paths to the camp): what a test (and the no-text driver) plays the lead step along.
// The mover does not read it: it follows whatever way she really walks.
export const LEAD_WAY = ps([-13.8, 65.2], [-12.6, 63.6], [-7.5, 59], [-2, 52], [2, 43.5], [-2, -7], [-4.5, -6], [-4.5, -18], [-2.5, -30], [2.5, -35]);

// ---- W2: border trouble -----------------------------------------------------------------------------------------------------
// A warrior stands on the north path (x 46, from the spawn straight north) sniffing the ground. Where she sniffed lies the strange scent: standing still there
// (or the sniff key) lays a trail in the Moor's colour to the end of the path's bend, where the Moor cat lurks inside the border. It slips out past post one.
export const WARRIOR_AT = P(46.6, -19.8);
export const SNIFF_AT = P(45.2, -21.4); // the scent lies here, at her paws
export const SNIFF_R = 1.5;
export const SCENT_TRAIL = ps([45.2, -21.4], [46, -27], [45, -31.5], [43.2, -35], [41.5, -36.5]);
export const SCENT_END = P(41.5, -36.5);
export const MOOR_CAT = P(40, -45); // the lurker (inside the Woods' bounds, 5 m from the north edge)
export const MOOR_TREES = Object.freeze([Object.freeze({ x: 36.44, z: -44.95, r: 0.56 }), Object.freeze({ x: 34.36, z: -38, r: 0.51 })]); // the trunks (real colliders) the sneak hides behind
export const MOOR_HIDES = Object.freeze([Object.freeze({ x: 36.44, z: -44.95, r: 0.8 }), Object.freeze({ x: 34.36, z: -38, r: 0.7 })]);
export const SNEAK_TO = P(37.6, -43.2);
export const SNEAK_RETRY = P(41.5, -37.2);
export const MOOR_YAWS = Object.freeze([Math.atan2(37.6 - 40, -43.2 + 45) + 0.1, Math.atan2(46 - 40, -52 + 45)]); // watching the trees she would creep through, then looking away over the border
export const POST_PATH = P(43.4, -47.5); // woods-moor-path (borderposts.js)
export const POST_RIVER = P(25.5, -47.5); // woods-moor-river
export const POST_ITEMS = ps([43.4, -45.5], [25.5, -45.5]); // where she stands to mark each (2 m inside, so the border-crossing prompt stays out of the way)
export const MOOR_EXIT = ps([42.4, -48.4], [44, -53], [45, -58]); // it slips out past the posts and away over the border
export const MARKS_WHERE = P(34.5, -45.5);
export const WARRIOR_BACK = P(41.8, -33.6); // the warrior follows the scent to the path's bend and waits there while she sneaks
export const WARRIOR_BORDER = P(34.5, -43.5); // and trots over to the border, between the two posts, when the stranger has gone

// ---- W3: hungry elders ------------------------------------------------------------------------------------------------------
// Two of the camp's old cats sit up and stare south, over the clearing, toward the brambles where the Woods' own mouse lives (the area's critter list: (-9, 25) to (-4, 30)).
export const BRAMBLES = P(-6.5, 27.5);
export const MOUSE_SPOTS = ps([-9, 25], [-4, 30], [-10, 31], [-3, 24]);
export const MOUSE_START = MOUSE_SPOTS[0];
export const HUNT_WHERE = Object.freeze({ x: -6.5, z: 27.5, r: 6 });
export const HUNT_RETRY = P(-3.5, 21.5);
export const FOOD_PILE = P(0.7270917878953826, -44.192104205649244); // campDressing(woods).kill, the fresh-kill pile beside the leader's rock
export const PILE_STAND = P(2.2, -43.6); // where she stands to put the mouse down
export const ELDER_SLOTS = Object.freeze([1, 10]); // the clan cast's elder slots (clancast.js CAST_RANKS); the cast shows the first on LOW and both on HIGH
export const ELDER_WALK = 1.4; // metres the elders walk toward the brambles when the job starts
export const ELDER_LOOK = BRAMBLES;
