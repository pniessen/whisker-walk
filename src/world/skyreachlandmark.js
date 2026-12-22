// Skyreach beauty pass "landmark and walls": the bell arch (the one thing this place is known for) gets what a real wayside bell-shelter has, built on the round timber
// that skyreachrock.js already draws (never over it): a shingled gable roof of uneven courses in one weathered cedar colour (thin seams, a darker butt line under each course, a
// moss cast on the shaded lower courses, a ridge cap, rafter ends under the eaves), a boarded gable at each end with a round vent, knee braces from the posts to the beam,
// rope lashings of different thickness at the joints, a footing of fieldstones round each post, and a few flat stepping stones sunk flush in the grass under the arch.
// One merged, flat-shaded mesh (one draw call), still geometry from fixed numbers (hash01, no stream, no Math.random): the same every walk, steady under reduced motion.
// No light, no collider, no shadow. Budget: up to 1,500 net new triangles and 1 draw call; LOW builds about half, LITE none (the plain arch stays on every setting).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './skyreachplan.js';
import { hash01, rockDetail } from './skyreachrock.js';

export const LANDMARK_CAPS = Object.freeze({ triangles: 1500, drawCalls: 1 });
export { rockDetail };

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const MOSS = col(0x5f7f3a);
const CEDAR = col(0x8a7358); // the shingles: one weathered colour, only the lightness wanders
const BOARD = col(0xa4875f); // the gable boards, a little paler and warmer than the shingles
const BEAMWOOD = col(0x6e5a42);
const ROPE = col(0xcdb88c);
const STONE_A = col(0x8f8b80);
const STONE_B = col(0xa59c88);
const FLAG = col(0xa7a090);

const [CX, CZ] = [P.BELL_SPOT.x, P.BELL_SPOT.z];
const ROOF = { half: 0.86, eave: 2.46, ridge: 2.98, len: 3.0, thick: 0.06 }; // half width, height of the eaves and the ridge, length along the beam
const EDGE = { courses: 6 }; // along the slope; each course overlaps the one below by a little

/** Make a geometry paintable and mergeable: indexless, no uv, no normal (flat shading finds its own). @param {THREE.BufferGeometry} g */
function bare(g) {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  out.deleteAttribute('normal');
  return out;
}

/** Paint a geometry by a colour function of each vertex's world position. @param {THREE.BufferGeometry} g @param {(p: THREE.Vector3) => THREE.Color} f */
function paint(g, f) {
  const pos = g.getAttribute('position');
  const a = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); f(v).toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** A box of size w x h x d, tilted `tilt` about z (the slope of a roof side) or aimed along `aim`, centred on c. @param {number[]} size @param {THREE.Vector3} c @param {number} tilt */
function slab(size, c, tilt) {
  return bare(new THREE.BoxGeometry(size[0], size[1], size[2])).rotateZ(tilt).translate(c.x, c.y, c.z);
}

/** A strut from a to b with a square section: a knee brace or a rafter. @param {THREE.Vector3} a @param {THREE.Vector3} b @param {number} w @param {number} d */
function strut(a, b, w, d) {
  const dir = b.clone().sub(a);
  const g = bare(new THREE.BoxGeometry(d, dir.length(), w));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** One side of the roof (side = -1 west, +1 east): courses of shingles from the eave up to the ridge, each split into pieces of uneven length with thin seams. @param {number} side @param {boolean} half */
function roofSide(side, half) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const rise = ROOF.ridge - ROOF.eave;
  const slope = Math.hypot(ROOF.half, rise);
  const ang = Math.atan2(rise, ROOF.half); // how steep the roof is
  const tilt = -side * ang; // the box's own x axis runs along the slope
  const upslope = new THREE.Vector3(-side * Math.cos(ang), Math.sin(ang), 0);
  const normal = new THREE.Vector3(side * Math.sin(ang), Math.cos(ang), 0);
  const nc = half ? 3 : EDGE.courses; // LOW: fewer, broader courses
  const step = (slope - 0.04) / nc;
  const len = step + 0.04; // each course is a little longer than its step: it overlaps the foot of the course above... and lies under it
  const pieces = half ? 2 : 3;
  for (let i = 0; i < nc; i++) {
    const mid = new THREE.Vector3(CX + side * ROOF.half, ROOF.eave, CZ).addScaledVector(upslope, 0.02 + i * step + len / 2).addScaledVector(normal, i * 0.009); // the upper courses lie on the lower: a stepped edge that catches light and shade
    const shade = Math.max(0, 1 - i / nc); // the low courses stay damp: a green cast on the sun's far (west) side
    const cuts = [-ROOF.len / 2]; // uneven pieces; a joint never lines up with the course below
    for (let k = 1; k < pieces; k++) cuts.push(-ROOF.len / 2 + (ROOF.len * (k + (hash01(i * 7 + k * 3.1 + side * 11) - 0.5) * 0.55)) / pieces);
    cuts.push(ROOF.len / 2);
    for (let k = 0; k < pieces; k++) {
      const z0 = cuts[k] + 0.006, z1 = cuts[k + 1] - 0.006; // the seam
      const g = slab([len, ROOF.thick, z1 - z0], new THREE.Vector3(mid.x, mid.y, CZ + (z0 + z1) / 2), tilt);
      const tone = 0.9 + 0.2 * hash01(i * 13 + k * 5.7 + side * 3.3);
      const base = mix(CEDAR.clone().multiplyScalar(tone), MOSS, (side < 0 ? 0.24 : 0.06) * shade * (0.4 + hash01(i * 3 + k)));
      out.push(paint(g, (p) => {
        const rel = p.clone().sub(mid);
        const sl = rel.dot(upslope), out_ = rel.dot(normal);
        return base.clone().multiplyScalar(out_ < 0 ? 0.72 : sl < -len / 2 + 0.05 ? 0.8 : 1); // the underside and the foot of a course are in shade
      }));
    }
  }
  return out;
}

