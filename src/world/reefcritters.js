// =============================================================================
// THE REEF: ITS CREATURES (milestone R4, life). Drawing only, none of it a rule, none of it ever near enough to matter and none of it ever after her:
//   * the FISH SCHOOLS: ONE InstancedMesh (one draw). Every fish is a pure function of time and a hashed phase (fishPose), no state, no rng;
//     the small fish swim in three schools, a few larger slow fish circle the middle. Fewer on the low rung, none of the small fish on the lite rung;
//   * SELA the turtle: slow and friendly, a closed loop of waypoints on the Sandy Flats (four meshes: shell, head and the two front flippers; drawn in reefsela.js);
//   * the CRABS: one InstancedMesh, each scuttling a metre to and fro by its own hole, pausing at both ends (they never come toward her);
//   * the BUBBLES: one Points of 60 (36 low, 14 in reduced motion; the bubble sprite and paths are in reefbubbles.js), six seeps on open sand, each bubble rising on its own phase.
// Reduced motion freezes all of it at its pose for time zero (the fish, turtle, crabs and bubbles stand still; the count of bubbles drops).
// Made by the walk's life, after the sweeps (not in the build's count). Draws no random number and reads no clock: the walk's own dt adds up to `clock`.
// =============================================================================

import * as THREE from 'three';
import { buildSela } from './reefsela.js';
import { BUB, bubbleState, makeBubbles, setBubble } from './reefbubbles.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './reefplan.js';

/** @typedef {{ x: number, y: number, z: number, yaw: number, size: number }} FishPose */
/** @typedef {{ x: number, y: number, z: number, yaw: number }} Pose */
/** @typedef {{ x: number, y: number, z: number }} Pt3 */
/** @typedef {'high' | 'low' | 'lite'} Rung */
/** @typedef {{ big: boolean, school: { x: number, z: number, rx: number, rz: number, w: number }, id: number }} Fish */

// One salt per stream, all different (test/reefcritters.test.js).
export const SALTS = Object.freeze({ fish: 0x66697368, school: 0x73636f6c, turtle: 0x73656c61, crab: 0x63726162, bubble: 0x62756262, seep: 0x73656570 });

import { hash01 } from './reefhash.js';
export { hash01 };

// 'high' | 'low' | 'lite' from the walk's quality tier (as the Moon reads it: the lite rung has no shadows; the low rungs are 3 and over).
/** @param {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} tier @returns {Rung} */
export function reefTier(tier) {
  if (tier && tier.shadows === false) return 'lite';
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 'low';
  return 'high';
}

// ---- the fish ---------------------------------------------------------------------------------------------------------
export const SMALL_SCHOOLS = Object.freeze([
  Object.freeze({ x: -22, z: 12, rx: 9, rz: 6, w: 0.11 }), // over the Kelp Garden
  Object.freeze({ x: 14, z: 2, rx: 8, rz: 8, w: -0.13 }), // over the Coral Garden
  Object.freeze({ x: -6, z: -14, rx: 10, rz: 7, w: 0.09 }), // over the Sandy Flats
]);
export const BIG_SCHOOL = Object.freeze({ x: 0, z: 0, rx: 30, rz: 22, w: 0.045 });
export const FISH_COUNT = Object.freeze({ high: { small: 12, big: 6 }, low: { small: 6, big: 6 }, lite: { small: 0, big: 4 } }); // small per school; big in all
export const fishCount = /** @param {Rung} rung */ (rung) => {
  const c = FISH_COUNT[rung] ?? FISH_COUNT.high;
  return { small: c.small * SMALL_SCHOOLS.length, big: c.big, total: c.small * SMALL_SCHOOLS.length + c.big };
};

// The fish table (a pure function of its index): big fish come first (so the lite rung's four are the same four), then the small, school by school.
/** @param {Rung} rung @returns {Fish[]} */
export function fishTable(rung) {
  const c = FISH_COUNT[rung] ?? FISH_COUNT.high;
  /** @type {Fish[]} */ const out = [];
  for (let k = 0; k < c.big; k++) out.push({ big: true, school: BIG_SCHOOL, id: 100 + k });
  SMALL_SCHOOLS.forEach((school, s) => { for (let k = 0; k < c.small; k++) out.push({ big: false, school, id: s * 50 + k }); });
  return out;
}

