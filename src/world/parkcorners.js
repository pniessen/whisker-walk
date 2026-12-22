// City Park: the nature corners (the owner's beauty pass, 2026-12-22). Small natural scenes at a cat's height, close beside the south walk, each one composed group: a big thing, a few middle things, a few tiny finds.
//   * THE FALLEN LOG, left of the walk: a park oak's sawn limb lying on the lawn, bark grain and moss painted into its surface, bracket fungi on the side that faces the walk, a fern at each end,
//     a snail on its top and acorns in the grass at its foot (an oak stands near, at (-6, 34)).
//   * THE MOSSY STUMP, right of the walk: a cut trunk with a hollowed, weathered top, moss painted up from its foot, a cluster of honey fungus at its base on the walk side, a fern behind it and a snail on its rim.
// What truly occurs here: oak and birch in mown parkland leave stumps and sawn limbs; bracket and honey fungus live on dead hardwood; ferns and moss take the damp, shaded side of both; snails and acorns follow oaks.
// ONE vertex-coloured, non-casting mesh (parkCorners) plus the nature kit's fern (one call, one draw). Seeded only (fixed layout; the kit tints by hash01 of the place), no collider, no light, nothing see-through.
// Tiers: HIGH everything; LOW fewer segments and no tiny finds, the kit halves its ferns; LITE nothing. Reduced motion: the kit holds one still frame. Triangles: see CORNER_STATS in the contract test.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { noise3 } from './rockrelief.js';
import { smoothstep } from './dressing.js';
import { withLocalUuids } from './localuuids.js';
import { makeFern } from './natureplant.js';
import { TONE, TAU, mix, shade, surface, outward, finish, frameAt, logShape, cutFace, cutWood, mossOver, shelf, mushroom, limbStub } from './parkcornershape.js';

/** Where the corners stand (metres, world). The south walk runs x = 0 from z 48 to z 20, three wide. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -4.2, z: 41.5, yaw: 0.69, len: 3.2, r0: 0.36, r1: 0.3 }),
  stump: Object.freeze({ x: 2.7, z: 34, yaw: -Math.PI / 2, r: 0.5, h: 0.6 }),
});
/** The ferns: [corner, local x, local z, scale]. */
const FERNS = /** @type {const} */ ([['log', -1.95, 0.1, 1], ['log', 1.95, -0.2, 0.9], ['stump', 0.1, -0.68, 0.9]]);

/** @param {{ x: number, z: number, yaw: number }} c @param {number} lx @param {number} lz @returns {[number, number]} */
const toWorld = (c, lx, lz) => [c.x + lx * Math.cos(c.yaw) + lz * Math.sin(c.yaw), c.z - lx * Math.sin(c.yaw) + lz * Math.cos(c.yaw)];

/** The solid parts, so the cat walks round them, not through: three circles of 0.36 m along the log, one of 0.5 m on the stump (park.js adds them to its colliders). */
export const CORNER_COLLIDERS = /** @type {readonly { x: number, z: number, r: number }[]} */ (Object.freeze([
  ...[-1.15, 0, 1.15].map((lx) => { const [x, z] = toWorld(CORNERS.log, lx, 0); return { x, z, r: 0.36 }; }),
  { x: CORNERS.stump.x, z: CORNERS.stump.z, r: 0.5 },
]));

/** The ferns' places, in the world. */
export function fernPlacements() {
  return FERNS.map(([k, lx, lz, scale], i) => { const [x, z] = toWorld(CORNERS[k], lx, lz); return { x, z, scale, yaw: 1.1 + i * 2.1 }; });
}

