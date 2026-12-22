// =============================================================================
// SILVERLEAF, NATURE CORNERS: four small scenes at the cat's height, close beside the paths, each one composed group (a big thing, some middle things, a few tiny ones), the way they truly occur on a dry
// limestone hillside of olives under a Greek sun: (1) a limestone outcrop, three weathered blocks painted with orange, grey-green and yellow lichen, a drift of dry straw grass at its foot and a few
// white-banded snail shells sealed to the stone (these snails sleep through the summer on stones and stems); (2) an old olive stump, silver-grey, furrowed, flared at the foot, with a dark hollow in its top and
// fallen olives, black and green, round it; (3) a fallen olive limb lying in the grass, one end split pale, a few shelf fungi on its path side, lichen on the bark, olives and a snail; (4) a second outcrop at the
// east fork. Not here, because it does not occur here: moss, ferns, mushrooms in rings, running water.
// Placement is seeded and checked (inside the hill, 1.5 to 3.2 m off a path, off colliders, olive trunks, story spots, flower clumps and paving). Our own shapes, merged into ONE draw call, and the dry grass
// from the shared plants kit (one more). No collider, no light, no shadow, no see-through, no random number (hash01 and a seeded stream), no clock: nothing moves, so reduced motion shows the same frame.
// HIGH draws all four; LOW the first three with plainer, rounder bodies and none of the tiny finds (about half the triangles); LITE none. Lazy stage only.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { isPaved } from './silverleafgroundtex.js';
import { makeGrassClump } from './natureplantflora.js';
import { clearAt, flowerClumps } from './silverleafflowers.js';

export const CORNER_SPEC = Object.freeze({ corners: 4, triCap: 2500, draws: 2, name: 'silverleaf:corners', seed: 0x5c0f13 });

/** The stone, lichens, bark and olives of a dry limestone hill. */
const STONE = [0xb9ad92, 0xa59a82, 0x948a74], LICHEN = [0xbb9a58, 0xa4a98a, 0xb9b270], BARK = 0x54443a, BARK_DARK = 0x1e1712, HEART = 0xd9c49a, HOLLOW = 0x2a221b, STRAW = 0xc2ad62;
const OLIVE_FRUIT = [0x30222f, 0x3d2c3a, 0x6f7d3b, 0x56602f], SHELL = [0xf1ebdc, 0xd9cdb2], SHELF = [0xe6d9bd, 0xb89a6c];
const col = new THREE.Color(), col2 = new THREE.Color();

/** Fills the colour and uv attributes a merge needs and returns the geometry non-indexed. @param {THREE.BufferGeometry} g @param {(i: number, x: number, y: number, z: number) => THREE.Color} colourAt */
function finish(g, colourAt) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = colourAt(i, p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.attributes.normal) out.computeVertexNormals();
  return out;
}

/** A weathered block: an icosahedron pushed about by hash01 of each point's direction, flat underneath and sunk, painted pale at the top and dark at the foot with lichen painted into the upper faces. y is the ground. */
function stone(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ seed, /** @type {number} */ hex, /** @type {number} */ detail, /** @type {number} */ yaw) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i), k = 0.82 + 0.36 * hash01(Math.round(dx * 6) + seed, Math.round(dz * 6), seed + Math.round(dy * 6));
    p.setXYZ(i, dx * k * rx, (dy < 0 ? dy * 0.55 : dy) * k * ry, dz * k * rz);
  }
  g.rotateY(yaw);
  g.translate(x, y + ry * 0.38, z);
  g.computeVertexNormals();
  return finish(g, (_i, vx, vy, vz) => {
    const t = Math.max(0, Math.min(1, (vy - y) / (ry * 1.1)));
    col.setHex(hex).multiplyScalar(0.58 + 0.42 * t);
    const blot = hash01(Math.round((vx - x) * 2.4) + seed, Math.round((vz - z) * 2.4), seed + 31); // lichen: blotches a hand wide, on the upper faces only
    if (blot > 0.46 && t > 0.3) col.lerp(col2.setHex(LICHEN[Math.floor(hash01(Math.round((vx - x) * 2.4), Math.round((vz - z) * 2.4), seed + 33) * 3) % 3]), 0.6);
    return col;
  });
}

