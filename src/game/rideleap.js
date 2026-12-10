// THE LEAP FOR A PLACE'S OWN RIDES (the sleds, skis, carts, boats, Dot, the Reef's mounts and seals, the punt): game/leap.js's arc with the cat, her player and
// the walk's pose window held together, as src/fairleap.js does for the Fairground. A ride says where the target is NOW and what landing means; until then nothing
// is seated, so the ride does not start. `session.leaping` is true on the way (a second ride must not offer itself to a cat in the air); `session.climbT` and
// `session.leapArc` draw the jump (up or down). Cat two on the couch has no session of its own: leave it out and only the body and the player are moved.
// Session-only state: nothing is saved. No clock, no random number.
import { createLeap } from './leap.js';

/** @typedef {{ x: number, y: number, z: number }} Pt */
/** @typedef {{ perched?: unknown, perchHold?: unknown, climbT?: number, leapArc?: { dx: number, dy: number, dz: number } | null, leaping?: boolean, idleTime?: number, reducedMotion?: boolean }} LeapSession */
/** @typedef {{ cat: import('three').Object3D, player?: { perchY?: number, halt?: () => void } | null, session?: LeapSession | null }} Who */
/** @typedef {{ to: () => Pt, land?: () => void, abort?: () => void }} Goal `to` is the cat's world position at the target, now */

/** @param {{ floor: (x: number, z: number) => number, reducedMotion?: boolean }} o */
export function createRideLeap({ floor, reducedMotion = false }) {
  const leap = createLeap();
  const from = { x: 0, y: 0, z: 0 }, out = { x: 0, y: 0, z: 0 };
  let job = /** @type {(Goal & Who & { off: boolean, turn: boolean }) | null} */ (null);

  /** @param {Pt} at @param {boolean} down feet on the ground (the player walks again) */
  function put(at, down) {
    const j = /** @type {NonNullable<typeof job>} */ (job);
    j.cat.position.set(at.x, at.y, at.z);
    if (j.player) { j.player.perchY = down ? 0 : Math.max(0, at.y - floor(at.x, at.z)); j.player.halt?.(); }
  }
  function close() {
    const s = job?.session;
    if (s) { s.leaping = false; s.leapArc = null; }
    job = null;
    leap.cancel();
  }
  return {
    get on() { return !!job; },
    /** On the way onto something (not down off it). */
    get boarding() { return !!job && !job.off; },
    /** The ground a save made in mid-air should name: where she took off from on the way on, where she is going on the way off. @returns {Pt} */
    get spot() { return job?.off ? job.to() : from; },
    /** Take off. `off`: down off a ride to the ground. @param {Who} who @param {Goal} goal @param {boolean} [off] */
    begin(who, goal, off = false) {
      if (job) close();
      const p = who.cat.position, s = who.session;
      from.x = p.x; from.y = p.y; from.z = p.z;
      const to = goal.to();
      const reduced = reducedMotion || !!s?.reducedMotion;
      const j = leap.start(from, to, reduced);
      job = { ...who, ...goal, off, turn: Math.hypot(j.dx, j.dz) > 0.05 };
      who.player?.halt?.();
      if (!s) return;
      s.perched = null; s.perchHold = null; s.leaping = true;
      // the jump's poses and its one landing thump (game/avatar.js). leapArc is climbarc.js's way round (from less to): game/jumpclock.js reads the rise off it
      if (!reduced) { s.climbT = j.dur; s.leapArc = { dx: -j.dx, dy: -j.dy, dz: -j.dz }; }
    },
    /** One frame. true on the frame she lands (`land` has then run). @param {number} dt @returns {boolean} */
    step(dt) {
      const j = job;
      if (!j) return false;
      if (j.session?.perched) { const { abort } = j; close(); abort?.(); return false; } // something else has put her somewhere: that wins
      const landed = leap.step(dt, j.to(), floor, out);
      put(out, landed && j.off);
      if (j.session) j.session.idleTime = 0;
      if (j.turn && !landed) j.cat.rotation.set(0, leap.yaw, 0);
      if (!landed) return false;
      const { land } = j;
      close();
      land?.();
      return true;
    },
    /** The walk or the place ends in mid-air: down off a ride she is put where she was going, on the way onto one back where she stood. */
    finish() {
      const j = job;
      if (!j) return;
      put(j.off ? j.to() : from, j.off || from.y - floor(from.x, from.z) < 0.01);
      if (j.session) j.session.climbT = 0;
      const { abort } = j;
      close();
      abort?.();
    },
  };
}

/** THE CAMERA ON THE WAY DOWN. A ride holds the camera wider than the walk does; dropping that in one frame is a jump of a metre or two as she gets off. `keep` after the
 * ride has framed her, `ease` on each frame after (the walk's camera has just been placed): the ride's framing is handed back as the ride's weight `w` runs out. */
export function createCameraHandback() {
  const rel = { x: 0, y: 0, z: 0 };
  let quat = /** @type {import('three').Quaternion | null} */ (null);
  let w0 = 0;
  return {
    /** @param {import('three').Camera} camera @param {Pt} at the cat @param {number} w the ride's framing weight, 0..1 */
    keep(camera, at, w) {
      const p = camera.position;
      rel.x = p.x - at.x; rel.y = p.y - at.y; rel.z = p.z - at.z;
      quat = quat ? quat.copy(camera.quaternion) : camera.quaternion.clone();
      w0 = w;
    },
    /** @param {import('three').Camera | null} camera @param {Pt} at @param {number} w */
    ease(camera, at, w) {
      if (!camera || !quat || !(w0 > 0)) return;
      const k = Math.min(1, w / w0);
      if (!(k > 0)) { w0 = 0; return; }
      const p = camera.position;
      p.set(p.x + (at.x + rel.x - p.x) * k, p.y + (at.y + rel.y - p.y) * k, p.z + (at.z + rel.z - p.z) * k);
      camera.quaternion.slerp(quat, k);
    },
  };
}
