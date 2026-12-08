// The Spring Paws want in the Neighborhood (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1): the nest post over the
// garden shed has a glint on it (src/world/neighborhood.js, always there) one spring too high. On the shed's roof beside the post the cat
// crouches and wiggles and does not go; the badge floats at the shed's edge; and a sparrow lights on the nest and pecks at the glint, once a walk.
// The numbers are the post's (neighborhood.js: the shed roof 2.6 at (26, 2.8), the post 4.7).

import { makeBit } from '../wantkit.js';

/** @typedef {import('../wantkit.js').WantSpec} WantSpec */

/** @type {readonly WantSpec[]} */
export const WANTS = Object.freeze([{
  skill: 'spring-paws',
  edge: { x: 26, z: 2.8, y: 2.6, r: 1.6 }, // on the shed's roof, by the post
  badge: { x: 25.1, y: 3.9, z: 2.8 }, // over the shed roof's west edge, under the nest
  style: 'crouch',
  moment: {
    near: { x: 26, z: 2.8, r: 10 },
    make(scene, reduced) {
      const bird = makeBit(scene, 0x8a6a48, 0.1);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const m = bird.mesh;
          if (t < 1.2) m.position.set(30 - 3.7 * (t / 1.2), 7 - 2 * (t / 1.2) * (t / 1.2), 2.8); // flies in over the shed and lands on the nest
          else if (t < 5.5) m.position.set(26.3, 4.95 + (Math.sin(t * 11) > 0.6 ? -0.05 : 0), 2.8); // pecks at the glint
          else m.position.set(26.3 - (t - 5.5) * 3, 4.95 + (t - 5.5) * 4, 2.8 - (t - 5.5) * 2); // away
          m.rotation.z = reduced ? 0 : Math.sin(t * 22) * 0.2;
          return t > 6.5;
        },
        dispose: () => bird.dispose(),
      };
    },
  },
}]);
