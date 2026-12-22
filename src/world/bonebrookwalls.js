// Bonebrook Valley: the landmark and the walls. A real sandstone cliff of this kind (a river-flat valley under banded mudstone and sandstone, the dinosaur country of the American West) is not smooth: its
// beds weather at different speeds, so the hard ones stand out as shelves with dusty tops and rust-stained lips and the soft ones step back under them, and scree slides to the foot. This adds, on the tall
// dig cliff and the north cliff (and every other bed of the low east and west walls): shelves at the seams between the three strata, a bench at the foot and one high up; heaps of scree along the foot; and,
// at the great skeleton, the lumpy matrix the bones lie in (it REBUILDS the seven flat six-sided patches of stage b, which stay only on a LITE tier), the neural spines on its back, a lower jaw, a brow
// over the eye and the knobbed elbows and feet of the ribs. Two merged meshes (two draw calls), no light, no collider. Seeded (hash01 only, never a random number or a clock): the same cliff every
// walk; nothing moves, so reduced motion changes nothing. LOW draws about half of what it ADDS (the matrix is a rebuild and stays whole); LITE draws none of it and keeps the plain patches.
// Part of the lazy stage (bonebrooklife.js owns it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './bonebrookplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { groundShare } from './bonebrookstones.js';

export const WALL_DETAIL = Object.freeze({ maxTris: 2400, tall: Object.freeze(['dig', 'north']) });
const BONE = P.LOOK.bone;
const DUST = 0xdcc8a0, RUST = 0x9a6a48, GREEN = 0x9fa07c, SHADE = 0x6e5236;
const SCREE = Object.freeze([0xcdb48a, 0xbf9f70, 0xd9c49b, 0xa88c64, 0xb9ab8e]);
const MATRIX = Object.freeze([0xb08d62, 0xa6825a, 0xbb9a6e, 0x9d7b55]);

/** @typedef {{ g: number, x: number, y: number, z: number, yaw: number, span: number, reach: number, t: number, s0: number, s1: number, top: number, lip: number, salt: number }} Ledge */
/** @typedef {{ g: number, x: number, z: number, r: number, hex: number, salt: number }} Heap */
/** @typedef {{ x: number, y: number, r: number, hex: number, salt: number }} Lump */

/** Every ledge, heap and matrix lump as plain data: the same lists every time. */
export function wallPlan() {
  const ledges = /** @type {Ledge[]} */ ([]), heaps = /** @type {Heap[]} */ ([]);
  P.wallColumns().forEach((c, i) => {
    const w = P.WALLS.find((q) => q.id === c.wall) ?? P.WALLS[0];
    if (w.id.startsWith('south')) return;
    const tall = WALL_DETAIL.tall.includes(w.id), yaw = Math.atan2(w.nx, w.nz);
    const bands = [0, w.h * 0.34, w.h * 0.62, c.h], t = 0.36 + 0.04 * w.h;
    const add = (/** @type {number} */ y, /** @type {number} */ g, /** @type {number} */ k, /** @type {number} */ salt) => {
      if (Math.abs(y - P.SKELETON.y) < 2.4 && c.x > P.SKELETON.x - 3.5 && c.x < P.SKELETON.x + 14.5 && w.id === 'dig') return; // (the matrix of the great skeleton lies there)
      const reach = 0.45 + 0.4 * hash01(c.x, c.z, salt) + (c.alongX ? 0 : 0.25);
      const lipHex = (i + k) % 5 === 0 ? RUST : (i + k) % 5 === 2 ? GREEN : P.LOOK.stone[Math.min(2, k)];
      ledges.push({
        g, x: c.x + w.nx * c.d * 0.5, y, z: c.z + w.nz * c.d * 0.5, yaw, span: c.w * (c.alongX ? 0.62 + 0.14 * hash01(c.z, c.x, salt + 1) : 0.36), reach, t: t * (0.8 + 0.4 * hash01(c.x, c.z, salt + 2)),
        s0: 0.5 + 0.4 * hash01(c.x, c.z, salt + 3), s1: 0.55 + 0.45 * hash01(c.x, c.z, salt + 4), top: DUST, lip: lipHex, salt,
      });
    };
    if (tall) { add(bands[1], 0, 0, 11); add(bands[2], 0, 1, 12); add(c.h * 0.13, 1, 0, 13); add(c.h * 0.84, 1, 2, 14); }
    else if (w.id === 'west' || w.id === 'east') { if (i % 4 === 0) add(bands[1], (i / 4) % 2, 0, 15); }
    if (tall && i % 2 === 0) heaps.push({ g: (i / 2) % 2, x: c.x + w.nx * (c.d * 0.5 - 0.1), z: c.z + w.nz * (c.d * 0.5 - 0.1), r: 1.05 + 0.6 * hash01(c.x, c.z, 21), hex: SCREE[i % SCREE.length], salt: 40 + i });
  });
  // the matrix the great skeleton lies in: lumpy beds of darker earth, standing a little out of the cliff (the plain patches of stage b, rebuilt)
  const S = P.SKELETON;
  const lumps = /** @type {Lump[]} */ ([[-1, -0.4, 2.1], [1.6, -0.5, 2.3], [3.9, 0.6, 2.5], [6.8, 0.9, 2.6], [9.4, -0.1, 2.4], [11.5, -1.2, 1.9], [5, -1.2, 2.3]]
    .map(([dx, dy, r], i) => ({ x: S.x + dx, y: S.y + dy, r, hex: MATRIX[i % MATRIX.length], salt: 70 + i })));
  return { ledges, heaps, lumps };
}

