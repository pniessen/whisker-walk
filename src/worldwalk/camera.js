// The world map's camera rig: how far back it stands (zoom), how far it has been moved off the cat (pan) and how steeply it
// looks down (tilt), with their limits and the glide between where it is and where it wants to be. Pure numbers: no three.js,
// no DOM, so the tests can drive it. scene.js turns its pose into the camera.
//
// Zoom runs between today's two views: the close follow view (`near`) and the whole-map overview (`far`, which scene.js
// works out from the screen's shape). On the way out, the point it looks at slides from the cat to the middle of the map,
// so the far end IS the overview. The camera always looks north; tilt is its angle over the ground, from low over the cat's
// shoulder to straight down (a paper map). Pan is an offset from that point, kept over the land, and let go (glides back) when
// the cat walks. `groundAt(x, z)` (scene.js's one seam for the height of the ground and what stands on it) keeps the camera
// above the ground and out of the landmarks: where it would go under, the camera looks more steeply down (then backs off).

export const NEAR = 58; // today's close follow view
export const TILT_START = Math.atan2(0.82, 0.57); // today's angle (about 55 degrees)
export const TILT_MIN = (15 * Math.PI) / 180; // low over her shoulder
export const TILT_MAX = (89.5 * Math.PI) / 180; // straight down (exactly 90 would leave "up" undefined)
export const CLEAR = 1.5; // how far above the ground (and anything on it) the camera stays
export const PAN_SHOWN = 4; // map units off the cat before "back to cat" shows
export const WHOLE_AT = 0.9; // this far along the zoom (0 near, 1 far) counts as the whole map
const CENTRE_LAND = { x: 93, y: 0, z: 36 }; // the overview's point (the middle of the land)
const FOLLOW_SOUTH = 6; // the close view looks a little south of her, so the card does not cover her
const GLIDE = 5; // per second

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const smooth01 = (/** @type {number} */ t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/** Is the point inside the polygon (a list of [x, z])? */
export function inside(/** @type {number[][]} */ poly, /** @type {number} */ x, /** @type {number} */ z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** The point itself when it is over the land, else the nearest point of the coast. */
export function clampToLand(/** @type {number[][] | undefined} */ poly, /** @type {number} */ x, /** @type {number} */ z) {
  if (!poly?.length || inside(poly, x, z)) return { x, z };
  let best = { x, z, d: Infinity };
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
    const px = ax + dx * t, pz = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < best.d) best = { x: px, z: pz, d };
  }
  return { x: best.x, z: best.z };
}

/**
 * The rig. `land` is the coast in scene units ([x, z] pairs), `groundAt` the scene's height of the ground (and of what stands on it).
 * @param {{ land?: number[][], groundAt?: (x: number, z: number) => number, reduced?: boolean, fov?: number }} [o]
 */
