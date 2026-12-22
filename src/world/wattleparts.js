// WATTLE CREEK: THE DRAWN PIECES (slice 1). Leaning Rock and its boulders, the ghost gums and the blue gums, the fallen log, the Station corner (homestead, windmill, tank, trough, drum letter box),
// the tussocks, the termite mounds, the shrubs and the leaf litter. Painted one colour each and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is wattleplan.js's.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import { box } from './wattleland.js';
import * as P from './wattleplan.js';

/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: import('three').Material }} Mats */
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
const ROCK = [0xb86a45, 0xa65a3c, 0x93503a, 0xc27c52]; // the bluff's bands, low to high: red-brown, warmer at the top where the light is

/** Leaning Rock: one craggy, cracked, tilted bucket (its top sheared to the east, so it leans), banded in colour by height, with a dark cleft in its south face and a shaded hollow at the foot. */
export function drawRock(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.LEANING_ROCK;
  const SEG = 32, CLEFT = Math.PI / 2 + 3 * ((Math.PI * 2) / SEG); // the cleft: one column of the bucket, in the south face a little west of centre
  const g = new THREE.CylinderGeometry(0.62, 1, R.h, SEG, 9, true).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), dark = new THREE.Color(0x2e1d18);
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / R.h + 0.5; // 0 foot .. 1 top
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const da = Math.abs(Math.atan2(Math.sin(a - CLEFT), Math.cos(a - CLEFT)));
    const crack = Math.max(0, 1 - da / 0.21) * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.04) / 0.86))); // 0..1: deepest mid-way up, closed at the foot and the top
    const k = (1 + 0.2 * (hash01(Math.round(a * 9), Math.round(t * 6), 21) - 0.5) + 0.12 * Math.sin(a * 3 + t * 5)) * (1 - 0.32 * crack); // crags: the radius wobbles round and up, and the cleft is cut in
    const x = pos.getX(i) * k * (R.w / 2 - 1.2), z = pos.getZ(i) * k * (R.d / 2 - 0.8); // the crags stay inside the collider wall (its circles stand at w/2 + 0.4)
    pos.setXYZ(i, x + t * t * 4.5, pos.getY(i) + R.h / 2, z); // the lean: the top shears 4.5 m east
    c.setHex(ROCK[Math.min(ROCK.length - 1, Math.floor(t * ROCK.length + 0.5 * hash01(Math.round(a * 5), Math.round(t * 9), 22)))]);
    c.offsetHSL(0, 0, (hash01(Math.round(a * 7), Math.round(t * 14), 23) - 0.5) * 0.08);
    c.lerp(dark, Math.min(1, crack * 1.3)); // the shaded hollow you can see into
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  g.translate(R.x, 0, R.z);
  g.computeVertexNormals();
  kit.put('rock', M.paint, g);
  const top = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2); // the flat top (never climbed: a cap, so the bucket is closed)
  kit.put('rock', M.paint, paint(place(top, R.x + 4.5, R.h + 0.02, R.z, { sx: R.w * 0.31, sz: R.d * 0.31 }), 0xc27c52));
  for (const b of P.boulderRing()) kit.put('rock', M.paint, paint(blob(b.x, 0.35 * b.s, b.z, 0.9 * b.s, 41), ROCK[1], hash01(b.x, b.z, 10) - 0.5)); // the ring of boulders
  kit.put('rock', M.paint, paint(blob(P.LOW_BOULDER.x, 0.45, P.LOW_BOULDER.z, 1.0, 47, { squash: 0.7 }), ROCK[3])); // the low boulder to sit on (a collider of its own: wattleplan.js)
}

