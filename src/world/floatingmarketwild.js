// FLOATING MARKET: WILD ANIMALS (a beauty pass). The small animals that really live on a warm, slow, brown-green delta canal and its grassy bank, drawn as rounded bodies with faces and markings, large enough
// for a child to notice from the plank walk: carp (bronze and gold, pale belly, a few orange blotches) that cruise just under the surface with their backs and fins showing; softshell turtles (a flat olive shell with a pale
// rim, a long neck and a pointed snout) that drift along the open water and lift their heads; and marsh frogs (brown with dark blotches, a cream stripe down the back, gold eyes) that sit on the grass by the walk, breathe, and now and then
// look about. Seeded placement only (a seeded stream), always in open water clear of every boat and the bridge, or on the lawn clear of the paths and every collider; no collider, no light, no random draw while it runs.
// Each kind is ONE instanced mesh (three draw calls in all). Clock-driven: carp sway and rise, turtles drift and paddle, frogs breathe. The cat is met calmly: carp sink out of sight and slip off, turtles turn to look and settle low,
// a frog hops once or twice away, slowly, and settles. Reduced motion holds one pleasant still frame. LOW keeps every other animal (half), LITE (bare, rung 7 or more) none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './floatingmarketplan.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const WILD = Object.freeze({ maxTriangles: 2500, fish: 6, turtles: 4, frogs: 4, still: 7.3 });
const WATER_Y = 0.045; // the canal's surface (floatingmarket.js)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function wildLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

// ---- where they live (pure, seeded) ----------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, hx: number, hz: number, ph: number, s: number }} Spot */
const boats = () => [...P.routeBoats().map((p) => ({ ...p, w: P.BOAT.w, d: P.BOAT.d })), ...P.SIDE_BOATS.map((p) => ({ x: p.x, z: p.z, w: P.BOAT.w, d: P.BOAT.d })), ...P.sceneryBoats()];
/** Open water for a box of half sizes (hx, hz) around (x, z): inside the canal, clear of every boat, the bridge and the rails. */
function openWater(/** @type {{ x: number, z: number, w: number, d: number }[]} */ bs, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hx, /** @type {number} */ hz) {
  if (z - hz < -8.1 || z + hz > 8.1 || x - hx < -34 || x + hx > 34) return false;
  if (Math.abs(x - P.BRIDGE.x) < P.BRIDGE.w / 2 + 1.8 + hx) return false;
  return !bs.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.7 + hx && Math.abs(z - b.z) < b.d / 2 + 0.4 + hz);
}
/** @param {number} n @param {number} seed @param {number} hx @param {number} hz @param {number} sz @param {(i: number, r: () => number) => [number, number]} draw */
function waterSpots(n, seed, hx, hz, sz, draw) {
  const rnd = mulberry32(seed), bs = boats(), out = /** @type {Spot[]} */ ([]);
  for (let t = 0; t < 1200 && out.length < n; t++) {
    const [x, z] = draw(out.length, rnd);
    if (!openWater(bs, x, z, hx, hz) || out.some((o) => Math.abs(o.x - x) < o.hx + hx + 1.2 && Math.abs(o.z - z) < o.hz + hz + 1.2)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, hx, hz, ph: rnd() * 6.28, s: sz + rnd() * 0.25 });
  }
  return out;
}
/** The carp's homes (each cruises ±0.9 m along the canal): two thirds in the near strip the walk looks over, the rest on the far side. */
export const fishSpots = () => waterSpots(WILD.fish, 0x5f11, 2.0, 0.85, 1.5, (i, r) => [-33 + r() * (i < 4 ? 48 : 64), i % 3 === 2 ? -8 + r() * 4 : 3.6 + r() * 4.4]);
/** The turtles' homes (each drifts ±0.5 m). */
export const turtleSpots = () => waterSpots(WILD.turtles, 0x7a2d, 1.5, 1.0, 1.4, (i, r) => [-31 + r() * (i < 3 ? 44 : 62), i % 4 === 3 ? -7.5 + r() * 4 : 3.5 + r() * 4.2]);
/** The frogs' seats on the lawn: by the near walk (and one on the far bank), clear of every path and collider. */
export function frogSpots() {
  const rnd = mulberry32(0x3c9b), cols = P.floatingMarketColliders(), out = /** @type {Spot[]} */ ([]);
  for (let t = 0; t < 1200 && out.length < WILD.frogs; t++) {
    const far = out.length >= WILD.frogs - 1, x = far ? -30 + rnd() * 60 : -33 + rnd() * 44, z = far ? -14.6 + rnd() * 1.4 : 13.5 + rnd() * 3.2;
    if (P.pathGap(x, z) < 1.6 || P.inWater(x, z) || cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.4)) continue;
    if (Math.hypot(x - P.STEPS.x, z - P.STEPS.z) < 4 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 4.5)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, hx: 1.0, hz: 1.0, ph: rnd() * 6.28, s: 1.8 + rnd() * 0.3 });
  }
  return out;
}

