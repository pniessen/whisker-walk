// Arches, the far skyline: three rings of mesas, buttes and fins in banded reds round the walk, the nearest ring the reddest and the
// farthest the palest, with the warm haze between them; two far arches stand in the nearest ring. Nothing here is walkable or casts.
// Each piece is a few rings of points (a talus foot, a sheer cliff in beds, a flat cap), painted face by face in its beds, then pulled toward
// the haze by its ring. Plain non-indexed geometry with the kit's attributes (position, normal, uv, colour), merged by stage b into 'far'.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const BEDS = [0xa8492c, 0xc4673e, 0xb4553a, 0xd48a58, 0x9a4230, 0xcc7448, 0xbf5f3c]; // the reds of the beds, deep to pale
const CAP = 0xdcaa78, TALUS = 0xc98454, HAZE = 0xeed8ba; // a pale cap rock, the scree, the warm haze (a little under the sky's horizon)
export const SKY_RINGS = Object.freeze([ // rx, rz: the ring's half widths round the walk's middle; haze: how far its colour is pulled toward the haze
  Object.freeze({ rx: 84, rz: 72, haze: 0 }),
  Object.freeze({ rx: 112, rz: 100, haze: 0.15 }),
  Object.freeze({ rx: 146, rz: 132, haze: 0.35 }),
]);
const _c = new THREE.Color(), _d = new THREE.Color();

/** One rock mass: `prof` is [radius factor, height factor] from the foot up; a, b its half widths across and along, turned by `yaw`. */
function mass(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ yaw, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ h, /** @type {number} */ sides, /** @type {number} */ seed, /** @type {number[][]} */ prof) {
  /** @type {number[]} */ const pos = [];
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ring = prof.map(([rf, yf], j) => {
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const t = (k / sides) * Math.PI * 2, n = 1 + (hash01(k, j < 2 ? j : 2, seed) - 0.5) * (j < 2 ? 0.3 : 0.16); // the cliff's beds share one outline, so the cliff stands sheer
      const lx = Math.cos(t) * a * rf * n, lz = Math.sin(t) * b * rf * n;
      pts.push([cx + lx * cy + lz * sy, yf < 0 ? -1 : yf * h, cz - lx * sy + lz * cy]);
    }
    return pts;
  });
  const tri = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r) => pos.push(...p, ...q, ...r);
  for (let j = 0; j < ring.length - 1; j++) for (let k = 0; k < sides; k++) {
    const k1 = (k + 1) % sides, p = ring[j][k], q = ring[j][k1], r = ring[j + 1][k], s = ring[j + 1][k1];
    tri(p, r, q); tri(q, r, s);
  }
  const top = ring[ring.length - 1], mid = [cx, h, cz];
  for (let k = 0; k < sides; k++) tri(top[k], mid, top[(k + 1) % sides]);
  return { pos, h };
}

/** A far arch: a banded span on two legs, its opening turned toward the walk. */
function farArch(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ yaw, /** @type {number} */ span, /** @type {number} */ rise, /** @type {number} */ thick) {
  const pts = [[-span, -1], [-span * 0.96, rise * 0.5], [-span * 0.7, rise * 0.92], [0, rise], [span * 0.7, rise * 0.92], [span * 0.96, rise * 0.5], [span, -1]];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const g = new THREE.TubeGeometry(curve, 12, thick, 4, false);
  g.scale(1, 1, 1.6); // deeper than it is thick, like a real span
  g.rotateY(yaw); g.translate(cx, 0, cz);
  const n = g.toNonIndexed(); g.dispose();
  return { pos: Array.from(n.attributes.position.array), h: rise + thick };
}

