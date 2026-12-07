// The Sea Legs want's moment in the Seaside (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1): a gull flies out to
// the seal's rock, lands by the glint (the message in a bottle, src/world/seaside.js) and pecks at it, once a walk. No badge and no "can't" of its
// own: the course's want already floats the badge over the buoy and crouches her at the shallow line (src/trials/coursewants.js).

import { makeBit } from '../wantkit.js';

/** @typedef {import('../wantkit.js').WantSpec} WantSpec */

/** @type {readonly WantSpec[]} */
export const WANTS = Object.freeze([{
  skill: 'sea-legs',
  moment: {
    near: { x: 26, z: 6, r: 12 },
    make(scene, reduced) {
      const gull = makeBit(scene, 0xf2f2ee, 0.1, [1.8, 0.8, 1]);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const m = gull.mesh;
          if (t < 1.6) m.position.set(22 + 9.6 * (t / 1.6), 4.5 - 3.1 * (t / 1.6), 3.2 + 1.1 * (t / 1.6)); // glides out over the water and lands on the rock
          else if (t < 5) m.position.set(31.6, 1.42 + (Math.sin(t * 12) > 0.6 ? -0.06 : 0), 4.3); // pecks at the glint
          else m.position.set(31.6 + (t - 5) * 2, 1.42 + (t - 5) * 3, 4.3 - (t - 5) * 2); // away
          m.rotation.z = reduced ? 0 : Math.sin(t * 20) * 0.2;
          return t > 6;
        },
        dispose: () => gull.dispose(),
      };
    },
  },
}]);
