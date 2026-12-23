// LAVENDER VALLEY: THE DRY STREAM (a beauty pass: water and weather). The valley's stream never holds water, so its marks are the ones a dry stream of the hill country keeps (the Luberon kind): the bed is
// strewn with rounded pale limestone, in gravel bars of many small cobbles lying along the old flow, with a few big stones at the foot of the banks (the shared nature kit's makeStones, in limestone colours, each at the bed's own
// height), and clumps of giant reed (Arundo donax, the cane that grows in every dry Provencal stream bed: pale stems 1.3 to 2.2 m, long arching blades, a tan plume on top) stand against the banks and sway a little in the wind.
// Two draw calls: the kit's stones (one instanced mesh) and one merged non-casting mesh of cobbles and reeds. No collider, no light, no texture, no words. Seeded by hash01 only, standing on the bed's own height, clear of the paths
// (0.5 m), the bridge's shade, the colliders and the spawn. The reeds sway as a pure function of the walk's clock; reduced motion holds one pleasant still frame. LOW keeps half, LITE (bare, rung 7 or more) none of it.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addStream); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { farLevel } from './lavenderfar.js';
import { makeStones } from './naturewaterbed.js';

/** @typedef {Parameters<typeof farLevel>[0]} Tier */
export const CAPS = Object.freeze({ cobbles: 66, reeds: 0, stones: 9 }); // reed clumps taken out in round two (HQ); the reed code stays dormant
export const MAX_TRIANGLES = 2400; // the stones (80 each) and the merged mesh together
export const STILL_T = 6; // the held moment under reduced motion
const SALT = 131;
const SEED = 0x1a7d;
const COBBLE_TRIS = 15, STONE_TRIS = 80;
const LIMESTONE = Object.freeze([0xded6c6, 0xc9c0ae, 0xb8ae9a, 0x9d9484, 0x8f8574, 0xc4b79c, 0xa89f8c]);

/** @typedef {{ x: number, z: number, y: number, s: number }} Site */

/** True where a piece may stand: in the bed, level, clear of the paths, the bridge, the colliders and the spawn. */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {ReturnType<typeof P.createLavenderGround>} */ ground, /** @type {ReturnType<typeof P.lavenderColliders>} */ sol, /** @type {number} */ edge, /** @type {number} */ pathClear) {
  if (Math.abs(x) > P.BED_HW - edge || z < P.STREAM.minZ || z > P.STREAM.maxZ) return false;
  if (Math.abs(z - P.BRIDGE.z) < 2.6 || P.pathGap(x, z) < pathClear) return false;
  if (Math.abs(ground.y(x, z + 0.5) - ground.y(x, z - 0.5)) > 0.02) return false; // the flat of the bed, not a cascade
  if (Math.hypot(x - P.LAVENDER_SPAWN.x, z - P.LAVENDER_SPAWN.z) < 3) return false;
  return !sol.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);
}

