// Kettle Quay beauty pass: rock and bark. The texture of what stands there, so nothing looks new: every house block gets a plinth of cut stone courses (damp and dark at the foot, moss on the shaded side, a
// chipped corner now and then, mortar showing in the joints), a tide mark of rising damp above it, soft damp blotches (darker, fading into the wall; round two dropped the pale ones and the rain streaks under the windows, which read as dirt), a grimy
// band under a stone cornice; the three terrace risers get their stone courses across the whole face (not across the ramps and the steps' landing); the three plane trees get peeling bark (cream, olive and grey
// patches, a dark ridged foot). One mesh, merged, no collider, no light, nothing moves (so reduced motion is the same still frame). Every place is hash01 of the piece's own number: the same walk draws the same
// stones. LOW draws every other stone and blotch (about half), LITE none. Part of the lazy stage (kettlequaylife.js makes it with the life); nothing here runs at start-up.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';
import { Soup, blockFaces, stoneCourses, blotch, wallColour, shade, at } from './kettlequayrockface.js';

/** Which pieces the tier gets: 0 none (a LITE or bare tier), 1 every other piece (LOW), 2 all. */
export function rockLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 2;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 1 : 2;
}

const MORTAR = 0x8d7e63, STONE_TOP = 0xcdbd9c, ROWS = 2, ROW_H = 0.55;
/** The risers of the three terrace bands, south faces: where each stands, its foot height, and the openings (ramps, the steps' landing, the garden's walled-in pocket) the courses leave bare. */
const RISERS = Object.freeze([
  { z: -14, y0: 0, gaps: [[-35, -19], [27.5, 32.5], [41.5, 46.5], [31.5, 42.5]] },
  { z: -24, y0: 1.2, gaps: [[-42, -38], [-2, 2]] },
  { z: -34, y0: 2.4, gaps: [[-42, -38], [-2, 2]] },
]);

/** One house block's walls. A LOW tier dresses every other block in full (stones, plinth, cornice) and gives every block half its blotches and rain streaks. */
function block(/** @type {Soup} */ s, /** @type {(g: THREE.BufferGeometry) => void} */ solid, /** @type {typeof R.BLOCKS[number]} */ b, /** @type {number} */ bi, /** @type {number} */ every) {
  const wall = wallColour(b.colour, hash01(b.x, b.z, 2) - 0.5), damp = shade(wall, 0.85, 0x5f6c48, 0.1), dirt = shade(wall, 0.96), tide = shade(wall, 0.88, 0x5f6c48, 0.1), dressed = bi % every === 0;
  if (dressed) {
    solid(K.paint(K.place(new THREE.BoxGeometry(b.w + 0.1, ROWS * ROW_H, b.d + 0.1), b.x, (ROWS * ROW_H) / 2, b.z), MORTAR)); // the plinth's own body: the mortar the stones sit in
    solid(K.paint(K.place(new THREE.BoxGeometry(b.w + 0.16, 0.2, b.d + 0.16), b.x, b.h - 0.1, b.z), STONE_TOP, hash01(b.x, b.z, 5) - 0.5)); // the cornice
  }
  blockFaces(b).forEach((f, fi) => {
    const seed = bi * 10 + fi, n = /** @type {[number, number, number]} */ ([f.nx, 0, f.nz]), top = ROWS * ROW_H, out = 0.016;
    /** @type {number[][]} what is already painted on this face: [u, y, half width, half height] */
    const taken = [];
    if (dressed) {
      stoneCourses(s, f, 0, ROWS, ROW_H, 0.062, seed, 1, [], 1.9, 3.0);
      const Ta = at(f, 0, top, out), Tb = at(f, f.len, top, out), Tc = at(f, f.len, top + 0.9, out), Td = at(f, 0, top + 0.9, out); // the tide mark of rising damp above the stones
      s.tri(Ta, Tb, Tc, tide, tide, wall, n); s.tri(Ta, Tc, Td, tide, wall, wall, n);
      const Ga = at(f, 0, b.h - 1.0, out), Gb = at(f, f.len, b.h - 1.0, out), Gc = at(f, f.len, b.h - 0.2, out), Gd = at(f, 0, b.h - 0.2, out); // the grime that gathers under the cornice
      s.tri(Ga, Gb, Gc, wall, wall, dirt, n); s.tri(Ga, Gc, Gd, wall, dirt, dirt, n);
    }
    if (f.nx !== 0) { // the windows are on the long faces (kettlequayparts.js drawBlocks): a rain stain under some of them, never run into the next window or the tide mark
      let w = 0;
      for (let i = 0; i < Math.floor(b.d / 3); i++) for (const wy of [2.6, 5.0]) {
        if (wy < 4 || wy + 0.7 > b.h || hash01(seed, i * 7 + wy, 95) < 0.3 || w++ % every) continue;
        const y = wy - 0.45, len = Math.min(1.3 + 1.6 * hash01(seed, i * 7 + wy, 96), y - 3.15);
        if (len < 0.45) continue;
        const wz = b.z - b.d / 2 + 2 + i * 3, u = f.nx > 0 ? b.z + b.d / 2 - wz : wz - (b.z - b.d / 2);
        taken.push([u, y - len / 2, 0.5, len / 2 + 0.1]); // round two: the drip itself is no longer drawn (it read as dirt); its space stays clear so the blotches keep their places
      }
    }
    const lo = top + 1.0, hi = b.h - 1.1, count = Math.round((f.len * (b.h - 2.2)) / 14);
    for (let k = 0, placed = 0; k < count * 3 && placed < count; k++) {
      const r = Math.min(1.3 + 1.5 * hash01(seed, k, 91), (hi - lo) / 2.5);
      if (r < 0.6 || f.len < 2.6 * r) continue;
      const u = 1.2 * r + (f.len - 2.4 * r) * hash01(seed, k, 92), y = lo + 1.2 * r + (hi - lo - 2.4 * r) * hash01(seed, k, 93);
      if (taken.some(([tu, ty, tw, th]) => Math.abs(tu - u) < tw + 1.15 * r && Math.abs(ty - y) < th + 1.2 * r)) continue;
      taken.push([u, y, 1.15 * r, 1.2 * r]);
      const damper = hash01(seed, k, 94) < 0.45; // round two: the pale blotches (the clean ones) read as a dirty patch on the wall, so only the damp ones are drawn
      if (placed++ % every === 0 && damper) blotch(s, f, u, y, r, wall, damp, seed * 31 + k, placed % 4);
    }
  });
}

