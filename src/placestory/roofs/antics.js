// What the magpie does when it makes itself noticed: its answer to a paw at the take-off while it sits on the nest, and its
// swoop down to her when the wind takes the nest while she is down in the streets, from where the roofs are hidden.
import { NEST, THEFT_FROM } from './spots.js';

/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ bell?(): void, peep?(v?: number): void, creak?(v?: number): void } | null | undefined} Sound */

export const ALARM_S = 1.6; // the answer to a paw
export const SHOWN_S = 4.5; // down in front of her, shrieking
const POINT_S = 4; // the foil's glint stands out this long after the answer

/** @param {{ bird: ReturnType<typeof import('./magpie.js').createMagpie>, sound: Sound, reducedMotion: boolean }} ctx */
export function createAntics({ bird, sound, reducedMotion }) {
  let alarm = 0, shown = 0, point = 0, jingle = 0;
  return {
    /** the foil is being pointed out */
    get pointing() { return point > 0; },
    // It starts up at her, wings out and shrieking, and the foil's glint stands out: that is the thing to fetch.
    warnOff(/** @type {At} */ p) {
      bird.place(NEST);
      bird.fly({ x: NEST.x + (p.x - NEST.x) * 0.3, y: NEST.y, z: NEST.z + (p.z - NEST.z) * 0.3 }, 0.5, 0.8);
      bird.flap();
      alarm = ALARM_S;
      point = POINT_S;
      sound?.peep?.(1);
      sound?.creak?.(0.5);
    },
    // The fall is heard, and from low down seen too: the magpie comes down ahead of her (`f`, the way she looks).
    blown(/** @type {At} */ p, /** @type {{ x: number, z: number }} */ f) {
      sound?.bell?.();
      if (p.y > 2) return;
      bird.place(THEFT_FROM);
      bird.fly({ x: p.x + f.x * 5, y: p.y + 2.2, z: p.z + f.z * 5 }, 1.8, 0.6);
      shown = SHOWN_S;
      jingle = 0;
    },
    /** One frame. `busy`: the bird is off its place and drawn here. `back`: it has just finished, so send it home. */
    step(/** @type {number} */ dt, /** @type {At} */ p) {
      point = Math.max(0, point - dt);
      const left = Math.max(alarm, shown);
      if (left <= 0) return { busy: false, back: false };
      if (shown > 0 && (jingle -= dt) <= 0) {
        jingle = 0.5;
        sound?.bell?.();
        sound?.peep?.(1);
      }
      alarm -= dt;
      shown -= dt;
      if (!bird.flying) bird.face(p);
      bird.update(dt, 'alarm', reducedMotion);
      return { busy: true, back: Math.max(alarm, shown) <= 0 };
    },
  };
}
