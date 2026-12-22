// Sunset Savanna: the painted grassland (the shared nature kit's ground, src/world/natureground*.js), round two of the ground pass. The 120 m lawn (savanna.js) keeps its mesh; its material is swapped
// for the kit's painted meadow, read by world x and z, so the whole open plain, edge to edge, has medium dry-grass grain (stamped blades and tussocks in gold, straw and olive) instead of a blurred
// plain yellow, with no new draw. The old vertex tint's swells (olive flushes, dry ochre earth, pale earth round the hole, the richer tall-grass patch) are painted in as soft zones, the trail's
// verge is dry and the trail itself the calmest strip. No new triangles and no new draw (round one already spends the pass's 2,500 triangles on stones, plates and litter). Only part of the lazy stage (savannastageb.js): nothing here runs at start-up.
// LOW: one grain sample; LITE: the colours only. Nothing moves, so reduced motion is the same picture.
import { BufferAttribute } from 'three';
import * as P from './savannaplan.js';
import { makePaintedGround } from './natureground.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const H = 60;
const TG = P.TALL_GRASS_PATCH;
const holeGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.HOLE.cx, z - P.HOLE.cz) - P.HOLE.mudR;
const tallGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(TG.minX - x, 0, x - TG.maxX), Math.max(TG.minZ - z, 0, z - TG.maxZ));

/** The recipe: the lawn's whole 120 m square. */
export const SAVANNA_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
  size: 512, // 23 cm a texel over 120 m: the zones are metres wide and soft; the grain and the tile's blades carry the fine detail
  seed: 41,
  colours: Object.freeze([0xe2c262, 0xd8b85a, 0xecce72, 0xcfae54]), // the savanna's golden grass, dry
  paths: P.TRAIL_PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 22, within: 0.55, colour: 0xb0a650, amount: 0.22, modeAmount: 0, wobble: 5 }, // olive flushes of fresher sward
    { near: 'noise', scale: 16, within: 0.5, ground: 'straw', amount: 0.35, modeAmount: 0, wobble: 4 }, // bleached straw
    { near: 'noise', scale: 30, within: 0.45, colour: 0xc89a54, amount: 0.18, modeAmount: 0, wobble: 6 }, // dry ochre earth showing through
    { near: holeGap, within: 7, colour: 0xb89a6a, amount: 0.4, modeAmount: 0, wobble: 2 }, // the pale earth round the waterhole fades out into the grass
    { near: tallGap, from: -1, within: 1, colour: 0xc8aa44, amount: 0.4, modeAmount: 0, wobble: 1.2 }, // the richer tall-grass patch
  ]),
  key: 'savanna',
});

/** Paints the lawn (the scene's 120 m ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintSavannaGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...SAVANNA_GROUND_RECIPE, onto: lawn, grain: 0.55 }) : null;
}

/** The old smooth mud disc round the waterhole (savannakit.js mudRing) would show as a hard ring on the grained floor: its outer band gets vertex alpha, clear at the rim, so it melts into the painted ground. Returns an undo. */
export function fadeMudRing(/** @type {import('three').Scene} */ scene) {
  const mud = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => c.name === 'mud' && /** @type {import('three').Mesh} */ (c).isMesh));
  if (!mud) return () => {};
  const g = mud.geometry, oldCol = g.getAttribute('color'), oldMat = mud.material, pos = g.getAttribute('position');
  if (!oldCol || !pos || Array.isArray(oldMat)) return () => {};
  const r0 = P.HOLE.r - 1, r1 = P.HOLE.mudR + 2.5, a = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const t = (Math.hypot(pos.getX(i), pos.getZ(i)) - r0) / (r1 - r0), k = Math.min(1, Math.max(0, (t - 0.45) / 0.55));
    a.set([oldCol.getX(i), oldCol.getY(i), oldCol.getZ(i), 1 - k * k * (3 - 2 * k)], i * 4); // smoothstep: solid out to 45 % of the width, clear at the rim
  }
  const mat = oldMat.clone();
  Object.assign(mat, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  g.setAttribute('color', new BufferAttribute(a, 4));
  mud.material = mat; mud.renderOrder = 1;
  return () => { g.setAttribute('color', oldCol); mud.material = oldMat; mud.renderOrder = 0; mat.dispose(); };
}

/** Paints the lawn and sets its tier (the tier is known only in the life); returns the handle with its dispose (the old lawn material comes back). */
export function addSavannaKit(/** @type {import('three').Scene} */ scene, /** @type {{ tier?: unknown }} */ ctx) {
  const painted = paintSavannaGround(scene);
  painted?.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const undoMud = fadeMudRing(scene);
  return { painted, dispose() { undoMud(); painted?.dispose(); } };
}
