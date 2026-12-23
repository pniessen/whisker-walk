// THE ERRANDS' START MARKS (play-test 2026-12-22: the words named chalk marks nobody drew). Hop course: a hopscotch in chalk with one candy hoop;
// Brave it: a big paw ring with a paw standing on a stick; Sniff out: scent rings with motes rising. Sized to be seen from 9 m on a TV, dark-edged so they
// read on snow, sand, stone, wood and at night; never gold, never a star (those are the cue language's). Each lies along the ground (userData.drape) and
// breathes slowly (userData.pulse; held still with reduced motion). A lazy file (the errands chunk).
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, BackSide } from 'three';
import { litMaterial } from '../render/materials.js';
import { candyHoopGeometry, RING_RADIUS } from '../hoopgeo.js';

export const CHALK = 0xffffff;
export const CHALK_WARM = 0xff5f57; // coral red
export const PAW = 0xf08a30;
export const SCENT = 0x18e0e8; // bright turquoise: not the quest's violet, nor the collectibles' pink, nor the sniff's yellow
export const EDGE = 0x2a2620;
export const LIFT = 0.06; // metres over the ground
export const START_HOOP_R = 0.75;
export const PULSE_S = 2.6;
const STEP = 0.3; // metres: a flat shape is cut this fine, to follow a slope

/** @typedef {[number, number]} P2 */
/** @typedef {P2[][]} Tris a flat shape in the ground plane: triangles of [x, z] */

const lerp = (/** @type {P2} */ a, /** @type {P2} */ b, /** @type {number} */ k) => /** @type {P2} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
/** A thick straight stroke, in pieces. */
function stroke(/** @type {P2} */ a, /** @type {P2} */ b, /** @type {number} */ w, /** @type {Tris} */ out) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (-(b[1] - a[1]) / len) * (w / 2), nz = ((b[0] - a[0]) / len) * (w / 2);
  const n = Math.max(1, Math.ceil(len / STEP));
  for (let i = 0; i < n; i++) {
    const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n);
    const c = /** @type {P2[]} */ ([[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]]);
    out.push([c[0], c[1], c[2]], [c[0], c[2], c[3]]);
  }
}
/** A ring (r0 > 0) or a disc round (x, z). */
function ring(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {Tris} */ out) {
  const n = Math.max(12, Math.ceil((Math.PI * 2 * r1) / STEP));
  const bands = Math.max(1, Math.ceil((r1 - r0) / STEP));
  const at = (/** @type {number} */ r, /** @type {number} */ i) => /** @type {P2} */ ([x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
  for (let k = 0; k < bands; k++) {
    const a = r0 + ((r1 - r0) * k) / bands, b = r0 + ((r1 - r0) * (k + 1)) / bands;
    for (let i = 0; i < n; i++) {
      out.push([at(a, i), at(b, i), at(b, i + 1)]);
      if (a > 0) out.push([at(a, i), at(b, i + 1), at(a, i + 1)]);
    }
  }
}

/** One colour of a mark lying on the ground; `order` puts the later ones on top. */
function flat(/** @type {Tris} */ tris, /** @type {number} */ colour, /** @type {number} */ opacity, /** @type {number} */ order) {
  const at = [];
  for (const t of tris) {
    // wound to face up, whichever way it was written
    const up = (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) > 0;
    for (const [x, z] of up ? t : [t[0], t[2], t[1]]) at.push(x, LIFT + order * 0.004, z);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(at, 3));
  const m = new Mesh(geo, new MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = order;
  m.userData.contactDecal = true;
  m.userData.flatY = LIFT + order * 0.004;
  return m;
}

/** Lays the flat layers on the ground where the mark now stands (its position and turn set). */
function drape(/** @type {Group} */ g, /** @type {(x: number, z: number) => number} */ y) {
  const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
  const base = y(g.position.x, g.position.z);
  for (const m of g.children) {
    if (m.userData.flatY === undefined) continue;
    const pos = /** @type {Mesh} */ (m).geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, y(g.position.x + x * c + z * s, g.position.z - x * s + z * c) - base + m.userData.flatY);
    }
    pos.needsUpdate = true;
    /** @type {Mesh} */ (m).geometry.computeBoundingSphere();
  }
}

/** The group every mark is: its flat layers, its upright thing (turned to the cat, so it is never seen edge-on), and its two hooks. */
function mark(/** @type {string} */ name, /** @type {Mesh[]} */ layers, /** @type {import('three').Object3D} */ upright, /** @type {(t: number) => void} */ move) {
  const g = new Group();
  g.name = name;
  g.add(...layers, upright);
  g.traverse((m) => { m.castShadow = false; m.userData.noCast = true; m.userData.noMerge = true; });
  const glow = layers.filter((m) => m.userData.glow).map((m) => /** @type {MeshBasicMaterial} */ (m.material));
  g.userData.drape = (/** @type {(x: number, z: number) => number} */ y) => drape(g, y);
  g.userData.pulse = (/** @type {number} */ t) => { // t = 0: held still (reduced motion)
    const k = t ? Math.sin((t / PULSE_S) * Math.PI * 2) : 1;
    for (const m of glow) m.opacity = 0.86 + 0.14 * k;
    move(t);
  };
  g.userData.face = (/** @type {{ x: number, z: number }} */ at) => { upright.rotation.y = Math.atan2(at.x - g.position.x, at.z - g.position.z) - g.rotation.y; };
  return g;
}
const glowing = (/** @type {Mesh} */ m) => { m.userData.glow = true; return m; };
const solid = (/** @type {BufferGeometry} */ geo, /** @type {number} */ colour, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geo, litMaterial(colour, { emissive: colour, emissiveIntensity: 0.35 })); // (seen at night)
  m.position.set(x, y, z);
  return m;
};

