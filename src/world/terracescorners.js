// ANDEAN TERRACES: NATURE CORNERS (a beauty pass). Five small scenes a child can name, each 1 to 2 m wide, about 2 to 3 m from the first two worn paths, two of them in the arrival view:
//   a fallen queñua log (Polylepis, the red-barked high-Andean tree) with moss, three bracket fungi and a land snail; a bog spring (a bofedal seep: a little pool, a trickle, a ring of stones and green cushion plants);
//   a lichened rock with a lizard (Liolaemus) basking on it; a sparrow's nest of dry grass with three pale eggs beside a flat stone; a heap of tumbled wall stones with moss and lichen.
// Plants come from the shared nature kit (dry grass clumps at their own size, one draw); the rest is ONE merged, non-casting mesh of vertex colours, static (no light, no collider, no random draw: hash01 only).
// LOW keeps every other small piece of each corner (the big thing of every corner stays) and the kit's half of the clumps, LITE draws none. Reduced motion: the kit's own still frame, everything else never moves.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, blob } from './hollowkit.js';
import { makeGrassClump } from './natureplantflora.js';
import * as P from './terracesplan.js';
import { firstViewPlan, blocked, PATHS } from './terracesfirstview.js';
import { quinoaLow, quinoaBare } from './terracesquinoa.js';

export const CORNERS = Object.freeze({ maxTriangles: 2100, maxClumps: 2 });
const GROUND = P.createTerracesGround();
/** Which corner stands where: the path, how far along it (metres), which side (-1 is the uphill, north side) and how far off its line (metres). */
const SPECS = Object.freeze([
  { kind: 'log', path: 0, t: 3.4, side: -1, off: 2.3 },
  { kind: 'spring', path: 0, t: 8.6, side: -1, off: 2.6 },
  { kind: 'nest', path: 0, t: 6.3, side: 1, off: 2.1 },
  { kind: 'rock', path: 0, t: 15.0, side: -1, off: 2.3 },
  { kind: 'heap', path: 1, t: 3.0, side: 1, off: 2.2 },
]);
/** @typedef {{ kind: string, x: number, y: number, z: number, yaw: number, salt: number }} Corner */

/** Where each corner stands: from its spec, nudged along and out until nothing blocks it and it is clear of every first-view tussock. Pure. */
export function cornerPlan() {
  const tufts = firstViewPlan().clumps;
  /** @type {Corner[]} */ const out = [];
  SPECS.forEach((s, k) => {
    const p = PATHS[s.path], len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), ux = (p.x1 - p.x0) / len, uz = (p.z1 - p.z0) / len, nx = uz * s.side, nz = -ux * s.side;
    for (let tries = 0; tries < 24; tries++) {
      const t = s.t + ((tries % 5) - 2) * 0.5, off = s.off + Math.floor(tries / 5) * 0.2;
      const x = p.x0 + ux * t + nx * off, z = p.z0 + uz * t + nz * off;
      if (blocked(x, z, 1.5) || tufts.some((c) => Math.hypot(c.x - x, c.z - z) < 1.1) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.2)) continue;
      out.push({ kind: s.kind, x, y: GROUND.y(x, z), z, yaw: Math.atan2(-nx, -nz) + (hash01(k, 1, 701) - 0.5) * 0.5, salt: 710 + k * 13 }); // yaw: local +z looks back toward the path
      break;
    }
  });
  return out;
}

/** The kit's dry grass clumps: one by the log and one by the nest (the others stand among the first view's tussocks already). Pure. */
export function cornerClumps() {
  /** @type {{ x: number, z: number, y: number, scale: number }[]} */ const c = [];
  for (const k of cornerPlan()) {
    const spots = k.kind === 'nest' ? [[-0.62, -0.3]] : k.kind === 'log' ? [[-0.95, -0.5]] : [];
    for (const [lx0, lz0] of spots) {
      const lx = lx0 * SIZE[k.kind], lz = lz0 * SIZE[k.kind];
      const ca = Math.cos(k.yaw), sa = Math.sin(k.yaw); // local (lx, lz) turned by the corner's yaw
      c.push({ x: k.x + lx * ca + lz * sa, z: k.z - lx * sa + lz * ca, y: k.y, scale: 0.95 + hash01(lx * 9, lz * 9, k.salt) * 0.15 });
    }
  }
  return c;
}

