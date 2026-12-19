// The fight camera's hidden-cat checks (split out of fightcam.js): whether and
// how much the intruder or our cat hides the other from a camera spot, and the
// camera spots to try, cheapest first. The view helpers the spot pricing needs
// (viewFrom, projectPoint, frameClutter, nearDepthFor, frontOf) live here too,
// so fightcam.js imports them and this file imports nothing back.

/** @typedef {{ x: number, y: number, z: number }} Vec3 */
/** @typedef {{ pos: Vec3, look: Vec3 }} View */
/** @typedef {{ me: Vec3[], it: Vec3[], mid: Vec3, axis: { x: number, z: number } }} Subject */
/** @typedef {{ t: string, x: number, z: number, r: number, y: number, ry: number, y0: number, y1: number }} ClutterShape */
/** @typedef {{ x: number, z: number, shapes: ClutterShape[] }} NearTree */

// Where on a cat the camera must see: paws, body, and a head lifted by a pounce.
export const CAT_HEIGHTS = Object.freeze([0.08, 0.4, 0.85]);
// Camera spots round the pair's middle: distance and height, best first.
// Low rings look in under the canopies; high ones over the undergrowth. The
// first five are tight, close shots (2.5, 3.0 and 3.4 m since polish
// fightcam2: at 4.2 m a landscape screen showed the cats small); where they
// do not frame the pair (a phone held upright, side-on) the chooser falls
// through to the wider ones. `rank` prices a ring (RING_COST each): the five
// tight rings sit close together (0, 0.1, 0.2, 0.3, 0.45), and the wide rings
// keep their old order and spacing just behind them (rank 0.6 on).
export const RINGS = Object.freeze([
  { d: 2.5, h: 1.0, rank: 0 }, { d: 3.0, h: 1.15, rank: 0.1 }, { d: 3.4, h: 1.3, rank: 0.2 },
  { d: 4.2, h: 1.5, rank: 0.3 }, { d: 4.6, h: 1.1, rank: 0.45 },
  ...[
    { d: 5.5, h: 2.2 }, { d: 5.0, h: 1.3 }, { d: 6.5, h: 2.8 }, { d: 4.6, h: 1.0 },
    { d: 7.5, h: 3.4 }, { d: 6.0, h: 1.1 }, { d: 4.2, h: 0.8 }, { d: 8.5, h: 1.4 },
  ].map((r, i) => ({ ...r, rank: i + 0.6 })),
].map((r) => Object.freeze(r)));
// Where the pair's middle (LOOK_Y up) sits on screen: just above the middle,
// so the cats fill the open part over the sheet rather than its top third
// (polish, camps Task 5: the survey's cats sat small under empty grass).
export const AIM_Y = 0.12;
export const LOOK_Y = 0.3;
const YAW_STEPS = 24;               // every 15 degrees round
const RING_COST = 2;                // one ring further down the list costs two yaw steps
const AXIS_COST = 4;                // looking down the line between the cats, where one hides the other
const AXIS_ANGLE = (25 * Math.PI) / 180;
// Side-on is the fight's best angle (polish fightcam2): both cats in profile,
// neither behind the other. A spot costs SIDE_COST x |cos| of its angle to the
// line between the cats: 0 side-on, SIDE_COST looking straight down it. It
// outweighs keeping the current angle (one cost per yaw step).
export const SIDE_COST = 8;
// A tree in front of the pair that fills the frame (a trunk beside the
// camera, off every line to the cats) costs CLUTTER_COST x the share of the
// open frame it covers (frameClutter), so the chooser steers round it...
export const CLUTTER_COST = 20;
const HIDE_COST = 10;               // ...times the share of our cat the intruder hides (ourCatHidden)
const NEAR_COST = 5;                // the intruder nearer the camera than our cat (itNearer)
// A cat is no point: from its middle its nose and its tail reach about this
// far (the head sits 0.4 m forward, the tail as far back), whichever way it
// faces. The frame holds that much round each spot, at body height.
export const CAT_BODY = 0.55;

