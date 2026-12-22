// Granite Valley, stage b: the drawn pieces of the place that are not the wall: the overlook terrace with its rock tunnel, the ramps and ledges up the wall, the bridge, the camp (nap rock,
// food locker, parcels, hay), the grove of six giant trees, the pines, the boulders, the meadow's flowers, and the far half-dome and ridges (drawn without fog, their own haze painted in).
// Fills ST.b when it loads (granitestages.js); granite.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import * as THREE from 'three';
import { ST } from './granitestages.js';
import * as P from './graniteplan.js';
import * as K from './hollowkit.js';
import { graniteMaterials, addKit } from './granitewall.js';
import { hash01 } from './hashmath.js';
import { graniteBoulder, graniteRockMaterial } from './graniterock.js'; import { litShade } from './granitelight.js';
import { drawWallFace } from './granitewallface.js';

const SAND = 0xb09f84, WOOD = 0x7a5430;
const PINE = [0x2f6b3b, 0x3a7a43, 0x2a5e36, 0x44854b];

/** A wedge of rock under a strip of the walk's ground (so the ramp is solid to the eye): the top runs from (x0, z0) at ya0 to (x1, z1) at ya1, the foot is `bot` under it. Non-indexed, flat shaded. */
function wedge(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ ya0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ ya1, /** @type {number} */ w, bot = -0.05) {
  const len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * (w / 2), nz = ((x1 - x0) / len) * (w / 2);
  const V = [[x0 + nx, ya0, z0 + nz], [x0 - nx, ya0, z0 - nz], [x1 - nx, ya1, z1 - nz], [x1 + nx, ya1, z1 + nz]];
  const B = V.map(([x, , z]) => [x, bot, z]);
  const c = [(x0 + x1) / 2, (ya0 + ya1) / 2 / 2 + bot / 2, (z0 + z1) / 2]; // an inside point, to face every quad outward
  /** @type {number[]} */ const pos = [];
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const out = n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]) >= 0;
    pos.push(...a, ...(out ? b : d), ...(out ? d : b));
  };
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number[]} */ e) => { tri(a, b, d); tri(a, d, e); };
  quad(V[0], V[1], V[2], V[3]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(V[i], V[j], B[j], B[i]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** One strip as drawn rock: the sand-coloured top and body, and a low lip along each side (the wall the ground's own rule makes of its edge). */
function drawStrip(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, w: number }} */ k, /** @type {number} */ salt) {
  kit.put('rocks', M.paint, K.paint(wedge(k.x0, k.z0, k.y0, k.x1, k.z1, k.y1, k.w), SAND, hash01(k.x0, k.z0, salt) - 0.5));
  const len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), nx = -(k.z1 - k.z0) / len, nz = (k.x1 - k.x0) / len;
  for (const s of [-1, 1]) {
    const o = s * (k.w / 2 - 0.12), lift = k.y0 === 0 && k.y1 === 0 ? 0 : 0.28;
    kit.put('rocks', M.paint, K.paint(wedge(k.x0 + nx * o, k.z0 + nz * o, k.y0 + lift, k.x1 + nx * o, k.z1 + nz * o, k.y1 + lift, 0.24, Math.min(k.y0, k.y1) - 0.05), P.LOOK.rock[2], s * 0.3));
  }
}

function drawOverlook(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const O = P.OVERLOOK;
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(O.r, O.r * 1.06, O.y, 14), O.x, O.y / 2, O.z), P.LOOK.rock[1], 0));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CircleGeometry(O.r - 0.15, 14), O.x, O.y + 0.02, O.z, { pitch: -Math.PI / 2 }), 0x9c9183, 0.2));
  for (let i = 0; i < 12; i++) kit.put('rocks', M.paint, K.paint(K.blob(O.x + (hash01(i, 1, 81) - 0.5) * 9, O.y + 0.05, O.z + (hash01(i, 2, 82) - 0.5) * 9, 0.18 + hash01(i, 3, 83) * 0.25, 90 + i, { detail: 0, squash: 0.7 }), P.LOOK.rock[2 + (i % 2)], 0)); // stones and grit on the slab
  drawStrip(kit, M, { ...P.OVERLOOK_RAMP }, 11);
  // the hillside the terrace is cut into, and the dark mouth of the tunnel (the way she came in), a stone arch round it
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(10, 14, 20), -59.6, 5, O.z), P.LOOK.rock[1], -0.2));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(6, 18, 14), -61.5, 7, O.z - 6), P.LOOK.rock[3], 0.2));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CircleGeometry(2.1, 14, 0, Math.PI), -54.55, O.y, O.z, { yaw: Math.PI / 2 }), 0x17110d, 0));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.TorusGeometry(2.3, 0.32, 5, 14, Math.PI), -54.5, O.y, O.z, { yaw: Math.PI / 2 }), P.LOOK.rock[3], 0));
  for (const s of [-1, 1]) kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.7, 0.6, 0.8), -54.5, O.y + 0.3, O.z + s * 2.3), P.LOOK.rock[3], 0));
}