/** A tube along a centre line, radius per ring, its surface furrowed and flared; `ref` is the axis the frame turns about. Painted bark colour in the ridges and dark in the grooves, `foot` darkening the lowest ring. */
function tube(/** @type {THREE.Vector3[]} */ centres, /** @type {number[]} */ radii, /** @type {number} */ M, /** @type {number} */ seed, /** @type {THREE.Vector3} */ ref, /** @type {number} */ furrow) {
  const pos = [], idx = [], R = centres.length;
  for (let i = 0; i < R; i++) {
    const a = centres[Math.max(0, i - 1)], b = centres[Math.min(R - 1, i + 1)];
    const T = new THREE.Vector3().subVectors(b, a).normalize(), N = new THREE.Vector3().crossVectors(T, ref).normalize(), B = new THREE.Vector3().crossVectors(T, N);
    for (let j = 0; j < M; j++) {
      const ang = (j / M) * Math.PI * 2, f = 1 + furrow * (0.6 * Math.sin(ang * 3 + seed + i * 0.8) + 0.4 * Math.sin(ang * 5 + seed * 2 - i * 0.5)), r = radii[i] * f;
      const v = new THREE.Vector3().copy(centres[i]).addScaledVector(N, Math.cos(ang) * r).addScaledVector(B, Math.sin(ang) * r);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = (i + 1) * M + j, d = (i + 1) * M + ((j + 1) % M);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, M, R };
}

/** The same tube, painted: ridges in the bark colour, grooves darker (by each point's distance from the axis of its ring), a darker lowest ring. */
function bark(/** @type {ReturnType<typeof tube>} */ t, /** @type {THREE.Vector3[]} */ centres, /** @type {number[]} */ radii, /** @type {number} */ lichenSeed) {
  const p = t.g.attributes.position;
  const out = finish(t.g, (i, x, y, z) => {
    const ring = Math.floor(i / t.M), c = centres[ring], d = Math.hypot(x - c.x, y - c.y, z - c.z) / radii[ring];
    col.setHex(BARK).lerp(col2.setHex(BARK_DARK), Math.max(0, Math.min(1, (1.02 - d) * 5.5)));
    if (ring === 0) col.multiplyScalar(0.8);
    const blot = hash01(Math.round(x * 5) + lichenSeed, Math.round(z * 5), lichenSeed + Math.round(y * 5));
    if (blot > 0.86 && p) col.lerp(col2.setHex(LICHEN[1]), 0.55); // grey-green lichen in patches
    return col;
  });
  out.computeVertexNormals(); // flat faces, as the world's olive trunks are
  return out;
}

/** A flat disc of one colour (a cut end, the hollow's floor), facing along `normal` with its centre at c. */
function disc(/** @type {THREE.Vector3} */ c, /** @type {number} */ r, /** @type {THREE.Vector3} */ normal, /** @type {number} */ hex, /** @type {number} */ seg, /** @type {number} */ rim) {
  const g = new THREE.CircleGeometry(r, seg);
  g.lookAt(normal);
  g.translate(c.x, c.y, c.z);
  return finish(g, (_i, x, y, z) => (Math.hypot(x - c.x, y - c.y, z - c.z) > r * 0.9 ? col.setHex(hex).multiplyScalar(rim) : col.setHex(hex)));
}

/** A small ball (an olive, a pebble, a snail shell): an icosahedron stretched rx, ry, rz and turned, sitting on y; banded by height when `band` is given. */
function ball(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ detail, /** @type {number | null} */ band = null) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  g.scale(rx, ry, rz);
  g.rotateY(yaw);
  g.translate(x, y + ry * 0.8, z);
  g.computeVertexNormals();
  return finish(g, (_i, _x, vy) => (band !== null && Math.sin((vy - y) / ry * 5) > 0.3 ? col.setHex(band) : col.setHex(hex)));
}

/** A shelf fungus on a trunk: a half-disc fan standing out from the bark, cream above, buff at the rim, tilted a little up. (x, y, z) is where it joins; `out` the direction it points (radians in the xz plane). */
function shelf(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ out, /** @type {number} */ seed) {
  const g = new THREE.CircleGeometry(r, 7, 0, Math.PI);
  g.scale(1, 0.62, 1); // a half-moon wider than it is deep
  g.rotateX(-Math.PI / 2 + 0.18); // flat, tilted up at the free edge
  g.rotateY(Math.atan2(-Math.cos(out), -Math.sin(out))); // the half-disc points along `out`
  g.translate(x, y, z);
  return finish(g, (_i, vx, _vy, vz) => col.setHex(Math.hypot(vx - x, vz - z) > r * 0.55 ? SHELF[1] : SHELF[0]).multiplyScalar(0.92 + 0.08 * hash01(seed, Math.round(vx * 50), 5)));
}

