// REDWOOD FOG: THE FOREST FLOOR, THE CREEK'S WATER AND THE LIGHT. The build paints the lawn into rust-brown needle litter (moss in patches and beside the creek, the trails worn into it
// with soft edges; the trail ribbon is hidden, its ground stays), lays fallen branches and mushrooms, and draws the creek as clear shallow water over a painted bed. The life adds what needs
// the quality tier: sword-fern clumps, redwood sorrel, stones in the creek, low drifting mist over it, and long soft sunbeams between the trunks. Every piece is the nature kit's, each
// from its own module. Same every walk: hash01 and seeded mulberry32 only; no clock, no Math.random.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './redwoodfogplan.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import { withLocalUuids } from './localuuids.js';
import { litMaterial } from '../render/materials.js';
// The nature kit comes in through its barrels (natureground.js, naturewater.js), as the other places' ground and water do: a direct
// import of a kit file here split that file into its own download and grew the Great Wall's life stage by about 1 kB (greatwalllife 80.1 kB, over its 80 kB ceiling).
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';
import { makeFern, makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { makeStones } from './naturewater.js';
import { makeMist } from './naturedriftmist.js'; // not in the naturewater barrel: re-exported there it was pulled into the shared water chunk (and the Great Wall's life stage past 80 kB)

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('./naturegroundmat.js').TierLike} TierLike */
/** @typedef {{ object: THREE.Object3D, update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void }} Part */

const TAU = Math.PI * 2;
const WATER_Y = 0.035;
const HALF_W = P.CREEK.w / 2;
const water = (/** @type {number} */ x, /** @type {number} */ z) => P.creekDist(x, z) - HALF_W;
const TREES = Object.freeze([...P.BIG_TREES.spots, P.DOOR_TREE].map((t) => Object.freeze({ x: t.x, z: t.z, r: t.s + 0.4 })));
const SOLID = P.redwoodfogColliders();
/** Metres from (x, z) to the nearest log's axis (the walk-along logs and the hollow ones), less its radius. */
function logGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const l of P.LOGS) {
    const [ax, az] = l.from, [bx, bz] = l.to, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - l.r);
  }
  return best;
}
const nearRamp = (/** @type {number} */ x, /** @type {number} */ z) => P.LOG_RAMPS.some((k) => Math.hypot(x - k.from.x, z - (k.from.z + k.to.z) / 2) < 3);
const cabinGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.abs(x - P.CABIN.x) - P.CABIN.w / 2 - 1.2, Math.abs(z - P.CABIN.z) - P.CABIN.d / 2 - 1.2);
/** Clear ground for a plant of radius r: off the paths, the water, the colliders, the logs, their ramps and the cabin. */
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => P.pathGap(x, z) > r + 0.3 && water(x, z) > r && !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.2) && logGap(x, z) > r + 0.3 && !nearRamp(x, z) && cabinGap(x, z) > 0;

/** The recipe: rust needle litter, edge to edge; moss in patches, under the big trees and down both banks; the creek's bed of stones and silt; the trails worn into it. */
export const REDWOODFOG_FLOOR_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('litter'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 768, // about 16 cm a texel
  seed: 77,
  paths: P.PATHS,
  trees: TREES,
  water,
  colours: Object.freeze([0x8a5434, 0x744428, 0x9c6a40, 0x6a4430]), // redwood needles: rust, deep brown, a lighter copper, an old grey-brown
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 9, within: 0.64, ground: 'moss', amount: 0.62, modeAmount: 0, wobble: 3 }, // moss in patches, where the canopy drips
    { near: 'noise', scale: 3.2, within: 0.72, colour: 0x5c3624, amount: 0.4, modeAmount: 0 }, // damp dark hollows in the litter
    { near: 'noise', scale: 5, within: 0.74, ground: 'turf', amount: 0.32, modeAmount: 0, wobble: 2 }, // sorrel's soft green, a few patches only
    { near: (x, z) => water(x, z), from: 0.4, within: 3.4, ground: 'moss', amount: 0.78, wobble: 1.6 }, // green beside the stream
    { near: (x, z) => water(x, z), from: -HALF_W, within: 0.2, colour: 0x5f5a48, amount: 0.9, wobble: 0.3 }, // the creek's bed: grey silt and bedded stones, seen through the water
    { near: (x, z) => Math.min(...TREES.map((t) => Math.hypot(x - t.x, z - t.z) - t.r)), within: 2.6, colour: 0x5a3826, amount: 0.55, wobble: 1 }, // the dark, dry duff round each great foot
  ]),
  key: 'redwoodfog',
});