/** @typedef {{ g: THREE.BufferGeometry, lx: number, ly: number, lz: number, yaw: number, sx?: number, sy?: number, sz?: number, small?: boolean }} Piece */
/** True while LOW's geometry is being built: the big pieces take their plainer shape. */
let lowNow = false;
/** A painted stone: a rounded lump `r` wide, flattened, sunk a little into the ground. */
function stone(/** @type {number} */ lx, /** @type {number} */ lz, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ hex, flat = 0.74, detail = r >= 0.2 && !lowNow ? 1 : 0) {
  return /** @type {Piece} */ ({ g: paint(blob(0, 0, 0, r, salt, { detail, squash: flat }), hex, hash01(salt, 1, 703) * 2 - 1), lx, ly: r * flat * 0.4, lz, yaw: hash01(salt, 2, 704) * 6.28 });
}

const LOGS = Object.freeze([0xad6e52, 0x93614a]);
/** The fallen queñua log: a 1.5 m trunk, pale cut ends, a broken branch stub, moss along the top, three bracket fungi stacked on its path side, a snail, stones at its foot. */
function logCorner(/** @type {Corner} */ c) {
  /** @type {Piece[]} */ const p = [];
  const r = 0.15, len = 1.5;
  const trunk = new THREE.CylinderGeometry(r * 0.88, r * 1.1, len, lowNow ? 8 : 12, lowNow ? 2 : 5, true);
  trunk.rotateZ(Math.PI / 2);
  const tp = trunk.attributes.position; // a rough, uneven trunk: a real one is never a pipe (and the bark is streaked, lighter and darker, never another colour)
  const gp = paint(trunk, LOGS[0], 0.4), cc = gp.attributes.color;
  for (let i = 0; i < tp.count; i++) {
    const a = Math.round(Math.atan2(tp.getZ(i), tp.getY(i)) * 2.5), k = 1 + (hash01(a, Math.round(tp.getX(i) * 4), c.salt + 9) - 0.5) * 0.3;
    tp.setY(i, tp.getY(i) * (1 + (hash01(a, Math.round(tp.getX(i) * 8), c.salt) - 0.5) * 0.06));
    cc.setXYZ(i, cc.getX(i) * k, cc.getY(i) * k, cc.getZ(i) * k);
  }
  p.push({ g: gp, lx: 0, ly: r * 0.95, lz: 0, yaw: 0 });
  for (const s of [-1, 1]) { // the cut ends: pale heartwood
    const end = new THREE.CircleGeometry(r * (s < 0 ? 0.9 : 1.08), 10); end.rotateY(s * Math.PI / 2);
    p.push({ g: paint(end, s < 0 ? 0xcfa77c : 0xb98a62, 0), lx: s * (len / 2 + 0.002), ly: r * 0.92, lz: 0, yaw: 0 });
  }
  const stub = new THREE.CylinderGeometry(0.03, 0.055, 0.3, 7, 1); stub.rotateZ(-0.35); // the broken branch stub, leaning, with a pale broken top
  p.push({ g: paint(stub, LOGS[1]), lx: 0.32, ly: r * 1.9 + 0.08, lz: -0.05, yaw: 0 });
  p.push({ g: paint(blob(0, 0, 0, 0.032, c.salt + 8, { detail: 0, squash: 0.5 }), 0xcfa77c, 0), lx: 0.255, ly: r * 1.9 + 0.225, lz: -0.05, yaw: 0, small: true });
  [[-0.5, 0.12, 0x5f8d3d, 1.5, 0], [-0.2, 0.14, 0x6f9c40, 1.4, 1], [0.12, 0.1, 0x57853a, 1.5, 2], [0.5, 0.12, 0x7fa34a, 1.3, 3]].forEach(([lx, mr, hex, sx, i]) => { // moss: four soft cushions along the top and shoulder
    p.push({ g: paint(blob(0, 0, 0, mr, c.salt + 1 + i, { detail: 0, squash: 0.65 }), hex, 0.3), lx, ly: r * 1.78 - (i % 2) * 0.01, lz: (i % 2 ? 0.05 : -0.03), yaw: i, sx, small: i > 1 });
  });
  [[-0.34, 0.02, 0xd0a05f], [-0.28, 0.07, 0xc78d4e], [-0.4, -0.04, 0xd9b078]].forEach(([lx, dy, hex], i) => { // bracket fungi: half discs standing out of the bark, paler gills underneath
    const rr = 0.1 - i * 0.015, yy = r * 0.95 + dy, zz = Math.sqrt(Math.max(0, r * r - dy * dy)) * 0.82;
    const up = new THREE.CylinderGeometry(rr, rr * 0.92, 0.022, 7, 1, false, 0, Math.PI), under = new THREE.CircleGeometry(rr * 0.92, 7, -Math.PI / 2, Math.PI);
    under.rotateX(Math.PI / 2);
    p.push({ g: paint(up, hex, hash01(i, 5, 705)), lx, ly: yy, lz: zz, yaw: -Math.PI / 2 + (i - 1) * 0.3, small: i > 0 });
    p.push({ g: paint(under, 0xefe0c0, 0), lx, ly: yy - 0.012, lz: zz, yaw: -Math.PI / 2 + (i - 1) * 0.3, small: true });
  });
  p.push({ g: paint(blob(0, 0, 0, 0.034, c.salt + 3, { detail: 0, squash: 0.9 }), 0xb99560, 0.3), lx: -0.05, ly: r * 2.0 + 0.012, lz: 0.07, yaw: 1, small: true }); // the snail's shell,
  p.push({ g: paint(blob(0, 0, 0, 0.03, c.salt + 4, { detail: 0, squash: 0.35 }), 0xa8a08a, 0), lx: -0.01, ly: r * 2.0 - 0.012, lz: 0.102, yaw: 1, sx: 1.9, small: true }); // and its pale body
  p.push(stone(0.55, 0.38, 0.13, c.salt + 5, 0xb4a584), stone(-0.5, 0.3, 0.085, c.salt + 6, 0xa89a7a), { ...stone(0.8, 0.28, 0.05, c.salt + 7, 0xc2b494), small: true });
  return p;
}

