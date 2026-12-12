// Loose stones and the caves' sparkle, split out of rocks.js (file size): scree,
// crystals and gold flecks. rocks.js re-exports every name here, so importers do
// not change. hash01 comes from hashmath.js and the two small material helpers
// are local, so this file does not join the builder.js import cycle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { hash01 } from './hashmath.js';

const surfNoMap = (/** @type {THREE.ColorRepresentation} */ color, /** @type {string} */ surface) => litMaterial(color, surfaceProps(surface));

// Same as builder.js's mergedNoCast (merge, map-less material, out of the caster sweep).
function mergedNoCast(/** @type {THREE.BufferGeometry[]} */ geoms, /** @type {number} */ color, /** @type {string} */ surface) {
  const geo = geoms.length === 0 ? new THREE.BufferGeometry()
    : geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) for (const p of geoms) p.dispose();
  const m = new THREE.Mesh(geo, surfNoMap(color, surface));
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// Scree: loose stones at the foot of the rock. Each spot is a cluster of three
// to six small flattened icosahedra within half a metre of it, turned about y,
// resting on y 0 (a caller seats them on raised ground). One merged mesh,
// never taller than 0.25 m, out of the caster sweep like the other low beds.
export const SCREE_COLOR = 0x857f76;
//
// { chunky: true } (opt-in; the Gorge, polish-gorge7) makes each stone a 3D
// sandstone chunk: mostly an angular block (a box whose corners are jittered
// by a hash of the corner, so its faces stay closed, 12 triangles) and, one in
// five, a cobble (an icosahedron jittered radially, 20 triangles). Half a
// width of 0.09 to 0.22 m, as tall as 0.5 to 0.85 of its width, but never
// above SCREE_TOP. A spot that carries its wall's outward normal (nx, nz) heaps
// its stones against the wall, the biggest closest to it, spread 0.6 m each
// way along it so spots 1.5 m apart read as one bed; stones from the fourth on
// sit up to 3 cm higher, settled into the heap. A spot with no normal scatters as before.
// Each stone takes a warm sandstone shade, darker at its foot, in vertex
// colours, flat-shaded. Every number comes from hash01: no draws.
export const SCREE_SANDSTONE = [0x9a8670, 0x8a7560, 0xa89478, 0x857f76, 0x7a6a58];
const SCREE_TOP = 0.25;
const SCREE_FOOT_SHADE = 0.72;

// One chunky stone at unit size (about -1..1 on each axis), non-indexed.
function screeChunk(/** @type {number} */ id, /** @type {number} */ seed, /** @type {boolean} */ cobble) {
  let geo;
  if (cobble) {
    geo = new THREE.IcosahedronGeometry(1, 0); // non-indexed already
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
      // a hash of the vertex itself, so the copies of one corner agree
      const f = 1 + 0.3 * (hash01(x * 7.13 + z * 3.31, y * 5.77 + id, seed + 11) - 0.5);
      p.setXYZ(v, x * f, y * f, z * f);
    }
  } else {
    const box = new THREE.BoxGeometry(2, 2, 2);
    const p = box.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const sx = Math.sign(p.getX(v)), sy = Math.sign(p.getY(v)), sz = Math.sign(p.getZ(v));
      const key = (sx + 1) * 9 + (sy + 1) * 3 + (sz + 1);
      const j = (/** @type {number} */ salt) => 0.36 * (hash01(key, id, seed + salt) - 0.5);
      p.setXYZ(v, sx * (1 + j(12)), sy * (1 + j(13)), sz * (1 + j(14)));
    }
    geo = box.toNonIndexed();
    box.dispose();
  }
  return geo;
}

