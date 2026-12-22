// TUMBLEFORD: THE CREATURES' SHAPES (slice 2). The old pony, the herd's longhorn (the Farm's own cow, posed once and gathered into three pieces, with long horns), the calf, the prairie dog and
// its burrow, the jackrabbit, the hawk and the tumbleweed. Each faces +z with its feet at y 0 and is one colour a vertex, so one material serves. Part of the lazy stage; no clock, no random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCow } from '../farmmodels.js';
import * as K from './hollowkit.js';
import { weedShape } from './tumbleweed.js';

export { weedShape };

const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, seg = 9) => K.paint(K.place(new THREE.SphereGeometry(1, seg, 6), x, y, z, { sx: rx, sy: ry, sz: rz }), hex, 0);
const cyl = (/** @type {number} */ top, /** @type {number} */ bot, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ pitch?: number, roll?: number }} */ o = {}) => K.paint(K.place(new THREE.CylinderGeometry(top, bot, h, 6), x, y, z, o), hex, 0);

// ---- Chaparral, the old pony: brown, a white blaze, a red saddle blanket ------------------------------------------------------------------
const COAT = 0x8a5a36, MANE = 0x3a281c, SOCK = 0xefe6d6;
/** The pony in pieces: the body (with the blanket), the head (pivot at the shoulders), the tail (pivot at its root) and one leg (pivot at the hip), with where each pivot sits. */
export function ponyShapes() {
  const body = merged([
    ell(0.34, 0.36, 0.72, 0, 0.98, 0, COAT, 12), ell(0.3, 0.33, 0.34, 0, 1.0, -0.42, COAT), ell(0.28, 0.32, 0.3, 0, 1.0, 0.44, COAT),
    K.paint(K.place(new THREE.CylinderGeometry(0.365, 0.365, 0.46, 12, 1, true, -Math.PI * 0.55, Math.PI * 1.1), 0, 0.99, -0.02, { pitch: -Math.PI / 2 }), 0xb8362a, 0),
    K.paint(K.place(new THREE.CylinderGeometry(0.368, 0.368, 0.08, 12, 1, true, -Math.PI * 0.55, Math.PI * 1.1), 0, 0.99, 0.12, { pitch: -Math.PI / 2 }), 0xe8d8b0, 0),
  ]);
  const head = merged([
    cyl(0.14, 0.22, 0.68, 0, 0.24, 0.17, COAT, { pitch: 0.6 }), // the neck
    ell(0.15, 0.17, 0.2, 0, 0.55, 0.38, COAT), ell(0.11, 0.11, 0.23, 0, 0.47, 0.57, COAT), ell(0.095, 0.09, 0.09, 0, 0.43, 0.75, 0xc9a586), // skull, nose, muzzle
    ell(0.045, 0.15, 0.2, 0, 0.6, 0.48, SOCK), // the blaze
    ...[-1, 1].flatMap((sx) => [K.paint(K.place(new THREE.ConeGeometry(0.055, 0.17, 5), sx * 0.09, 0.76, 0.32), COAT, 0), ell(0.028, 0.03, 0.028, sx * 0.14, 0.57, 0.47, 0x16120f, 6)]),
    ...[0, 1, 2, 3].map((i) => ell(0.05, 0.11, 0.11, 0, 0.18 + i * 0.16, -0.01 + i * 0.085, MANE, 6)), // the mane
  ]);
  const tail = merged([ell(0.1, 0.34, 0.11, 0, -0.28, -0.08, MANE), ell(0.07, 0.18, 0.08, 0, -0.55, -0.1, MANE)]);
  const leg = merged([cyl(0.11, 0.07, 0.44, 0, -0.2, 0, COAT), cyl(0.06, 0.065, 0.3, 0, -0.56, 0, SOCK), cyl(0.075, 0.095, 0.1, 0, -0.73, 0.005, 0x2a2018)]);
  return { body, head, tail, leg, neckAt: /** @type {[number, number, number]} */ ([0, 1.06, 0.55]), tailAt: /** @type {[number, number, number]} */ ([0, 1.14, -0.7]), hips: /** @type {[number, number, number][]} */ ([[-0.17, 0.78, 0.46], [0.17, 0.78, 0.46], [-0.17, 0.78, -0.46], [0.17, 0.78, -0.46]]) };
}

