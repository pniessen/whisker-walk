// PAWS THAT STAY PLANTED (cat motion, planted paws round 3; 2026-12-21). Look only.
//
// gait.js swings each leg on a clock, so a paw that is on the ground only stays put while the
// speed is steady and the leg is the length the stride was tuned for: the hind paws crept a couple
// of centimetres a step, a start, a stop or a turn dragged every paw, and a cat that stopped eased her legs home
// with the paws still on the ground. Here, each paw that is on the ground is held at the place
// the ground gave it (its anchor, in the cat's own frame): every frame the anchor moves as the
// ground moves under the cat (the group's own position and heading, read, never written) and
// the leg's hip angles (rotation x: fore and aft, z: sideways) are solved to put the paw back
// on it. The body travels over the paw; nothing the pose gave the body, head or tail moves.
//   held      on the ground (the gait's stance, or standing): the paw is at its anchor. If the
//             ground runs out of the leg's reach (a longer stride than the gait's) it steps ahead
//   fading    the gait lifts it: over `fade` s its offset from the anchor eases away, on the
//             gait's own pose (so it lifts and swings as before); a far one lifts as it goes
//   free      in the air: the gait's own pose, untouched
//   stepping  standing (a stop, a turn on the spot): the paw lifts, goes to its home spot under
//             the hip and is put down in `step` s; at most two at a time, a diagonal pair, so
//             the others stay planted. A cat that stops finishes with her last paws placed.
// A leg is written only when its paw is not already where it should be: a cat that stands still
// is posed exactly as before. A walk the group's position does not follow (a test pose that sets
// a speed and no place) is left to the gait, and to the settle after it.
// Measured by test/helpers/pawdrift.js (test/pawdrift.test.js pins the numbers).
// Two stages, in the order of the frame: plantBegin (the state: moves the anchors, decides the
// steps, lifts a stepping paw by the stride's bend) runs where startStopCat does, before
// strideLegs; plantEnd (the angles) runs where turnLegs does, after the long-leg fit and the
// turn's lean, so it sees the paw where it is drawn. Her own cat and the others in a walk, a
// kitten (the group's scale is allowed for) and an elder cat alike. A crowd cat (a simple
// build: strays, clan cats) keeps its simpler walk. Allocates nothing after the first frame.

import * as THREE from 'three';
import { startStopCat } from './startstop.js';
import { turnLegs } from './turn.js';
import { strideLift } from './stride.js';

export const PLANT = Object.freeze({
  fade: 0.05, step: 0.12, stepBend: 0.55, lead: 0.15, // s: a let-go paw's fade, a step's length; the step's lift (the stride's bend), and how far ahead of her turn it lands (s)
  stepOff: 0.07, stepSettle: 0.025, // m: how far a paw may stand from its home spot before a standing cat steps it, while she turns and once she is still
  reach: 0.74, leanReach: 0.4, // the leg's fore-aft and sideways swing past which a paw is let go (rad)
  turnOn: 0.5, // rad/s: a cat that comes out of another pose is left to it until she walks or turns this fast,
  still: 1e-5, stillFrames: 15, near: 0.015, // or her paw has been home (within this, m) and still (this much a frame, m) for this many frames
  flight: 0.02, // the stair climb's share above which the old gait keeps the stairs
  jump: 1.5, // m: a move this far in a frame is a teleport, not a walk
  treadHold: 0.4, treadmill: 0.25, // s, share: a walk the group's own position does not follow (less than this share of her speed) is left to the gait for this long
  scuff: 0.004, scuffLift: 30, // a paw that moved over the ground more than this (m) last frame lifts by this much per metre
  shift: 0.03, // rad: the body's roll over the planted side while a paw steps
  idle: 1e-6, aim: 0.5, liftOff: 0.04, // the offset (m) from which a let-go paw lifts in full
  over: 0.12, // the swing (rad) past the gait's own at which a walking paw takes a step
});

const HELD = 0, FADING = 1, FREE = 2, STEP = 3;
const TAU = 2 * Math.PI;
/** @param {number} a */
const wrap = (a) => a - TAU * Math.round(a / TAU);
/** @param {number} x */
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** @typedef {{ s: number, k: number, ax: number, az: number, sx: number, sz: number, tx: number, tz: number, hx: number, hz: number, u: number, dx: number, dz: number, gx: number, gz: number, fx: number, fz: number, sc: number, lk: number, init: boolean, quiet: boolean, first: boolean, still: number, fromGait: boolean, cap: boolean, walk: boolean, aim: boolean, over: boolean }} PawRec */
/** @typedef {{ t: number, on: boolean, pending: boolean, walking: boolean, reduced: boolean, px: number, py: number, pz: number, yaw: number, w: number, dt: number, treadT: number, vel: number, mx: number, mz: number, paws: PawRec[] }} PlantRecord */

