// =============================================================================
// RED ROCK DESERT, BEAUTY PASS (first view): what a child sees in the first ten seconds, from the spawn on the road to the first bend. Before it the arrival view was a flat, even plain with a bare road and a few
// lone green blobs. Two things, no collider, no light, no random number (every place is a pure function of the plan: hash01 of its own coordinates), all clear of the paths, the pool, the colliders, the places
// of interest and the spawn:
//   1. bunchgrass (the nature kit's grass clump, dry and straw-tan, kit size): two pairs of clumps, each blade fan from ONE root, at the road's near corners. Galleta, Indian ricegrass and their cousins really do
//      grow in clumps on the sandy flats of a red-rock desert, between the sage, never in the trodden line. One instanced draw (the kit's).
//   2. loose stones and flat slabs of the red sandstone breaking through the sand: pale cobbles half sunk along both edges of the road's first stretch (staggered, so the way in reads as a stone-edged track) and
//      five outcrops of low slabs, a hand thick, wide enough to see from the path. All lower than a paw-high (0.3 m), so none needs a collider. One merged mesh (redrockdesertb:firstrocks), the one new draw
//      besides the grass.
// Reduced motion: the grass holds the kit's still frame; the stones are static. LOW: half the stones, the kit's half of the grass; LITE: none of the additions.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './redrockdesertplan.js';
import { makeGrassClump, tierName } from './natureplant.js';

const SOLID = P.redrockdesertColliders();
/** The mesh name the kit gives the stones' bucket (prefix `redrockdesertb`, key `firstrocks`). */
export const STONES_MESH = 'redrockdesertb:firstrocks';
const STRAW = Object.freeze([0xc2b06c, 0xb4a35e, 0xcfbd7c]);
const STONE = Object.freeze([0xcfae88, 0xc9a074, 0xd6b894, 0xb98862, 0xc4a07c]);
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Is (x, z) free for a low soft plant or a stone of radius r: inside the walk, off every path, the pool and the colliders, clear of the spawn and the places of interest? Pure. */
export function freeAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = P.REDROCKDESERT_BOUNDS;
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && P.pathGap(x, z) > r + 0.3 && !P.inWater(x, z)
    && !(x > P.ROCK_POOL.minX - 1.5 && x < P.ROCK_POOL.maxX + 1.5 && z > P.ROCK_POOL.minZ - 1.5 && z < P.ROCK_POOL.maxZ + 1.5)
    && Math.hypot(x - P.REDROCKDESERT_SPAWN.x, z - P.REDROCKDESERT_SPAWN.z) > 3 && !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4)
    && P.REDROCKDESERT_POIS.every((q) => Math.hypot(x - q.x, z - q.z) > 1.6 + r);
}

/** Two pairs of clumps: [anchor x, anchor z], at the arrival's near corners where the child sees them biggest. */
const GROUPS = Object.freeze([[-3.1, 31.0, 2], [3.6, 27.6, 2]]);
/** The clumps: { x, z, scale, yaw }. Pure. */
export function grassPlan() {
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  GROUPS.forEach(([ax, az, n], g) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + g, d = i === 0 ? 0 : 0.5 + hash01(g, i, 3) * 0.25, x = r2(ax + Math.cos(a) * d), z = r2(az + Math.sin(a) * d);
      if (freeAt(x, z, 0.3)) out.push({ x, z, scale: r2(1.0 + hash01(x, z, 5) * 0.2), yaw: r2(hash01(z, x, 7) * 6.28) });
    }
  });
  return out;
}

