// =============================================================================
// SUNREED, LIGHT AND COLOUR (beauty pass). One shared soft-decal mesh (one draw call, 12-sided fans: a faint centre fading to nothing at the rim) that seats the village in its light: a cool, soft
// shade under every date palm's crown (the low dawn sun is in the north-west, so the shade lies a little to the south-east), under the clay stores, the stalls' cloths, the well, the shade cloth and
// the bench. Nothing here is solid, lit or walked on; no collider, no light, no shadow map. Placement is the plan's own (the palms, the stores,
// the stalls, the well, the shade, the bench), nothing is added where nothing stands. Draws no random number and reads no clock: the picture is the same frame under reduced motion.
// HIGH draws all; LOW every other decal (palms first); LITE and the bare rung draw none. Part of the lazy stage (sunreedstageb.js).
// =============================================================================
import * as THREE from 'three';
import * as P from './pyramidsplan.js';
import { tierName } from './natureplantbase.js';

export const LIGHT_SIDES = 12; // a decal is a fan of 12 triangles: round, never a diamond
export const LIGHT_MAX_TRIANGLES = 500;
/** The way the shade lies: away from the sun (SUN_POSITION is north-west, low), so south-east: (+x, +z). */
const SHADOW = { x: 0.83, z: 0.55 };
// Shade keeps the ground's own colour (HQ, round two): a deep green on the grass of the green bank, a warm brown on the sand, never grey or soot; at half the first round's strength.
const SHADE = 0x24391a; // deep green (the bank)
const SHADE_WARM = 0x4a3016; // warm brown (the sand, the clay)
const BROWN = new THREE.Color(0x4a3016);
const HALF = 0.2; // half strength: overlapping decals add little, so no view is darker than main by more than a hair

/** @typedef {{ x: number, z: number, a: number, b: number, alpha: number, hex: number, k?: number }} Decal  a = half-length along the shadow, b = half-width */

/** Every decal of the place, most important first (the palms, then the stores and the stalls, then the small pieces, then a darker core at the foot of the palms nearest the paths). Pure data of the plan. */
export function lightDecals() {
  /** @type {Decal[]} */ const out = [];
  const lean = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ alpha, hex = SHADE, push = 0.45, k = 1) => out.push({ x: x + SHADOW.x * a * push, z: z + SHADOW.z * a * push, a, b, alpha, hex, k });
  for (const t of P.palms()) lean(t.x, t.z, 0.6 + 0.375 * t.s, 0.425 + 0.275 * t.s, 0.5, SHADE, 0.45, 2);
  for (const s of P.STORES) lean(s.x, s.z, s.r + 1.1, s.r + 0.55, 0.55, SHADE_WARM, 0.5);
  for (const s of P.STALLS) lean(s.x, s.z, 1.35, 1.0, 0.42, SHADE, 0.3);
  lean(P.WELL.x, P.WELL.z, P.WELL.r + 0.9, P.WELL.r + 0.4, 0.45, SHADE, 0.4);
  lean(P.SHADE.x, P.SHADE.z + P.SHADE.d / 4, 2.1, 1.5, 0.34, SHADE, 0.2);
  lean(P.BENCH.x, P.BENCH.z, 1.3, 0.8, 0.4, SHADE, 0.4);
  // a darker core at the foot of the palms nearest the paths, where the child sees them most: the trunk meets the ground (a small round, last so the cap drops it first)
  const near = P.palms().map((t) => ({ t, g: P.pathGap(t.x, t.z) })).sort((p, q) => p.g - q.g);
  for (const { t } of near.slice(0, 5)) lean(t.x, t.z, 0.75 * t.s, 0.65 * t.s, 0.4, SHADE_WARM, 0.15);
  return out;
}

/** One decal as a 12-triangle fan (position xyz, colour rgba: the centre as strong as asked, the rim clear). The ellipses lie along the shadow. */
function fan(/** @type {Decal} */ d, /** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const c = new THREE.Color(d.hex);
  const tint = new THREE.Color();
    const y = (/** @type {number} */ x) => P.sandY(x) + 0.065;
  const at = (/** @type {number} */ u, /** @type {number} */ v) => [d.x + SHADOW.x * u - SHADOW.z * v, 0, d.z + SHADOW.z * u + SHADOW.x * v];
  for (let i = 0; i < LIGHT_SIDES; i++) {
    const a0 = (i / LIGHT_SIDES) * Math.PI * 2, a1 = ((i + 1) / LIGHT_SIDES) * Math.PI * 2;
    const p0 = at(Math.cos(a0) * d.a, Math.sin(a0) * d.b), p1 = at(Math.cos(a1) * d.a, Math.sin(a1) * d.b);
    for (const [p, al] of /** @type {[number[], number][]} */ ([[[d.x, 0, d.z], d.alpha], [p1, 0], [p0, 0]])) {
      pos.push(p[0], y(p[0]), p[2]);
      // green on the bank (x > -2), brown on the sand (x < -4), the two blended between
      tint.copy(c).lerp(BROWN, Math.min(1, Math.max(0, (-1 - p[0]) / 3)));
      col.push(tint.r, tint.g, tint.b, al * HALF * (d.k ?? 1));
    }
  }
}

/**
 * The decal mesh, or null on LITE and the bare rung. LOW keeps every other decal.
 * @param {{ tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean } | null} [ctx]
 */
export function makeSunreedLight(ctx = null) {
  const tier = tierName(ctx?.tier);
  if (tier === 'lite') return null;
  const all = lightDecals().slice(0, Math.floor(LIGHT_MAX_TRIANGLES / LIGHT_SIDES));
  const decals = tier === 'low' ? all.filter((_, i) => i % 2 === 0).slice(0, Math.floor(all.length / 2)) : all;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  for (const d of decals) fan(d, pos, col);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sunreed:light';
  mesh.renderOrder = 1;
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  return { object: mesh, stats: { decals: decals.length, triangles: decals.length * LIGHT_SIDES, draws: 1 }, dispose() { geo.dispose(); mat.dispose(); } };
}

/** Hooks the decals onto a life (as sunreedfar.js's withFarView does): added to the scene with it, gone with it. @template {{ update: Function, dispose: () => void }} L */
export function withSunreedLight(/** @type {L} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean }} */ ctx) {
  const light = makeSunreedLight(ctx);
  if (!light) return life;
  ctx.scene.add(light.object);
  const dis = life.dispose;
  life.dispose = () => { ctx.scene.remove(light.object); light.dispose(); dis(); };
  return life;
}
