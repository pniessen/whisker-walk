// PIRATE COVE: THE CLIFFS (the second look pass). Each cliff is one continuous rock face (piratecoveface.js) along a smooth curve just behind the plan's
// cliff line: its top rises to a headland and dips to a saddle, broken along the edge; buttresses and cracks run the whole height; thin tilted strata of
// close stone tones run on along it; a few short ledges, grass only where the rock is flat and only on some of it; a dark wet foot, weed only at the sea;
// rubble fans under the cracks and a few fallen blocks where the cat cannot reach. The west cliff's cave is a recess in the same face (dark inside, sand
// floor). The far ring is the same face, coarser. A few leaning pines of mixed size stand back from the top edge. The colliders are the plan's, unchanged.
import * as THREE from 'three';
import { paint, place, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './piratecoveplan.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { cliffFace, curveAt, vn, vn2, bump } from './piratecoveface.js';
import { SUN_POSITION } from '../render/rig.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {import('./piratecoveface.js').FacePoint} FacePoint */

const STONE = [0xb29c7b, 0xa58f71, 0xbca787, 0x9b876a, 0xad9879, 0x917e64].map((h) => new THREE.Color(h));
const SEAM = new THREE.Color(0x8a7860), CRACK = new THREE.Color(0x544a3e), WARM = new THREE.Color(0xe2b27a), COOL = new THREE.Color(0x76869a);
const WET = new THREE.Color(0x48423a), WEED = [new THREE.Color(0x3d4a2a), new THREE.Color(0x4b5631)], CAVE = new THREE.Color(0x15110e);
const SAND = new THREE.Color(0xc9ae82);
const GRASS = [new THREE.Color(0x7c9a4a), new THREE.Color(0x6d8c40), new THREE.Color(0x87a352)];
const SUN = new THREE.Vector3(...SUN_POSITION).normalize();
const clamp = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));

