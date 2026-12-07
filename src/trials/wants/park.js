// The Sure Claws want in the Park (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1): beyond the top stone seat
// stands a squirrels' drey on a seat she cannot reach (src/world/park.js, always there, glinting). On the top seat she scrabbles at the air
// and slides back; the badge floats in the gap; and two squirrels race up the seat wall and across to the drey, once a walk.
// The Long Zoomies moment follows it, below. The numbers are the seat wall's (park.js: seats at (4.7,25) 1.15, (6.4,26) 1.72, (6.5,27.9) 2.3 and the drey seat (9.9,27.9) 2.9).

import { makeBit } from '../wantkit.js';

/** @typedef {import('../wantkit.js').WantSpec} WantSpec */

/** @type {readonly [number, number, number][]} */
const RUN = [[3.4, 0.2, 29.2], [4.7, 1.15, 25.4], [6.4, 1.72, 26.2], [6.5, 2.3, 27.9]]; // from the grass, up the seats (x, y, z)
const DREY = [9.9, 3.1, 27.9];

/** @type {readonly WantSpec[]} */
export const WANTS = Object.freeze([{
  skill: 'sure-claws',
  edge: { x: 6.5, z: 27.9, y: 2.3, r: 1.6 }, // on the top seat, the last she can climb
  badge: { x: 8.2, y: 3.9, z: 27.9 }, // in the gap
  style: 'scrabble',
  moment: {
    near: { x: 6.5, z: 27.9, r: 9 },
    make(scene) {
      const bits = [0, 1].map(() => makeBit(scene, 0xa8743c, 0.1));
      let t = 0;
      return {
        update(dt) {
          t += dt;
          bits.forEach((b, i) => {
            const u = t - i * 0.5;
            const m = b.mesh;
            m.visible = u > 0 && u < 3.6;
            if (u <= 0) return;
            const seg = Math.min(RUN.length - 1, Math.floor(u / 0.7));
            if (seg < RUN.length - 1) {
              const f = (u - seg * 0.7) / 0.7; const a = RUN[seg]; const c = RUN[seg + 1];
              m.position.set(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f + 0.08 * Math.abs(Math.sin(u * 14)), a[2] + (c[2] - a[2]) * f);
            } else { // the leap to the drey
              const f = Math.min(1, (u - (RUN.length - 1) * 0.7) / 0.9); const a = RUN[RUN.length - 1];
              m.position.set(a[0] + (DREY[0] - a[0]) * f, a[1] + (DREY[1] - a[1]) * f + 0.9 * Math.sin(f * Math.PI), a[2]);
            }
          });
          return t > 4.5;
        },
        dispose: () => bits.forEach((b) => b.dispose()),
      };
    },
  },
}, {
  // The Long Zoomies want's moment (section 2.1): a squirrel scurries from the long walk to its acorn stash at the finish by the fountain, digs and
  // is off, once a walk. No badge and no "can't" of its own (the course's want has them: src/trials/coursewants.js).
  skill: 'long-zoomies',
  moment: {
    near: { x: 0, z: 36, r: 12 },
    make(scene) {
      const sq = makeBit(scene, 0xa8743c, 0.1);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const m = sq.mesh;
          if (t < 2.4) { const f = t / 2.4; m.position.set(-1.4 + 4.7 * f, 0.1 + 0.08 * Math.abs(Math.sin(t * 14)), 30 - 6.6 * f); } // across the grass to the stash
          else if (t < 4.4) m.position.set(3.3, 0.1 + (Math.sin(t * 16) > 0 ? 0.08 : 0), 23.4); // digs
          else m.position.set(3.3 + (t - 4.4) * 3, 0.1, 23.4 - (t - 4.4) * 2); // off
          return t > 5.4;
        },
        dispose: () => sq.dispose(),
      };
    },
  },
}]);