/** The gravel bars' cobbles, the reed clumps and the big stones, in a fixed order. Pure; the same every walk. */
export function streamSites() {
  const ground = P.createLavenderGround(), sol = P.lavenderColliders();
  const at = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => ({ x, z, y: ground.y(x, z) + 0.02, s });
  /** @type {Site[]} */ const cobbles = [];
  /** @type {Site[]} */ const reeds = [];
  /** @type {Site[]} */ const stones = [];
  // gravel bars: a bar is a long low drift of cobbles, thick in the middle, lying along the old flow
  for (let b = 0; b < 16 && cobbles.length < CAPS.cobbles; b++) {
    const first = cobbles.length, cz = P.STREAM.minZ + 4 + b * 5.4 + 1.6 * (hash01(b, 1, SALT) - 0.5), cx = b % 2 ? -0.95 + 0.3 * hash01(b, 2, SALT) : 0.1 + 0.9 * hash01(b, 2, SALT), len = 0.9 + 0.8 * hash01(b, 3, SALT);
    for (let k = 0; k < 14; k++) {
      const u = (hash01(b * 20 + k, 4, SALT) - 0.5) * 2, x = cx + (hash01(b * 20 + k, 5, SALT) - 0.5) * 0.8 * (1 - u * u * 0.6), z = cz + u * len;
      if (!free(x, z, ground, sol, 0.12, 0.5) || cobbles.some((c) => Math.hypot(c.x - x, c.z - z) < 0.24)) continue;
      cobbles.push(at(x, z, hash01(b * 20 + k, 6, SALT)));
      if (cobbles.length >= CAPS.cobbles || cobbles.length - first >= 6) break;
    }
  }
  // reed clumps: against the banks, where the bed is wet longest in the rare rain
  for (let n = 0; n < 120 && reeds.length < CAPS.reeds; n++) {
    const side = n % 2 ? 1 : -1, x = side * (P.BED_HW - 0.22 - 0.2 * hash01(n, 7, SALT)), z = P.STREAM.minZ + 2 + (P.STREAM.maxZ - P.STREAM.minZ - 4) * hash01(n, 8, SALT);
    if (!free(x, z, ground, sol, 0.05, 0.7) || reeds.some((c) => Math.hypot(c.x - x, c.z - z) < 4)) continue;
    reeds.push(at(x, z, hash01(n, 9, SALT)));
  }
  // the big stones: at the foot of a bank or lying out in a bar, spaced apart
  for (let n = 0; n < 120 && stones.length < CAPS.stones; n++) {
    const x = (hash01(n, 10, SALT) - 0.5) * (2 * P.BED_HW - 0.7), z = P.STREAM.minZ + 2 + (P.STREAM.maxZ - P.STREAM.minZ - 4) * hash01(n, 11, SALT);
    if (!free(x, z, ground, sol, 0.3, 0.6) || stones.some((c) => Math.hypot(c.x - x, c.z - z) < 3)) continue;
    stones.push(at(x, z, hash01(n, 12, SALT)));
  }
  return { cobbles, reeds, stones };
}

/** The sites a level draws: all on high, every other one on low, none on lite. */
export function streamFor(/** @type {string} */ level) {
  const all = streamSites(), half = (/** @type {Site[]} */ a) => a.filter((_, i) => i % 2 === 0);
  if (level === 'lite') return { cobbles: [], reeds: [], stones: [] };
  return level === 'low' ? { cobbles: half(all.cobbles), reeds: half(all.reeds), stones: half(all.stones) } : all;
}

const _c = new THREE.Color();
/** Collects flat-shaded triangles: a colour, a sway weight (0 still .. 1 the free tip) and a phase at each corner. */
class Soup {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ col = [];
  /** @type {number[]} */ wt = [];
  /** @type {number[]} */ ph = [];
  /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} hex @param {number[]} w @param {number} phase */
  tri(a, b, c, hex, w, phase) {
    this.pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { _c.setHex(hex[i]); this.col.push(_c.r, _c.g, _c.b); this.wt.push(w[i]); this.ph.push(phase); }
  }
  get triangles() { return this.pos.length / 9; }
}
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { _c.setHex(a).lerp(new THREE.Color(b), t); return _c.getHex(); };