/** @typedef {{ id: string, kind: 'outcrop' | 'stump' | 'limb' | 'outcrop2', x: number, z: number, yaw: number }} Corner */

/** The corners' places: seeded, each in a window by its path, with a clear ring about 1.1 m wide round it. Pure. */
export function cornerPlaces() {
  const rnd = mulberry32(CORNER_SPEC.seed), clumps = flowerClumps();
  const wins = /** @type {{ id: string, kind: Corner['kind'], x0: number, x1: number, z0: number, z1: number }[]} */ ([
    { id: 'outcrop-arrival', kind: 'outcrop', x0: -4.9, x1: -3.6, z0: 25, z1: 30.4 }, // left of the spine, in the arrival view
    { id: 'stump-arrival', kind: 'stump', x0: 3.6, x1: 4.9, z0: 25, z1: 30.4 }, // right of the spine, in the arrival view
    { id: 'limb-west', kind: 'limb', x0: -19, x1: -9.5, z0: 4.4, z1: 5.5 }, // south of the west fork's lane
    { id: 'outcrop-east', kind: 'outcrop2', x0: 2.6, x1: 5.4, z0: 2.4, z1: 4.8 }, // south of the east fork's lane, in the grove's first clearing
    { id: 'outcrop-east', kind: 'outcrop2', x0: 3.8, x1: 10.5, z0: 10.2, z1: 12 }, // or north of it
  ]);
  /** @type {Corner[]} */ const out = [];
  for (const w of wins) {
    if (out.some((o) => o.id === w.id)) continue;
    /** @type {Corner | null} */ let hit = null;
    for (let i = 0; i < 700 && !hit; i++) {
      const x = w.x0 + rnd() * (w.x1 - w.x0), z = w.z0 + rnd() * (w.z1 - w.z0), gap = P.pathGap(x, z);
      if (gap < 1.5 || gap > 3.2 || isPaved(x, z) || clumps.some((c) => Math.hypot(x - c.x, z - c.z) < 1.8)) continue;
      if (![[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([dx, dz]) => clearAt(x + dx, z + dz, 0.8))) continue;
      if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 4)) continue;
      const e = 0.2, gx = P.pathGap(x + e, z) - P.pathGap(x - e, z), gz = P.pathGap(x, z + e) - P.pathGap(x, z - e); // the way away from the path
      hit = { id: w.id, kind: w.kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: Math.atan2(gx, gz) };
    }
    if (hit) out.push(hit);
  }
  return out;
}

/** The ground's lowest height under a corner's footprint, so nothing hangs on the slope. */
const footY = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...[[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([dx, dz]) => greeceY(x + dx, z + dz)));

/** One outcrop in the corner's own frame (z toward the path is -z after the yaw: the big block behind, the small ones in front), at ground y. Returns geometry and where its grass and snails go. */
function outcropPieces(/** @type {Corner} */ c, /** @type {boolean} */ high) {
  const s = Math.round(c.x * 7 + c.z * 13), d = high ? 1 : 0, n = [], small = c.kind === 'outcrop2';
  n.push(stone(0, 0, 0, 0.78, 0.5, 0.62, s, STONE[0], d, 0.4)); // the big block: a person-high-cat sized boulder, pale
  n.push(stone(0.55, 0, -0.62, 0.5, 0.3, 0.42, s + 5, STONE[1], d, -0.5)); // the middle one, leaning on its foot
  if (!small) n.push(stone(-0.62, 0, -0.5, 0.36, 0.22, 0.34, s + 9, STONE[2], d, 1.1)); // the small one
  /** @type {{ grass: [number, number][], finds: THREE.BufferGeometry[] }} */
  const out = { grass: [[0.1, -0.95], [-0.95, -0.15]], finds: [] };
  if (high && !small) {
    for (const [k, [dx, dz]] of [[0.08, 0.2], [0.17, 0.08], [-0.06, 0.12]].entries()) out.finds.push(ball(dx, 0.4 * (0.5 + 0.2 * k) + 0.2, dz - 0.05, 0.026, 0.022, 0.026, k, SHELL[k % 2], 0, 0x8d6b44)); // snail shells on the big block's shoulder
    for (const [k, [dx, dz]] of [[0.2, -0.95], [0.95, -0.5]].entries()) out.finds.push(ball(dx, 0, dz, 0.04 + 0.02 * hash01(s, k, 3), 0.025, 0.05, k, STONE[k % 3], 0)); // pebbles
  }
  return { geos: [...n, ...out.finds], grass: out.grass };
}

