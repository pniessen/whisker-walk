// Canal Lock: the things that stand about the lock (slice 1, nothing alive): the narrowboats, the lock-keeper's cottage and its garden, the boatyard and its shed, the benches, the pollard willows, the reeds, the hawthorn hedge and the
// ditch at the four edges, and the far fields and the church tower painted on the horizon. Positions are canallockplan.js's (the willows and reeds are its seeded scatters); heights are the ground's own.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { box, flat } from './canallockkit.js';
import { hash01 } from './hashmath.js';
import { isCrowned } from './canallockplants.js'; // the willows the nature kit crowns (on this quality) lose their old crown (canallockplants.js)
import { isReeded } from './canallockwind.js';

/** @typedef {import('./canallockkit.js').Mats} Mats */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
const B = P.CANALLOCK_BOUNDS;
const WOOD = 0x7a5a3a, WOOD_DARK = 0x5a3f28, CREAM = 0xe6dcbf;

/** A narrowboat afloat at (x, z) along x: hull, cabin, roof, chimney, windows, a stripe and a tiller. */
function narrowboat(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ hull, /** @type {number} */ roof, /** @type {number} */ trim) {
  box(kit, M, 'boat', x, y - 0.25, z, len, 0.85, 1.9, hull, 0.1);
  box(kit, M, 'boat', x + len / 2 + 0.35, y - 0.25, z, 0.9, 0.85, 1.3, hull, 0.1, 0); // the bow
  box(kit, M, 'boat', x, y + 0.45, z, len, 0.1, 2.0, trim, 0.1); // the gunwale
  const cab = len * 0.62, cx = x - len * 0.12;
  box(kit, M, 'boat', cx, y + 0.5, z, cab, 0.95, 1.7, trim, 0.1);
  box(kit, M, 'roof', cx, y + 1.45, z, cab + 0.2, 0.12, 1.9, roof, 0.1);
  box(kit, M, 'dark', cx + cab * 0.3, y + 1.55, z + 0.3, 0.22, 0.7, 0.22, 0x2a2a2a, 0); // the chimney
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(kit, M, 'dark', cx - cab / 2 + 0.8 + i * (cab - 1.6) / 3, y + 0.85, z + s * 0.86, 0.6, 0.38, 0.04, 0x2c3a40, 0);
  box(kit, M, 'wood', x - len / 2 - 0.1, y + 0.45, z, 0.1, 0.9, 0.1, WOOD, 0, 0, { roll: 0.2 }); // the tiller
}

function drawBoats(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  narrowboat(kit, M, P.WREN.x, P.WREN.z, 0.04, 10, 0x2f5d62, P.LOOK.crank, CREAM); // Wren: teal with a red roof
  narrowboat(kit, M, 44, -3.4, P.POUNDS.upper.waterY + 0.04, 9, 0x3b4f7a, 0x5b6a4a, 0xd6d0b8); // a blue-and-green boat at the boatyard's moorings
  for (const [x, z, y] of [[-39.5, 2.55, 0], [-31, 2.55, 0], [39, 2.55, P.POUNDS.upper.waterY], [47, 2.55, P.POUNDS.upper.waterY]]) { // bollards on the bank, a rope to the boat
    box(kit, M, 'dark', x, y, z, 0.22, 0.4, 0.22, 0x2a2a2a, 0);
    box(kit, M, 'rope', x, y + 0.5, z - 2.4, 0.04, 0.04, 4.6, 0xb8a47a, 0, 0, { noCast: true });
  }
}

