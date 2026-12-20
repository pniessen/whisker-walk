// Rock Canyon: the small drawn things. Twelve flat facades on the walls (painted, never solid), the spring and the water channel, the round cistern, the hall's carved front, the three
// echo pads, the lamp niche, the rocks at the wall feet and the oleanders. Every position is canyonplan.js's; shapes are jittered by a hash of their own place, never by a random number.
import * as THREE from 'three';
import * as P from './canyonplan.js';
import * as K from './hollowkit.js';
import { tone } from './canyonland.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {import('./hollowkit.js').Mats} Mats */
const STONE = 0xd6b27a, DARK = 0x4a3220, PALE = 0xe2c48f;
const LEAN_SLOPE = 0.3; // how far the wall stands back for each metre it rises, near its foot

/** The frame of a thing standing on a wall: x along the wall, y up its slope, z out of it (toward the floor), at `foot`. Pieces are built in that frame. */
function wallFrame(/** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const X = new THREE.Vector3(-nz, 0, nx), Y = new THREE.Vector3(nx * LEAN_SLOPE, 1, nz * LEAN_SLOPE).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(x - nx * 0.15, y, z - nz * 0.15);
}
const box = (/** @type {THREE.Matrix4} */ m, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, jitter = 0) =>
  K.paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z).applyMatrix4(m), hex, jitter);

/** A facade module: a pale panel with four columns, a door niche, a lintel and a cornice, all painted on (5 m wide, about 100 triangles). */
function drawFacade(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ row: string, x: number, z: number }} */ f) {
  const nz = f.row === 'A' ? -1 : 1, y = P.relief(f.x, f.z) - 0.2;
  const m = wallFrame(0, nz, f.x, y, f.z), j = f.x * 0.13 % 1;
  const put = (/** @type {THREE.BufferGeometry} */ g) => kit.put('facade', M.paint, g);
  put(box(m, 5, 5.6, 0.1, 0, 2.8, 0, STONE, j));
  for (const cx of [-2.1, -0.95, 0.95, 2.1]) put(box(m, 0.4, 4.1, 0.3, cx, 2.4, 0.15, PALE, j));
  put(box(m, 4.9, 0.5, 0.36, 0, 4.7, 0.18, PALE, j));
  put(box(m, 5.3, 0.26, 0.5, 0, 5.1, 0.22, STONE, j));
  put(box(m, 1.2, 2.7, 0.12, 0, 1.45, 0.08, DARK));
  put(box(m, 1.8, 0.2, 0.55, 0, 0.1, 0.28, PALE, j));
}

function drawFacades(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const f of P.FACADES) drawFacade(kit, M, f);
}

/** A flat ribbon on the ground along a polyline (a metre or less a piece), `lift` above the ground it crosses. */
function ribbon(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {readonly (readonly number[])[]} */ pts, /** @type {number} */ halfW, /** @type {number} */ lift, /** @type {number} */ hex) {
  const dense = /** @type {number[][]} */ ([]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let k = 0; k < n; k++) dense.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  dense.push([...pts[pts.length - 1]]);
  const side = dense.map((p, i) => { const a = dense[Math.max(0, i - 1)], b = dense[Math.min(dense.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * halfW, (b[0] - a[0]) / l * halfW]; });
  const at = (/** @type {number} */ i, /** @type {number} */ s) => [dense[i][0] + side[i][0] * s, P.canyonY(dense[i][0], dense[i][1]) + lift, dense[i][1] + side[i][1] * s];
  const pos = /** @type {number[]} */ ([]);
  // a hand's breadth gap every eight pieces: the water is a flat painted thing she steps over, so it is drawn as short strips, never one long solid piece (test/solidprops.test.js)
  const far = (/** @type {number} */ i, /** @type {number} */ s) => { const a = at(i, s), b = at(i + 1, s), k = i % 8 === 7 ? 0.96 : 1; return a.map((v, d) => v + (b[d] - v) * k); };
  for (let i = 0; i < dense.length - 1; i++) for (const p of [at(i, 1), far(i, 1), at(i, -1), far(i, 1), far(i, -1), at(i, -1)]) pos.push(...p);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.put(key, M.paint, K.paint(g, hex, 0), { noCast: true });
}

function drawWater(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  ribbon(kit, M, 'lining', P.CHANNEL.pts, P.CHANNEL.width * 0.9, 0.025, P.LOOK.rockShade);
  ribbon(kit, M, 'water', P.CHANNEL.pts, P.CHANNEL.width / 2, 0.05, P.LOOK.water);
  const S = P.SPRING, y = P.relief(S.x, S.z);
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(S.r, 18), S.x, y + 0.06, S.z, { pitch: -Math.PI / 2 }), P.LOOK.water, 0), { noCast: true });
  for (let i = 0; i < 9; i++) { // a ring of rim stones round the spring
    const a = (i / 9) * Math.PI * 2;
    kit.put('rocks', M.paint, K.paint(K.blob(S.x + Math.cos(a) * (S.r + 0.15), y + 0.08, S.z + Math.sin(a) * (S.r + 0.15), 0.28, 11 + i, { squash: 0.7 }), P.LOOK.rockShade, i % 3 - 1));
  }
}

