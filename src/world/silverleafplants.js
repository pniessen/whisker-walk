// SILVERLEAF, BIG PLANTS: the olives, the cypresses and the pines of this dry Aegean-type coast, drawn as the real trees are. An olive is a short gnarled trunk that forks into three or four limbs, each
// carrying leaf clumps of silver-green (pale on top, deeper underneath); a cypress is a narrow flame, uneven in its outline; the east face's pines are Aleppo-type umbrella pines: a leaning bare trunk, a few
// flat dark pads. Olive, cypress and pine are what grows together on limestone slopes round the Aegean (the design's own landscape). Every olive, cypress and pine is drawn this way (never one style beside
// another); LITE draws the plain old shapes (a few blobs, a spindle, two cones), LOW the same trees with fewer clumps (about half the triangles). Same places as before (greeceplan.js), so the colliders stay.
// No random number (hash01 of a tree's own place), no clock, nothing moves. Pieces go into the existing 'olive', 'pine', 'cypress' and 'bark' buckets: no new draw call.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';

/** @typedef {{ put: (key: string, mat: any, geo: THREE.BufferGeometry, opt?: { noCast?: boolean }) => void }} Sink */

/** @type {WeakMap<object, string>} */
const LEVELS = new WeakMap();
/** Tells the drawing which tier this kit is for ('high', 'low' or 'lite'); the default is 'high'. */
export function setPlantLevel(/** @type {object} */ kit, /** @type {string} */ level) { LEVELS.set(kit, level); }
export const plantLevel = (/** @type {object} */ kit) => LEVELS.get(kit) ?? 'high';

const _c = new THREE.Color();
const _t = new THREE.Color();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Paints a geometry from `bot` at its lowest to `top` at its highest (shading that follows the shape). */
function ramp(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ top, /** @type {number} */ bot) {
  g.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (g.boundingBox), p = g.attributes.position, c = g.attributes.color, span = max.y - min.y || 1;
  for (let i = 0; i < p.count; i++) {
    _c.setHex(bot).lerp(_t.setHex(top), (p.getY(i) - min.y) / span);
    c.setXYZ(i, _c.r, _c.g, _c.b);
  }
  return g;
}
const tone = (/** @type {number} */ hex, /** @type {number} */ k) => _c.setHex(hex).multiplyScalar(k).getHex();

/** A leaf clump: a ragged, flattened rock-like mass of 20 faces (detail 0), pale on top and deep underneath, turned and stretched by its place. */
function clump(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ squash, /** @type {number} */ salt, /** @type {number} */ colour, /** @type {number} */ lift = 1.12, /** @type {number} */ sink = 0.72) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.72 + 0.56 * hash01(x + p.getX(i) * 5, z + p.getZ(i) * 5, salt + Math.round(p.getY(i) * 7))));
    p.setXYZ(i, p.getX(i) * k * r, p.getY(i) * k * r * squash, p.getZ(i) * k * r);
  }
  g.rotateY(hash01(x, z, salt + 3) * 6.28);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return ramp(K.paint(g, colour), tone(colour, lift), tone(colour, sink));
}

/** A tapered tube (open, `sides` flat faces) from a to b, radius r0 at a, r1 at b. */
function limb(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ sides, /** @type {number} */ colour) {
  _a.set(a[0], a[1], a[2]);
  _b.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _b.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, _b.normalize()));
  g.translate(_a.x, _a.y, _a.z);
  return K.paint(g, colour);
}

const OLIVE_BARK = 0x7e705a;

/** An olive's crown: three or four limbs from the top of the old trunk, a leaf clump at the tip of each, more over and between them. Fewer clumps on LOW. */
function oliveCrown(/** @type {Sink} */ kit, /** @type {any} */ M, /** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {boolean} */ low) {
  const { x, z, s } = t, y = greeceY(x, z), lean = (hash01(x, z, 7) - 0.5) * 0.4;
  const topX = x - 0.75 * s * Math.sin(lean), topY = y + 0.7 * s + 0.75 * s * Math.cos(lean), top = [topX, topY - 0.05 * s, z];
  const n = low ? 3 : s > 1.55 ? 4 : 3, a0 = hash01(x, z, 61) * 6.28, spread = 0.8 + hash01(x, z, 62) * 0.45, tall = 0.85 + hash01(x, z, 63) * 0.4;
  const pale = _c.setHex(t.colour).lerp(_t.setHex(0xc2cca8), 0.3).getHex(), deep = _c.setHex(t.colour).lerp(_t.setHex(0x4f6e60), 0.45).getHex(); // silver on top, the blue-green of the shade under
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * 6.28) / n + (hash01(x, k, 64) - 0.5) * 0.7, ca = Math.cos(a), sa = Math.sin(a), len = (0.9 + hash01(z, k, 65) * 0.5) * spread;
    const elbow = [topX + ca * 0.32 * s * spread, topY + 0.4 * s, z + sa * 0.32 * s * spread];
    const tip = [topX + ca * len * 0.8 * s, topY + 0.85 * s * tall, z + sa * len * 0.8 * s];
    kit.put('bark', M.paint, limb(top, elbow, 0.1 * s, 0.07 * s, 4, OLIVE_BARK));
    kit.put('bark', M.paint, limb(elbow, tip, 0.07 * s, 0.045 * s, 4, tone(OLIVE_BARK, 0.9)));
    const r = (0.78 + hash01(x, k, 66) * 0.2) * s;
    kit.put('olive', M.paint, clump(tip[0] + ca * 0.05 * s, tip[1] + 0.1 * s, tip[2] + sa * 0.05 * s, r, 0.7, 70 + k, k % 2 ? pale : deep));
    if (low) continue;
    // a smaller clump over the elbow, so the crown hangs over its limbs and the clumps touch (a few dark holes, no floating discs)
    kit.put('olive', M.paint, clump(elbow[0] + ca * 0.1 * s, elbow[1] + 0.3 * s, elbow[2] + sa * 0.1 * s, 0.6 * s, 0.72, 80 + k, k % 2 ? deep : pale, 1.08, 0.66));
    if (n === 3) { // between this limb and the next, higher: a bumpy top
      const b = a + 3.14 / n;
      kit.put('olive', M.paint, clump(topX + Math.cos(b) * 0.4 * s * spread, topY + (0.95 + hash01(z, k, 67) * 0.2) * s * tall, z + Math.sin(b) * 0.4 * s * spread, (0.5 + hash01(x, k, 68) * 0.14) * s, 0.7, 90 + k, pale, 1.16, 0.8));
    }
  }
  kit.put('olive', M.paint, clump(topX, topY + 0.95 * s * tall, z, (low ? 0.9 : 0.62) * s, 0.7, 99, pale, 1.18, 0.82)); // the crown's cap
}