/** The lock-keeper's cottage (9 x 6 m, brick, a slate roof), its garden path, beds and bench. */
function drawCottage(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.COTTAGE, y = gy(C.x, C.z), wallH = 2.7;
  box(kit, M, 'brick', C.x, y, C.z, C.w, wallH, C.d, 0xa8604a, 0.2);
  const roofW = C.d + 1.4, roofH = 2.3;
  kit.put('slate', M.paint, K.paint(K.place(new THREE.CylinderGeometry(1, 1, C.w + 0.8, 3), C.x, y + wallH + roofH / 3, C.z, { sx: roofW / 1.732, sy: 1, sz: roofH / 1.5, roll: Math.PI / 2, pitch: -Math.PI / 2 }), 0x5f6b78, 0.2));
  box(kit, M, 'brick', C.x + 2.6, y + wallH, C.z, 0.8, 2.6, 0.8, 0x8c4a38, 0.2); // the chimney
  const fz = C.z - C.d / 2 - 0.05; // the garden side faces north (the path comes from the towpath)
  box(kit, M, 'door', C.x, y, fz, 1.0, 2.0, 0.1, 0x3b5a4a, 0);
  box(kit, M, 'white', C.x, y + 2.0, fz, 1.2, 0.1, 0.12, CREAM, 0);
  for (const dx of [-2.8, 2.8]) { box(kit, M, 'dark', C.x + dx, y + 1.0, fz, 1.0, 1.0, 0.08, 0x2c3a40, 0); box(kit, M, 'white', C.x + dx, y + 0.95, fz - 0.01, 1.2, 0.08, 0.1, CREAM, 0); }
  for (const dx of [-2.8, 0, 2.8]) box(kit, M, 'dark', C.x + dx, y + 1.0, C.z + C.d / 2 + 0.05, 0.9, 1.0, 0.08, 0x2c3a40, 0);
  // the garden: two soil beds with flowers beside the path, a stone edging, the bench
  for (const [bx, w] of [[51.5, 3.4], [55.5, 2.4]]) {
    const by = gy(bx, 8);
    box(kit, M, 'soil', bx, by, 8, w, 0.16, 3.2, 0x5a4636, 0.3, 0, { noCast: true });
    for (let i = 0; i < 12; i++) {
      const fx = bx - w / 2 + 0.3 + hash01(i, bx, 91) * (w - 0.6), fz2 = 6.6 + hash01(i, bx, 92) * 2.8;
      kit.put('flower', M.paint, K.paint(K.blob(fx, by + 0.3, fz2, 0.15 + hash01(i, bx, 93) * 0.1, 95 + i, { detail: 0 }), [0xe58fa6, 0xf0d56a, 0xf2f0e6, 0xb27fcf][i % 4], 0.2), { noCast: true });
    }
  }
  bench(kit, M, C.bench.x, C.bench.z, 0);
  bench(kit, M, P.BOATYARD.bench.x, P.BOATYARD.bench.z, 0);
}

function bench(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  const y = gy(x, z);
  box(kit, M, 'wood', x, y + 0.42, z, 1.5, 0.07, 0.45, WOOD, 0.2, yaw);
  box(kit, M, 'wood', x, y + 0.75, z + 0.22, 1.5, 0.3, 0.05, WOOD, 0.2, yaw);
  for (const s of [-1, 1]) box(kit, M, 'woodDark', x + s * 0.65, y, z, 0.07, 0.42, 0.4, WOOD_DARK, 0, yaw);
}

/** The boatyard: a gravel pad, a few planks laid out, a rope coil, the shed behind. */
function drawBoatyard(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const Y = P.BOATYARD, y = G.TERRACE.y;
  flat(kit, M, 'path', Y.x - 4, Y.z, Y.x + 2, Y.z, 5, y + 0.02, 0x8e8575, 0.2);
  for (let i = 0; i < 5; i++) box(kit, M, 'wood', Y.x - 2 + i * 0.5, y + 0.02, Y.z + 1.2, 0.3, 0.06, 2.6, WOOD, hash01(i, 5, 97) - 0.5, 0.15, { noCast: true });
  kit.put('rope', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.35, 0.08, 5, 12), Y.x + 2, y + 0.1, Y.z - 0.6, { pitch: Math.PI / 2 }), 0xb8a47a, 0), { noCast: true });
  const S = P.SHED;
  box(kit, M, 'woodDark', S.x, y, S.z, 1.6, 1.9, 1.6, 0x6a5a4a, 0.2);
  box(kit, M, 'roof', S.x, y + 1.9, S.z, 1.9, 0.12, 1.9, 0x4a4f54, 0.2, 0, { pitch: 0.18 });
  box(kit, M, 'dark', S.x, y, S.z - 0.82, 0.6, 1.4, 0.05, 0x2a2a2a, 0);
}

/** The pollard willows: a thick short trunk, a knotted crown and a curtain of drooping whips. */
function drawWillows(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ done) {
  for (const t of P.willows()) {
    const y = gy(t.x, t.z), s = t.s, tone = (hash01(t.x, t.z, 101) - 0.5) * 1.4;
    kit.put('bark', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2 * s, 0.34 * s, 2.0 * s, 7), t.x, y + 1.0 * s, t.z), 0x6b5a46, tone));
    if (isCrowned(done, t)) continue; // the trunk stays (the bark wear is on it); the crown and fronds are the kit's
    for (let i = 0; i < 3; i++) kit.put('crown', M.paint, K.paint(K.blob(t.x + (i - 1) * 0.5 * s, y + (2.3 + (i % 2) * 0.25) * s, t.z + ((i * 7) % 3 - 1) * 0.3 * s, 0.85 * s, 120 + i, { detail: 1, squash: 0.75 }), t.colour, tone));
    for (let i = 0; i < 9; i++) { // the whips
      const a = (i / 9) * Math.PI * 2, r = (0.85 + 0.2 * hash01(i, t.x, 103)) * s, h = (1.5 + hash01(i, t.z, 104) * 0.6) * s;
      kit.put('whips', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.12 * s, h, 4), t.x + Math.cos(a) * r, y + 2.3 * s - h / 2, t.z + Math.sin(a) * r, { pitch: Math.PI }), t.colour, tone - 0.3), { noCast: true });
    }
  }
}