/** Everything the roof needs: the two sides, the ridge cap, the rafter ends, two boarded gables with a round vent each. @param {boolean} half */
function roof(half) {
  /** @type {THREE.BufferGeometry[]} */ const out = [...roofSide(-1, half), ...roofSide(1, half)];
  // the ridge cap: a snug box over the meeting of the two sides, darker, in pieces too
  out.push(paint(slab([0.17, 0.07, ROOF.len + 0.1], new THREE.Vector3(CX, ROOF.ridge + 0.02, CZ), 0), () => CEDAR.clone().multiplyScalar(0.72)));
  // rafter ends under the eaves: short round-ended timbers sticking out a little past the edge
  const nr = half ? 0 : 4;
  for (const side of [-1, 1]) {
    for (let i = 0; i < nr; i++) {
      const z = CZ - ROOF.len / 2 + 0.22 + (i * (ROOF.len - 0.44)) / (nr - 1);
      const a = new THREE.Vector3(CX + side * 0.05, ROOF.ridge - 0.12, z);
      const b = new THREE.Vector3(CX + side * (ROOF.half + 0.04), ROOF.eave - 0.07, z);
      out.push(paint(strut(a, b, 0.06, 0.07), () => BEAMWOOD.clone().multiplyScalar(0.9 + 0.2 * hash01(i + side * 9))));
    }
  }
  // the gable boards at each end: a triangle of upright planks (paler stripes by place, no flat blocks), with a round vent
  for (const end of [-1, 1]) {
    const z = CZ + end * (ROOF.len / 2 - 0.05);
    const shape = new THREE.Shape([new THREE.Vector2(-ROOF.half + 0.02, 0), new THREE.Vector2(ROOF.half - 0.02, 0), new THREE.Vector2(0, ROOF.ridge - ROOF.eave - 0.02)]);
    const g = bare(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false })).translate(CX, ROOF.eave - 0.04, z - 0.035);
    out.push(paint(g, (p) => {
      const plank = Math.floor((p.x - CX) / 0.14 + 20);
      return BOARD.clone().multiplyScalar(0.86 + 0.22 * hash01(plank * 1.7 + end));
    }));
    const vent = bare(new THREE.CylinderGeometry(0.1, 0.1, 0.03, half ? 6 : 8)).rotateX(Math.PI / 2).translate(CX, ROOF.eave + 0.2, z + end * 0.04);
    out.push(paint(vent, () => col(0x2e2a26)));
  }
  return out;
}

/** The knee braces (post to beam, toward the middle) and the rope lashings at the joints: ropes fork into thin and thick turns. @param {boolean} half */
function frame(half) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const [p1, p2] = P.BELL_POSTS;
  for (const [post, dir] of /** @type {const} */ ([[p1, 1], [p2, -1]])) {
    out.push(paint(strut(new THREE.Vector3(CX, 1.55, post.z + dir * 0.1), new THREE.Vector3(CX, 2.22, post.z + dir * 0.62), 0.075, 0.09), (p) => mix(BEAMWOOD, MOSS, Math.max(0, 1.9 - p.y) * 0.25).multiplyScalar(0.95)));
    // the lashings: turns round the post top and at the brace's foot, of different thickness (0.018 to 0.03)
    const turns = half ? [[2.1, 0.026]] : [[2.12, 0.028], [2.03, 0.019], [1.6, 0.022]];
    for (const [y, tube] of turns) {
      const ring = bare(new THREE.TorusGeometry(0.128, tube, 3, 8)).rotateX(Math.PI / 2).translate(post.x, y, post.z);
      out.push(paint(ring, () => ROPE.clone().multiplyScalar(0.85 + 0.25 * hash01(y * 31 + post.z))));
    }
  }
  return out;
}

