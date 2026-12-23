// Aurora Ice Bay, stage b: the slide groove with its banks and gates, the penguin colony's ledges, the lookout, the ice cave, the floes, the arrival's lamps and the northern
// lights. Fills ST.b when it loads (aurorastages.js); aurora.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes.
import * as THREE from 'three';
import { ST } from './aurorastages.js';
import * as P from './auroraplan.js';
import { createKit } from './aurorakit.js';
import { hash01 } from './hashmath.js';
import { icicleSpecs } from './auroradrips.js';
import { createAuroraExtras } from './aurorabirds.js';
import { createGround } from './auroraground.js'; import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/aurora.js';

/** @typedef {ReturnType<typeof createKit>} Kit */
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) =>
  new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z);
const drum = (/** @type {number} */ top, /** @type {number} */ bottom, /** @type {number} */ h, /** @type {number} */ sides, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) =>
  new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z);

function drawSlide(/** @type {Kit} */ kit) {
  const S = P.SLIDE, half = P.SLIDE_WIDTH / 2;
  /** @type {number[]} */ const bed = [];
  const side = (/** @type {number} */ i, /** @type {number} */ off) => {
    const [ax, az] = S[Math.max(0, i - 1)], [bx, bz] = S[Math.min(S.length - 1, i + 1)], d = Math.hypot(bx - ax, bz - az);
    return [S[i][0] - ((bz - az) / d) * off, S[i][1] + ((bx - ax) / d) * off];
  };
  for (let i = 0; i < S.length - 1; i++) {
    const a = side(i, half), b = side(i, -half), c = side(i + 1, half), d = side(i + 1, -half);
    for (const p of [a, c, b, b, c, d]) bed.push(p[0], 0.007, p[1]); // (wound to face up; over the ice, under the trails at 0.01)
    for (const s of [half, -half]) { // the low snow banks, either side
      const [px, pz] = side(i, s), [qx, qz] = side(i + 1, s);
      const bank = new THREE.CylinderGeometry(0.22, 0.22, Math.hypot(qx - px, qz - pz) + 0.2, 6);
      bank.rotateX(Math.PI / 2).rotateY(Math.atan2(qx - px, qz - pz)).translate((px + qx) / 2, 0.02, (pz + qz) / 2);
      kit.add('banks', bank, 0xf2f7ff);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(bed, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((bed.length / 3) * 2), 2));
  g.computeVertexNormals();
  kit.add('groove', g, P.LOOK.groove, { noCast: true });
  for (const gate of P.slideGates()) {
    for (const s of [1, -1]) {
      const x = gate.x + gate.nx * s * (half + 0.15), z = gate.z + gate.nz * s * (half + 0.15);
      kit.add('posts', drum(0.06, 0.08, 1.2, 6, x, 0.6, z), 0x5a3e2a);
      kit.add('gold', new THREE.IcosahedronGeometry(0.17, 0).translate(x, 1.3, z), 0xffcc4a, { glow: true });
    }
  }
  // the start mark: two tall posts with a red banner across the groove
  const [sx, sz] = S[0], [tx, tz] = S[1], d = Math.hypot(tx - sx, tz - sz), nx = -(tz - sz) / d, nz = (tx - sx) / d, yaw = Math.atan2(-nz, nx);
  for (const s of [1, -1]) kit.add('posts', drum(0.1, 0.13, 3, 8, sx + nx * s * (half + 0.35), 1.5, sz + nz * s * (half + 0.35)), 0x5a3e2a);
  kit.add('banner', box(P.SLIDE_WIDTH + 0.7, 0.55, 0.08, sx, 2.7, sz, yaw), 0xd8493c);
  for (let i = -3; i <= 3; i += 2) kit.add('banks', box(0.3, 0.3, 0.12, sx + nx * i * 0.45, 2.7, sz + nz * i * 0.45, yaw), 0xf2f7ff);
}

function drawColony(/** @type {Kit} */ kit) {
  P.LEDGES.forEach((k, i) => {
    const h = 0.45 + hash01(k.x, k.z, 1) * 0.5;
    kit.add('ledges', drum(k.r * 0.9, k.r, h, 9, k.x, h / 2, k.z), 0x86bfe4);
    kit.add('banks', drum(k.r * 0.84, k.r * 0.94, 0.14, 9, k.x, h + 0.07, k.z), 0xf6faff);
    for (let n = 0; n < 5; n++) { // pebble nests, waiting for the colony
      const a = (n / 5) * Math.PI * 2 + i, x = k.x + Math.cos(a) * k.r * 0.4, z = k.z + Math.sin(a) * k.r * 0.4;
      kit.add('nests', new THREE.IcosahedronGeometry(0.13, 0).translate(x, h + 0.18, z), 0x4a5468);
    }
  });
  // a flag at the finish, so it reads from across the bay
  const [fx, fz] = P.SLIDE[P.SLIDE.length - 1];
  kit.add('posts', drum(0.07, 0.09, 3.2, 8, fx - 2.4, 1.6, fz), 0x5a3e2a);
  kit.add('banner', box(1.1, 0.65, 0.06, fx - 1.82, 2.85, fz), 0xff9a3c);
}

function drawLookout(/** @type {Kit} */ kit) {
  const L = P.LOOKOUT, B = P.BENCH;
  kit.add('deck', drum(L.r, L.r + 0.2, 0.1, 16, L.x, 0.01, L.z), 0x8a6244, { noCast: true });
  for (let i = -3; i <= 3; i++) kit.add('seams', box(0.05, 0.02, 2 * Math.sqrt(L.r * L.r - (i * 1.05) ** 2) - 0.2, L.x + i * 1.05, 0.065, L.z), 0x5a3e2a, { noCast: true });
  const post = (/** @type {number} */ i) => [L.x + Math.cos(Math.PI + (i / 10) * Math.PI) * L.r, L.z + Math.sin(Math.PI + (i / 10) * Math.PI) * L.r];
  for (let i = 0; i <= 10; i++) { // the rail, round the water side
    const [x, z] = post(i);
    kit.add('posts', drum(0.07, 0.08, 1, 6, x, 0.5, z), 0x5a3e2a);
    if (i === 10) continue;
    const [qx, qz] = post(i + 1);
    kit.add('posts', box(0.09, 0.09, Math.hypot(qx - x, qz - z), (x + qx) / 2, 0.98, (z + qz) / 2, Math.atan2(qx - x, qz - z)), 0x8a6244);
  }
  kit.add('seat', box(1.8, 0.12, 0.55, B.x, 0.5, B.z), 0xc8483a);
  kit.add('seat', box(1.8, 0.45, 0.1, B.x, 0.85, B.z + 0.3), 0xc8483a); // she sits looking north, over the water
  for (const s of [-0.75, 0.75]) kit.add('posts', box(0.12, 0.45, 0.45, B.x + s, 0.23, B.z), 0x5a3e2a);
  kit.add('posts', drum(0.08, 0.1, 2.4, 8, L.x - 2.8, 1.2, L.z + 2.2), 0x5a3e2a);
  kit.add('lamp', new THREE.IcosahedronGeometry(0.26, 1).translate(L.x - 2.8, 2.55, L.z + 2.2), 0xffd27a, { glow: true });
}

function drawCave(/** @type {Kit} */ kit) {
  const C = P.CAVE;
  for (let i = 0; i <= 10; i++) { // the arch of ice blocks, its mouth facing south
    const a = (i / 10) * Math.PI, r = 1.1 + hash01(i, 7, 2) * 0.35;
    kit.add('ledges', new THREE.IcosahedronGeometry(r, 0).rotateY(i).translate(C.x - Math.cos(a) * C.r, 0.4 + Math.sin(a) * C.r * 0.95, C.z), i % 3 ? 0x86c8ec : 0xb8e4fa);
  }
  for (const [dx, y, dz, r] of [[0, 1.4, -2.4, 3], [-2.6, 0.6, -1.8, 2], [2.8, 0.7, -2, 2.1], [0.4, 3.7, -1.8, 1.6]]) {
    kit.add('ledges', new THREE.IcosahedronGeometry(r, 1).translate(C.x + dx, y, C.z + dz), 0x74aed8);
  }
  kit.add('glow', new THREE.CircleGeometry(C.mouth, 16, 0, Math.PI).translate(C.x, 0.02, C.z + 0.7), 0x14486e, { glow: true });
  kit.add('glow', new THREE.CircleGeometry(C.mouth * 0.5, 14, 0, Math.PI).translate(C.x, 0.02, C.z + 0.73), 0x45c6d8, { glow: true });
  for (const { x, z, len, top } of icicleSpecs()) { // icicles over the mouth (the drips hang from the same tips: auroradrips.js)
    kit.add('glow', new THREE.ConeGeometry(0.1, len, 5).rotateX(Math.PI).translate(x, top - len / 2, z), 0xd4f4ff, { glow: true });
  }
}

function drawFloesAndLamps(/** @type {Kit} */ kit) {
  P.FLOES.forEach((f, i) => kit.add('floes', drum(f.r, f.r * 1.08, 0.14, 7 + (i % 3), f.x, 0.01, f.z), 0xeef6ff, { noCast: true }));
  for (const k of P.LAMPS) {
    kit.add('posts', drum(0.08, 0.12, 2.6, 8, k.x, 1.3, k.z), 0x5a3e2a);
    kit.add('lamp', new THREE.IcosahedronGeometry(0.22, 1).translate(k.x, 2.75, k.z), 0xffd27a, { glow: true });
  }
}

// ---- the sky: still ribbons of light over the open water, and stars. Hung far off, additive, no fog (black adds nothing, so the edges fade out). ----
const AURORA_STOPS = /** @type {const} */ ([[0, 0x000000], [0.14, 0x3cf2a0], [0.45, 0x1f9c96], [0.75, 0x5a3fae], [1, 0x000000]]);
/** One ribbon of light over the water, added to the scene and returned (stops: [height 0..1, colour] rows; the lookout's rose ribbon, auroracolony.js, is made with the same code). */
function drawRibbon(/** @type {THREE.Scene} */ scene, /** @type {number} */ z, /** @type {number} */ base, /** @type {number} */ tall, /** @type {number} */ phase, /** @type {readonly (readonly [number, number])[]} */ stops = AURORA_STOPS) {
  const N = 48, rows = stops.length, pos = new Float32Array((N + 1) * rows * 3), col = new Float32Array(pos.length);
  /** @type {number[]} */ const idx = [];
  const c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = -100 + u * 200, y0 = base + 4 * Math.sin(u * 9 + phase) + 2 * Math.sin(u * 23 + phase * 2);
    const bright = Math.sin(u * Math.PI) * (0.7 + 0.3 * Math.sin(u * 61 + phase * 3));
    stops.forEach(([v, hex], j) => {
      const k = (i * rows + j) * 3;
      pos[k] = x + v * 5 * Math.sin(u * 5 + phase); pos[k + 1] = y0 + v * tall; pos[k + 2] = z + 8 * Math.sin(u * 6 + phase);
      c.setHex(hex).multiplyScalar(bright * 0.55); // (the two ribbons add: any more washes out to white)
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
      if (i < N && j < rows - 1) { const q = i * rows + j; idx.push(q, q + rows, q + 1, q + 1, q + rows, q + rows + 1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.name = 'aurorab:sky';
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  scene.add(m);
  return m;
}

function drawStars(/** @type {THREE.Scene} */ scene) {
  const pos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const a = hash01(i, 1, 71) * Math.PI * 2, r = 110;
    pos.set([Math.cos(a) * r, 10 + hash01(i, 2, 72) ** 1.5 * 70, Math.sin(a) * r], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfeaff, size: 2, sizeAttenuation: false, fog: false, depthWrite: false }));
  stars.name = 'aurorab:stars';
  scene.add(stars);
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const kit = createKit('aurorab');
    drawSlide(kit);
    drawColony(kit);
    drawLookout(kit);
    drawCave(kit);
    drawFloesAndLamps(kit);
    for (const m of kit.meshes()) scene.add(m);
    drawRibbon(scene, -88, 7, 26, 0.6);
    drawRibbon(scene, -100, 16, 30, 3.1);
    drawStars(scene);
  },
  colliders: () => [], lively: livelyStage(LIVELY), // the small things, finds, animals and strays (lively/plans/aurora.js)
  drips: (/** @type {Parameters<typeof createAuroraExtras>[0]} */ ctx) => { // the cave's dripping icicles, the birds and the worked ground (aurora.js's life chains them on)
    const parts = [createAuroraExtras(ctx), createGround(ctx)].filter((p) => p);
    return parts.length ? { update: (/** @type {number} */ dt, /** @type {number} */ clock = 0, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) => parts.forEach((p) => p?.update(dt, clock, cat)), dispose: () => parts.forEach((p) => p?.dispose()) } : null;
  },
  ribbon: drawRibbon, // for the lookout's rose ribbon (auroracolony.js reaches it here, so this file stays its own chunk)
});