function drawReeds(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ done) {
  for (const r of P.reeds()) { if (isReeded(done, r)) continue; // the nearest clumps are the nature kit's (canallockwind.js)
    const y = gy(r.x, r.z) + 0.04;
    for (let i = 0; i < 5; i++) {
      const h = 1.0 + hash01(r.x + i, r.z, 111) * 0.7, dx = (hash01(i, r.x, 112) - 0.5) * 0.5, dz = (hash01(i, r.z, 113) - 0.5) * 0.5;
      box(kit, M, 'reed', r.x + dx, y, r.z + dz, 0.05, h, 0.05, P.LOOK.reed, hash01(i, r.x, 114) - 0.5, 0, { noCast: true, roll: (hash01(i, r.z, 115) - 0.5) * 0.25 });
      if (i % 2 === 0) box(kit, M, 'reedhead', r.x + dx, y + h - 0.02, r.z + dz, 0.09, 0.28, 0.09, 0x6a5238, 0, 0, { noCast: true });
    }
  }
}

/** The hawthorn hedge and the ditch beyond it, at all four edges, never a wall: she is stopped at the bounds, the hedge stands just outside them. */
function drawEdges(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const out = 1.1, dit = 2.9;
  /** @type {[number, number, number, number][]} */
  const sides = [[B.minX, B.minZ, B.maxX, B.minZ], [B.minX, B.maxZ, B.maxX, B.maxZ], [B.minX, B.minZ, B.minX, B.maxZ], [B.maxX, B.minZ, B.maxX, B.maxZ]];
  for (const [x0, z0, x1, z1] of sides) {
    const horiz = z0 === z1, len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2), sg = horiz ? (z0 === B.minZ ? -1 : 1) : (x0 === B.minX ? -1 : 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = horiz ? x0 + (x1 - x0) * t : x0 + sg * out, z = horiz ? z0 + sg * out : z0 + (z1 - z0) * t, y = gy(x, z);
      kit.put('hedge', M.paint, K.paint(K.blob(x, y + 0.55, z, 1.2, 130 + i, { detail: 0, squash: 0.6 }), [0x4f6e3f, 0x5a7a46, 0x45633a][i % 3], hash01(x, z, 131) - 0.5));
      if (i % 3 === 1) kit.put('hedge', M.paint, K.paint(K.blob(x, y + 1.05, z, 0.3, 140 + i, { detail: 0 }), 0xf1ede2, 0), { noCast: true }); // a white thorn bloom
    }
    const dx = horiz ? (x1 - x0) + 4 : 1.6, dz = horiz ? 1.6 : (z1 - z0) + 4;
    const cx = horiz ? (x0 + x1) / 2 : x0 + sg * dit, cz = horiz ? z0 + sg * dit : (z0 + z1) / 2;
    box(kit, M, 'ditch', cx, gy(cx, cz) + 0.01, cz, dx, 0.03, dz, 0x4b5d58, 0, 0, { noCast: true }); // the ditch water, dark
  }
}

/** The far fields (low pale mounds in a ring, drawn without fog: the mist is painted into their colour) and one church tower. */
function drawHorizon(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, d = 140 + hash01(i, 1, 151) * 25, r = 26 + hash01(i, 2, 152) * 18;
    kit.put('far', M.far, K.paint(K.blob(cx + Math.cos(a) * d, -2, cz + Math.sin(a) * d, r, 160 + i, { detail: 1, squash: 0.22 }), [0xb4c3b6, 0xbfcbbd, 0xa9baac][i % 3], 0), { noCast: true });
  }
  const tx = cx - 95, tz = cz - 120;
  kit.put('far', M.far, K.paint(K.place(new THREE.BoxGeometry(4, 14, 4), tx, 7, tz), 0xc4c6bd, 0), { noCast: true });
  kit.put('far', M.far, K.paint(K.place(new THREE.ConeGeometry(3.2, 6, 4), tx, 17, tz, { yaw: Math.PI / 4 }), 0x9aa4a4, 0), { noCast: true });
}

/** Everything that stands about the lock, into `kit`. */
export function drawScenery(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ done = new Set()) {
  drawBoats(kit, M);
  drawCottage(kit, M);
  drawBoatyard(kit, M);
  drawWillows(kit, M, done);
  drawReeds(kit, M, done);
  drawEdges(kit, M);
  drawHorizon(kit, M);
}
