// =============================================================================
// Appletree Farm's animals, the shared part: tuning numbers, small geometry,
// the cat's trail, the cow ride. Split out of farmsim.js (review F) so each
// species' simulation lives in its own module; farmsim.js re-exports all of it.
// =============================================================================
import { mulberry32, seedFromCode } from './rng.js';

// The journal ids of the Farm's animals (progression.js JOURNAL_TYPES). The
// goat and the dog are 'farmgoat' and 'sheepdog': 'goat' and 'dog' are the
// Gorge's mountain goat and the yard dog, which are other animals.
export const FARM_ANIMAL_TYPES = Object.freeze(['cow', 'farmgoat', 'hen', 'chick', 'sheepdog', 'duckling']);

// The slowest any cat trots (critters.js: "a trot at 3.2-4.4"). Nothing at the
// Farm comes toward the cat faster than this.
export const CAT_WALK = 3.2;
// The cat's own half-width, as player.js pushes it out of colliders.
const CAT_RADIUS = 0.35;

export const COW = Object.freeze({
  AMBLE: 0.55,        // m/s
  TURN: 0.8,          // rad/s
  SIZE: 1.1,          // how big the model is drawn (farmmodels.js builds her 1.36 m to the back)
  BACK_Y: 1.5,        // the top of a grown cow's back: where the cat sits (one hop: climbing.js allows 1.6)
  HALF_WIDTH: 0.46,
  HALF_LENGTH: 1.05,
  CLEAR: 1.05,        // a cow's middle stays this far from every solid thing
  APART: 2.3,         // and cows keep this far from each other's spots
  MOO_RANGE: 10,
  LOOK_TIME: 2.6,
  FOLLOW_SPEED: 1.15, // the job cow ambling after the cat
  FOLLOW_SEE: 10,     // she follows a cat this near
  FOLLOW_GAP: 1.7,    // and stops this far behind her
  CALF: 0.62,         // a calf's size
});

export const GOAT = Object.freeze({
  WALK: 1.5,
  TROT: 2.3,          // coming over to say hello: slower than the cat walks
  HOP_TIME: 0.55,
  GREET_RANGE: 6,
  GREET_LOST: 9,
  BUTT_REACH: 1.25,
  BUTT_TIME: 0.8,
  NUDGE: 0.22,        // metres: all a head-butt ever moves the cat
  GREET_REST: 14,     // seconds before the next hello
  COPY_RANGE: 7,
  COPY_DELAY: 0.25,
  COPY_HEIGHT: 0.5,
});

export const HEN = Object.freeze({
  STROLL: 0.6,
  HOME_R: 3,
  NOTICE: 2.2,        // a RUNNING cat this close sends her fluttering
  FLUTTER_TIME: 0.45, // and this is how long it lasts
  FLUTTER_MIN: 1.0,
  FLUTTER_MAX: 2.0,
  FLUTTER_HOP: 0.35,
});

export const CHICK = Object.freeze({
  SPEED: 4.6,         // little legs: they keep up with a trot
  TODDLE: 1.2,
  HOME_R: 0.8,
  NOTICE: 2.5,        // a calm cat this close is followed
  LOSE: 9,
  LEASH: 16,          // how far from their hen they will go
  TIRED: 6,
  FIRST: 0.7,         // the line: the first chick this far behind the cat
  GAP: 0.5,           // and each next one this far behind the last
  SCATTER_RANGE: 3,
  SCATTER_DIST: 1.2,
  SCATTER_TIME: 0.4,
  COOP_R: 1.6,
  COOP_HOP: 0.5,      // seconds: the hop up the ramp and in
});

export const DOG = Object.freeze({
  TROT: 2.4,          // slower than the cat walks
  HEEL_MAX: 4.4,
  HEEL_RANGE: 2.5,    // beside her: within this he keeps her pace
  NOTICE: 7,
  WAG: 9,
  SIDE: 1.0,          // he walks this far to her side, never in front
  WALK_TIME: 20,
  LOST: 9,
  LEASH: 24,          // metres from the kennel
  REST: 22,
});
// Every state the sheepdog has. There is no chasing and no barking in it.
export const DOG_MODES = Object.freeze(['lie', 'come', 'beside', 'home']);

export const DUCKLING = Object.freeze({ SPEED: 1.3, FIRST: 0.55, GAP: 0.45, NOTICE: 5 });