/** A flat ring of ground, `rx` by `rz` wide, with a ragged edge. */
function ragged(/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ n, /** @type {number} */ s) {
  const g = new THREE.CircleGeometry(1, n); g.rotateX(-Math.PI / 2);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 0.86 + 0.28 * hash01(Math.round(a * 4), s, 706); if (q.getX(i) || q.getZ(i)) q.setXYZ(i, q.getX(i) * rx * k, 0, q.getZ(i) * rz * k); }
  return g;
}
/** The bog spring: a wet margin, a small pool, a trickle running toward the path, stones round the back and sides, and green cushion plants (the dense, bright, hard mounds of a bofedal). */
function springCorner(/** @type {Corner} */ c) {
  /** @type {Piece[]} */ const p = [];
  p.push({ g: paint(ragged(1.05, 0.9, 18, c.salt), 0x5a5530, 0), lx: 0, ly: 0.012, lz: 0, yaw: 0.3 }); // dark wet earth
  p.push({ g: paint(ragged(0.55, 0.45, 16, c.salt + 1), 0x6fa9b8, 0), lx: -0.02, ly: 0.03, lz: -0.04, yaw: 0.3 }); // the pool, clear and shallow
  p.push({ g: paint(ragged(0.28, 0.2, 12, c.salt + 2), 0xa5d0d6, 0), lx: -0.1, ly: 0.036, lz: -0.1, yaw: 0.6, small: true }); // lighter where it wells up
  const trick = new THREE.BufferGeometry(); // a trickle that tapers away from the pool toward the path, in four bending steps
  const v = [], w = [0.05, 0.044, 0.038, 0.032, 0.026, 0.018, 0.008], bend = [0, 0.04, 0.08, 0.07, 0.03, -0.01, -0.03];
  for (let i = 0; i < 6; i++) {
    const z0 = 0.3 + i * 0.15, z1 = z0 + 0.15;
    v.push(bend[i] - w[i], 0, z0, bend[i + 1] + w[i + 1], 0, z1, bend[i] + w[i], 0, z0, bend[i] - w[i], 0, z0, bend[i + 1] - w[i + 1], 0, z1, bend[i + 1] + w[i + 1], 0, z1);
  }
  trick.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  p.push({ g: paint(trick, 0x8cc0c8, 0), lx: 0, ly: 0.026, lz: 0, yaw: 0 });
  const ringStones = [[-0.62, -0.36, 0.14], [-0.35, -0.62, 0.17], [0.05, -0.7, 0.12], [0.45, -0.52, 0.15], [0.66, -0.12, 0.1], [-0.72, 0.1, 0.1], [0.58, 0.3, 0.07], [-0.55, 0.42, 0.06]];
  ringStones.forEach(([lx, lz, r], i) => { const s = stone(lx, lz, r, c.salt + 10 + i, [0xb9a885, 0xa89a7b, 0xcabc9a][i % 3]); p.push(i > 4 ? { ...s, small: true } : s); });
  [[-0.5, -0.05, 0.27, 0x4f8c3b], [-0.12, -0.5, 0.31, 0x5f9c44], [0.38, -0.3, 0.24, 0x6aa84a], [-0.78, -0.4, 0.2, 0x4a8a45]].forEach(([lx, lz, r, hex], i) => { // cushion plants: low, round, dense, each a little different in green
    /** @type {Piece} */ const s = { g: paint(blob(0, 0, 0, r, c.salt + 20 + i, { detail: r > 0.25 && !lowNow ? 1 : 0, squash: 0.5 }), hex, hash01(i, 9, 707) - 0.5), lx, ly: r * 0.17, lz, yaw: i };
    p.push(i > 1 ? { ...s, small: true } : s);
  });
  return p;
}