/** The stones: { x, z, r, hex, kind }, shuffled by their own hash so the first half is as good as the whole (LOW draws that half). Pure. */
export function stonePlan() {
  /** @type {{ x: number, z: number, r: number, hex: number, kind: 'stone' | 'slab' }[]} */ const out = [];
  for (let s = 33.4, k = 0; s > 3; s -= 2.3 + hash01(k, 1, 11) * 0.7, k++) { // the road's two edges, from the cat's feet to the first bend: pale cobbles half sunk in the sand, the two sides staggered, so the way in reads as a stone-edged track
    for (const side of [-1, 1]) {
      const x = r2(side * (1.95 + hash01(k, side, 15) * 0.5)), z = r2(s + (side > 0 ? 1.15 : 0) + (hash01(side, k, 17) - 0.5) * 0.5), r = 0.17 + hash01(x, z, 19) * 0.12;
      if (freeAt(x, z, r)) out.push({ x, z, r: r2(r), hex: STONE[Math.floor(hash01(z, x, 21) * STONE.length)], kind: 'stone' });
    }
  }
  for (const [ax, az, big] of [[-8.6, 28.5, 1], [9.6, 25, 1], [-7.6, 17.5, 1], [9, 11.5, 0], [-8.4, 5, 1]]) { // six outcrops of the sandstone coming up through the sand: flat slabs, a hand's width thick
    const x = r2(ax + (hash01(ax, az, 25) - 0.5)), z = r2(az), r = 0.9 + hash01(ax, az, 27) * 0.5;
    if (freeAt(x, z, r)) out.push({ x, z, r: r2(r), hex: [0xc2946c, 0xb08060][big], kind: 'slab' });
    const x2 = r2(x + 1.3 + hash01(az, ax, 29) * 0.4), z2 = r2(z + 0.4 - hash01(az, ax, 31) * 0.8), r2s = r * 0.6;
    if (freeAt(x2, z2, r2s)) out.push({ x: x2, z: z2, r: r2(r2s), hex: 0xa87a58, kind: 'slab' });
  }
  return out.map((s) => ({ s, h: hash01(s.x, s.z, 37) })).sort((a, b) => a.h - b.h).map((o) => o.s);
}

/** The stones into the kit (own bucket, one draw). Stones are chunky half-sunk blobs; slabs are flat eight-sided plates, a touch tilted, never above 0.2 m. @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M */
export function drawStones(kit, M) {
  stonePlan().forEach((s, i) => {
    if (s.kind === 'slab') { // a flat eight-sided plate of sandstone, a hand thick, its top a little smaller than its foot; the larger ones carry a smaller plate, turned
      const yaw = hash01(s.x, s.z, 43) * 3.14;
      for (let p = 0; p < (s.r > 1 ? 2 : 1); p++) kit.put('firstrocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(s.r * (1 - 0.32 * p) * 0.84, s.r * (1 - 0.32 * p), 0.12, 8), s.x + p * 0.15, 0.05 + 0.1 * p, s.z, { sz: 0.7, yaw: yaw + p * 0.9 }), p ? 0xa87a58 : s.hex, hash01(s.x, p, 47) - 0.5), { noCast: true });
      return;
    }
    kit.put('firstrocks', M.paint, K.paint(K.blob(s.x, s.r * 0.18, s.z, s.r, 900 + i, { detail: 0, squash: 0.62 }), s.hex, hash01(s.x, s.z, 41) - 0.5), { noCast: true });
  });
}

// ---- the grass and the tier ------------------------------------------------------------------------------------------------------------------
/** The bunchgrass in one instanced draw: { object, plan, stats, update, dispose }. @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o */
export function createFirstGrass(o = {}) {
  const plan = grassPlan();
  const g = makeGrassClump({ placements: plan.map((s, i) => ({ x: s.x, z: s.z, y: -0.02, yaw: s.yaw, scale: s.scale, colour: STRAW[i % STRAW.length] })), seed: 53, blade: 0xa8a45c, dry: 0.75, tier: o.tier, reducedMotion: o.reducedMotion });
  g.object.name = 'redrockdesert:bunchgrass';
  return { object: g.object, plan, stats: g.stats, update: g.update, dispose: g.dispose };
}

/** The stones for the tier: LITE none, LOW the first half (the plan is shuffled by hash, so half is as good as all). Returns the triangles drawn. @param {THREE.Object3D} scene @param {'high' | 'low' | 'lite'} rung */
export function trimStones(scene, rung) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(STONES_MESH));
  if (!m) return 0;
  const all = m.geometry.attributes.position.count / 3, n = rung === 'lite' ? 0 : rung === 'low' ? Math.floor(all / 2 / 20) * 20 : all;
  m.geometry.setDrawRange(0, n * 3);
  return n;
}

/** Wraps the stage's life: the first view's grass joins the scene, the stones are trimmed to the tier, and both are cleaned up with the life. @param {ReturnType<typeof import('./redrockdesertlife.js').createRedrockdesertLife>} base @param {{ scene: THREE.Scene, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx */
export function withFirstView(base, ctx) {
  trimStones(ctx.scene, tierName(ctx.tier));
  const grass = createFirstGrass(ctx);
  ctx.scene.add(grass.object);
  return {
    ...base,
    update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) { base.update(dt, T, cat); grass.update(T, cat); },
    grass,
    dispose() { base.dispose(); ctx.scene.remove(grass.object); grass.dispose(); },
  };
}