/** A gum: a pale, slightly leaning trunk with two limbs and three crown masses. `s` is the size; the ghost gums are white-trunked and small-crowned, the blue gums tall with grey-green crowns. */
function gum(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {boolean} */ tall) {
  const trunk = tall ? 0xc9c4b6 : P.LOOK.gum, th = (tall ? 4.4 : 2.9) * t.s, lean = (hash01(t.x, t.z, 11) - 0.5) * 0.14;
  kit.put('trunk', M.paint, paint(place(cyl(0.16 * t.s, 0.3 * t.s, th, 7), t.x, th / 2, t.z, { roll: lean }), trunk, hash01(t.x, t.z, 12) - 0.5));
  for (const side of [-1, 1]) kit.put('trunk', M.paint, paint(place(cyl(0.07 * t.s, 0.14 * t.s, 1.6 * t.s, 5), t.x + side * 0.45 * t.s, th - 0.2 * t.s, t.z, { roll: -side * 0.7 + lean }), trunk));
  const r = (tall ? 1.7 : 1.15) * t.s;
  [[0, th + 0.5 * t.s, 0, 1], [0.95, th - 0.1 * t.s, 0.3, 0.72], [-0.9, th, -0.4, 0.78]].forEach(([dx, dy, dz, k], i) => {
    kit.put('crown', M.paint, paint(blob(t.x + dx * t.s, dy, t.z + dz * t.s, r * k, 51 + i, { detail: 1, squash: 0.62 }), t.colour, (i - 1) * 0.5));
  });
}

/** The simple gums (wattlegums.js draws the real ones; these are the LITE tier's). */
export function drawOldGums(/** @type {Kit} */ kit, /** @type {Mats} */ M) { for (const t of P.ghostGums()) gum(kit, M, t, false); for (const t of P.groveGums()) gum(kit, M, t, true); }

/** The fallen log and the leaf litter (and, unless `gums` is false, the simple gums). */
export function drawTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M, gums = true) {
  if (gums) drawOldGums(kit, M);
  const G = P.GROVE;
  kit.put('log', M.paint, paint(place(cyl(0.38, 0.42, 2.1, 8), G.x + 3, 0.4, G.z + 3, { roll: Math.PI / 2, yaw: 0.5 }), 0x6e5440)); // 2.1 m long: inside the plan's collider circle (r 1.2) for it
  kit.put('log', M.paint, paint(place(cyl(0.3, 0.3, 0.05, 8), G.x + 3 + 1.05 * Math.cos(0.5), 0.4, G.z + 3 - 1.05 * Math.sin(0.5), { roll: Math.PI / 2, yaw: 0.5 }), 0x8a6a4e), { noCast: true });
  for (const l of P.leafLitter()) kit.put('litter', M.paint, paint(place(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), l.x, 0.018, l.z, { sx: l.s * 2.2, sz: l.s * 1.5 }), 0x8f6a3e, hash01(l.x, l.z, 13) - 0.5), { noCast: true });
}

/** The grey-green tussocks (two crossed quads of blades), the termite mounds (tapered red-earth towers) and the dry shrubs. */
export function drawScatter(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of P.tussocks()) {
    for (let i = 0; i < 3; i++) { // three leaning spikes of blades, a clump
      const a = hash01(t.x, t.z, 14) * 6.28 + i * 2.1, h = (0.8 + 0.3 * i) * t.s * 1.5;
      kit.put('tussock', M.paint, paint(place(new THREE.ConeGeometry(0.2 * t.s * 1.6, h, 4, 1, true).translate(0, h / 2, 0), t.x + Math.cos(a) * 0.12, 0, t.z + Math.sin(a) * 0.12, { roll: Math.cos(a) * 0.35, pitch: Math.sin(a) * 0.35 }), t.colour, hash01(t.x, t.z, 15) - 0.5 + i * 0.3), { noCast: true });
    }
  }
  for (const m of P.mounds()) {
    kit.put('mound', M.paint, paint(place(cyl(0.22 * m.s, 0.55 * m.s, 1.5 * m.s, 7), m.x, 0.75 * m.s, m.z, { roll: (hash01(m.x, m.z, 16) - 0.5) * 0.12 }), m.colour, hash01(m.x, m.z, 17) - 0.5));
    kit.put('mound', M.paint, paint(blob(m.x, 1.5 * m.s, m.z, 0.28 * m.s, 61, { detail: 0, squash: 1 }), m.colour));
  }
  for (const s of P.shrubs()) kit.put('shrub', M.paint, paint(blob(s.x, 0.4 * s.s * 1.6, s.z, 0.7 * s.s * 1.6, 71, { detail: 1, squash: 0.7 }), s.colour, hash01(s.x, s.z, 18) - 0.5));
}

