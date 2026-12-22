// WATTLE CREEK: THE DRAWN PIECES (slice 1). Leaning Rock and its boulders, the ghost gums and the blue gums, the fallen log, the Station corner (homestead, windmill, tank, trough, drum letter box),
// the tussocks, the termite mounds, the shrubs and the leaf litter. Painted one colour each and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is wattleplan.js's.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import { box } from './wattleland.js';
import * as P from './wattleplan.js';
import { bluffGeo, boulderGeo, moundGeo, trunkGeo, boardWall, tinRoof, ribbedTank } from './wattlebark.js';

/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: import('three').Material }} Mats */
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
const ROCK = [0xb86a45, 0xa65a3c, 0x93503a, 0xc27c52]; // the bluff's bands, low to high: red-brown, warmer at the top where the light is

/** Leaning Rock: one craggy, cracked, tilted bucket (its top sheared to the east, so it leans), banded in colour by height, with a dark cleft in its south face and a shaded hollow at the foot. */
export function drawRock(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.LEANING_ROCK;
  kit.put('rock', M.paint, bluffGeo(R)); // nine layers of stone with their lips, ledges, joints, varnish streaks, lichen and moss (wattlebark.js); the cleft is cut into its south face
  for (const b of P.boulderRing()) kit.put('rock', M.paint, boulderGeo(b.x, b.z, b.s, 41)); // the ring of boulders, the bluff's stone in two layers
  kit.put('rock', M.paint, boulderGeo(P.LOW_BOULDER.x, P.LOW_BOULDER.z, 1.0, 47, 0.7)); // the low boulder to sit on (a collider of its own: wattleplan.js)
}

/** A gum: a pale, slightly leaning trunk with two limbs and three crown masses. `s` is the size; the ghost gums are white-trunked and small-crowned, the blue gums tall with grey-green crowns. */
function gum(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {boolean} */ tall) {
  const trunk = tall ? 0xc9c4b6 : P.LOOK.gum, th = (tall ? 4.4 : 2.9) * t.s, lean = (hash01(t.x, t.z, 11) - 0.5) * 0.14;
  kit.put('trunk', M.paint, trunkGeo(t, tall)); // the flared, ridged, mottled trunk (wattlebark.js)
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
  kit.put('log', M.paint, place(trunkGeo({ x: 0, z: 0, s: 1, colour: 0 }, false, { log: true }).rotateZ(Math.PI / 2), G.x + 3, 0.4, G.z + 3, { yaw: 0.5 })); // 2.1 m long: inside the plan's collider circle (r 1.2) for it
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
    kit.put('mound', M.paint, moundGeo(m)); // fluted, two shelves and a blunt top
  }
  for (const s of P.shrubs()) kit.put('shrub', M.paint, paint(blob(s.x, 0.4 * s.s * 1.6, s.z, 0.7 * s.s * 1.6, 71, { detail: 1, squash: 0.7 }), s.colour, hash01(s.x, s.z, 18) - 0.5));
}