/** The skeleton's extra bones as data: neural spines on the back, a lower jaw with teeth, a brow, a knob at each rib's foot. `g` splits them for LOW. */
export function boneExtras() {
  const { x, y, z } = P.SKELETON, out = /** @type {{ g: number, kind: string, x: number, y: number, z: number, a: number, b: number, c: number }[]} */ ([]);
  const spine = [[1.3, 0.3], [2.5, 1.2], [3.7, 2.1], [5.1, 2.65], [6.6, 2.8], [8.1, 2.55], [9.6, 2], [10.9, 1.25], [12, 0.4]]; // (stage b's spine)
  spine.forEach(([dx, dy], i) => {
    const tall = 0.62 - Math.abs(i - 4) * 0.04; // the tallest over the hips
    out.push({ g: i % 2, kind: 'spine', x: x + dx, y: y + dy + 0.4, z: z + 0.55, a: tall, b: (dx - (i ? spine[i - 1][0] : 0.5)) * 0.04, c: 0.17 });
  });
  for (const k of [3, 4, 5, 6]) for (const [ex, ey] of [[-0.4, -1.8], [-0.05, -3.1]]) out.push({ g: k % 2, kind: 'knob', x: x + spine[k][0] + ex, y: y + spine[k][1] + ey, z: z + 0.68, a: 0, b: 0, c: 0 }); // the rib's elbow and foot
  out.push({ g: 0, kind: 'jaw', x: x - 1.15, y: y - 0.95, z: z + 0.52, a: 0, b: 0, c: 0 });
  out.push({ g: 0, kind: 'brow', x: x + 0.12, y: y + 0.42, z: z + 0.95, a: 0, b: 0, c: 0 });
  return out;
}

// ---- the pieces ------------------------------------------------------------------------------------------------------------------------
/** Gives a plain triangle soup its own flat colour per triangle (`cols` is one colour per triangle) and the attributes the other pieces have. */
function colour(/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Color[]} */ cols) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = cols[Math.floor(i / 3)] ?? cols[cols.length - 1]; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k);

/** One shelf of hard rock standing out of the face: a wedge along the wall, its dusty top sloping out, its rust-stained lip, its dark underside, tapering at both ends. Built facing +z, then turned. */
function ledgeGeo(/** @type {Ledge} */ L) {
  const e = 0.6, t = L.t, p = L.reach, h = L.span / 2;
  const prof = (/** @type {number} */ s, /** @type {number} */ side) => { // back-top, front-top, front-bottom, back-bottom, scaled about the embedded back
    const j = 0.8 + 0.4 * hash01(L.salt, side, L.x * 3 + L.z);
    const pts = [[-e, t], [p * j, t * 0.3], [p * 0.7 * j, -t * 0.45], [-e, -t * 0.4]];
    return pts.map(([z, y]) => [h * side, y * s, -e + (z + e) * s, z]);
  };
  const A = prof(L.s0, -1).map((q) => [q[0], q[1], q[2]]), B = prof(L.s1, 1).map((q) => [q[0], q[1], q[2]]);
  const pos = /** @type {number[]} */ ([]);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => pos.push(...a, ...c, ...b); // (wound so every face looks outward)
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d) => { tri(a, b, c); tri(a, c, d); };
  quad(A[0], B[0], B[1], A[1]); // the top (sloping out and down)
  quad(A[1], B[1], B[2], A[2]); // the lip
  quad(A[2], B[2], B[3], A[3]); // the underside
  tri(A[0], A[1], A[2]); tri(A[0], A[2], A[3]); // the left end
  tri(B[0], B[2], B[1]); tri(B[0], B[3], B[2]); // the right end
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const j = 0.92 + 0.16 * hash01(L.salt, L.x, L.z);
  colour(g, [tone(L.top, j), tone(L.top, j), tone(L.lip, j * 0.95), tone(L.lip, j * 0.95), tone(SHADE, 0.9), tone(SHADE, 0.9), tone(L.lip, 0.8), tone(L.lip, 0.8), tone(L.lip, 0.8), tone(L.lip, 0.8)]);
  g.rotateY(L.yaw);
  g.translate(L.x, L.y, L.z);
  return g;
}

