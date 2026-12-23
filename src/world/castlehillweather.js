// CASTLE HILL, BEAUTY PASS: WATER AND WEATHER. Castle Hill has no water (the ditch is dry), so this is the weather that has just been over it. WHAT: (1) rain puddles standing in the low, trodden hollows
// beside the winding path on the level meadow, each one a sky-coloured sheet with a ring of dark wet mud round it that fades into the turf, a few soft rushes (Juncus effusus, the plant of every wet
// hollow in grassland on clay-capped chalk) and pebbles at the edge: ONE merged mesh, one draw call; (2) the nature kit's winged seed (docs/nature-kit/water.md, `makeDrift`) coming off the tall
// grass of the verge on the breeze and settling on the turf: one more draw. Nothing here is water the cat can enter: a puddle is a painted sheet 2 cm over the turf (no entry in `waters`, no
// collider, no light). Seeded (hash01, no random number), no clock read (the kit's `t` is the life's own), LOW draws half, LITE (bare or rung 6 and up) none. Reduced motion: the puddles never move,
// the seed lies still on the turf (the kit's still frame). Lazy: castlehillstageb.js chains addWeather onto the life slot; nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { makeDrift } from './naturedrift.js';
import * as P from './castlehillplan.js';
import { wildPlan } from './castlehillwildplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const WEATHER_TRI_CAP = 2500;
export const PUDDLE_MESH = 'castlehill:puddles';
const GROUND = P.createCastleHillGround();
const COLLIDERS = P.castleHillColliders();
const RIM = 32; // segments round a puddle's outline

/** 'high' | 'low' | 'lite' for the life's tier. @param {Tier} tier */
export function weatherLevel(tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 6) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** True where a puddle of radius r may lie: level meadow turf (the ground one height all over it), wholly off every path, clear of colliders, the bench, the hop-downs and the spawn. */
function fits(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = P.CASTLEHILL_BOUNDS;
  if (x < B.minX + 4 || x > B.maxX - 4 || z < B.minZ + 4 || z > B.maxZ - 4) return false;
  if (P.pathGap(x, z) < r * 2.2 + 0.35) return false; // the rim (1.5 r) and a hand more, clear of the walk
  for (let k = 0; k < 8; k++) if (Math.abs(GROUND.y(x + Math.cos(k * 0.785) * r * 2.2, z + Math.sin(k * 0.785) * r * 2.2)) > 0.02) return false; // level turf all round
  if (z < P.DITCH.maxZ + 6) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r * 2.2 + 0.6)) return false;
  const w = wildPlan(), spots = [...w.rabbits, ...w.rabbits.map((q) => q.to), w.mound, w.hog, w.toad]; // the wild animals' own ground (round two): keep a puddle off every one of their spots
  if (spots.some((q) => Math.hypot(x - q.x, z - q.z) < r * 1.5 + 1.4)) return false;
  if (P.GROVES.some((g) => Math.hypot(x - g[0], z - g[1]) < g[2] * 1.2 + r * 2.2 + 1)) return false; // clear of every grove's trunk and its crown's drip line (round two)
  return Math.hypot(x - P.BENCH.x, z - P.BENCH.z) > r * 2.2 + 1.2 && Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z) > r * 2.2 + 2.2;
}

/** The puddles: { x, z, r, yaw } (radius 0.55 to 1.3 m: a child sees them from the path, a cat steps round them), along the winding path's edge. Pure and seeded. */
export function puddleSpots() {
  /** @type {{ x: number, z: number, r: number, yaw: number }[]} */
  const out = [];
  P.PATHS[0].segs.forEach(([ax, az, bx, bz], leg) => {
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let d = 2.5; d < len - 1.5; d += 1.5) {
      const h = hash01(d, leg, 71);
      if (h > 0.8) continue;
      for (let a = 0; a < 4; a++) { // a few tries at each stop, either side, so a grove in the way moves the puddle and does not lose it (round two)
      const side = hash01(leg + a * 7, d, 72) < 0.5 ? -1 : 1, r = 0.8 + hash01(d, leg + a, 73) * 0.8, off = P.PATHS[0].w / 2 + r * 2.2 + 0.3 + hash01(d, leg + a * 5, 74) * 2.6;
      const x = ax + ((bx - ax) * d) / len + nx * off * side, z = az + ((bz - az) * d) / len + nz * off * side;
      if (fits(x, z, r) && !out.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + r) * 2.2 + 1) && out.length < 7) { out.push({ x, z, r, yaw: hash01(x, z, 75) * 6.283 }); break; }
      }
    }
  });
  return out;
}

const _c = new THREE.Color();
const rgb = (/** @type {number[]} */ out, /** @type {number} */ hex, /** @type {number} */ k = 1) => { _c.setHex(hex); out.push(_c.r * k, _c.g * k, _c.b * k); };
const SKY = 0xa9cde6, SKY_EDGE = 0x7fa6c2, MUD = 0x4a3b28, MUD_OUT = 0x86a257, GRASS_TIP = 0xa5c26c, STONES = [0x9a927f, 0x7f796b, 0x8d8573, 0x6f6b60];
const RUSH_ROOT = 0x3f6a2e, RUSH_TIP = 0x9cb35a;

