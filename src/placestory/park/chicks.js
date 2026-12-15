// Day 3 (the chicks): peeping from the nest; the parents fly back and forth with worms. Statues on the branch: climb the oak's
// branch to see in, moving only while both parents are away (each round trip about ten seconds; a chink as one comes back is the
// tell). Seen, and the parent hovers and scolds and the chicks duck down until she is back on the ground. Then a close view.
import { MOVING } from './rules.js';
import { OAK, NEST } from './spots.js';
import { NO_MARKS } from './stage.js';

/** @typedef {import('./stage.js').Ctx} Ctx */
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const CYCLE = 10; // seconds of a round trip
// the cock is away 0..5.6 (back in the air from 4.4: the chink), the hen 3..8.6 (back from 7.4): both away from 3 to 4.4
export const COCK = Object.freeze({ out: 0, back: 4.4, here: 5.6 });
export const HEN = Object.freeze({ out: 3, back: 7.4, here: 8.6 });
export const bothAway = (/** @type {number} */ cyc) => cyc >= HEN.out && cyc < COCK.back;
export const cockHere = (/** @type {number} */ cyc) => cyc >= COCK.here;
export const henHere = (/** @type {number} */ cyc) => cyc >= HEN.here || cyc < HEN.out;
export const parentHere = (/** @type {number} */ cyc) => cockHere(cyc) || henHere(cyc);
export const VIEW_S = 1.2; // on the branch unseen this long, and she sees in
export const GRACE_S = 0.9; // the jump up is allowed to settle
export const CLOSE_S = 3; // the close view
const FAR = Object.freeze({ cock: { x: 13, y: 3.2, z: 34 }, hen: { x: -2, y: 3.4, z: 33 } });
const AT_NEST = Object.freeze({ cock: { x: NEST.x + 0.7, y: NEST.y + 0.35, z: NEST.z + 0.3 }, hen: { x: NEST.x - 0.5, y: NEST.y + 0.3, z: NEST.z + 0.2 } });
export const onBranch = (/** @type {{ x: number, y: number, z: number }} */ p) => p.y > 1.8 && dist(p, OAK) < 2.6;

/** @param {Ctx} c */
export function createChicks(c) {
  const { S } = c;
  let cyc = CYCLE - 0.001, seen = false, view = 0, closeUp = 0, peep = 0, onT = 0; // (the first frame sends the cock out)
  S.nest.chicks.forEach((m) => { m.visible = false; });
  return {
    targets: () => NO_MARKS,
    get cycle() { return cyc; },
    get seen() { return seen; },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ sp) {
      const d = dist(p, OAK);
      if (closeUp > 0) { // the close view: four wide beaks, the parents keeping off
        closeUp -= dt;
        S.nest.gape(pulse(closeUp));
        if (closeUp <= 0) { S.nest.gape(0); c.complete(); }
        return;
      }
      if (d < 16) {
        peep -= dt;
        if (peep <= 0) { c.audio?.trill?.(0.14, 3.9); peep = 1.6; }
      }
      const was = cyc;
      if (d < 30) cyc = (cyc + dt) % CYCLE;
      const crossed = (/** @type {number} */ t) => (was <= cyc ? was < t && t <= cyc : t > was || t <= cyc);
      if (crossed(COCK.out)) { S.cock.fly(FAR.cock, 1.5, 1); S.rest.set(S.cock, 'perch'); }
      if (crossed(HEN.out)) { S.hen.fly(FAR.hen, 1.5, 1); S.rest.set(S.hen, 'perch'); }
      if (crossed(COCK.back)) { S.cock.fly(AT_NEST.cock, 1.2, 0.8); S.voice.chink(d); }
      if (crossed(HEN.back)) { S.hen.fly(AT_NEST.hen, 1.2, 0.8); S.voice.chink(d); }
      const up = onBranch(p);
      onT = up ? onT + dt : 0;
      if (!up) { // back on the ground: the chicks come up again, and the parents go on
        if (seen) { seen = false; view = 0; }
        S.nest.chicks.forEach((m) => { m.visible = false; });
        return;
      }
      if (seen) return;
      if (parentHere(cyc) && sp > MOVING && onT > GRACE_S) { // seen: the parent hovers and scolds, the chicks duck down
        seen = true; view = 0;
        c.scare();
        const parent = cockHere(cyc) ? S.cock : S.hen;
        parent.fly({ x: p.x, y: p.y + 1.1, z: p.z + 0.4 }, 0.5, 0.2);
        S.rest.set(parent, 'alarm');
        S.voice.chatter(d);
        S.later(2.5, () => { S.send(parent, 1); });
        return;
      }
      view += dt;
      S.nest.chicks.forEach((m) => { m.visible = view >= 0.2; });
      if (view >= VIEW_S) {
        closeUp = CLOSE_S;
        S.sparkle({ x: NEST.x, y: NEST.y + 0.3, z: NEST.z });
        c.audio?.trill?.(0.4, 3.2);
      }
    },
  };
}
const pulse = (/** @type {number} */ left) => 0.5 + 0.5 * Math.sin(left * 9);