/** The fallen log and what grows on it, as painted parts. `fine` is the HIGH tier. */
function logParts(/** @type {boolean} */ fine) {
  const C = CORNERS.log, seed = 11, L = logShape({ len: C.len, r0: C.r0, r1: C.r1, seed });
  const m = frameAt(C.x, C.z, C.yaw), rows = fine ? 16 : 8, cols = fine ? 14 : 8;
  const dx = Math.cos(C.yaw), dz = -Math.sin(C.yaw), sx = Math.sin(C.yaw), sz = Math.cos(C.yaw); // along the log, and toward the walk
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  /** The log's bark: grain along it, fissures, grey weathering, moss up top and on the shaded side. */
  const bark = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz) => {
    const al = x * dx + z * dz, cr = x * sx + z * sz;
    const grain = noise3(al * 0.8, cr * 6, y * 6, seed + 1), fis = noise3(al * 1.1, cr * 15, y * 15, seed + 2);
    /** @type {readonly number[]} */ let c = mix(TONE.bark, TONE.barkLight, grain);
    c = mix(c, TONE.barkGrey, smoothstep(0.5, 1, noise3(al * 2, cr * 3, y * 3, seed + 4)) * 0.22 * Math.max(0, ny));
    if (fis < 0.3) c = shade(c, 0.66 + fis);
    const side = Math.max(0, nx * sx + nz * sz);
    c = mossOver(c, x, y, z, ny, side, seed, 0.03);
    return c;
  };
  const tube = surface(rows, cols, (i, j) => L.at(i / rows, (j / cols) * TAU));
  parts.push(finish(outward(tube, [0, 0.2, 0]), m, bark));
  // the sawn ends: pale sap, rings, a dark heart, a little moss creeping over the top of the rim
  for (const end of [0, 1]) {
    const u = end, ax = L.axis(u), f = fine ? 3 : 2;
    const face = cutFace(f, cols, (j) => L.at(u, (j / cols) * TAU), ax, [end ? 0.03 : -0.03, 0, 0]);
    const wm = new THREE.Vector3(ax[0], ax[1], ax[2]).applyMatrix4(m);
    const rEnd = L.R(u, 0);
    parts.push(finish(outward(face, ax), m, (x, y, z, _nx, ny) => {
      const f2 = Math.min(1, Math.hypot(x - wm.x, y - wm.y, z - wm.z) / rEnd);
      const wood = cutWood(f2);
      return mossOver(wood, x, y, z, 0.2 + 0.7 * smoothstep(wm.y, wm.y + rEnd, y), 0, seed + 20, -0.14 + 0.18 * f2);
    }, false));
  }
  // a sawn-off limb stub on top, leaning away from the walk: breaks the pipe's outline
  {
    const [px, py, pz] = L.at(0.64, 0.25), st = limbStub([px, py - 0.02, pz], [0.18, 0.86, -0.47], fine ? 0.34 : 0.28, 0.075), ew = new THREE.Vector3(...st.end).applyMatrix4(m);
    parts.push(finish(st.tube, m, bark));
    parts.push(finish(st.cap, m, (x, y, z) => cutWood(Math.min(1, Math.hypot(x - ew.x, y - ew.y, z - ew.z) / st.r))));
  }
  // bracket fungi on the side that faces the walk: stacked shelves, each growing out of the wood
  const shelves = fine ? [[0.4, 1.4, 0.18, 0.3], [0.43, 1.18, 0.14, 0.23], [0.37, 0.96, 0.11, 0.17], [0.76, 1.36, 0.15, 0.25], [0.78, 1.1, 0.11, 0.18]] : [[0.4, 1.4, 0.18, 0.3], [0.43, 1.18, 0.14, 0.23]];
  for (const [u, ang, w, d] of shelves) {
    const [px, py, pz] = L.at(u, ang), s = shelf(w, d);
    const sm = new THREE.Matrix4().compose(new THREE.Vector3(px, py - 0.005, pz - 0.01), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), new THREE.Vector3(1, 1, 1)).premultiply(m);
    const c0 = new THREE.Vector3(px, py, pz).applyMatrix4(m);
    parts.push(finish(outward(s.top, [0, -0.3, 0]), sm, (x, y, z) => {
      const k = Math.min(1, Math.hypot(x - c0.x, z - c0.z) / (d * 1.0));
      return k < 0.5 ? mix(TONE.shelfTop, TONE.shelfMid, k * 2) : mix(TONE.shelfMid, TONE.shelfRim, smoothstep(0.7, 1, k));
    }, true));
    parts.push(finish(outward(s.under, [0, 0.3, 0]), sm, () => TONE.shelfUnder, true));
  }
  return parts;
}

