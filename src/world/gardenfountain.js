// The Secret Garden's fountain, rebuilt (water and weather pass): a round stone basin of laid blocks with a coping and a mossy damp foot, a tiered pillar with two dishes and a slender
// nozzle, and the still water in the basin and the two dishes. The playing water (the veils, the jets, the damp band on the paving, the rings) is gardenwater.js. Static, seeded by
// position only; two meshes (stone, water) where the old fountain had five. The collider is FOUNTAIN.r (garden.js) and does not change.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

/** The heights the playing water (gardenwater.js) is drawn against. */
export const FOUNTAIN_LEVELS = Object.freeze({
  basinWater: 0.43, // the basin's water: 9 cm under the coping, so the rim stands above it
  rim: 0.52,
  lowerWater: 1.015, lowerLip: 1.04, lowerR: 0.98, // the big dish
  upperWater: 1.685, upperLip: 1.7, upperR: 0.47, // the small dish
  nozzle: 1.86,
});
const L = FOUNTAIN_LEVELS;

const SEG_BASIN = 18, SEG_DISH = 16, SEG_POST = 12;
const STONE = 0xb2aea2, COPING = 0xcbc7b9, MOSS = 0x62744a, DAMP = 0x555a4e;
const hash = (/** @type {number} */ a, /** @type {number} */ b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lathe = (/** @type {number[][]} */ pts, /** @type {number} */ seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const _a = new THREE.Color(), _b = new THREE.Color();

/** Colours each triangle (flat tone per face, so the blocks read as laid stone) with `tone(x, y, z, angle)` -> hex or [hex, mixHex, amount]. */
function tinted(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number, a: number) => number | number[]} */ tone) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  geo.dispose();
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 6) { // (a lathe's faces come in pairs: one tone for the pair, so a block is a block and not two wedges)
    let x = 0, y = 0, z = 0;
    for (let q = 0; q < 6; q++) { x += p.getX(i + q) / 6; y += p.getY(i + q) / 6; z += p.getZ(i + q) / 6; }
    const t = tone(x, y, z, Math.atan2(z, x));
    if (Array.isArray(t)) { _a.setHex(t[0]); _b.setHex(t[1]); _a.lerp(_b, t[2]); } else _a.setHex(t);
    for (let k = 0; k < 6; k++) { c[(i + k) * 3] = _a.r; c[(i + k) * 3 + 1] = _a.g; c[(i + k) * 3 + 2] = _a.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}
const shade = (/** @type {number} */ hex, /** @type {number} */ k) => { _a.setHex(hex).multiplyScalar(k); return _a.getHex(); };

/** A flat disc at height y with a darker edge: the still water. Colours by vertex. */
function disc(/** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ seg, /** @type {number} */ centre, /** @type {number} */ edge) {
  const g = new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2).translate(0, y, 0);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _a.setHex(centre).lerp(_b.setHex(edge), Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / r) ** 2); c[i * 3] = _a.r; c[i * 3 + 1] = _a.g; c[i * 3 + 2] = _a.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}

/** The fountain as a group at the origin (garden.js places it): `stone` and `water` meshes. `r` is the basin's collider radius. */
export function buildFountain(/** @type {number} */ r = 1.3) {
  const k = r / 1.3;
  const parts = [];
  // the basin: a stepped plinth, a wall in two courses, a rolled coping, the inner wall down to the water
  parts.push(tinted(lathe([[1.5 * k, 0], [1.5 * k, 0.08], [1.36 * k, 0.1], [1.32 * k, 0.28], [1.31 * k, 0.43], [1.43 * k, 0.46], [1.43 * k, 0.5], [1.16 * k, 0.535], [1.13 * k, 0.4], [1.12 * k, 0.3]], SEG_BASIN), (x, y, z, a) => {
    const sector = Math.floor(((a + Math.PI) / (Math.PI * 2)) * SEG_BASIN), course = y < 0.075 ? 5 : y < 0.28 ? 0 : 1;
    const base = shade(STONE, 0.9 + hash(sector, course) * 0.2);
    if (y > 0.44) return shade(COPING, 0.95 + hash(sector, 9) * 0.1);
    const inside = Math.hypot(x, z) < 1.2 * k && y > 0.2;
    if (inside) return [base, DAMP, 0.55 + 0.4 * Math.max(0, (0.5 - y) / 0.2)];
    return y < 0.2 ? [base, MOSS, 0.45 * (1 - y / 0.2) + 0.1 * hash(sector, 3)] : base; // green and damp at the foot, where the splash lands
  }));
  // the pillar and the big dish: a fluted post, a collar, the dish with its inner floor and a rolled lip
  parts.push(tinted(lathe([[0.3, 0.2], [0.22, 0.46], [0.29, 0.5], [0.29, 0.56], [0.19, 0.6], [0.18, 0.8], [0.45, 0.88], [0.95, 0.99], [1.0, 1.03], [1.0, 1.05], [0.94, 1.06], [0.9, 1.0], [0.08, 0.97]], SEG_DISH), (x, y, z, a) => {
    const sector = Math.floor(((a + Math.PI) / (Math.PI * 2)) * SEG_DISH);
    if (y > 0.95 && y < 1.045 && Math.hypot(x, z) < 0.95) return shade(DAMP, 1.05); // the dish's floor under the water
    const tone = shade(y > 1.0 ? COPING : STONE, 0.93 + hash(sector, 4) * 0.12);
    return y < 0.6 ? [tone, MOSS, 0.12 + 0.3 * (1 - y / 0.6)] : tone;
  }));
  // the upper post and the small dish, the nozzle's slender spire above it
  parts.push(tinted(lathe([[0.12, 0.99], [0.15, 1.1], [0.15, 1.3], [0.2, 1.36], [0.13, 1.42], [0.12, 1.52], [0.3, 1.62], [0.48, 1.7], [0.48, 1.72], [0.44, 1.72], [0.41, 1.66], [0.14, 1.64], [0.06, 1.7], [0.04, 1.82], [0, 1.88]], SEG_POST), (x, y, z, a) => {
    const sector = Math.floor(((a + Math.PI) / (Math.PI * 2)) * SEG_POST);
    if (y > 1.7 && Math.hypot(x, z) < 0.12) return shade(COPING, 1.05);
    return shade(y > 1.68 ? COPING : STONE, 0.95 + hash(sector, 6) * 0.1);
  }));
  const stone = new THREE.Mesh(mergeGeometries(parts) ?? new THREE.BufferGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }));
  for (const p of parts) p.dispose();
  stone.name = 'garden:fountain-stone';
  stone.castShadow = true;
  stone.receiveShadow = true;
  const still = [disc(1.14 * k, L.basinWater, SEG_BASIN + 2, 0x6fb0c0, 0x3f7f90), disc(0.9, L.lowerWater, SEG_DISH + 2, 0x78b8c8, 0x4f8a9a), disc(0.42, L.upperWater, 12, 0x82c0d0, 0x5a96a6)];
  const water = new THREE.Mesh(mergeGeometries(still) ?? new THREE.BufferGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.12, metalness: 0.0 }));
  for (const p of still) p.dispose();
  water.name = 'garden:fountain-water';
  water.userData.noCast = true;
  const g = new THREE.Group();
  g.name = 'garden:fountain';
  g.add(stone, water);
  return g;
}
