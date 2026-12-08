// =============================================================================
// PLACE JOBS, SNOWVILLE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z; y is the world's own height (the snow is flat on the lane and the court).
// Read with src/world/snowvilleplan.js (the spawn court, the arch, the lamp posts, the brazier), src/world/snowvillecritters.js (the robin's lamps and the fox's place) and test/jobssnowville.test.js, which holds
// every number here equal to the world's own and walks every point on foot. NO new static geometry: the baker is a person of the job's own, the robin and the fox are the world's own (driven through jobFlags).
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(0, 30); // the gate court, facing north up the lane through the return arch
export const ARCH = Object.freeze({ x: 0, z: 26.5, w: 4.4 });

// THE BAKER stands by the return arch's west pillar, an empty tray in his hands, in plain view of the spawn (the arch's door of light hides what is straight behind it, so he is to the side). The first lamp is a few steps from him.
export const BAKER_AT = P(-4.0, 25.4);
export const BAKER_SCALE = 1.5;
export const TRAY_AT = Object.freeze({ y: 0.98, z: -0.34 }); // the empty tray, in his hands (his own frame, before the scale: a person faces -z)

// THE ROBIN (the world's own, on the lamp posts: snowvillecritters.js ROBIN) hops lamp to lamp: up the lane and back, then over the arch to the court's lamp by the brazier, pausing on each, waiting when she falls behind.
export const LAMP_TOP = 3.22; // the robin's perch over the snow (ROBIN.top)
export const LAMP_POSTS = Object.freeze([P(-3, 23), P(-3.5, 14), P(3, 20), P(-4.5, 31)]); // the world's lamps 0, 2, 1 and 6, in the order the robin takes them
/** @type {readonly { x: number, z: number, stop?: number }[]} */
export const ROBIN_PATH = Object.freeze(LAMP_POSTS.map((p, i) => Object.freeze(i > 0 && i < LAMP_POSTS.length - 1 ? { x: p.x, z: p.z, stop: 1 } : { x: p.x, z: p.z })));
export const ROBIN_START = LAMP_POSTS[0];
export const ROBIN_END = LAMP_POSTS[LAMP_POSTS.length - 1];
export const ROBIN_SPEED = 1.9;
export const ROBIN_PERCH = Object.freeze({ dx: 0.35, dy: -0.4 }); // perched, she sits a little off the lamp's top, out of its glow (the lamp's halo hides a bird sitting right on it)
export const ROBIN_SCALE = 3; // a robin is a hand's breadth: bigger, so the child spots the one that is calling
export const FLY_LIFT = 0.8; // m: how high the robin arcs between two lamps

export const LISTEN_WHERE = Object.freeze({ x: -3.2, z: 27.6, r: 1.5 }); // on the court beside the baker, close enough to see his tray
export const FOLLOW_WHERE = Object.freeze({ x: -3.2, z: 29.4, r: 2.4 }); // by the court's lamp post, in sight of the brazier
export const FOLLOW_RETRY = P(-3.4, 27.8);

// THE FOX (the world's own: snowvillecritters.js FOX) lies curled in the brazier's glow, the gingerbread under her chin.
export const FOX_AT = Object.freeze({ x: 6.4, z: 32.4, yaw: 2.4 });
export const BRAZIER = P(4.5, 31);
export const ROBIN_WATCH = P(3.4, 30.1); // where the robin comes down to when she is led here: on the snow by the brazier's near side, looking at the fox (silent), a stride from the cat's way in
export const GINGER_AT = P(5.5, 33.3); // the gingerbread cat on the snow by her paws, a few crumbs round it
export const SNEAK_WHERE = Object.freeze({ x: GINGER_AT.x - 0.4, z: GINGER_AT.z - 0.1, r: 1.5 });
export const SNEAK_RETRY = P(-0.8, 31.2);
export const WATCH_YAWS = Object.freeze([-1.75, 1.2, 3.0]); // west toward the court, east away from it, north over the brazier: her three looks
export const WATCH = Object.freeze({ depth: 6.2, half: 0.5, hold: Object.freeze([3, 5]) });
export const BRAZIER_HIDE = Object.freeze({ x: 4.5, z: 31, r: 0.75 }); // the brazier stands between her and the cat, a thing to creep behind
export const GRAB_WHERE = Object.freeze({ x: GINGER_AT.x, z: GINGER_AT.z, r: 1.4 });

export const DELIVER_WHERE = Object.freeze({ x: -3, z: 27.2, r: 1.6 }); // back to the baker, by the arch's west pillar
export const CRUMB_END = P(-4, 26.2); // the warm crumb: where the baker holds it out

export const GLIMPSE = Object.freeze([
  Object.freeze({ x: 5, y: 3.4, z: 34.8, lookX: FOX_AT.x, lookY: 0.3, lookZ: FOX_AT.z }), // the fox asleep in the brazier's glow, where the trail ends
  Object.freeze({ x: 1.5, y: 2.6, z: 31.5, lookX: BAKER_AT.x, lookY: 1.6, lookZ: BAKER_AT.z }), // the baker by the arch with his empty tray, where it ends
]);
