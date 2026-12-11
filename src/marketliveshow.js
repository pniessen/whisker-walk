// The Market Square's life: what each stall shows (the figure's yaw, the bubble,
// the arm, the broom) and the rhythm's sway. Split out of marketlive.js's
// createMarketLive (engineering review F); the behaviour is the same.
import * as THREE from 'three';
import { MARKET, stallPhase } from './marketrules.js';

export const MARKET_LOOK = Object.freeze({
  BUBBLE_W: 0.5,     // m, the bubble's width (and height: its texture is square)
  BUBBLE_UP: 0.35,   // m, from the top of the stall's roof and sign (or the crown, if higher) to the bubble's middle
  BUBBLE_ORDER: 10,  // its renderOrder: drawn after the square (still depth-tested)
  BUBBLE_FORWARD: 0.6, // m, from the stallholder's spot toward the counter
  BOB: 0.025,        // m, how far the bubble bobs either way
  BOB_W: 3.1,        // rad/s
  SWAY: 0.32,        // rad, how far a serving arm swings out from its rest
  SWAY_W: 1.7,       // rad/s, the serving sway
  BUSY_SWAY: 0.18,   // rad, the quicker, smaller sway of a busy stallholder (wrapping up)
  BUSY_W: 4.2,       // rad/s
  SWAY_RAMP: 0.4,    // s: a guarded stallholder's sway grows in from rest at each phase's start and dies away before its end
  // the sneak (Task 12)
  TURN_RATE: 2 * Math.PI, // rad/s: how fast a stallholder turns to a cooed cat, to the front for a shoo, and back to the rhythm
  COO_TURN: Math.PI / 3,  // rad: the furthest a cooing stallholder turns off front to face her
  SHOO_ARM: 1.1,     // rad, the broom arm raised out from its rest
  SHOO_WIGGLE: 0.1,  // rad, its wave
  SHOO_IN: 0.15,     // s, the arm going up
  SHOO_OUT: 0.25,    // s, and coming down at the shoo's end
  WAVE_W: 9,         // rad/s, the broom's wave over the counter
  BROOM_Y: 1.7,      // m, the height its head is waved at
  BROOM_BOB: 0.06,   // m, up and down with the wave
  BROOM_MID: 0.25,   // the middle of its swing along the counter, a share of half the stall's width (her treat's side)
  BROOM_SWING: 0.4,  // and how far it swings either way, the same share
  BROOM_BACK: 0.15,  // m, behind the counter's front line: the head waves over the counter
});

// The broom's tip is kept inside this much of the stall's footprint: `side`
// in from each end, `back` in from the back, at most `front` out past the
// counter's front line (a cat's centre never comes closer than d/2 + 0.45).
const BROOM_BOX = Object.freeze({ side: 0.15, back: 0.1, front: 0.2 });
const DOWN = new THREE.Vector3(0, -1, 0); // the broom's head end, in its own frame
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _grip = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _qArm = new THREE.Quaternion();
const _qW = new THREE.Quaternion();
const _slab = { in: 0, out: Infinity };
/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ id: Parameters<typeof stallPhase>[0], look: { facing: number, phase: string, k: number, watching: boolean, bubble: boolean }, cooing: unknown, shooT: number, phase: string, watching: boolean, bubble: boolean, facing: number }} StallState */
/** @typedef {{ k: { arm: THREE.Object3D }, rest: number, phi: number }} ServeRow */
/** @typedef {{ st: StallState, k: { group: THREE.Object3D, arm: THREE.Object3D }, yaw: number, chasing: boolean, held: number, shownYaw: number, bubble: THREE.Object3D, base: number, phi: number, rest: number, armR: number, backT: number, cooRec: Spot | null | undefined, plan: { face: Spot, at: Spot, w: number, d: number }, broomLen: number, offset: number, serveS: number }} MarketRow */
// narrows _slab to where g + s*u stays within [lo, hi] (one axis of a box)
function slab(/** @type {number} */ g, /** @type {number} */ u, /** @type {number} */ lo, /** @type {number} */ hi) {
  if (Math.abs(u) < 1e-9) { if (g < lo || g > hi) _slab.in = Infinity; return; }
  let a = (lo - g) / u;
  let b = (hi - g) / u;
  if (a > b) { const c = a; a = b; b = c; }
  if (a > _slab.in) _slab.in = a;
  if (b < _slab.out) _slab.out = b;
}
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/**
 * The stalls' look: show (one guarded stall's frame) and rhythm (every arm's sway).
 */