const newPaw = () => ({ s: HELD, k: 1, ax: 0, az: 0, sx: 0, sz: 0, tx: 0, tz: 0, hx: 0, hz: 0, u: 0, dx: 0, dz: 0, gx: 0, gz: 0, fx: 0, fz: 0, sc: 0, lk: 0, init: true, quiet: false, first: true, still: 0, fromGait: false, cap: false, walk: false, aim: false, over: false });
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();

// The paw's centre in the cat's frame as the leg stands now (into _v).
/** @param {THREE.Object3D} leg */
function pawSpot(leg) {
  _m.compose(leg.position, leg.quaternion, leg.scale);
  return _v.copy(leg.userData.paw.position).applyMatrix4(_m);
}

// Stage 1: move the anchors with the ground, run the steps, lift the stepping paws.
/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} speed @param {boolean} reduced */
export function plantBegin(cat, state, t, speed, reduced) {
  const ud = cat.userData, legs = /** @type {THREE.Object3D[] | undefined} */ (ud.parts?.legs);
  if (!legs?.[0]?.userData.folds || legs[0].userData.stride?.steps || ud.plantOff) return; // cats with folds only; a crowd cat keeps its simple walk (plantOff: the before pictures and their table switch it off)
  /** @type {PlantRecord} */
  let r = ud.plant;
  if (!r) r = ud.plant = { t, on: false, pending: false, walking: false, reduced, px: cat.position.x, py: cat.position.y, pz: cat.position.z, yaw: cat.rotation.y, w: 0, dt: 0, treadT: -1e9, vel: 0, mx: 0, mz: 0, paws: [0, 1, 2, 3].map(newPaw) };
  const dt = t - r.t;
  r.t = t;
  r.pending = false;
  const busy = (ud.jumpClock?.tau ?? -1) >= 0 || Math.abs(ud.stairClimb?.s ?? 0) > PLANT.flight; // landing (the give), or on a flight of stairs: the old gait
  if (state !== 'follow' || busy) { r.on = false; remember(r, cat); return; }
  r.walking = speed > 0.1;
  if (r.walking) { // a walk the group's own position does not follow (a test pose, a treadmill) is left to the gait, and the settle after it
    const k = 1 / (cat.scale.x || 1);
    groundShift(r, cat, k);
    if (dt >= 0 && dt <= 0.25 && _w.z <= PLANT.treadmill * speed * dt * k) r.treadT = t; // (her first frame too: nothing says yet that she moves)
  }
  if (t - r.treadT < PLANT.treadHold) { r.on = false; remember(r, cat); return; }
  const fresh = !r.on || dt < 0 || dt > 0.25;
  r.on = true; r.pending = true; r.reduced = reduced; r.dt = dt;
  const dyaw = wrap(cat.rotation.y - r.yaw);
  if (fresh) r.mx = r.mz = 0;
  else {
    const k = 1 / (cat.scale.x || 1);
    moveAnchors(r, cat, speed * dt * k, dyaw, k);
    if (dt > 0) r.w += (dyaw / dt - r.w) * 0.3;
  }
  r.vel = speed / (cat.scale.x || 1);
  remember(r, cat);
  for (let i = 0; i < 4; i++) {
    const L = r.paws[i], ud2 = legs[i].userData;
    if (fresh) { // she starts, or comes out of another pose: a walking paw on the ground is held where it is; a standing one is left to the pose (a nap, a landing's give) until she walks or turns
      L.init = true; L.fromGait = false; L.cap = false; L.walk = false; L.over = false;
      L.quiet = !r.walking; L.first = true; L.sc = 0;
      L.s = r.walking ? (ud2.stance ? HELD : FREE) : FREE;
      L.k = L.s === HELD ? 1 : 0;
      continue;
    }
    advance(L, r.walking ? +(ud2.stance === 1 && !strideLift(ud2.gait, ud2.gaitAmp)) : -1, dt); // on the ground, and its heel not yet lifting
    const air = L.s === STEP ? L.u : L.s === FADING ? 1 - L.k : -1, size = L.s === STEP ? 1 : L.lk; // a stepping paw, or one the gait lifts from far off its anchor, lifts as it moves
    if (L.s !== HELD && L.s !== STEP && !reduced && L.sc > PLANT.scuff) ud2.bend = Math.max(ud2.bend ?? 0, Math.min(PLANT.stepBend, L.sc * PLANT.scuffLift)); // a paw skimming the ground lifts
    if (air >= 0 && !reduced) ud2.bend = Math.max(ud2.bend ?? 0, PLANT.stepBend * size * Math.sqrt(Math.sin(Math.PI * Math.min(1, air))));
    if (L.s === STEP && !reduced && !L.walk) ud.parts.body.rotation.z += (ud2.hipX < 0 ? -1 : 1) * PLANT.shift * Math.sin(Math.PI * Math.min(1, L.u)); // her weight goes over the paws that stay down
  }
  if (!fresh && !r.walking) startStep(r);
}

