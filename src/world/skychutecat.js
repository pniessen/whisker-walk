// Skyreach's parachute, one cat's ride (off with ?skychute=0; a lazy file, skychutestage.js only): her chute state (skychute.js), the parachute she wears
// (skychuteparts.js), her shadow and her riding pose. The same for cat one and cat two: nothing here knows which cat it is, or reads the walk.
//   * wear(id) buckles a chute from the rack on her back; after a jump's landing the pack is used and goes back on the rack (worn = null).
//   * start(kind, x, z) begins the spiral up, the spiral down or the jump; step() moves it one frame and returns its events; end() places her at once.
//   * pose(cat, t) is her cat's userData.rideDo while she rides: legs out in the leap, dangling in the drift, the tail a rudder, a tug at the pop.
// Lengths in the pose are in the cat's own frame. Reduced motion: a still pose (no sway, no wriggle); the rules place her at once anyway.
import { CHUTE, startUp, startDown, startJump, stepChute, foldChute, yawOf } from './skychute.js';
import { canopyShape, createCanopy, createShadow } from './skychuteparts.js';
import { CHUTES } from './skychuteplan.js';
import { applyStride } from '../cat/stride.js';

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.min(b, Math.max(a, v));
/** The pose's numbers (rad): the leap's legs, the drift's dangle and sway, the tail's rudder per link, the pop's tug, the body's roll into a turn. */
export const CHUTE_POSE = Object.freeze({ leapFront: 0.95, leapHind: -0.85, leapOut: 0.18, dangle: 0.12, sway: 0.1, out: 0.12, bend: 0.25, rudder: 0.16, tug: 0.3, roll: 0.22, headUp: 0.18 });

/** @typedef {ReturnType<typeof startJump>} Chute */
/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ userData: { parts?: { legs?: import('three').Object3D[], body: import('three').Object3D, head: import('three').Object3D, tailPivots: import('three').Object3D[] } } }} PosedCat */