function chunkyScree(/** @type {readonly import('../types/worldprops.js').RockFloorSpot[]} */ spots, /** @type {number} */ seed) {
  const stones = /** @type {THREE.BufferGeometry[]} */ ([]);
  const col = new THREE.Color();
  spots.forEach((sp, /** @type {number} */ i) => {
    const n = 3 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 4);
    const wall = Number.isFinite(sp.nx) && Number.isFinite(sp.nz) && Math.hypot(sp.nx, sp.nz) > 0.5;
    for (let k = 0; k < n; k++) {
      const id = i * 8 + k;
      const cobble = hash01(i, k, seed + 7) < 0.2;
      let x, z, near;
      if (wall) {
        const l = Math.hypot(sp.nx, sp.nz);
        const nx = sp.nx / l, nz = sp.nz / l;
        // out from the wall: 0 at the wall's side, 1 at the floor's; skewed
        // toward the wall so the bed heaps against it
        const t = hash01(k, i, seed + 5) ** 1.5;
        const out = -0.45 + 0.7 * t;
        const along = 0.6 * (2 * hash01(i + k, k, seed + 8) - 1);
        x = sp.x + nx * out - nz * along;
        z = sp.z + nz * out + nx * along;
        near = 1 - t;
      } else {
        const a = hash01(k, i, seed + 4) * Math.PI * 2;
        const d = 0.5 * hash01(i + k, k, seed + 5);
        x = sp.x + Math.cos(a) * d;
        z = sp.z + Math.sin(a) * d;
        near = hash01(i, k, seed + 9);
      }
      const r = 0.09 + 0.13 * Math.min(1, 0.6 * near + 0.4 * hash01(k, i, seed + 2));
      const ratio = 0.5 + 0.35 * hash01(i, k, seed + 3);
      const lift = k >= 3 ? 0.03 * hash01(k, i, seed + 10) : 0;
      const geo = screeChunk(id, seed, cobble);
      geo.rotateY(hash01(i, k, seed + 6) * Math.PI * 2);
      geo.computeBoundingBox();
      const bb = /** @type {THREE.Box3} */ (geo.boundingBox);
      const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
      const height = Math.min(r * 2 * ratio, SCREE_TOP - lift);
      geo.scale((2 * r) / w, height / (bb.max.y - bb.min.y), (2 * r) / w);
      geo.computeBoundingBox();
      const y0 = /** @type {THREE.Box3} */ (geo.boundingBox).min.y;
      geo.translate(x, lift - y0, z);
      // a sandstone shade per stone, darker at its foot
      col.setHex(SCREE_SANDSTONE[Math.floor(hash01(id, k, seed + 15) * SCREE_SANDSTONE.length)]);
      const tint = 1 + 0.12 * (hash01(k, id, seed + 16) - 0.5);
      const p = geo.attributes.position;
      const c = new Float32Array(p.count * 3);
      for (let v = 0; v < p.count; v++) {
        const s = tint * (p.getY(v) - lift < 0.4 * height ? SCREE_FOOT_SHADE : 1);
        c[v * 3] = col.r * s; c[v * 3 + 1] = col.g * s; c[v * 3 + 2] = col.b * s;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
      geo.deleteAttribute('uv');
      geo.computeVertexNormals(); // non-indexed: flat facets
      stones.push(geo);
    }
  });
  const geo = stones.length === 0 ? new THREE.BufferGeometry()
    : stones.length === 1 ? stones[0] : mergeGeometries(stones, false);
  if (stones.length > 1) for (const p of stones) p.dispose();
  const mat = surfNoMap(0xffffff, 'cobble');
  mat.vertexColors = true;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

export function scree(/** @type {readonly import('../types/worldprops.js').RockFloorSpot[]} */ spots, /** @type {number} */ seed, /** @type {{ chunky?: boolean }} */ { chunky = false } = {}) {
  if (chunky) {
    const m = chunkyScree(spots, seed);
    m.name = 'scree';
    const g = new THREE.Group();
    g.add(m);
    return g;
  }
  const stones = /** @type {THREE.BufferGeometry[]} */ ([]);
  spots.forEach((sp, /** @type {number} */ i) => {
    const n = 3 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 4);
    for (let k = 0; k < n; k++) {
      const r = 0.08 + 0.1 * hash01(i, k, seed + 2);
      const flat = 0.4 + 0.2 * hash01(k, i, seed + 3);
      const a = hash01(k, i, seed + 4) * Math.PI * 2;
      const d = 0.5 * hash01(i + k, k, seed + 5);
      const geo = new THREE.IcosahedronGeometry(r, 0);
      geo.scale(1, flat, 1);
      geo.rotateY(hash01(i, k, seed + 6) * Math.PI * 2);
      geo.computeBoundingBox();
      geo.translate(sp.x + Math.cos(a) * d, -/** @type {THREE.Box3} */ (geo.boundingBox).min.y, sp.z + Math.sin(a) * d);
      stones.push(geo);
    }
  });
  const g = new THREE.Group();
  const m = mergedNoCast(stones, SCREE_COLOR, 'cobble');
  m.name = 'scree';
  g.add(m);
  return g;
}

// =============================================================================
// THE CAVES' SOFT GLOW (the Gorge, part 3): crystals at the foot of a cave's
// walls and gold flecks on them. Both are emissive at a gentle 0.6, so they
// read in the dark of a chamber without lighting anything, and nothing on
// them moves or flickers.
// =============================================================================
const CAVE_GLOW = 0.6;
const caveGlowMaterial = (/** @type {number} */ color) => litMaterial(color, { emissive: color, emissiveIntensity: CAVE_GLOW });