// Where the old spot is, from where the cat stands now, in her own frame (into _w, scaled by k; +z is back). The tilt of the group on a slope is allowed for.
const _w = new THREE.Vector3(), _qi = new THREE.Quaternion();
/** @param {PlantRecord} r @param {THREE.Object3D} cat @param {number} k */
function groundShift(r, cat, k) {
  _w.set(r.px - cat.position.x, r.py - cat.position.y, r.pz - cat.position.z).applyQuaternion(_qi.copy(cat.quaternion).invert()).multiplyScalar(k);
}

// Where the cat stands, for the next frame.
/** @param {PlantRecord} r @param {THREE.Object3D} cat */
function remember(r, cat) {
  r.px = cat.position.x; r.py = cat.position.y; r.pz = cat.position.z; r.yaw = cat.rotation.y;
}

// The anchors, in the cat's frame, after the cat moved to where it is now: the same ground points.
// `ahead` is her speed's distance, used after a jump in her position.
/** @param {PlantRecord} r @param {THREE.Object3D} cat @param {number} ahead @param {number} dyaw @param {number} k */
function moveAnchors(r, cat, ahead, dyaw, k) {
  groundShift(r, cat, k);
  let gx = _w.x, gz = _w.z; // the ground's move in her new frame (+z: back)
  const far = Math.abs(gx) + Math.abs(gz) > PLANT.jump * k;
  if (far) { for (const L of r.paws) L.init = true; gx = 0; gz = ahead; } // a teleport: stand where she lands
  r.mx = gx; r.mz = gz;
  const c = Math.cos(dyaw), s = Math.sin(dyaw);
  for (const L of r.paws) {
    if (L.s === FREE) continue;
    const ax = L.ax * c - L.az * s + gx; L.az = L.ax * s + L.az * c + gz; L.ax = ax;
    const bx = L.sx * c - L.sz * s + gx; L.sz = L.sx * s + L.sz * c + gz; L.sx = bx;
    const tx = L.tx * c - L.tz * s + gx; L.tz = L.tx * s + L.tz * c + gz; L.tx = tx;
  }
}

// One paw's state for a frame. stance: the gait's 1 (on the ground) or 0 (in the air) while walking, -1 standing.
/** @param {PawRec} L @param {number} stance @param {number} dt */
function advance(L, stance, dt) {
  if (stance >= 0) { // walking
    if (L.s === STEP && !L.walk) { L.s = FREE; L.k = 0; } // a standing step the walk interrupts
    if (L.s === STEP) { // a step the stride's length asked for: the ground ran out of the leg's reach
      L.u += dt / PLANT.step;
      if (L.u >= 1) { L.s = HELD; L.walk = false; L.ax = L.tx; L.az = L.tz; L.over = false; }
    } else if (L.s === HELD && !stance) { L.s = FADING; L.k = 1; L.cap = true; L.lk = Math.min(1, Math.hypot(L.ax - L.gx, L.az - L.gz) / PLANT.liftOff); } // the gait lifts it: from its anchor over to its own pose
    else if (L.s === HELD && L.over) { L.s = STEP; L.walk = true; L.aim = true; L.u = 0; L.sx = L.ax; L.sz = L.az; L.over = false; }
    else if (L.s === FADING) { L.k -= dt / PLANT.fade; if (L.k <= 0) { L.k = 0; L.s = FREE; } }
    else if (L.s === FREE && stance) { L.s = HELD; L.k = 1; L.init = true; L.over = false; L.quiet = false; }
    return;
  }
  if (L.s === FREE && L.quiet) return; // standing, not yet home: the pose that is bringing her there is in charge
  if (L.s === FADING || L.s === FREE) { L.s = STEP; L.u = 0; L.fromGait = true; L.walk = false; L.over = false; return; } // just stopped, in the air: put down at home
  if (L.s === STEP) {
    L.u += dt / PLANT.step;
    if (L.u >= 1) { L.s = HELD; L.k = 1; L.walk = false; L.ax = L.tx; L.az = L.tz; L.over = false; }
  }
}

