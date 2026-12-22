// THE LONG HILL: THE UNDERGROWTH (beauty pass). Built from the nature kit (docs/nature-kit/plants.md): makeMeadow (grass with seed heads and little flowers) and makeFlowers { head: 'daisy' } (aster), two draw calls.
// One close drift, not litter: the banks either side of the arrival and the first leg of the climb, packed where the cat looks first. Nothing grows on the path; the drifts thicken a little away from it, as they do on a hill bank.
// Why these: on a Japanese village hill the cut banks beside a path are mown now and then and fill with miscanthus-like grass gone to seed, yellow patrinia (ominaeshi), and the lilac wild asters (nogiku, Aster ageratoides) of autumn, with no garden flower among them.
// The kit's shrub, vine, fern and willow are left out on purpose (docs/nature-kit/plants.md: being remade).
// Seeded only (the kit's own hash01 and streams; no random draw), clear of the paths, every collider, the groves, the tea house and the spawn; the kit's clock-driven motion; reduced motion holds the kit's still frame; LOW draws about half, LITE none.
// Nothing here is solid, lit, glowing or see-through. Part of the lazy stage (hillpathstageb.js wraps the life slot with addUndergrowth); nothing runs at start-up.
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js'; import { makeFlowers } from './natureplantflora.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { birdLevel } from './hillpathbirds.js';

/** @typedef {import('./hillpathbirds.js').Tier} Tier */

const SEED = 41;
const COLOURS = Object.freeze([0xe6c43a, 0xf2eee0, 0xe6c43a, 0xb9a0da]); // patrinia yellow (twice), seed-head cream, aster lilac
const ASTER = 0xb9a0da;
const AREA = Object.freeze({ minX: -4, maxX: 19, minZ: 43, maxZ: 63 });
const B = P.HILLPATH_BOUNDS;
const hard = () => P.hillPathColliders().filter((c) => c.r > 0.2);

/** Where undergrowth may stand: a bank strip beside the climb's first leg and its first bend, off the path and every collider, the groves, the tea house and the spawn. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ blockers = hard()) {
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  const gap = P.pathGap(x, z);
  if (gap < 1.3 || gap > 3.8) return false;
  const G = P.VISIBLE_GROVE;
  if (x > G.minX - 1.5 && x < G.maxX + 1.5 && z > G.minZ - 1.5 && z < G.maxZ + 1.5) return false;
  if (Math.hypot(x - P.TEAHOUSE.x, z - P.TEAHOUSE.z) < 7) return false;
  if (Math.hypot(x - P.HILLPATH_SPAWN.x, z - P.HILLPATH_SPAWN.z) < 2.5) return false;
  return !blockers.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1);
}

/** The plan: the meadow's options and the aster clumps' places. Pure data; the same every time. */
export function undergrowthPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, meadow: null, asters: [] };
  const blockers = hard();
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => undergrowthOk(x, z, blockers);
  const opts = { area: AREA, ok, count: 33, edge: 0.7, flowers: 0.6, colours: [...COLOURS], height: 1, back: /** @type {[number, number]} */ ([0, -1]), y: terrainY, seed: SEED };
  const meadow = meadowPlacements(opts);
  const bloom = meadow.filter((p) => p.colour !== undefined && !SEEDS.includes(p.colour));
  /** @type {{ x: number, z: number, y: number, scale: number }[]} */ const asters = [];
  for (const p of bloom) { // a clump of two beside a flowering tuft, never two clumps within 4 m
    if (asters.length >= 4 || asters.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 4)) continue;
    for (let k = 0; k < 2; k++) {
      const x = p.x + 0.35 * Math.cos(k * 2.3 + p.x), z = p.z + 0.35 * Math.sin(k * 2.3 + p.x);
      if (ok(x, z)) asters.push({ x, z, y: terrainY(x, z), scale: 0.95 + 0.12 * k });
    }
  }
  return { level, meadow: opts, asters };
}
const SEEDS = [0xd6cf9a, 0xbfc48a, 0xc9b98a];

/** Adds the undergrowth to a life object (hillpathlife.js's) by chaining update and dispose onto it and keeping every other member. LITE adds nothing. */
export function addUndergrowth(/** @type {{ group: import('three').Group, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const level = birdLevel(ctx?.tier);
  if (!ctx?.scene || level === 'lite') return life;
  const plan = undergrowthPlan(level), still = !!ctx.reducedMotion;
  if (!plan.meadow) return life;
  const meadow = makeMeadow({ ...plan.meadow, tier: level, reducedMotion: still });
  const asters = makeFlowers({ head: 'daisy', eye: 0xe3b93a, placements: plan.asters, colours: [ASTER], seed: SEED, tier: level, reducedMotion: still });
  for (const o of [meadow.object, asters.object]) {
    o.name = o === meadow.object ? 'hillpath:meadow' : 'hillpath:asters';
    o.traverse((/** @type {import('three').Object3D} */ m) => { m.castShadow = false; m.receiveShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
    ctx.scene.add(o);
  }
  let T = 0, done = false;
  meadow.update(0, undefined);
  asters.update(0, undefined);
  return {
    ...life,
    meadow,
    asters,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (!still) T += Math.min(dt, 0.1);
      meadow.update(T, still ? undefined : cat);
      asters.update(T, still ? undefined : cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      ctx.scene.remove(meadow.object, asters.object);
      meadow.dispose();
      asters.dispose();
    },
  };
}