/** @type {WeakMap<THREE.Object3D, ReturnType<typeof makePaintedGround>>} */
const PAINTED = new WeakMap();

/** Build: paints the lawn and hides the trail ribbons (the painted trail is the path now: one worn way with soft edges). */
export function paintRedwoodfogFloor(/** @type {THREE.Scene} */ scene) {
  const lawn = /** @type {THREE.Mesh | undefined} */ (scene.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  for (const c of scene.children) if (c.userData.trail && /** @type {THREE.Mesh} */ (c).isMesh) c.visible = false; // (still the ground she walks on, and still its footstep sound)
  if (!lawn) return null;
  const painted = makePaintedGround({ ...REDWOODFOG_FLOOR_RECIPE, onto: lawn, grain: 0.55 });
  PAINTED.set(scene, painted);
  return painted;
}

/** Build: fallen branches (grey-brown, a twig or two) and little mushrooms at the foot of things. Into the kit's 'logs' bucket. */
export function drawWindfall(/** @type {K.Kit} */ kit, /** @type {{ paint: THREE.Material }} */ M) {
  const rnd = mulberry32(0x5eed41);
  let n = 0;
  for (let tries = 0; n < 26 && tries < 600; tries++) {
    const x = -48 + rnd() * 96, z = -38 + rnd() * 76, len = 1.4 + rnd() * 2.6, yaw = rnd() * TAU, r = 0.04 + rnd() * 0.05;
    if (!clear(x, z, len / 2)) continue;
    const hue = rnd() < 0.5 ? 0x6e5a48 : 0x5a4636;
    kit.put('logs', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.6, r, len, 5, 1, true), x, r * 0.8, z, { roll: Math.PI / 2, yaw }), hue, 0.6), { noCast: true });
    for (let k = 0; k < 2; k++) { // a twig off it
      const t = (rnd() - 0.5) * len * 0.7, tw = 0.4 + rnd() * 0.5, side = rnd() < 0.5 ? -1 : 1;
      const cx = x + Math.cos(yaw) * t, cz = z - Math.sin(yaw) * t;
      kit.put('logs', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.25, r * 0.4, tw, 4, 1, true), cx + Math.sin(yaw) * side * tw * 0.4, r, cz + Math.cos(yaw) * side * tw * 0.4, { roll: Math.PI / 2, yaw: yaw + side * (0.7 + rnd() * 0.4) }), hue, 0.5), { noCast: true });
    }
    n++;
  }
  // mushrooms: in little troops by a stump, a log or a big foot
  const hosts = [...P.STUMPS.map((s) => ({ x: s.x, z: s.z, r: s.r })), ...TREES, ...P.LOGS.map((l) => ({ x: (l.from[0] + l.to[0]) / 2, z: (l.from[1] + l.to[1]) / 2 + l.r + 0.2, r: 0.3 }))];
  hosts.forEach((h, i) => {
    const a0 = hash01(i, 3, 61) * TAU, troop = 3 + Math.floor(hash01(i, 4, 61) * 3), cap = hash01(i, 5, 61) < 0.5 ? 0xc9a066 : 0xd8c8a8;
    for (let k = 0; k < troop; k++) {
      const a = a0 + k * 0.32, d = h.r + 0.25 + hash01(i, k, 62) * 0.5, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, s = 0.05 + hash01(i, k, 63) * 0.06;
      if (P.pathGap(x, z) < 0.4 || water(x, z) < 0.3) continue;
      kit.put('logs', M.paint, K.paint(K.place(new THREE.CylinderGeometry(s * 0.25, s * 0.3, s * 1.6, 4, 1, true), x, s * 0.8, z), 0xe8dcc4, 0), { noCast: true }); // the stem
      kit.put('logs', M.paint, K.paint(K.place(new THREE.SphereGeometry(s, 6, 2, 0, TAU, 0, Math.PI / 2), x, s * 1.5, z, { sy: 0.6 }), cap, 0.3), { noCast: true }); // the cap
    }
  });
}

/** Resamples the creek's line every `step` metres: [x, z, along-x, along-z]. */
function creekLine(step = 0.6) {
  /** @type {number[][]} */ const out = [];
  const pts = P.CREEK.pts;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n + (i + 2 === pts.length ? 1 : 0); k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, (bx - ax) / len, (bz - az) / len]);
  }
  return out;
}