function drawCistern(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.CISTERN, y = P.TERRACE_Y;
  kit.put('stone', M.paint, tone(new THREE.CylinderGeometry(C.r + 0.3, C.r + 0.35, 0.7, 28, 1, true).translate(C.x, y + 0.25, C.z), STONE, STONE));
  kit.put('stone', M.paint, tone(new THREE.RingGeometry(C.r, C.r + 0.3, 28).rotateX(-Math.PI / 2).translate(C.x, y + 0.6, C.z), PALE, PALE));
  kit.put('water', M.paint, K.paint(new THREE.CircleGeometry(C.r, 28).rotateX(-Math.PI / 2).translate(C.x, y + 0.4, C.z), P.LOOK.water, 0), { noCast: true });
}

/** The hall's carved front: a plain block of rock with a door niche, two posts and a lintel (a water store, never a tomb). */
function drawHall(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const H = P.HALL, y = P.TERRACE_Y, front = H.z + H.d / 2;
  const put = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ yy, /** @type {number} */ z, /** @type {number} */ hex) => kit.put('hall', M.paint, K.paint(new THREE.BoxGeometry(w, h, d).translate(x, yy, z), hex, 0));
  put(H.w, 3.4, H.d, H.x, y + 1.7, H.z, STONE);
  put(H.w + 0.5, 0.35, H.d + 0.5, H.x, y + 3.55, H.z, PALE);
  put(1.5, 2.4, 0.12, H.x, y + 1.2, front + 0.04, DARK);
  put(0.3, 2.5, 0.25, H.x - 0.95, y + 1.25, front + 0.1, PALE);
  put(0.3, 2.5, 0.25, H.x + 0.95, y + 1.25, front + 0.1, PALE);
  put(2.4, 0.3, 0.3, H.x, y + 2.6, front + 0.12, PALE);
}

/** The three echo pads (flat carved stones in the paving, where a later slice lights them) and the lamp niche on the terrace's east wall. */
function drawStonesAndLamp(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const y = P.TERRACE_Y;
  for (const e of P.ECHO_STONES) {
    kit.put('stone', M.paint, tone(new THREE.CylinderGeometry(0.6, 0.66, 0.1, 12).translate(e.x, y + 0.05, e.z), PALE, STONE));
    kit.put('stone', M.paint, tone(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12).translate(e.x, y + 0.06, e.z), 0x8a6a40, 0x8a6a40));
  }
  const m = wallFrame(1, 0, 25, y, P.LAMP_WALL.z);
  kit.put('hall', M.paint, K.paint(new THREE.BoxGeometry(1.5, 1.7, 0.12).translate(0, 1.5, 0.06).applyMatrix4(m), DARK, 0));
  kit.put('hall', M.paint, K.paint(new THREE.CylinderGeometry(0.4, 0.28, 0.3, 10).translate(0, 0.85, 0.35).applyMatrix4(m), PALE, 0));
}

function drawGreen(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const [i, r] of P.canyonRocks().entries()) {
    kit.put('rocks', M.paint, K.paint(K.blob(r.x, P.relief(r.x, r.z) + 0.2 * r.s, r.z, 0.55 * r.s, 60 + i, { squash: 0.75 }), r.colour, i % 3 - 1));
  }
  for (const [i, o] of P.oleanders().entries()) {
    const y = P.relief(o.x, o.z);
    kit.put('leaves', M.paint, K.paint(K.blob(o.x, y + 0.55 * o.s, o.z, 0.5 * o.s, 90 + i * 3), P.LOOK.green, 0)); // one bush, no wider than its plan collider (0.4 s)
    kit.put('leaves', M.paint, K.paint(K.blob(o.x + 0.1 * o.s, y + 1.05 * o.s, o.z - 0.05 * o.s, 0.38 * o.s, 91 + i * 3), P.LOOK.green, 1));
    for (let k = 0; k < 4; k++) kit.put('blossom', M.paint, K.paint(new THREE.IcosahedronGeometry(0.1 * o.s, 0).translate(o.x + (k - 1.5) * 0.28 * o.s, y + (0.95 + 0.08 * (k % 2)) * o.s, o.z + 0.1), 0xe79ab0, 0));
  }
}

export function drawProps(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  drawFacades(kit, M);
  drawWater(kit, M);
  drawCistern(kit, M);
  drawHall(kit, M);
  drawStonesAndLamp(kit, M);
  drawGreen(kit, M);
}