export function createShow(/** @type {{ reducedMotion: boolean }} */ E, /** @type {{ keepers: Record<string, { broom: THREE.Object3D }>, treatRows: MarketRow[], serveRows: ServeRow[] }} */ parts) {
  const { reducedMotion } = E;
  const { keepers, treatRows, serveRows } = parts;

  // ---- What the stall shows: the figure's yaw, the bubble, the arm, the broom.
  function show(/** @type {MarketRow} */ row, /** @type {number} */ dt, /** @type {number} */ clock) {
    const st = row.st;
    const look = st.look;
    const k = row.k;
    const rhythmYaw = row.yaw + look.facing * Math.PI;
    const override = st.cooing !== null || st.shooT > 0;
    let yaw = rhythmYaw;
    if (override || row.chasing) {
      // the coo turns her to the cat and the shoo to the front, at a steady
      // turn; afterwards she turns back to wherever the rhythm has got to
      if (!row.chasing) { row.chasing = true; row.held = row.shownYaw; }
      const target = st.cooing ? cooYaw(row) : st.shooT > 0 ? row.yaw : rhythmYaw;
      const d = wrap(target - row.held);
      const most = MARKET_LOOK.TURN_RATE * dt;
      if (!override && Math.abs(d) <= most) { row.chasing = false; yaw = rhythmYaw; }
      else {
        row.held = row.yaw + wrap(row.held + Math.max(-most, Math.min(most, d)) - row.yaw);
        yaw = row.held;
      }
    }
    row.shownYaw = yaw;
    k.group.rotation.y = yaw;
    st.phase = look.phase;
    st.watching = look.watching && !st.cooing && !(row.backT > 0);
    st.bubble = look.bubble && !st.cooing;
    st.facing = Math.abs(wrap(yaw - row.yaw)) / Math.PI;
    row.bubble.visible = st.bubble;
    row.bubble.position.y = reducedMotion ? row.base : row.base + MARKET_LOOK.BOB * Math.sin(clock * MARKET_LOOK.BOB_W + row.phi);
    // the arm: the rhythm's sway, or the shoo's raised, waving arm eased in and out
    const broom = keepers[st.id].broom;
    if (st.shooT > 0) {
      const age = MARKET.SHOO_S - st.shooT;
      const env = smooth(age / MARKET_LOOK.SHOO_IN) * smooth(st.shooT / MARKET_LOOK.SHOO_OUT);
      const wave = reducedMotion ? 0 : Math.sin(age * MARKET_LOOK.WAVE_W);
      const up = row.rest + MARKET_LOOK.SHOO_ARM + MARKET_LOOK.SHOO_WIGGLE * wave;
      k.arm.rotation.z = row.rest + row.armR + env * (up - row.rest - row.armR);
      broom.visible = true;
      aimBroom(row, broom, age, wave);
    } else {
      k.arm.rotation.z = row.rest + row.armR;
      broom.visible = false;
    }
  }

  // the coo's yaw: from the stallholder's spot to the cat, at most 60° off front
  function cooYaw(/** @type {MarketRow} */ row) {
    const rec = row.cooRec;
    if (!rec) return row.yaw;
    const a = Math.atan2(rec.x - row.k.group.position.x, rec.z - row.k.group.position.z);
    return row.yaw + Math.max(-MARKET_LOOK.COO_TURN, Math.min(MARKET_LOOK.COO_TURN, wrap(a - row.yaw)));
  }

  // The broom, held at the hand, points its head up and over the counter: the
  // tip is kept inside the stall's footprint (BROOM_BOX), above the counters
  // and the cobbles, so it never reaches a cat in front.
  function aimBroom(/** @type {MarketRow} */ row, /** @type {THREE.Object3D} */ broom, /** @type {number} */ age, /** @type {number} */ wave) {
    const plan = row.plan;
    const fx = plan.face.x, fz = plan.face.z;
    const L = row.broomLen;
    row.k.group.updateMatrixWorld(true);
    const arm = row.k.arm;
    arm.matrixWorld.decompose(_p, _qArm, _s);
    _grip.copy(broom.position).applyMatrix4(arm.matrixWorld);
    // the grip in the stall's own frame
    const dx = _grip.x - plan.at.x, dz = _grip.z - plan.at.z;
    const glx = dx * -fz + dz * fx, glz = dx * fx + dz * fz;
    // where the head is waved: over the counter's front, swinging along it
    const lxT = (plan.w / 2) * (MARKET_LOOK.BROOM_MID + MARKET_LOOK.BROOM_SWING * wave);
    const lzT = plan.d / 2 - MARKET_LOOK.BROOM_BACK;
    const yT = MARKET_LOOK.BROOM_Y + (reducedMotion ? 0 : MARKET_LOOK.BROOM_BOB * Math.sin(age * MARKET_LOOK.WAVE_W * 2));
    const vu = Math.max(0.05, Math.min(0.95, (yT - _grip.y) / L));
    let H = L * Math.sqrt(1 - vu * vu);
    let ux = lxT - glx, uz = lzT - glz;
    const ul = Math.hypot(ux, uz);
    if (ul > 1e-9) { ux /= ul; uz /= ul; } else { ux = 0; uz = 1; }
    // keep the tip inside the box along that line (slab clip)
    const hx = plan.w / 2 - BROOM_BOX.side;
    _slab.in = 0;
    _slab.out = Infinity;
    slab(glx, ux, -hx, hx);
    slab(glz, uz, -plan.d / 2 + BROOM_BOX.back, plan.d / 2 + BROOM_BOX.front);
    if (_slab.in <= _slab.out) H = Math.min(L, Math.max(_slab.in, Math.min(_slab.out, H)));
    const v = Math.sqrt(Math.max(0, L * L - H * H));
    const dlx = ux * H, dlz = uz * H;
    _dir.set((dlx * -fz + dlz * fx) / L, v / L, (dlx * fx + dlz * fz) / L).normalize();
    _qW.setFromUnitVectors(DOWN, _dir);
    broom.quaternion.copy(_qArm).invert().multiply(_qW);
  }

  // ---- The rhythm (Task 11): each guarded stall's phase and its arm's sway. ----
  function rhythm(/** @type {number} */ clock) {
    for (let i = 0; i < treatRows.length; i++) {
      const r = treatRows[i];
      const st = r.st;
      const look = /** @type {{ phase: string, k: number }} */ (stallPhase(st.id, r.offset, clock, st.look));
      // serving and busy sway, each grown in from rest and back to it inside its
      // phase, so no phase change makes the arm jump; still through the turns
      let swing = 0;
      if (!reducedMotion && (look.phase === 'serve' || look.phase === 'busy')) {
        const len = look.phase === 'serve' ? r.serveS : MARKET.BUSY_S;
        const u = look.k * len;
        const env = smooth(Math.min(u, len - u) / MARKET_LOOK.SWAY_RAMP);
        swing = env * (look.phase === 'serve'
          ? MARKET_LOOK.SWAY * (0.5 - 0.5 * Math.cos(clock * MARKET_LOOK.SWAY_W + r.phi))
          : MARKET_LOOK.BUSY_SWAY * (0.5 - 0.5 * Math.cos(clock * MARKET_LOOK.BUSY_W + r.phi)));
      }
      r.armR = swing;
    }
    for (let i = 0; i < serveRows.length; i++) {
      const r = serveRows[i];
      r.k.arm.rotation.z = reducedMotion ? r.rest
        : r.rest + MARKET_LOOK.SWAY * (0.5 - 0.5 * Math.cos(clock * MARKET_LOOK.SWAY_W + r.phi));
    }
  }

  return { show, rhythm };
}
