// Temple Garden, stage b: the drawn pieces of the place. The wall and its doorway of a gate, the pond's bank stones and the nine stepping stones, the bamboo grove (the plan's 160 poles), the seven
// lanterns, the tea house (templegardenhouse.js), the moss garden, the raked sand, the bench, the heron's rock, the maple and the two pines. Fills ST.b when it loads (templegardenstages.js);
// templegarden.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and merged by colour into a handful of meshes. Every number is templegardenplan.js's.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { ST } from './templegardenstages.js';
import * as P from './templegardenplan.js';
import * as K from './hollowkit.js';
import { drawTeaHouse } from './templegardenhouse.js';
import { hash01 } from './hashmath.js';
import { createTemplegardenLife } from './templegardenlife.js';

const L = P.LOOK;
const B = P.TEMPLEGARDEN_BOUNDS;
const SAND_LINE = 0xcdc4a6, MAPLE_RED = 0xc4452c, PINE = 0x4d6b45, BARK = 0x6b5a48, LEAF = 0x6f9a4a, GLASS = 0xffe9b0;

const putBox = (/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat, /** @type {string} */ key, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, yaw = 0) => kit.put(key, mat, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, { yaw }), hex, 0));

/** The bounds' own edge: a low bamboo fence (0.5 m, so the camera trailing behind her sees over it), open at the gate; and, 6.5 m beyond it, the tile-capped mud wall (the camera never goes past 4.5 m) with the gate's posts and beam in it, in line with the fence's gap. */
function drawWall(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const { h, t, off } = P.WALL, gx = P.GATE.w / 2, F = 0.5;
  const fence = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1)), yaw = -Math.atan2(z1 - z0, x1 - x0);
    putBox(kit, mat, 'fence', Math.hypot(x1 - x0, z1 - z0), 0.06, 0.07, (x0 + x1) / 2, F * 0.8, (z0 + z1) / 2, L.bamboo, yaw);
    putBox(kit, mat, 'fence', Math.hypot(x1 - x0, z1 - z0), 0.06, 0.07, (x0 + x1) / 2, F * 0.35, (z0 + z1) / 2, L.bamboo, yaw);
    for (let i = 0; i <= n; i++) putBox(kit, mat, 'fence', 0.09, F, 0.09, x0 + ((x1 - x0) * i) / n, F / 2, z0 + ((z1 - z0) * i) / n, 0x8a7a52);
  };
  const o = 0.3; // the fence stands just outside the bounds, where she cannot stand in it
  fence(B.minX - o, B.minZ - o, B.maxX + o, B.minZ - o); fence(B.minX - o, B.minZ - o, B.minX - o, B.maxZ + o); fence(B.maxX + o, B.minZ - o, B.maxX + o, B.maxZ + o);
  fence(B.minX - o, B.maxZ + o, -gx - 0.5, B.maxZ + o); fence(gx + 0.5, B.maxZ + o, B.maxX + o, B.maxZ + o);
  const x0 = B.minX - off, x1 = B.maxX + off, z0 = B.minZ - off, z1 = B.maxZ + off;
  const run = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ z) => { // an east-west stretch
    putBox(kit, mat, 'wall', b - a, h, t, (a + b) / 2, h / 2, z, L.wall);
    putBox(kit, mat, 'cap', b - a + 0.1, 0.16, t + 0.22, (a + b) / 2, h + 0.08, z, L.roof);
  };
  const side = (/** @type {number} */ x) => { // a north-south stretch
    putBox(kit, mat, 'wall', t, h, z1 - z0, x, h / 2, (z0 + z1) / 2, L.wall);
    putBox(kit, mat, 'cap', t + 0.22, 0.16, z1 - z0 + 0.1, x, h + 0.08, (z0 + z1) / 2, L.roof);
  };
  run(x0, x1, z0); run(x0, -gx, z1); run(gx, x1, z1); side(x0); side(x1);
  const gz = z1; // the gate stands in the far wall (a gate in the fence line would sit at the camera, which trails 4.5 m behind her at the spawn): two posts, a crossbeam and a little roof; nothing to open
  for (const s of [-1, 1]) putBox(kit, mat, 'gate', 0.3, 2.5, 0.3, s * (gx + 0.15), 1.25, gz, L.timber);
  putBox(kit, mat, 'gate', P.GATE.w, 0.26, 0.3, 0, 2.3, gz, L.timber); // a lintel between the posts, not across them: this is a roofed doorway in a wall (no torii)
  const roof = new THREE.ConeGeometry(1, 0.75, 4);
  roof.rotateY(Math.PI / 4);
  kit.put('cap', mat, K.paint(K.place(roof, 0, 2.43 + 0.375, gz, { sx: (P.GATE.w + 1.5) / Math.SQRT2, sz: 1.5 / Math.SQRT2 }), L.roof, 0)); // a small hipped tile roof over it
}