// ---- the cattle: the Farm's cow, gathered into as few pieces as can still walk ------------------------------------------------------------
/** Every mesh under `root` (not under anything in `skip`), in `frame`'s own space, as one geometry. */
function gather(/** @type {THREE.Object3D} */ root, /** @type {THREE.Object3D} */ frame, /** @type {Set<THREE.Object3D>} */ skip) {
  const inv = frame.matrixWorld.clone().invert(), parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const visit = (/** @type {THREE.Object3D} */ o) => {
    if (skip.has(o)) return;
    if (o instanceof THREE.Mesh) { parts.push(o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); o.geometry.dispose(); }
    for (const c of o.children) visit(c);
  };
  visit(root);
  return merged(parts);
}
/** One long, upturned horn each side: the longhorn row (our own shape on the Farm's cow; her skull sits near y 1.25, z 1.33). */
function longHorns() {
  return [-1, 1].flatMap((sx) => [cyl(0.032, 0.05, 0.42, sx * 0.3, 1.33, 1.3, 0xe8dfc8, { roll: -sx * Math.PI / 2 }), cyl(0.008, 0.032, 0.28, sx * 0.57, 1.42, 1.3, 0xcdbf9c, { roll: -sx * 0.75 })]);
}
/** The herd's three pieces from one Farm cow: the body with its horns, a front leg and a hind leg (each hung from its hip), and where the four hips are. */
export function herdShapes(/** @type {THREE.Material} */ material) {
  const { group, parts } = buildCow('brown', material);
  group.updateMatrixWorld(true);
  const legs = parts.legs, fore = gather(legs[0], legs[0], new Set()), hind = gather(legs[2], legs[2], new Set());
  for (const i of [1, 3]) legs[i].traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  const whole = gather(group, group, new Set(legs)), trunk = whole.toNonIndexed(); // (the horns are not indexed; the two must match to merge)
  whole.dispose();
  return { body: merged([trunk, ...longHorns()]), fore, hind, hips: legs.map((l) => l.position.clone()) };
}
/** The calf by the cactus garden: its body and legs in one piece, its head (hung at the shoulders) in another, so it can look up. */
export function calfShapes(/** @type {THREE.Material} */ material) {
  const { group, parts } = buildCow('calf', material);
  group.updateMatrixWorld(true);
  const head = gather(parts.head, parts.head, new Set()), neckAt = parts.head.position.clone();
  return { body: gather(group, group, new Set([parts.head])), head, neckAt };
}

