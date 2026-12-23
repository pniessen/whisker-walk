// Night Market, stage b: the drawn place. The tenement blocks and fronts with their lit windows, the gate arch, the lantern tree, the stalls with their awnings and goods, the iron stairs with their rails and mezzanine
// awnings, the roof with its tanks, washing lines and pipes, the temple step (a step, a bench, closed doors, one lantern) and the lantern field: ONE instanced mesh of paper lanterns, their cords and one merged mesh of
// light pools. Every number is nightmarketplan.js's. Fills ST.b when it loads (nightmarketstages.js); nightmarket.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and
// merged by bucket (hollowkit.js): a handful of meshes. No random number. Nothing casts a shadow (a low evening sun and 4 m blocks would black out the lanes: the Market Square's rule).
import * as THREE from 'three';
import { ST } from './nightmarketstages.js';
import * as P from './nightmarketplan.js';
import * as K from './hollowkit.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { createNightmarketLife } from './nightmarketlife.js';
import { addWashSway } from './nightmarketwash.js';
import { addRockBark, rockBarkTier } from './nightmarketrock.js'; import { addLandmark, landmarkTier } from './nightmarketlandmark.js'; // the texture pass (worn stone, wood, plaster) and the landmark pass (gate, tree, roofs, timber): one mesh each
import { createNightmarketGround } from './nightmarketground.js'; import { addFront, frontTier } from './nightmarketfront.js'; import { addShade, shadeTier } from './nightmarketshade.js'; // the light and colour pass: soft shade where things meet the ground (one mesh)
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/nightmarket.js'; // the small things, finds, animals and strays

const WALL = [0x54464e, 0x4a4256, 0x56463e, 0x424c56], TRIM = 0x2e2830, WOOD = 0x5a3e2c, IRON = 0x34383e, TANK = 0x6a7c84, RED = 0xa8402e, CLOTH = [0xc46a3a, 0x3a7a8a, 0xd0a040, 0x7a9a4a, 0xb85a7a];
const WINDOW = [0xffb040, 0xff9a30, 0xffc860]; // lit windows, painted: glow without a light
const BLOCK_H = 4.2, FRONT_H = 9;
const GOODS = { 'noodles with greens': 0xe8d9a0, 'bean buns': 0xf2e8d0, 'sweet potato': 0xb8602a, 'fruit on sticks': 0xd8503c, 'shaved ice with fruit': 0xdce8f0, tea: 0x6a8a52, 'paper lanterns': 0xe8a13c };

/** @typedef {{ paint: THREE.Material, glow: THREE.Material, pool: THREE.Material }} Mats */
/** @type {(kit: K.Kit, M: Mats, bucket: string, w: number, h: number, d: number, x: number, y: number, z: number, hex: number, o?: { yaw?: number, pitch?: number, roll?: number, jit?: number, cast?: boolean }) => void} */
const box = (kit, M, bucket, w, h, d, x, y, z, hex, o = {}) => kit.put(bucket, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, o.jit ?? 0), { noCast: !o.cast });
/** @type {(kit: K.Kit, M: Mats, bucket: string, rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, hex: number, cast?: boolean) => void} */
const cyl = (kit, M, bucket, rt, rb, h, seg, x, y, z, hex, cast = false) => kit.put(bucket, M.paint, K.paint(K.place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z), hex), { noCast: !cast });
/** A lit window quad on a face: `face` is the way the face points, 'n' (-z), 's' (+z), 'e' (+x) or 'w' (-x). */
function win(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {string} */ face, /** @type {number} */ k) {
  const yaw = face === 's' ? 0 : face === 'n' ? Math.PI : face === 'e' ? Math.PI / 2 : -Math.PI / 2;
  const off = 0.04, dx = face === 'e' ? off : face === 'w' ? -off : 0, dz = face === 's' ? off : face === 'n' ? -off : 0;
  kit.put('windows', M.glow, K.paint(K.place(new THREE.PlaneGeometry(0.75, 1.0), x + dx, y, z + dz, { yaw }), WINDOW[k % WINDOW.length], hash01(x, z, 5) - 0.5), { noCast: true });
}
/** Rows of lit windows along one face of a wall, from (x0, z0) to (x1, z1), two storeys, with a few dark ones (a hash of the spot). */
function windowRow(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {string} */ face, /** @type {number} */ top) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 2.4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    for (let row = 0; row < Math.max(1, Math.floor((top - 1.2) / 2.6)); row++) if (hash01(x, z + row, 7) > 0.18) win(kit, M, x, 2.3 + row * 2.6, z, face, i + row);
  }
}