/** Bank stones round the pond's outline (the rect's four sides between the rock islands, and each island's inward arc), a heap of boulders on every island, and the nine stepping stones with their moss caps. */
function drawPond(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const W = P.POND, [d] = P.WATERS[0].decks, isl = P.POND_ISLANDS, spots = /** @type {number[][]} */ ([]);
  const onIsland = (/** @type {number} */ x, /** @type {number} */ z) => isl.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.3);
  const add = (/** @type {number} */ x, /** @type {number} */ z) => { if (!onIsland(x, z)) spots.push([x, z]); };
  for (let x = W.minX + 1; x <= W.maxX - 1; x += 1.25) { add(x, W.minZ - 0.1); add(x, W.maxZ + 0.1); }
  for (let z = W.minZ + 1; z <= W.maxZ - 1; z += 1.25) { add(W.minX - 0.1, z); add(W.maxX + 0.1, z); }
  for (const o of isl) {
    const sx = o.x < W.minX + 1 ? 1 : -1, sz = o.z < W.minZ + 1 ? 1 : -1; // the way into the pond
    for (let a = 0; a <= 1.0001; a += 0.18) spots.push([o.x + sx * Math.cos(a * Math.PI / 2) * (o.r + 0.12), o.z + sz * Math.sin(a * Math.PI / 2) * (o.r + 0.12)]);
    [[0, 0, 1.1], [0.7 * sx, 0.4 * sz, 0.7], [0.2 * sx, 0.8 * sz, 0.6]].forEach(([dx, dz, r], i) => kit.put('boulder', mat, K.paint(K.blob(o.x + dx, r * 0.4, o.z + dz, r, 180 + i + Math.round(o.x), { squash: 0.8 }), L.stone, i - 1)));
  }
  spots.forEach(([x, z], i) => {
    if (Math.hypot(x - d.x1, z - d.z1) < 1.4 || Math.hypot(x - d.x2, z - d.z2) < 1.4) return; // the landings stay open
    const r = 0.36 + hash01(x, z, 71) * 0.3, jx = (hash01(x, z, 72) - 0.5) * 0.4, jz = (hash01(x, z, 73) - 0.5) * 0.4;
    kit.put('bank', mat, K.paint(K.place(new THREE.IcosahedronGeometry(r, 0), x + jx, r * 0.1, z + jz, { sy: 0.35, yaw: hash01(x, z, 74) * 6 }), L.stone, hash01(x, z, 75) * 2 - 1 + (i % 3) * 0.2));
  });
  P.STONES.forEach((s, i) => {
    kit.put('step', mat, K.paint(K.place(new THREE.CylinderGeometry(s.r * 0.9, s.r, 0.28, 8), s.x, P.STONE_TOP - 0.14, s.z, { yaw: i }), L.stone, i % 2 ? 0.6 : -0.4));
    kit.put('moss', mat, K.paint(K.place(new THREE.CircleGeometry(s.r * 0.62, 8), s.x + 0.05, P.STONE_TOP + 0.006, s.z - 0.04, { pitch: -Math.PI / 2 }), L.moss, i % 3 - 1));
  });
}

/** The 160 bamboo poles: a six-sided pole, three node rings and two leaf cones each (about 70 triangles). */
function drawBamboo(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  for (const p of P.bambooPoles()) {
    const r = 0.05 + (p.h - 4) * 0.008, tone = hash01(p.x, p.z, 81) * 2 - 1;
    kit.put('pole', mat, K.paint(K.place(new THREE.CylinderGeometry(r * 0.8, r, p.h, 6, 1, true), p.x, p.h / 2, p.z, { yaw: p.yaw }), L.bamboo, tone));
    for (const f of [0.25, 0.5, 0.75]) kit.put('node', mat, K.paint(K.place(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.05, 6, 1, true), p.x, p.h * f, p.z), 0x9bb06a, tone));
    for (let k = 0; k < 2; k++) kit.put('leaf', mat, K.paint(K.place(new THREE.ConeGeometry(0.4, 0.8, 5), p.x + (k ? 0.14 : -0.1), p.h - 0.25 - k * 0.6, p.z + (k ? -0.08 : 0.1), { yaw: k }), LEAF, tone + k * 0.4));
  }
}

/** Seven stone lanterns: a foot, a post, a lit glass box (the garden's only lights) and a small roof. */
function drawLanterns(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat, /** @type {THREE.Material} */ glow) {
  P.LANTERNS.forEach((l, i) => {
    kit.put('lantern', mat, K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 6), l.x, 0.07, l.z), L.stone, i % 2));
    kit.put('lantern', mat, K.paint(K.place(new THREE.CylinderGeometry(0.075, 0.09, 0.42, 6), l.x, 0.35, l.z), L.stone, 0));
    kit.put('glass', glow, K.paint(K.place(new THREE.BoxGeometry(0.26, 0.26, 0.26), l.x, 0.69, l.z), GLASS, 0));
    kit.put('lantern', mat, K.paint(K.place(new THREE.ConeGeometry(0.28, 0.2, 4), l.x, 0.92, l.z, { yaw: Math.PI / 4 }), L.stone, -0.5));
  });
}

