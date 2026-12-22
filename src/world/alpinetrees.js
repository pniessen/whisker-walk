// ALPINE VILLAGE: THE BIG PLANTS. The slope's mountain conifers drawn as the nature kit's drooping-tier crowns (docs/nature-kit/plants.md, makeTreeCrown 'conifer') in place of the old three smooth cones on a post.
// Groves, as high villages have them: of the plan's 29 trunks (they are the colliders, and stay) the tallest of each stand, 11, carries a kit crown and the other 18 a smaller young spruce of our own (the kit has no cheap one: its smallest is 160 triangles, these are 48).
// Two builder calls (two draws), two different crown shapes: dark spruce, and a lighter mixed group (blue-green fir and pale-needled larch). Sizes follow the plan's own trunk sizes, 6 to 10 m, with a seeded spread
// so no two neighbours match. Only on HIGH: the crowns replace the old cones (the young spruces take that mesh's geometry), so LOW and LITE keep today's look and add nothing. No collider, no light, no random draw (hash01 of the place);
// the wind moves leaf tips with the walk's own clock, and reduced motion holds the kit's still frame. Part of the lazy stage (alpinestageb.js wraps the life slot with withTrees); nothing runs at start-up.
import * as THREE from 'three';
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import { slopeTrees, slopeY } from './alpinevillageplan.js';

/** @typedef {{ x: number, z: number, y: number, scale: number, yaw: number, mix: boolean, colour?: number }} Crown */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */

const MAXCROWNS = 11; // the triangle budget: 11 kit crowns at 272 and 18 young spruces at 48
const SPACING = 4.6; // metres: two kit crowns are never closer than this; every trunk between them carries a smaller young crown (stemGeometry)
const SPRUCE = [0x2c5238, 0x376046, 0x2f5a3c], MIXED = [0x41705a, 0x4b7c63]; // spruce; fir's cooler blue-green
const LARCH = 0x7da04a; // a few of the mixed trees are larch: soft pale needles in summer

/** The crowns: the plan's tallest trunk of each stand first, then any trunk 4.6 m clear of a crowned one. Pure; every number from the plan and hash01 of the place. */
export function crownPlan() {
  const trees = [...slopeTrees()].sort((a, b) => b.s - a.s || a.x - b.x);
  /** @type {Crown[]} */ const out = [];
  for (const t of trees) {
    if (out.length >= MAXCROWNS || out.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < SPACING)) continue;
    const j = hash01(t.x, t.z, 301);
    out.push({ x: t.x, z: t.z, y: slopeY(t.x, t.z) - 0.05, scale: Math.round(t.s * (1.0 + 0.3 * j) * 100) / 100, yaw: hash01(t.x, t.z, 302) * 6.283, mix: hash01(t.x, t.z, 303) < 0.4, ...(hash01(t.x, t.z, 304) < 0.3 ? { colour: LARCH } : {}) });
  }
  return out;
}

/** The young spruces on the trunks that carry no kit crown: two drooping tiers of six points each (upper faces light, an underside dark), one geometry painted with vertex colours, at the plan's trunk sizes. It takes the place of the old cone mesh's geometry. */
export function stemGeometry() {
  const crowned = crownPlan(), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color();
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number} */ hex, /** @type {number} */ k) => { c.setHex(hex).multiplyScalar(k); pos.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
  for (const t of slopeTrees()) {
    if (crowned.some((q) => q.x === t.x && q.z === t.z)) continue;
    const y0 = slopeY(t.x, t.z), rot = hash01(t.x, t.z, 311) * 6.283, hex = SPRUCE[Math.floor(hash01(t.x, t.z, 312) * 3)], s = t.s * (0.9 + 0.25 * hash01(t.x, t.z, 313));
    for (let i = 0; i < 2; i++) {
      const r = s * (1.25 - 0.45 * i), yt = y0 + s * (0.8 + 1.15 * i), apex = [t.x, yt + s * 1.75 - 0.35 * i * s, t.z], mid = [t.x, yt - 0.2 * s, t.z], k = 0.85 + 0.15 * i;
      const tip = (/** @type {number} */ j) => { const a = rot + i * 0.7 + (j / 6) * 6.283; return [t.x + Math.cos(a) * r, yt - 0.25 * r, t.z + Math.sin(a) * r]; };
      const notch = (/** @type {number} */ j) => { const a = rot + i * 0.7 + ((j + 0.5) / 6) * 6.283; return [t.x + Math.cos(a) * r * 0.6, yt + 0.02 * s, t.z + Math.sin(a) * r * 0.6]; };
      for (let j = 0; j < 6; j++) {
        tri(apex, notch(j), tip(j), hex, k * 1.15); tri(apex, tip(j + 1), notch(j), hex, k * 0.85); // counter-clockwise seen from outside: faces point out and up
        tri(mid, tip(j), notch(j), hex, 0.5); tri(mid, notch(j), tip(j + 1), hex, 0.5); // undersides point down
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** The meshes' life: adds the two crown groups to the scene and swaps the old cone mesh's geometry for the young spruces while they are there. HIGH only (the kit's own rung name); anything else returns the life untouched. */
/**
 * @template {{ dispose: () => void }} L
 * @param {L} life
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx
 */
export function withTrees(life, ctx) {
  if (tierName(ctx.tier) !== 'high') return life;
  const plan = crownPlan();
  const make = (/** @type {boolean} */ mix) => makeTreeCrown({ kind: 'conifer', placements: plan.filter((c) => c.mix === mix), colours: mix ? MIXED : SPRUCE, seed: mix ? 5 : 2, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, trunk: 0x5a4030 });
  const groups = [make(false), make(true)];
  for (const g of groups) ctx.scene.add(g.object);
  const old = /** @type {import('three').Mesh | undefined} */ (ctx.scene.getObjectByName('alpine:pine')), was = old?.geometry, stems = stemGeometry();
  if (old) old.geometry = stems; // the old cones go, the young spruces (same mesh, same material, same shadow) take their place
  const inner = /** @type {{ update?: (dt: number, t: number, cat: CatSpot) => void, dispose: () => void }} */ (/** @type {unknown} */ (life));
  return /** @type {L & { trees: typeof groups }} */ (/** @type {unknown} */ ({
    ...life,
    trees: groups,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {CatSpot} */ cat) {
      inner.update?.(dt, t, cat);
      for (const g of groups) g.update(t, cat);
    },
    dispose() {
      for (const g of groups) { ctx.scene.remove(g.object); g.dispose(); }
      if (old && was) old.geometry = was;
      stems.dispose();
      inner.dispose();
    },
  }));
}