// ---- the small ones ------------------------------------------------------------------------------------------------------------------------
/** A prairie dog sitting up: a tan body, a pale front, a round head with dark eyes and small ears. */
export function dogShape() {
  return merged([
    ell(0.12, 0.2, 0.11, 0, 0.2, 0, 0xbf9058), ell(0.08, 0.14, 0.05, 0, 0.19, 0.08, 0xead3a8), ell(0.1, 0.09, 0.1, 0, 0.45, 0.02, 0xc4975e), ell(0.055, 0.04, 0.05, 0, 0.42, 0.11, 0xead3a8),
    ell(0.018, 0.018, 0.018, 0, 0.44, 0.16, 0x2a1c14, 5), ...[-1, 1].flatMap((sx) => [ell(0.02, 0.024, 0.02, sx * 0.055, 0.48, 0.1, 0x16120f, 5), ell(0.028, 0.035, 0.02, sx * 0.075, 0.53, 0, 0x9a6e40, 5), ell(0.03, 0.08, 0.035, sx * 0.07, 0.24, 0.1, 0xbf9058, 5)]),
  ]);
}
/** A burrow mouth: a low ring of dug earth round a dark hole. */
export function burrowShape() {
  return merged([
    K.paint(K.place(new THREE.TorusGeometry(0.27, 0.1, 5, 12), 0, 0.02, 0, { pitch: Math.PI / 2 }), 0xab8652, 0),
    K.paint(K.place(new THREE.CircleGeometry(0.22, 12), 0, 0.035, 0, { pitch: -Math.PI / 2 }), 0x4a3522, 0),
  ]);
}
/** A jackrabbit: a lean tan hare with very long ears and a white tuft. */
export function rabbitShape() {
  return merged([
    ell(0.13, 0.14, 0.26, 0, 0.26, -0.02, 0xa88a62), ell(0.12, 0.15, 0.14, 0, 0.27, -0.15, 0x99794f), ell(0.085, 0.085, 0.11, 0, 0.43, 0.24, 0xa88a62), ell(0.05, 0.05, 0.06, 0, 0.23, -0.31, 0xf4efe4, 6),
    ...[-1, 1].flatMap((sx) => [ell(0.035, 0.19, 0.05, sx * 0.05, 0.66, 0.18, 0xa88a62, 6), ell(0.02, 0.14, 0.02, sx * 0.05, 0.66, 0.22, 0xe0a898, 5), ell(0.018, 0.022, 0.018, sx * 0.075, 0.46, 0.3, 0x16120f, 5), cyl(0.028, 0.024, 0.2, sx * 0.07, 0.1, 0.13, 0x99794f), ell(0.05, 0.04, 0.13, sx * 0.1, 0.05, -0.15, 0x8c6e48, 6)]),
  ]);
}
/** A hawk: a brown body with a rusty tail, and one broad wing (pivot at the body; mirrored for the other side). */
export function hawkShapes() {
  const body = merged([ell(0.14, 0.11, 0.32, 0, 0, 0, 0x6a4a30), ell(0.11, 0.08, 0.2, 0, -0.04, 0.04, 0xe6d4b4), ell(0.085, 0.08, 0.1, 0, 0.04, 0.33, 0x6a4a30), K.paint(K.place(new THREE.ConeGeometry(0.03, 0.09, 4), 0, 0.02, 0.45, { pitch: Math.PI / 2 }), 0xe8b830, 0), ell(0.14, 0.02, 0.2, 0, 0, -0.4, 0xa85a32)]);
  const wing = merged([ell(0.34, 0.022, 0.18, 0.4, 0, 0, 0x5a3e28), ell(0.24, 0.016, 0.12, 0.85, 0, -0.04, 0x40301f)]);
  return { body, wing };
}
// ---- the errand's own meshes (built here: the jobs chunk draws with the walk's few three.js members, not with its own) -------------------------
const coloured = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
/** One loose tumbleweed of radius `r`, resting on the ground, with its own material. */
export function weedMesh(/** @type {number} */ r) {
  const o = new THREE.Mesh(weedShape(r), coloured());
  o.position.y = r;
  return o;
}
/** Three low rails round the back of the round-up's pen, open to the flats. */
export function penMesh() {
  const WOOD = 0xa68558;
  const posts = [[-1.2, -0.2], [-1.2, 1.2], [1.2, 1.2], [1.2, -0.2]].map(([x, z]) => cyl(0.07, 0.08, 0.8, x, 0.4, z, WOOD));
  const rails = [[-1.2, 0.5, 0.08, 1.4], [0, 1.2, 2.4, 0.08], [1.2, 0.5, 0.08, 1.4]].flatMap(([x, z, w, d]) => [0.35, 0.65].map((y) => K.paint(K.place(new THREE.BoxGeometry(w, 0.08, d), x, y, z), WOOD, 0)));
  return new THREE.Mesh(merged([...posts, ...rails]), coloured());
}