/** The moss garden: twelve soft mounds, five boulders, three little stone basins. */
function drawMoss(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  for (const m of P.mossMounds()) kit.put('mound', mat, K.paint(K.place(new THREE.SphereGeometry(m.r * 1.5, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), m.x, 0, m.z, { sy: 0.15 }), L.moss, hash01(m.x, m.z, 91) * 2 - 1));
  P.BOULDERS.forEach((o, i) => kit.put('boulder', mat, K.paint(K.blob(o.x, o.r * 0.5, o.z, o.r * 1.05, 120 + i, { squash: 0.85 }), L.stone, i % 2 - 0.5)));
  for (const s of P.BASINS) {
    kit.put('boulder', mat, K.paint(K.place(new THREE.CylinderGeometry(s.r * 1.1, s.r * 1.3, 0.34, 8), s.x, 0.17, s.z), L.stone, 0.3));
    kit.put('basin', mat, K.paint(K.place(new THREE.CircleGeometry(s.r * 0.85, 8), s.x, 0.345, s.z, { pitch: -Math.PI / 2 }), L.water, 0));
  }
}

/** Raked sand: long pale lines along x, broken where a rock stands or a path crosses; three flat ripple rings round each of the three rocks; the rocks themselves. */
function drawSand(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const S = P.SAND, R = 2.5;
  for (let z = S.minZ + 1.3; z < S.maxZ - 0.4; z += 0.45) {
    /** @type {number | null} */ let x0 = null;
    for (let x = S.minX + 0.3; x <= S.maxX - 0.3 + 1e-6; x += 0.5) {
      const free = x < S.maxX - 0.3 && P.pathGap(x, z) > 0.2 && !P.SAND_ROCKS.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + R);
      if (free && x0 === null) x0 = x;
      if (!free && x0 !== null) { if (x - x0 > 0.6) putBox(kit, mat, 'rake', x - 0.5 - x0, 0.03, 0.07, (x0 + x - 0.5) / 2, 0.015, z, SAND_LINE); x0 = null; }
    }
  }
  for (const k of P.SAND_ROCKS) {
    for (let n = 0; n < 3; n++) kit.put('rake', mat, K.paint(K.place(new THREE.RingGeometry(k.r + 0.45 + n * 0.5, k.r + 0.52 + n * 0.5, 28), k.x, 0.02, k.z, { pitch: -Math.PI / 2 }), SAND_LINE, 0));
    kit.put('boulder', mat, K.paint(K.blob(k.x, k.r * 0.45, k.z, k.r * 1.15, 140 + Math.round(k.x), { squash: 0.8 }), L.stone, -0.3));
  }
}

/** The grove's stone bench, the heron's flat rock, the maple (red) and the two pines. */
function drawGardenTrees(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const Bn = P.BENCH;
  putBox(kit, mat, 'boulder', 1.3, 0.18, 0.55, Bn.x, 0.42, Bn.z, L.stone);
  for (const s of [-0.45, 0.45]) putBox(kit, mat, 'boulder', 0.2, 0.34, 0.5, Bn.x + s, 0.17, Bn.z, L.stone);
  const H = P.HERON_ROCK;
  kit.put('boulder', mat, K.paint(K.blob(H.x, 0.2, H.z, H.r * 1.1, 160, { squash: 0.6 }), 0x8f8c84, 0));
  const M = P.MAPLE;
  K.autumnTree(kit, /** @type {K.Mats} */ (/** @type {unknown} */ ({ paint: mat })), M.x, M.z, M.s, MAPLE_RED, 0.2, { leafy: 4 });
  for (const t of P.PINES) {
    kit.put('bark', mat, K.paint(K.place(new THREE.CylinderGeometry(0.16 * t.s, 0.26 * t.s, 2 * t.s, 6), t.x, t.s, t.z), BARK, 0));
    for (let k = 0; k < 3; k++) kit.put('pine', mat, K.paint(K.place(new THREE.ConeGeometry((1.7 - k * 0.4) * t.s, 2.2 * t.s, 7), t.x, (2.6 + k * 1.3) * t.s, t.z, { yaw: k }), PINE, k * 0.3 - 0.3));
  }
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    const kit = K.createKit('templegarden');
    drawWall(kit, mat);
    drawPond(kit, mat);
    drawBamboo(kit, mat);
    drawLanterns(kit, mat, glow);
    drawTeaHouse(kit, { paint: mat });
    drawMoss(kit, mat);
    drawSand(kit, mat);
    drawGardenTrees(kit, mat);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
  life: createTemplegardenLife,
});
