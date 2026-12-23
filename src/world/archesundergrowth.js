// ARCHES beauty pass: THE UNDERGROWTH (lazy: loaded with the life, never at start-up). After rain the sandy banks beside the first paths turn green: a drift of the nature kit's meadow (broad fresh blades,
// straw seed heads, and the orange, yellow and violet of desert globemallow, blanketflower and penstemon on its stalks) fills the bank beside the landing path and the pothole flats, thickest round the rain dishes
// where the water stands longest, thinning out toward bare slickrock. Two or three small drifts of kit blanketflower (a yellow daisy, brown-eyed) stand in it. Nothing grows on a path, a collider, the crust
// (the dark soil crust is never trodden: the cairns ring it), a pothole's dish, a point of interest, the arrival or the ravens' ground. Two kit meshes (the meadow and the blanketflower), seeded only
// (hash01 and the kit's own stream), no collider, no light, no clock of its own. Reduced motion holds the kit's still frame; LOW draws about half, LITE keeps one tuft in seven of the meadow and no flowers.
import * as THREE from 'three';
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './archesplan.js';
import { ravenSpot } from './archesbirds.js';

/** Where the green may grow and how many tufts and flowers it gets (the budget: one meadow draw, one flower draw, about 2,500 triangles in all on HIGH). */
export const UNDERGROWTH = Object.freeze({
  area: Object.freeze({ minX: -38, maxX: -11, minZ: 10, maxZ: 25 }),
  /** The three drifts, each a round patch hugging a path: the landing path's two banks and the flats path's south bank. */
  zones: Object.freeze([{ x: -34.2, z: 19.4, r: 2.5 }, { x: -25.6, z: 18.8, r: 2.3 }, { x: -15.9, z: 15.8, r: 2.4 }].map((z) => Object.freeze(z))),
  tufts: 54, bankNear: 1.0, dishNear: 0.45, clear: 1.1,
});

/** The meadow's colours (flowers) and its blade green: wet-spring colours of the Colorado Plateau. */
const BLOOM = [0xe9a03a, 0xe8c63c, 0xb27ac2, 0xe9a03a]; // globemallow, blanketflower, penstemon
const GREEN = 0x7f9c52;
const RAY = [0xe8b928, 0xf1cf46, 0xe6a323]; // blanketflower's rays

/** Whether green may grow at (x, z): the pure rule behind the meadow and the flowers. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  const U = UNDERGROWTH, B = P.ARCHES_BOUNDS, gap = P.pathGap(x, z);
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2 || gap < U.bankNear) return false;
  if (Math.hypot(x - P.ARCHES_SPAWN.x, z - P.ARCHES_SPAWN.z) < 4) return false;
  const r = ravenSpot();
  if (Math.hypot(x - r.x, z - r.z) < 4) return false; // nothing between the arrival and an animal's ground
  for (const s of P.archesColliders()) if (Math.hypot(x - s.x, z - s.z) < s.r + U.clear) return false;
  for (const g of P.CRUST_GARDENS) if (Math.hypot(x - g.x, z - g.z) < g.r + 1.8) return false;
  for (const p of P.ARCHES_POIS) if (Math.hypot(x - p.x, z - p.z) < 2) return false;
  for (const h of P.potholes()) if (Math.hypot(x - h.x, z - h.z) - h.across / 2 < U.dishNear) return false; // the dish and its lip stay bare
  return U.zones.some((q) => Math.hypot(x - q.x, z - q.z) < q.r);
}

/** The blanketflower drifts: two or three plants together, at the heart of the meadow's bank, the same every time. Scale 1 is the kit's own size (never enlarged). */
export function bloomDrifts() {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  const c = UNDERGROWTH.zones[0]; // the biggest drift, nearest the arrival, carries the blanketflowers
  for (let k = 0; k < 3; k++) {
    const a = k * 2.3 + 0.7, d = k ? 0.5 + hash01(k, 1, 502) * 0.3 : 0.1;
    const x = Math.round((c.x + Math.cos(a) * d) * 100) / 100, z = Math.round((c.z + Math.sin(a) * d) * 100) / 100;
    if (undergrowthOk(x, z)) out.push({ x, z, scale: Math.round((0.85 + hash01(x, z, 503) * 0.15) * 1000) / 1000 });
  }
  return out;
}

/** The meadow and the blanketflowers as two kit results; both with `update(t, cat)` and `dispose()`. @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o */
export function makeUndergrowth(o) {
  const common = { tier: o.tier ?? null, reducedMotion: !!o.reducedMotion };
  const meadow = makeMeadow({ ...common, seed: 21, area: UNDERGROWTH.area, ok: undergrowthOk, count: UNDERGROWTH.tufts, edge: 1.0, flowers: 0.55, colours: BLOOM, grass: GREEN, height: 1, back: [0, -1] });
  const daisies = makeFlowers({ ...common, head: 'daisy', seed: 22, colours: RAY, eye: 0x6a3f1c, placements: bloomDrifts() });
  return { meadow, daisies };
}

/** Wraps the life's maker so the undergrowth comes and goes with the life, on its clock. @template {{ tier?: unknown, reducedMotion?: boolean }} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withUndergrowth(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const { meadow, daisies } = makeUndergrowth({ tier: /** @type {import('./natureplantbase.js').TierLike} */ (ctx?.tier), reducedMotion: !!ctx?.reducedMotion });
    const group = new THREE.Group();
    group.name = 'arches-undergrowth';
    group.add(meadow.object, daisies.object);
    life.group.add(group);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
        life.update(dt, t, cat);
        meadow.update(t, cat);
        daisies.update(t, cat);
      },
      dispose() {
        life.group.remove(group);
        meadow.dispose();
        daisies.dispose();
        life.dispose();
      },
    };
  };
}
