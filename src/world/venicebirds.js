// Venice's birds (stage b, part of the place's life): two gulls skimming low over the square and the grand canal, between the house fronts, white and pale grey with black wing tips, and a mute swan on the quiet
// water by the hump bridge (swans and gulls both live on the real lagoon). All three are the shared nature kit's (naturebirds.js: one merged mesh, one draw call; the pigeons stay
// venicepigeons.js's), coloured and placed for this canal town. Nothing is caught, chased or hurt: the gulls circle on their own, the swan looks up at the cat and paddles off when she
// comes close. Same seed, same birds; clock-driven (the life's own seconds); reduced motion holds one still frame; LOW draws half, LITE none. Part of the lazy stage (venicestageb.js);
// no collider, no light. Budget: about 2,340 triangles and one draw call at the top rung. No insects: the town's only flowers are the window boxes, four floors up, and a bee or a
// butterfly would not fit the pass's 2,500 triangles beside three birds.
import { makeBirds, birdTier } from './naturebirds.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';

/** A gull: pale grey back, white belly and head, black wing tips, a yellow beak and pink legs. */
export const GULL = Object.freeze({ size: 1, colours: [0xc4ccd4, 0xf6f4ee, 0xf8f6f0, 0x23252a], beakColour: 0xe8b82c, legColour: 0xd98f86, beak: { len: 0.06, depth: 0.028, curve: 0.45, wide: 0.8 }, roam: 8 });
/** A mute swan: the kit's duck with white colours, a long neck and an orange bill. */
export const SWAN = Object.freeze({ size: 1, neck: 0.2, neckFwd: 0.04, colours: [0xf1efe8, 0xf8f6f0, 0xf6f4ee, 0x2b2a2a], beakColour: 0xe8742a, legColour: 0x2a2a2a, beak: { len: 0.07, depth: 0.02, curve: -0.05, wide: 1.2 }, tail: { len: 0.14, width: 0.07 }, roam: 1.3 }); // (roam: the kit keeps a swimmer's round inside this, so it stays in its pocket of canal)
/** A gull at rest on a mooring pole: the kit's crow in gull colours, a short stout beak. */
export const PERCHED = Object.freeze({ size: 1, colours: [0xc4ccd4, 0xf6f4ee, 0xf8f6f0, 0x23252a], beakColour: 0xe8b82c, legColour: 0xd98f86, beak: { len: 0.055, depth: 0.026, curve: 0.3, wide: 0.9 }, tail: { len: 0.13, width: 0.06 }, roam: 0.04, neck: 0.03 });
/** The mooring pole the perched gull keeps (veniceplan.js POLES, drawn by venicewater.js: a gold cap 2.3 m up, the pole leaning by hash01(x, z, 71)), and where its cap's top is. */
export const PERCH_POLE = P.POLES.find((p) => p.x === -4.8 && p.z === 8.3) ?? P.POLES[0];
export function capTop(/** @type {{ x: number, z: number }} */ p) {
  const lean = (hash01(p.x, p.z, 71) - 0.5) * 0.12;
  return { x: p.x - 2.3 * Math.sin(lean), y: 2.3 * Math.cos(lean) + 0.17, z: p.z };
}
/** Where they live: the flying gull's circle (home x, z, flying height m, scale) and the swan's start in its pocket of canal. */
export const GULLS = Object.freeze([{ x: 0, z: 0, y: 4.6, scale: 1.5 }].map((g) => Object.freeze(g)));
export const SWAN_AT = Object.freeze({ x: 4.2, z: 6.4, scale: 2.3 });
export const WATER_Y = 0.03; // the canal's surface (venice.js createWater y)

/** Where the swan may paddle: the grand canal between the hump bridge and the moored boat, clear of the poles, the boats and the bank. */
export function swanOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < 2.9 || x > 5.7 || z < 4.5 || z > 8.5) return false;
  if (P.POLES.some((p) => Math.hypot(x - p.x, z - p.z) < 1.1)) return false;
  return P.BOATS.every((b) => Math.abs(x - b.x) > 3.6 || Math.abs(z - b.z) > 1.5);
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createVeniceBirds(ctx) {
  const still = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const top = capTop(PERCH_POLE);
  const birds = makeBirds({
    birds: [{ kind: 'duck', x: SWAN_AT.x, z: SWAN_AT.z, y: WATER_Y, scale: SWAN_AT.scale, look: SWAN }, ...GULLS.map((g) => ({ kind: 'soarer', x: g.x, z: g.z, y: g.y, scale: g.scale, look: GULL })),
      { kind: 'crow', x: top.x, z: top.z, y: top.y, yaw: 1.2, scale: 1.5, look: PERCHED }],
    seed: 11, quality, reducedMotion: still, ground: (x, z) => (Math.hypot(x - top.x, z - top.z) < 0.13 ? top.y : 0), water: WATER_Y, ok: swanOk, name: 'venice:birds',
  });
  ctx.scene.add(birds.object);
  let T = 0, gone = false;
  return {
    birds,
    info: birds.info,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      if (!still) T += Math.min(dt || 0, 0.1);
      birds.update(T, cat ?? null);
    },
    dispose() {
      if (gone) return;
      gone = true;
      ctx.scene.remove(birds.object);
      birds.dispose();
    },
  };
}