/** Adds the kit's merged meshes; the ones that cast nothing are tagged noCast, so the walk's shadow sweep (render/rig.js) leaves them out too. */
function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; if (m.name === 'nightmarket:wash') addWashSway(m); scene.add(m); }
}

function drawBlocks(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.NIGHTMARKET_BOUNDS;
  P.BLOCKS.forEach((bl, i) => {
    const w = bl.x1 - bl.x0, d = bl.z1 - bl.z0, cx = (bl.x0 + bl.x1) / 2, cz = (bl.z0 + bl.z1) / 2, h = bl.h ?? BLOCK_H;
    box(kit, M, 'walls', w - 0.04, h, d - 0.04, cx, h / 2, cz, WALL[i % WALL.length], { jit: (i % 3) - 1 });
    box(kit, M, 'walls', w + 0.3, 0.3, d + 0.3, cx, h + 0.15, cz, TRIM); // the eaves
    if (h < 2) return; // a low lane-end wall has no windows
    if (bl.z0 > B.minZ + 0.1 && w > 3) windowRow(kit, M, bl.x0 + 0.5, bl.z0, bl.x1 - 0.5, bl.z0, 'n', h); // faces the lane to the north
    if (bl.z1 < B.maxZ - 0.1 && w > 3) windowRow(kit, M, bl.x0 + 0.5, bl.z1, bl.x1 - 0.5, bl.z1, 's', h);
    if (bl.x0 > B.minX + 0.1 && d > 3) windowRow(kit, M, bl.x0, bl.z0 + 0.5, bl.x0, bl.z1 - 0.5, 'w', h);
    if (bl.x1 < B.maxX - 0.1 && d > 3) windowRow(kit, M, bl.x1, bl.z0 + 0.5, bl.x1, bl.z1 - 0.5, 'e', h);
  });
  // the tenement fronts on all four edges, 4.5 m beyond the walkable box (the follow camera never meets them): lit window faces, no doors, no landmark
  const GAP = 4.5, T = 3, long = B.maxX - B.minX + 2 * (GAP + T);
  for (const s of [-1, 1]) {
    const edge = s < 0 ? B.minZ : B.maxZ, z = edge + s * (GAP + T / 2);
    box(kit, M, 'far', long, FRONT_H, T, 0, FRONT_H / 2, z, WALL[1], { jit: s });
    windowRow(kit, M, B.minX - GAP, edge + s * GAP, B.maxX + GAP, edge + s * GAP, s < 0 ? 's' : 'n', FRONT_H);
    const x = s * (B.maxX + GAP + T / 2);
    box(kit, M, 'far', T, FRONT_H, B.maxZ - B.minZ + 2 * GAP - 0.4, x, FRONT_H / 2, 0, WALL[2], { jit: s });
    windowRow(kit, M, s * (B.maxX + GAP), B.minZ - GAP, s * (B.maxX + GAP), B.maxZ + GAP, s < 0 ? 'e' : 'w', FRONT_H);
  }
  for (const f of P.FAR_SHAPES) box(kit, M, 'far', 9, 16, 6, f.x, 8, f.z - 8, WALL[3]); // lit tenement silhouettes behind the fronts
}