/** A smooth line through [s, value] knots (cosine-eased). */
function knots(/** @type {[number, number][]} */ k, /** @type {number} */ s) {
  if (s <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (s <= k[i][0]) { const f = (s - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = 0.5 - 0.5 * Math.cos(Math.PI * f); return k[i - 1][1] * (1 - e) + k[i][1] * e; }
  return k[k.length - 1][1];
}

/** Spots along `len` metres, about `gap` apart, each moved a little (the buttresses, the cracks). */
function spots(/** @type {number} */ len, /** @type {number} */ gap, /** @type {number} */ salt) {
  const out = [];
  for (let s = gap * (0.3 + hash01(salt, 1, 3) * 0.6); s < len; s += gap * (0.7 + hash01(s, salt, 4) * 0.6)) out.push(s);
  return out;
}

/**
 * One cliff's character: its top line, its depth (lean, buttresses, cracks, ledges, an optional cave) and its colour.
 * @param {{ pts: [number, number][], side: 1 | -1, heights: [number, number][], salt: number, ledges: { s: number, w: number, y: number, grass: boolean }[], cave?: { s: number, w: number, h: number }, far?: boolean }} c
 */
function character(c) {
  const len = curveAt(c.pts, c.side, 0).len, salt = c.salt;
  const butts = spots(len, c.far ? 12 : 6.5, salt).map((s, i) => ({ s, w: 1.4 + hash01(i, 2, salt) * 1.4, a: 0.7 + hash01(i, 3, salt) * 0.7 }));
  const cracks = spots(len, c.far ? 9 : 4.6, salt + 1).filter((s) => !butts.some((b) => Math.abs(b.s - s) < b.w * 0.8));
  const slope = (/** @type {number} */ s, /** @type {number} */ y) => s - y * 0.12; // the cracks and buttresses lean a little with the strata
  const butt = (/** @type {number} */ s) => butts.reduce((m, b) => m + b.a * bump((s - b.s) / b.w), 0);
  const crack = (/** @type {number} */ s) => cracks.reduce((m, k) => Math.max(m, bump((s - k) / 0.55)), 0);
  const caveIn = (/** @type {number} */ s, /** @type {number} */ y) => {
    if (!c.cave || y > c.cave.h + 0.4) return 0;
    const w = c.cave.w * Math.sqrt(clamp(1 - (y / c.cave.h) ** 2)) * (0.85 + 0.3 * vn(y * 2.2, salt + 5));
    return clamp((w - Math.abs(s - c.cave.s)) / 0.5);
  };
  const top = (/** @type {number} */ s) => {
    const k = knots(c.heights, s), jag = (vn(s / 3.1, salt + 2) - 0.5) * 2.2 + (vn(s / 1.1, salt + 3) - 0.5) * 0.9;
    return Math.max(2.5, k + jag * (c.far ? 1.6 : 1) - crack(s) * 1.1);
  };
  const ledge = (/** @type {number} */ s, /** @type {number} */ y) => c.ledges.reduce((m, l) => m + 0.95 * bump((s - l.s) / l.w) * clamp((y - l.y + 0.2) / 0.5), 0);
  const depth = (/** @type {number} */ s, /** @type {number} */ y) => {
    const q = slope(s, y), foot = clamp(1 - y / 1.2) * 0.35;
    const d = 0.55 + y * 0.1 - butt(q) * (0.75 + 0.25 * clamp(y / 4)) + crack(q) * 0.75 + ledge(s, y)
      + (vn2(s / 1.7, y / 1.3, salt + 4) - 0.5) * 0.7 + (vn2(s / 0.9, y / 0.5, salt + 6) - 0.5) * 0.14 + (hash01(Math.floor((y + s * 0.085) / 0.95), 9, salt) - 0.5) * 0.3 - foot + caveIn(s, y) * 1.9;
    return Math.max(y < 1.5 ? -0.15 : -0.6, d);
  };
  const z0 = P.WATERS[0].maxZ;
  const colour = (/** @type {FacePoint} */ p, /** @type {THREE.Vector3} */ n, /** @type {THREE.Color} */ out) => {
    const h = hash01(p.x * 3.1, p.z * 2.7, salt + Math.round(p.y * 5));
    const b = p.y + p.s * 0.085 + (vn(p.s / 9, salt + 7) - 0.5) * 1.2, band = Math.floor(b / 0.95);
    out.copy(STONE[Math.floor(hash01(band, 3, salt) * STONE.length)]);
    if (hash01(Math.floor(b / 2.3), 5, salt) > 0.6 && b % 2.3 < 0.45) out.lerp(SEAM, 0.7); // a thin darker seam now and then, the same all along
    out.lerp(CRACK, 0.6 * crack(slope(p.s, p.y)));
    const sun = n.dot(SUN);
    if (sun > 0) out.lerp(WARM, 0.11 * sun).multiplyScalar(0.94); else out.lerp(COOL, 0.32 * -sun);
    if (n.y < -0.25) out.multiplyScalar(0.8); // under an overhang
    const flat = n.y > (p.top ? 0.4 : 0.6), grassy = p.top ? vn2(p.x / 3.2, p.z / 3.2, salt + 8) > 0.2 : c.ledges.some((l) => l.grass && Math.abs(p.s - l.s) < l.w && Math.abs(p.y - l.y) < 1);
    if (flat && grassy && p.y > 1.5) { out.copy(GRASS[Math.floor(h * 3)]); out.multiplyScalar(0.92 + h * 0.14); return; }
    const wet = clamp((z0 + 11 - p.z) / 9), wetH = 0.5 + wet * 1.8 + (vn(p.s / 2, salt + 9) - 0.5) * 0.5;
    if (p.y < wetH) out.lerp(WET, 0.85 * clamp((wetH - p.y) / 0.6));
    if (wet > 0.4 && p.y < 0.2 + wet * 0.75 && h > 0.35) out.copy(WEED[h > 0.7 ? 1 : 0]);
    const cv = caveIn(p.s, p.y - 0.1);
    if (cv > 0) out.lerp(CAVE, clamp(cv * (0.7 + 0.3 * (1 - p.y / 3))));
    if (wet < 0.3 && p.y < 0.45) out.lerp(SAND, 0.6 * (1 - p.y / 0.45)); // blown sand at a dry foot
    out.multiplyScalar(0.97 + h * 0.05);
  };
  return { len, top, depth, colour, cracks, butts };
}

const NEAR_BROW = /** @type {[number, number][]} */ ([[0.5, 0.05], [2, 0.3], [5, 0.8], [9, 2.4]]);

/** The rubble fans under the cracks (each stone under 0.3 m, so the cat steps over them) and the cave's sand floor. */
function footing(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {{ pts: [number, number][], side: 1 | -1, salt: number }} */ c, /** @type {number[]} */ at, /** @type {(x: number, z: number) => boolean} */ ok) {
  at.forEach((s, f) => {
    const q = curveAt(c.pts, c.side, s), tx = q.nz * c.side, tz = -q.nx * c.side; // along the curve
    for (let r = 0; r < 14; r++) {
      const out = Math.pow(hash01(f, r, c.salt + 11), 1.6) * 1.8 - 0.3, wide = (out + 0.6) * 0.8 * (hash01(r, f, c.salt + 12) - 0.5) * 2;
      const x = q.x + q.nx * out + tx * wide, z = q.z + q.nz * out + tz * wide, rr = 0.1 + (1 - out / 1.8) * 0.12 * hash01(r, f, c.salt + 13) + 0.04;
      if (!ok(x, z)) continue;
      const wet = clamp((P.WATERS[0].maxZ + 8 - z) / 8);
      kit.put('rock', M, paint(place(blob(0, 0, 0, rr, c.salt * 7 + f * 13 + r, { detail: 0, squash: 0.55 }), x, rr * 0.2, z, { sx: 1.9, sz: 1.5, yaw: hash01(f, r, 5) * 6.28 }), wet > 0.5 ? 0x4f483e : [0xa69479, 0x958469, 0xb3a184][r % 3], hash01(r, 4, f) - 0.5));
    }
  });
}

/** A fallen block: a big lumpy stone, sunk a little. */
function block(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ hex) {
  kit.put('rock', M, paint(place(blob(0, 0, 0, r, salt, { detail: 0, squash: 0.8 }), x, r * 0.45, z, { yaw: hash01(salt, 1, 2) * 6.28, roll: (hash01(salt, 2, 3) - 0.5) * 0.5 }), hex, hash01(salt, 3, 4) - 0.5));
}

// The plan curves: each a little behind its plan line (the colliders stand on the line), turning back at its ends so no edge of the skin shows.
const WEST = { pts: /** @type {[number, number][]} */ ([[-48, -30.5], [-41, -27.5], [-37.6, -22], [-37.5, -12], [-37.4, 6], [-37.5, 22], [-38, 29], [-41, 32], [-48, 34]]), side: /** @type {1 | -1} */ (-1), salt: 300 };
const SOUTHEAST = { pts: /** @type {[number, number][]} */ ([[46, 4.6], [38, 5.2], [33.4, 6.6], [33.4, 11], [35.6, 20], [37.7, 28.5], [38.6, 32], [43, 36]]), side: /** @type {1 | -1} */ (1), salt: 400 };
const FAR = /** @type {{ pts: [number, number][], side: 1 | -1, salt: number, heights: [number, number][] }[]} */ ([
  { pts: [[-70, -66], [-54, -50], [-49, -38], [-48, -31]], side: -1, salt: 500, heights: [[0, 9], [20, 15], [40, 11]] },
  { pts: [[56, -70], [49, -46], [48, -20], [46, 0], [47, 22], [45, 38], [40, 44]], side: 1, salt: 520, heights: [[0, 10], [30, 14], [60, 9], [90, 13], [120, 10]] },
  { pts: [[-48, 34], [-34, 41], [-10, 44], [14, 43], [32, 41], [43, 36]], side: -1, salt: 540, heights: [[0, 11], [25, 8], [50, 12], [75, 9], [95, 11]] },
]);

/** Draws the cliffs into the kit and adds the cliff pines (one nature-kit mesh) to the scene. */
export function drawCliffs(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {THREE.Object3D} */ scene) {
  /** @type {{ x: number, z: number, y: number, nx: number, nz: number, k: number }[]} */ const pines = [];
  const pine = (/** @type {typeof WEST} */ c, /** @type {ReturnType<typeof character>} */ ch, /** @type {number} */ s, /** @type {number} */ k) => {
    const q = curveAt(c.pts, c.side, s), b = 0.8 + hash01(s, 1, c.salt) * 3.6, back = ch.depth(s, ch.top(s)) + b, down = 0.15 + (b < 2 ? b * 0.15 : 0.3 + (b - 2) * 0.17);
    pines.push({ x: q.x - q.nx * back, z: q.z - q.nz * back, y: ch.top(s) - down, nx: q.nx, nz: q.nz, k });
  };

  const w = character({ ...WEST, heights: [[0, 7], [7, 12.5], [15, 14], [24, 11.5], [33, 8], [41, 6.2], [49, 8.5], [58, 10.5], [66, 9], [75, 6]], ledges: [{ s: 21, w: 2.2, y: 4.2, grass: true }, { s: 30, w: 1.5, y: 2.8, grass: false }, { s: 55, w: 2.6, y: 5.1, grass: true }], cave: { s: 41, w: 1.9, h: 2.9 } });
  kit.put('rock', M, cliffFace({ ...WEST, colW: 0.6, rows: 22, base: -0.7, top: w.top, depth: w.depth, brow: NEAR_BROW, colour: w.colour }));
  [9.5, 17, 25.5, 52.5, 62].forEach((s, i) => pine(WEST, w, s, [1.3, 0.6, 0.95, 0.8, 1.15][i]));
  footing(kit, M, WEST, w.cracks.filter((s) => s > 14 && s < 65), (x, z) => z > -24 && z < 29.5);
  for (const [x, z, r, sa] of [[-35.6, -23, 1.5, 1], [-33.6, -25.6, 1.0, 2], [-36.8, -27.6, 2.1, 3], [-31.8, -23.4, 0.7, 4]]) block(kit, M, x, z, r, 600 + sa, 0x5a5146); // fallen at the headland's foot, in the sea
  const cave = curveAt(WEST.pts, WEST.side, 41);
  kit.put('rock', M, paint(place(new THREE.CircleGeometry(1.9, 12, 0, Math.PI), cave.x + 0.4, 0.025, cave.z, { pitch: -Math.PI / 2, yaw: -Math.PI / 2, sz: 1, sx: 1 }), 0xc9b088), { noCast: true }); // the sand floor at the mouth
  kit.put('rock', M, paint(place(new THREE.CircleGeometry(1.4, 10, 0, Math.PI), cave.x - 0.6, 0.03, cave.z, { pitch: -Math.PI / 2, yaw: -Math.PI / 2 }), 0x7b6c55), { noCast: true }); // darker sand going in

  const se = character({ ...SOUTHEAST, heights: [[0, 8], [8, 9.5], [17, 12.5], [25, 9.5], [31, 6.2], [38, 8], [46, 6]], ledges: [{ s: 21, w: 1.8, y: 3.6, grass: true }, { s: 35, w: 2, y: 2.6, grass: false }] });
  for (let s = 0; s < se.len; s += 5.5) kit.put('rock', M, cliffFace({ ...SOUTHEAST, from: s - (s ? 0.27 : 0), to: s + 5.5, colW: 0.6, rows: 20, base: -0.6, top: se.top, depth: se.depth, brow: NEAR_BROW, colour: se.colour })); // panels (no shared corner), so each piece's middle stays behind the line
  [13, 18, 33.5].forEach((s, i) => pine(SOUTHEAST, se, s, [0.8, 1.3, 0.95][i]));
  footing(kit, M, SOUTHEAST, se.cracks.filter((s) => s > 16 && s < 40), (x, z) => z > 6.5 && z < 31);
  for (const s of [22.5, 29]) { const q = curveAt(SOUTHEAST.pts, SOUTHEAST.side, s); block(kit, M, q.x - q.nx * 1.2, q.z - q.nz * 1.2, 1.05, 610 + s, 0x9d8b70); } // fallen, behind the line

  FAR.forEach((f, i) => {
    const ch = character({ ...f, ledges: [], far: true });
    kit.put('rock', M, cliffFace({ ...f, colW: 2.4, rows: 7, base: -0.8, top: ch.top, depth: ch.depth, brow: [[1.5, 0.2], [6, 1.6]], colour: ch.colour }));
    if (i > 0) [0.3, 0.7].forEach((u, j) => pine(f, ch, ch.len * u, 1.1 + j * 0.3));
  });

  const trees = makeTreeCrown({ kind: 'conifer', placements: pines.map((p, i) => ({ x: p.x, z: p.z, y: p.y - 0.05, yaw: hash01(i, 1, 71) * 6.28, scale: p.k })), colours: [0x2f5a3a, 0x3a6a42, 0x2a5236], trunk: 0x5a4532, seed: 17, reducedMotion: true });
  lean(trees.object, pines);
  trees.object.name = 'piratecove:pines';
  scene.add(trees.object);
}

/** Leans each pine out over the edge a little (its instance turned about its foot, toward the cove), each by its own amount. */
function lean(/** @type {THREE.Object3D} */ obj, /** @type {{ x: number, z: number, y: number, nx: number, nz: number }[]} */ pines) {
  const m = new THREE.Matrix4(), r = new THREE.Matrix4(), t = new THREE.Matrix4(), axis = new THREE.Vector3(), at = new THREE.Vector3();
  const done = new Set();
  obj.traverse((o) => {
    const im = /** @type {THREE.InstancedMesh} */ (o);
    if (!im.isInstancedMesh || done.has(im.instanceMatrix)) return; // the shadow stand-in shares the matrices: lean them once
    done.add(im.instanceMatrix);
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      const p = pines.reduce((b, q) => (Math.hypot(q.x - at.x, q.z - at.z) < Math.hypot(b.x - at.x, b.z - at.z) ? q : b), pines[0]);
      axis.set(p.nz, 0, -p.nx).normalize();
      r.makeRotationAxis(axis, 0.18 + hash01(p.x, p.z, 73) * 0.22);
      t.makeTranslation(at.x, at.y, at.z).multiply(r).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
      im.setMatrixAt(i, t.multiply(m));
    }
    im.instanceMatrix.needsUpdate = true;
  });
}
