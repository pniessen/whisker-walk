// WATTLE CREEK: THE DRAWN LAND (slice 1). The red earth's tint, the dry creek bed, the billabong and the rock pool (flat, painted, wade-only: never a barrier), the north edge's tall dry grass,
// the west creek bank, the south and east fences, the far ridges. Painted one colour each (vertex colours) and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is
// wattleplan.js's, and the little jitter is hash01 of a piece's own place, so the place is the same every walk.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { ribbon, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './wattleplan.js';

const L = P.LOOK;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: import('three').Material }} Mats */
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
const disc = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ y) => place(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), x, y, z, { sx: rx, sz: rz });

// The ground is the sand colour and the tint multiplies it down to red earth (every multiplier stays at or under 1).
export const GROUND_COLOUR = L.sand;
const lc = lin(L.sand);
const RED = lin(L.earth).map((v, i) => v / lc[i]);
const SHADE = lin(L.earthShade).map((v, i) => v / lc[i]);
const MUD = lin(0x8d6a4e).map((v, i) => v / lc[i]);
const _g = [1, 1, 1];

/** How far (x, z) is from the dry creek bed's centre line. */
export function creekDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  const pts = P.CREEK.points;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)));
  }
  return best;
}

/** The ground's tint at (x, z): red earth, rolled (a slow swell of light and shade, the plan's 2.5 m rise painted, not walked), pale sand in the creek bed, mud round the pools. */
export function wattleGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const swell = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.1 - x * 0.05); // 0..1, long and low
  const m = 0.93 + 0.07 * Math.sin(x * 0.6 + z * 0.45) * Math.cos(x * 0.21 - z * 0.33);
  let c = lerp3([RED[0], RED[1], RED[2]], [SHADE[0], SHADE[1], SHADE[2]], swell);
  c = [c[0] * m, c[1] * m, c[2] * m];
  const sand = 1 - smoothstep(P.CREEK.width / 2 - 1.2, P.CREEK.width / 2 + 0.8, creekDist(x, z));
  if (sand > 0) c = lerp3(c, [0.97 * m, 0.97 * m, 0.97 * m], sand);
  for (const w of [P.BILLABONG, P.ROCK_POOL]) {
    const d = Math.hypot((x - w.x) / (w.rx + 1.6), (z - w.z) / (w.rz + 1.6));
    const mud = 1 - smoothstep(0.55, 1, d);
    if (mud > 0) c = lerp3(c, [MUD[0] * m, MUD[1] * m, MUD[2] * m], mud * 0.85);
  }
  const yard = 1 - smoothstep(0, 1.5, Math.max(Math.abs(x - P.STATION.x) - P.STATION.yardW / 2, Math.abs(z - P.STATION.z) - P.STATION.yardD / 2)); // the yard's trodden earth
  if (yard > 0) c = lerp3(c, [SHADE[0] * m, SHADE[1] * m * 0.9, SHADE[2] * m * 0.9], yard * 0.55);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** The dry creek bed: a ribbon of pale sand with darker banks, and the billabong and the rock pool (a muddy ring, then the cool water). Flat and painted: the paths and the walk go over them. */
export function drawWater(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const pts = P.CREEK.points.map((p) => [...p]);
  kit.put('bank', M.paint, paint(place(ribbon(pts, P.CREEK.width / 2 + 0.7, { salt: 5, wobble: 0.25 }), 0, 0.012, 0), 0xb08a68), { noCast: true });
  kit.put('sand', M.paint, paint(place(ribbon(pts, P.CREEK.width / 2 - 0.2, { salt: 9, wobble: 0.18 }), 0, 0.02, 0), 0xd2bd8e), { noCast: true });
  kit.put('sand', M.paint, paint(place(ribbon(pts, 0.7, { salt: 13, wobble: 0.5 }), 0, 0.024, 0), 0xbfa878), { noCast: true }); // the thread where water last ran
  for (const { w, rim } of /** @type {{ w: { x: number, z: number, rx: number, rz: number }, rim: number }[]} */ ([{ w: P.BILLABONG, rim: 0xf0e4c8 }, { w: P.ROCK_POOL, rim: 0xe4d6b4 }])) {
    kit.put('bank', M.paint, paint(disc(w.x, w.z, w.rx + 1.4, w.rz + 1.1, 0.014), 0x7c5c43), { noCast: true });
    kit.put('shallow', M.paint, paint(disc(w.x, w.z, w.rx + 0.5, w.rz + 0.4, 0.03), rim), { noCast: true });
    kit.put('water', M.paint, paint(disc(w.x, w.z, w.rx, w.rz, 0.045), L.water), { noCast: true });
    kit.put('water', M.paint, paint(disc(w.x - w.rx * 0.18, w.z - w.rz * 0.2, w.rx * 0.55, w.rz * 0.5, 0.05), 0x9cc7c2), { noCast: true }); // the sky's pale glow on it
  }
}

