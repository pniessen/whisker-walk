// The board style's two dice on the table (board.js): tap one and both roll, for fun (nothing in the game depends on it).
// The die's picture (a white cube with its pips) is a Soup; the roll is plain numbers (where each die is, how it is
// turned), so a test can roll it without a screen. Reduced motion: no tumble, the new faces simply show.
import { Soup } from './scene.js';
import { WHITE, BOARD_BOTTOM } from './board.js';

const INK = [0.12, 0.08, 0.06];
export const DIE_SIZE = 7;
const ROLL_S = 0.95;
// The face that shows each number (opposite faces add to 7) and how to turn the die (about x, about z) to put it on top.
const UP = /** @type {Record<number, number[]>} */ ({ 1: [0, 0], 2: [-Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 5: [Math.PI / 2, 0], 6: [Math.PI, 0] });
const PIPS = /** @type {Record<number, number[][]>} */ ({ 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] });
// each face: its number, two directions along it (u, v) and its outward normal (n)
const FACES = /** @type {[number, number[], number[], number[]][]} */ ([
  [1, [1, 0, 0], [0, 0, 1], [0, 1, 0]], [6, [1, 0, 0], [0, 0, -1], [0, -1, 0]],
  [2, [1, 0, 0], [0, -1, 0], [0, 0, 1]], [5, [-1, 0, 0], [0, -1, 0], [0, 0, -1]],
  [3, [0, 0, -1], [0, -1, 0], [1, 0, 0]], [4, [0, 0, 1], [0, -1, 0], [-1, 0, 0]],
]);

/** A die one unit across, centred on the origin, with pips on all six faces. */
export function dieSoup() {
  const soup = new Soup();
  soup.box(0, -0.5, 0, 1, 1, 1, WHITE);
  for (const [num, u, v, n] of FACES) {
    for (const [pu, pv] of PIPS[num]) {
      const P = (/** @type {number} */ a, /** @type {number} */ r) => { const cu = pu * 0.27 + Math.cos(a) * r, cv = pv * 0.27 + Math.sin(a) * r; return [0, 1, 2].map((q) => u[q] * cu + v[q] * cv + n[q] * 0.505); };
      const c = P(0, 0);
      for (let i = 0; i < 6; i++) soup.tri(c, P((i / 6) * Math.PI * 2, 0.1), P(((i + 1) / 6) * Math.PI * 2, 0.1), INK);
    }
  }
  return soup;
}

/** Which number shows on top for a turn about x then z (Euler 'XYZ', no y): the face whose normal ends up pointing up. */
export function topFace(/** @type {number} */ rx, /** @type {number} */ rz) {
  let best = 1, by = -Infinity;
  for (const [num, , , n] of FACES) {
    // turn n about x by rx, then about z by rz (three's 'XYZ' order applies z first to a point, so: Rx * Rz * n)
    const y1 = n[0] * Math.sin(rz) + n[1] * Math.cos(rz), y2 = y1 * Math.cos(rx) - n[2] * Math.sin(rx);
    if (y2 > by) { by = y2; best = num; }
  }
  return best;
}

/**
 * The two dice: where they lie (beside the board's far right corner), and their roll.
 * @param {{ reduced?: boolean, random?: () => number }} [o]
 */
export function createDice({ reduced = false, random = Math.random } = {}) {
  const dice = [{ value: 5, yaw: 0.5 }, { value: 2, yaw: -0.35 }].map((d, i) => ({
    ...d, i, home: [0, 0], rx: UP[d.value][0], rz: UP[d.value][1], t: 1, from: { yaw: d.yaw, dx: 0, dz: 0 }, spin: [0, 0, 0],
  }));
  const ease = (/** @type {number} */ t) => 1 - (1 - t) ** 3;
  const api = {
    dice,
    get rolling() { return dice.some((d) => d.t < 1); },
    /** Put them on the table by the board (its rectangle, board.js boardBounds). */
    place(/** @type {{ x1: number, z0: number }} */ b) {
      dice[0].home = [b.x1 - 14, b.z0 - 13]; dice[1].home = [b.x1 - 2, b.z0 - 10];
    },
    /** Roll both: a new number each, a tumble and a little skid. */
    roll() {
      for (const d of dice) {
        d.value = 1 + Math.floor(random() * 6);
        [d.rx, d.rz] = UP[d.value];
        const yaw = d.yaw + (random() - 0.5) * 1.2;
        d.from = { yaw: d.yaw, dx: (random() - 0.5) * 6, dz: (random() - 0.5) * 4 };
        d.yaw = yaw;
        d.spin = [2 + Math.floor(random() * 2), 1 + Math.floor(random() * 2), 1 + Math.floor(random() * 2)];
        d.t = reduced ? 1 : 0;
      }
      return dice.map((d) => d.value);
    },
    /** Time passes; true while they still roll. */
    step(/** @type {number} */ dt) {
      for (const d of dice) if (d.t < 1) d.t = Math.min(1, d.t + dt / ROLL_S);
      return api.rolling;
    },
    /** How each die stands now: where, and how it is turned (about x, y, z). */
    pose(/** @type {typeof dice[number]} */ d) {
      const e = ease(d.t), u = 1 - e;
      const hop = d.t < 0.62 ? Math.sin((d.t / 0.62) * Math.PI) * 9 : Math.sin(((d.t - 0.62) / 0.38) * Math.PI) * 1.6;
      return {
        x: d.home[0] + d.from.dx * u, y: BOARD_BOTTOM + DIE_SIZE / 2 + (d.t < 1 ? hop : 0), z: d.home[1] + d.from.dz * u,
        rx: d.rx + u * d.spin[0] * Math.PI * 2, ry: d.yaw + u * (d.from.yaw - d.yaw + d.spin[1] * Math.PI), rz: d.rz + u * d.spin[2] * Math.PI * 2,
      };
    },
  };
  return api;
}