/** The Station corner: the tin-roofed homestead with its veranda on the west side (no door), the windmill, the round water tank, the trough and the drum letter box on its post. */
export function drawStation(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.STATION, hx = S.x + 4, hz = S.z - 4;
  kit.put('wall', M.paint, paint(place(box(3.8, 2.4, 3.2), hx, 1.2, hz), 0xd9c8a4)); // the plain core behind the boards
  kit.put('wall', M.paint, boardWall(hx, hz, 3.8, 2.4, 3.2)); // overlapping weatherboards, red dust splashed up them (wattlebark.js)
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.put('wall', M.paint, paint(place(box(0.16, 2.4, 0.16), hx + cx * 1.9, 1.2, hz + cz * 1.6), 0xc9b992)); // the corner boards
  const w = 4.5, d = 3.9, y0 = 2.4, y1 = 3.4; // a gable roof of corrugated tin along x (wattlebark.js): two ribbed sheets, the gable ends plain
  kit.put('tin', M.paint, tinRoof([hx - w / 2, y0, hz - d / 2], [hx + w / 2, y0, hz - d / 2], [hx - w / 2, y1, hz], [hx + w / 2, y1, hz], 10, 3));
  kit.put('tin', M.paint, tinRoof([hx + w / 2, y0, hz + d / 2], [hx - w / 2, y0, hz + d / 2], [hx + w / 2, y1, hz], [hx - w / 2, y1, hz], 10, 5));
  for (const sx of [-1, 1]) kit.put('tin', M.paint, paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sx > 0 ? [hx + w / 2, y0, hz - d / 2, hx + w / 2, y1, hz, hx + w / 2, y0, hz + d / 2] : [hx - w / 2, y0, hz + d / 2, hx - w / 2, y1, hz, hx - w / 2, y0, hz - d / 2], 3)), 0xb8bcb8));
  kit.put('tin', M.paint, tinRoof([hx - 3.8, 2.4, hz - 2.1], [hx - 3.8, 2.4, hz + 2.1], [hx - 2.2, 2.52, hz - 2.1], [hx - 2.2, 2.52, hz + 2.1], 8, 9)); // the veranda's lean-to roof, on the west
  kit.put('tin', M.paint, paint(place(box(1.6, 0.06, 4.2), hx - 3.0, 2.39, hz, { roll: 0.075 }), 0x8f9490)); // its edge and underside
  for (const dz of [-1.7, 0, 1.7]) kit.put('wall', M.paint, paint(place(box(0.14, 2.3, 0.14), hx - 3.7, 1.15, hz + dz), 0x6e5440, 0.2));
  kit.put('wall', M.paint, paint(place(box(0.5, 1.0, 0.5), hx + 0.4, 3.4, hz - 0.3), 0x8a6a58)); // the chimney
  for (const dz of [-0.9, 0.9]) kit.put('dark', M.paint, paint(place(box(0.12, 0.9, 0.7), hx - 1.96, 1.4, hz + dz), 0x3d4a52), { noCast: true }); // windows on the veranda side (no door)
  // the windmill: a four-legged lattice tower, a head and a four-vane wheel (it turns in a later slice)
  const wx = S.x - 6, wz = S.z - 4;
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) kit.put('tower', M.paint, paint(place(cyl(0.05, 0.07, 8, 4), wx + a * 0.45, 4, wz + b * 0.45, { roll: -a * 0.05, pitch: b * 0.05 }), 0x8a8e8c));
  for (const y of [2, 4, 6]) kit.put('tower', M.paint, paint(place(box(1 - y * 0.06, 0.05, 1 - y * 0.06), wx, y, wz), 0x8a8e8c), { noCast: true });
  kit.put('tower', M.paint, paint(place(box(0.35, 0.35, 1.0), wx, 8.1, wz + 0.2), 0x6a6e6c));
  kit.put('tower', M.paint, paint(place(box(0.06, 0.4, 1.5), wx, 8.1, wz + 1.1), 0xb8bcb8), { noCast: true }); // the tail vane
  for (let k = 0; k < 4; k++) kit.put('tower', M.paint, paint(place(box(0.5, 1.5, 0.04).translate(0, 1.0, 0), wx, 8.1, wz - 0.4, { roll: (k * Math.PI) / 2 + 0.4 }), 0xcfd2cc), { noCast: true });
  // the tank, the trough and the drum letter box
  kit.put('tin', M.paint, ribbedTank(S.x - 10, S.z + 2, 1.4, 2.5)); // ribbed sheet, rusty at the rim and the foot (wattlebark.js)
  kit.put('tin', M.paint, paint(place(cyl(1.5, 1.4, 0.2, 14), S.x - 10, 2.55, S.z + 2), 0x7d8884));
  kit.put('wall', M.paint, paint(place(box(2.4, 0.55, 0.8), S.x + 2, 0.28, S.z + 8), 0x7d8884));
  kit.put('water', M.paint, paint(place(box(2.2, 0.04, 0.6), S.x + 2, 0.5, S.z + 8), P.LOOK.water), { noCast: true });
  kit.put('wall', M.paint, paint(place(box(0.14, 1.3, 0.14), S.x + 8, 0.65, S.z + 6), 0x6e5440));
  kit.put('tin', M.paint, paint(place(cyl(0.3, 0.3, 0.7, 10), S.x + 8, 1.5, S.z + 6, { roll: Math.PI / 2 }), 0xb5603c)); // the old drum, no brand
}