/** A snail (a banded shell, a pale body and two feelers) on a surface point (world x, y, z), facing `yaw`. */
function snail(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1));
  const shell = new THREE.SphereGeometry(0.021, 7, 5).scale(1, 0.95, 0.8).translate(-0.012, 0.02, 0);
  const body = new THREE.SphereGeometry(0.03, 6, 4).scale(1, 0.26, 0.32).translate(0.012, 0.007, 0);
  const feel = [-0.007, 0.007].map((z0) => new THREE.ConeGeometry(0.0035, 0.022, 3).rotateZ(-0.5).translate(0.047, 0.02, z0 * 1.4));
  const wm = new THREE.Vector3(-0.012, 0.02, 0).applyMatrix4(m);
  return [
    finish(shell, m, (px, py, pz) => { const a = Math.atan2(pz - wm.z, px - wm.x), r = Math.hypot(px - wm.x, pz - wm.z, py - wm.y); return mix(TONE.shellA, TONE.shellB, 0.5 + 0.5 * Math.sin(a * 3 + r * 160)); }),
    finish(body, m, () => TONE.body), ...feel.map((g) => finish(g, m, () => shade(TONE.body, 0.85))),
  ];
}

/** The mossy stump with honey fungus at its foot and a snail on its rim. */
function stumpParts(/** @type {boolean} */ fine) {
  const C = CORNERS.stump, seed = 23, m = frameAt(C.x, C.z, C.yaw), rows = fine ? 5 : 3, cols = fine ? 12 : 8;
  const sx = Math.sin(C.yaw), sz = Math.cos(C.yaw);
  const rad = (/** @type {number} */ u, /** @type {number} */ ang) => C.r * (1 + 0.3 * Math.pow(1 - u, 2.6)) * (1 + 0.09 * (noise3(Math.cos(ang) * 1.7 + u * 3, u * 4, Math.sin(ang) * 1.7, seed) - 0.5) * 2);
  const top = (/** @type {number} */ ang) => C.h * (1 + 0.12 * (noise3(Math.cos(ang) * 1.3, 5, Math.sin(ang) * 1.3, seed + 5) - 0.5));
  /** @type {(u: number, ang: number) => [number, number, number]} */
  const at = (u, ang) => [Math.sin(ang) * rad(u, ang), -0.05 + (top(ang) + 0.05) * u, Math.cos(ang) * rad(u, ang)];
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const side = surface(rows, cols, (i, j) => at(i / rows, (j / cols) * TAU));
  parts.push(finish(outward(side, [0, 0.2, 0]), m, (x, y, z, nx, ny, nz) => {
    const a = noise3(x * 3, y * 12, z * 3, seed + 1), fis = noise3(x * 11, y * 3, z * 11, seed + 2);
    let c = mix(TONE.bark, TONE.barkLight, a);
    if (fis < 0.32) c = shade(c, 0.68 + fis);
    c = mix(c, TONE.barkGrey, smoothstep(0.3, 0.8, y) * 0.25);
    return mossOver(c, x, y, z, ny, Math.max(0, nx * sx + nz * sz) * 0.6 + 0.3, seed, 0.1 * (1 - smoothstep(0, 0.35, y)) + 0.02);
  }));
  // the cut top, hollowed and weathered: grey-tan wood with its rings, moss creeping in from the rim
  const topFace = cutFace(fine ? 3 : 2, cols, (j) => { const p = at(1, (j / cols) * TAU); return [p[0], p[1] + 0.02, p[2]]; }, [0, C.h - 0.045, 0], [0, 0, 0]);
  parts.push(finish(outward(topFace, [0, -0.5, 0]), m, (x, y, z) => {
    const f = Math.min(1, Math.hypot(x - C.x, z - C.z) / C.r);
    const wood = mix(cutWood(f), TONE.barkGrey, 0.35 + 0.2 * noise3(x * 8, 0, z * 8, seed + 3));
    return mossOver(wood, x, y, z, 0.8 * smoothstep(0.6, 1, f), 0.5, seed + 30, -0.16 + 0.3 * smoothstep(0.55, 1, f));
  }));
  // honey fungus at the foot on the walk's side: stalks standing on the stump's own skin
  const shrooms = fine ? [[0.2, 0.05, 0.1], [0.5, 0.07, 0.12], [0.8, 0.045, 0.08], [1.15, 0.06, 0.1], [-0.2, 0.04, 0.07], [0.0, 0.035, 0.06]] : [[0.5, 0.07, 0.12], [0.2, 0.05, 0.1]];
  for (const [a, r, h] of shrooms) {
    const ang = a + 0.0, rr = rad(0.2, ang) - 0.03, mu = mushroom(r, h, 0.08 * Math.sin(a * 9));
    const mm = new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(ang) * rr, 0.08, Math.cos(ang) * rr), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)).premultiply(m);
    parts.push(finish(mu.stalk, mm, () => TONE.stalk));
    parts.push(finish(mu.cap, mm, (_x, y) => mix(TONE.honeyDark, TONE.honey, smoothstep(0.08 + 0.02, 0.2, y))));
  }
  if (fine) {
    const ang = 0.55, rr = 0.3, rim = at(1, ang), f0 = 1 - rr / rad(1, ang), rimY = rim[1] + 0.02, y0 = rimY + (C.h - 0.045 - rimY) * f0;
    const p = new THREE.Vector3(Math.sin(ang) * rr, y0 - 0.003, Math.cos(ang) * rr).applyMatrix4(m);
    parts.push(...snail(p.x, p.y, p.z, 0.4));
  }
  return parts;
}