/** Tall dry grass along the whole north edge (spikes in a double row, pale and gold), and the west creek bank (a low sand lip along the edge). */
export function drawEdges(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.AUSTRALIA_BOUNDS;
  for (let x = B.minX; x <= B.maxX; x += 0.8) {
    for (let row = 0; row < 2; row++) {
      const z = B.minZ - 0.2 + row * 0.9 + (hash01(x, row, 4) - 0.5) * 0.4, h = 0.9 + hash01(x, row, 5) * 0.7, k = hash01(x, row, 6);
      const col = k < 0.5 ? 0xc9b878 : 0xb5a463;
      kit.put('grass', M.paint, paint(place(new THREE.ConeGeometry(0.34, h, 4, 1, true).translate(0, h / 2, 0), x, 0, z, { roll: (k - 0.5) * 0.4 }), col, k - 0.5), { noCast: true }); // a spike of tall dry blades
    }
  }
  kit.put('bank', M.paint, paint(place(flat(1.8, B.maxZ - B.minZ), B.minX + 0.9, 0.016, 0), 0xb08a68, 0.4), { noCast: true });
  for (let z = B.minZ + 2; z < B.maxZ; z += 3.1) kit.put('rock', M.paint, paint(place(new THREE.IcosahedronGeometry(0.18 + hash01(z, 1, 7) * 0.1, 0), B.minX + 0.5 + hash01(z, 2, 7), 0.03, z, { sy: 0.45 }), 0x9a7a62, hash01(z, 3, 7) - 0.5), { noCast: true });
}

/** A low stone-and-wire fence from (x0, z0) to (x1, z1): a posted rail with two wires, and a few stones at its foot. */
function fence(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ step = 2.4) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / step)), yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
    kit.put('fence', M.paint, paint(place(box(0.14, 1.05, 0.14), x, 0.52, z), 0x7a6247, hash01(x, z, 8) - 0.5));
    if (i % 2 === 0) kit.put('fence', M.paint, paint(place(new THREE.IcosahedronGeometry(0.17, 0), x, 0.1, z, { sy: 0.7 }), 0xa38c78, hash01(x, z, 9) - 0.5));
  }
  for (const y of [0.55, 0.95]) kit.put('fence', M.paint, paint(place(box(0.035, 0.035, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw }), 0x4a4038), { noCast: true });
}
/** The south and east edge fences, and the yard's rails. */
export function drawFences(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.AUSTRALIA_BOUNDS;
  fence(kit, M, B.minX + 2, B.maxZ - 0.6, B.maxX - 0.6, B.maxZ - 0.6);
  fence(kit, M, B.maxX - 0.6, B.maxZ - 0.6, B.maxX - 0.6, B.minZ + 0.6);
  for (const r of P.YARD_RAILS) {
    const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), n = Math.max(1, Math.round(len / 2)), yaw = Math.atan2(r.x1 - r.x0, r.z1 - r.z0);
    for (let i = 0; i <= n; i++) kit.put('rail', M.paint, paint(place(box(0.2, 1.3, 0.2), r.x0 + ((r.x1 - r.x0) * i) / n, 0.65, r.z0 + ((r.z1 - r.z0) * i) / n), 0x8a6a48));
    for (const y of [0.45, 0.85, 1.2]) kit.put('rail', M.paint, paint(place(box(0.1, 0.12, len), (r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2, { yaw }), 0x9a7a55));
  }
}

/** The far cards, past the ground's edge: the second ridge a little darker and nearer, and a single far windmill, all hazed by the fog. */
export function drawFar(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const wx = 72, wz = -34;
  for (const [a, b] of [[0.2, -0.2], [-0.2, 0.2], [0, 0]]) kit.put('far', M.paint, paint(place(box(0.3, 13, 0.3), wx + a, 6.5, wz + b, { roll: a * 0.3 }), 0x8d8f8a), { noCast: true });
  kit.put('far', M.paint, paint(place(box(0.6, 0.6, 0.6), wx, 13.2, wz), 0x8d8f8a), { noCast: true });
  for (let k = 0; k < 2; k++) kit.put('far', M.paint, paint(place(box(0.35, 5.2, 0.12), wx, 13.2, wz + 0.5, { roll: (k * Math.PI) / 2 + 0.5 }).translate(0, 0, 0), 0xa3a49c), { noCast: true });
}
