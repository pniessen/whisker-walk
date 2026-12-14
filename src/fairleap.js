// The Fairground's leaps in (src/fairlive.js): from where she stands to a seat, the gallery's chute or a deck perch, along
// the shared arc (game/leap.js), drawn as a jump (session.climbT is the pose window, session.leapArc says how far and how
// high: game/jumpclock.js picks the poses from it). It owns the arc and its target; fairlive.js owns what landing means.
import { createLeap } from './game/leap.js';

/** @typedef {{ x: number, y: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, y: number }} Spot */
/** @typedef {{ climbT?: number, leapArc?: { dx: number, dy: number, dz: number } | null }} PoseWindow */
/** @typedef {import('./coop/rides.js').RideSpot} RideSpot */
/** @param {{ gy: (x: number, z: number) => number, reducedMotion: boolean }} o */
export function createFairLeap({ gy, reducedMotion }) {
  const leap = createLeap();
  let end = /** @type {{ kind: 'seat' | 'slide' | 'perch', rec: RideSpot } | null} */ (null);
  const from = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, out = { x: 0, y: 0, z: 0 };
  /** The record's place in the world, now (a seat may be moving). @param {Spot} rec @param {Pt} p */
  const aim = (rec, p) => { p.x = rec.x; p.z = rec.z; p.y = gy(rec.x, rec.z) + rec.y; return p; };
  return {
    get on() { return leap.state.on; },
    /** Take off from the cat's place toward `rec`. She is on nothing in the air: the caller clears perched. @param {'seat' | 'slide' | 'perch'} kind @param {RideSpot} rec @param {import('three').Object3D} cat @param {{ halt?: () => void }} player @param {PoseWindow & { perched?: unknown, perchHold?: unknown }} session */
    begin(kind, rec, cat, player, session) {
      from.x = cat.position.x; from.y = cat.position.y; from.z = cat.position.z;
      const j = leap.start(from, aim(rec, to), reducedMotion);
      end = { kind, rec };
      session.perched = null; session.perchHold = null; player.halt?.();
      if (!reducedMotion) { session.climbT = j.dur; session.leapArc = { dx: -j.dx, dy: -j.dy, dz: -j.dz }; } // the jump's poses and its one landing thump (avatar.js); from less to, as climbarc.js
    },
    /** One frame: the cat on the arc toward where the seat is now. Returns what she landed on, or null while in the air. @param {number} dt @param {import('three').Object3D} cat @param {{ perchY?: number }} player @returns {{ kind: 'seat' | 'slide' | 'perch', rec: RideSpot } | null} */
    step(dt, cat, player) {
      const e = end;
      if (!e) { leap.cancel(); return null; }
      const landed = leap.step(dt, aim(e.rec, to), gy, out);
      cat.position.set(out.x, out.y, out.z);
      player.perchY = Math.max(0, out.y - gy(out.x, out.z));
      if (!landed) { if (leap.turns) cat.rotation.y = leap.yaw; return null; }
      end = null;
      return e;
    },
    cancel() { leap.cancel(); end = null; },
  };
}
