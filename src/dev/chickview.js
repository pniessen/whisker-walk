// TRIAL ONLY (docs/trials/chick-hop.md): is the chick in the picture, and if not, which way to turn the camera or point.
// Pure sums, no THREE and no DOM. The camera circles her at `rig.back` metres out and `rig.up` metres over her paws and
// looks at her head (rig.lookY), as src/player.js places it on flat ground. yaw is the player's view yaw.

/** @typedef {{ x: number, y: number, z: number }} Spot */
/** @typedef {{ back: number, up: number, lookY: number, fov: number, aspect: number, clear?: (from: Spot, to: Spot) => boolean }} Rig */
// rig.clear says whether the scenery leaves the straight line from a point to the eye free (chicktry.js; none in a test).

const TALL = 0.46, WIDE = 0.15; // the chick as drawn: its height and half its width
const CAT_R = 0.23, CAT_TALL = 0.95; // her, as a post: fitted to round 2 (0% of the chick shows 1.5 m behind her, all of it at 2.5 m)

export const eyeAt = (/** @type {Spot} */ cat, /** @type {number} */ yaw, /** @type {Rig} */ rig) => ({ x: cat.x + Math.sin(yaw) * rig.back, y: cat.y + rig.up, z: cat.z + Math.cos(yaw) * rig.back });

// A point as the camera sees it: x and y from -1 to 1 across the picture, depth in metres (behind the camera: < 0).
export function project(/** @type {Spot} */ p, /** @type {Spot} */ cat, /** @type {number} */ yaw, /** @type {Rig} */ rig) {
  const eye = eyeAt(cat, yaw, rig);
  const f = { x: cat.x - eye.x, y: cat.y + rig.lookY - eye.y, z: cat.z - eye.z };
  const fl = Math.hypot(f.x, f.y, f.z);
  f.x /= fl; f.y /= fl; f.z /= fl;
  const rl = Math.hypot(f.x, f.z);
  const r = { x: -f.z / rl, z: f.x / rl };
  const u = { x: -r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y };
  const d = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z };
  const depth = d.x * f.x + d.y * f.y + d.z * f.z;
  const across = d.x * r.x + d.z * r.z, over = d.x * u.x + d.y * u.y + d.z * u.z;
  const t = Math.tan((rig.fov * Math.PI) / 360), k = Math.max(Math.abs(depth), 0.05) * t;
  return { x: across / (k * rig.aspect), y: over / k, depth, across, over };
}

// How much of the chick shows, 0..1: nine sight lines against a post where she is, and against the scenery.
export function showing(/** @type {Spot} */ chick, /** @type {Spot} */ cat, /** @type {number} */ yaw, /** @type {Rig} */ rig) {
  const eye = eyeAt(cat, yaw, rig);
  const side = { x: Math.cos(yaw), z: -Math.sin(yaw) };
  let clear = 0;
  for (const h of [0.2, 0.5, 0.8]) {
    // the scenery is asked once a row (its rays are the dear part); her post at three points of it
    const open = !rig.clear || rig.clear({ x: chick.x, y: chick.y + TALL * h, z: chick.z }, eye);
    for (const a of [-0.8, 0, 0.8]) {
    const p = { x: chick.x + side.x * WIDE * a, y: chick.y + TALL * h, z: chick.z + side.z * WIDE * a };
    // where the sight line passes through her post (a circle seen from above), and how high it is there
    const dx = p.x - eye.x, dz = p.z - eye.z, ox = eye.x - cat.x, oz = eye.z - cat.z;
    const qa = dx * dx + dz * dz, qb = 2 * (ox * dx + oz * dz), qc = ox * ox + oz * oz - CAT_R * CAT_R;
    const disc = qb * qb - 4 * qa * qc;
    let hit = false;
    if (qa > 1e-9 && disc > 0) {
      const t0 = Math.max(0, (-qb - Math.sqrt(disc)) / (2 * qa)), t1 = Math.min(1, (-qb + Math.sqrt(disc)) / (2 * qa));
      if (t1 > t0) {
        const y0 = eye.y + (p.y - eye.y) * t0, y1 = eye.y + (p.y - eye.y) * t1;
        hit = Math.min(y0, y1) < cat.y + CAT_TALL && Math.max(y0, y1) > cat.y;
      }
    }
    if (!hit && open) clear++;
    }
  }
  return clear / 9;
}

