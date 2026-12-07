// The Fence Runner want's moment on the Farm (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1): a hen hops post to
// post along the keyed run, from the paddock fence to the hayloft door, and flaps up to its ledge, once a walk: the way she cannot go yet. No badge
// and no "can't" of its own (the course's want has them: src/trials/coursewants.js). The numbers are the keyed posts' (src/world/farm.js).

import { makeBit } from '../wantkit.js';

/** @typedef {import('../wantkit.js').WantSpec} WantSpec */

/** @type {readonly [number, number, number][]} */
const HOPS = [[-25.2, 1.45, -17.5], [-19.3, 1.45, -17.5], [-13.4, 1.45, -17.5], [-7.6, 1.45, -17.5], [-8, 2.65, -16.2], [-6.5, 3.25, -18]]; // (x, y, z)

/** @type {readonly WantSpec[]} */
export const WANTS = Object.freeze([{
  skill: 'fence-runner',
  moment: {
    near: { x: -18, z: -17.5, r: 16 },
    make(scene, reduced) {
      const hen = makeBit(scene, 0xc8602a, 0.14);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const seg = Math.min(HOPS.length - 1, Math.floor(t / 0.9));
          const a = HOPS[seg]; const c = HOPS[Math.min(HOPS.length - 1, seg + 1)];
          const f = seg >= HOPS.length - 1 ? 1 : (t - seg * 0.9) / 0.9;
          hen.mesh.position.set(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f + 0.5 * Math.sin(f * Math.PI), a[2] + (c[2] - a[2]) * f);
          hen.mesh.rotation.z = reduced ? 0 : Math.sin(t * 18) * 0.25;
          return t > HOPS.length * 0.9 + 1.2;
        },
        dispose: () => hen.dispose(),
      };
    },
  },
}]);