function drawClimb(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.CLIMB.forEach((k, i) => drawStrip(kit, M, k, 20 + i));
  const L = P.LOOKOUT;
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(L.r, L.r * 1.05, L.y, 12), L.x, L.y / 2, L.z), P.LOOK.rock[2], 0.1));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CircleGeometry(L.r - 0.12, 12), L.x, L.y + 0.02, L.z, { pitch: -Math.PI / 2 }), SAND, 0.2));
  for (let i = 0; i < 9; i++) { // a low stone rim round the lookout, open towards the gallery
    const a = (i / 9) * Math.PI * 1.55 + 0.35;
    kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.45, 0.28, 0.45), L.x + Math.cos(a) * (L.r - 0.3), L.y + 0.14, L.z + Math.sin(a) * (L.r - 0.3), { yaw: a }), P.LOOK.rock[3], i * 0.1));
  }
}

function drawBridge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BRIDGE, len = Math.abs(B.z1 - B.z0), cz = (B.z0 + B.z1) / 2;
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(B.w, 0.1, len), B.x, B.y - 0.05, cz), WOOD, 0.2));
  for (let i = 0; i < 8; i++) kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(B.w + 0.1, 0.02, 0.07), B.x, B.y + 0.005, B.z0 - 0.4 - i * ((len - 0.8) / 7)), 0x5a3a20, 0));
  for (const s of [-1, 1]) kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, len + 0.6, 6), B.x + s * (B.w / 2 + 0.05), B.y + 0.05, cz, { pitch: Math.PI / 2 }), 0x6b4a2e, s * 0.2));
}

function drawCamp(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ rock) {
  const N = P.NAP_ROCK, Lk = P.LOCKER;
  kit.put('stone', rock, graniteBoulder(N.x, 0.1, N.z, N.r, 301, { hex: 0x9a8f80, tone: 0.2, detail: 2, squash: 0.62, cracks: 2 }), { noCast: true }); // his nap rock: a warm flat boulder
  kit.put('stone', rock, graniteBoulder(N.x + 0.2, N.h * 0.7, N.z - 0.1, N.r * 0.55, 302, { hex: 0xa89d8c, tone: 0.3, detail: 1, squash: 0.4, cracks: 1 }), { noCast: true });
  kit.put('camp', M.paint, K.paint(K.place(new THREE.BoxGeometry(Lk.w, Lk.h, Lk.d), Lk.x, Lk.h / 2, Lk.z, { yaw: 0.25 }), 0x6e4a2c, 0)); // the food locker
  kit.put('camp', M.paint, K.paint(K.place(new THREE.BoxGeometry(Lk.w + 0.12, 0.14, Lk.d + 0.12), Lk.x, Lk.h + 0.07, Lk.z, { yaw: 0.25 }), 0x4a3320, 0));
  kit.put('camp', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.22, 0.3, 0.06), Lk.x + 0.05, Lk.h * 0.62, Lk.z + 0.5, { yaw: 0.25 }), 0xb8b2a4, 0)); // the latch
  P.PARCELS.forEach((p, i) => {
    kit.put('camp', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.85, 0.6 + (i % 2) * 0.18, 0.7), p.x, 0.32 + (i % 2) * 0.09, p.z, { yaw: i * 0.9 }), [0xc9a46a, 0xb98c58, 0xd8bb85][i % 3], 0));
    kit.put('camp', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.88, 0.05, 0.12), p.x, 0.6 + (i % 2) * 0.18, p.z, { yaw: i * 0.9 }), 0x7a3a2a, 0)); // a ribbon
  });
  const H = P.HAY;
  kit.put('camp', M.paint, K.paint(K.blob(H.x, 0.05, H.z, H.r, 311, { detail: 1, squash: 0.5 }), 0xe0c36a, 0.3)); // the pikas' hay, for a later slice's guests
  for (let i = 0; i < 7; i++) { // a ring of stones, cold: where the fire will be
    const a = (i / 7) * Math.PI * 2;
    kit.put('camp', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.2, 0), -25 + Math.cos(a) * 0.7, 0.1, 15.5 + Math.sin(a) * 0.7), 0x8a857b, i * 0.1));
  }
  kit.put('camp', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.12, 0.13, 2.2, 7), -26, 0.13, 19, { roll: Math.PI / 2, yaw: 0.4 }), 0x7a5430, 0)); // a low branch
}