/** A cobble: a five-sided dome (two rings and a point, fifteen triangles), squashed, turned, two tones. */
function cobble(/** @type {Soup} */ s, /** @type {Site} */ p) {
  const r = 0.12 + 0.13 * p.s + 0.04 * hash01(p.s * 99, 1, SALT), a0 = p.s * 40, sy = 0.5 + 0.2 * hash01(p.s * 77, 2, SALT);
  const pale = LIMESTONE[Math.floor(hash01(p.s * 55, 3, SALT) * LIMESTONE.length)], dark = mix(pale, 0x6f665a, 0.4), top = mix(pale, 0xf4efe2, 0.35);
  const lo = [], hi = [];
  for (let k = 0; k < 5; k++) {
    const a = a0 + (k / 5) * Math.PI * 2, j = 0.85 + 0.3 * hash01(p.s * 31 + k, 4, SALT);
    lo.push([p.x + Math.cos(a) * r * j, p.y - 0.03, p.z + Math.sin(a) * r * j * 0.8]);
    hi.push([p.x + Math.cos(a + 0.3) * r * 0.62 * j, p.y + r * sy * 0.7, p.z + Math.sin(a + 0.3) * r * 0.5 * j]);
  }
  const apex = [p.x + r * 0.08, p.y + r * sy, p.z];
  const z3 = [0, 0, 0];
  for (let k = 0; k < 5; k++) {
    const k2 = (k + 1) % 5;
    s.tri(lo[k], lo[k2], hi[k], [dark, dark, pale], z3, 0); s.tri(lo[k2], hi[k2], hi[k], [dark, pale, pale], z3, 0); s.tri(hi[k], hi[k2], apex, [pale, pale, top], z3, 0);
  }
}

/** A clump of giant reed: six pale canes (slim three-sided spires) with eight arching blades leaving them at different heights, and a tan plume on the tallest three. */
function reed(/** @type {Soup} */ s, /** @type {Site} */ p) {
  const lean = p.x < 0 ? 1 : -1; // the clump leans out over the bed, away from the bank
  for (let k = 0; k < 6; k++) {
    const h1 = hash01(p.s * 500 + k, 20, SALT), h2 = hash01(p.s * 500 + k, 21, SALT), ang = (k / 6) * Math.PI * 2 + p.s * 5, rr = 0.12 * h1;
    const bx = p.x + Math.cos(ang) * rr, bz = p.z + Math.sin(ang) * rr, ht = 1.3 + 0.9 * h2, ph = h1 * 6.28, lx = lean * 0.06 * ht + (h1 - 0.5) * 0.12, lz = (h2 - 0.5) * 0.14;
    const tip = [bx + lx, p.y + ht, bz + lz], w = 0.024, base = [p.y - 0.02];
    const ring = [0, 1, 2].map((i) => [bx + Math.cos(ang + i * 2.094) * w, base[0], bz + Math.sin(ang + i * 2.094) * w]);
    const stem = [0xb9ad72, 0xb9ad72, 0xd6cb8e]; // the pale straw cane
    for (let i = 0; i < 3; i++) s.tri(ring[i], ring[(i + 1) % 3], tip, stem, [0, 0, 1], ph);
    if (k < 3) { // the plume: a tapering four-sided cone of seed, tan to silver
      const pb = [bx + lx * 0.9, p.y + ht * 0.9, bz + lz * 0.9], pr = [0, 1, 2, 3].map((i) => [pb[0] + Math.cos(i * 1.571) * 0.09, pb[1] - 0.12, pb[2] + Math.sin(i * 1.571) * 0.09]), pt = [tip[0] + lean * 0.06, tip[1] + 0.2, tip[2]];
      for (let i = 0; i < 4; i++) s.tri(pr[i], pr[(i + 1) % 4], pt, [0xb8a47a, 0xb8a47a, 0xe3d8bd], [0.86, 0.86, 1], ph);
    }
    // two blades from each of the first four canes: long, narrow, arching out and down
    if (k < 6) for (let j = 0; j < 2; j++) {
      const f = 0.35 + 0.3 * hash01(p.s * 500 + k * 2 + j, 22, SALT), oa = ang + j * 3.14 + (h2 - 0.5), len = 0.85 + 0.45 * h1, ox = bx + lx * f, oy = p.y + ht * f, oz = bz + lz * f;
      const dx = Math.cos(oa), dz = Math.sin(oa), nx = -dz * 0.055, nz = dx * 0.055;
      const m = [ox + dx * len * 0.5, oy + len * 0.28, oz + dz * len * 0.5], e = [ox + dx * len, oy + len * 0.05, oz + dz * len];
      const g0 = 0x7f8a4c, g1 = 0xa3a45e, g2 = 0xc9bd7a;
      s.tri([ox - nx, oy, oz - nz], [ox + nx, oy, oz + nz], [m[0] - nx * 0.8, m[1], m[2] - nz * 0.8], [g0, g0, g1], [f, f, 0.6], ph + j);
      s.tri([ox + nx, oy, oz + nz], [m[0] + nx * 0.8, m[1], m[2] + nz * 0.8], [m[0] - nx * 0.8, m[1], m[2] - nz * 0.8], [g0, g1, g1], [f, 0.6, 0.6], ph + j);
      s.tri([m[0] - nx * 0.8, m[1], m[2] - nz * 0.8], [m[0] + nx * 0.8, m[1], m[2] + nz * 0.8], e, [g1, g1, g2], [0.6, 0.6, 1], ph + j);
    }
  }
}