/** Paints each face by its bed (a pale cap on the flat top, scree on the foot), pulled toward the haze. */
function paintBeds(/** @type {{ pos: number[], h: number }} */ m, /** @type {number} */ seed, /** @type {number} */ haze, /** @type {number} */ talus) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
  const out = K.paint(g, BEDS[0]), col = out.attributes.color.array, nor = out.attributes.normal, bed = Math.max(1.6, m.h / 6);
  for (let f = 0; f < m.pos.length / 9; f++) {
    const y = (m.pos[f * 9 + 1] + m.pos[f * 9 + 4] + m.pos[f * 9 + 7]) / 3, ny = nor.getY(f * 3);
    const i = Math.floor(y / bed + hash01(seed, 1, 5) * 3);
    _c.setHex(BEDS[Math.floor(hash01(i, seed % 7, 9) * BEDS.length)]);
    if (ny > 0.85 && y > m.h * 0.9) _c.setHex(CAP);
    else if (y < m.h * talus) _c.lerp(_d.setHex(TALUS), 0.55);
    if (ny < -0.1) _c.multiplyScalar(0.8);
    _c.lerp(_d.setHex(HAZE), haze);
    for (let v = 0; v < 3; v++) col.set([_c.r, _c.g, _c.b], (f * 3 + v) * 3);
  }
  return out;
}

const MESA = [[1.3, -1], [1.1, 0.3], [1, 0.33], [0.97, 0.7], [0.9, 0.73], [0.88, 1]];
const BUTTE = [[1.5, -1], [1.15, 0.4], [1, 0.43], [0.9, 1]];
const FAR = [[1.2, -1], [1.02, 0.28], [0.94, 1]];
const MESA2 = [[1.3, -1], [1.08, 0.3], [1, 0.33], [0.92, 1]]; // the middle ring: no ledge, too far to see one
const FIN = [[1.4, -1], [1, 0.25], [0.9, 0.8], [0.7, 1]]; // a blunt, rounded top: a fin, never a spire

/** Every piece of the far skyline as painted geometries, the same every time (about 2,300 triangles). */
export function skylinePieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  SKY_RINGS.forEach((R, ri) => {
    const n = [14, 13, 11][ri];
    for (let i = 0; i < n; i++) {
      const s = ri * 100 + i, ang = ((i + 0.5 + (hash01(i, ri, 71) - 0.5) * 0.5) / n) * Math.PI * 2;
      const wob = 1 + (hash01(i, ri, 72) - 0.5) * 0.14, cx = Math.cos(ang) * R.rx * wob, cz = Math.sin(ang) * R.rz * wob, face = Math.atan2(cx, cz); // `face` turns a piece's long side to the walk
      const kind = ri === 0 ? ['butte', 'mesa', 'fins', 'mesa', 'arch', 'butte', 'mesa'][i % 7] : ri === 1 ? (i % 4 === 2 ? 'butte' : 'mesa') : 'far';
      const h = (ri === 0 ? 15 : ri === 1 ? 17 : 24) * (0.8 + hash01(i, ri, 73) * 0.5), w = (ri === 0 ? 13 : ri === 1 ? 22 : 34) * (0.8 + hash01(i, ri, 74) * 0.6);
      const put = (/** @type {{ pos: number[], h: number }} */ m, /** @type {number} */ talus) => out.push(paintBeds(m, s, R.haze, talus));
      if (kind === 'mesa') put(ri === 0 ? mass(cx, cz, face, w, w * 0.45, h, 9, s, MESA) : mass(cx, cz, face, w, w * 0.45, h, 8, s, MESA2), 0.32);
      else if (kind === 'butte') put(mass(cx, cz, face, w * 0.35, w * 0.3, h * 1.35, 7, s, BUTTE), 0.42);
      else if (kind === 'far') put(mass(cx, cz, face, w, w * 0.4, h, 8, s, FAR), 0.27);
      else if (kind === 'fins') for (let f = 0; f < 4; f++) { const o = (f - 1.5) * 4.5; put(mass(cx + Math.cos(face) * o, cz - Math.sin(face) * o, face + 1.15, 1.2 + hash01(f, s, 3) * 0.5, 5 + hash01(f, s, 4) * 3, h * (0.8 + hash01(f, s, 5) * 0.3), 6, s + f, FIN), 0.24); } // turned near side-on, so their long walls show
      else { put(farArch(cx, cz, face, w * 0.55, h * 1.05, 1.2), 0); put(mass(cx + Math.cos(face) * w * 1.1, cz - Math.sin(face) * w * 1.1, face, w * 0.5, w * 0.35, h * 1.1, 8, s, BUTTE), 0.4); } // the far arch and the fin it broke from
    }
  });
  return out;
}