function drawGate(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.Vector3[]} */ lamps) {
  const G = P.GATE;
  for (const s of [-1, 1]) cyl(kit, M, 'gate', 0.2, 0.26, 3.6, 8, G.x + s * (G.wide / 2), 1.8, G.z, WOOD);
  box(kit, M, 'gate', G.wide + 0.9, 0.3, 0.4, G.x, 3.7, G.z, WOOD); // the lintel
  kit.put('gate', M.paint, K.paint(K.place(new THREE.TorusGeometry(G.wide / 2, 0.08, 5, 14, Math.PI), G.x, 3.7, G.z), TRIM), { noCast: true });
  kit.put('gate', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.55, 12), G.x, 4.5, G.z + 0.22), 0xd8b050), { noCast: true }); // the painted sign: a plain sun-disc, no writing
  for (let k = 0; k < 5; k++) lamps.push(new THREE.Vector3(G.x - G.wide / 2 + (G.wide * k) / 4, 3.3 - 0.25 * Math.sin((Math.PI * k) / 4), G.z + 0.1));
}

function drawTree(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.Vector3[]} */ lamps) {
  const T = P.LANTERN_TREE;
  cyl(kit, M, 'gate', 0.07, 0.12, 4.2, 6, T.x, 2.1, T.z, WOOD);
  kit.put('gate', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.95, 0.04, 4, 14), T.x, 3.7, T.z, { pitch: Math.PI / 2 }), TRIM), { noCast: true });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; lamps.push(new THREE.Vector3(T.x + Math.cos(a) * 0.95, 3.4, T.z + Math.sin(a) * 0.95)); }
  cyl(kit, M, 'gate', 0.7, 0.8, 0.12, 10, T.x, 0.06, T.z, TRIM); // the tree's low plinth
}

/** The way a stall faces (its awning leans toward the lane): [dx, dz]. */
const FACING = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
function drawStalls(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.Vector3[]} */ lamps) {
  P.STALLS.forEach((s, i) => {
    const [fx, fz] = FACING[/** @type {'N' | 'S' | 'W' | 'E'} */ (s.side)], yaw = Math.atan2(fx, fz), c = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (/** @type {number} */ lx, /** @type {number} */ lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]; // local (across, toward the lane) to the world
    const cloth = CLOTH[i % CLOTH.length];
    const put = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ lx, /** @type {number} */ y, /** @type {number} */ lz, /** @type {number} */ hex, /** @type {number} */ pitch = 0) => {
      const [x, z] = at(lx, lz);
      box(kit, M, 'stalls', w, h, d, x, y, z, hex, { yaw, pitch, jit: (i % 3) - 1 });
    };
    put(1.5, 0.85, 0.9, 0, 0.425, 0.1, WOOD); // the counter
    put(1.56, 0.06, 0.96, 0, 0.88, 0.1, cloth); // its cloth top
    for (const sx of [-0.7, 0.7]) { put(0.07, 2.3, 0.07, sx, 1.15, 0.5, WOOD); put(0.07, 2.5, 0.07, sx, 1.25, -0.55, WOOD); } // the posts
    put(1.7, 0.05, 1.5, 0, 2.55, 0, cloth, 0.12); // the awning: a striped cloth tilted toward the lane
    put(1.7, 0.06, 0.4, 0, 2.1, 0.78, hash01(s.x, s.z, 3) > 0.5 ? 0xf0e0c0 : cloth); // its valance
    const goods = GOODS[/** @type {keyof typeof GOODS} */ (s.goods)] ?? 0xe8d9a0;
    for (let k = 0; k < 4; k++) {
      const [x, z] = at(-0.55 + k * 0.37, 0.1);
      if (s.goods === 'paper lanterns') lamps.push(new THREE.Vector3(x, 1.55 + (k % 2) * 0.2, z));
      else if (s.goods === 'fruit on sticks' || s.goods === 'shaved ice with fruit') kit.put('goods', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.1, 0.3, 6), x, 1.05, z), k % 2 ? goods : 0xe86a4a), { noCast: true });
      else if (s.goods === 'tea') cyl(kit, M, 'goods', 0.12, 0.16, 0.3, 8, x, 1.05, z, k % 2 ? 0x6a8a52 : 0xd8c8a0);
      else kit.put('goods', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.15, 7, 5), x, 1.04, z, { sy: 0.7 }), goods, k - 1.5), { noCast: true });
    }
    const [lx, lz] = at(0, 0.5);
    lamps.push(new THREE.Vector3(lx, 2.2, lz)); // a lantern under every awning
  });
}