// ---- the bodies --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const _c = new THREE.Color();
/** Paints a geometry (flat colour or a function of the vertex position) and makes it non-indexed. */
function colour(/** @type {THREE.BufferGeometry} */ geo, /** @type {number | ((x: number, y: number, z: number) => number)} */ col) {
  const g = geo.toNonIndexed();
  geo.dispose();
  const p = g.attributes.position, arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _c.setHex(typeof col === 'number' ? col : col(p.getX(i), p.getY(i), p.getZ(i))); arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
/** A rounded part: `geo` scaled (sx, sy, sz), turned (pitch, roll, yaw), moved to (x, y, z), smooth-shaded, painted. */
function part(/** @type {THREE.BufferGeometry} */ geo, /** @type {number[]} */ at, /** @type {number[]} */ sc, /** @type {number | ((x: number, y: number, z: number) => number)} */ col, /** @type {number[]} */ rot = [0, 0, 0]) {
  geo.scale(sc[0], sc[1], sc[2]);
  if (rot[1]) geo.rotateZ(rot[1]);
  if (rot[0]) geo.rotateX(rot[0]);
  if (rot[2]) geo.rotateY(rot[2]);
  geo.translate(at[0], at[1], at[2]);
  geo.computeVertexNormals();
  return colour(geo, col);
}
const ball = (/** @type {number} */ w = 8, /** @type {number} */ h = 6) => new THREE.SphereGeometry(1, w, h);
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** A carp (facing +z, centre at the waterline, 0.75 m long): bronze back, gold flank, cream belly, a few orange blotches; a forked tail, a dorsal fin, two small side fins, eyes and a pale snout. */
export function fishGeometry() {
  const body = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    if (y > 0.045) return 0x6f5f34; // the back
    if (y < -0.05) return 0xefe2bd; // the belly
    return hash01(Math.round(z * 13), Math.round(x * 13), 5) > 0.82 ? 0xe07a2c : hash01(Math.round(z * 9), 3, 7) > 0.55 ? 0xcf9a45 : 0xc08d3e; // blotches of orange on gold
  };
  return merged([
    part(ball(8, 5), [0, 0, 0], [0.105, 0.095, 0.36], body),
    part(new THREE.ConeGeometry(0.15, 0.3, 4), [0, 0.005, -0.46], [0.07, 1, 1], 0xb8742e, [Math.PI / 2, 0, 0]), // the tail fan, flaring behind
    part(new THREE.ConeGeometry(0.075, 0.24, 4), [0, 0.12, -0.03], [0.08, 1, 1], 0x5c4d28, [-0.5, 0, 0]), // the dorsal fin
    ...[-1, 1].map((s) => part(new THREE.ConeGeometry(0.04, 0.15, 4), [s * 0.1, -0.035, 0.12], [1, 1, 0.35], 0xc08d3e, [-1.0, s * 0.9, 0])),
    ...[-1, 1].map((s) => part(ball(5, 3), [s * 0.062, 0.035, 0.27], [0.018, 0.018, 0.018], 0x15110c)), // the eyes
    part(ball(5, 3), [0, -0.02, 0.37], [0.05, 0.04, 0.035], 0xe8c88a), // the lips
  ]);
}