/** A heap of scree: a lumpy squashed blob, darker where it meets the ground. */
function heapGeo(/** @type {Heap} */ H) {
  const g = K.blob(0, 0, 0, H.r, H.salt, { detail: 0, squash: 0.5 });
  g.scale(1.5, 1, 0.9); // (the tall walls both run along x)
  g.translate(H.x, H.r * 0.12, H.z);
  const p = g.attributes.position, n = p.count, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n / 3; f++) {
    const y = (p.getY(f * 3) + p.getY(f * 3 + 1) + p.getY(f * 3 + 2)) / 3, up = Math.min(1, Math.max(0, y / (H.r * 0.5)));
    cols.push(tone(H.hex, (0.62 + 0.5 * up) * (0.92 + 0.16 * hash01(f, H.salt, 5))));
  }
  return colour(g, cols);
}

/** A lump of matrix: a flattened blob standing out of the face. */
function lumpGeo(/** @type {Lump} */ M) {
  const g = K.blob(0, 0, 0, M.r, M.salt, { detail: 0, squash: 1 });
  g.scale(1.1, 0.92, 0.3);
  g.translate(M.x, M.y, P.SKELETON.z - 0.55);
  const n = g.attributes.position.count / 3, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n; f++) cols.push(tone(M.hex, 0.88 + 0.24 * hash01(f, M.salt, 6)));
  return colour(g, cols);
}

/** One extra bone, in bone colour with a little tone to it. */
function boneGeo(/** @type {ReturnType<typeof boneExtras>[number]} */ b) {
  let g;
  if (b.kind === 'spine') { g = new THREE.ConeGeometry(b.c, b.a, 4); g.translate(0, b.a / 2, 0); g.scale(1.3, 1, 0.5); g.rotateZ(b.b); }
  else if (b.kind === 'tooth') { g = new THREE.ConeGeometry(0.065, 0.28, 4); }
  else if (b.kind === 'jaw') { g = new THREE.SphereGeometry(0.62, 7, 4); g.scale(1.65, 0.3, 0.42); g.rotateZ(0.12); }
  else if (b.kind === 'brow') { g = new THREE.SphereGeometry(0.4, 7, 4); g.scale(1.1, 0.4, 0.55); g.rotateZ(-0.15); }
  else { g = new THREE.SphereGeometry(0.17, 5, 3); }
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.translate(b.x, b.y, b.z);
  out.computeVertexNormals();
  const n = out.attributes.position.count / 3, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n; f++) cols.push(tone(BONE, 0.9 + 0.16 * hash01(f, b.x * 7, b.kind.length)));
  return colour(out, cols);
}

/** How many triangles the tier gets of the wall detail, as a pure count over the plan (a test reads it). */
export function wallCounts(/** @type {Parameters<typeof groundShare>[0]} */ tier) {
  const share = groundShare(tier);
  if (share === 0) return { ledges: 0, heaps: 0, lumps: 0, bones: 0 };
  const plan = wallPlan(), keep = (/** @type {{ g: number }} */ s) => share === 1 || s.g % 2 === 0;
  return { ledges: plan.ledges.filter(keep).length, heaps: plan.heaps.filter(keep).length, lumps: plan.lumps.length, bones: boneExtras().filter(keep).length };
}

/** The rock and the bone as two meshes in `scene` (null on a LITE tier, which keeps stage b's plain patches). */
export function createWallDetail(/** @type {{ scene: THREE.Scene, parent?: THREE.Object3D, tier?: Parameters<typeof groundShare>[0] }} */ ctx) {
  const share = groundShare(ctx.tier);
  if (share === 0) return null;
  const keep = (/** @type {{ g: number }} */ s) => share === 1 || s.g % 2 === 0;
  const plan = wallPlan();
  const rockParts = [...plan.ledges.filter(keep).map(ledgeGeo), ...plan.heaps.filter(keep).map(heapGeo), ...plan.lumps.map(lumpGeo)];
  const boneParts = boneExtras().filter(keep).map(boneGeo);
  const rockGeo = mergeGeometries(rockParts) ?? new THREE.BufferGeometry(), boneGeoAll = mergeGeometries(boneParts) ?? new THREE.BufferGeometry();
  for (const p of [...rockParts, ...boneParts]) p.dispose();
  const rockMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }), boneMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.8 });
  const rock = new THREE.Mesh(rockGeo, rockMat), bones = new THREE.Mesh(boneGeoAll, boneMat);
  rock.name = 'bonebrook:wall-detail'; bones.name = 'bonebrook:bone-detail';
  for (const m of [rock, bones]) {
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    (ctx.parent ?? ctx.scene).add(m);
  }
  const plain = ctx.scene.getObjectByName('bonebrookb:dug'); // the seven flat patches this rebuilds
  const plainWas = plain ? plain.visible : false;
  if (plain) plain.visible = false;
  let disposed = false;
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  return {
    rock, bones, triangles: tris(rockGeo) + tris(boneGeoAll), rockTriangles: tris(rockGeo), boneTriangles: tris(boneGeoAll),
    counts: { ledges: plan.ledges.filter(keep).length, heaps: plan.heaps.filter(keep).length, lumps: plan.lumps.length, bones: boneParts.length },
    dispose() {
      if (disposed) return; disposed = true;
      rock.removeFromParent(); bones.removeFromParent(); rockGeo.dispose(); boneGeoAll.dispose(); rockMat.dispose(); boneMat.dispose();
      if (plain) plain.visible = plainWas;
    },
  };
}