/** The Station corner: the tin-roofed homestead with its veranda on the west side (no door), the windmill, the round water tank, the trough and the drum letter box on its post. */
export function drawStation(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.STATION, hx = S.x + 4, hz = S.z - 4;
  kit.put('wall', M.paint, paint(place(box(3.8, 2.4, 3.2), hx, 1.2, hz), 0xe3d3b0));
  const roof = new THREE.BufferGeometry(); // a gable roof of tin along x
  const w = 4.5, d = 3.9, y0 = 2.4, y1 = 3.4, x0 = -w / 2, x1 = w / 2, zf = -d / 2, zb = d / 2;
  const v = [[x0, y0, zf], [x1, y0, zf], [x1, y1, 0], [x0, y1, 0], [x0, y0, zb], [x1, y0, zb]];
  const tri = [[0, 1, 2], [0, 2, 3], [4, 3, 2], [4, 2, 5], [0, 3, 4], [1, 5, 2]];
  roof.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((t) => t.flatMap((i) => [v[i][0] + hx, v[i][1], v[i][2] + hz])), 3));
  roof.computeVertexNormals();
  kit.put('tin', M.paint, paint(roof, 0xb8bcb8));
  kit.put('tin', M.paint, paint(place(box(1.6, 0.08, 4.2), hx - 3.0, 2.25, hz, { roll: 0.16 }), 0xa9aeaa)); // the veranda's lean-to roof, on the west
  for (const dz of [-1.7, 0, 1.7]) kit.put('wall', M.paint, paint(place(box(0.14, 2.3, 0.14), hx - 3.7, 1.15, hz + dz), 0x6e5440, 0.2));
  kit.put('wall', M.paint, paint(place(box(0.5, 1.0, 0.5), hx + 0.4, 3.4, hz - 0.3), 0x8a6a58)); // the chimney
  for (const dz of [-0.9, 0.9]) kit.put('dark', M.paint, paint(place(box(0.06, 0.9, 0.7), hx - 1.93, 1.4, hz + dz), 0x3d4a52), { noCast: true }); // windows on the veranda side (no door)
  // the windmill: a four-legged lattice tower, a head and a four-vane wheel (it turns in a later slice)
  const wx = S.x - 6, wz = S.z - 4;
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) kit.put('tower', M.paint, paint(place(cyl(0.05, 0.07, 8, 4), wx + a * 0.45, 4, wz + b * 0.45, { roll: -a * 0.05, pitch: b * 0.05 }), 0x8a8e8c));
  for (const y of [2, 4, 6]) kit.put('tower', M.paint, paint(place(box(1 - y * 0.06, 0.05, 1 - y * 0.06), wx, y, wz), 0x8a8e8c), { noCast: true });
  kit.put('tower', M.paint, paint(place(box(0.35, 0.35, 1.0), wx, 8.1, wz + 0.2), 0x6a6e6c));
  kit.put('tower', M.paint, paint(place(box(0.06, 0.4, 1.5), wx, 8.1, wz + 1.1), 0xb8bcb8), { noCast: true }); // the tail vane
  for (let k = 0; k < 4; k++) kit.put('tower', M.paint, paint(place(box(0.5, 1.5, 0.04).translate(0, 1.0, 0), wx, 8.1, wz - 0.4, { roll: (k * Math.PI) / 2 + 0.4 }), 0xcfd2cc), { noCast: true });
  // the tank, the trough and the drum letter box
  kit.put('tin', M.paint, paint(place(cyl(1.4, 1.4, 2.5, 14), S.x - 10, 1.25, S.z + 2), 0x9aa6a2));
  kit.put('tin', M.paint, paint(place(cyl(1.5, 1.4, 0.2, 14), S.x - 10, 2.55, S.z + 2), 0x7d8884));
  kit.put('wall', M.paint, paint(place(box(2.4, 0.55, 0.8), S.x + 2, 0.28, S.z + 8), 0x7d8884));
  kit.put('water', M.paint, paint(place(box(2.2, 0.04, 0.6), S.x + 2, 0.5, S.z + 8), P.LOOK.water), { noCast: true });
  kit.put('wall', M.paint, paint(place(box(0.14, 1.3, 0.14), S.x + 8, 0.65, S.z + 6), 0x6e5440));
  kit.put('tin', M.paint, paint(place(cyl(0.3, 0.3, 0.7, 10), S.x + 8, 1.5, S.z + 6, { roll: Math.PI / 2 }), 0xb5603c)); // the old drum, no brand
}