function drawGrove(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.GROVE.forEach((g, i) => {
    const mid = g.h * 0.5;
    kit.put('trees', M.paint, litShade(K.paint(K.place(new THREE.CylinderGeometry(g.r * 1.0, g.r * 1.28, mid, 9, 1, true), g.x, mid / 2, g.z), 0x8c4a30, hash01(g.x, g.z, 3) - 0.5), 0.5, 1.08, 0.34));
    kit.put('trees', M.paint, litShade(K.paint(K.place(new THREE.CylinderGeometry(g.r * 0.62, g.r * 1.0, g.h - mid, 9, 1, true), g.x, mid + (g.h - mid) / 2, g.z), 0x9a5a3a, hash01(g.x, g.z, 4) - 0.5), 0.72, 1.2, 0.34));
    kit.put('trees', M.paint, litShade(K.paint(K.place(new THREE.CylinderGeometry(g.r * 1.28, g.r * 1.45, 1.4, 9, 1, true), g.x, 0.7, g.z), 0x7a3f2a, 0), 0.45, 0.85, 0.3)); // the root flare
    [[g.h - 1.5, 4.4, 8], [g.h + 3.2, 3.3, 7], [g.h + 7, 2.1, 6]].forEach(([y, r, h], k) => kit.put('trees', M.paint, litShade(K.paint(K.place(new THREE.ConeGeometry(r, h, 8, 1, true), g.x, y, g.z), 0x2d5a36, i * 0.2 + k * 0.15), 0.55, 1.25, 0.2)));
  });
}

/** A pine of size s (1 is about 8 m): a stub of trunk and three cones, open at the base. */
function pine(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ tone) {
  const col = PINE[Math.floor(tone * PINE.length) % PINE.length];
  kit.put('trees', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2 * s, 0.3 * s, 2.4 * s, 6, 1, true), x, 1.2 * s, z), 0x5a3f28, 0));
  [[2.6, 1.8, 3.8], [4.5, 1.45, 3.4], [6.2, 1.0, 3]].forEach(([y, r, h], k) => kit.put('trees', M.paint, litShade(K.paint(K.place(new THREE.ConeGeometry(r * s, h * s, 7, 1, true), x, (y + h / 2 - 0.4) * s, z), col, (tone - 0.5) * 0.5 + k * 0.1), 0.52, 1.28, 0.22)));
}

function drawTrees(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const t of P.pines()) pine(kit, M, t.x, t.z, t.s, t.tone);
  for (let i = 0; i < 70; i++) { // the forest beyond the edges (never walked): the south, the west and the east
    const south = i < 40, x = south ? -75 + hash01(i, 1, 91) * 150 : (i % 2 ? -62 : 62) + (hash01(i, 2, 92) - 0.5) * 8;
    const z = south ? 41 + hash01(i, 3, 93) * 12 : -30 + hash01(i, 4, 94) * 66;
    pine(kit, M, x, z, 1.1 + hash01(i, 5, 95) * 0.7, hash01(i, 6, 96));
  }
}

function drawStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ rock) {
  P.boulders().forEach((b, i) => b.r >= 0.3 ? kit.put('stone', rock, graniteBoulder(b.x, b.r * 0.3, b.z, b.r, 400 + i, { hex: P.LOOK.rock[1 + (i % 3)], tone: b.tone - 0.5, detail: b.r >= 1.3 ? 2 : 1, cracks: b.r >= 1 ? 2 : 1 }), { noCast: true }) : kit.put('rocks', M.paint, K.paint(K.blob(b.x, b.r * 0.3, b.z, b.r, 400 + i, { detail: 0, squash: 0.78 }), P.LOOK.rock[1 + (i % 3)], b.tone - 0.5)));
}

/** Slice 2's solid rocks: the three hop stones at the wall's foot (a flat pale cap to hop onto, a crack across it) and the marmot's warm rock. Each is a perch, so each is drawn where the perch stands. */
function drawHopStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const stone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ salt, /** @type {number} */ hex) => {
    kit.put('rocks', M.paint, K.paint(K.blob(x, h * 0.42, z, r * 1.05, salt, { detail: 1, squash: (h * 0.62) / (r * 1.05) }), hex, 0.2));
    kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.78, r * 0.88, 0.14, 8), x, h - 0.07, z), 0xc9c0ae, 0.3));
    kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(r * 0.1, 0.03, r * 1.2), x + r * 0.1, h + 0.005, z, { yaw: salt * 0.7 }), 0x4d443c, 0)); // a crack across the top
  };
  P.HOP_STONES.forEach((st, i) => stone(st.x, st.z, st.r, st.h, 410 + i, P.LOOK.rock[2]));
  stone(14, -6, 0.9, 0.5, 420, 0x9d9382); // the marmot's warm rock (perch 0.5 m)
}