/** One cat's parachute. @param {import('three').Object3D} scene @param {{ reduced?: boolean }} [o] */
export function createChuteCat(scene, o = {}) {
  const reduced = !!o.reduced;
  let st = /** @type {Chute | null} */ (null);
  let worn = /** @type {string | null} */ (null);
  let canopy = /** @type {ReturnType<typeof createCanopy> | null} */ (null);
  const shadow = createShadow(scene);
  let popAge = 9, lean = 0, lastYaw = NaN, wriggle = 0;

  function wear(/** @type {string | null} */ id) {
    const chute = CHUTES.find((c) => c.id === id) ?? null;
    worn = chute ? chute.id : null;
    if (chute && canopy?.chute.id !== chute.id) { canopy?.dispose(); canopy = createCanopy(scene, chute, reduced); }
  }

  /** The legs, body, head and tail over the walk's pose (it writes them all afresh next frame). @param {PosedCat} cat @param {number} t */
  function pose(cat, t) {
    const parts = cat.userData.parts;
    if (!st || !parts?.legs?.[0]?.userData.folds || !((parts.tailPivots?.length ?? 0) >= 5)) return; // Hagrid hangs in his plain pose
    const P = CHUTE_POSE, ph = st.phase;
    if (ph !== 'leap' && ph !== 'drift' && ph !== 'wriggle') return;
    const w = reduced ? 0 : t;
    const { body, head, tailPivots } = parts;
    /** @type {import('three').Object3D[]} */ (parts.legs).forEach((leg, i) => {
      const front = i < 2, side = Math.sign(leg.userData.hipX || (i % 2 ? 1 : -1));
      if (ph === 'leap') { applyStride(leg, 0); leg.rotation.set(front ? P.leapFront : P.leapHind, 0, side * P.leapOut); return; }
      if (ph === 'drift') { applyStride(leg, P.bend); leg.rotation.set(P.dangle * (front ? 1 : -1) + P.sway * Math.sin(w * 1.7 + i * 1.3), 0, side * P.out); return; }
      leg.rotation.x += 0.3 * Math.sin(w * 12 + i * 1.6) * wriggle; // the wriggle out from under the cloth
    });
    const tug = ph === 'drift' ? P.tug * Math.max(0, 1 - popAge / 0.45) * Math.sin(Math.min(1, popAge / 0.45) * Math.PI) : 0;
    if (ph === 'wriggle') { body.rotation.z += 0.12 * Math.sin(w * 10) * wriggle; return; }
    body.rotation.x += -tug + (ph === 'leap' ? -0.12 : 0);
    body.rotation.z += P.roll * lean;
    head.rotation.x += -P.headUp - tug * 0.5;
    for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y = -P.rudder * lean + (ph === 'drift' ? 0.05 * Math.sin(w * 1.4 - i * 0.6) : 0);
  }

  return {
    get st() { return st; },
    get worn() { return worn; },
    get riding() { return !!st && st.phase !== 'done'; },
    /** Where she is drawn above the grass while she rides (0 when not). */
    get lift() { return st && st.phase !== 'done' ? st.y : 0; },
    wear,
    pose,
    /** Begin a ride (a jump needs a chute on). @param {'up' | 'down' | 'jump'} kind @param {number} x @param {number} z */
    start(kind, x, z) {
      if (st && st.phase !== 'done') return false;
      if (kind === 'jump' && !worn) return false;
      st = kind === 'up' ? startUp(x, z, { reduced }) : kind === 'down' ? startDown(x, z, { reduced }) : startJump(x, z, { reduced, chute: /** @type {string} */ (worn) });
      popAge = 9; lean = 0; lastYaw = NaN; wriggle = 0;
      return true;
    },
    /** One frame of the ride. @param {unknown} dt @param {XZ | null} aim @param {XZ[]} taken @returns {string[]} */
    step(dt, aim, taken) {
      if (!st || st.phase === 'done') return [];
      const ev = stepChute(st, dt, aim, taken);
      const d = Math.max(0, Number.isFinite(dt) ? /** @type {number} */ (dt) : 0);
      popAge = ev.includes('pop') ? 0 : popAge + d;
      const yaw = yawOf(st);
      if (Number.isFinite(lastYaw) && d > 0) { const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)) / d; lean += (clamp(turn * 0.5, -1, 1) - lean) * Math.min(1, d * 4); }
      lastYaw = yaw;
      wriggle = st.phase === 'wriggle' ? Math.sin(Math.PI * Math.min(1, st.t / CHUTE.wriggleSec)) : 0;
      if (st.kind === 'jump' && ev.includes('out')) worn = null; // the pack is used: back to the rack
      return ev;
    },
    fold() { return foldChute(st); },
    /** Place her at once (a hidden tab, leaving the place). @param {XZ[]} [taken] @returns {string[]} */
    end(taken = []) {
      if (!st || st.phase === 'done') return [];
      const ev = stepChute(st, CHUTE.hitchSec, null, taken);
      if (st.kind === 'jump' && ev.includes('out')) worn = null;
      return ev;
    },
    /** Draw her chute and shadow at where her cat is drawn. @param {number} x @param {number} y @param {number} z @param {number} yaw @param {number} size @param {number} t @param {number} dt */
    draw(x, y, z, yaw, size, t, dt) {
      const ph = st?.phase ?? 'done';
      const live = !!st && ph !== 'done';
      if (canopy) {
        const shape = live && st ? canopyShape(st, CHUTE) : { show: false, sxz: 0, sy: 0, sink: 0, slide: 0, cords: false, pack: !!worn };
        canopy.draw({ x, y, z, yaw, size, shape, lean: reduced ? 0 : -0.3 * lean, pitch: st && st.swoop > 0 ? 0.25 : 0, t, dt, worn: !!worn && (!st || st.kind !== 'jump' || ph !== 'done'), popAge });
      }
      shadow.draw(x, z, y, live && (ph === 'leap' || ph === 'drift'));
    },
    dispose() { canopy?.dispose(); canopy = null; shadow.dispose(); st = null; worn = null; },
  };
}