/** An umbrella pine of the east rock face: a leaning bare trunk in three bent sections, three or four branches at the top, a flat dark pad on each. */
export function pine(/** @type {Sink} */ kit, /** @type {any} */ M, /** @type {{ x: number, z: number, s: number, colour: number }} */ p, /** @type {boolean} */ low, /** @type {number} */ y = greeceY(p.x, p.z)) {
  const { x, z, s } = p, la = hash01(x, z, 71) * 6.28, lean = 0.16 + hash01(x, z, 72) * 0.22;
  const at = (/** @type {number} */ h) => [x + Math.cos(la) * lean * h * s * (0.6 + 0.4 * h / 4), y - 0.1 + h * s, z + Math.sin(la) * lean * h * s * (0.6 + 0.4 * h / 4)];
  const bark = 0x6e5236, hs = [0, 1.3, 2.6, 3.6];
  for (let i = 0; i < 3; i++) kit.put('bark', M.paint, limb(at(hs[i]), at(hs[i + 1]), (0.2 - i * 0.04) * s, (0.2 - (i + 1) * 0.04) * s, 5, i ? bark : tone(bark, 0.85)));
  const top = at(3.6), n = low ? 3 : 4;
  for (let k = 0; k < n; k++) {
    const a = hash01(x, z, 73) * 6.28 + (k * 6.28) / n + (hash01(z, k, 74) - 0.5) * 0.5, r = (1.05 + hash01(x, k, 75) * 0.5) * s, up = (0.35 + hash01(z, k, 76) * 0.5) * s;
    const end = [top[0] + Math.cos(a) * r * 0.55, top[1] + up, top[2] + Math.sin(a) * r * 0.55];
    if (!low) kit.put('bark', M.paint, limb([top[0], top[1] - 0.4 * s, top[2]], end, 0.07 * s, 0.04 * s, 4, bark));
    kit.put('pine', M.paint, clump(end[0], end[1] + 0.22 * s, end[2], r * (low ? 1.15 : 0.95), 0.34, 100 + k, k % 2 ? p.colour : tone(p.colour, 0.88), 1.18, 0.7));
  }
  if (!low) kit.put('pine', M.paint, clump(top[0], top[1] + 0.55 * s, top[2], 0.8 * s, 0.38, 109, tone(p.colour, 1.05), 1.2, 0.74));
}

/** A cypress: a narrow flame, uneven in its outline (each ring's radius and each side differ), dark at the foot and lighter at the tip; `s` about 1.4 to 2.2 (4.5 m tall at 1). Width differs by place. */
export function flameCypress(/** @type {Sink} */ kit, /** @type {any} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ colour, /** @type {boolean} */ low) {
  const wide = 0.62 + hash01(x, z, 41) * 0.62, sides = low ? 5 : 7;
  const prof = [[0.5, 0.0], [0.62, 0.75], [0.68, 1.5], [0.58, 2.4], [0.4, 3.2], [0.2, 4.0], [0.001, 4.8]];
  const rings = low ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6];
  const pos = [], idx = [];
  rings.forEach((pi, ri) => {
    const [r0, h] = prof[pi];
    for (let j = 0; j < sides; j++) {
      const ripple = 0.82 + 0.36 * hash01(x + pi * 3.1, z + j * 1.7, 42 + ri);
      const a = (j / sides) * 6.2832 + hash01(x, z, 43 + ri) * 0.9;
      const r = r0 * ripple * s * 0.7 * wide * (pi === 6 ? 0 : 1);
      pos.push(Math.cos(a) * r + (hash01(x, z, 44) - 0.5) * 0.12 * h * s * 0.3, h * s * 0.9, Math.sin(a) * r);
    }
  });
  for (let ri = 0; ri < rings.length - 1; ri++) for (let j = 0; j < sides; j++) {
    const a = ri * sides + j, b = ri * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.translate(x, y - 0.1, z);
  kit.put('cypress', M.paint, ramp(K.paint(g, colour, hash01(x, z, 41) - 0.5), tone(colour, 1.18), tone(colour, 0.7)));
}

/** All the trees of the grove and the east face (the in-world cypresses are drawn by silverleafparts.js' cypress(), which leads here). HIGH and LOW only (LITE keeps the plain old shapes). */
export function drawBigPlants(/** @type {Sink} */ kit, /** @type {any} */ M, /** @type {string} */ level) {
  const low = level === 'low';
  for (const t of P.oliveTrees()) oliveCrown(kit, M, t, low);
  for (const p of P.pines()) pine(kit, M, p, low);
}