/** The olive stump in the corner's frame: a furrowed, flared trunk about a shin high with a hollow top, olives lying round it. */
function stumpPieces(/** @type {Corner} */ c, /** @type {boolean} */ high) {
  const s = Math.round(c.x * 5 + c.z * 11), rings = high ? 6 : 4, M = high ? 12 : 8, H = 0.46, geos = [];
  /** @type {THREE.Vector3[]} */ const centres = [];
  /** @type {number[]} */ const radii = [];
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), flare = 1 + 1.1 * (1 - t) ** 3;
    centres.push(new THREE.Vector3(0.05 * Math.sin(t * 3 + s), -0.06 + H * t, 0.04 * Math.cos(t * 2 + s)));
    radii.push((0.36 - 0.06 * t) * flare);
  }
  geos.push(bark(tube(centres, radii, M, s, new THREE.Vector3(0, 0, 1), 0.17), centres, radii, s));
  const top = /** @type {THREE.Vector3} */ (centres[rings - 1]), rt = /** @type {number} */ (radii[rings - 1]);
  geos.push(disc(top.clone().setY(top.y + 0.004), rt * 0.99, new THREE.Vector3(top.x, top.y + 5, top.z), HEART, M, 0.82)); // the cut-and-weathered top, pale heartwood
  geos.push(disc(top.clone().setY(top.y + 0.012), rt * 0.62, new THREE.Vector3(top.x, top.y + 5, top.z), HOLLOW, M, 1)); // the hollow
  if (high) for (let k = 0; k < 7; k++) { // fallen olives, black and green, in a loose ring on the path side and round
    const a = hash01(s, k, 41) * 6.28, r = 0.5 + 0.35 * hash01(s, k, 42);
    geos.push(ball(Math.cos(a) * r, 0, Math.sin(a) * r - 0.1, 0.03, 0.024, 0.042, a, OLIVE_FRUIT[k % 4], 0));
  }
  const grass = /** @type {[number, number][]} */ ([[0.62, 0.5]]);
  return { geos, grass };
}

/** The fallen limb in the corner's frame: lying along x, bent and knotted, a pale split end, shelf fungi and lichen, olives and a snail beside it. */
function limbPieces(/** @type {Corner} */ c, /** @type {boolean} */ high) {
  const s = Math.round(c.x * 3 + c.z * 17), R = high ? 10 : 6, M = high ? 14 : 6, L = 2.4, geos = [];
  /** @type {THREE.Vector3[]} */ const centres = [];
  /** @type {number[]} */ const radii = [];
  for (let i = 0; i < R; i++) {
    const t = i / (R - 1), knot = Math.exp(-(((t - 0.38) / 0.07) ** 2)) * 0.28 + Math.exp(-(((t - 0.72) / 0.06) ** 2)) * 0.2, r = 0.2 * (1 - 0.3 * t - 0.25 * t ** 4) * (1 + knot);
    centres.push(new THREE.Vector3(-L / 2 + L * t, r * 0.82 + 0.03 * Math.sin(t * 6 + s), 0.14 * Math.sin(t * 3.2 + s)));
    radii.push(r);
  }
  geos.push(bark(tube(centres, radii, M, s, new THREE.Vector3(0, 1, 0), 0.16), centres, radii, s + 7));
  const a = /** @type {THREE.Vector3} */ (centres[0]), b = /** @type {THREE.Vector3} */ (centres[R - 1]);
  geos.push(disc(a.clone().add(new THREE.Vector3(-0.004, 0, 0)), /** @type {number} */ (radii[0]) * 1.0, new THREE.Vector3(-5, a.y, a.z), HEART, M, 0.7)); // the split end, pale
  geos.push(disc(b.clone().add(new THREE.Vector3(0.004, 0, 0)), /** @type {number} */ (radii[R - 1]) * 1.0, new THREE.Vector3(5, b.y, b.z), HEART, M, 0.6));
  // the path side is the corner's -z (the yaw turns -z toward the path): shelf fungi stand out of the bark there
  for (const [t, k] of [[0.3, 0], [0.34, 1], [0.58, 2]].slice(0, high ? 3 : 0)) {
    const i = Math.round(/** @type {number} */ (t) * (R - 1)), cc = /** @type {THREE.Vector3} */ (centres[i]), r = /** @type {number} */ (radii[i]);
    geos.push(shelf(cc.x, cc.y + r * 0.35 + /** @type {number} */ (k) * 0.07, cc.z - r * 1.02, 0.15 - /** @type {number} */ (k) * 0.012, -Math.PI / 2 + 0.2 * /** @type {number} */ (k), s + /** @type {number} */ (k)));
  }
  if (high) {
    for (let k = 0; k < 5; k++) { const ax = -0.5 + 1.8 * hash01(s, k, 51), az = -0.5 - 0.35 * hash01(s, k, 52); geos.push(ball(ax, 0, az, 0.03, 0.024, 0.042, k * 1.7, OLIVE_FRUIT[(k + 1) % 4], 0)); }
    geos.push(ball(-0.9, 0, -0.62, 0.028, 0.024, 0.028, 0.3, SHELL[0], 0, 0x8d6b44)); // a snail shell in the grass
    geos.push(ball(1.1, 0, -0.5, 0.05, 0.03, 0.06, 0.8, STONE[1], 0));
  }
  const grass = /** @type {[number, number][]} */ ([[-1.3, 0.1], [1.35, 0.05]]);
  return { geos, grass };
}