export function createCameraRig({ land = [], groundAt = () => 0, reduced = false, fov = 38 } = {}) {
  let near = NEAR, far = NEAR * 2, frameLock = false;
  let heldTilt = /** @type {number | null} */ (null); // an angle held by lockTilt (the Board's table: straight down)
  const CENTRE = { ...CENTRE_LAND }; // the overview's point; a style with its own picture (the board) moves it with setFrame
  const want = { dist: NEAR, tilt: TILT_START, px: 0, pz: 0, bx: CENTRE.x, by: 0, bz: CENTRE.z };
  const cur = { ...want };
  const along = (/** @type {number} */ d) => (far > near ? (d - near) / (far - near) : 0);
  /** The point looked at for these values: the cat's spot sliding to the map's middle as it zooms out, plus the pan. */
  const lookOf = (/** @type {{ dist: number, bx: number, by: number, bz: number, px: number, pz: number }} */ v) => {
    const s = smooth01(along(v.dist));
    const bx = v.bx + (CENTRE.x - v.bx) * s, bz = v.bz + (CENTRE.z - v.bz) * s;
    return { bx, by: v.by + (CENTRE.y - v.by) * s, bz, x: bx + v.px, z: bz + v.pz };
  };
  /** Keep the wanted look over the land: a pan that would leave it is cut back to the coast. */
  const keepOnLand = () => {
    const l = lookOf(want);
    const c = clampToLand(land, l.x, l.z);
    want.px = c.x - l.bx; want.pz = c.z - l.bz;
  };
  const snapTo = (/** @type {(keyof typeof cur)[]} */ keys) => { for (const k of keys) cur[k] = want[k]; };

  const rig = {
    get near() { return near; },
    get far() { return far; },
    get dist() { return cur.dist; },
    get tilt() { return cur.tilt; },
    /** How far out the zoom is now: 0 the close view, 1 the whole map. */
    get zoomT() { return clamp(along(cur.dist), 0, 1); },
    get wantDist() { return want.dist; },
    get wantTilt() { return want.tilt; },
    /** The pan offset it is heading for, in map units. */
    get pan() { return { x: want.px, z: want.pz }; },
    /** Zoomed (nearly) all the way out: the whole-map button shows "close up" then. */
    get whole() { return along(want.dist) >= WHOLE_AT; },
    /** Looked away from the cat: the "back to cat" button shows then. */
    get panned() { return Math.hypot(want.px, want.pz) > PAN_SHOWN; },
    /** The zoom and tilt it is heading for are at an end (the map's buttons grey out). */
    get atNear() { return want.dist <= near + 1e-6; },
    get atFar() { return want.dist >= far - 1e-6; },
    get atLow() { return want.tilt <= TILT_MIN + 1e-6; },
    get atHigh() { return want.tilt >= TILT_MAX - 1e-6; },
    /** No hand may tilt it (a style's frame, or an angle held). */
    get tiltLocked() { return frameLock || heldTilt !== null; },
    setReduced(/** @type {unknown} */ on) { reduced = !!on; },
    /** The zoom's two ends; the far one follows the screen's shape. Zoomed all the way out stays all the way out. */
    setRange(/** @type {number} */ n, /** @type {number} */ f) {
      const pinned = want.dist >= far - 1e-6;
      near = n; far = Math.max(n, f);
      want.dist = pinned ? far : clamp(want.dist, near, far);
      cur.dist = clamp(cur.dist, near, far);
      keepOnLand();
    },
    /** A style's own frame (the board's): the overview's point, the area the view may pan over, and a locked tilt. */
    setFrame(/** @type {{ centre: { x: number, z: number }, land?: number[][] | null, lockTilt?: boolean }} */ f) {
      CENTRE.x = f.centre.x; CENTRE.z = f.centre.z;
      if (f.land) land = f.land;
      frameLock = !!f.lockTilt;
      if (frameLock && heldTilt === null) { want.tilt = TILT_START; cur.tilt = TILT_START; }
      keepOnLand();
    },
    /** Where the cat is (map units, plaza height). */
    follow(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h = 0) {
      want.bx = x; want.by = h * 0.5; want.bz = z + FOLLOW_SOUTH;
      keepOnLand();
    },
    /** Zoom by a factor (below 1 closer). `snap`: at once (a pinch follows the fingers), else a glide. */
    zoomBy(/** @type {number} */ k, snap = false) {
      if (!(k > 0) || !Number.isFinite(k)) return;
      want.dist = clamp(want.dist * k, near, far);
      keepOnLand();
      if (snap || reduced) snapTo(['dist', 'px', 'pz']);
    },
    /** The whole map (true) or the close view of the cat (false), as a glide; the pan is let go. */
    setWhole(/** @type {unknown} */ on) {
      want.dist = on ? far : near;
      want.px = 0; want.pz = 0;
      if (reduced) snapTo(['dist', 'px', 'pz']);
    },
    /** Tilt by an angle (positive: more steeply down). */
    tiltBy(/** @type {number} */ a, snap = false) {
      if (frameLock || heldTilt !== null || !Number.isFinite(a)) return;
      want.tilt = clamp(want.tilt + a, TILT_MIN, TILT_MAX);
      if (snap || reduced) snapTo(['tilt']);
    },
    /** Hold the tilt at this angle (a glide; no hand tilts it meanwhile), or null to let it go. */
    lockTilt(/** @type {number | null} */ a) {
      heldTilt = a === null || !Number.isFinite(a) ? null : clamp(a, TILT_MIN, TILT_MAX);
      const to = heldTilt ?? (frameLock ? TILT_START : null);
      if (to === null) return;
      want.tilt = to;
      if (reduced) snapTo(['tilt']);
    },
    /** Look at a point of the map, at a distance if given: a glide. It is a pan, so "back to cat" lets it go. */
    lookAtPoint(/** @type {number} */ x, /** @type {number} */ z, /** @type {number | undefined} */ dist = undefined) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      if (dist !== undefined && Number.isFinite(dist)) want.dist = clamp(dist, near, far);
      const l = lookOf(want);
      want.px = x - l.bx; want.pz = z - l.bz;
      keepOnLand();
      if (reduced) snapTo(['dist', 'px', 'pz']);
    },
    /** Move the view by map units. */
    panBy(/** @type {number} */ dx, /** @type {number} */ dz, snap = false) {
      if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
      want.px += dx; want.pz += dz;
      keepOnLand();
      if (snap || reduced) snapTo(['px', 'pz']);
    },
    /** A drag of (dx, dy) pixels on a view `viewH` pixels tall: the ground under the finger follows it. */
    panPx(/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ viewH, snap = true) {
      const k = (2 * cur.dist * Math.tan((fov * Math.PI) / 360)) / Math.max(1, viewH);
      rig.panBy(-dx * k, (-dy * k) / Math.max(0.45, Math.sin(cur.tilt)), snap); // (low down, not the full foreshortening: it would race)
    },
    /** Let go of the pan: the view glides back to the cat. */
    backToCat() {
      want.px = 0; want.pz = 0;
      keepOnLand();
      if (reduced) snapTo(['px', 'pz']);
    },
    /** One frame's glide; true while it still moves. */
    step(/** @type {number} */ dt) {
      const k = reduced ? 1 : 1 - Math.exp(-Math.max(0, dt) * GLIDE);
      let moved = false;
      for (const key of /** @type {(keyof typeof cur)[]} */ (Object.keys(cur))) {
        const gap = want[key] - cur[key];
        if (Math.abs(gap) > (key === 'tilt' ? 1e-4 : 0.005)) { moved = true; cur[key] += gap * k; } else cur[key] = want[key];
      }
      return moved;
    },
    /** Where the camera stands and the point it looks at, kept clear of the ground and the landmarks. */
    pose() {
      const l = lookOf(cur);
      const c = clampToLand(land, l.x, l.z);
      const look = { x: c.x, y: l.by, z: c.z };
      let t = cur.tilt, d = cur.dist;
      const at = () => ({ x: look.x, y: look.y + d * Math.sin(t), z: look.z + d * Math.cos(t) });
      let pos = at();
      for (let i = 0; i < 400 && pos.y < groundAt(pos.x, pos.z) + CLEAR; i++) {
        if (t < TILT_MAX) t = Math.min(TILT_MAX, t + 0.01); else d *= 1.05;
        pos = at();
      }
      return { pos, look, tilt: t, dist: d };
    },
  };
  return rig;
}
