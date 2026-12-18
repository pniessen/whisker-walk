// THE TREEHOUSE VILLAGE: A ROUNDED CAT (owner, 2026-12-10: "this cat could use improving" — the tree cats read as stacked blocks). One merged, vertex-coloured, smooth-shaded geometry: a tapered
// body and haunches, a real neck and head with a muzzle, nose, coloured eyes with slit pupils and a glint, hollow-fronted ears with pink insides, whiskers and a curved, tapering tail; the coat's belly,
// stripes, patches and points are painted onto the shapes themselves. Poses 'sit' and 'nap', facing -z with the feet at y 0. `detail` < 1 draws the same cat with fewer sides (the villagers, who also
// wear clothes: treehousevillagers.js). The Docks' and the Fairground's cats keep the older, smaller shape (treehousecatmesh.js). Pure: no random number, no clock.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { placed } from './shapekit.js';

const DARK = 0x1c1816;
const NOSE = 0xd9808a;
const PINK = 0xe6a6a4;
const WHITE = 0xfbf8f0;
const _c = new THREE.Color();

/** @typedef {{ base: number, belly: number, accent: number, patch?: number, patches?: boolean, stripes?: boolean, points?: boolean, eye?: number, socks?: boolean }} Look */

/** paint a geometry by each vertex's own place (cat coordinates): `of(x, y, z)` gives the hex. Answers a non-indexed geometry with position, normal and colour. */
export function paintBy(/** @type {THREE.BufferGeometry} */ geo, /** @type {number | ((x: number, y: number, z: number) => number)} */ of) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _c.setHex(typeof of === 'number' ? of : of(p.getX(i), p.getY(i), p.getZ(i))); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const near = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ [a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r;

/** a tube along `pts`, tapering from r0 to r1, its far end closed by a small ball */
export function tail(/** @type {number[][]} */ pts, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ along, /** @type {number} */ round, /** @type {(x: number, y: number, z: number) => number} */ colour) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(curve, along, r0, round, false);
  const pos = g.attributes.position; const at = new THREE.Vector3(); const v = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    curve.getPointAt(i / along, at); const k = 1 + (r1 / r0 - 1) * (i / along);
    for (let j = 0; j <= round; j++) { const n = i * (round + 1) + j; v.fromBufferAttribute(pos, n).sub(at).multiplyScalar(k).add(at); pos.setXYZ(n, v.x, v.y, v.z); }
  }
  const end = curve.getPointAt(1);
  return [paintBy(g, colour), paintBy(placed(new THREE.SphereGeometry(r1 * 1.05, round, 4), end.x, end.y, end.z), colour)];
}

/** the pieces of a cat: { list, ball(rx, ry, rz, x, y, z, colour, w, h, o) } */
export function kit(/** @type {number} */ detail) {
  const list = /** @type {THREE.BufferGeometry[]} */ ([]);
  const seg = (/** @type {number} */ n, least = 4) => Math.max(least, Math.round(n * detail));
  const ball = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number | ((x: number, y: number, z: number) => number)} */ colour, w = 8, h = 6, o = {}) => list.push(paintBy(placed(new THREE.SphereGeometry(1, seg(w), seg(h, 3)), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), colour));
  return { list, ball, seg };
}

/** an upright ear at (x, y, z), leaning `lean` outwards: the shell and, a little in front of it, the pink inside */
function ear(/** @type {ReturnType<typeof kit>} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ lean, /** @type {number} */ colour) {
  for (const [r, h, dz, hex] of [[0.062, 0.14, 0, colour], [0.038, 0.095, -0.024, PINK]]) {
    const g = new THREE.ConeGeometry(r, h, k.seg(9, 6), 1, true);
    g.scale(1, 1, 0.55).rotateZ(-lean).translate(x, y - (0.14 - h) * 0.35, z + dz);
    k.list.push(paintBy(g, hex));
  }
}

/** how a coat colours a place: stripes and patches over the base, and the colour of its points and ears */
export function coatOf(/** @type {Look} */ L) {
  const pts = L.points ? L.accent : null;
  const earC = pts ?? (L.patches ? L.accent : L.base);
  const stripe = (/** @type {number} */ v) => L.stripes && Math.sin(v) > 0.55;
  const coat = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[][]} */ patches = []) => {
    if (L.patches) { if (patches[0] && near(x, y, z, patches[0])) return L.accent; if (patches[1] && near(x, y, z, patches[1])) return /** @type {number} */ (L.patch); }
    return L.base;
  };
  return { pts, earC, stripe, coat };
}

/** the upright head of a sitting cat (its middle at y 0.578, z -0.092), with face and ears, into a kit */
export function catHead(/** @type {ReturnType<typeof kit>} */ k, /** @type {Look} */ L, { whiskers = true } = {}) {
  const { ball } = k; const { pts, earC, coat } = coatOf(L); const eye = L.eye ?? 0xd89a28;
  // the head: a wide round skull, forehead stripes or a patch over one eye, a pale muzzle
  ball(0.148, 0.124, 0.122, 0, 0.578, -0.092, (x, y, z) => {
    if (pts && z < -0.17 && Math.hypot(x, y - 0.56) < 0.085) return pts;
    if (L.stripes && y > 0.635 && Math.sin(x * 130 + 1.57) > 0.3) return L.accent;
    return coat(x, y, z, [[0.12, 0.66, -0.12, 0.11], [-0.13, 0.64, -0.08, 0.09]]);
  }, 14, 11);
  for (const s of [-1, 1]) {
    ball(0.046, 0.034, 0.036, 0.034 * s, 0.536, -0.194, pts ?? L.belly, 8, 6); // a cheek of the muzzle
    ball(0.032, 0.035, 0.017, 0.06 * s, 0.598, -0.198, eye, 9, 7); // the eye
    ball(0.01, 0.028, 0.008, 0.06 * s, 0.598, -0.214, DARK, 6, 5); // its slit pupil
    k.list.push(paintBy(new THREE.OctahedronGeometry(0.0075, 0).translate(0.06 * s - 0.012, 0.612, -0.221), WHITE)); // a glint
    ear(k, 0.09 * s, 0.715, -0.075, 0.3 * s, s > 0 && L.patches ? /** @type {number} */ (L.patch) : earC);
    if (whiskers) for (const [dy, roll] of [[0.008, 0.1], [-0.014, -0.12]]) k.list.push(paintBy(new THREE.BoxGeometry(0.11, 0.0028, 0.0028).rotateZ(roll * s).translate(0.115 * s, 0.537 + dy, -0.208), WHITE));
  }
  ball(0.017, 0.012, 0.011, 0, 0.556, -0.229, NOSE, 6, 4);
}