/** One puddle: the sheet (a fan), the wet mud round it (a ring that darkens inward and fades to turf outward), rushes on the far side and pebbles in the mud. @param {{ pos: number[], col: number[] }} o */
function puddle(o, /** @type {{ x: number, z: number, r: number, yaw: number }} */ s, /** @type {number} */ every) {
  const { x, z, r, yaw } = s, edge = (/** @type {number} */ k, /** @type {number} */ f) => {
    const a = (k / RIM) * 6.283 + yaw, wob = 1 + 0.22 * Math.sin(a * 2 + yaw * 3) + 0.12 * Math.sin(a * 3 + yaw) + 0.06 * (hash01(x, z, k) - 0.5); // a lumpy outline, a little longer one way
    return [x + Math.cos(a) * r * wob * f * 1.18, z + Math.sin(a) * r * wob * f * 0.92];
  };
  const y0 = 0.022, sheet = y0 + 0.012;
  for (let k = 0; k < RIM; k++) {
    const [ax, az] = edge(k, 1), [bx, bz] = edge(k + 1, 1), [cx, cz] = edge(k, 1.45), [dx, dz] = edge(k + 1, 1.45), [ex, ez] = edge(k, 0.5), [fx, fz] = edge(k + 1, 0.5);
    // the sheet: open sky in the middle, going to the blue-grey of the bank seen through the shallow edge
    o.pos.push(x, sheet, z, ex, sheet, ez, fx, sheet, fz); rgb(o.col, SKY, 1.1); rgb(o.col, SKY, 1.0 + 0.08 * Math.sin(k * 1.7)); rgb(o.col, SKY, 1.0 + 0.08 * Math.sin(k * 1.7 + 1.7));
    o.pos.push(ex, sheet, ez, ax, sheet, az, bx, sheet, bz); rgb(o.col, SKY); rgb(o.col, SKY_EDGE); rgb(o.col, SKY_EDGE);
    o.pos.push(ex, sheet, ez, bx, sheet, bz, fx, sheet, fz); rgb(o.col, SKY); rgb(o.col, SKY_EDGE); rgb(o.col, SKY);
    // the wet mud: dark where it meets the water, fading to the turf's own colour at its outer edge (no hard line)
    o.pos.push(ax, y0, az, cx, y0 - 0.006, cz, dx, y0 - 0.006, dz); rgb(o.col, MUD); rgb(o.col, MUD_OUT); rgb(o.col, MUD_OUT);
    o.pos.push(ax, y0, az, dx, y0 - 0.006, dz, bx, y0, bz); rgb(o.col, MUD); rgb(o.col, MUD_OUT); rgb(o.col, MUD);
    if (k % 2 === 0) { // the turf's own short blades along the outer edge, leaning out over it, so the mud has no ruled edge
      const [gx, gz] = edge(k, 1.35), lean = 0.1 + 0.1 * hash01(gx, gz, 60), h = 0.12 + 0.12 * hash01(gz, gx, 61), a = (k / RIM) * 6.283 + yaw, w = 0.04;
      o.pos.push(gx - Math.sin(a) * w, y0, gz + Math.cos(a) * w, gx + Math.sin(a) * w, y0, gz - Math.cos(a) * w, gx + Math.cos(a) * lean, y0 + h, gz + Math.sin(a) * lean); rgb(o.col, RUSH_ROOT, 0.9); rgb(o.col, RUSH_ROOT, 0.9); rgb(o.col, GRASS_TIP);
    }
  }
  // the rushes: a clump or three on the far (hill) side of the puddle, each blade a three-triangle curved strip, dark at the root and straw at the tip
  const clumps = every > 1 ? 2 : 4;
  for (let c = 0; c < clumps; c++) {
    const [px, pz] = edge(Math.floor((c + 0.5 + 2 * hash01(x, z, 80)) * (RIM / (clumps + 1.5))), 1.3 + 0.2 * hash01(x, c, 81));
    const blades = every > 1 ? 6 : 9, tall = 0.5 + 0.35 * hash01(px, pz, 82);
    for (let b = 0; b < blades; b++) {
      const ang = (b / blades) * 6.283 + hash01(px, b, 83) * 1.5, lean = 0.1 + 0.28 * hash01(pz, b, 84), hh = tall * (0.55 + 0.6 * hash01(px + b, pz, 85)), w = 0.012 + hh * 0.012;
      const bx = px + Math.cos(ang) * 0.04, bz = pz + Math.sin(ang) * 0.04, dx = Math.cos(ang), dz = Math.sin(ang), qx = -dz * w, qz = dx * w;
      const mx = bx + dx * lean * hh * 0.25, mz = bz + dz * lean * hh * 0.25, tx = bx + dx * lean * hh, tz = bz + dz * lean * hh;
      o.pos.push(bx - qx, 0, bz - qz, bx + qx, 0, bz + qz, mx - qx * 0.7, hh * 0.55, mz - qz * 0.7);
      rgb(o.col, RUSH_ROOT, 0.8); rgb(o.col, RUSH_ROOT, 0.8); rgb(o.col, RUSH_ROOT);
      o.pos.push(bx + qx, 0, bz + qz, mx + qx * 0.7, hh * 0.55, mz + qz * 0.7, mx - qx * 0.7, hh * 0.55, mz - qz * 0.7);
      rgb(o.col, RUSH_ROOT, 0.8); rgb(o.col, RUSH_ROOT); rgb(o.col, RUSH_ROOT);
      o.pos.push(mx - qx * 0.7, hh * 0.55, mz - qz * 0.7, mx + qx * 0.7, hh * 0.55, mz + qz * 0.7, tx, hh, tz);
      rgb(o.col, RUSH_ROOT); rgb(o.col, RUSH_ROOT); rgb(o.col, RUSH_TIP);
    }
  }
  // pebbles in the mud: low, half-sunk, eight faces each
  const stones = every > 1 ? 3 : 6;
  for (let k = 0; k < stones; k++) {
    const [px, pz] = edge(Math.floor(hash01(x, z, 90 + k) * RIM), 1.15 + 0.3 * hash01(z, k, 91)), rad = 0.06 + 0.07 * hash01(px, pz, 92), hex = STONES[k % 4];
    const top = y0 + rad * 0.55, ring = (/** @type {number} */ i) => [px + Math.cos((i / 4) * 6.283 + k) * rad * 1.15, pz + Math.sin((i / 4) * 6.283 + k) * rad];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = ring(i), [bx, bz] = ring(i + 1);
      o.pos.push(ax, y0 - 0.01, az, bx, y0 - 0.01, bz, px, top, pz); rgb(o.col, hex, 0.7); rgb(o.col, hex, 0.7); rgb(o.col, hex, 1.12);
      o.pos.push(ax, y0 - 0.01, az, px, y0 - 0.05, pz, bx, y0 - 0.01, bz); rgb(o.col, hex, 0.5); rgb(o.col, hex, 0.5); rgb(o.col, hex, 0.5);
    }
  }
}