/** Acorns lying in the grass at the log's foot (the nearby oak's), two on the walk side, one a little out. */
function acornParts() {
  const C = CORNERS.log, parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const [lx, lz, tilt] of [[0.55, 0.52, 1.2], [0.7, 0.62, 0.4], [-0.3, 0.55, 2.1]]) {
    const [x, z] = toWorld(C, lx, lz), m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.007, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.45, tilt, 0)), new THREE.Vector3(1, 1, 1));
    const nut = new THREE.SphereGeometry(0.017, 6, 4).scale(1, 1.5, 1), cap = new THREE.SphereGeometry(0.0185, 6, 2, 0, TAU, 0, Math.PI / 2).translate(0, 0.019, 0);
    parts.push(finish(nut, m, (_x, _y, _z) => TONE.acorn), finish(cap, m, () => TONE.acornCap));
  }
  return parts;
}

/**
 * Builds the corners into `scene` (the Park's life stage). `tier` is quality.js's (or a test's { name, rung, bare }); `reducedMotion` holds the kit's one still frame. Returns null on a LITE tier.
 */
export function createParkCorners(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ o) {
  const bare = !!o.tier && (o.tier.bare === true || (o.tier.rung ?? 0) >= 7);
  if (bare) return null;
  const low = !!o.tier && (o.tier.name === 'low' || (o.tier.rung ?? 0) >= 3), fine = !low;
  const group = new THREE.Group();
  group.name = 'park:corners';
  const mesh = withLocalUuids('park-corners', () => {
    const parts = [...logParts(fine), ...stumpParts(fine), ...(fine ? acornParts() : [])];
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const mm = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
    mm.name = 'park:corner-wood';
    mm.castShadow = false; mm.receiveShadow = true;
    Object.assign(mm.userData, { noMerge: true, noCast: true, noContactShadow: true });
    return mm;
  });
  group.add(mesh);
  const ferns = makeFern({ placements: fernPlacements(), seed: 5, tier: low ? 'low' : 'high', reducedMotion: !!o.reducedMotion });
  group.add(ferns.object);
  o.scene.add(group);
  return {
    group, mesh, ferns,
    triangles: () => mesh.geometry.attributes.position.count / 3,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { ferns.update(t, cat ?? undefined); },
    dispose() { o.scene.remove(group); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); ferns.dispose(); },
  };
}

/** The Park's life with the corners added: `base` is the life it already had (its update and dispose still run). With no scene (a bare test call) nothing is added. */
/** @template {{ update: (...args: never[]) => void, dispose: () => void }} T */
export function parkCornerLife(/** @type {{ scene?: import('three').Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null } | undefined} */ ctx, /** @type {T} */ base) {
  const corners = ctx?.scene ? createParkCorners({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier }) : null;
  if (!corners) return base;
  let clock = 0;
  const baseUpdate = base.update.bind(base), baseDispose = base.dispose.bind(base);
  return Object.assign(base, {
    corners,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | null} */ cat) { clock += dt || 0; corners.update(clock, cat); /** @type {(dt: number, t: number, cat: unknown) => void} */ (baseUpdate)(dt, _t, cat); }, // the life underneath still gets its own arguments
    dispose() { corners.dispose(); baseDispose(); },
  });
}
