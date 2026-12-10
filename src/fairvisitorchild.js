// The Fairground visitors' children: where a grown-up's child stands and how it steps (split out of src/fairvisitors.js;
// same closure state, passed in). Imported only by src/fairvisitors.js, so it lives in the Fair's lazy chunk. No THREE, no DOM.
import { clearance } from './farmsim.js';
/** @typedef {import('./types/fairchild.js').ChildCat} Cat */
/** @typedef {import('./types/fairchild.js').PairedVisitor} Kid */
/** @typedef {import('./types/fairchild.js').ChildVisitor} Visitor */
import { VISITOR, PAIR, TAU, turn } from './fairvisitorbase.js';

// side by side only where the pair's middle is clear by its radius and MARGIN, and the way PAIR.CLEAR wide
const BESIDE_CLEAR = Math.max(PAIR.CLEAR / 2, PAIR.R + VISITOR.MARGIN);
// where along a grown-up's back line its child may stand, metres behind, the step behind first
const BACK_LINE = Object.freeze([PAIR.BEHIND, 0.7, 0.5, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4]);

// env: { colliders, freeFor, wet, swept } - the area's colliders, the free-ground test for a radius, the water test and the rides' sweep.
/** @param {import('./types/fairchild.js').ChildEnv} env */
export function createVisitorChild({ colliders, freeFor, wet, swept }) {
  // ---- a pair's child -------------------------------------------------------
  const C = { x: 0, z: 0 };
  // Whether the child may stand at (x, z): free ground by its own radius, and
  // never within `keep` (KEEP) of a cat who is about (null: up high, out of
  // anyone's way).
  const childOk = (/** @type {number} */ x, /** @type {number} */ z, /** @type {Cat | null | undefined} */ cat, /** @type {number} */ keep = VISITOR.KEEP) => freeFor(x, z, PAIR.CHILD_R) && !(cat && Math.hypot(x - cat.x, z - cat.z) < keep);
  // Whether the child may step to (x, z): good ground, with its grown-up (never
  // through it, never further than PAIR.TRAIL), and never a step towards a cat
  // who is within arm's length (`gap`: how far she is from where it stands).
  // `keep`: how near her it may end the step (KEEP; nearer only while she is
  // already within KEEP and the step takes it further from her); `apart`, the
  // same for its grown-up (who may walk up against it while it is pinned).
  const stepOk = (/** @type {Kid} */ v, /** @type {number} */ x, /** @type {number} */ z, /** @type {Cat | null | undefined} */ cat, /** @type {number} */ gap, /** @type {number} */ keep = VISITOR.KEEP, /** @type {number} */ apart = PAIR.APART) => {
    const d = Math.hypot(x - v.x, z - v.z);
    if (d > PAIR.TRAIL || d < apart || !childOk(x, z, cat, keep)) return false;
    return !(cat && gap < VISITOR.NEAR && Math.hypot(x - cat.x, z - cat.z) < gap);
  };

  // Where the child would stand by its grown-up as it is now, into C (and
  // v.childAt, v.childSide): beside where the way is PAIR.CLEAR wide (its own
  // side first; with a cat near, the side further from her), else a step
  // behind, else the nearest good spot along the grown-up's back line, else
  // the nearest round it. False if nowhere.
  /** @param {Kid} v @param {Cat | null | undefined} cat */
  function childSpot(v, cat) {
    // (from a cat on the move, a little further: it steps away before she is there)
    const keep = VISITOR.KEEP + (cat ? Math.min(PAIR.LEAD, (cat.speed ?? 0) * 0.15) : 0);
    const fx = Math.sin(v.yaw);
    const fz = Math.cos(v.yaw);
    let side = 0;
    let far = -1;
    for (let k = 0; k < 2; k++) {
      const s = k === 0 ? v.childSide : -v.childSide;
      const x = v.x + fz * s * PAIR.BESIDE;
      const z = v.z - fx * s * PAIR.BESIDE;
      const mx = v.x + fz * s * PAIR.BESIDE * 0.5;
      const mz = v.z - fx * s * PAIR.BESIDE * 0.5;
      if (!(childOk(x, z, cat, keep) && clearance(colliders, mx, mz) >= BESIDE_CLEAR && !swept(mx, mz) && !wet(mx, mz, PAIR.R))) continue;
      // both sides clear: its own, unless a cat near is nearer that one
      const d = cat && Math.hypot(v.x - cat.x, v.z - cat.z) < PAIR.NEAR_CAT ? Math.hypot(x - cat.x, z - cat.z) : (k === 0 ? 1 : 0);
      if (d > far + 1e-9) { far = d; side = s; C.x = x; C.z = z; }
    }
    if (side) { v.childSide = side; v.childAt = 'beside'; return true; }
    for (let k = 0; k < BACK_LINE.length; k++) {
      const x = v.x - fx * BACK_LINE[k];
      const z = v.z - fz * BACK_LINE[k];
      if (childOk(x, z, cat, keep)) { C.x = x; C.z = z; v.childAt = k === 0 ? 'behind' : 'back'; return true; }
    }
    for (let r = PAIR.BESIDE; r <= PAIR.TRAIL; r += 0.25) {
      for (let k = 0; k < 16; k++) {
        const a = v.yaw + Math.PI + k * (TAU / 16);
        const x = v.x + Math.sin(a) * r;
        const z = v.z + Math.cos(a) * r;
        if (childOk(x, z, cat, keep)) { C.x = x; C.z = z; v.childAt = 'back'; return true; }
      }
    }
    return false;
  }

  // A step of `len` the way `a0` points, or turned up to a quarter round.
  /** @param {Kid} v @param {Cat | null | undefined} cat @param {number} gap @param {number} a0 @param {number} len */
  function slide(v, cat, gap, a0, len) {
    if (len < 1e-6) return false;
    for (let k = 0; k <= 6; k++) {
      for (let sgn = 1; sgn >= (k === 0 ? 1 : -1); sgn -= 2) {
        const a = a0 + sgn * k * (Math.PI / 12);
        const x = v.childX + Math.sin(a) * len;
        const z = v.childZ + Math.cos(a) * len;
        if (stepOk(v, x, z, cat, gap)) { v.childX = x; v.childZ = z; return true; }
      }
    }
    return false;
  }

  // On its way to its spot, round the cat: (x, z) put out to just KEEP from
  // her, if that is still within a step.
  /** @param {Kid} v @param {Cat | null | undefined} cat @param {number} gap @param {number} x @param {number} z @param {number} reach */
  function roundCat(v, cat, gap, x, z, reach) {
    if (!cat) return false;
    const d = Math.hypot(x - cat.x, z - cat.z);
    if (d < 1e-4 || d >= VISITOR.KEEP) return false;
    const k = (VISITOR.KEEP + 0.02) / d;
    const rx = cat.x + (x - cat.x) * k;
    const rz = cat.z + (z - cat.z) * k;
    if (Math.hypot(rx - v.childX, rz - v.childZ) > reach || !stepOk(v, rx, rz, cat, gap)) return false;
    v.childX = rx; v.childZ = rz;
    return true;
  }

  // Where it stands is no good any more (a cat came at it, or its grown-up
  // turned into it): the best good spot within a step, all the way round and
  // nearer in too: the one furthest from its grown-up if that came up against
  // it, else furthest from her and not far from its grown-up (or, with no
  // cat, nearest its spot). Never a
  // hop: if there is none, it stays.
  // (A cat who ran at it faster than it walks may be within KEEP: then any
  // good step further from her will do. Her own stop is the child's soft
  // bump, src/fairshow.js, Task 14.)
  /** @param {Kid} v @param {Cat | null | undefined} cat @param {number} gap @param {number} reach */
  function childAway(v, cat, gap, reach) {
    const keep = cat && gap < VISITOR.KEEP ? gap : VISITOR.KEEP;
    const apart = Math.min(PAIR.APART, Math.hypot(v.childX - v.x, v.childZ - v.z));
    let best = -Infinity;
    let bx = 0;
    let bz = 0;
    for (let ri = 4; ri >= 1; ri--) {
      const r = (reach * ri) / 4;
      for (let k = 0; k < 24; k++) {
        const a = k * (TAU / 24);
        const x = v.childX + Math.sin(a) * r;
        const z = v.childZ + Math.cos(a) * r;
        if (!stepOk(v, x, z, cat, gap, keep, apart)) continue;
        // (its grown-up came up against it: away from its grown-up first)
        // (away from her, but not away from its grown-up)
        const score = apart < PAIR.APART ? Math.hypot(x - v.x, z - v.z)
          : cat ? Math.hypot(x - cat.x, z - cat.z) - 0.5 * Math.hypot(x - v.x, z - v.z) : -Math.hypot(x - C.x, z - C.z);
        if (score > best) { best = score; bx = x; bz = z; }
      }
    }
    if (best === -Infinity) return false;
    v.childX = bx; v.childZ = bz;
    return true;
  }

  // The child's step: towards where it would stand (round the back of its
  // grown-up to the other side), never further than its grown-up went this
  // step and the grown-ups' own SIDE_SPEED, only onto good ground, and never
  // towards a cat within arm's length. If where it stands is no good any more,
  // the best spot within that same step. Pinned (between her and its
  // grown-up, or against a stall), it may trail behind, up to PAIR.TRAIL, and
  // comes back at the same calm pace.
  /** @param {Kid} v @param {number} dt @param {Cat | null | undefined} cat @param {number} ax0 @param {number} az0 @param {number} face @param {Cat} anyCat */
  function stepChild(v, dt, cat, ax0, az0, face, anyCat) {
    const cx = v.childX;
    const cz = v.childZ;
    const gap = cat ? Math.hypot(cx - cat.x, cz - cat.z) : Infinity;
    const reach = Math.hypot(v.x - ax0, v.z - az0) + VISITOR.SIDE_SPEED * dt;
    const found = childSpot(v, cat);
    let moved = false;
    if (found) {
      // the other side of its grown-up: by way of a spot a quarter round
      const ux = cx - v.x;
      const uz = cz - v.z;
      const ul = Math.hypot(ux, uz) || 1;
      const wx = C.x - v.x;
      const wz = C.z - v.z;
      const wl = Math.hypot(wx, wz) || 1;
      let gx = C.x;
      let gz = C.z;
      if ((ux * wx + uz * wz) / (ul * wl) < 0.2) {
        let bx = ux / ul + wx / wl;
        let bz = uz / ul + wz / wl;
        const bl = Math.hypot(bx, bz);
        // (straight across: by its own side)
        if (bl < 0.3) { bx = Math.cos(v.yaw) * v.childSide; bz = -Math.sin(v.yaw) * v.childSide; } else { bx /= bl; bz /= bl; }
        gx = v.x + bx * 0.7;
        gz = v.z + bz * 0.7;
      }
      const dx = gx - cx;
      const dz = gz - cz;
      const d = Math.hypot(dx, dz);
      const k = d > reach ? reach / d : 1;
      // straight there (sliding round whatever is in the way), or round her
      // on the way, or along with its grown-up
      moved = d < 1e-6 ? stepOk(v, cx, cz, cat, Infinity)
        : slide(v, cat, gap, Math.atan2(dx, dz), d * k)
          || roundCat(v, cat, gap, cx + dx * k, cz + dz * k, reach)
          || (stepOk(v, cx + v.x - ax0, cz + v.z - az0, cat, gap) && ((v.childX = cx + v.x - ax0), (v.childZ = cz + v.z - az0), true));
    }
    // else it stays, if it may; if not, the best spot within a step
    // (with her coming on, it does not wait for her to be at KEEP: a little sooner)
    const keepNow = VISITOR.KEEP + (cat ? Math.min(PAIR.LEAD, (cat.speed ?? 0) * 0.15) : 0);
    if (!moved && !stepOk(v, cx, cz, cat, Infinity, keepNow)) childAway(v, cat, gap, reach);
    // it faces the way its grown-up does: the cat while they say hello, the ride while they watch
    let want = face;
    if (v.hello > 0) want = Math.atan2(anyCat.x - v.childX, anyCat.z - v.childZ);
    else if (v.mode === 'watch') want = Math.atan2(v.spot.look.x - v.childX, v.spot.look.z - v.childZ);
    v.childYaw = turn(v.childYaw, want, 4 * dt);
  }
  // each child starts where it would stand (somewhere free round its grown-up:
  // test/fairgames.test.js holds that there always is such a spot)

  return { C, childSpot: /** @type {(v: Visitor, cat: Cat | null | undefined) => boolean} */ (childSpot), stepChild: /** @type {(v: Visitor, dt: number, cat: Cat | null | undefined, ax0: number, az0: number, face: number, anyCat: Cat) => void} */ (stepChild) };
}