/** A prism under a ramp: its top follows `h(u)` between u0 and u1, extruded `w` wide. */
function rampPrism(/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ w) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(u0, 0), new THREE.Vector2(u0, y0), new THREE.Vector2(u1, y1), new THREE.Vector2(u1, 0)]), { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  return g;
}

function drawStairs(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.STAIR_RUN, G = P.NIGHTMARKET_GROUND;
  const n = 38, len = R.z0 - R.zTurn;
  for (let k = 0; k < n; k++) { // iron treads, each a hair under the ramp the cat walks
    const z = R.z0 - (k + 0.5) * (len / n);
    box(kit, M, 'iron', R.w - 0.1, 0.07, len / n - 0.06, R.x, G.y(R.x, z) - 0.05, z, IRON, { jit: k % 3 });
  }
  for (let k = 0; k < 6; k++) { // the turn's treads, west to the roof
    const x = R.x - 0.3 - k * 0.55;
    if (x < R.roofX) break;
    box(kit, M, 'iron', 0.5, 0.07, R.w - 0.1, x, G.y(x, R.z1) - 0.05, R.z1, IRON);
  }
  for (const s of [-1, 1]) {
    const x = R.x + s * (R.w / 2 - 0.05), y0 = 0.95, y1 = R.upAtTurn + 0.95, mid = (R.z0 + R.z1) / 2, run = Math.hypot(len, R.upAtTurn);
    box(kit, M, 'iron', 0.05, 0.05, run, x, (y0 + y1) / 2 - 0.45, mid, IRON, { pitch: -Math.atan2(R.upAtTurn, len) }); // the rail, tilted with the ramp
    for (let z = R.z0 - 0.5; z > R.z1; z -= 2.5) {
      const y = G.y(R.x, z);
      cyl(kit, M, 'iron', 0.03, 0.03, 0.95, 4, x, y + 0.47, z, IRON); // the rail posts
      if (y > 0.8) cyl(kit, M, 'iron', 0.05, 0.05, y, 5, x, y / 2, z, IRON); // and the legs it stands on
    }
  }
  box(kit, M, 'iron', R.w - 0.2, 0.06, 0.5, R.x, 2.45, -18.35 + 0.05, 0x8a7a68); // the mezzanine landing's plate
  const mz = P.CLIMB[0].z;
  for (let k = 0; k < 3; k++) box(kit, M, 'awning', 0.62, 0.05, 2.6, -19.3 + k * 0.62, 2.9 - k * 0.04, mz, k % 2 ? 0xf0e0c0 : 0xc46a3a, { roll: -0.1 }); // the mezzanine awnings, striped, standing out from the wall at the level of the landing
}