/** @type {(a: number) => number} */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// --- one view ----------------------------------------------------------------

// The view from `pos` with the pair's middle (lookY up) AIM_Y up the screen.
/** @type {(pos: Vec3, mid: Vec3, fovY: number, lookY?: number) => View} */
export function viewFrom(pos, mid, fovY, lookY = LOOK_Y) {
  const dx = mid.x - pos.x, dy = lookY - pos.y, dz = mid.z - pos.z;
  const h = Math.hypot(dx, dz);
  const dist = Math.hypot(h, dy);
  const pitch = Math.atan2(dy, h) - Math.atan(AIM_Y * Math.tan((fovY * Math.PI) / 360));
  const look = {
    x: pos.x + (dx / h) * Math.cos(pitch) * dist,
    y: pos.y + Math.sin(pitch) * dist,
    z: pos.z + (dz / h) * Math.cos(pitch) * dist,
  };
  return { pos, look };
}

// Where world point p lands on screen (normalised device coordinates; z is
// the depth in front of the camera), for a camera at view.pos looking at
// view.look with no roll, as three.js's lookAt sets it.
/** @type {(view: View, p: Vec3, aspect: number, fovY: number) => Vec3} */
export function projectPoint(view, p, aspect, fovY) {
  const { pos, look } = view;
  let fx = look.x - pos.x, fy = look.y - pos.y, fz = look.z - pos.z;
  const fl = Math.hypot(fx, fy, fz);
  fx /= fl; fy /= fl; fz /= fl;
  // right = forward x up, up' = right x forward
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz);
  rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const vx = p.x - pos.x, vy = p.y - pos.y, vz = p.z - pos.z;
  const depth = vx * fx + vy * fy + vz * fz;
  const tanV = Math.tan((fovY * Math.PI) / 360);
  return {
    x: (vx * rx + vz * rz) / (depth * tanV * aspect),
    y: (vx * ux + vy * uy + vz * uz) / (depth * tanV),
    z: depth,
  };
}

// The share (0..1) of the open frame (the screen above `bottom`) a tree
// covers in `view` (from `pos`), counting only its shapes nearer the camera
// than `nearDepth` (in front of the pair: the trees behind it are only
// backdrop). Each shape counts as its screen rectangle: a trunk (cylinder)
// its radius wide and its height tall about its mid-height, a canopy
// (ellipsoid) r wide and ry tall about its centre, at its centre's depth
// (never under 0.3 m, so one at the lens is big, not infinite), clipped to
// the open frame. Overlaps count twice; a sum over 1 is 1. Bare solids: the
// pads are for lines of sight, not for what the screen shows.
const CLUTTER_MIN_DEPTH = 0.3;
const clutterCentre = { x: 0, y: 0, z: 0 };
// (`pos` is view.pos; it is kept in the signature for the interface.)
/** @type {(pos: Vec3, view: View, occluder: { shapes: ClutterShape[] }, aspect: number, fovY: number, bottom: number, nearDepth: number) => number} */
export function frameClutter(pos, view, occluder, aspect, fovY, bottom, nearDepth) {
  const tanV = Math.tan((fovY * Math.PI) / 360);
  let sum = 0;
  for (const s of occluder.shapes) {
    const cyl = s.t === 'cyl';
    clutterCentre.x = s.x; clutterCentre.z = s.z;
    clutterCentre.y = cyl ? (s.y0 + s.y1) / 2 : s.y;
    const q = projectPoint(view, clutterCentre, aspect, fovY);
    if (q.z >= nearDepth || q.z <= -s.r) continue; // behind the pair, or wholly behind the lens
    const z = Math.max(CLUTTER_MIN_DEPTH, q.z);
    // the centre's screen spot at the clamped depth (projectPoint divides by the true one)
    const cx = (q.x * q.z) / z, cy = (q.y * q.z) / z;
    const hw = s.r / (z * tanV * aspect);
    const hh = (cyl ? (s.y1 - s.y0) / 2 : s.ry) / (z * tanV);
    const w = Math.min(1, cx + hw) - Math.max(-1, cx - hw);
    const h = Math.min(1, cy + hh) - Math.max(bottom, cy - hh);
    if (w > 0 && h > 0) sum += w * h;
  }
  return Math.min(1, sum / (2 * (1 - bottom)));
}

