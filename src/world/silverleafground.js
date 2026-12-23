// =============================================================================
// GREECE: THE GROUND. The hill as one vertex-coloured mesh (a 1.6 m grid through the walk, a coarse one out to the haze), the Amphitheatre's tiers as a second, polar mesh that lies over the
// grid where the bowl is (the grid is let down 0.25 m under it), the sea as one plane and the two far island cards. Heights are silverleafheight.js (surfaceY); the colour is baked from the
// plan: dry grass, silver-green grove, stone dust on the paths, cut stone on the quay, the court, the maze floor, the yard and the tiers. No random number.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './greeceplan.js';
import * as H from './silverleafheight.js';

const _a = new THREE.Color();
const _b = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inBox = (/** @type {{ x0: number, x1: number, z0: number, z1: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m = 0) => smooth(-m, m + 0.001, Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z));
const GRASS = 0xb0b27c;
const GROVE_GREEN = 0x97a572;
const DUST = 0xe2d7b4;
const SAND = 0xd0c49c;
const ROCK = 0x9d968a;
const FAR = Math.max(130, 0);

/** The ground's colour at (x, z) into out[0..2]. */
export function groundColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ out) {
  const B = P.GREECE_BOUNDS;
  _a.setHex(GRASS);
  const mottle = 0.94 + 0.06 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.12);
  _a.lerp(_b.setHex(GROVE_GREEN), inBox({ x0: P.GROVE.x0 - 3, x1: P.GROVE.x1 + 3, z0: P.GROVE.z0 - 3, z1: P.GROVE.z1 + 3 }, x, z, 4) * 0.8);
  _a.lerp(_b.setHex(0xc4b98e), inBox({ x0: -48, x1: -23, z0: -40, z1: -20 }, x, z, 3) * 0.5); // the yard and the overlook: dry rubble ground
  _a.lerp(_b.setHex(0xc9c1a6), inBox(P.MAZE, x, z, 1.5) * 0.9); // the maze floor, swept stone
  _a.lerp(_b.setHex(0xc6bda4), inBox(P.COURT, x, z, 1.5) * 0.95); // the court's paving
  const q = smooth(P.QUAY.z0 - 1.2, P.QUAY.z0 + 0.4, z); // the quay: cut stone along the south edge
  _a.lerp(_b.setHex(0xcbc2aa), q);
  const slab = 0.96 + 0.04 * Math.sin(x * 1.3) * Math.sin(z * 1.1); // slab seams, faint on the coarse grid
  _a.multiplyScalar(1 + (slab - 1) * q);
  const g = P.pathGap(x, z);
  _a.lerp(_b.setHex(DUST), (1 - smooth(-0.35, 0.45, g)) * 0.92 * (1 - q)); // the paths: stone dust, soft at the edge
  _a.lerp(_b.setHex(0xd6cdb4), (1 - smooth(4, 5.2, Math.hypot(x - H.BOWL.x, z - H.BOWL.z))) * 0.95); // the stage's round floor
  const cove = Math.hypot(x - P.COVE.x, z - P.COVE.z);
  _a.lerp(_b.setHex(SAND), (1 - smooth(P.COVE.r - 1.5, P.COVE.r + 1.2, cove)) * 0.9); // the cove's bed
  const slip = Math.hypot((x - P.BOAT.x) / 1.0, (z - P.BOAT.z) / 1.3);
  _a.lerp(_b.setHex(SAND), (1 - smooth(1.2, 2.3, slip)) * 0.9);
  const dx = Math.max(B.minX - x, 0, x - B.maxX); const dz = Math.max(B.minZ - z, 0, z - B.maxZ);
  const outside = Math.hypot(dx, dz);
  _a.lerp(_b.setHex(ROCK), (x > B.maxX ? smooth(0, 5, x - B.maxX) : 0) * 0.85); // the east rock face
  _a.lerp(_b.setHex(P.LOOK.stoneShade), (z > B.maxZ ? smooth(0, 0.6, z - B.maxZ) : 0)); // the quay's face
  _a.lerp(_b.setHex(0xa6a678), (z < B.minZ ? smooth(0, 8, B.minZ - z) : 0) * 0.5); // the far ridge, a dry green-brown
  _a.lerp(_b.setHex(0xc9d2c0), smooth(0, FAR, outside) * 0.35); // the far hill goes pale in the haze
  _a.multiplyScalar(mottle);
  out[0] = _a.r; out[1] = _a.g; out[2] = _a.b;
}

/** The grid lines of one axis: a 1.6 m grid through the walk, coarser lines out to the edge of the drawn ground. */
function lines(/** @type {number} */ min, /** @type {number} */ max) {
  const out = [-FAR, -FAR * 0.8, -FAR * 0.62, -FAR * 0.48, -FAR * 0.36, min - 18, min - 10, min - 5, min - 2.5];
  const n = Math.round((max - min) / 1.6);
  for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
  out.push(max + 2.5, max + 5, max + 10, max + 18, FAR * 0.36, FAR * 0.48, FAR * 0.62, FAR * 0.8, FAR);
  return out;
}