function drawFlora(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const FLOWER = [0xf4d84a, 0xffffff, 0xb78be0, 0xf08ab0, 0xf19a4a];
  for (const f of P.meadowFlora()) {
    if (f.kind === 'flower') kit.put('flora', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.11, 0.3, 4, 1, true), f.x, 0.18, f.z, { roll: Math.PI }), FLOWER[Math.floor(f.tone * FLOWER.length) % FLOWER.length], 0), { noCast: true });
    else kit.put('flora', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.15, 0.55, 4, 1, true), f.x, 0.27, f.z), 0x4f8a3a, f.tone - 0.5), { noCast: true });
  }
}

/** The far half-dome: east, past the edge, its sheer face to the west (towards her), seamed and streaked; and the ridges all round, flat blue, in haze. Fog is off on these: the haze is painted. */
function drawFar(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof graniteMaterials>} */ M) {
  const D = { x: 96, z: -8, r: 40, sy: 1.15 }, HAZE = 0xa9bccb;
  kit.put('far', M.far, K.paint(K.place(new THREE.SphereGeometry(D.r, 20, 10, Math.PI / 2, Math.PI, 0, Math.PI / 2), D.x, 0, D.z, { sy: D.sy }), HAZE, 0), { noCast: true });
  kit.put('far', M.far, K.paint(K.place(new THREE.CircleGeometry(D.r, 20, 0, Math.PI), D.x, 0, D.z, { sy: D.sy, yaw: -Math.PI / 2 }), 0xc9c8c2, 0), { noCast: true }); // the sheer face
  kit.put('far', M.far, K.paint(K.place(new THREE.SphereGeometry(D.r * 1.015, 20, 6, Math.PI / 2, Math.PI, 0, Math.PI / 2), D.x, 0, D.z, { sy: D.sy * 0.3 }), 0x7f9a9a, 0), { noCast: true }); // the forest round its foot, in haze
  kit.put('far', M.far, K.paint(K.place(new THREE.CircleGeometry(D.r, 20, 0, Math.PI), D.x - 0.1, 0, D.z, { sy: D.sy * 0.3, yaw: -Math.PI / 2 }), 0x7f9a9a, 0), { noCast: true });
  for (const [dz, w, h, c] of [[0, 1.4, 44, 0x6c6962], [-12, 4, 28, 0xb5b3ac], [11, 3, 36, 0xb3b1aa], [-24, 2, 22, 0x8b8880], [22, 5, 24, 0xbab8b1]]) { // the seam and streaks
    kit.put('far', M.far, K.paint(K.place(new THREE.PlaneGeometry(w, h), D.x - 0.25, h / 2 + (h < 30 ? 6 : 0), D.z + dz, { yaw: -Math.PI / 2 }), c, 0), { noCast: true });
  }
  const ridges = [[-110, 120, 60, 24], [-60, 125, 70, 30], [0, 128, 80, 26], [60, 124, 66, 32], [115, 118, 70, 28], [-135, 40, 60, 30], [-132, -30, 66, 34], [140, 60, 58, 26], [150, -60, 60, 30]];
  ridges.forEach(([x, z, r, h], i) => kit.put('far', M.far, K.paint(K.place(new THREE.ConeGeometry(r, h, 7, 1, true), x, h / 2 - 1, z, { yaw: i }), i % 2 ? 0xa4bbcf : 0xb3c7d8, 0), { noCast: true }));
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = graniteMaterials();
    const kit = K.createKit('graniteb');
    drawOverlook(kit, M);
    drawClimb(kit, M);
    drawBridge(kit, M);
    const rock = graniteRockMaterial();
    drawCamp(kit, M, rock);
    drawGrove(kit, M);
    drawTrees(kit, M);
    drawStones(kit, M, rock);
    drawHopStones(kit, M);
    drawFlora(kit, M);
    drawFar(kit, M);
    addKit(scene, kit);
  },
  colliders: () => [],
  wall: drawWallFace, // the great wall's rock (granitewallface.js); granitewall.js's drawWall hands over to it
});