// The depth (in `view`) nearer than which a tree stands in front of the pair:
// the nearer cat's anchor, less a body's reach.
/** @type {(view: View, subject: Subject, lookY: number, aspect: number, fovY: number) => number} */
export function nearDepthFor(view, subject, lookY, aspect, fovY) {
  let d = Infinity;
  for (const a of [subject.me[0], subject.it[0]]) {
    d = Math.min(d, projectPoint(view, { x: a.x, y: lookY, z: a.z }, aspect, fovY).z);
  }
  return d - CAT_BODY;
}

// The trees (of `near`) in front of the pair in `pos`'s ground plan: nearer
// pos than the pair's middle is. The rest stand behind it.
/** @type {<T extends { x: number, z: number }>(pos: Vec3, mid: Vec3, near: T[]) => T[]} */
export function frontOf(pos, mid, near) {
  const D = Math.hypot(pos.x - mid.x, pos.z - mid.z);
  const out = [];
  for (const o of near) if (Math.hypot(o.x - pos.x, o.z - pos.z) < D) out.push(o);
  return out;
}

// --- our cat past the intruder ----------------------------------------------

// The intruder's body, for whether it stands between the camera and our cat:
// a vertical segment from its paws IT_BODY_H up, grown by IT_BODY_R.
export const IT_BODY_R = 0.32;
const IT_BODY_H = 0.9;
const NEAR_MARGIN = 0.3; // m: the intruder counts as nearer only by more than this

// Where each cat stands for most of the fight: its spots on its own half,
// at least a quarter of the gap out from the middle along the axis. (A real
// subject's spots run right up to the other cat, for the leaps and the
// tumble; counted as they are, every view would have the intruder "hiding"
// our cat, standing where our cat's leap lands.) The anchors (spot 0) always
// qualify; a subject whose anchors sit on the middle keeps every spot.
/** @type {(subject: Subject, who: 'me' | 'it') => Vec3[]} */
function ownHalf(subject, who) {
  const { mid, axis } = subject;
  const spots = subject[who];
  const sign = who === 'me' ? 1 : -1; // the axis points from the intruder to our cat
  const a = subject.me[0], b = subject.it[0];
  const q = Math.abs((a.x - b.x) * axis.x + (a.z - b.z) * axis.z) / 4;
  if (q < 1e-9) return spots;
  const out = [];
  for (const p of spots) if (sign * ((p.x - mid.x) * axis.x + (p.z - mid.z) * axis.z) >= q - 1e-9) out.push(p);
  return out.length ? out : spots;
}

// The squared distance from segment p0→p1 (scalars) to the vertical segment
// at (sx, sz) from y0 to y1: Ericson's closest points between two segments
// (Real-Time Collision Detection 5.1.9), with the second one upright. No
// allocation.
/** @type {(px: number, py: number, pz: number, dx: number, dy: number, dz: number, sx: number, y0: number, sz: number, y1: number) => number} */
function segToPostSq(px, py, pz, dx, dy, dz, sx, y0, sz, y1) {
  const ey = y1 - y0;                            // the post's direction (0, ey, 0)
  const rx = px - sx, ry = py - y0, rz = pz - sz;
  const a = dx * dx + dy * dy + dz * dz;         // |d1|^2
  const e = ey * ey;                              // |d2|^2
  const f = ey * ry;                              // d2 . r
  let s, t;
  if (a < 1e-12) {
    s = 0;
    t = Math.min(1, Math.max(0, f / e));
  } else {
    const c = dx * rx + dy * ry + dz * rz;        // d1 . r
    const b = dy * ey;                            // d1 . d2
    const denom = a * e - b * b;
    s = denom > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / denom)) : 0;
    t = (b * s + f) / e;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
    else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  }
  const qx = px + dx * s - sx, qy = py + dy * s - (y0 + ey * t), qz = pz + dz * s - sz;
  return qx * qx + qy * qy + qz * qz;
}