/** Build: the creek's water, clear over its painted bed, its edges melting into the bank (vertex alpha 0 at the rim, a pale green-blue in the middle). */
export function drawCreekWater(/** @type {THREE.Scene} */ scene) {
  const line = creekLine(), across = [-1.18, -0.75, -0.3, 0.3, 0.75, 1.18], alpha = [0, 0.42, 0.62, 0.62, 0.42, 0];
  const pos = [], col = [], idx = [];
  const deep = new THREE.Color(0x4f7f80), shallow = new THREE.Color(0x9cc6c0), c = new THREE.Color();
  for (let i = 0; i < line.length; i++) {
    const [x, z, ux, uz] = line[i], nx = -uz, nz = ux;
    for (let j = 0; j < across.length; j++) {
      const w = across[j] * HALF_W * (1 + (hash01(i, j, 71) - 0.5) * 0.16);
      pos.push(x + nx * w, WATER_Y, z + nz * w);
      c.copy(shallow).lerp(deep, 1 - Math.abs(across[j]) / 1.18);
      col.push(c.r, c.g, c.b, alpha[j]);
    }
  }
  const W = across.length;
  for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < W; j++) { const a = i * W + j, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.12 });
  mat.transparent = true;
  mat.depthWrite = false;
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'redwoodfog-creek:water';
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  scene.add(mesh);
  return mesh;
}

/** Where the life's plants stand. Same every walk. */
export function floorPlan() {
  const rnd = mulberry32(0x7f31);
  /** @type {{ x: number, z: number, yaw: number, scale: number }[]} */ const ferns = P.fernTufts().map((t) => ({ x: t.x, z: t.z, yaw: t.yaw, scale: 1.7 + t.s * 0.5 })); // the plan's tufts (the ones with a collider) grow into big arching sword ferns
  for (let tries = 0; ferns.length < 85 && tries < 6000; tries++) {
    const x = -49 + rnd() * 98, z = -39 + rnd() * 78, scale = 1.1 + rnd() * 1.1;
    if (!clear(x, z, scale * 0.45) || ferns.some((f) => Math.hypot(f.x - x, f.z - z) < 1.6)) continue;
    ferns.push({ x, z, yaw: rnd() * TAU, scale });
  }
  for (const [x, z, ux, uz] of creekLine(4.2)) for (const side of [-1, 1]) { // the bank's ferns, leaning out over the water
    const d = HALF_W + 0.55 + rnd() * 0.4, fx = x - uz * side * d, fz = z + ux * side * d;
    if (P.pathGap(fx, fz) < 1.2 || rnd() < 0.3 || SOLID.some((c) => Math.hypot(fx - c.x, fz - c.z) < c.r + 0.6)) continue;
    ferns.push({ x: fx, z: fz, yaw: Math.atan2(uz * side, -ux * side), scale: 1.2 + rnd() * 0.5 });
  }
  /** @type {{ x: number, z: number, yaw: number, scale: number }[]} */ const sorrel = [];
  for (let tries = 0; sorrel.length < 64 && tries < 6000; tries++) {
    const x = -49 + rnd() * 98, z = -39 + rnd() * 78;
    if (!clear(x, z, 0.3)) continue;
    for (let k = 0; k < 4 && sorrel.length < 64; k++) { const sx = x + (rnd() - 0.5) * 1.4, sz = z + (rnd() - 0.5) * 1.4; if (clear(sx, sz, 0.15)) sorrel.push({ x: sx, z: sz, yaw: rnd() * TAU, scale: 0.8 + rnd() * 0.5 }); } // sorrel grows in carpets
  }
  /** @type {{ x: number, z: number, yaw: number, scale: number }[]} */ const stones = [];
  for (const [x, z, ux, uz] of creekLine(1.5)) {
    const off = (rnd() - 0.5) * P.CREEK.w * 0.85, sx = x - uz * off, sz = z + ux * off;
    if (P.pathGap(sx, sz) < 0.2 || rnd() < 0.25) continue;
    stones.push({ x: sx, z: sz, yaw: rnd() * TAU, scale: 0.7 + rnd() * 0.8 });
  }
  const lineAll = creekLine(4), mist = [0.12, 0.3, 0.47, 0.62, 0.78, 0.93].map((f) => { const p = lineAll[Math.floor(f * (lineAll.length - 1))]; return { x: p[0], z: p[1], r: 4.5 }; });
  return { ferns, sorrel, stones, mist };
}

/** Sunbeams: where a long, soft shaft comes down between the trunks (a gap in the canopy), and the sun's lean. */
export const SUNBEAMS = Object.freeze({
  spots: Object.freeze([[-14, 13, 3.2], [-2, 3, 2.4], [12, -6, 3.6], [-28, 6, 2.6], [24, -18, 2.8], [-40, 20, 3.0], [6, 24, 2.4]]),
  lean: 0.42, // radians off the vertical
  from: -0.6, // the sun's bearing (the shafts lean away from it)
  length: 34,
  colour: 0xfff0cc,
  peak: 0.15,
});