/** How much bigger than its first drawing each corner stands (an old olive stump is wide; a boulder as big as a sitting cat's two lengths), so a child sees it from the quay. */
const GROW = Object.freeze({ outcrop: 1.5, stump: 1.45, limb: 1.25, outcrop2: 1.3 });
/** Turns a corner's local pieces to the world: yawed, grown, set on the lowest ground under them, sunk 3 cm so nothing floats. */
function settle(/** @type {THREE.BufferGeometry[]} */ geos, /** @type {Corner} */ c) {
  const y = footY(c.x, c.z) - 0.03;
  const k = GROW[c.kind];
  return geos.map((g) => K.place(g, c.x, y, c.z, { sx: k, sy: k, sz: k, yaw: c.yaw }));
}
/** A local (dx, dz) turned by the corner's yaw to world x, z. */
const worldOf = (/** @type {Corner} */ c, /** @type {number} */ ex, /** @type {number} */ ez) => { const k = GROW[c.kind], dx = ex * k, dz = ez * k; return [c.x + dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw), c.z - dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)]; };

/** The pass for a level: the merged geometry (or none) and the grass places [x, z]. Pure. */
export function buildCorners(/** @type {string} */ level) {
  if (level === 'lite') return { geo: null, grass: /** @type {[number, number][]} */ ([]), triangles: 0, places: /** @type {Corner[]} */ ([]) };
  const high = level === 'high', places = cornerPlaces().filter((c) => high || c.kind !== 'outcrop2');
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {[number, number][]} */ const grass = [];
  for (const c of places) {
    const made = c.kind === 'stump' ? stumpPieces(c, high) : c.kind === 'limb' ? limbPieces(c, high) : outcropPieces(c, high);
    geos.push(...settle(made.geos, c));
    for (const [dx, dz] of made.grass) grass.push(/** @type {[number, number]} */ (worldOf(c, dx, dz)));
  }
  const geo = geos.length ? mergeGeometries(geos) : null;
  for (const g of geos) g.dispose();
  const triangles = geo ? (geo.index ? geo.index.count : geo.attributes.position.count) / 3 : 0;
  return { geo, grass, triangles, places };
}

/** Draws the corners (or nothing): returns { object, triangles, drawCalls, places, dispose }. `quality`: 'high' | 'low' | 'lite'. */
export function makeCorners(/** @type {'high' | 'low' | 'lite'} */ quality = 'high') {
  const built = buildCorners(quality), object = new THREE.Group();
  object.name = CORNER_SPEC.name;
  /** @type {{ dispose: () => void }[]} */ const owned = [];
  let triangles = built.triangles, drawCalls = 0;
  if (built.geo) {
    const mesh = new THREE.Mesh(built.geo, K.hollowMaterials().paint);
    mesh.name = `${CORNER_SPEC.name}:stone`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    object.add(mesh);
    drawCalls++;
    owned.push({ dispose: () => { built.geo?.dispose(); mesh.material.dispose(); } });
  }
  if (built.grass.length) { // the dry straw grass drifts at the foot of each group (the kit's own clump at its natural size; the kit halves it on LOW itself)
    const kit = makeGrassClump({ blade: STRAW, dry: 0.8, placements: built.grass.map(([x, z], i) => ({ x, z, y: greeceY(x, z), yaw: i * 2.1, scale: 1 })), seed: 11, tier: quality, reducedMotion: true });
    kit.object.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { m.castShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); } });
    object.add(kit.object);
    triangles += kit.stats.count * kit.stats.trianglesEach;
    drawCalls += kit.stats.draws;
    owned.push(kit);
  }
  return { object, triangles, drawCalls, places: built.places, update() {}, dispose() { for (const o of owned) o.dispose(); } };
}