// How much of our cat the intruder hides from `pos`: the share (0..1) of our
// cat's own-half spots x CAT_HEIGHTS whose line from pos passes within
// IT_BODY_R of the intruder's body at any of its own-half spots. g0: the
// ground under the pair's middle (fightGround), 0 on flat ground.
/** @type {(pos: Vec3, subject: Subject, g0?: number) => number} */
export function ourCatHidden(pos, subject, g0 = 0) {
  return hiddenShare(pos, ownHalf(subject, 'me'), ownHalf(subject, 'it'), g0);
}

// The mirror: how much of the intruder our cat hides from `pos` (the kid
// has to read the intruder's move), with our cat's body as the post.
/** @type {(pos: Vec3, subject: Subject, g0?: number) => number} */
export function intruderHidden(pos, subject, g0 = 0) {
  return hiddenShare(pos, ownHalf(subject, 'it'), ownHalf(subject, 'me'), g0);
}

// A spot goes behind every other (candidates) when the intruder stands
// nearer the camera than our cat, or hides at least this share of it, or
// our cat hides at least BEHIND_IT of the intruder. Less is a soft cost
// (HIDE_COST x the share).
export const BEHIND_OURS = 0.25;
export const BEHIND_IT = 0.5;

// ourCatHidden with each cat's own-half spots already picked (candidates
// picks them once for every spot it prices).
/** @type {(pos: Vec3, me: Vec3[], it: Vec3[], g0: number) => number} */
function hiddenShare(pos, me, it, g0) {
  const r2 = IT_BODY_R * IT_BODY_R;
  let hid = 0;
  for (const p of me) {
    const dx = p.x - pos.x, dz = p.z - pos.z;
    const L2 = dx * dx + dz * dz;
    // the intruder spots near this line on the ground plan (a 3D distance is
    // never less than its ground-plan part), whatever the height
    for (const h of CAT_HEIGHTS) {
      const dy = h + g0 - pos.y;
      for (const s of it) {
        const fx = s.x - pos.x, fz = s.z - pos.z;
        const t = L2 < 1e-12 ? 0 : Math.min(1, Math.max(0, (fx * dx + fz * dz) / L2));
        const ex = fx - dx * t, ez = fz - dz * t;
        if (ex * ex + ez * ez > r2) continue;
        if (segToPostSq(pos.x, pos.y, pos.z, dx, dy, dz, s.x, g0, s.z, g0 + IT_BODY_H) <= r2) { hid++; break; }
      }
    }
  }
  return hid / (me.length * CAT_HEIGHTS.length);
}

// Whether the intruder stands nearer the camera than our cat, on the ground
// plan, by more than NEAR_MARGIN: each at its anchor (spot 0), where it
// stands for the square-off and between the beats. (Every spot would let a
// sidestep or the tumble's circle, a moment's move toward the camera, count
// our cat as the nearer from the intruder's side.)
/** @type {(pos: Vec3, subject: Subject) => boolean} */
export function itNearer(pos, subject) {
  const a = subject.me[0], b = subject.it[0];
  return Math.hypot(b.x - pos.x, b.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) - NEAR_MARGIN;
}