// One merged, emissive, out-of-the-shadow-pass mesh.
function glowMesh(/** @type {THREE.BufferGeometry[]} */ geoms, /** @type {number} */ color, /** @type {string} */ name) {
  const geo = geoms.length === 0 ? new THREE.BufferGeometry()
    : geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) for (const p of geoms) p.dispose();
  const m = new THREE.Mesh(geo, caveGlowMaterial(color));
  m.name = name;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// Crystals. Each spot { x, z, y, nx, nz } is at the foot of a wall, with
// (nx, nz) the unit normal pointing off the wall into the cave. A spot is a
// cluster of three to five small octahedra, 0.06-0.18 m across and 1.6 times
// as tall (so never taller than 0.3 m), spread 0.2 m either way along the
// wall and up to 0.05 m further out, each leaning gently away from the wall
// and resting on y. Every vertex stays within 0.1 m of its crystal's centre
// across the ground, so a spot 0.1 m or more off its wall keeps every crystal
// off the wall's face. One merged noCast mesh, the same every time for one
// seed.
export const CRYSTAL_SIZE = Object.freeze([0.06, 0.18]);
export const CRYSTAL_SPREAD = 0.2;
const CRYSTAL_OUT = 0.05;
const CRYSTAL_STRETCH = 1.6;
const CRYSTAL_LEAN = Object.freeze([0.1, 0.35]);
export function caveCrystals(/** @type {readonly import('../types/worldprops.js').RockSpotLoose[]} */ spots, /** @type {number} */ seed, /** @type {{ color?: number }} */ { color = 0x9fc7d8 } = {}) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  const axis = new THREE.Vector3();
  const lean = new THREE.Matrix4();
  spots.forEach((sp, /** @type {number} */ i) => {
    const nx = sp.nx ?? 0;
    const nz = sp.nz ?? 0;
    const n = 3 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 3);
    for (let k = 0; k < n; k++) {
      const s = CRYSTAL_SIZE[0] + (CRYSTAL_SIZE[1] - CRYSTAL_SIZE[0]) * hash01(i, k, seed + 2);
      const u = (hash01(k, i, seed + 3) * 2 - 1) * CRYSTAL_SPREAD;
      const v = CRYSTAL_OUT * hash01(i + k, k, seed + 4);
      const tilt = CRYSTAL_LEAN[0] + (CRYSTAL_LEAN[1] - CRYSTAL_LEAN[0]) * hash01(k, i, seed + 5);
      const geo = new THREE.OctahedronGeometry(s / 2, 0);
      geo.scale(1, CRYSTAL_STRETCH, 1);
      geo.rotateY(hash01(i, k, seed + 6) * Math.PI * 2);
      // Tip the top toward the cave: about up x n.
      if (nx !== 0 || nz !== 0) geo.applyMatrix4(lean.makeRotationAxis(axis.set(nz, 0, -nx).normalize(), tilt));
      geo.computeBoundingBox();
      // The wall runs along (-nz, nx).
      const x = sp.x - nz * u + nx * v;
      const z = sp.z + nx * u + nz * v;
      geo.translate(x, (sp.y ?? 0) - /** @type {THREE.Box3} */ (geo.boundingBox).min.y, z);
      geoms.push(geo);
    }
  });
  const g = new THREE.Group();
  g.add(glowMesh(geoms, color, 'caveCrystals'));
  return g;
}

// Gold flecks on a wall: each spot { x, y, z, nx, nz } is a point on the
// wall's face with (nx, nz) its normal into the cave, and gets one tiny flat
// diamond 0.04-0.09 m long, turned in the wall's plane and set 0.015 m off
// the face, facing out. One merged noCast mesh.
export const FLECK_SIZE = Object.freeze([0.04, 0.09]);
export const FLECK_OFF = 0.015;
export function caveFlecks(/** @type {readonly import('../types/worldprops.js').RockSpot[]} */ spots, /** @type {number} */ seed, /** @type {{ color?: number }} */ { color = 0xe8b84a } = {}) {
  const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);
  spots.forEach((sp, /** @type {number} */ i) => {
    const s = FLECK_SIZE[0] + (FLECK_SIZE[1] - FLECK_SIZE[0]) * hash01(sp.x + sp.y, sp.z, seed + 1);
    const geo = new THREE.PlaneGeometry(s, s * 0.6);
    geo.rotateZ(Math.PI / 4 + hash01(i, sp.y, seed + 2) * Math.PI);
    geo.rotateY(Math.atan2(sp.nx, sp.nz));
    geo.translate(sp.x + sp.nx * FLECK_OFF, sp.y, sp.z + sp.nz * FLECK_OFF);
    geoms.push(geo);
  });
  const g = new THREE.Group();
  g.add(glowMesh(geoms, color, 'caveFlecks'));
  return g;
}