const COVER_R = H.BOWL_R1 + H.BOWL_BLEND; // the tier mesh reaches out to where the bowl has melted into the hill
/** How far the grid is let down under the tiers (0 outside them). */
function hide(/** @type {number} */ x, /** @type {number} */ z) {
  const r = Math.hypot(x - H.BOWL.x, z - H.BOWL.z);
  const s = -(z - H.BOWL.z) / Math.max(r, 1e-6);
  return 0.25 * smooth(0, 0.2, s) * smooth(COVER_R, COVER_R - 3, r) * smooth(0, 0.5, r);
}

export function groundGeometry() {
  const B = P.GREECE_BOUNDS;
  const xs = lines(B.minX, B.maxX);
  const zs = lines(B.minZ, B.maxZ);
  const nx = xs.length; const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const rgb = [0, 0, 0];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = xs[i]; pos[k * 3 + 1] = H.surfaceY(xs[i], zs[j]) - hide(xs[i], zs[j]); pos[k * 3 + 2] = zs[j];
      groundColour(xs[i], zs[j], rgb);
      col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
      uv[k * 2] = xs[i] / 260 + 0.5; uv[k * 2 + 1] = 0.5 - zs[j] / 260;
    }
  }
  const index = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i; const b = a + 1; const c = a + nx; const d = c + 1;
      if ((i + j) % 2 === 0) index.push(a, c, b, b, c, d); else index.push(a, c, d, a, d, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The Amphitheatre's tiers: a polar grid over the bowl's north half (rings every 0.3 m, a segment every 3.6 degrees), the stone alternating a shade tier by tier. */
export function tierGeometry() {
  const r0 = 0.3; const dr = 0.4; const rings = Math.round((COVER_R - r0) / dr) + 1; const segs = 46;
  const n = rings * (segs + 1);
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const rgb = [0, 0, 0];
  for (let i = 0; i < rings; i++) {
    const r = r0 + i * dr;
    for (let s = 0; s <= segs; s++) {
      const a = (Math.PI * s) / segs;
      const x = H.BOWL.x + r * Math.cos(a); const z = H.BOWL.z - r * Math.sin(a);
      const k = i * (segs + 1) + s;
      pos[k * 3] = x; pos[k * 3 + 1] = H.greeceY(x, z) + 0.004; pos[k * 3 + 2] = z;
      groundColour(x, z, rgb);
      const u = (r - H.BOWL.r0) / H.BOWL.tier; const f = u - Math.floor(u);
      const tread = u > 0 && u < H.BOWL.n ? 1 - 0.14 * smooth(0.3, 0.45, f) * (1 - smooth(0.95, 1, f)) : 1; // a riser is a shade darker than its tread
      const stone = u > 0 && u < H.BOWL.n + 0.4 ? 0.9 : 1 - smooth(H.BOWL_R1, COVER_R, r); // the tiers are stone; the bowl's edge melts into the hill
      _a.setRGB(rgb[0], rgb[1], rgb[2]).lerp(_b.setHex(r < H.BOWL.r0 ? 0xd6cdb4 : 0xcdc4ac), stone * 0.9).multiplyScalar(tread * (Math.floor(u) % 2 === 0 ? 1 : 0.95));
      col[k * 3] = _a.r; col[k * 3 + 1] = _a.g; col[k * 3 + 2] = _a.b;
      uv[k * 2] = x / 260 + 0.5; uv[k * 2 + 1] = 0.5 - z / 260;
    }
  }
  const index = [];
  for (let i = 0; i < rings - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const a = i * (segs + 1) + s; const b = a + 1; const c = a + segs + 1; const d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** @param {THREE.BufferGeometry} geo @param {string} name */
function groundMesh(geo, name) {
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
  m.name = name;
  m.receiveShadow = true;
  Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

/** The sea (one plane, the quay's face drops into it) and two far island cards in haze (flat, unlit, in their own fog). */
function drawSea(/** @type {THREE.Scene} */ scene) {
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 520).rotateX(-Math.PI / 2), litMaterial(P.LOOK.sea, { roughness: 0.55 }));
  sea.position.set(0, 0, 270);
  sea.name = 'silverleaf:sea';
  Object.assign(sea.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(sea);
  const haze = new THREE.MeshBasicMaterial({ color: 0xa9b9c4, fog: false, side: THREE.DoubleSide });
  const cards = [];
  for (const [cx, cz, w, h] of [[-95, 190, 80, 10], [85, 215, 120, 15]]) { // two flat islands, a long low swell and a short one (one mesh: the cards are baked where they stand)
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.quadraticCurveTo(-w * 0.2, h * 1.3, 0, h); shape.quadraticCurveTo(w * 0.25, h * 1.1, w / 2, 0); shape.lineTo(-w / 2, 0);
    cards.push(new THREE.ShapeGeometry(shape, 6).translate(cx, -0.5, cz));
  }
  const card = new THREE.Mesh(mergeGeometries(cards), haze);
  for (const c of cards) c.dispose();
  card.name = 'silverleaf:island';
  Object.assign(card.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(card);
}

export function drawGround(/** @type {THREE.Scene} */ scene) {
  scene.add(groundMesh(groundGeometry(), 'silverleaf:ground'));
  scene.add(groundMesh(tierGeometry(), 'silverleaf:tiers'));
  drawSea(scene);
}