// A standing cat: the held paw furthest from home (past stepOff, or out of reach) steps, if none or only its diagonal mate does.
/** @param {PlantRecord} r */
function startStep(r) {
  let busy = -1, n = 0, best = -1, off = /** @type {number} */ (Math.abs(r.w) > 0.3 ? PLANT.stepOff : PLANT.stepSettle);
  for (let i = 0; i < 4; i++) if (r.paws[i].s === STEP) { busy = i; n++; }
  if (n > 1 || (n === 1 && r.paws[3 - busy].s !== HELD)) return;
  for (let i = 0; i < 4; i++) {
    const L = r.paws[i];
    if (L.s !== HELD || L.init) continue; // (a paw just put down has no anchor yet)
    const d = L.over ? 1 : Math.hypot(L.ax - L.hx, L.az - L.hz);
    if (d > off && (n === 0 || i === 3 - busy)) { off = d; best = i; }
  }
  if (best < 0) return;
  const L = r.paws[best], a = r.w * PLANT.lead, c = Math.cos(a), s = Math.sin(a);
  L.s = STEP; L.u = 0; L.fromGait = false; L.sx = L.ax; L.sz = L.az;
  L.tx = L.hx * c + L.hz * s; L.tz = -L.hx * s + L.hz * c; // home, turned ahead of her turn
}

// Stage 2: solve each held, fading or stepping leg's hip angles to put its paw on its spot.
/** @param {THREE.Object3D} cat */
export function plantEnd(cat) {
  /** @type {PlantRecord | undefined} */
  const r = cat.userData.plant;
  if (!r?.on || !r.pending) return;
  r.pending = false;
  const legs = cat.userData.parts.legs;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], L = r.paws[i];
    const p = pawSpot(leg);
    L.gx = p.x; L.gz = p.z;
    const home = leg.userData.rest.pos[leg.userData.rest.paw];
    L.hx = leg.position.x + home.x * leg.scale.x; L.hz = leg.position.z + home.z * leg.scale.z;
    if (L.s === FREE) {
      scuffed(r, L, p.x, p.z);
      if (L.quiet) { // out of another pose, standing: planted where it stands once it is home and still, or as she begins to turn on the spot
        L.still = L.sc < PLANT.still && Math.hypot(p.x - L.hx, p.z - L.hz) < PLANT.near ? L.still + 1 : 0;
        if (L.still >= PLANT.stillFrames || Math.abs(r.w) > PLANT.turnOn) { L.s = HELD; L.k = 1; L.quiet = false; L.init = true; L.still = 0; }
      }
      continue;
    }
    if (L.init) { L.ax = p.x; L.az = p.z; L.init = false; if (L.s === HELD) L.k = 1; }
    if (L.cap) { L.dx = L.ax - p.x; L.dz = L.az - p.z; L.cap = false; }
    if (L.aim) aimStep(r, leg, L);
    if (L.s === STEP && L.fromGait) { L.sx = p.x; L.sz = p.z; L.tx = L.hx; L.tz = L.hz; L.fromGait = false; }
    let x = L.ax, z = L.az;
    if (L.s === FADING) { const k = L.k; x = p.x + L.dx * k; z = p.z + L.dz * k; }
    else if (L.s === STEP) { const u = smooth(L.u); x = L.sx + (L.tx - L.sx) * u; z = L.sz + (L.tz - L.sz) * u; }
    scuffed(r, L, x, z);
    if (Math.abs(x - p.x) + Math.abs(z - p.z) < PLANT.idle) { if (L.s === STEP && L.u >= 1) L.s = HELD; continue; }
    reachPaw(leg, L, x, z, r.walking);
  }
}

