// Day 5 (first flight): the whole family is on the lawn. Sit near them. They fly up to the oak, then circle over the cat and land on
// the nearest bench beside her; the cock sings; a black feather with a gold edge drops at her feet, hers to wear.
import { MOVING } from './rules.js';
import { FAMILY, BENCHES, SONG, HIGH, TOP } from './spots.js';
import { NO_MARKS } from './stage.js';

/** @typedef {import('./stage.js').Ctx} Ctx */
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const STILL_S = 4;
export const NEAR_R = 6;
export const T = Object.freeze({ up: 0, circle: 3, land: 7.4, drop: 10.2, end: 12.4 });
export const CIRCLE_R = 3;

/** The bench closest to a point. */
export const nearestBench = (/** @type {{ x: number, z: number }} */ p) => BENCHES.reduce((a, b) => (dist(p, b) < dist(p, a) ? b : a));

/** @param {Ctx} c */
export function createFlight(c) {
  const { S, host } = c;
  let still = 0, t = -1, bench = BENCHES[0], dropped = false;
  const four = () => [S.cock, S.hen, ...S.fledges];
  const UP = [SONG, TOP, HIGH, { x: HIGH.x - 0.8, y: HIGH.y - 0.3, z: HIGH.z + 0.5 }];
  const family = [{ x: FAMILY[0].x, z: FAMILY[0].z, h: 0.7 }];
  return {
    get flying() { return t >= 0; },
    targets: () => (t < 0 ? family : NO_MARKS),
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ sp) {
      if (t < 0) {
        still = dist(p, FAMILY[0]) <= NEAR_R && sp <= MOVING ? still + dt : Math.max(0, still - dt * 2);
        if (still < STILL_S) return;
        t = 0;
        bench = nearestBench(p);
        four().forEach((b, i) => { b.fly(UP[i], 2.4, 1.2); S.rest.set(b, 'perch'); });
        S.voice.chink(0);
        return;
      }
      t += dt;
      const birds = four();
      if (t >= T.circle && t < T.land) { // round and round over the cat
        const u = t - T.circle;
        birds.forEach((b, i) => {
          if (host.reducedMotion) { b.place({ x: p.x + (i - 1.5) * 1.1, y: p.y + 2.6, z: p.z - 1.5 }); b.flap(); return; }
          const a = u * 1.5 + (i * Math.PI) / 2;
          b.place({ x: p.x + Math.cos(a) * CIRCLE_R, y: p.y + 2.6 + Math.sin(u * 2 + i) * 0.4, z: p.z + Math.sin(a) * CIRCLE_R });
          b.face({ x: p.x + Math.cos(a - 0.4) * CIRCLE_R, z: p.z + Math.sin(a - 0.4) * CIRCLE_R });
          b.flap();
        });
        if (Math.abs(u - 0.01) < dt) S.voice.song(0);
      } else if (t >= T.land && !S.cock.flying && S.rest.get(S.cock) !== 'sing') { // land on the bench beside her
        birds.forEach((b, i) => {
          b.fly({ x: bench.x + (i - 1.5) * 0.42, y: bench.y + 0.07, z: bench.z + ((i % 2) - 0.5) * 0.2 }, 1.2, 0.8);
          S.rest.set(b, i === 0 ? 'sing' : 'perch');
        });
        S.later(1.4, () => S.voice.song(0));
      }
      if (t >= T.drop && !dropped) { // the feather
        dropped = true;
        S.prize.position.set(p.x, p.y + 2.2, p.z + 0.4);
        S.prize.visible = true;
        S.pop(S.prize, 1.6);
      }
      if (dropped) {
        const k = Math.min(1, (t - T.drop) / 1.6);
        S.prize.position.y = p.y + 0.15 + (1 - k) * 2.1;
        S.prize.rotation.y += dt * 2.5;
        if (k >= 1 && !S.prize.userData.landed) {
          S.prize.userData.landed = true;
          S.sparkle({ x: p.x, y: p.y + 0.3, z: p.z + 0.4 }, 0xffd860, 18);
          c.audio?.trill?.(0.5, 2.6);
        }
      }
      if (t >= T.end) {
        S.prize.visible = false;
        S.prize.userData.landed = false;
        c.complete();
      }
    },
  };
}