/** A softshell turtle (facing +z, base at the waterline): a flat olive shell with darker blotches and a pale rim, a long neck lifted, a pointed snout, a pale cheek, two front flippers. */
export function turtleGeometry() {
  const shell = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    if (y < 0.016) return 0xd2c38a; // the pale soft rim
    return hash01(Math.round(x * 11), Math.round(z * 11), 9) > 0.7 ? 0x4e5230 : (Math.floor((Math.atan2(x, z) + 3.2) * 1.6) % 2 ? 0x6b6f3f : 0x777b46);
  };
  const dome = new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  const skin = (/** @type {number} */ _x, /** @type {number} */ y) => (y < 0.2 ? 0xd9cf9a : 0x6f7442);
  return merged([
    part(dome, [0, 0, 0], [0.27, 0.075, 0.31], shell),
    part(new THREE.CylinderGeometry(0.034, 0.05, 0.19, 6), [0, 0.105, 0.34], [1, 1, 1], 0x6f7442, [0.9, 0, 0]), // the neck, lifted
    part(ball(6, 3), [0, 0.17, 0.455], [0.05, 0.043, 0.072], skin), // the head
    part(new THREE.ConeGeometry(0.02, 0.09, 5), [0, 0.165, 0.54], [1, 1, 1], 0x7a7e4a, [Math.PI / 2, 0, 0]), // the pointed snout
    ...[-1, 1].map((s) => part(ball(4, 2), [s * 0.032, 0.195, 0.48], [0.01, 0.01, 0.01], 0x120f0a)), // the eyes
    ...[-1, 1].map((s) => part(ball(4, 2), [s * 0.042, 0.165, 0.43], [0.012, 0.014, 0.03], 0xe3d27a)), // the pale cheek stripe
    ...[-1, 1].map((s) => part(ball(4, 3), [s * 0.27, 0.012, 0.15], [0.1, 0.022, 0.06], 0x646a3a, [0, 0, 0.0], )), // the front flippers
  ]);
}

/** A marsh frog (facing +z, sitting on the ground): a rounded olive-brown body and a separate broad head, dark blotches, a cream stripe down the back, a pale chin, gold eyes on top, folded hind legs, two straight front legs. */
export function frogGeometry() {
  const back = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    if (y < 0.06) return 0xe6d9ab; // the belly
    if (Math.abs(x) < 0.013 && y > 0.12) return 0xe4d68c; // the stripe down the back
    return hash01(Math.round(x * 15), Math.round(z * 15), 3) > 0.7 ? 0x4a4422 : y > 0.14 ? 0x66632f : 0x817a3f;
  };
  const head = (/** @type {number} */ x, /** @type {number} */ y) => (y < 0.135 ? 0xeadfb2 : Math.abs(x) < 0.012 ? 0xe4d68c : 0x6c6934);
  const eye = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => (z > 0.145 ? 0x16120c : 0xd9ad33);
  return merged([
    part(ball(7, 5), [0, 0.105, -0.03], [0.125, 0.1, 0.15], back, [-0.12, 0, 0]),
    part(ball(6, 3), [0, 0.15, 0.13], [0.1, 0.065, 0.085], head),
    ...[-1, 1].map((s) => part(ball(6, 3), [s * 0.055, 0.21, 0.12], [0.04, 0.04, 0.04], eye)), // the eyes
    ...[-1, 1].map((s) => part(ball(5, 3), [s * 0.1, 0.07, -0.06], [0.05, 0.068, 0.105], 0x6f6a33)), // the folded thigh
    ...[-1, 1].map((s) => part(ball(5, 3), [s * 0.062, 0.05, 0.13], [0.03, 0.055, 0.03], 0x7d7740)), // the front legs
  ]);
}