// Two zones: GOOD is what a turn aims for (room for a gesture), FINE is left alone.
/** @typedef {{ x: number, lo: number, hi: number, show: number }} Zone */
export const GOOD = /** @type {Zone} */ (Object.freeze({ x: 0.5, lo: -0.55, hi: 0.7, show: 0.85 }));
export const FINE = /** @type {Zone} */ (Object.freeze({ x: 0.72, lo: -0.68, hi: 0.82, show: 0.65 }));
// A last resort where scenery leaves no good side: anywhere in the picture with something of the chick showing.
const SOME = /** @type {Zone} */ (Object.freeze({ x: 0.85, lo: -0.75, hi: 0.85, show: 0.3 }));
const wellPlaced = (/** @type {{ x: number, y: number, depth: number }} */ c, /** @type {Zone} */ z) => c.depth > 0.6 && Math.abs(c.x) <= z.x && c.y >= z.lo && c.y <= z.hi;
// What a view at `yaw` gives: where the bird lands in the picture and how much of it shows. null: not in the picture, or
// a wall would come between the camera and her.
function view(/** @type {Spot} */ chick, /** @type {Spot} */ cat, /** @type {number} */ yaw, /** @type {Rig} */ rig) {
  const c = project({ x: chick.x, y: chick.y + TALL / 2, z: chick.z }, cat, yaw, rig);
  if (!wellPlaced(c, SOME)) return null; // the widest zone
  if (rig.clear && !rig.clear({ x: cat.x, y: cat.y + 0.5, z: cat.z }, eyeAt(cat, yaw, rig))) return null;
  return { c, show: showing(chick, cat, yaw, rig) };
}
const fits = (/** @type {ReturnType<typeof view>} */ v, /** @type {Zone} */ zone) => !!v && wellPlaced(v.c, zone) && v.show >= zone.show;
export function inZone(/** @type {Spot} */ chick, /** @type {Spot} */ cat, /** @type {number} */ yaw, /** @type {Rig} */ rig, zone = FINE) {
  return fits(view(chick, cat, yaw, rig), zone);
}

// The smallest turn that brings the chick well into the picture; `yaw` itself when it is already fine there.
export function nudgeYaw(/** @type {number} */ yaw, /** @type {Spot} */ chick, /** @type {Spot} */ cat, /** @type {Rig} */ rig) {
  const seen = new Map();
  const at = (/** @type {number} */ y) => { if (!seen.has(y)) seen.set(y, view(chick, cat, y, rig)); return /** @type {ReturnType<typeof view>} */ (seen.get(y)); };
  if (fits(at(yaw), FINE)) return yaw;
  for (const zone of [GOOD, FINE, SOME]) {
    for (let i = 1; i <= 36; i++) for (const s of [1, -1]) {
      const y = yaw + (s * i * Math.PI) / 36;
      if (fits(at(y), zone)) return y;
    }
  }
  return yaw;
}

const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));

// Turns the view toward the chick while it is answering. It never fights her: not while she walks, and once she turns
// the view herself it stays hers until she calls again.
export function createNudge() {
  let on = false, time = 0, rest = 0, last = 0, sought = -1;
  let goal = /** @type {number | null} */ (null);
  return {
    get on() { return on; },
    call(/** @type {number} */ yaw) { on = true; time = 0; rest = 0; last = yaw; goal = null; sought = -1; },
    // the new view yaw for this frame, or null to leave the camera alone
    step(/** @type {number} */ dt, /** @type {{ yaw: number, walking: boolean, busy: boolean, chick: Spot, cat: Spot, rig: Rig }} */ s) {
      if (!on) return null;
      time += dt;
      rest = s.busy ? 0 : rest + dt;
      if (rest > 0.6 || time > 10 || Math.abs(wrap(s.yaw - last)) > 0.02) { on = false; return null; }
      last = s.yaw;
      if (s.walking) { goal = null; return null; }
      if (inZone(s.chick, s.cat, s.yaw, s.rig, GOOD)) { goal = null; return null; } // well in view: no farther
      // a search is dear among scenery: at most four a second, also when no side is any good
      if (time - sought >= 0.25 || sought < 0) {
        if (goal === null || !inZone(s.chick, s.cat, goal, s.rig)) { goal = nudgeYaw(s.yaw, s.chick, s.cat, s.rig); sought = time; }
      }
      if (goal === null) return null;
      const d = wrap(goal - s.yaw);
      if (Math.abs(d) < 0.01) return null;
      last = s.yaw + Math.sign(d) * Math.min(Math.abs(d), 4.5 * dt, Math.abs(d) * 8 * dt + 0.3 * dt);
      return last;
    },
  };
}

// "In the picture": the middle of the bird, with 5% of the picture to spare on every side.
export const ON_SCREEN = 0.9;

// Where to put an arrow for a chick that is not in the picture: null when it is, else { x, y } as fractions of the
// screen from its top left and the angle (radians, clockwise from pointing right) it points. `c` is the bird's middle
// as the camera sees it: across and over (metres right and up of the sight line), depth ahead, x and y on the picture.
export function edgeArrow(/** @type {{ x: number, y: number, depth: number, across: number, over: number }} */ c, /** @type {number} */ aspect) {
  if (c.depth > 0.1 && Math.abs(c.x) <= ON_SCREEN && Math.abs(c.y) <= ON_SCREEN) return null;
  // behind the camera the sideways sense still holds; straight behind points down
  const dx = c.across, dy = c.depth > 0.1 ? c.over : Math.min(c.over, -Math.abs(c.across) * 0.2 - 0.1);
  const k = 1 / Math.max(Math.abs(dx) / aspect, Math.abs(dy), 1e-6);
  const x = (dx * k) / aspect, y = dy * k; // on the picture's edge, -1..1
  return { x: 0.5 + x * 0.42, y: Math.min(0.68, Math.max(0.16, 0.5 - y * 0.4)), angle: Math.atan2(-dy, dx) };
}
