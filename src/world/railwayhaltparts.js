// RAILWAY HALT: THE DRAWN BUILDINGS (slice 1). Painted one colour each and merged by bucket (hollowkit.js): the platforms and their ramps, the shelter, the office, the signal box with its veranda stair, the timetable
// board, the level crossing's barriers and lamps, the Far End bench and the standing train. No canvas, no Math.random: every number is railwayhaltplan.js's.
import * as THREE from 'three';
import { paint, place } from './hollowkit.js';
import * as P from './railwayhaltplan.js';

const L = P.LOOK;
const STONE = 0xb8b0a2, WHITE = 0xeee9dc, DARK = 0x2f2a28, GLASS = 0x8fb6c8, WOOD = 0x8b6a45, RED = 0xb8402c;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */

/** A box of w x h x d standing on y0 with its middle at (x, z). */
export function box(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, o = /** @type {{ yaw?: number, pitch?: number, roll?: number, jit?: number, noCast?: boolean }} */ ({})) {
  kit.put(key, M.paint, paint(place(new THREE.BoxGeometry(w, h, d), x, y0 + h / 2, z, { yaw: o.yaw, pitch: o.pitch, roll: o.roll }), hex, o.jit ?? 0), { noCast: o.noCast });
}
/** A gable roof: ridge along x, `w` long, `d` across, `h` high, eaves on y0. */
function gable(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.PI / 2);
  g.translate(x, y0, z);
  kit.put(key, M.paint, paint(g, hex, 0));
}
/** A ramp wedge from its low end (x0, z0) to its high end (x1, z1), `w` wide, rising `rise`. */
export function wedge(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ hex, /** @type {readonly number[]} */ r) {
  const [x0, z0, x1, z1, w, , rise] = r, len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, rise)]), { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.atan2(-(z1 - z0), x1 - x0));
  g.translate(x0, 0, z0);
  kit.put(key, M.paint, paint(g, hex, 0), { noCast: true });
}
const disc = (/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) =>
  kit.put(key, M.paint, paint(place(new THREE.CircleGeometry(r, 14), x, y, z, { yaw }), hex, 0), { noCast: true });
const cyl = (/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ len, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = /** @type {{ roll?: number, pitch?: number, sides?: number }} */ ({})) =>
  kit.put(key, M.paint, paint(place(new THREE.CylinderGeometry(r0, r1, len, o.sides ?? 8), x, y, z, { roll: o.roll, pitch: o.pitch }), hex, 0));

/** A bench `w` long, its back to `yaw` (0: facing +z). */
export function benchAt(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ z, w = 1.8, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (/** @type {number} */ dx, /** @type {number} */ dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  const seat = at(0, 0), back = at(0, -0.22);
  box(kit, M, 'wood', WOOD, seat[0], y0 + 0.42, seat[1], w, 0.07, 0.45, { yaw });
  box(kit, M, 'wood', WOOD, back[0], y0 + 0.6, back[1], w, 0.4, 0.06, { yaw });
  for (const dx of [-w / 2 + 0.15, w / 2 - 0.15]) { const p = at(dx, 0); box(kit, M, 'dark', DARK, p[0], y0, p[1], 0.08, 0.42, 0.38, { yaw }); }
}

/** The two platforms (their decks, a white edge line) and every ramp. */
export function drawPlatforms(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const [A, key] of /** @type {[{ minX: number, maxX: number, minZ: number, maxZ: number, y: number }, string][]} */ ([[P.PLATFORM, 'platform'], [P.FAR_END, 'platform']])) {
    box(kit, M, key, STONE, (A.minX + A.maxX) / 2, 0, (A.minZ + A.maxZ) / 2, A.maxX - A.minX, A.y, A.maxZ - A.minZ, { jit: 0.3, noCast: true });
    box(kit, M, 'line', WHITE, (A.minX + A.maxX) / 2, A.y, A.maxZ - 0.12, A.maxX - A.minX, 0.012, 0.14, { noCast: true }); // the white edge line on the track side
  }
  for (const r of P.RAMPS) wedge(kit, M, r === P.RAMPS[P.RAMPS.length - 1] ? 'stairwood' : 'ramp', r === P.RAMPS[P.RAMPS.length - 1] ? WOOD : STONE, r);
  benchAt(kit, M, P.FAR_END.minX + 5, P.FAR_END.y, P.FAR_END.minZ + 0.55, 1.8, Math.PI); // the Far End bench, looking at the line
  for (const x of [-14, 8]) { // two platform lamps
    box(kit, M, 'dark', DARK, x, P.PLATFORM.y, -3.3, 0.1, 2.6, 0.1);
    kit.put('lamp', M.paint, paint(place(new THREE.SphereGeometry(0.2, 8, 6), x, P.PLATFORM.y + 2.75, -3.3), 0xffe9a8, 0), { noCast: true });
  }
}