// How far the paw moved over the ground since the last frame (m, in her frame): the next frame lifts a paw that skims it.
/** @param {PlantRecord} r @param {PawRec} L @param {number} x @param {number} z */
function scuffed(r, L, x, z) {
  L.sc = L.first ? 0 : Math.hypot(x - L.fx - r.mx, z - L.fz - r.mz);
  L.first = false;
  L.fx = x; L.fz = z;
}

// A step the stride asks for while she walks: forward to where the leg will reach (a share of the gait's swing) as the paw comes down.
/** @param {PlantRecord} r @param {THREE.Object3D} leg @param {PawRec} L */
function aimStep(r, leg, L) {
  L.aim = false;
  const th = Math.min(PLANT.aim, 0.85 * (leg.userData.gaitAmp || 0.3));
  _P.copy(leg.userData.paw.position).multiply(leg.scale);
  const phi = leg.rotation.z, y1 = _P.x * Math.sin(phi) + _P.y * Math.cos(phi);
  L.tx = L.sx; // sideways: where it is
  L.tz = leg.position.z + y1 * Math.sin(th) + _P.z * Math.cos(th) - r.vel * PLANT.step; // the ground runs on under it while it is in the air
}

const _P = new THREE.Vector3();
// Turn the leg at the hip (z, then x) so that its paw's centre is at (x, z) in the cat's frame, within the joints' reach.
/** @param {THREE.Object3D} leg @param {PawRec} L @param {number} x @param {number} z @param {boolean} walking */
function reachPaw(leg, L, x, z, walking) {
  _P.copy(leg.userData.paw.position).multiply(leg.scale);
  const px = _P.x, py = _P.y, pz = _P.z;
  const R1 = Math.hypot(px, py), b = Math.atan2(py, px);
  const c1 = Math.max(-1, Math.min(1, (x - leg.position.x) / R1)), a1 = Math.acos(c1);
  const f1 = wrap(a1 - b), f2 = wrap(-a1 - b);
  let phi = Math.abs(f1) < Math.abs(f2) ? f1 : f2;
  const phiRaw = phi;
  phi = Math.max(-PLANT.leanReach, Math.min(PLANT.leanReach, phi));
  const y1 = px * Math.sin(phi) + py * Math.cos(phi);
  const R2 = Math.hypot(y1, pz), al = Math.atan2(pz, y1);
  const sn = Math.max(-1, Math.min(1, (z - leg.position.z) / R2)), as = Math.asin(sn);
  const t1 = wrap(as - al), t2 = wrap(Math.PI - as - al);
  const th = Math.abs(t1) < Math.abs(t2) ? t1 : t2;
  L.over = Math.abs(th) > (L.s !== STEP && walking ? Math.min(PLANT.reach, (leg.userData.gaitAmp || 0.3) + PLANT.over) : PLANT.reach) || Math.abs(phiRaw) > PLANT.leanReach;
  leg.rotation.z = phi;
  leg.rotation.x = Math.max(-PLANT.reach - 0.06, Math.min(PLANT.reach + 0.06, th));
}

// The hill's layer (cat/slope.js) is a lazy stage: loaded the first frame a cat is given ground that is not flat (a flat map never loads it).
/** @type {typeof import('./slope.js') | null} */
let slope = null;
/** @type {Promise<typeof import("./slope.js") | null> | null} */
let loading = null;
export function loadSlope() { return loading ??= import('./slope.js').then((m) => (slope = m), () => null); } // (a chunk that fails to load leaves the hill as it was)

// What animator.js calls in place of startStopCat and turnLegs: the same, then the planted paws.
/** @type {typeof startStopCat} */
export function startStopPlant(cat, state, t, moveSpeed, reducedMotion) {
  startStopCat(cat, state, t, moveSpeed, reducedMotion);
  plantBegin(cat, state, t, moveSpeed, reducedMotion);
  if (slope) slope.slopeBegin(cat, state, t, moveSpeed, reducedMotion); // a hill's posture (cat/slope.js), before the stride
  else if (cat.userData.slopeGround && !cat.userData.slopeGround.flat) loadSlope(); // (until it has loaded, a hill is walked as before)
}
/** @param {THREE.Object3D} cat */
export function turnLegsPlant(cat) {
  turnLegs(cat);
  plantEnd(cat);
  slope?.slopeEnd(cat); // each paw on the ground under it
}
