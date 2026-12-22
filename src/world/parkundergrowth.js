// City Park beauty pass: the undergrowth. One tight drift of meadow grass with wild flowers (daisy, buttercup, clover) packed beside the arrival walk, where a mown park lets its edges go: round the foot of the oak
// by the walk. Shared nature kit only (makeMeadow and makeFlowers 'daisy'), tufts at kit size, nothing on the walk, nothing on a collider, a job spot or a story point.
// Two draw calls, about 2,400 triangles on HIGH; the kit itself draws about half on LOW and none on LITE (so nothing is halved again here). Seeded only. Lazy: loaded by park.js's life, never at start-up.
import { makeMeadow, makeFlowers } from './natureplant.js';
import { meadowPlacements } from './natureplantmeadow.js';
import { nearWalk } from './parkbeauty.js';
import { tierName } from './natureplantbase.js';
import { CORNER_COLLIDERS } from './parkcorners.js';

export const UNDERGROWTH_SEED = 4417;
/** The drift: an ellipse (centre, half-axes), the west bank round the foot of the oak at (-6, 34). (The east drift was taken out in round two.) */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: -4.4, z: 35.4, rx: 2.4, rz: 4.7 }),
]);
/** Things the drifts keep clear of: [x, z, radius] (the oaks' trunks, the sign, the lamp, the puddle, the box, the can). */
const KEEP = Object.freeze([[-6, 34, 1.1], [12, 36, 1.1], [6, 38, 3.4], [2, 40, 1.6], [2, 32, 1.5], [5, 33, 1.3], [7, 29, 1.4], [4.5, 27.3, 2.2], [-3, 15, 1.4]]);
export const WALK_CLEAR = 2.4; // metres from the gravel's centre line (the walk is 3 m wide): a tuft is 0.9 m across
const AREA = Object.freeze({ minX: -6.8, maxX: 9.5, minZ: 29.4, maxZ: 40.2 });
export const COUNT = 54;
export const DAISIES = 3;
export const PALETTE = Object.freeze([0xf4f1e6, 0xf2d23c, 0xd98ab8]); // daisy white, buttercup, red clover
export const GRASS = 0x72a64c; // a little yellower than the lawn it stands on (0x5c9e4e), so a tuft shows against it
/** Triangles a HIGH draw may add: a tuft is 38, a daisy 124 (the pass's cap is 2,500). */
export const TRIANGLES_MAX = 2500;

/** Is (x, z) ground a drift may take: inside one ellipse, off the walks, clear of everything solid. */
export function inDrift(/** @type {number} */ x, /** @type {number} */ z) {
  if (!DRIFTS.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1)) return false;
  if (nearWalk(x, z, WALK_CLEAR)) return false;
  return !KEEP.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r);
}

/** Off the nature corners' stones. */
export const offStones = (/** @type {number} */ x, /** @type {number} */ z) => !CORNER_COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35);

const meadowOptions = () => ({ area: AREA, ok: inDrift, clear: offStones, count: COUNT, edge: 1.4, flowers: 0.45, colours: [...PALETTE], grass: GRASS, seed: UNDERGROWTH_SEED });

/** The daisies' spots: in the thick of the drifts, kit size. */
export function daisySpots() {
  return meadowPlacements({ ...meadowOptions(), count: DAISIES, seed: UNDERGROWTH_SEED + 1, edge: 2 }).map((p) => ({ x: p.x, z: p.z, scale: 1 }));
}

/** The two kit meshes in the scene (the meadow, the daisies); `update(t, cat)` and `dispose()`. */
export function drawUndergrowth(/** @type {import('three').Scene} */ scene, { tier = /** @type {Parameters<typeof tierName>[0]} */ (undefined), reducedMotion = false } = {}) {
  const common = { tier, reducedMotion };
  const lite = tierName(tier) === 'lite'; // the kit's meadow keeps one tuft in seven on LITE; this pass draws none there
  const parts = lite ? [] : [
    makeMeadow({ ...meadowOptions(), ...common }),
    makeFlowers({ head: 'daisy', placements: daisySpots(), colours: [0xf6f2e8], seed: UNDERGROWTH_SEED + 2, ...common }),
  ];
  for (const p of parts) { p.object.name = 'park:undergrowth'; scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