/** The timber shelter on the Halt platform, open to the track, with its bench. */
export function drawShelter(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.SHELTER, y0 = P.PLATFORM.y, z0 = S.z;
  for (const dx of [-S.w / 2, S.w / 2]) box(kit, M, 'wood', L.timber, S.x + dx, y0, z0, 0.18, 2.3, 0.18);
  box(kit, M, 'wood', L.timber, S.x, y0, -3.58, S.w, 2.3, 0.1); // the back wall, on the platform's north edge
  gable(kit, M, 'roof', L.roof, S.x, y0 + 2.3, z0 - 0.15, S.w + 0.7, S.d + 0.7, 0.7);
  benchAt(kit, M, S.x, y0, -3.3, 2.4, 0);
}

/** The stationmaster's office: brick walls over a timber band, a green gable roof, a door, two windows, a chimney. */
export function drawOffice(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const O = P.OFFICE, zs = O.z + O.d / 2;
  box(kit, M, 'brick', L.brick, O.x, 0, O.z, O.w, 2.5, O.d, { jit: 0.4 });
  box(kit, M, 'wood', L.timber, O.x, 0, O.z, O.w + 0.1, 0.45, O.d + 0.1);
  gable(kit, M, 'roof', L.roof, O.x, 2.5, O.z, O.w + 0.6, O.d + 0.6, 1.2);
  box(kit, M, 'dark', DARK, O.x - 0.9, 0, zs - 0.02, 0.9, 1.9, 0.06);
  for (const dx of [0.6, 1.4]) box(kit, M, 'glass', GLASS, O.x + dx, 1.0, zs - 0.02, 0.55, 0.7, 0.06);
  box(kit, M, 'brick', 0x8c4733, O.x + 1.2, 2.5, O.z - 0.5, 0.45, 1.6, 0.45);
}

/** The signal box: a brick base, a glazed cabin over it facing the line, its veranda and the stair's rails. */
export function drawSignalBox(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.SIGNAL_BOX, V = B.veranda, zs = B.z + B.d / 2, top = B.verandaY;
  box(kit, M, 'brick', L.brick, B.x, 0, B.z, B.w, top, B.d, { jit: 0.4 });
  box(kit, M, 'wood', L.timber, B.x, top, B.z, B.w + 0.2, 2.2, B.d + 0.2); // the cabin
  box(kit, M, 'glass', GLASS, B.x, top + 0.8, zs + 0.13, B.w - 0.6, 1.0, 0.06); // the window that looks down the line
  box(kit, M, 'dark', DARK, B.x + 2.3, top, zs + 0.13, 0.8, 1.7, 0.06); // the door
  gable(kit, M, 'roof', 0x6b5a50, B.x, top + 2.2, B.z, B.w + 0.9, B.d + 0.9, 0.9);
  box(kit, M, 'wood', WOOD, (V.minX + V.maxX) / 2, top - 0.12, V.z + 0.3, V.maxX - V.minX, 0.12, V.w + 0.6 - 0.9, { noCast: true }); // the veranda's boards, over the brick
  const rz = V.z + V.w / 2 + 0.05;
  box(kit, M, 'wood', WOOD, B.x, top + 0.9, rz, V.maxX - V.minX, 0.06, 0.06); // the veranda rail, on the south edge
  for (let x = V.minX; x <= V.maxX + 1e-6; x += 1.5) box(kit, M, 'wood', WOOD, x, top, rz, 0.07, 0.9, 0.07);
  const st = B.steps, run = st.fromX - st.toX; // the stair: six slats across the ramp and a rail on each side, rising with it
  for (let i = 1; i <= st.rises; i++) {
    const x = st.toX + run * (1 - (i - 0.5) / (st.rises)), y = top * ((i - 0.5) / st.rises);
    box(kit, M, 'wood', 0x6b4f30, x, y, st.z, 0.14, 0.05, st.w, { noCast: true });
  }
  for (const dz of [-st.w / 2, st.w / 2]) {
    for (let k = 0; k <= 6; k++) { const t = k / 6, x = st.fromX - run * t; box(kit, M, 'wood', WOOD, x, top * t, st.z + dz, 0.07, 0.9, 0.07); }
    kit.put('wood', M.paint, paint(place(new THREE.BoxGeometry(Math.hypot(run, top), 0.06, 0.06), (st.fromX + st.toX) / 2, top / 2 + 0.9, st.z + dz, { roll: Math.atan2(top, -run) }), WOOD, 0));
  }
}