// One fish's pose at time t: { x, y, z, yaw, size }. A pure function of (fish, t): its own phase, radius and height come from the hash.
/** @param {Fish} fish @param {number} t @param {FishPose} [out] @returns {FishPose} */
export function fishPose(fish, t, out = /** @type {FishPose} */ ({})) {
  const { school: s, id, big } = fish;
  const ph = hash01(id, SALTS.fish) * Math.PI * 2;
  const along = s.w * t + 0.05 * Math.sin(t * 0.21 + s.x * 0.9) + ph * 0.16 + (big ? hash01(id, SALTS.school) * 0.5 : 0); // the school's own turn plus a little spread along the loop
  const spread = (big ? 0.18 : 0.34) * (hash01(id + 7, SALTS.fish) - 0.5);
  const breathe = 1 + 0.1 * Math.sin(t * 0.17 + s.x * 0.7 + (big ? 0 : ph * 0.12)); // the school swells and narrows as it turns, each fish a little out of step
  const rx = s.rx * (1 + spread) * breathe;
  const rz = s.rz * (1 - spread * 0.5) * (2 - breathe);
  const a = along * Math.PI * 2;
  const wob = (big ? 0.6 : 1.1) * Math.sin(t * 0.7 + ph) * 0.5;
  out.x = s.x + Math.cos(a) * rx + Math.sin(t * 0.5 + ph * 2) * (big ? 0.5 : 0.8) + wob * 0.4;
  out.z = s.z + Math.sin(a) * rz + Math.cos(t * 0.45 + ph) * (big ? 0.5 : 0.8);
  const floor = P.reefY(out.x, out.z);
  out.y = Math.max(floor + 0.9, floor + 1.4 + hash01(id + 3, SALTS.fish) * (big ? 2.2 : 1.6) + 0.35 * Math.sin(t * 0.6 + ph));
  // heading: along the loop (the derivative of the angle), swung by the wobble
  const dx = -Math.sin(a) * rx * Math.sign(s.w) + Math.cos(t * 0.5 + ph * 2) * 0.25;
  const dz = Math.cos(a) * rz * Math.sign(s.w) - Math.sin(t * 0.45 + ph) * 0.2;
  out.yaw = Math.atan2(dx, dz);
  out.size = big ? 0.8 + hash01(id + 11, SALTS.fish) * 0.35 : 0.3 + hash01(id + 11, SALTS.fish) * 0.18;
  return out;
}

const FISH_COLOURS = Object.freeze([0xffb35c, 0xff8a7a, 0x8fe3ff, 0xffe27a, 0xb9a2ff, 0x9fe8b4, 0xff6f91, 0x5fe0c8, 0xffd0f0, 0x7fb6ff]); // beauty pass 1: four more
const BIG_COLOURS = Object.freeze([0x6fb7ff, 0xffa8c0, 0xffd47a]);

