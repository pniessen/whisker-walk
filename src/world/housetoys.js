// THE OLD HOUSE, THE CAT'S THINGS DRAWN (beauty pass HSE-2; the rows are housetoyplan.js). Builders in houseparts.js's
// piece frame (the middle of the footprint on the floor, front +z): a feather wand and a felt mouse, a scratching post, a
// cat bed with a dent, a bowl, a water dish, spilled kibble, and the pale pulled threads of a chair arm and a door's foot.
// Flat swatch colours from the house's own atlas, under 200 triangles a piece (the ground floor's together 370: the house's
// ground-floor ceiling, test/housebudget.test.js, has about 400 to spare), still. houseparts.js looks a kind up here after
// its own, so they join their room's flats mesh (or, the post, its prop merge): no mesh of their own.
import * as THREE from 'three';

/** @typedef {(g: THREE.BufferGeometry) => unknown} Turn */
/** @typedef {{ w: number, d: number, h: number, look?: string | null }} Fixture */
/** @typedef {{ box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: string, skip?: string[] | null): void, cyl(r0: number, r1: number, y0: number, y1: number, seg: number, look: string, x: number, z: number, turn?: Turn | null): void, prim(geo: THREE.BufferGeometry, look: string, x: number, y: number, z: number, turn?: Turn | null): void }} Brush */

const RUG = 0.012; // the runner's top: a toy on it lies from here
const flat = (/** @type {Brush} */ p, /** @type {string} */ look, /** @type {number} */ r, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, sx = 1, sz = 1) => p.prim(new THREE.CircleGeometry(r, seg), look, x, y, z, (g) => { g.rotateX(-Math.PI / 2); g.scale(sx, 1, sz); }); // a flat disc or oval facing up

export const TOY_BUILDERS = Object.freeze({
  // a feather on a stick (look 'wand'), or a grey felt mouse with a tail (look 'mouse')
  toy(/** @type {Brush} */ p, /** @type {Fixture} */ { look }) {
    if (look === 'wand') {
      p.box(-0.25, 0.04, RUG, RUG + 0.012, -0.008, 0.008, 'brown', ['y-']);
      for (const [look2, a, z] of /** @type {[string, number, number][]} */ ([['red', 0.5, 0.04], ['white', -0.1, 0.06]])) {
        p.prim(new THREE.BoxGeometry(0.12, 0.004, 0.03), look2, 0.15, RUG + 0.004, z, (g) => g.rotateY(a)); // the feather
      }
      return;
    }
    p.prim(new THREE.SphereGeometry(0.05, 5, 3), 'tan', 0, RUG + 0.03, 0, (g) => g.scale(1.35, 0.7, 0.9));
    for (const s of [-1, 1]) p.box(0.035, 0.055, RUG + 0.056, RUG + 0.076, s * 0.03 - 0.008, s * 0.03 + 0.008, 'rose', ['y-']); // the ears
    p.prim(new THREE.BoxGeometry(0.16, 0.008, 0.008), 'rose', -0.13, RUG + 0.006, 0.012, (g) => g.rotateY(0.3)); // the tail
  },

  // a post wrapped in sisal rope on a carpeted base, with a carpeted top
  scratchpost(/** @type {Brush} */ p, /** @type {Fixture} */ { w, h }) {
    const hw = w / 2;
    p.box(-hw, hw, 0, 0.04, -hw, hw, 'sage', ['y-']);
    p.cyl(0.045, 0.045, 0.04, h - 0.06, 5, 'tan', 0, 0);
    p.cyl(0.05, 0.05, 0.26, 0.275, 5, 'ochre', 0, 0);
    p.box(-0.12, 0.12, h - 0.06, h, -0.12, 0.12, 'sage');
  },

  // a round bed: a soft rim round a cushion with a cat-shaped dent
  catbed(/** @type {Brush} */ p, /** @type {Fixture} */ { w }) {
    const r = w / 2;
    p.prim(new THREE.TorusGeometry(r - 0.06, 0.045, 4, 10), 'rose', 0, 0.045, 0, (g) => g.rotateX(Math.PI / 2));
    p.cyl(r - 0.06, r - 0.06, 0, 0.07, 10, 'sky', 0, 0);
    flat(p, 'blue', 1, 10, 0.01, 0.073, 0.02, 0.11, 0.085);
    flat(p, 'blue', 1, 8, -0.1, 0.073, -0.06, 0.04, 0.035);
  },

  // a bowl of biscuits (look 'food'), a dish of water ('water'), or a few pieces spilled on the floor ('kibble')
  bowl(/** @type {Brush} */ p, /** @type {Fixture} */ { w, h, look }) {
    if (look === 'kibble') {
      for (const [x, z] of /** @type {[number, number][]} */ ([[0.14, 0.05]])) p.box(x - 0.012, x + 0.012, 0, 0.014, z - 0.009, z + 0.009, 'ochre', ['y-']);
      return;
    }
    const r = w / 2;
    p.cyl(r, r * 0.7, 0, h, 6, 'white', 0, 0);
    flat(p, look === 'water' ? 'sky' : 'ochre', r * 0.84, 6, 0, h + 0.001, 0);
    if (look !== 'water') for (const x of [-0.03, 0.025]) p.box(x - 0.012, x + 0.012, h, h + 0.014, -0.01, 0.01, 'brown', ['y-']);
  },

  // pale pulled threads down a chair's outer arm (the host chair's frame: its arm's outer face is at -w/2 + 0.03)
  armwear(/** @type {Brush} */ p, /** @type {Fixture} */ { w, d }) {
    const x = -w / 2 + 0.03, zTop = d / 2 - 0.12;
    for (let i = 0; i < 3; i++) {
      p.prim(new THREE.BoxGeometry(0.008, 0.17 - 0.015 * i, 0.012), i % 2 ? 'tan' : 'white', x - 0.003, 0.52 - 0.006 * i, zTop - 0.05 * i, (g) => g.rotateX((i % 2 ? 1 : -1) * (0.08 + 0.06 * i)));
    }
  },

  // scratches at the foot of a cupboard door (the host's frame: the door's face is at +d/2, the right leaf's panel x 0.07 to 0.5)
  doorwear(/** @type {Brush} */ p, /** @type {Fixture} */ { d }) {
    const z = d / 2 + 0.001;
    for (let i = 0; i < 1; i++) {
      p.prim(new THREE.BoxGeometry(0.012, 0.2 - 0.03 * i, 0.006), i % 2 ? 'tan' : 'white', 0.2 + 0.12 * i, 0.38, z, (g) => g.rotateZ(0.12 - 0.15 * i));
    }
  },
});
