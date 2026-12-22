// =============================================================================
// THE SEASIDE'S ROCK (beauty pass "rock and bark"): the skin of the sandstone bluff and the overlook. It moved here from seaside.js (the layered bands, the gullies, the grass lip, the broken top edge: all as they were)
// and gained, in the surface itself and never as pieces stuck on:
//   * BEDS THAT WEATHER UNEVENLY: every layer is hard or soft by its own hash. A soft layer is eaten back at its foot into a shadowed notch, the hard layer above it stands out as a ledge with a bright, sun-dried lip.
//   * JOINTS: each bed is cut into blocks (its own width and offset), so the cracks never line up from one layer to the next, as in real bedded sandstone. Some joints stop short.
//   * PITTING in the soft layers (honeycomb weathering, the sea-spray look of a bluff on a beach), and rain streaks, darker and long, running down from the grass lip.
// Every change is a brightness multiplier on one of the four band tones (painted, never pushed by height: every column still tops out at 7 m), so the collider line (z -37), the shape tests and the old mean colour stand. Seeded by position only (hash1); no clock, nothing moves.
// The faces nobody can see (the bluff's back and underside, the overlook's north and underside) are dropped from the index, which pays for the finer grid.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';

/** A deterministic 0..1 value for a number, for the strata tones. */
export function hash1(/** @type {number} */ n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
const meanOf = (/** @type {THREE.Color} */ c) => (c.r + c.g + c.b) / 3;
const ROCK_TONES = (() => {
  const tones = [0xe2cfa8, 0xc9a46c, 0xb07c58, 0xd8c4a0].map((h) => new THREE.Color(h));
  // 0.9: the old cliff was 0xb09878 times a band multiplier that averaged 0.9.
  const k = 0.9 * meanOf(new THREE.Color(0xb09878)) / (tones.reduce((a, c) => a + meanOf(c), 0) / tones.length);
  return tones.map((c) => c.multiplyScalar(k));
})();
const GULLY_MAX = 0.9;
const PUSH_MAX = 1.3;
const CAP_TONES = [0x8a9a5a, 0x7d8f50].map((h) => new THREE.Color(h));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// How far a face point sits inside the rock, 0..0.9m, by its position along the face. The ridges between gullies come out at 0.
function gully(/** @type {number} */ u, /** @type {number} */ salt) {
  const g = Math.abs(Math.sin(u * 0.9 + salt)) ** 3;
  const n = hash1(Math.round(u * 4) + salt * 31);
  return Math.min(GULLY_MAX, Math.max(0, 0.85 * g + 0.25 * n - 0.2));
}
// A band's tone index: hashed, then nudged off the band below's FINAL tone, so two neighbours never match.
const BAND_FLOOR = -2;
function bandTone(/** @type {number} */ band, /** @type {number} */ salt) {
  const n = ROCK_TONES.length;
  const pick = (/** @type {number} */ k) => Math.floor(hash1(k + salt * 13) * n) % n;
  let prev = -1;
  for (let b = Math.min(band, BAND_FLOOR); b <= band; b++) {
    const t = pick(b);
    prev = t === prev ? (t + 1) % n : t;
  }
  return prev;
}

/**
 * The weathering of one point of a face: how far it is eaten into the rock by its bed, its joint and its pits, and a brightness multiplier.
 * u runs along the face, q is the bed coordinate (whole = a bed's foot), col the width of one grid column.
 * @returns {{ push: number, light: number }}
 */
function weather(/** @type {number} */ u, /** @type {number} */ q, /** @type {number} */ col, /** @type {number} */ salt, /** @type {number} */ rowKey) {
  const band = Math.floor(q);
  const s = q - band;
  const hard = hash1(band * 3.1 + salt * 7) > 0.42;
  const depth = (hard ? 0.05 : 0.14 + 0.3 * hash1(band * 5.3 + salt)) * (1 - smooth(0, 0.42, s));
  let push = depth;
  let light = 1 - 0.3 * (depth / 0.44) + (hard && s > 0.5 ? 0.05 * smooth(0.5, 0.95, s) : 0); // a notch is shadow, a hard lip is sun-dried
  // joints: this bed's blocks are w wide from its own offset; the vertex nearest a joint is cut in (some joints stop short)
  const w = 2.2 + 2.6 * hash1(band * 1.7 + salt * 3);
  const off = w * hash1(band * 2.9 + salt * 5);
  const k = Math.round((u - off) / w);
  const d = Math.abs(u - off - k * w);
  if (d < col * 0.6 && hash1(band * 11 + k * 7 + salt) > 0.3 && s > 0.04) {
    const j = 1 - d / (col * 0.6);
    push += 0.34 * j;
    light *= 1 - 0.5 * j;
  }
  // honeycomb pits in the soft beds
  if (!hard && s < 0.8 && hash1(rowKey * 0.37 + salt * 9) > 0.93) { push += 0.13; light *= 0.76; }
  return { push, light };
}
// A rain streak: dark and long, falling from the grass lip, narrow, a few to the 10m (by the column's own hash).
function streak(/** @type {number} */ u, /** @type {number} */ drop, /** @type {number} */ salt) {
  const cell = Math.floor(u / 1.3);
  if (hash1(cell * 4.7 + salt * 21) < 0.74) return 1;
  const len = 2 + 4.5 * hash1(cell * 9.1 + salt);
  const across = 1 - Math.abs(((u / 1.3) - cell) - 0.5) * 2;
  return 1 - 0.3 * smooth(0, 0.4, across) * (1 - smooth(len * 0.4, len, drop));
}

/**
 * Drops faces from a box's index (BoxGeometry group order: px nx py ny pz nz), keeping every group at its index (an empty group stays) so code that reads geo.groups[4] still finds the seaward face.
 * Only the index drops: the vertices (so the bounding box), the colours and the colliders stay.
 */
export function dropFaces(/** @type {THREE.BufferGeometry} */ geo, /** @type {number[]} */ faces) {
  const idx = /** @type {THREE.BufferAttribute} */ (geo.index).array;
  const groups = geo.groups.map((/** @type {{ start: number, count: number, materialIndex?: number }} */ q) => ({ ...q }));
  /** @type {number[]} */ const kept = [];
  const out = groups.map((q, gi) => {
    const start = kept.length;
    if (!faces.includes(gi)) for (let k = q.start; k < q.start + q.count; k++) kept.push(idx[k]);
    return { start, count: kept.length - start, materialIndex: q.materialIndex };
  });
  geo.setIndex(new THREE.BufferAttribute(new (/** @type {Uint16ArrayConstructor} */ (idx.constructor))(kept), 1));
  geo.clearGroups();
  for (const q of out) geo.addGroup(q.start, q.count, q.materialIndex);
  return geo;
}

/** The skin of a sandstone box (the bluff and the overlook): bands, beds, joints, pits, streaks, gullies, a grass lip and a broken top. Takes the box's own geometry and returns it. */
export function strata(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ worldX, /** @type {number} */ salt) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  geo.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (geo.boundingBox);
  const { widthSegments: ws = 1, depthSegments: ds = 1, width = 1, depth = 1 } = /** @type {{ widthSegments?: number, depthSegments?: number, width?: number, depth?: number }} */ (/** @type {unknown} */ (/** @type {{ parameters?: unknown }} */ (geo).parameters) ?? {});
  const top = max.y;
  const bottom = min.y;
  const eps = 1e-4;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const x = lx + worldX;
    let y = pos.getY(i);
    const y0 = y;
    const raw = 0.8 * Math.sin(x * 0.41 + salt) + 0.3 * Math.sin(x * 1.13 + lz * 0.6 + salt * 2);
    const jag = -0.25 + 0.74 * Math.tanh(raw / 0.74); // inside -0.99..+0.49
    if (y > top - 1.5 - eps) {
      y += jag * Math.min(1, (y - (top - 1.5)) / 1.5);
      pos.setY(i, y);
    }
    const h = y0 - bottom;
    const q = h / 1.05 + 0.35 * Math.sin(x * 0.17 + salt);
    // Pushes, by original position (so coincident copies agree); the deeper of the two at a corner sets the occlusion.
    let push = 0;
    let light = 1;
    /** @type {number | null} */ let lipKey = null;
    const faceAt = (/** @type {number} */ u, /** @type {number} */ g, /** @type {number} */ colW, /** @type {number} */ key) => {
      const wv = weather(u, q, colW, salt, key + Math.round(h * 4) * 131);
      const p = Math.min(PUSH_MAX, g); // the push is by column only (never by height): the beds, joints and pits are painted, so every column still stands the full 7 m
      return { p, light: wv.light * streak(u, top - y0, salt) };
    };
    if (lz > max.z - eps) {
      const f = faceAt(x, gully(x, salt), width / ws, Math.round(x * 4));
      pos.setZ(i, lz - f.p);
      push = f.p;
      light = f.light;
      lipKey = Math.round(x * 3);
    }
    if (lx > max.x - eps || lx < min.x + eps) {
      const u = lx > 0 ? lz - 50 : lz + 50;
      const f = faceAt(u, gully(u, salt + (lx > 0 ? 0.7 : 1.3)), depth / ds, Math.round(lz * 4) + 977);
      pos.setX(i, lx > 0 ? lx - f.p : lx + f.p);
      if (f.p >= push) light = f.light;
      push = Math.max(push, f.p);
      lipKey = lipKey ?? 1000 + Math.round(lz * 3) * (lx > 0 ? 1 : -1);
    }
    const capTone = () => CAP_TONES[Math.floor(hash1(Math.round(x * 3) * 7 + Math.round(lz * 3) + salt) * 2) % 2];
    const side = nrm.getY(i) <= 0.9;
    // The grass lip: a seaward or end face vertex within a ragged 0.2..0.45m of its column's (jagged) top.
    const lip = side && lipKey !== null && Math.abs(nrm.getY(i)) < 0.5
      && y > top + jag - (0.2 + 0.25 * hash1(lipKey + salt * 17)) - eps;
    let c;
    let v = 1;
    if (!side || lip) {
      c = capTone();
    } else {
      c = ROCK_TONES[bandTone(Math.floor(q), salt)];
      if (h < 1.3) v = 0.78 + 0.22 * smooth(0, 1.3, h); // a darker, damp foot
      v *= 1 - 0.35 * Math.min(1, push / GULLY_MAX); // the cleft's shadow
      v *= light;
    }
    col[i * 3] = c.r * v;
    col[i * 3 + 1] = c.g * v;
    col[i * 3 + 2] = c.b * v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

const STONE = [0x9a9aa2, 0x8e8c92, 0xa6a39f, 0x84858d].map((h) => new THREE.Color(h));
/**
 * A beach boulder's own skin, in place of the plain grey cut stone b.rock() makes: the same stone, the same size and place (top at 0.8, so the perch stands on it), but worn:
 * an uneven, rounded shape, bedding lines that run across it in two or three tones, a darker, damp foot and a sun-bleached shoulder.
 * Seeded by the boulder's own place. Same mesh, one shared material, so no new draw call.
 */
/** The one material every boulder shares (so the walk merges them as it merged the plain ones). */
export const stoneMaterial = () => withLocalUuids('seaside-rock-mat', () => litMaterial(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.95 }));
export function weatherBoulder(/** @type {THREE.Mesh} */ mesh, /** @type {THREE.Material} */ material) {
  return withLocalUuids('seaside-rock-' + mesh.position.x + ',' + mesh.position.z, () => weatherBoulderIn(mesh, material));
}
function weatherBoulderIn(/** @type {THREE.Mesh} */ mesh, /** @type {THREE.Material} */ material) {
  const seed = mesh.position.x * 3.7 + mesh.position.z * 5.3;
  const geo = new THREE.IcosahedronGeometry(0.5, 1).toNonIndexed();
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const squash = 0.82 + 0.16 * hash1(seed);
  const bed = 0.16 + 0.1 * hash1(seed + 1);
  for (let i = 0; i < pos.count; i++) {
    let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const n = hash1(Math.round(px * 40) * 3 + Math.round(py * 40) * 7 + Math.round(pz * 40) * 11 + seed); // the same for the faces that share a corner
    const k = 0.9 + 0.2 * n + 0.08 * Math.sin(px * 9 + seed) * Math.cos(pz * 8 + seed * 2);
    px *= k; py *= k * squash; pz *= k;
    pos.setXYZ(i, px, py, pz);
    const layer = Math.floor((py + 0.5) / bed);
    const tone = STONE[Math.floor(hash1(layer * 3.3 + seed) * STONE.length) % STONE.length];
    const foot = py < -0.12 ? 0.74 + 0.26 * smooth(-0.5, -0.12, py) : 1; // the damp foot
    const sun = py > 0.18 ? 1.07 : 1;
    const v = foot * sun * (0.93 + 0.14 * hash1(layer * 7.1 + seed * 2));
    col[i * 3] = tone.r * v; col[i * 3 + 1] = tone.g * v; col[i * 3 + 2] = tone.b * v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  mesh.geometry.dispose();
  mesh.geometry = geo;
  const old = /** @type {THREE.Material} */ (mesh.material);
  mesh.material = material;
  old.dispose();
  return mesh;
}