// ---- small geometry ---------------------------------------------------------
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function turnToward(yaw, want, maxStep) {
  const d = wrap(want - yaw);
  return Math.abs(d) <= maxStep ? wrap(want) : wrap(yaw + Math.sign(d) * maxStep);
}
export const inRect = (r, x, z, inset = 0) => x >= r.minX + inset && x <= r.maxX - inset && z >= r.minZ + inset && z <= r.maxZ - inset;
// How far (x, z) is clear of the nearest collider's edge (negative: inside one).
export function clearance(colliders, x, z) {
  // Math.hypot is slow: rank every collider by a cheap square root, and take the exact Math.hypot only for the ones
  // within 1e-9 of the nearest so far (every one within 1e-9 of the nearest of all is among them), so the result is
  // bit-identical to the plain loop. One that is already too far on x alone costs no square root either.
  let approx = Infinity, cut = Infinity, best = Infinity;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = x - c.x;
    if (Math.abs(dx) - c.r > cut) continue; // its distance is at least this
    const dz = z - c.z;
    const a = Math.sqrt(dx * dx + dz * dz) - c.r;
    if (a <= cut) {
      best = Math.min(best, Math.hypot(dx, dz) - c.r);
      if (a < approx) { approx = a; cut = a + 1e-9; }
    }
  }
  if (!Number.isFinite(approx)) return clearanceExact(colliders, x, z);
  return best;
}
/** @param {{x:number,z:number,r:number}[]} colliders @param {number} x @param {number} z */
function clearanceExact(colliders, x, z) {
  let best = Infinity;
  for (const c of colliders) best = Math.min(best, Math.hypot(x - c.x, z - c.z) - c.r);
  return best;
}
// Math.hypot(dx, dz) < r, exactly, calling Math.hypot only when the answer is within a hair of r.
/** @param {number} dx @param {number} dz @param {number} r */
export function hypotLt(dx, dz, r) {
  const d2 = dx * dx + dz * dz;
  if (!(r > 1e-100 && r < 1e100) || !(d2 < 1e200)) return Math.hypot(dx, dz) < r;
  const r2 = r * r;
  if (d2 < r2 * (1 - 1e-9)) return true;
  if (d2 > r2 * (1 + 1e-9)) return false;
  return Math.hypot(dx, dz) < r;
}
// Moves p out to `margin` from every collider it is too near. Mutates p.
export function pushOut(p, colliders, margin) {
  for (const c of colliders) {
    const dx = p.x - c.x;
    const dz = p.z - c.z;
    const d = Math.hypot(dx, dz);
    const need = c.r + margin;
    if (d >= need) continue;
    if (d < 1e-6) { p.x = c.x + need; continue; }
    p.x = c.x + (dx / d) * need;
    p.z = c.z + (dz / d) * need;
  }
  return p;
}
export function segClear(colliders, ax, az, bx, bz, margin) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4));
  for (let i = 0; i <= n; i++) {
    if (clearance(colliders, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n) < margin) return false;
  }
  return true;
}
export function inWater(waters, x, z, margin = 0) {
  for (const w of waters ?? []) {
    if (w.kind === 'circle' && Math.hypot(x - w.x, z - w.z) < w.r + margin) {
      if ((w.decks ?? []).some((d) => inRect(d, x, z))) continue;
      return true;
    }
  }
  return false;
}
// One step from p toward (tx, tz), at most `step` long. Returns what is left.
export function stepToward(p, tx, tz, step) {
  const dx = tx - p.x;
  const dz = tz - p.z;
  const d = Math.hypot(dx, dz);
  if (d <= step || d < 1e-9) { p.x = tx; p.z = tz; return 0; }
  p.x += (dx / d) * step;
  p.z += (dz / d) * step;
  return d - step;
}
export const heading = (dx, dz) => Math.atan2(dx, dz);

// ---- a trail: where a leader has been, for a line of followers --------------------------
export function createTrail(spacing = 0.2, max = 80) {
  const pts = []; // newest first
  return {
    pts,
    push(x, z) {
      if (!pts.length || Math.hypot(x - pts[0].x, z - pts[0].z) >= spacing) {
        pts.unshift({ x, z });
        if (pts.length > max) pts.pop();
      }
    },
    reset(x, z) { pts.length = 0; pts.push({ x, z }); },
    // The spot `d` metres back along the trail from (hx, hz), the leader now.
    behind(hx, hz, d) {
      let px = hx;
      let pz = hz;
      let left = d;
      for (const p of pts) {
        const seg = Math.hypot(p.x - px, p.z - pz);
        if (seg >= left && seg > 1e-9) return { x: px + ((p.x - px) * left) / seg, z: pz + ((p.z - pz) * left) / seg };
        left -= seg;
        px = p.x;
        pz = p.z;
      }
      return { x: px, z: pz };
    },
  };
}

