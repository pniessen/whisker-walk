// =============================================================================
// BONEBROOK VALLEY (slice 2: life). THE HERD AS PURE DATA. Dottie and three more long-necks graze the two meadows south of the brook, each on a slow closed route (a Chaikin-softened
// polygon). No THREE, no clock, no Math.random: where a dinosaur is depends on the one clock `t` alone (bonebrooklife.js holds t still under reduced motion), so what is drawn never
// disagrees with what a test or a later job reads. They never chase and never come near her: the routes keep clear of the paths, the brook, the walls and her arrival (test/bonebrook.contract.test.js).
// A dinosaur walks a few steps and stops to graze, again and again: its speed follows 1 - cos, so it is never faster than twice its pace and is still at the bottom of each beat.
// North is -z, east is +x, metres. yaw is atan2(dx, dz): the drawn bodies face +z at yaw 0.
// =============================================================================

/** @typedef {readonly (readonly [number, number])[]} Corners */
/** @typedef {{ pts: Corners, cum: readonly number[], len: number }} Route */

function chaikin(/** @type {Corners} */ pts, /** @type {number} */ rounds) {
  let p = pts;
  for (let r = 0; r < rounds; r++) {
    /** @type {[number, number][]} */ const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = q;
  }
  return p;
}
function makeRoute(/** @type {Corners} */ corners) {
  const pts = chaikin(corners, 3).map(([x, z]) => /** @type {readonly [number, number]} */ (Object.freeze([Math.round(x * 100) / 100, Math.round(z * 100) / 100])));
  const cum = [0];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  return Object.freeze({ pts: Object.freeze(pts), cum: Object.freeze(cum), len: cum[pts.length] });
}

/** The two meadows: the west one between the cliff and the lakeside trail, the east one beyond it (both south of the brook). */
export const ROUTES = Object.freeze({
  west: makeRoute([[-24, 19], [-15, 17.2], [-8.5, 19.5], [-10, 23.5], [-20, 24.5]]),
  east: makeRoute([[9.5, 18], [19, 15.5], [26, 18.5], [24, 23.5], [13, 24]]),
});

/** Seconds between one graze and the next. */
export const BEAT = 18;
/** The clock a still frame shows (reduced motion holds the herd here; also the first frame of a walk). */
export const STILL_T = 30;

/**
 * The herd: Dottie first (the young one, smaller), then three grown long-necks. `behind` is how far back along the route each one is, `side` how far to the route's side; `pace` is its
 * average walking speed in m/s and `size` the body's scale (1 is a 5.5 m long grown one). `tint` is a multiplier on the sage colour of the drawing.
 * @type {readonly { name: string, route: 'west' | 'east', behind: number, side: number, pace: number, size: number, phase: number, tint: readonly [number, number, number] }[]}
 */
export const DINOS = Object.freeze(/** @type {const} */ ([
  { name: 'Dottie', route: 'west', behind: 0, side: 0, pace: 0.2, size: 0.72, phase: 0.4, tint: [1.1, 0.96, 0.82] },
  { name: 'Mama', route: 'west', behind: 9, side: -0.8, pace: 0.2, size: 1.1, phase: 1.9, tint: [0.92, 1, 1.02] },
  { name: 'Grandfather', route: 'east', behind: 0, side: 0, pace: 0.18, size: 1.25, phase: 3.1, tint: [0.88, 0.94, 1.08] },
  { name: 'Auntie', route: 'east', behind: 11, side: 0.9, pace: 0.18, size: 1, phase: 4.6, tint: [1, 1.02, 0.9] },
]).map((d) => Object.freeze(d)));

const tmp = { x: 0, z: 0, hx: 0, hz: 1 };
/** The point and heading on a route at distance `s` along it (wraps). */
export function routeAt(/** @type {Route} */ route, /** @type {number} */ s, /** @type {{ x: number, z: number, hx: number, hz: number }} */ out = { x: 0, z: 0, hx: 0, hz: 1 }) {
  const L = route.len, d = ((s % L) + L) % L;
  let lo = 0, hi = route.pts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (route.cum[m] <= d) lo = m; else hi = m - 1; }
  const a = route.pts[lo], b = route.pts[(lo + 1) % route.pts.length];
  const seg = route.cum[lo + 1] - route.cum[lo] || 1, k = (d - route.cum[lo]) / seg;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k;
  out.hx = (b[0] - a[0]) / seg; out.hz = (b[1] - a[1]) / seg;
  return out;
}

const TAU = Math.PI * 2;
/**
 * Where dinosaur `i` is at time `t`: writes { x, z, yaw, graze, stride } into `out`. graze is 0 (head up, walking) to 1 (head down, eating); stride is 0 (standing) to 1 (full step).
 * Pure: the same (i, t) always gives the same pose.
 */
export function poseAt(/** @type {number} */ i, /** @type {number} */ t, /** @type {{ x: number, z: number, yaw: number, graze: number, stride: number }} */ out = { x: 0, z: 0, yaw: 0, graze: 0, stride: 0 }) {
  const d = DINOS[i], u = t + d.phase * 3;
  const s = d.pace * (u - (BEAT / TAU) * Math.sin((TAU * u) / BEAT)) - d.behind; // the distance walked: stops at the bottom of every beat
  routeAt(ROUTES[d.route], s, tmp);
  out.x = tmp.x - tmp.hz * d.side; out.z = tmp.z + tmp.hx * d.side; // the side is the heading turned a quarter
  out.yaw = Math.atan2(tmp.hx, tmp.hz);
  const speed = (1 - Math.cos((TAU * u) / BEAT)) / 2; // 0 at a stop, 1 at the quickest
  out.stride = speed;
  out.graze = Math.min(1, Math.max(0, (0.35 - speed) / 0.3)); // the head goes down as it slows, up as it starts again
  return out;
}

/** Which dinosaur is Dottie (a later job reads this). */
export const DOTTIE = 0;
