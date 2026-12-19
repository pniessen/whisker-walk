// ROCK CANYON: THE CARVED PIECES (slice 1). The twelve facades (flat modules lying on the leaning wall, painted in vertex colour: columns, a lintel and a door niche), the lamp
// wall, the cistern, the hall and the three echo stones. All decoration or solid block; none is ever walked on. Made-up sandstone fronts: no real place, no tomb, no copy of a real
// facade. Every number is canyonplan.js's; the jitter is hash01 of a piece's own place.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { box } from './canyonparts.js';
import * as P from './canyonplan.js';

const L = P.CANYON_LOOK;
const FACADE_LIFT = 0.75; // along the slope: 0.69 m of height
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {import('./canyonparts.js').Mats} Mats */

/** The frame of a module lying on the wall at (x, z) at height y, where the floor lies in direction (fx, fz): u across the wall, v up the slope, w out of the wall toward the floor. Right-handed (u = v x w). `lift` slides the module up the slope: a facade's foot stands 0.65 m over the sand (a plain plinth of rock), so no piece of it is ever one the cat could stand in (test/solidprops.test.js). */
function wallFrame(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ fx, /** @type {number} */ fz, y = 0, lift = 0) {
  const k = Math.hypot(1, P.WALL_SLOPE);
  const v = new THREE.Vector3(-fx, P.WALL_SLOPE, -fz).divideScalar(k); // up and away from the floor
  const w = new THREE.Vector3(fx * P.WALL_SLOPE, 1, fz * P.WALL_SLOPE).divideScalar(k); // out of the rock, up a little
  const u = new THREE.Vector3().crossVectors(v, w);
  return new THREE.Matrix4().makeBasis(u, v, w).setPosition(x + 0.05 * w.x + lift * v.x, y + 0.05 * w.y + lift * v.y, z + 0.05 * w.z + lift * v.z);
}
/** A box of (a, b, c) at local (u, v, w) in the frame. */
const part = (/** @type {THREE.Matrix4} */ F, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w) => box(a, b, c).translate(u, v, w).applyMatrix4(F);

/** One facade module on its wall: a backing slab, four columns, a lintel and a door niche. About 100 triangles. */
function facade(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ fx, /** @type {number} */ fz, /** @type {number} */ salt) {
  const F = wallFrame(x, z, fx, fz, 0, FACADE_LIFT), W = P.FACADE_W, H = 3.6, j = hash01(x, z, salt) - 0.5;
  kit.put('face', M.paint, paint(part(F, W, H, 0.16, 0, H / 2 + 0.3, 0), L.rockLight, j));
  for (const cx of [-2.0, -0.75, 0.75, 2.0]) kit.put('column', M.paint, paint(part(F, 0.34, H - 0.9, 0.3, cx, (H - 0.9) / 2 + 0.3, 0.2), L.rockLight, 0.5 + j));
  kit.put('lintel', M.paint, paint(part(F, W, 0.5, 0.42, 0, H - 0.25 + 0.3, 0.14), L.rockLight, 0.2 + j));
  kit.put('cornice', M.paint, paint(part(F, W + 0.3, 0.2, 0.55, 0, H + 0.2, 0.12), L.rock, j));
  kit.put('niche', M.paint, paint(part(F, 1.2, 2.1, 0.1, 0, 1.35, 0.1), L.dark, j)); // the door niche: a dark recess, never a door
}
export function drawFacades(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.FACADES.forEach((f, i) => facade(kit, M, f.x, f.z, 0, f.row === 'A' ? 1 : -1, 100 + i));
}

/** The lamp wall on the terrace's east wall: a taller panel with a lamp bowl in a niche and two small niches, unlit (the story lights it, a later slice). */
export function drawLampWall(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const F = wallFrame(P.TERRACE.maxX, P.LAMP_WALL.z, -1, 0, P.TERRACE_Y);
  kit.put('face', M.paint, paint(part(F, 4.2, 3.2, 0.16, 0, 1.9, 0), L.rockLight));
  kit.put('niche', M.paint, paint(part(F, 0.9, 1.1, 0.1, 0, 1.5, 0.1), L.dark));
  for (const u of [-1.4, 1.4]) kit.put('niche', M.paint, paint(part(F, 0.5, 0.7, 0.1, u, 1.6, 0.1), L.dark));
  kit.put('lamp', M.paint, paint(part(F, 0.5, 0.25, 0.4, 0, 0.98, 0.25), L.jar)); // the bowl, cold
  kit.put('cornice', M.paint, paint(part(F, 4.5, 0.2, 0.5, 0, 3.6, 0.12), L.rock));
}

/** The round cistern on the terrace: a ring of stone (solid, the plan's collider is its rim) round still water. */
export function drawCistern(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.CISTERN, y = P.TERRACE_Y;
  const ring = new THREE.LatheGeometry([new THREE.Vector2(2.3, 0), new THREE.Vector2(3.2, 0), new THREE.Vector2(3.2, 0.85), new THREE.Vector2(3.0, 0.95), new THREE.Vector2(2.5, 0.95), new THREE.Vector2(2.3, 0.8)], 22);
  kit.put('cistern', M.paint, paint(ring.translate(C.x, y, C.z), L.rockLight, 0.3));
  kit.put('water', M.paint, paint(new THREE.CircleGeometry(2.4, 20).rotateX(-Math.PI / 2).translate(C.x, y + 0.55, C.z), L.pool), { noCast: true });
}

/** The hall: a plain block with a door niche in its south face (a water store, never a tomb), a lintel and two jars at its door. */
export function drawHall(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const H = P.HALL, y = P.TERRACE_Y, h = 2.9, front = H.z + H.d / 2;
  kit.put('hall', M.paint, paint(place(box(H.w, h, H.d), H.x, y + h / 2, H.z), L.rockLight, 0.1));
  kit.put('hall', M.paint, paint(place(box(H.w + 0.3, 0.3, H.d + 0.3), H.x, y + h + 0.1, H.z), L.rock));
  kit.put('niche', M.paint, paint(place(box(1.4, 2.1, 0.12), H.x, y + 1.05, front + 0.01), L.dark));
  kit.put('lintel', M.paint, paint(place(box(2.0, 0.3, 0.3), H.x, y + 2.25, front + 0.1), L.rock));
  for (const dx of [-1.2, 1.2]) {
    kit.put('jar', M.paint, paint(place(new THREE.SphereGeometry(0.3, 8, 6), H.x + dx, y + 0.33, front + 0.45, { sy: 1.15 }), L.jar, dx));
    kit.put('jar', M.paint, paint(place(new THREE.CylinderGeometry(0.14, 0.2, 0.16, 8), H.x + dx, y + 0.72, front + 0.45), L.jar, dx));
  }
}

/** The three echo stones: low carved discs in the terrace, a ring round a dark centre (they glow in a later slice; the cat walks over them). */
export function drawEchoStones(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const e of P.ECHO_STONES) {
    kit.put('stone', M.paint, paint(new THREE.CylinderGeometry(0.75, 0.8, 0.06, 14).translate(e.x, P.TERRACE_Y + 0.03, e.z), L.rockLight, 0.4), { noCast: true });
    kit.put('niche', M.paint, paint(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 12).translate(e.x, P.TERRACE_Y + 0.035, e.z), L.dark, 0.2), { noCast: true });
  }
}