/** A broad boulder with lichen crusts in orange, yellow-green and grey, and a lizard on top (small stones at its foot). */
function rockCorner(/** @type {Corner} */ c) {
  /** @type {Piece[]} */ const p = [];
  const R = 0.28, sq = 0.82, B = R * sq;
  const big = paint(blob(0, 0, 0, R, c.salt, { detail: lowNow ? 1 : 2, squash: sq }), 0x948873, 0.2), bp = big.attributes.position, bc = big.attributes.color;
  const patch = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Math.sin(x * 17 + c.salt) * Math.sin(z * 15 + 1.7) + Math.sin(y * 21 + x * 6) * 0.6; // soft, low-frequency patches
  const orange = new THREE.Color(0xd9902e), lime = new THREE.Color(0xb7c04c), pale = new THREE.Color(0xd9d3ba), at = new THREE.Color();
  for (let i = 0; i < bp.count; i++) { // lichen painted into the stone itself, blending softly by position: orange, yellow-green and pale grey crusts, never on the underside
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), v = patch(x, y, z), up = Math.min(1, Math.max(0, (y + B * 0.1) / (B * 0.5)));
    at.setRGB(bc.getX(i), bc.getY(i), bc.getZ(i));
    const sm = (/** @type {number} */ e0, /** @type {number} */ e1) => up * Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
    at.lerp(orange, sm(0.9, 0.94) * 0.65).lerp(lime, sm(0.66, 0.7) * (1 - sm(0.9, 0.94)) * 0.5).lerp(pale, up * Math.min(1, Math.max(0, (-v - 0.9) / 0.06)) * 0.6);
    bc.setXYZ(i, at.r, at.g, at.b);
  }
  p.push({ g: big, lx: 0, ly: B * 0.45, lz: 0, yaw: 0, sx: 1.15, sz: 0.95 });
  p.push({ g: paint(blob(0, 0, 0, 0.17, c.salt + 1, { detail: 0, squash: 0.65 }), 0xb7ab92, 0.3), lx: 0.58, ly: 0.04, lz: 0.2, yaw: 1 });
  p.push({ g: paint(blob(0, 0, 0, 0.1, c.salt + 2, { detail: 0, squash: 0.65 }), 0x9c917b, -0.2), lx: -0.55, ly: 0.025, lz: 0.32, yaw: 2, small: true });
  p.push({ g: paint(blob(0, 0, 0, 0.07, c.salt + 3, { detail: 0, squash: 0.65 }), 0xbfb298, 0.1), lx: 0.2, ly: 0.015, lz: 0.5, yaw: 3, small: true });
  // the lizard (about 15 cm with its tail at scale 1.7, a touch large so a child sees it): a body with a longer tail, head up, four short legs, pale throat
  const Z = 1.7, ly0 = B * 0.45 + B * 0.93 + 0.012, olive = 0x7d6c3e, back = 0xa08a4a;
  const part = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ yaw = 0) => { g.scale(Z, Z, Z); p.push({ g: paint(g, hex, 0), lx: -0.02 + x * Z, ly: ly0 + y * Z, lz: 0.02 + z * Z, yaw }); };
  const body = blob(0, 0, 0, 0.034, c.salt + 50, { detail: 0, squash: 0.55 }); body.scale(2.1, 1, 1);
  part(body, 0, 0.012, 0, olive);
  const stripe = blob(0, 0, 0, 0.022, c.salt + 51, { detail: 0, squash: 0.5 }); stripe.scale(2.6, 1, 0.5);
  part(stripe, -0.004, 0.026, 0, back);
  const head = blob(0, 0, 0, 0.02, c.salt + 52, { detail: 0, squash: 0.8 }); head.scale(1.5, 1, 0.9);
  part(head, 0.082, 0.026, 0, olive);
  part(blob(0, 0, 0, 0.011, c.salt + 53, { detail: 0, squash: 0.7 }), 0.088, 0.014, 0, 0xe9dcae);
  const tail = new THREE.ConeGeometry(0.014, 0.17, 6, 1); tail.rotateZ(Math.PI / 2);
  part(tail, -0.145, 0.016, 0.012, olive, 0.25);
  for (const [lx, lz] of [[0.03, 0.03], [0.03, -0.03], [-0.035, 0.03], [-0.035, -0.03]]) part(blob(0, 0, 0, 0.011, c.salt + 54, { detail: 0, squash: 0.5 }), lx, 0.002, lz * 1.25, olive);
  return p;
}

