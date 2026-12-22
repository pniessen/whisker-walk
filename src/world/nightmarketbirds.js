// =============================================================================
// THE LANTERN NIGHT MARKET (beauty pass: birds and insects). Built from the shared nature kit (docs/nature-kit/birds.md): two house sparrows that hop and peck for crumbs on the open south side of the lantern square (the kit's songbird; they flutter off when she comes within 3 m and come back), and three pale moths that circle the paper lanterns over the lanes (the kit's butterfly, drawn in
// dusty greys and creams). TRUE TO PLACE: sparrows live beside people and food in every old city; moths come to lamplight at dusk; no bee or butterfly, since there is no flower here and it is always evening.
// Nothing here is solid, nothing is caught or chased, no new light, no sound of its own (the game's own peep stays the pigeons'). Two draw calls (birds, moths), 2,320 triangles at most. Seeded: hash01 of the
// spot, no random number, no clock read (the walk's own clock drives them); reduced motion holds a still frame; LOW draws half, LITE none.
// Part of the lazy stage (nightmarketlife.js, in nightmarketstageb.js): the kit is imported here, never at start-up.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './nightmarketplan.js';

export const BIRDS = Object.freeze({ sparrows: 2, moths: 3, seed: 41, edgeMin: 0.5, edgeMax: 1.6, colliderGap: 0.7, mothY: 2.6 });
/** Where the sparrows look for crumbs: the open south side of the lantern square, between the main lane and the block wall, one pair of spots a few metres apart (each search is seeded). */
const SPARROW_AREAS = Object.freeze([{ x: -15.2, z: 10, r: 1.2 }, { x: -11, z: 10, r: 1.2 }]);
// A sparrow's colours: back, belly, head, accent (wings and tail ends). Male: grey cap, brown back; female: plainer and paler.
const SPARROW = Object.freeze([
  Object.freeze({ size: 2.4, colours: [0x8a6444, 0xb9b0a2, 0x7c7468, 0x4a3626], beakColour: 0x3a3028, legColour: 0xb89478 }),
  Object.freeze({ size: 2.4, colours: [0x9a7c5c, 0xc8bfae, 0x9a8a74, 0x5c4630], beakColour: 0x4a3c30, legColour: 0xb89478 }),
]);
const MOTH_COLOURS = Object.freeze([[0xcfc0a0, 0x8a7a5c, 0xf2e8cc], [0xb8b4a8, 0x6e685c, 0xe6e0d0], [0xd8c8a4, 0x9a8458, 0xf6ecd0]]);

/** Is (x, z) a spot a sparrow may stand: inside the place, just off a lane (not on it), clear of every collider and every block. */
export function sparrowOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.NIGHTMARKET_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  const gap = P.pathGap(x, z);
  if (gap < BIRDS.edgeMin || gap > BIRDS.edgeMax + 2.6) return false;
  if (P.BLOCKS.some((b) => x > b.x0 - 0.9 && x < b.x1 + 0.9 && z > b.z0 - 0.9 && z < b.z1 + 0.9)) return false;
  return P.nightMarketColliders().every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + BIRDS.colliderGap);
}

/** The whole plan: sparrows, moths and the lantern sites the moths circle. Pure: the same every call. */
export function birdPlan() {
  const ok = sparrowOk;
  const sparrows = SPARROW_AREAS.slice(0, BIRDS.sparrows).map((a, i) => {
    let best = { x: a.x, z: a.z }, found = false;
    for (let k = 0; k < 120 && !found; k++) {
      const ang = hash01(i, k, BIRDS.seed) * Math.PI * 2, d = Math.sqrt(hash01(k, i, BIRDS.seed + 1)) * a.r;
      const x = Math.round((a.x + Math.cos(ang) * d) * 10) / 10, z = Math.round((a.z + Math.sin(ang) * d) * 10) / 10;
      if (ok(x, z)) { best = { x, z }; found = true; }
    }
    return { ...best, found, yaw: hash01(best.x, best.z, BIRDS.seed + 2) * Math.PI * 2 };
  }).filter((s) => s.found);
  // The moths: round three lantern strings along the main lane and the square (a string's middle lantern, hung over the lane at 3 m).
  const strings = P.lanternStrings().filter((s) => P.zoneAt(s.x, s.z) === 'mainlane' || P.zoneAt(s.x, s.z) === 'square');
  const pick = [0, Math.floor(strings.length / 2), strings.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => strings[i]).filter(Boolean);
  const sites = pick.flatMap((s) => [-1, 0, 1].map((k) => [s.x + s.ax * k * s.half * 0.5, 3.0, s.z + s.az * k * s.half * 0.5]));
  const moths = pick.slice(0, BIRDS.moths).map((s, i) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: s.x, z: s.z, y: BIRDS.mothY, scale: 3.4, colours: [...MOTH_COLOURS[i % MOTH_COLOURS.length]] }));
  return { sparrows, moths, sites };
}

/** Builds the pass: { group (two meshes), update(t, cat), dispose(), info }. `ctx.tier` is the life's own tier ({ bare, rung, name }). */
export function createNightmarketBirds(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const tier = ctx.tier ?? null;
  const quality = tier && (tier.bare === true || (tier.rung ?? 0) >= 6) ? 'lite' : tier?.name === 'low' ? 'low' : birdTier(tier?.rung ?? 0);
  const plan = birdPlan(), still = !!ctx.reducedMotion;
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.NIGHTMARKET_GROUND.y(x, z);
  const birds = makeBirds({
    birds: plan.sparrows.map((s, i) => ({ kind: 'songbird', x: s.x, z: s.z, y: ground(s.x, s.z), yaw: s.yaw, look: { ...SPARROW[i % SPARROW.length], colours: [...SPARROW[i % SPARROW.length].colours] } })),
    seed: BIRDS.seed, quality, reducedMotion: still, ground, ok: sparrowOk, name: 'nightmarket:sparrows',
  });
  const moths = makeInsects({ insects: plan.moths, sites: plan.sites, seed: BIRDS.seed, quality, reducedMotion: still, near: 22, name: 'nightmarket:moths' });
  ctx.scene.add(birds.object, moths.object);
  return {
    birds, moths, plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); moths.update(t, cat ?? null); },
    info: () => ({ triangles: birds.info.triangles + moths.info.triangles, drawCalls: birds.info.drawCalls + moths.info.drawCalls, birds: birds.info.count, moths: moths.info.count }),
    dispose() { ctx.scene.remove(birds.object, moths.object); birds.dispose(); moths.dispose(); },
  };
}
