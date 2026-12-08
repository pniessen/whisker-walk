// The Tightrope Tail want on the Rooftops (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1): from the roof terrace
// a high washing line runs to a chimney nook with a kitten's lost toy pegged at the far end (src/world/roofsnook.js, always there). At the line's
// first post she steps toward it, wobbles and steps back; the badge floats over the post; and a scrap of the toy's felt blows onto the line and
// down it to the nook, once a walk. The numbers are src/world/roofsnookplan.js's line-3.

import { NOOK_LINE } from '../../world/roofsnookplan.js';
import { makeBit } from '../wantkit.js';

/** @typedef {import('../wantkit.js').WantSpec} WantSpec */

const P = NOOK_LINE.points;
const FIRST = P[0];

/** @type {readonly WantSpec[]} */
export const WANTS = Object.freeze([{
  skill: 'tightrope-tail',
  edge: { x: FIRST.x, z: FIRST.z, y: FIRST.y, r: 1.1 }, // on the roof terrace, at the line's first post
  badge: { x: FIRST.x - 0.1, y: FIRST.y + 1.6, z: FIRST.z },
  style: 'wobble',
  moment: {
    near: { x: FIRST.x, z: FIRST.z, r: 7 },
    make(scene, reduced) {
      const bit = makeBit(scene, 0xe86a7a, 0.08, [1.2, 0.5, 1.4]);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const total = 4;
          const f = Math.min(1, t / total) * (P.length - 1);
          const i = Math.min(P.length - 2, Math.floor(f)); const k = f - i; const a = P[i]; const c = P[i + 1];
          bit.mesh.position.set(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k + 0.1 + (reduced ? 0 : 0.06 * Math.abs(Math.sin(t * 9))), a.z + (c.z - a.z) * k);
          bit.mesh.rotation.y = t * (reduced ? 2 : 6);
          return t > total + 0.5;
        },
        dispose: () => bit.dispose(),
      };
    },
  },
}]);