/** The nest: a cup of dry grass and rootlets in a hollow, three pale eggs, a flat stone beside it and two stones that shelter it. */
function nestCorner(/** @type {Corner} */ c) {
  /** @type {Piece[]} */ const p = [];
  p.push(stone(-0.18, -0.34, 0.34, c.salt, 0xaea07f, 0.45, lowNow ? 0 : 1)); // the big flat-topped stone
  p.push(stone(0.4, -0.12, 0.13, c.salt + 1, 0xb9aa88), stone(-0.5, 0.18, 0.1, c.salt + 2, 0xa39578));
  p.push({ g: paint(new THREE.SphereGeometry(0.115, 9, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xb8994e, 0.5), lx: 0.1, ly: 0.075, lz: 0.1, yaw: 0, sy: 0.75 });
  const rim = new THREE.TorusGeometry(0.108, 0.018, 3, 9); rim.rotateX(Math.PI / 2);
  p.push({ g: paint(rim, 0xcdb468, 0.2), lx: 0.1, ly: 0.075, lz: 0.1, yaw: 0.3 });
  [[0.06, 0.08], [0.15, 0.07], [0.105, 0.145]].forEach(([lx, lz], i) => p.push({ g: paint(blob(0, 0, 0, 0.026, c.salt + 8 + i, { detail: 0, squash: 1.2 }), 0xb4d4d0, 0.1), lx, ly: 0.052, lz, yaw: i, sx: 1.15, small: true }));
  [0, 1, 2, 3].forEach((i) => { const s = new THREE.CylinderGeometry(0.005, 0.005, 0.13, 3); s.rotateZ(Math.PI / 2); p.push({ g: paint(s, 0xa38a48, 0), lx: 0.1 + Math.cos(i * 1.57) * 0.14, ly: 0.012, lz: 0.1 + Math.sin(i * 1.57) * 0.14, yaw: i * 0.9, small: true }); }); // straw ends trailing from the rim
  p.push({ g: paint(blob(0, 0, 0, 0.09, c.salt + 12, { detail: 0, squash: 0.5 }), 0x7a9c45, 0.3), lx: -0.32, ly: 0.02, lz: 0.2, yaw: 0, small: true }); // a green cushion in the lee of the stone
  return p;
}

/** The tumbled wall: a heap of dry-stone blocks fallen from a terrace wall, moss between them, two lichen crusts. */
function heapCorner(/** @type {Corner} */ c) {
  /** @type {Piece[]} */ const p = [];
  const blocks = [[0, -0.1, 0.27, 0xb4a584], [0.42, 0.05, 0.2, 0xcaba96], [-0.4, 0.1, 0.19, 0xa39578], [0.14, 0.32, 0.15, 0xbdae8c], [-0.1, -0.4, 0.17, 0xa89a7a], [0.62, 0.42, 0.1, 0xb9aa88], [-0.62, 0.4, 0.08, 0xc2b494]];
  blocks.forEach(([lx, lz, r, hex], i) => { const s = stone(lx, lz, r, c.salt + i, hex, 0.7); p.push(i > 3 ? { ...s, small: true } : s); });
  p.push({ ...stone(0.12, -0.06, 0.2, c.salt + 30, 0xc4b591, 0.74, lowNow ? 0 : 1), ly: 0.2 }); // the second layer: two blocks resting on the first
  p.push({ ...stone(-0.22, 0.0, 0.16, c.salt + 31, 0xb0a181, 0.74, 0), ly: 0.17 });
  p.push({ g: paint(blob(0, 0, 0, 0.13, c.salt + 20, { detail: 0, squash: 0.7 }), 0x5f8f3c, 0.3), lx: 0.36, ly: 0.12, lz: -0.14, yaw: 1, sx: 1.2 }); // moss in the hollows between the blocks
  p.push({ g: paint(blob(0, 0, 0, 0.1, c.salt + 21, { detail: 0, squash: 0.7 }), 0x7aa14a, -0.3), lx: -0.06, ly: 0.33, lz: 0.02, yaw: 2 });
  p.push({ g: paint(blob(0, 0, 0, 0.09, c.salt + 22, { detail: 0, squash: 0.7 }), 0x6a9a44, 0.2), lx: -0.36, ly: 0.13, lz: 0.2, yaw: 3, small: true });
  return p;
}

/** How big each corner is drawn (its pieces and their spacing both): a child must see it from the path. */
const SIZE = /** @type {Record<string, number>} */ ({ log: 1.2, spring: 1.35, rock: 1.45, nest: 1.5, heap: 1.35 });
/** Darker at the foot of a piece, its own colour all the way (the same factor in red, green and blue): a soft contact shade so a stone or a lump sits IN the ground. Flat pieces are left alone. */
function foot(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ lo) {
  const pos = g.attributes.position, col = g.attributes.color;
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < pos.count; i++) { y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i)); }
  if (y1 - y0 < 0.02) return;
  for (let i = 0; i < pos.count; i++) {
    const k = lo + (1 - lo) * Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0)) ** 0.8);
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
}