/** A terrace riser's stone courses over the whole face, over a mortar slab per run between the openings. */
function risers(/** @type {Soup} */ s, /** @type {(g: THREE.BufferGeometry) => void} */ solid, /** @type {number} */ every) {
  const T = R.TERRACES;
  RISERS.forEach((r, i) => {
    if (every > 1 && i !== 1) return; // LOW: the middle riser only
    const f = { ox: T.minX, oz: r.z, ux: 1, uz: 0, nx: 0, nz: 1, len: T.maxX - T.minX };
    const gaps = r.gaps.map(([a, b]) => [a - T.minX, b - T.minX]).sort((p, q) => p[0] - q[0]);
    let from = 0;
    for (const [g0, g1] of [...gaps, [f.len, f.len]]) {
      if (g0 - from > 0.4) solid(K.paint(K.place(new THREE.BoxGeometry(g0 - from, ROWS * ROW_H, 0.04), T.minX + (from + g0) / 2, r.y0 + (ROWS * ROW_H) / 2, r.z + 0.02), MORTAR));
      from = Math.max(from, g1);
    }
    stoneCourses(s, f, r.y0, ROWS, ROW_H, 0.05, 700 + i, 1, gaps, 2.4, 3.6);
  });
}

/** The plane trees' peeling bark: a shell a little wider than the trunk, painted cream, olive and grey in blotches that run into each other, dark and ridged at the foot. */
function trunks(/** @type {(g: THREE.BufferGeometry) => void} */ solid, /** @type {number} */ every) {
  const gy = P.GARDEN_Y, cream = new THREE.Color(0xdad2b6), olive = new THREE.Color(0x8d9068), grey = new THREE.Color(0xa59a82), dark = new THREE.Color(0x6d6454), c = new THREE.Color();
  R.gardenTrees().forEach((t, ti) => {
    if (every > 1 && ti !== 0) return; // LOW: one tree
    const trunk = 0.4 * t.s, h = 2.6 * t.s;
    const g = new THREE.CylinderGeometry(trunk * 0.7 * 1.09, trunk * 1.09, h, 10, 5, true).toNonIndexed();
    K.place(g, t.x, gy + h / 2, t.z);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) {
      const ang = Math.atan2(p.getZ(v) - t.z, p.getX(v) - t.x), k = Math.round(((ang + Math.PI) / (Math.PI * 2)) * 10), up = (p.getY(v) - gy) / h;
      const row = Math.round(up * 5), a = hash01(k, row, 100 + ti), b = hash01(k + 3, row + 1, 110 + ti);
      c.copy(grey).lerp(cream, Math.min(1, Math.max(0, a - 0.4) * 2.4)).lerp(olive, Math.min(1, Math.max(0, b - 0.5) * 2.2)).lerp(dark, Math.min(1, Math.max(0, 0.3 - up) * 2.6)).multiplyScalar(k % 3 === 0 ? 0.86 : 1);
      col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    solid(g);
  });
}

export function createKettlequayRock(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const level = rockLevel(ctx.tier);
  if (level === 0) return null;
  const every = level === 1 ? 2 : 1;
  const M = K.hollowMaterials(), kit = K.createKit('kettlequayrock'), s = new Soup();
  let triangles = 0;
  const solid = (/** @type {THREE.BufferGeometry} */ g) => { triangles += g.attributes.position.count / 3; kit.put('soft', M.paint, g, { noCast: true }); };
  R.BLOCKS.forEach((b, i) => block(s, solid, b, i, every));
  risers(s, solid, every);
  trunks(solid, every);
  const soup = s.geometry();
  triangles += s.triangles;
  kit.put('soft', M.paint, soup, { noCast: true });
  const meshes = kit.meshes();
  for (const m of meshes) { m.userData.noCast = true; ctx.scene.add(m); }
  return {
    meshes,
    state: () => ({ meshes: meshes.length, triangles }),
    dispose() { for (const m of meshes) { ctx.scene.remove(m); m.geometry.dispose(); } M.paint.dispose(); },
  };
}