// The camera spots to try, cheapest first: yaw0 itself, then 15-degree steps
// either way, on each ring; ring0 (the ring already in use) costs nothing.
// A spot where the intruder stands nearer the camera than our cat, hides
// BEHIND_OURS of it, or where our cat hides BEHIND_IT of the intruder, comes
// after every spot where none of that holds; each cat's hidden share costs
// HIDE_COST x it and an intruder nearer NEAR_COST: the kid's own cat is in
// front, and the intruder's move stays readable.
// A spot off side-on costs SIDE_COST x |cos| of its angle to the cats' line,
// and one with trees in front of the pair filling its frame CLUTTER_COST x
// their share (frameClutter, at today's aim over `bottom`).
// These only reorder the spots; every check in chooseFightView still applies.
/** @type {(subject: Subject, yaw0: number, ring0: number | null | undefined, g0: number, near: NearTree[], aspect: number, fovY: number, bottom: number, lookY: number) => { yaw: number, ri: number, behind: number, cost: number, i: number }[]} */
export function candidates(subject, yaw0, ring0, g0, near, aspect, fovY, bottom, lookY) {
  const list = [];
  const ax = Math.atan2(subject.axis.x, subject.axis.z);
  const { mid } = subject;
  const pos = { x: 0, y: 0, z: 0 };
  const me = ownHalf(subject, 'me'), it = ownHalf(subject, 'it');
  for (let ri = 0; ri < RINGS.length; ri++) {
    const ring = RINGS[ri];
    const rc = ri === ring0 ? 0 : RING_COST * (ring.rank + (ring0 == null ? 0 : 1));
    for (let k = 0; k < YAW_STEPS; k++) {
      const step = k === 0 ? 0 : Math.ceil(k / 2) * (k % 2 ? 1 : -1);
      const yaw = wrap(yaw0 + (step * 2 * Math.PI) / YAW_STEPS);
      const off = Math.abs(wrap(yaw - ax));
      const along = off < AXIS_ANGLE || Math.PI - off < AXIS_ANGLE;
      pos.x = mid.x + Math.sin(yaw) * ring.d; pos.y = ring.h + g0; pos.z = mid.z + Math.cos(yaw) * ring.d;
      const hid = hiddenShare(pos, me, it, g0);
      const nearer = itNearer(pos, subject);
      // our cat hides the intruder only from a spot nearer our cat's anchor
      // than the intruder's (half the spots: this is the costly part)
      const a = subject.me[0], b = subject.it[0];
      const itHid = (a.x - pos.x) ** 2 + (a.z - pos.z) ** 2 < (b.x - pos.x) ** 2 + (b.z - pos.z) ** 2
        ? hiddenShare(pos, it, me, g0) : 0;
      const ours = HIDE_COST * (hid + itHid) + (nearer ? NEAR_COST : 0);
      let clutter = 0;
      const front = frontOf(pos, mid, near);
      if (front.length) {
        const view = viewFrom(pos, mid, fovY, lookY);
        const nd = nearDepthFor(view, subject, lookY, aspect, fovY);
        for (const o of front) clutter += frameClutter(pos, view, o, aspect, fovY, bottom, nd);
      }
      list.push({ yaw, ri, behind: nearer || hid >= BEHIND_OURS || itHid >= BEHIND_IT ? 1 : 0, cost: Math.abs(step) + rc + (along ? AXIS_COST : 0) + SIDE_COST * Math.abs(Math.cos(yaw - ax)) + ours + CLUTTER_COST * clutter });
    }
  }
  // Our cat in front comes first, whatever the rest costs: a spot where the
  // intruder stands nearer the camera, or hides a good part of our cat
  // (BEHIND_OURS), or our cat hides most of the intruder (BEHIND_IT, a view
  // down the line from behind our cat), is tried only after every spot where
  // none of that holds (final review: a woods fight on a phone held upright
  // turned to a 3/4 view with the intruder in front, two yaw steps from the
  // current angle, over the side-on view eleven steps round; then, with any
  // sliver of our cat hidden counted, to a view from right behind our cat
  // with the intruder hidden behind it). Then
  // the cheapest; a stable sort: equal costs keep their order, so the choice
  // is deterministic.
  return list.map((c, i) => ({ ...c, i })).sort((p, q) => p.behind - q.behind || p.cost - q.cost || p.i - q.i);
}