const BUILD = /** @type {Record<string, (c: Corner) => Piece[]>} */ ({ log: logCorner, spring: springCorner, rock: rockCorner, nest: nestCorner, heap: heapCorner });

/** The corners' geometry in world space (scaled, turned about its own centre, moved to its place in the corner, the corner turned toward the path, then to the world). LOW drops every other small piece. */
export function cornerGeometry(low = false) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  lowNow = low;
  for (const c of cornerPlan()) {
    for (const q of BUILD[c.kind](c)) {
      if (low && q.small) { q.g.dispose(); continue; }
      const g = q.g, s = SIZE[c.kind];
      g.scale((q.sx ?? 1) * s, (q.sy ?? 1) * s, (q.sz ?? 1) * s);
      g.rotateY(q.yaw);
      foot(g, c.kind === 'spring' ? 0.7 : c.kind === 'log' ? 0.86 : 0.78);
      g.translate(q.lx * s, q.ly * s, q.lz * s);
      g.rotateY(c.yaw); // local +z looks back toward the path
      g.translate(c.x, c.y, c.z);
      out.push(g);
    }
  }
  lowNow = false;
  return out;
}

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesCorners({ scene, tier = null, reducedMotion = false }) {
  if (quinoaBare(tier)) return { mesh: null, triangles: 0, update() {}, dispose() {} };
  const low = quinoaLow(tier);
  const parts = cornerGeometry(low).map((g0) => { // smooth shading, so round things stay round: join equal corners, then take the normals from the shared faces
    g0.deleteAttribute('normal');
    if (!g0.attributes.uv) g0.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g0.attributes.position.count * 2), 2));
    const g = mergeVertices(g0, 1e-4);
    g.computeVertexNormals();
    return g;
  });
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  for (const g of parts) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terraces:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  const grass = makeGrassClump({ placements: cornerClumps(), blade: 0x8f9a4a, dry: 0.8, seed: 41, tier: low ? 'low' : 'high', reducedMotion });
  grass.object.name = 'terraces:corners-grass';
  scene.add(grass.object);
  let done = false;
  return {
    mesh,
    triangles: (geo.index ? geo.index.count : geo.attributes.position.count) / 3,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { grass.update(t, cat); },
    dispose() {
      if (done) return;
      done = true;
      scene.remove(mesh, grass.object);
      geo.dispose();
      mat.dispose();
      grass.dispose();
    },
  };
}