/** The puddles' geometry for a level: { geometry, tris, spots }. 'lite' builds nothing; 'low' keeps every other puddle with fewer rushes and pebbles. */
export function puddleGeometry(/** @type {'high' | 'low' | 'lite'} */ level) {
  if (level === 'lite') return { geometry: null, tris: 0, spots: /** @type {{ x: number, z: number, r: number, yaw: number }[]} */ ([]) };
  const every = level === 'low' ? 2 : 1, spots = puddleSpots().filter((_, i) => i % every === 0), o = { pos: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]) };
  for (const s of spots) puddle(o, s, every);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
  g.computeVertexNormals();
  return { geometry: g, tris: o.pos.length / 9, spots };
}

/** The seed's sources: the tall grass of the verge on the level meadow, up wind of the open lawn (the breeze goes toward +x, +z). */
export const SEED_SOURCES = Object.freeze([{ x: 10, z: 33, r: 2.4, height: 1 }, { x: 16, z: 30.5, r: 2, height: 1 }, { x: -2, z: 26, r: 2.4, height: 1 }, { x: -9, z: 21.5, r: 2, height: 1 }]);
const SEED_COLORS = [0xe9dcc0, 0xd8c8a0, 0xf0e6cf];

/**
 * Adds the puddles and the drifting seed to the life object (chaining update and dispose onto it, keeping every other member). LITE adds nothing.
 * @template {{ group?: import('three').Object3D, dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void }} L
 * @param {L} life @param {{ tier?: Tier, reducedMotion?: boolean } | undefined} ctx
 */
export function addWeather(life, ctx) {
  const level = weatherLevel(ctx?.tier);
  const parent = life.group;
  if (level === 'lite' || !parent) return life;
  const built = puddleGeometry(level), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(/** @type {THREE.BufferGeometry} */ (built.geometry), mat);
  mesh.name = PUDDLE_MESH;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const seed = makeDrift({ seed: 0x5eed, tier: level, reducedMotion: !!ctx?.reducedMotion, kind: 'seed', sources: [...SEED_SOURCES], count: 30, size: 0.9, colors: SEED_COLORS, wind: { x: 0.5, z: 0.33 }, ground: 0.014 });
  if (/** @type {import('three').Mesh} */ (seed.object).isMesh) { seed.object.userData.noMerge = true; parent.add(seed.object); }
  parent.add(mesh);
  const still = !!ctx?.reducedMotion;
  let T = 0, done = false;
  return {
    ...life,
    puddles: mesh,
    seed,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      seed.update(T, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      seed.dispose();
      parent.remove(mesh);
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}
