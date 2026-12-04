// His two tricks as things for the rival to do (rival.js), each as good as the ribbons rolled for it, and the way down
// off the merry-go-round when something else comes up while he is on it.
import * as L from './layout.js';
import { MGR_TURN, runNeeded } from './rules.js';

/** @typedef {import('./types.js').At} At */
/** @typedef {import('./types.js').Seat} Seat */

const OFF_BY = Object.freeze([0, 0.85, 0.45, 0]); // s: how early he leaves his horse, by the ribbons rolled
const OMEGA = (Math.PI * 2) / MGR_TURN;           // rad/s: the ride's turn
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
const angleOf = (/** @type {At} */ s) => Math.atan2(s.z, s.x); // about the ride's middle
const onRing = (/** @type {number} */ a) => ({ x: Math.cos(a) * L.LAND_R, y: 0, z: Math.sin(a) * L.LAND_R });

/**
 * @param {import('./types.js').Fair} fair @param {ReturnType<typeof import('./rival.js').createRival>} rival
 * @param {(n: number) => void} mark  runs the bell's marker up
 */
export function createTricks(fair, rival, mark) {
  const onRide = () => Math.hypot(rival.position.x, rival.position.z) < L.LAND_R - 0.3;
  /** Off the merry-go-round first, if he is on it. */
  function getDown() {
    if (!onRide()) return [];
    const to = onRing(angleOf(rival.position));
    return [rival.leap(() => to, 0.55, 0.5)];
  }
  return {
    getDown,
    goHome: (/** @type {number} */ pace) => rival.do(...getDown(), rival.walk(L.HOME, pace)),

    /** Ding!, as good as `score` ribbons: 3 a full run into the middle, 2 a full run just short, 1 a short run just short. */
    ding(/** @type {number} */ score, /** @type {boolean} */ slow, /** @type {() => void} */ done) {
      const land = { x: L.PAD.x - (score === 3 ? 0 : 0.75), y: score === 3 ? L.PAD_TOP : 0, z: L.PAD.z };
      const from = L.runStart(L.PAD, score === 1 ? 1.5 : runNeeded(2) - 0.4);
      return [
        rival.walk(from, slow ? 1.7 : 2.8),
        rival.hold('stalk', slow ? 1.2 : 0.6, L.PAD),
        rival.walk({ x: land.x - 1.5, z: land.z }, slow ? 2.2 : 4.2),
        rival.leap(() => land, slow ? 0.8 : 0.45, 0.45),
        rival.then(() => { mark(score); done(); }),
        rival.hold('land', 0.3),
        rival.hold('perch', slow ? 1.4 : 0.6),
      ];
    },

    /** The horse hop: up onto a horse as it passes, round to the star, and off it OFF_BY[score] seconds before. */
    hop(/** @type {number} */ score, /** @type {boolean} */ slow, /** @type {() => void} */ done) {
      let horse = /** @type {Seat | null} */ (null);
      let to = onRing(L.HOP_ANGLE);
      const mine = () => /** @type {Seat} */ (horse);
      const passing = () => {
        horse = fair.sim.mgr.horses.find((h) => h !== fair.riding && h.r > 3 && Math.abs(wrap(angleOf(h) - (L.BOARD_ANGLE - OMEGA * 0.5))) < 0.1) ?? null;
        return !!horse;
      };
      const target = L.HOP_ANGLE - OMEGA * OFF_BY[score];
      return [
        rival.walk(L.boardSpot(), slow ? 1.7 : 2.8),
        rival.waitFor(passing, 'stalk', L.MGR),
        rival.leap(mine, 0.5, 0.7),
        rival.ride(mine, (s) => { const past = wrap(angleOf(s) - target); return past >= 0 && past < 0.6; }),
        rival.then(() => { to = onRing(angleOf(mine())); done(); }),
        rival.leap(() => to, 0.55, 0.6),
        rival.hold('land', 0.25),
        rival.hold('perch', slow ? 1.4 : 0.8),
      ];
    },
  };
}