/** The timetable board: two posts and a painted panel with three rows of clock faces and little pictures, on both sides (no digits). */
export function drawBoard(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z } = P.BOARD;
  for (const dx of [-1.5, 1.5]) box(kit, M, 'wood', L.timber, x + dx, 0, z, 0.14, 2.4, 0.14);
  box(kit, M, 'panel', 0x2f5d50, x, 1.0, z, 3.6, 1.7, 0.1);
  box(kit, M, 'wood', L.timber, x, 2.75, z, 3.8, 0.1, 0.2); // the little roof
  for (const side of [1, -1]) {
    for (let row = 0; row < 3; row++) {
      const y = 2.4 - row * 0.5;
      for (let col = 0; col < 2; col++) {
        const cx = x - 1.3 + col * 0.8;
        disc(kit, M, 'clock', 0xf4efe0, 0.19, cx, y, z + side * 0.06, side < 0 ? Math.PI : 0);
        disc(kit, M, 'hand', DARK, 0.04, cx, y, z + side * 0.065, side < 0 ? Math.PI : 0);
      }
      const px = x + 1.1, py = y;
      box(kit, M, 'picture', [0xe0a830, 0x6aa0c8, 0xc8553a][row], px, py - 0.16, z + side * 0.06, 0.55, 0.32, 0.03, { noCast: true }); // a picture card: sun, water, hen
    }
  }
}

/** The crossing: two striped barriers (raised, for slice 1) and the two lamps on their posts. */
export function drawCrossing(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const b of P.LEVEL_CROSSING.barriers) {
    box(kit, M, 'dark', DARK, b.x, 0, b.z, 0.3, 0.9, 0.3);
    for (let i = 0; i < 4; i++) box(kit, M, i % 2 ? 'white' : 'red', i % 2 ? WHITE : RED, b.x, 0.9 + i * 0.5, b.z, 0.1, 0.5, 0.1, { noCast: true }); // the arm, standing up
  }
  for (const l of P.LEVEL_CROSSING.lamps) {
    cyl(kit, M, 'dark', DARK, 0.05, 0.06, 2.2, l.x, 1.1, l.z, { sides: 6 });
    box(kit, M, 'dark', DARK, l.x, 2.1, l.z, 0.45, 0.2, 0.15);
    for (const dx of [-0.11, 0.11]) kit.put('lamp', M.paint, paint(place(new THREE.SphereGeometry(0.07, 6, 4), l.x + dx, 2.2, l.z + 0.08), 0xe86a4a, 0), { noCast: true });
  }
}

/** The little train, standing at the Halt: the engine at the east end, three yellow coaches behind it. A made-up engine, no number. */
export function drawTrain(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = P.STOPPED_TRAIN, z = T.z, wheel = (/** @type {number} */ x, /** @type {number} */ dz, r = 0.38) => cyl(kit, M, 'wheel', DARK, r, r, 0.12, x, r, z + dz, { pitch: Math.PI / 2, sides: 10 });
  const ex = T.maxX - 1.9; // the engine: boiler, cab, chimney, dome, bunker and six wheels
  cyl(kit, M, 'engine', L.engine, 0.72, 0.72, 2.8, ex + 0.5, 1.45, z, { roll: Math.PI / 2, sides: 12 });
  box(kit, M, 'engine', L.engine, ex - 1.2, 0.5, z, 1.3, 2.2, 2.0);
  box(kit, M, 'roof', 0x30443a, ex - 1.2, 2.7, z, 1.6, 0.12, 2.3);
  cyl(kit, M, 'dark', DARK, 0.2, 0.3, 0.9, ex + 1.5, 2.4, z, { sides: 8 });
  cyl(kit, M, 'brass', 0xc9a24a, 0.28, 0.28, 0.4, ex + 0.2, 2.25, z, { sides: 8 });
  box(kit, M, 'dark', DARK, ex + 0.2, 0.3, z, 3.9, 0.25, 1.9);
  for (const dx of [-1.2, 0.2, 1.4]) { wheel(ex + dx, -1.0, 0.45); wheel(ex + dx, 1.0, 0.45); }
  for (let c = 0; c < T.cars - 1; c++) { // three coaches
    const cx = ex - 3.7 - c * 3.5;
    box(kit, M, 'coach', L.coach, cx, 0.55, z, 3.3, 1.9, 2.2);
    box(kit, M, 'roof', 0x4d4a46, cx, 2.45, z, 3.4, 0.14, 2.3);
    box(kit, M, 'dark', DARK, cx, 0.3, z, 3.3, 0.25, 2.0);
    for (const s of [-1, 1]) {
      for (const dx of [-1.0, 0, 1.0]) box(kit, M, 'glass', GLASS, cx + dx, 1.5, z + s * 1.11, 0.7, 0.7, 0.04);
      box(kit, M, 'dark', DARK, cx + 1.3, 0.6, z + s * 1.11, 0.5, 1.5, 0.04); // the door, open later
    }
    for (const dx of [-1.1, 1.1]) { wheel(cx + dx, -0.95); wheel(cx + dx, 0.95); }
  }
}