/** @param {THREE.BufferGeometry} g @param {number} hex */
function paint(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// Paint a geometry by a function of each vertex (x, y, z) -> grey (0..1) times a tint: the instance's own colour multiplies it, so a dark back, a pale belly,
// a stripe band and a tinted tail are all in the one vertex-coloured geometry (no new draw, no texture).
/** @param {THREE.BufferGeometry} g @param {(x: number, y: number, z: number) => number} fn */
function shade(g, fn) {
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.set(fn(pos.getX(i), pos.getY(i), pos.getZ(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// A fish, length 1 along +z (nose at +z): a spindle body that tapers to the tail (dark back, pale belly, one darker stripe band), a forked tail
// (two lobes) and a dorsal fin: 36 triangles.
export function fishGeometry() {
  const body = new THREE.SphereGeometry(0.5, 6, 3).toNonIndexed(); body.rotateX(Math.PI / 2); body.scale(0.3, 0.46, 1);
  const bp = body.attributes.position;
  for (let i = 0; i < bp.count; i++) { const k = 0.5 + 0.5 * Math.min(1, Math.max(0, bp.getZ(i) + 0.5)); bp.setX(i, bp.getX(i) * k); bp.setY(i, bp.getY(i) * (0.7 + 0.3 * k)); }
  body.deleteAttribute('uv'); body.deleteAttribute('normal');
  shade(body, /** @param {number} x @param {number} y @param {number} z */ (x, y, z) => (Math.abs(z - 0.08) < 0.14 ? 0x8a8a8a : y > 0.05 ? 0xb4b4b4 : y < -0.06 ? 0xffffff : 0xdcdcdc));
  const lobe = /** @param {number} sy */ (sy) => { const g = new THREE.TetrahedronGeometry(0.3, 0); g.scale(0.06, 0.5, 0.9); g.rotateX(sy * 0.45); g.translate(0, sy * 0.16, -0.64); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return shade(g, () => 0xc8c8c8); };
  const fin = new THREE.TetrahedronGeometry(0.22, 0); fin.scale(0.08, 0.9, 1.3); fin.translate(0, 0.42, -0.05); fin.deleteAttribute('uv'); fin.deleteAttribute('normal');
  shade(fin, () => 0x9a9a9a);
  const g = mergeGeometries([body, lobe(1), lobe(-1), fin], false);
  g.computeVertexNormals();
  return g;
}

export const FLEE = Object.freeze({ radius: 4.5, push: 1.1, snap: 4, settle: 0.6 });
/** @param {THREE.Scene} scene @param {Rung} rung */
function createFish(scene, rung) {
  const table = fishTable(rung);
  const n = table.length;
  if (!n) return { mesh: null, count: 0, update() {}, dispose() {} };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.InstancedMesh(fishGeometry(), mat, n);
  mesh.name = 'reef:fish';
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  const color = new THREE.Color();
  table.forEach((f, i) => {
    const pal = f.big ? BIG_COLOURS : FISH_COLOURS;
    mesh.setColorAt(i, color.set(pal[Math.floor(hash01(f.id + 5, SALTS.fish) * pal.length) % pal.length]).offsetHSL((hash01(f.id + 21, SALTS.fish) - 0.5) * 0.05, 0, (hash01(f.id + 31, SALTS.fish) - 0.5) * 0.12));
  });
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const pose = /** @type {FishPose} */ ({}); let lastT = 0;
  const off = new Float32Array(n * 3); // beauty pass 2: each fish's spring away from her (they flee a swimming cat and drift back)
  return {
    mesh,
    count: n,
    startle(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, r = 7, k = 1.1) { // pass 6: a meow in the water; a gentle push on every fish within r (the flee spring above settles it back)
      let m = 0;
      for (let i = 0; i < n; i++) {
        fishPose(table[i], lastT, pose); const dx = pose.x + off[i * 3] - x; const dy = pose.y + off[i * 3 + 1] - y; const dz = pose.z + off[i * 3 + 2] - z; const d = Math.hypot(dx, dy, dz) || 0.001;
        if (d >= r) continue;
        const u = (1 - d / r) * k * (table[i].big ? 0.5 : 1); const o = i * 3; m++;
        off[o] = Math.max(-2.4, Math.min(2.4, off[o] + (dx / d) * u)); off[o + 1] = Math.max(-1, Math.min(1, off[o + 1] + (dy / d) * u * 0.4)); off[o + 2] = Math.max(-2.4, Math.min(2.4, off[o + 2] + (dz / d) * u));
      }
      return m;
    },
    update(/** @type {number} */ t, cat = /** @type {{ x: number, y: number, z: number } | null} */ (null), dt = 0) {
      lastT = t;
      for (let i = 0; i < n; i++) {
        fishPose(table[i], t, pose);
        if (cat) {
          const dx = pose.x - cat.x; const dy = pose.y - (cat.y + 0.5); const dz = pose.z - cat.z;
          const d = Math.hypot(dx, dy, dz) || 0.001;
          const near = d < FLEE.radius;
          const push = near ? (FLEE.radius - d) * FLEE.push * (table[i].big ? 0.6 : 1) : 0;
          const rate = Math.min(1, dt * (near ? FLEE.snap : FLEE.settle));
          const o = i * 3;
          off[o] += ((dx / d) * push - off[o]) * rate; off[o + 1] += ((dy / d) * push * 0.4 - off[o + 1]) * rate; off[o + 2] += ((dz / d) * push - off[o + 2]) * rate;
        }
        dummy.position.set(pose.x + off[i * 3], pose.y + off[i * 3 + 1], pose.z + off[i * 3 + 2]);
        // the tail beat: the whole body swings a little side to side at its own phase and speed (bigger fish beat slower), with a small roll
        const beat = t * (table[i].big ? 3.2 : 6) + hash01(table[i].id + 41, SALTS.fish) * 6.28;
        dummy.rotation.set(0, pose.yaw + 0.16 * Math.sin(beat), 0.1 * Math.sin(beat + 1.2));
        dummy.scale.set(pose.size, pose.size * (table[i].id % 5 === 3 ? 1.4 : 1), pose.size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

// ---- Sela the turtle ------------------------------------------------------------------------------------------------------
const FLATS = /** @type {(typeof P.ZONES)[number]} */ (P.ZONES.find((z) => z.id === 'flats'));
// Her loop: six waypoints inside the Sandy Flats (relative to its middle), a slow wide circuit.
export const SELA_WAYPOINTS = Object.freeze([[-6, -3], [-2, -8], [5, -5], [7, 2], [1, 6], [-5, 5]].map(([x, z]) => Object.freeze({ x: FLATS.x + x, z: FLATS.z + z })));
export const SELA_SPEED = 0.45; // metres a second along the loop's chord (a slow swimmer)
const crom = /** @param {number} p0 @param {number} p1 @param {number} p2 @param {number} p3 @param {number} u */ (p0, p1, p2, p3, u) => 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
const dcrom = /** @param {number} p0 @param {number} p1 @param {number} p2 @param {number} p3 @param {number} u */ (p0, p1, p2, p3, u) => 0.5 * ((-p0 + p2) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * u + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * u * u);
const LOOP = SELA_WAYPOINTS.reduce((len, p, i) => len + Math.hypot(SELA_WAYPOINTS[(i + 1) % SELA_WAYPOINTS.length].x - p.x, SELA_WAYPOINTS[(i + 1) % SELA_WAYPOINTS.length].z - p.z), 0);
// Where Sela is at time t: { x, y, z, yaw }; a Catmull-Rom loop through the waypoints, her own start at a hashed point of it.
/** @param {number} t @param {Pose} [out] @returns {Pose} */
export function selaPose(t, out = /** @type {Pose} */ ({})) {
  const W = SELA_WAYPOINTS;
  const n = W.length;
  const s = (((t * SELA_SPEED + hash01(1, SALTS.turtle) * LOOP) / LOOP) % 1 + 1) % 1 * n; // 0 to n over the loop
  const i = Math.floor(s) % n;
  const u = s - Math.floor(s);
  const p0 = W[(i + n - 1) % n]; const p1 = W[i]; const p2 = W[(i + 1) % n]; const p3 = W[(i + 2) % n];
  out.x = crom(p0.x, p1.x, p2.x, p3.x, u);
  out.z = crom(p0.z, p1.z, p2.z, p3.z, u);
  const dx = dcrom(p0.x, p1.x, p2.x, p3.x, u);
  const dz = dcrom(p0.z, p1.z, p2.z, p3.z, u);
  out.yaw = Math.atan2(dx, dz);
  out.y = P.reefY(out.x, out.z) + 1.5 + 0.25 * Math.sin(t * 0.35 + hash01(2, SALTS.turtle) * 6) + 0.06 * Math.sin(t * 1.3 + 0.5);
  return out;
}

/** @param {number} w @param {number} h @param {number} d @param {number} r @param {number} x @param {number} y @param {number} z @param {number} hex */
function sphere(w, h, d, r, x, y, z, hex, seg = 8, rings = 5) {
  const g = new THREE.SphereGeometry(r, seg, rings).scale(w, h, d).translate(x, y, z);
  g.deleteAttribute('uv');
  return paint(g, hex);
}
/** @param {THREE.Scene} scene */
function createTurtle(scene) {
  const sela = buildSela();
  scene.add(sela.group);
  const pose = /** @type {Pose} */ ({}); const later = /** @type {Pose} */ ({});
  // A place job (src/jobs/places/reef.js) may ADOPT her (userData.jobHeld, the adopt contract of src/jobs/actors.js): while held the job places her and turns her, and only her
  // flippers and head are moved here. When it lets her go she swims back to her own loop from where the job left her, at a turtle's pace (never a pop).
  const SWIM_BACK = 2.2; // metres a second
  const left = { x: 0, y: 0, z: 0, held: false, off: /** @type {{ x: number, y: number, z: number } | null} */ (null) };
  return {
    group: sela.group,
    update(/** @type {number} */ t, /** @type {boolean} */ still, dt = 0) {
      const tt = still ? 0 : t;
      const g = sela.group;
      if (g.userData.jobHeld) {
        left.x = g.position.x; left.y = g.position.y; left.z = g.position.z; left.held = true;
        sela.update(tt, still, g.rotation.y, g.rotation.y);
        return;
      }
      selaPose(tt, pose);
      selaPose(tt + 0.6, later);
      if (left.held) { left.held = false; left.off = { x: left.x - pose.x, y: left.y - pose.y, z: left.z - pose.z }; }
      let ox = 0, oy = 0, oz = 0;
      if (left.off) {
        const d = Math.hypot(left.off.x, left.off.y, left.off.z);
        const k = d > 1e-6 ? Math.max(0, d - SWIM_BACK * dt) / d : 0;
        left.off.x *= k; left.off.y *= k; left.off.z *= k;
        ox = left.off.x; oy = left.off.y; oz = left.off.z;
        if (k === 0) left.off = null;
      }
      g.position.set(pose.x + ox, pose.y + oy, pose.z + oz);
      sela.update(tt, still, pose.yaw, later.yaw);
    },
    dispose() { scene.remove(sela.group); sela.dispose(); },
  };
}

// ---- the crabs ----------------------------------------------------------------------------------------------------------
export const CRAB_HOMES = Object.freeze([[-14, 30], [-30, 24], [12, 22], [26, 14], [-4, -4], [-18, -20], [24, -20]].map(([x, z], i) => Object.freeze({ x, z, id: i })));
export const CRAB_COUNT = Object.freeze({ high: 7, low: 4, lite: 4 });
// A crab's pose at time t: it goes a metre one way along its own line, pauses, comes back. Returns { x, y, z, yaw }.
/** @param {{ x: number, z: number, id: number }} home @param {number} t @param {Pose} [out] @returns {Pose} */
export function crabPose(home, t, out = /** @type {Pose} */ ({})) {
  const yaw = hash01(home.id, SALTS.crab) * Math.PI;
  const u = Math.sin(t * (0.3 + 0.12 * hash01(home.id + 9, SALTS.crab)) + hash01(home.id + 4, SALTS.crab) * 6.28);
  const off = 1.0 * Math.max(-1, Math.min(1, u * 2.2));
  out.x = home.x + Math.cos(yaw) * off;
  out.z = home.z - Math.sin(yaw) * off;
  out.y = P.reefY(out.x, out.z) + 0.06;
  out.yaw = yaw + Math.PI / 2; // a crab walks sideways: its front is across its line
  return out;
}
/** @param {THREE.Scene} scene @param {Rung} rung */
function createCrabs(scene, rung) {
  const homes = CRAB_HOMES.slice(0, CRAB_COUNT[rung] ?? CRAB_COUNT.high);
  const parts = [
    sphere(1.15, 0.45, 0.8, 0.14, 0, 0.1, 0, 0xd8573c, 6, 3), // the shell, wide
    sphere(0.8, 0.3, 0.5, 0.1, 0, 0.14, 0, 0xea7a55, 5, 2), // a paler crown on it
  ];
  for (const sx of [-1, 1]) {
    parts.push(sphere(0.5, 0.5, 2.2, 0.04, sx * 0.07, 0.19, 0.14, 0x6a3a2a, 3, 2)); // an eye stalk
    parts.push(sphere(1, 1, 1, 0.025, sx * 0.07, 0.235, 0.15, 0x101010, 3, 2)); // its eye
    parts.push(sphere(0.5, 0.4, 2.4, 0.05, sx * 0.17, 0.1, 0.12, 0xd8573c, 3, 2)); // the arm
    parts.push(sphere(1.2, 0.7, 1, 0.07, sx * 0.2, 0.12, 0.25, 0xf08a5d, 5, 3)); // the claw (two pincers' worth of bulk)
    for (const k of [0, 1, 2]) parts.push(sphere(2.2, 0.3, 0.3, 0.05, sx * 0.19, 0.04, -0.07 + k * 0.07, 0x9c3f2c, 3, 2)); // three legs a side
  }
  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.InstancedMesh(geo, mat, homes.length);
  mesh.name = 'reef:crabs';
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  const tone = new THREE.Color();
  homes.forEach((h, i) => mesh.setColorAt(i, tone.setRGB(0.8 + 0.4 * hash01(h.id + 60, SALTS.crab), 0.85 + 0.3 * hash01(h.id + 70, SALTS.crab), 0.85 + 0.25 * hash01(h.id + 80, SALTS.crab)))); // each crab a little redder, browner or paler
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const pose = /** @type {Pose} */ ({}); let lastT = 0; const shy = homes.map(() => ({ t0: -99, dx: 0, dz: 0 }));
  return {
    mesh,
    count: homes.length,
    startle(/** @type {number} */ x, /** @type {number} */ z, r = 6) { // pass 6: a meow and the crabs scuttle a little way off (a bounded bump that brings each back home in 1.8 s)
      let m = 0;
      homes.forEach((h, i) => { crabPose(h, lastT, pose); const dx = pose.x - x; const dz = pose.z - z; const d = Math.hypot(dx, dz) || 0.001; if (d < r) { shy[i].t0 = lastT; shy[i].dx = dx / d; shy[i].dz = dz / d; m++; } });
      return m;
    },
    update(/** @type {number} */ t) {
      lastT = t;
      homes.forEach((h, i) => {
        crabPose(h, t, pose);
        const u = (t - shy[i].t0) / 1.8; const bump = u >= 0 && u < 1 ? Math.sin(Math.PI * u) * 0.55 : 0;
        dummy.position.set(pose.x + shy[i].dx * bump, pose.y, pose.z + shy[i].dz * bump);
        dummy.rotation.set(0, pose.yaw, 0);
        dummy.scale.setScalar(1.2);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

// ---- the bubbles ----------------------------------------------------------------------------------------------------------
export const BUBBLES = Object.freeze({ count: 60, reduced: 20, seeps: 6, rise: 6.5 });
// Six seeps on open sand, each hashed from a zone's middle (a metre of drift, never on a collider).
export const SEEPS = Object.freeze(Array.from({ length: BUBBLES.seeps }, (_, k) => {
  const z = P.ZONES[k % P.ZONES.length];
  const a = hash01(k, SALTS.seep) * Math.PI * 2;
  const r = z.r * (0.45 + 0.3 * hash01(k + 20, SALTS.seep));
  return Object.freeze({ x: z.x + Math.cos(a) * r + (k >= P.ZONES.length ? 9 : 0), z: z.z + Math.sin(a) * r });
}));
// Bubble i at time t: { x, y, z } (the rising path of the realistic bubbles, src/world/reefbubbles.js). A pure function of (i, t).
const bs = /** @type {Pt3} */ ({});
/** @param {number} i @param {number} t @param {Pt3} [out] @returns {Pt3} */
export function bubblePos(i, t, out = /** @type {Pt3} */ ({})) {
  bubbleState(i, t, SEEPS, false, bs);
  out.x = bs.x; out.y = bs.y; out.z = bs.z;
  return out;
}
/** @param {THREE.Scene} scene @param {boolean} reducedMotion @param {Rung} [rung] */
function createBubbles(scene, reducedMotion, rung = 'high') {
  const n = reducedMotion ? BUB.reduced : BUB[rung] ?? BUB.high;
  const { geo, mat } = makeBubbles(n);
  const pts = new THREE.Points(geo, mat);
  pts.name = 'reef:bubbles';
  pts.frustumCulled = false;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(pts);
  const s = {};
  return {
    pts,
    count: n,
    update(/** @type {number} */ t) {
      for (let i = 0; i < n; i++) setBubble(geo, i, bubbleState(i, t, SEEPS, reducedMotion, s));
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aB.needsUpdate = true;
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); },
  };
}

// createReefCritters({ scene, tier, reducedMotion }) -> { counts, update(dt), dispose() }
/** @param {{ scene: THREE.Scene, tier?: { shadows?: boolean, name?: string, rung?: number } | null, reducedMotion?: boolean }} ctx */
export function createReefCritters({ scene, tier, reducedMotion = false }) {
  const rung = reefTier(tier);
  const fish = createFish(scene, rung);
  const sela = createTurtle(scene);
  const crabs = createCrabs(scene, rung);
  const bubbles = createBubbles(scene, reducedMotion, rung);
  let clock = 0;
  let lastDt = 0;
  let frozen = false; // reduced motion: posed once at time zero
  const counts = { rung, fish: fish.count, crabs: crabs.count, bubbles: bubbles.count, meshes: (fish.mesh ? 1 : 0) + 4 + 1 + 1 };
  /** @type {Pt3 | null} */ let catNow = null;
  const draw = () => { fish.update(clock, catNow, lastDt); sela.update(clock, reducedMotion, lastDt); crabs.update(clock); bubbles.update(clock); };
  return {
    counts,
    fish, sela, crabs, bubbles,
    update(/** @type {number} */ dt, cat = /** @type {Pt3 | null} */ (null)) {
      if (reducedMotion) { if (!frozen) { frozen = true; draw(); } return; }
      lastDt = Math.max(0, Math.min(dt, 1)) || 0;
      catNow = cat;
      clock += lastDt;
      draw();
    },
    dispose() { fish.dispose(); sela.dispose(); crabs.dispose(); bubbles.dispose(); },
  };
}
