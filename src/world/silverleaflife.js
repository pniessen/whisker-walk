// =============================================================================
// SILVERLEAF, BIRDS AND INSECTS (2 of 2): the first life of the hillside. Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md), coloured and placed for this coast. Lazy stage only.
//   BIRDS (what a dry Aegean hillside really has): a yellow-legged gull standing on the quay's stone and another circling over the hill (the harbour gull of that sea), a European goldfinch working the
//   flowers (red face, a yellow bar on a black wing), and two hooded crows walking the olive grove's floor (grey body, black head, wings and tail). Ground birds stand, look, peck and hop; the cat sets them
//   looking and then fluttering off a few metres, and they come back; the gull soars and ignores her.
//   INSECTS: a swallowtail, a painted lady, a clouded yellow and a small white, and three honey bees, all at the flower clumps of silverleafflowers.js (poppies, marigolds, chamomile).
// One mesh for the birds, one for the insects, one for the flowers: three draw calls, no light, no collider, no shadow pass, nothing see-through, no glowing dots. Seeded placement only (mulberry32), the
// walk's own clock (never Date.now), reduced motion holds the kit's one pleasant frame, LOW draws about half, LITE none. Nothing here is solid and nothing is caught or hurt.
// =============================================================================
import { mulberry32 } from '../rng.js';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { makeFlowers, flowerSites, flowerClumps, clearAt, LIFE_SEED } from './silverleafflowers.js';

export const LIFE_SPEC = Object.freeze({ birds: 5, insects: 5, draws: 3, soarHeight: 9 });

/** The yellow-legged gull: pale, a grey back, black wing tips, a yellow beak and yellow legs. */
export const GULL = Object.freeze({ size: 1.15, colours: [0xa9b3bf, 0xf4f4f0, 0xf6f6f2, 0x1d1d22], beakColour: 0xe8b21e, legColour: 0xe2c030 });
/** The hooded crow: a pale grey body with a black head, wings and tail; dark beak and legs. */
export const HOODED_CROW = Object.freeze({ size: 1.1, colours: [0x8d9096, 0xa1a4a9, 0x17171b, 0x141418], beakColour: 0x26262a, legColour: 0x2a2a2e });
/** The European goldfinch: a warm brown back, a pale belly, a red face, a yellow bar across black wings; a pale pointed beak. */
export const GOLDFINCH = Object.freeze({ size: 1.35, colours: [0x9a7448, 0xece0c8, 0xc8362a, 0xe8bd22], beakColour: 0xe9d2b4, legColour: 0xb89a82 });
const SWALLOWTAIL = Object.freeze([0xf0d84a, 0x1e1a14, 0x3a6fcb]), PAINTED_LADY = Object.freeze([0xe58a3c, 0x2a1d16, 0xf4efe0]), CLOUDED_YELLOW = Object.freeze([0xefc93a, 0x3a3020, 0xe58a3c]), SMALL_WHITE = Object.freeze([0xf5f3ea, 0x23201c, 0x23201c]);

/** The places of every bird: seeded, each cleared by silverleafflowers.js's clearAt (off paths, colliders, olive trunks and story spots). Pure. */
export function birdPlaces(/** @type {{ x: number, z: number }[]} */ clumps = []) {
  const rnd = mulberry32(LIFE_SEED ^ 0x77);
  const find = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ gap) => {
    for (let i = 0; i < 600; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (clearAt(x, z, gap)) return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
    }
    return { x: x0, z: z0 };
  };
  const quay = find(3, 9, 32, 34.5, 0.8), crowA = find(-8, -4, 10, 18, 2.5), crowB = find(4, 8, 12, 20, 2.5);
  const fc = clumps.reduce((a, c) => (!a || P.pathGap(c.x, c.z) < P.pathGap(a.x, a.z) ? c : a), /** @type {{ x: number, z: number } | undefined} */ (undefined)); // the clump nearest a path: the goldfinch works its seed heads
  const finch = fc && clearAt(fc.x + 0.9, fc.z, 0.3) ? { x: Math.round((fc.x + 0.9) * 100) / 100, z: fc.z } : find(-7, -3.5, 18, 27, 1);
  return [
    { id: 'gull-soar', kind: 'soarer', x: 4, z: 22, y: greeceY(4, 22) + LIFE_SPEC.soarHeight, look: GULL, scale: 2.2 },
    { id: 'gull-quay', kind: 'crow', ...quay, y: greeceY(quay.x, quay.z), look: { ...GULL, size: 1.15, beak: { len: 0.07, depth: 0.02, curve: 0.2, wide: 1 } }, scale: 1.6 },
    { id: 'goldfinch', kind: 'songbird', ...finch, y: greeceY(finch.x, finch.z), look: GOLDFINCH, scale: 1.5 },
    { id: 'crow-a', kind: 'crow', ...crowA, y: greeceY(crowA.x, crowA.z), look: HOODED_CROW, scale: 1.5 },
    { id: 'crow-b', kind: 'crow', ...crowB, y: greeceY(crowB.x, crowB.z), look: HOODED_CROW, scale: 1.5 },
  ];
}

/** The insects' places: butterflies and bees, each at its own flower clump (alternating, so LOW's every second one keeps a mix). Pure. */
export function insectPlaces(/** @type {{ x: number, z: number }[]} */ clumps) {
  const kinds = [['butterfly', SWALLOWTAIL], ['bee', undefined], ['butterfly', PAINTED_LADY], ['bee', undefined], ['butterfly', CLOUDED_YELLOW], ['bee', undefined], ['butterfly', SMALL_WHITE]];
  if (!clumps.length) return [];
  return kinds.slice(0, LIFE_SPEC.insects).map(([kind, colours], i) => {
    const c = clumps[(i * 3) % clumps.length];
    return { kind: /** @type {'butterfly' | 'bee'} */ (kind), x: c.x, z: c.z, y: greeceY(c.x, c.z) + 0.5, scale: kind === 'bee' ? 1.4 : 1.7, colours: /** @type {number[] | undefined} */ (colours) };
  });
}

/** The life: birds, insects and the flowers; `ctx`: the scene, reduced motion and the quality tier (area.life's own). Returns { update(dt, t, cat), dispose(), info }. */
export function createSilverleafLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const share = quality === 'lite' ? 0 : quality === 'low' ? 0.5 : 1;
  const flowers = makeFlowers(share);
  const all = flowers.clumps.length ? flowers.clumps : [];
  const sites = flowerSites(all);
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => clearAt(x, z, 0, false);
  const places = birdPlaces(flowers.clumps.length ? flowers.clumps : flowerClumps());
  const birds = makeBirds({ birds: places, seed: 31, quality, reducedMotion: still, ground: greeceY, ok, name: 'silverleaf:birds' });
  const insects = makeInsects({ insects: insectPlaces(all), sites, seed: 17, quality, reducedMotion: still, name: 'silverleaf:insects' });
  ctx.scene.add(flowers.object, birds.object, insects.object);
  let T = 0, disposed = false;
  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!still) T += Math.min(dt, 0.1);
      birds.update(T, cat); insects.update(T, cat);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ctx.scene.remove(flowers.object, birds.object, insects.object);
      birds.dispose(); insects.dispose(); flowers.geo?.dispose();
    },
    info: Object.freeze({ birds: birds.info, insects: insects.info, flowers: { triangles: flowers.triangles, drawCalls: flowers.drawCalls } }),
    birds, insects, flowers,
  };
}