/** Triangles of one geometry. */
const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.attributes.position?.count ?? 0) / 3;
/** How many animals a level keeps of n (high all, low every other one, lite none). */
export const keepCount = (/** @type {'high' | 'low' | 'lite'} */ level, /** @type {number} */ n) => (level === 'lite' ? 0 : level === 'low' ? Math.floor(n / 2) : n);
/** The animals a level keeps: all, or every other one for LOW. */
export const kept = (/** @type {'high' | 'low' | 'lite'} */ level, /** @type {Spot[]} */ all) => (level === 'lite' ? [] : level === 'low' ? all.filter((_, i) => i % 2 === 1) : all);
/** Every triangle the level draws (the instanced copies counted). */
export function wildTriangles(/** @type {'high' | 'low' | 'lite'} */ level = 'high') {
  if (level === 'lite') return 0;
  const gs = [[fishGeometry(), kept(level, fishSpots()).length], [turtleGeometry(), kept(level, turtleSpots()).length], [frogGeometry(), kept(level, frogSpots()).length]];
  let n = 0;
  for (const [g, c] of /** @type {[THREE.BufferGeometry, number][]} */ (gs)) { n += trisOf(g) * c; g.dispose(); }
  return n;
}

// ---- how they move (pure: a pose from the clock and the cat) ----------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, y: number, z: number, yaw: number, roll: number, sy: number, near: number }} Pose */
const k = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** A carp: cruises ±0.9 m along the canal, swaying; now and then rises a little; sinks away from a cat within 4.5 m. `calm` is that fear, 0 to 1, eased by the caller. */
export function fishPose(/** @type {Spot} */ f, /** @type {number} */ T, /** @type {number} */ calm, /** @type {Pose} */ out) {
  const w = T * 0.22 + f.ph, vx = Math.cos(w), rise = Math.max(0, Math.sin(T * 0.45 + f.ph * 2)) ** 6;
  out.x = f.x + Math.sin(w) * 0.9;
  out.z = f.z + Math.sin(T * 0.13 + f.ph * 3) * 0.3;
  out.yaw = Math.atan2(vx, Math.cos(T * 0.13 + f.ph * 3) * 0.04) + Math.sin(T * 2.6 + f.ph) * 0.14;
  out.y = WATER_Y - 0.02 + rise * 0.05 - calm * 0.22;
  out.roll = Math.sin(T * 2.6 + f.ph) * 0.07;
  out.sy = f.s; out.near = calm;
  return out;
}
/** A turtle: drifts ±0.5 m, paddling; turns to look at a cat within 7 m (`look` is the bearing's yaw and `calm` how near, 0 to 1); sinks a little lower when it is close. */
export function turtlePose(/** @type {Spot} */ t, /** @type {number} */ T, /** @type {number} */ calm, /** @type {number} */ look, /** @type {Pose} */ out) {
  const w = T * 0.1 + t.ph, way = Math.atan2(Math.cos(w), 0.15 * Math.cos(T * 0.07 + t.ph));
  out.x = t.x + Math.sin(w) * 0.5;
  out.z = t.z + Math.sin(T * 0.07 + t.ph) * 0.2;
  let d = look - way; d = Math.atan2(Math.sin(d), Math.cos(d));
  out.yaw = way + d * calm * 0.8;
  out.y = WATER_Y - 0.035 - calm * 0.025 + Math.sin(T * 0.9 + t.ph) * 0.006;
  out.roll = Math.sin(T * 0.9 + t.ph) * 0.03;
  out.sy = t.s; out.near = calm;
  return out;
}
/** A frog: sits (breathes: the body swells a little, the head turns slowly now and then); `hop` is how far it has hopped away from a cat, 0 to 1, and `away` the direction (yaw) it went. */
export function frogPose(/** @type {Spot} */ f, /** @type {number} */ T, /** @type {number} */ hop, /** @type {number} */ away, /** @type {number} */ air, /** @type {Pose} */ out) {
  out.x = f.x + Math.sin(away) * hop * 0.7;
  out.z = f.z + Math.cos(away) * hop * 0.7;
  out.yaw = hop > 0.02 ? away : f.ph + Math.sin(T * 0.17 + f.ph) * 0.35;
  out.y = air * 0.12;
  out.roll = 0;
  out.sy = f.s * (1 + Math.sin(T * 2.3 + f.ph) * 0.035);
  out.near = hop;
  return out;
}