// A follower's place in the line: `need` metres back along its leader's trail.
// When the trail is shorter than that (the leader has stopped, or turned on
// the spot), the follower keeps the distance anyway, out on its own side, so
// a line never piles up under a cat who stands still.
export function lineSpot(trail, head, need, self) {
  const t = trail.behind(head.x, head.z, need);
  if (Math.hypot(t.x - head.x, t.z - head.z) >= need - 0.15) return t;
  const sx = self.x - head.x;
  const sz = self.z - head.z;
  const sd = Math.hypot(sx, sz);
  if (sd < 1e-3) return { x: head.x + need, z: head.z };
  return { x: head.x + (sx / sd) * need, z: head.z + (sz / sd) * need };
}

// ---- a polyline, for the job cow's walk to the milking shed ------------------------------
export function polyline(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + dist(points[i], points[i - 1]));
  const length = cum[cum.length - 1];
  return {
    points,
    length,
    at(s) {
      const t = clamp(s, 0, length);
      let i = 1;
      while (i < points.length - 1 && cum[i] < t) i++;
      const a = points[i - 1];
      const b = points[i];
      const seg = cum[i] - cum[i - 1] || 1;
      const k = (t - cum[i - 1]) / seg;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: heading(b.x - a.x, b.z - a.z) };
    },
    // How far along the line the nearest point to (x, z) is.
    project(x, z) {
      let best = 0;
      let bestD = Infinity;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len2 = dx * dx + dz * dz || 1;
        const k = clamp(((x - a.x) * dx + (z - a.z) * dz) / len2, 0, 1);
        const d = Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
        if (d < bestD) { bestD = d; best = cum[i - 1] + k * (cum[i] - cum[i - 1]); }
      }
      return best;
    },
  };
}

// =============================================================================
// THE RIDE. A cow's back is a perch that moves (climbing.js's perch record,
// with `ride` naming the cow). The cat gets onto it with the same jump as any
// other perch, on keys and on touch, and is carried by ridePose every frame.
// =============================================================================

// Where a rider is: over the cow's middle, at the height of her back.
export function ridePose(cow) {
  return { x: cow.x, z: cow.z, y: cow.perch.y, yaw: cow.yaw };
}

// Where a cat that gets off lands: beside the cow, on free ground inside the
// bounds, never in water. `toward` (a direction, may be null) picks the side.
export function dismountSpot(cow, toward, { colliders = [], bounds = null, waters = [] } = /** @type {{ colliders?: Parameters<typeof clearance>[0], bounds?: Parameters<typeof inRect>[0] | null, waters?: Parameters<typeof inWater>[0] }} */ ({})) {
  const fx = Math.sin(cow.yaw);
  const fz = Math.cos(cow.yaw);
  const rx = fz;   // the cow's right
  const rz = -fx;
  const side = COW.HALF_WIDTH * cow.scale + 0.6;
  const end = COW.HALF_LENGTH * cow.scale + 0.6;
  const first = toward && toward.x * rx + toward.z * rz < 0 ? -1 : 1;
  const tries = [
    [rx * side * first, rz * side * first], [-rx * side * first, -rz * side * first],
    [-fx * end, -fz * end], [fx * end, fz * end],
  ];
  for (let r = 1.5; r <= 4; r += 0.5) {
    for (let k = 0; k < 12; k++) tries.push([Math.sin((k * Math.PI) / 6) * r, Math.cos((k * Math.PI) / 6) * r]);
  }
  const ok = (x, z) => (!bounds || inRect(bounds, x, z, 0.4))
    && clearance(colliders, x, z) >= CAT_RADIUS + 0.1 && !inWater(waters, x, z, 0.4);
  for (const [ox, oz] of tries) {
    if (ok(cow.x + ox, cow.z + oz)) return { x: cow.x + ox, z: cow.z + oz };
  }
  return { x: cow.x, z: cow.z }; // a cow only ever stands on free ground herself
}