/** The stream's dressing as one geometry (vertex colours) and what it holds. */
export function streamGeometry(/** @type {ReturnType<typeof streamFor>} */ sites) {
  const soup = new Soup();
  for (const p of sites.cobbles) cobble(soup, p);
  for (const p of sites.reeds) reed(soup, p);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(soup.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(soup.col, 3));
  g.computeVertexNormals();
  return { geometry: g, weight: Float32Array.from(soup.wt), phase: Float32Array.from(soup.ph), triangles: soup.triangles };
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the dry stream's dressing to the valley's life: the kit's stones and one merged mesh. Returns the same life, grown (`stream` holds the level and the counts). */
export function addStream(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  const sites = streamFor(level);
  const state = { level, triangles: 0, still, counts: { cobbles: sites.cobbles.length, reeds: sites.reeds.length, stones: sites.stones.length } };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {ReturnType<typeof makeStones> | null} */ let stones = null;
  /** @type {Float32Array | null} */ let rest = null;
  /** @type {{ weight: Float32Array, phase: Float32Array } | null} */ let sway = null;
  const place = (/** @type {number} */ t) => {
    if (!mesh || !rest || !sway) return;
    const pos = /** @type {THREE.BufferAttribute} */ (mesh.geometry.attributes.position), a = /** @type {Float32Array} */ (pos.array);
    for (let i = 0, n = sway.weight.length; i < n; i++) {
      const w = sway.weight[i];
      if (w === 0) continue;
      const k = w * w * 0.07, ph = sway.phase[i] + rest[i * 3 + 2] * 0.35; // the wind runs down the stream, so neighbouring clumps lag each other
      a[i * 3] = rest[i * 3] + k * Math.sin(t * 0.9 + ph);
      a[i * 3 + 2] = rest[i * 3 + 2] + k * 0.5 * Math.sin(t * 0.7 + ph * 1.3 + 1);
    }
    pos.needsUpdate = true;
  };
  if (scene && level !== 'lite') {
    if (sites.cobbles.length || sites.reeds.length) {
      const { geometry, weight, phase, triangles } = streamGeometry(sites);
      mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0, side: THREE.DoubleSide }));
      mesh.name = 'lavender:stream';
      mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
      Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
      rest = Float32Array.from(/** @type {Float32Array} */ (geometry.attributes.position.array)); sway = { weight, phase };
      scene.add(mesh);
      state.triangles += triangles;
      place(STILL_T);
    }
    if (sites.stones.length) {
      stones = makeStones({ seed: SEED, tier: level, reducedMotion: still, spots: sites.stones.map((p) => ({ x: p.x, z: p.z, y: p.y, yaw: p.s * 6.28, scale: 0.9 + 0.5 * p.s })), y: 0, top: 0.1, size: 0.26, colors: [...LIMESTONE] });
      scene.add(stones.object);
      state.triangles += stones.count * STONE_TRIS;
    }
  }
  const dispose = life.dispose, update = life.update;
  return Object.assign(life, {
    stream: state,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (!still) place(t); return update.call(life, dt, t, cat); },
    dispose() {
      if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; }
      if (stones) { stones.dispose(); stones = null; }
      dispose();
    },
  });
}