// ---- the meshes -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Adds the wild animals to a life object (floatingmarketlife.js's), chaining update and dispose onto it. LITE adds nothing. */
export function addWild(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = wildLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const still = !!ctx?.reducedMotion;
  const sets = /** @type {const} */ ([
    ['fish', fishGeometry(), fishSpots(), 0.5],
    ['turtle', turtleGeometry(), turtleSpots(), 0.8],
    ['frog', frogGeometry(), frogSpots(), 0.85],
  ]).map(([name, geo, all, rough]) => {
    const spots = kept(level, all);
    const mat = litMaterial(0xffffff, { vertexColors: true, roughness: rough });
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
    mesh.count = spots.length;
    mesh.name = `floatingmarket:wild:${name}`;
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    life.group.add(mesh);
    return { name, mesh, geo, mat, spots, calm: spots.map(() => 0), hop: spots.map(() => 0), away: spots.map(() => 0), air: spots.map(() => 0) };
  });
  const [fish, turtle, frog] = sets;
  const dummy = new THREE.Object3D(), pose = /** @type {Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, roll: 0, sy: 1, near: 0 });
  let T = WILD.still, disposed = false;
  const set = (/** @type {typeof fish} */ s, /** @type {number} */ i) => { dummy.position.set(pose.x, pose.y, pose.z); dummy.rotation.set(0, pose.yaw, pose.roll, 'YXZ'); dummy.scale.set(pose.sy, pose.sy, pose.sy); dummy.updateMatrix(); s.mesh.setMatrixAt(i, dummy.matrix); };
  function pose_all(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ at) {
    const ease = (/** @type {number} */ v, /** @type {number} */ to, /** @type {number} */ rate) => v + (to - v) * Math.min(1, dt * rate);
    fish.spots.forEach((s, i) => {
      const d = at && !still ? Math.hypot(at.x - s.x, at.z - s.z) : 99;
      fish.calm[i] = still ? 0 : ease(fish.calm[i], d < 5 ? 1 : 0, d < 5 ? 1.2 : 0.35); // slips under slowly, comes back more slowly
      fishPose(s, T, fish.calm[i], pose); set(fish, i);
    });
    turtle.spots.forEach((s, i) => {
      const d = at && !still ? Math.hypot(at.x - s.x, at.z - s.z) : 99;
      turtle.calm[i] = still ? 0 : ease(turtle.calm[i], d < 8 ? 1 : 0, 0.8);
      turtlePose(s, T, turtle.calm[i], at ? Math.atan2(at.x - s.x, at.z - s.z) : 0, pose); set(turtle, i);
    });
    frog.spots.forEach((s, i) => {
      const d = at && !still ? Math.hypot(at.x - s.x, at.z - s.z) : 99, goal = d < 3 ? 1 : 0;
      if (goal && at) frog.away[i] = Math.atan2(s.x - at.x, s.z - at.z); // hops directly away, the way it faces
      const was = frog.hop[i];
      frog.hop[i] = still ? 0 : ease(was, goal, goal ? 1.6 : 0.25); // a slow hop away, a slower walk home
      frog.air[i] = still ? 0 : Math.min(1, Math.abs(frog.hop[i] - was) / Math.max(dt, 1e-3) * 1.2) * Math.abs(Math.sin(T * 7 + s.ph)); // little arcs while it moves
      frogPose(s, T, frog.hop[i], frog.away[i], frog.air[i], pose); set(frog, i);
    });
    for (const s of sets) s.mesh.instanceMatrix.needsUpdate = true;
  }
  pose_all(0, undefined); // the first frame is already drawn
  const base = life.update;
  return {
    ...life,
    wild: sets.map((s) => s.mesh),
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at, /** @type {unknown[]} */ ...rest) {
      /** @type {(...a: unknown[]) => void} */ (base).call(life, dt, t, at, ...rest);
      if (disposed) return;
      if (!still) T += Math.min(dt, 0.1);
      pose_all(Math.min(dt, 0.1), at);
    },
    dispose() {
      life.dispose();
      if (disposed) return;
      disposed = true;
      for (const s of sets) { life.group.remove(s.mesh); s.mesh.dispose(); s.geo.dispose(); s.mat.dispose(); }
    },
  };
}