function drawRoof(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.ROOF, cx = (R.xMin + R.xMax) / 2, cz = (R.zMin + R.zMax) / 2, w = R.xMax - R.xMin, d = R.zMax - R.zMin;
  box(kit, M, 'walls', w, R.up - 0.2, d, cx, (R.up - 0.2) / 2, cz, WALL[0]); // the house under the roof
  box(kit, M, 'walls', w, 0.2, d, cx, R.up - 0.1, cz, 0x8a7a76); // the roof's floor
  windowRow(kit, M, R.xMin + 0.5, R.zMax, R.xMax - 0.5, R.zMax, 's', R.up);
  windowRow(kit, M, R.xMax, R.zMin + 0.5, R.xMax, R.zMax - 0.5, 'e', R.up);
  const rim = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ww, /** @type {number} */ dd) => box(kit, M, 'walls', ww, 0.5, dd, x, R.up + 0.25, z, TRIM);
  rim(cx, R.zMax - 0.1, w, 0.2); rim(R.xMin + 0.1, cz, 0.2, d); rim(cx, R.zMin + 0.1, w - 3, 0.2); // the low parapet on three sides
  rim(R.xMax - 0.1, (R.zMax - 1.2 + (R.zMin + 4)) / 2 - 0.2, 0.2, R.zMax - 1.2 - (R.zMin + 4)); // the east edge, open at the stairs' arrival
  P.ROOF_TANKS.forEach((t, i) => { // the three water tanks, on legs, with lids
    for (const [lx, lz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) cyl(kit, M, 'tanks', 0.06, 0.06, 0.7, 4, t.x + lx, R.up + 0.35, t.z + lz, IRON);
    cyl(kit, M, 'tanks', t.r * 0.95, t.r * 0.95, 1.5, 12, t.x, R.up + 1.45, t.z, TANK, true);
    kit.put('tanks', M.paint, K.paint(K.place(new THREE.ConeGeometry(t.r, 0.5, 12), t.x, R.up + 2.45, t.z), 0x56626a), { noCast: false });
    cyl(kit, M, 'pipes', 0.06, 0.06, 1.4, 5, t.x + t.r + 0.1, R.up + 0.9, t.z, IRON); // a pipe down the tank's side
    if (i < 2) box(kit, M, 'pipes', 2.2, 0.1, 0.1, t.x + 1, R.up + 0.3, t.z + 1.4, IRON); // and one along the floor
  });
  for (const l of P.WASH_LINES) { // the two washing lines: posts and a cord
    for (const z of [l.z0, l.z1]) cyl(kit, M, 'wash', 0.04, 0.04, 2.2, 5, l.x, R.up + 1.1, z, WOOD);
    box(kit, M, 'wash', 0.02, 0.02, l.z1 - l.z0 > 0 ? l.z1 - l.z0 : l.z0 - l.z1, l.x, R.up + 2.1, (l.z0 + l.z1) / 2, 0x4a4036);
  }
  P.washingLines().forEach((p, i) => box(kit, M, 'wash', 0.04, 0.45 + p.s, 0.4 + p.s, p.x, R.up + 1.65, p.z, p.colour, { jit: (i % 3) - 1 })); // a hung piece of washing
}

function drawTemple(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.Vector3[]} */ lamps) {
  const T = P.TEMPLE, E = P.TEMPLE_RAMP, w = T.xMax - T.xMin, d = T.zMax - T.zMin;
  box(kit, M, 'stone', w, T.up, d, (T.xMin + T.xMax) / 2, T.up / 2, (T.zMin + T.zMax) / 2, 0x8a8078); // the step: a wide stone floor 1.2 m up
  const steps = 12;
  for (let i = 0; i < steps; i++) { // the wide shallow steps in front: twelve low risers on the ramp the cat walks
    const x0 = E.x0 + (i * (E.x1 - E.x0)) / steps, x1 = E.x0 + ((i + 1) * (E.x1 - E.x0)) / steps, top = (T.up * (i + 0.5)) / steps;
    box(kit, M, 'stone', x1 - x0, top, E.w, (x0 + x1) / 2, top / 2, E.z, i % 2 ? 0x968c84 : 0x8a8078);
  }
  box(kit, M, 'walls', w, 4.2 - T.up, 0.5, (T.xMin + T.xMax) / 2, T.up + (4.2 - T.up) / 2, T.zMin - 0.15, WALL[2]); // the back wall
  box(kit, M, 'walls', 3.6, 0.3, 1.6, 30, 4.3, T.zMin + 0.3, TRIM, { pitch: 0.12 }); // the eaves over the doors
  box(kit, M, 'doors', 2.4, 2.6, 0.12, 30, T.up + 1.3, T.zMin + 0.1, RED); // the closed red doors: no figure, no sign, no writing
  box(kit, M, 'doors', 0.06, 2.6, 0.16, 30, T.up + 1.3, T.zMin + 0.08, 0x3a2a28); // where the two leaves meet
  box(kit, M, 'doors', 2.7, 0.14, 0.2, 30, T.up + 2.7, T.zMin + 0.1, 0x3a2a28); // the frame's top
  box(kit, M, 'wood', 1.6, 0.1, 0.5, 25.5, T.up + 0.5, -24.4, WOOD); // the bench: its seat...
  for (const sx of [-0.7, 0.7]) box(kit, M, 'wood', 0.1, 0.5, 0.45, 25.5 + sx, T.up + 0.25, -24.4, WOOD); // ...and its two ends
  lamps.push(new THREE.Vector3(28.3, T.up + 2.6, T.zMin + 0.7)); // the one lantern, beside the doors
}