// the hopscotch, from her end (-z) to the course's (+z): rows of one and two squares, 1.8 m in all
const SQUARE = 0.36;
const SQUARES = /** @type {readonly P2[]} */ ([[0, -0.72], [0, -0.36], [-0.18, 0], [0.18, 0], [0, 0.36], [-0.18, 0.72], [0.18, 0.72]]);

/** The chalk marks of a Hop course, with one candy hoop standing on them: solid, and dark-edged, so it reads on sand, brick and grass. */
export function chalkMark() {
  const edge = /** @type {Tris} */ ([]), white = /** @type {Tris} */ ([]), warm = /** @type {Tris} */ ([]);
  const h = SQUARE / 2;
  for (const [i, [x, z]] of SQUARES.entries()) {
    const c = /** @type {P2[]} */ ([[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]]);
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4];
      stroke(a, b, 0.14, edge);
      stroke(a, b, 0.075, white);
    }
    if (i !== 1 && i !== 4) stroke([x, z - h + 0.07], [x, z + h - 0.07], SQUARE - 0.14, warm);
  }
  const hoop = new Mesh(candyHoopGeometry(), litMaterial(0xffffff, { vertexColors: true, emissive: 0x7a2420 }));
  hoop.add(new Mesh(new TorusGeometry(RING_RADIUS, 0.15, 8, 36), new MeshBasicMaterial({ color: EDGE, side: BackSide }))); // the dark edge
  hoop.name = 'errand:mark:hoop';
  hoop.scale.setScalar(START_HOOP_R / RING_RADIUS);
  hoop.position.y = START_HOOP_R + LIFT;
  return mark('errand:mark:hop', [flat(edge, EDGE, 0.75, 1), glowing(flat(warm, CHALK_WARM, 1, 2)), glowing(flat(white, CHALK, 1, 3))], hoop, () => {});
}

/** Brave it's start: a wide paw ring, and a paw on a stick that bobs. */
export function pawMark() {
  const edge = /** @type {Tris} */ ([]), white = /** @type {Tris} */ ([]), warm = /** @type {Tris} */ ([]);
  ring(0, 0, 0.8, 1.06, edge);
  ring(0, 0, 0.84, 0.93, white);
  ring(0, 0, 0.93, 1.02, warm);
  const pads = /** @type {[number, number, number][]} */ ([[0, 0.2, 0.3], [-0.42, -0.12, 0.13], [-0.16, -0.4, 0.13], [0.16, -0.4, 0.13], [0.42, -0.12, 0.13]]);
  for (const [x, z, r] of pads) {
    ring(x, z, 0, r + 0.04, edge);
    ring(x, z, 0, r, warm);
  }
  const post = new Group();
  const ball = new SphereGeometry(1, 12, 8);
  const toe = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ colour) => { const m = solid(ball.clone(), colour, x, y, 0); m.scale.set(r, r, r * 0.65); return m; };
  post.add(solid(new CylinderGeometry(0.03, 0.03, 0.6, 6), 0x6a4a30, 0, 0.3, 0), toe(0, 0.72, 0.19, PAW), toe(-0.22, 0.93, 0.085, CHALK), toe(-0.08, 1.02, 0.085, CHALK), toe(0.08, 1.02, 0.085, CHALK), toe(0.22, 0.93, 0.085, CHALK));
  ball.dispose();
  return mark('errand:mark:brave', [flat(edge, EDGE, 0.75, 1), glowing(flat(warm, PAW, 1, 2)), glowing(flat(white, CHALK, 1, 3))], post, (t) => { post.position.y = t ? Math.max(0, Math.sin((t / PULSE_S) * Math.PI * 2)) * 0.06 : 0; });
}

/** A scent to follow: two wide rings on the ground and puffs rising over them. */
export function scentMark() {
  const edge = /** @type {Tris} */ ([]), white = /** @type {Tris} */ ([]), smell = /** @type {Tris} */ ([]);
  ring(0, 0, 0.73, 0.97, edge);
  ring(0, 0, 0.77, 0.93, smell);
  ring(0, 0, 0.33, 0.55, edge);
  ring(0, 0, 0.37, 0.51, white);
  ring(0, 0, 0, 0.21, edge);
  ring(0, 0, 0, 0.17, smell);
  const puffs = new Group();
  for (const [x, y, z, r] of [[0.14, 0.32, 0, 0.11], [-0.18, 0.62, 0.08, 0.14], [0.08, 0.95, -0.1, 0.17]]) puffs.add(solid(new SphereGeometry(r, 10, 8), SCENT, x, y, z));
  return mark('errand:mark:sniff', [flat(edge, EDGE, 0.7, 1), glowing(flat(smell, SCENT, 1, 2)), glowing(flat(white, CHALK, 1, 3))], puffs, (t) => { puffs.position.y = t ? Math.sin((t / PULSE_S) * Math.PI * 2) * 0.07 : 0; });
}