function beamGeometry() {
  const S = SUNBEAMS, parts = [];
  for (const [x, z, w] of S.spots) {
    for (const turn of [0, Math.PI / 2]) {
      const g = new THREE.PlaneGeometry(w, S.length, 4, 8), p = g.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w + 0.5, v = p.getY(i) / S.length + 0.5;
        const edge = Math.sin(u * Math.PI) ** 1.6, along = Math.min(1, v / 0.18) * Math.min(1, (1 - v) / 0.45);
        col.push(1, 1, 1, S.peak * edge * along);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.translate(0, S.length / 2 - 0.4, 0);
      g.rotateY(turn);
      g.rotateZ(S.lean);
      g.rotateY(S.from);
      g.translate(x, 0, z);
      parts.push(g);
    }
  }
  return parts;
}

/** The life: ferns, sorrel, dressing, creek stones, the mist and the sunbeams, at the walk's tier. A group of its own, beside the life's (its children are the jay and the slugs only). */
export function createRedwoodfogFloorLife(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: TierLike }} */ ctx) {
  return withLocalUuids('redwoodfog-floor-life', () => floorLife(ctx));
}

function floorLife(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: TierLike }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, tier = ctx.tier ?? undefined, name = tierName(tier);
  const painted = PAINTED.get(scene) ?? paintRedwoodfogFloor(scene); // (a life made again, after a tier change or a story step, paints the lawn again: the last one's dispose gave it back)
  painted?.setTier(tier);
  const group = new THREE.Group();
  group.name = 'redwoodfog-floor:life';
  scene.add(group);
  const plan = floorPlan();
  /** @type {Part[]} */ const parts = [];
  if (name !== 'lite') {
    const ferns = makeFern({ placements: plan.ferns, frond: 9, colours: [0x3f6a34, 0x4a7a3a, 0x36602e], seed: 31, tier, reducedMotion: still });
    const sorrel = makeFlowers({ head: 'clover', placements: plan.sorrel, colours: [0xf2dde6, 0xead0dc], seed: 32, tier, reducedMotion: still });
    parts.push(ferns, sorrel);
  }
  parts.push(makeStones({ spots: plan.stones, y: WATER_Y, size: 0.16, colors: [0x7d776c, 0x6c6f74, 0x8a8780, 0x5f6066], seed: 33, tier }));
  parts.push(makeMist({ patches: plan.mist, y: WATER_Y, height: 0.7, color: 0xeef0e6, seed: 34, tier, reducedMotion: still }));
  parts.push(makeGroundDressing({
    placements: dressingPlacements({ box: { minX: -49, maxX: 49, minZ: -39, maxZ: 39 }, seed: 35, tufts: 0, stones: 16, pebbles: 50, paths: P.PATHS, trees: TREES, water, avoid: (x, z, r) => !clear(x, z, r) }),
    colours: [0x6f6a5e, 0x5c584e, 0x7d776c], seed: 35, tier, reducedMotion: still,
  }));
  /** @type {THREE.Mesh | null} */ let beams = null;
  /** @type {THREE.MeshBasicMaterial | null} */ let beamMat = null;
  if (name === 'high') {
    const geos = beamGeometry(), geo = new THREE.BufferGeometry();
    const pos = [], col = [], idx = [];
    let base = 0;
    for (const g of geos) {
      const p = g.attributes.position, c = g.attributes.color, ix = /** @type {THREE.BufferAttribute} */ (g.index);
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.getX(i), c.getY(i), c.getZ(i), c.getW(i)); }
      for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
      base += p.count;
      g.dispose();
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    geo.setIndex(idx);
    beamMat = new THREE.MeshBasicMaterial({ color: SUNBEAMS.colour, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    beams = new THREE.Mesh(geo, beamMat);
    beams.name = 'redwoodfog-floor:beams';
    beams.renderOrder = 2;
    Object.assign(beams.userData, { noCast: true, noMerge: true, noContactShadow: true });
    group.add(beams);
  }
  for (const p of parts) group.add(p.object);
  let T = 0, disposed = false;
  return {
    group,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!still) T += Math.min(dt, 0.1);
      for (const p of parts) p.update(T, cat);
      painted?.update(T, cat);
      if (beamMat) beamMat.opacity = still ? 1 : 0.82 + 0.18 * Math.sin(T * 0.21); // the shafts brighten and dim slowly, as the fog moves
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const p of parts) p.dispose();
      beams?.geometry.dispose();
      beamMat?.dispose();
      painted?.dispose(); // (the lawn's own material comes back, as in hollowground.js)
      PAINTED.delete(scene);
    },
  };
}