/** the geometry of a cat. pose 'sit' | 'nap'; opts: { detail, legs (false: the villagers draw their own right foreleg), whiskers } */
export function treehouseCatGeometry(/** @type {Look} */ L, pose = 'sit', /** @type {{ detail?: number, rightLeg?: boolean, whiskers?: boolean }} */ { detail = 0.75, rightLeg = true, whiskers = true } = {}) {
  const k = kit(detail); const { ball, seg } = k;
  const { pts, earC, stripe, coat } = coatOf(L);
  const paws = L.socks || !L.stripes ? L.belly : L.base;
  if (pose === 'nap') {
    const body = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => (stripe(x * 48) && y > 0.14 ? L.accent : coat(x, y, z, [[0.14, 0.24, 0.04, 0.14], [-0.14, 0.2, 0.1, 0.13]]));
    ball(0.235, 0.125, 0.2, 0, 0.125, 0.03, body, 14, 10);
    ball(0.13, 0.115, 0.14, -0.12, 0.12, 0.07, body, 8, 7); // the haunch
    ball(0.12, 0.104, 0.11, 0.08, 0.135, -0.175, (x, y, z) => (pts && z < -0.24 ? pts : coat(x, y, z, [[0.15, 0.22, -0.18, 0.09]])), 12, 10); // her head, down on her paws
    for (const s of [-1, 1]) ball(0.038, 0.028, 0.034, 0.08 + 0.028 * s, 0.1, -0.275, pts ?? L.belly, 6, 4); // the muzzle
    ball(0.013, 0.01, 0.009, 0.08, 0.118, -0.308, NOSE, 5, 3);
    for (const s of [-1, 1]) {
      k.list.push(paintBy(placed(new THREE.TorusGeometry(0.022, 0.0045, 3, seg(6), Math.PI), 0.08 + 0.05 * s, 0.158, -0.272, { pitch: Math.PI }), DARK)); // a closed, contented eye
      ear(k, 0.08 + 0.072 * s, 0.25, -0.16, 0.34 * s, earC);
      ball(0.042, 0.03, 0.062, 0.08 + 0.055 * s, 0.032, -0.255, pts ?? paws, 6, 5); // a paw under her chin
    }
    k.list.push(...tail([[-0.2, 0.075, 0.13], [-0.22, 0.055, -0.04], [-0.11, 0.05, -0.19], [0.03, 0.045, -0.245], [0.14, 0.04, -0.23]], 0.048, 0.028, seg(12), seg(7, 5), (x) => (stripe(x * 70) ? L.accent : pts ?? (L.patches ? L.accent : L.base))));
  } else {
    // the chest bib: the front of the body and neck
    const front = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => (Math.abs(x) < 0.085 - Math.max(0, 0.24 - y) * 0.2 && z < -0.07 - (0.46 - y) * 0.04 && y < 0.5 ? L.belly : stripe(y * 62) ? L.accent : coat(x, y, z, [[0.13, 0.38, 0.05, 0.13], [-0.14, 0.22, 0.12, 0.14]]));
    ball(0.138, 0.215, 0.145, 0, 0.29, 0.015, front, 12, 10, { pitch: -0.3 });
    ball(0.15, 0.135, 0.165, 0, 0.145, 0.085, front, 9, 7); // the hips
    ball(0.095, 0.11, 0.095, 0, 0.45, -0.065, front, 8, 6); // the neck
    for (const s of [-1, 1]) {
      ball(0.072, 0.115, 0.135, 0.115 * s, 0.12, 0.065, front, 8, 6, { pitch: 0.25 }); // a thigh
      ball(0.045, 0.028, 0.085, 0.135 * s, 0.028, -0.035, pts ?? paws, 7, 5); // the hind foot
      if (s < 0 || rightLeg) {
        k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.046, 0.033, 0.31, seg(9, 6), 1, true), 0.062 * s, 0.17, -0.1), pts ? (/** @type {number} */ x, /** @type {number} */ y) => (y < 0.1 ? pts : L.base) : front));
        ball(0.047, 0.033, 0.062, 0.064 * s, 0.033, -0.122, pts ?? paws, 7, 5);
      }
    }
    catHead(k, L, { whiskers });
    k.list.push(...tail([[0, 0.09, 0.22], [0.16, 0.055, 0.2], [0.235, 0.05, 0.06], [0.2, 0.048, -0.09], [0.09, 0.05, -0.17]], 0.05, 0.03, seg(12), seg(7, 5), (x, y, z) => (stripe((x + z) * 60) ? L.accent : pts ?? (L.patches ? L.accent : L.base))));
  }
  const merged = mergeGeometries(k.list);
  for (const g of k.list) g.dispose();
  return merged;
}