/** A soft pool of light on the floor: a centre, a half ring and a black rim (added light, so black adds nothing and the pool fades into the stone), 12 segments, 36 triangles. */
function softPool(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex) {
  const SEG = 12, c = new THREE.Color(hex), pos = [x, 0.05, z], col = [c.r * 0.4, c.g * 0.4, c.b * 0.4], idx = [];
  for (const [k, f] of [[0.5, 0.25], [1, 0]]) for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    pos.push(x + Math.cos(a) * r * k, 0.05, z + Math.sin(a) * r * k);
    col.push(c.r * f, c.g * f, c.b * f);
  }
  for (let i = 0; i < SEG; i++) {
    const n = (i + 1) % SEG, a0 = 1 + i, a1 = 1 + n, b0 = 1 + SEG + i, b1 = 1 + SEG + n;
    idx.push(0, a1, a0, a0, a1, b1, a0, b1, b0); // the fan, then the ring (both facing up)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const flat = g.toNonIndexed();
  flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
  g.dispose();
  return flat;
}

/** The lantern field: one instanced mesh of paper lanterns (per-instance colour), the cords they hang from, and one merged mesh of light pools on the floor. */
function drawLanterns(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.Vector3[]} */ lamps) {
  const strings = P.lanternStrings();
  /** @type {{ p: THREE.Vector3, s: number, colour: number }[]} */
  const all = lamps.map((p, i) => ({ p, s: 0.22, colour: [0xe8a13c, 0xd85f4a, 0xe8c14a][i % 3] }));
  for (const st of strings) {
    const yaw = Math.atan2(st.ax, st.az);
    box(kit, M, 'cords', st.half * 2, 0.03, 0.03, st.x, 3.35, st.z, 0x2a2420, { yaw: yaw + Math.PI / 2 }); // the cord across the lane
    for (let k = 0; k < 4; k++) {
      const u = -st.half * 0.75 + (st.half * 1.5 * k) / 3;
      all.push({ p: new THREE.Vector3(st.x + st.ax * u, 3.05 + 0.1 * Math.abs(u) * 0, st.z + st.az * u), s: st.s, colour: k % 2 ? st.colour : 0xe8a13c });
    }
    kit.put('pools', M.pool, softPool(st.x, st.z, 2.2, 0xffa860), { noCast: true }); // a warm pool of light on the stone, soft at its edge
  }
  const geo = new THREE.SphereGeometry(1, 6, 3); // 24 triangles
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), all.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  all.forEach((l, i) => {
    m.compose(l.p, new THREE.Quaternion(), new THREE.Vector3(l.s * 0.8, l.s * 1.0, l.s * 0.8));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setHex(l.colour));
  });
  mesh.name = 'nightmarket:lanterns';
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
}

function draw(/** @type {THREE.Scene} */ scene) {
  const M = {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, emissive: 0x3a2a30 }), // a warm glow of bounce light: the shade side of a wall is never black
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    pool: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  const kit = K.createKit('nightmarket');
  /** @type {THREE.Vector3[]} */
  const lamps = [];
  drawBlocks(kit, M); drawGate(kit, M, lamps); drawTree(kit, M, lamps); drawStalls(kit, M, lamps); drawStairs(kit, M); drawRoof(kit, M); drawTemple(kit, M, lamps);
  drawLanterns(scene, kit, M, lamps); addRockBark(scene); addLandmark(scene); addShade(scene); addFront(scene);
  scene.add(createNightmarketGround().group); // the lanes' paving, puddles and litter (nightmarketground.js); the life trims it by tier
  addKit(scene, kit);
}

ST.b = Object.freeze({ draw, lively: livelyStage(LIVELY), life: (/** @type {Parameters<typeof createNightmarketLife>[0]} */ ctx) => { rockBarkTier(ctx.scene, ctx.tier); landmarkTier(ctx.scene, ctx.tier); shadeTier(ctx.scene, ctx.tier); frontTier(ctx.scene, ctx.tier); return createNightmarketLife(ctx); } });
