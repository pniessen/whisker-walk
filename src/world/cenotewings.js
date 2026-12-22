// =============================================================================
// CENOTE PUEBLO beauty pass: BIRDS AND INSECTS (lazy, part of the life's chunk: cenotestageb.js; nothing here runs at start-up). Built from the shared nature kit (docs/nature-kit/birds.md):
// two great-tailed grackles (real, noisy, glossy blue-black birds of Yucatan villages and plazas; kit `crow`, walking and pecking by the lane), two butterflies and one bee working the real
// flowers (the pink bougainvillea over its wall and the potted geraniums nearest the lane). One merged mesh for the birds and one for the insects: two draw calls, no light, no collider, no
// shadow. Seeded (hash01 only), clear of the lane, the paths, the solids and the points of interest. LOW draws about half, LITE none; reduced motion holds one still frame. Existing
// sounds only: the grackles' call is the walk's own `peep`, near them. No people, nothing chases the cat (the spec's care rules C1, C7).
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

/** The great-tailed grackle: a big crow-shaped bird, glossy blue-black, a long keel-shaped tail, pale yellow eye (the beak and legs dark). */
export const GRACKLE = Object.freeze({ size: 1.8, tail: { len: 0.25, fork: 0.02, width: 0.06 }, beak: { len: 0.075, depth: 0.021, curve: 0.08 }, colours: [0x2a3a64, 0x1e2540, 0x1a2036, 0x3a5488], beakColour: 0x15151a, legColour: 0x1c1a1a });
/** The most this layer ever draws (a test reads it): the budget is 2,500 triangles and two draw calls on the top rung. */
export const WINGS = Object.freeze({ maxTriangles: 2500, drawCalls: 2, birds: 2, butterflies: 2, bees: 1, sound: Object.freeze({ x: 0, z: 0, call: 'peep', volume: 0.3, near: 9, period: 13 }) });

const solids = P.cenoteColliders();
/** Clear ground: off every path and solid by `pad` metres, and off every point of interest. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, pad = 1.2) {
  if (Q.pathGap(x, z) < pad * 0.5) return false;
  if (Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) < Q.CENOTE.r + 3) return false;
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
  for (const p of P.CENOTE_POIS) if (Math.hypot(x - p.x, z - p.z) < 2.5) return false;
  return true;
}
/** Where the grackles start: one seeded spot in each of two stretches of the lane (south, then middle), a few metres off the track. */
export function grackleHomes() {
  const out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (const [z0, z1, i] of [[6, 18, 0], [-16, -4, 1]]) {
    let best = /** @type {{ x: number, z: number } | null} */ (null);
    for (let k = 0; k < 160 && !best; k++) {
      const x = (hash01(k, i, 11) * 2 - 1) * 9, z = z0 + hash01(k, i, 12) * (z1 - z0);
      const g = Q.pathGap(x, z);
      if (g > 1.4 && g < 2.8 && clear(x, z, 1.1)) best = { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
    }
    if (best) out.push(best);
  }
  return out;
}
/** The flowers the insects work: the bougainvillea and geraniums nearest the lane, each as a bloom head [x, y, z]. */
export function flowerSites() {
  const bo = Q.bougainvillea().map((b) => ({ x: b.x, z: b.z, y: P.hillY(b.z) + 1.05 * b.s + 0.35 * b.s, d: Q.pathGap(b.x, b.z) }));
  const ge = Q.geraniums().map((g) => ({ x: g.x, z: g.z, y: P.hillY(g.z) + 0.65 * g.s * 2 + 0.3 * g.s, d: Q.pathGap(g.x, g.z) }));
  const near = (/** @type {{ x: number, y: number, d: number, z: number }[]} */ a, /** @type {number} */ n) => [...a].filter((f) => f.z > -34 && f.z < 28).sort((p, q) => p.d - q.d).slice(0, n);
  return [...near(bo, 3), ...near(ge, 3)].sort((p, q) => p.d - q.d).slice(0, 2).map((f) => /** @type {number[]} */ ([f.x, f.y, f.z]));
}

/** The layer itself. `ctx` is the life's own: { scene, reducedMotion, audio, tier }. */
export function createCenoteWings(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, bare = !!ctx.tier && ctx.tier.bare === true;
  const quality = bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const homes = grackleHomes(), sites = flowerSites();
  const ground = (/** @type {number} */ _x, /** @type {number} */ z) => P.hillY(z);
  const B = Q.CENOTEPUEBLO_BOUNDS;
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 4 && z < B.maxZ - 4 && clear(x, z, 0.8);
  const birds = makeBirds({ birds: homes.map((h, i) => ({ kind: 'crow', x: h.x, z: h.z, y: P.hillY(h.z), yaw: 1.1 + i * 2.3 })), look: GRACKLE, seed: 17, quality, reducedMotion: still, ground, ok, name: 'cenote:grackles' });
  const insects = makeInsects({
    insects: [
      { kind: 'butterfly', x: sites[0]?.[0] ?? 0, z: sites[0]?.[2] ?? 0, y: (sites[0]?.[1] ?? 1) + 0.1, scale: 3.2, colours: [0xf3d84a, 0x6b5a1e, 0xe8742a] }, // a sulphur (orange-tipped yellow), common on garden flowers in the region
      { kind: 'butterfly', x: sites[1]?.[0] ?? 0, z: sites[1]?.[2] ?? 0, y: (sites[1]?.[1] ?? 1) + 0.1, scale: 3.2, colours: [0xe8742a, 0x2a1810, 0xf4efe0] }, // a monarch-like orange one
      { kind: 'bee', x: sites[0]?.[0] ?? 0, z: sites[0]?.[2] ?? 0, y: (sites[0]?.[1] ?? 1) + 0.1, scale: 2.6 },
    ],
    sites, seed: 9, quality, reducedMotion: still, name: 'cenote:insects',
  });
  ctx.scene.add(birds.object, insects.object);
  const spot = WINGS.sound;
  let S = 0, beat = -1, disposed = false;
  return {
    birds, insects,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!still) S += Math.min(dt, 0.1);
      birds.update(S, cat); insects.update(S, cat);
      const k = Math.floor(S / spot.period);
      if (k !== beat) {
        beat = k;
        const b = birds.birds[0];
        if (!still && cat && b && Math.hypot(cat.x - b.x, cat.z - b.z) < spot.near) ctx.audio?.[spot.call]?.(spot.volume);
      }
    },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(birds.object, insects.object); birds.dispose(); insects.dispose(); },
  };
}

/** Joins the layer to the village's own life: one update, one dispose, the same group and state. */
export function withWings(/** @type {typeof import('./cenotelife.js').createCenoteLife} */ createLife) {
  return (/** @type {Parameters<typeof import('./cenotelife.js').createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), wings = createCenoteWings(ctx);
    return { ...life, wings, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); wings.update(dt, t, cat); }, dispose() { wings.dispose(); life.dispose(); } };
  };
}