/** A rough fieldstone: a six-sided lump, jittered by place so the welded corners agree. @param {number} x @param {number} z @param {number} r @param {number} h @param {number} y0 @param {number} seed */
function lump(x, z, r, h, y0, seed) {
  const g = bare(new THREE.CylinderGeometry(r * 0.8, r, h, 6, 1));
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const k = 1 + 0.18 * (hash01(seed * 7 + Math.round(px * 40) * 0.37 + Math.round(pz * 40) * 0.91) - 0.5);
    pos.setXYZ(i, px * k, py + (py > 0 ? 0.04 * (hash01(seed + px * 9 + pz * 5) - 0.5) : 0), pz * k);
  }
  g.rotateY(hash01(seed) * 6.28).translate(x, y0 + h / 2, z);
  const base = hash01(seed * 3) > 0.5 ? STONE_A : STONE_B;
  return paint(g, (p) => {
    const lo = Math.max(0, 0.2 - p.y) * 3; // the foot in the dark of the grass, moss in the low cracks
    return mix(base.clone().multiplyScalar(0.88 + 0.22 * hash01(seed * 5 + p.x * 3 + p.z * 4)), MOSS, 0.25 + lo * 0.5).multiplyScalar(1 - Math.max(0, 0.06 - p.y) * 3);
  });
}

/** The footings: a ring of fieldstones round each post, a low course and a higher one on the uphill side, sunk in the grass. @param {boolean} half */
function footings(half) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  P.BELL_POSTS.forEach((post, n) => {
    const m = half ? 3 : 6;
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI * 2 + n * 0.7 + (hash01(n * 5 + i) - 0.5) * 0.3;
      const d = 0.22 + 0.04 * hash01(n * 3 + i * 1.7);
      out.push(lump(post.x + Math.cos(a) * d, post.z + Math.sin(a) * d, 0.13 + 0.04 * hash01(n + i * 2.1), 0.15 + 0.07 * hash01(n * 9 + i), -0.05, n * 20 + i));
    }
    for (let i = 0; i < (half ? 0 : 1); i++) { // a second, smaller course on top of the ring, set between two of the lower stones
      const a = ((i * 2 + 0.5) / 6) * Math.PI * 2 + n * 0.7 + 0.5;
      out.push(lump(post.x + Math.cos(a) * 0.19, post.z + Math.sin(a) * 0.19, 0.1, 0.12, 0.1, n * 20 + 11 + i));
    }
  });
  return out;
}

/** Stepping stones under the arch, along the way through it: flat, wide, sunk so their tops stand at the same level as the path (0.035, nothing the cat climbs). */
function flagstones() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  for (let i = 0; i < 5; i++) {
    const x = CX - 2.5 + i * 1.2 + (hash01(i * 2.7) - 0.5) * 0.3, z = CZ + (hash01(i * 5.3) - 0.5) * 0.6;
    const r = 0.3 + 0.08 * hash01(i * 1.3);
    const g = bare(new THREE.CylinderGeometry(r * 0.95, r, 0.1, 7, 1));
    const pos = g.getAttribute('position');
    for (let v = 0; v < pos.count; v++) { const k = 1 + 0.34 * (hash01(i * 11 + Math.round(pos.getX(v) * 40) * 0.37 + Math.round(pos.getZ(v) * 40) * 0.91) - 0.5); pos.setXYZ(v, pos.getX(v) * k, pos.getY(v), pos.getZ(v) * k); }
    g.rotateY(hash01(i) * 6).translate(x, -0.015, z);
    out.push(paint(g, (p) => mix(FLAG.clone().multiplyScalar(0.86 + 0.24 * hash01(i * 9 + p.x * 5 + p.z * 3)), MOSS, p.y < -0.03 ? 0.5 : 0.12 + 0.2 * hash01(i + 4))));
  }
  return out;
}

/** The landmark's geometry. @param {number} detail 1 full, 0.5 low */
export function landmarkGeometry(detail) {
  const half = detail < 1;
  return mergeGeometries([...roof(half), ...frame(half), ...footings(half), ...(half ? [] : flagstones())], false);
}

/**
 * Build the landmark into the scene. `detail` comes from rockDetail(tier): 0 builds nothing and the plain arch stays.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createLandmark(scene, detail) {
  if (detail <= 0) return { mesh: null, triangles: 0, dispose() {} };
  const geo = landmarkGeometry(detail);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { roughness: 1, vertexColors: true, flatShading: true }));
  mesh.name = 'skyreach:landmark';
  mesh.userData.noCast = true;
  scene.add(mesh);
  const triangles = (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
  return { mesh, triangles, dispose() { scene.remove(mesh); geo.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); } };
}

/** The rock-and-bark result with the landmark beside it, disposed together. @template {{ dispose(): void }} T @param {T} base @param {THREE.Object3D} scene @param {number} detail @returns {T} */
export function withLandmark(base, scene, detail) {
  const lm = createLandmark(scene, detail);
  return { ...base, dispose() { lm.dispose(); base.dispose(); } };
}
