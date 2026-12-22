// Fjord Harbour beauty pass: the BIG PLANTS. Norway spruce of several ages stand in small clumps along the foot of both rock walls, where a real fjord's forest does grow (thin soil
// under the cliffs, out of the wind off the water): tall dark spruce, young to old. Made with the nature kit's tree crowns
// (natureplantwoody.js, docs/nature-kit/plants.md): one instanced draw, wind-driven by the life's own clock, still under reduced motion, half as many on LOW, none on LITE.
// Seeded only (hash01): the same plan every time. No collider and no light: the clumps stand in the band next to the wall (|x| 29.5 to 34.3), 14 m and more from every path, off the water,
// the bluff, the niche, the cove and the village. Nothing at start-up: the fjord's lazy stage (fjordstageb.js) calls drawFjordTrees and withFjordTrees.
import { makeTreeCrown } from './natureplantwoody.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} TreeSpot */

/** The clumps: a centre (just off the wall's foot), how many spruce. A gap between each is left bare on purpose. */
const CLUMPS = Object.freeze([
  { x: -32.0, z: 40, spruce: 3 }, { x: -32.4, z: 14, spruce: 2 }, { x: -32.2, z: -12, spruce: 1 },
  { x: 32.2, z: 34, spruce: 2 }, { x: 32.4, z: -2, spruce: 1 },
]);
const FOOT = Object.freeze({ min: 29.5, max: 34.3 }); // the band along the wall where a trunk may stand

/** Is (x, z) a place for a trunk: in the wall-foot band, in the walk's box, clear of every path, the water, the bluff, the cove, the niche, the village and the racks. */
export function treeRoom(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.FJORDHARBOUR_BOUNDS, ax = Math.abs(x);
  if (ax < FOOT.min || ax > FOOT.max || z < B.minZ + 8 || z > B.maxZ - 6) return false;
  if (P.pathGap(x, z) < 6 || P.inChannel(x, z)) return false;
  if (x > 15 && z > 7 && z < 27) return false; // Thread Fall's bluff and its lookout
  if (x > 7 && z > -52 && z < -28) return false; // Float Cove, the tooth and the arch
  if (x < -13 && z > -34 && z < -14) return false; // Curtain Fall's niche
  if (z > 44 && Math.abs(x) < 33 && P.zoneAt(x, z) === 'village') return false;
  return true;
}

/** Every trunk's place, size and turn: spruce, young to old. Pure and seeded: the same list every call. */
export function fjordTreePlan() {
  /** @type {TreeSpot[]} */ const spruce = [];
  CLUMPS.forEach((c, ci) => {
    const n = c.spruce, side = c.x < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const x = side * (FOOT.min + 0.4 + hash01(ci, i, 811) * (FOOT.max - FOOT.min - 0.8)), z = c.z + (i - (n - 1) / 2) * 3.2 + (hash01(ci, i, 812) - 0.5) * 2.2;
      if (!treeRoom(x, z)) continue;
      const age = hash01(ci, i, 813);
      const scale = 1.6 + age * 1.2;
      spruce.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round(scale * 100) / 100, yaw: hash01(ci, i, 814) * 6.283 });
    }
  });
  return { spruce };
}

/** The trees' one draw, put in the scene at build time (the quality tier and reduced motion come in the build's own water options: walkbuild.js). `update(t, cat)` is the walk's clock; `dispose()` takes it out. */
export function drawFjordTrees(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: Parameters<typeof makeTreeCrown>[0]['tier'], reducedMotion?: boolean } } | undefined} */ ctx) {
  const plan = fjordTreePlan();
  const spruce = makeTreeCrown({ kind: 'conifer', placements: plan.spruce, colours: [0x1f4a36, 0x28573c, 0x315f40], trunk: 0x4a3a2c, seed: 5, tier: ctx?.water?.quality, reducedMotion: !!ctx?.water?.reducedMotion });
  scene.add(spruce.object);
  return {
    object: spruce.object,
    update: (/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => spruce.update(t, cat),
    dispose() { scene.remove(spruce.object); spruce.dispose(); },
  };
}

/** The fjord's life, moving its trees with the same clock and taking them away with it. */
export function withFjordTrees(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {ReturnType<typeof drawFjordTrees> | null} */ trees) {
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); trees?.update(t, cat); },
    dispose() { life.dispose(); }, // the trees stay in the scene like the place's other pieces: the scene's teardown frees them
  };
}
