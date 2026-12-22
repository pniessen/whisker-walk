// HARVEST HOLLOW: THE GROUND, BEAUTY PASS. What the olive turf and the tan paths lacked, drawn as real shapes at a size a child sees from the path:
//   - tufts of dry meadow grass (timothy and fescue in autumn: gold, straw and green-gold blades, darker at the root, bent out and over) in clumps that thicken along the verges and under the trees,
//   - fieldstone: rounded cobbles lining the path edges (glacial stones, as turned up by every New England plough), pebbles on the lane, a few bigger stones in the turf,
//   - the cart lane: two worn wheel ruts and a grassy hump between them (what a farm lane really looks like), and
//   - a litter of fallen oak and maple leaves (broad, pointed, flat) in drifts under the ring and the orchard.
// Look only: TWO merged non-casting meshes (two draws), no collider, no light, no words, no random draw (a seeded stream), nothing moves, so reduced motion shows the same frame.
// LOW keeps half, LITE (bare, rung 7 or more) none. Part of the lazy stage (hollowstageb.js wraps the life slot with addHollowGround); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import * as P from './hollowplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const GROUND = Object.freeze({ tufts: 290, stones: 30, pebbles: 10, leaves: 66, patches: 56, blade: 4, ruts: Object.freeze({ x: 0.78, w: 0.14, z0: 6, z1: 29.5 }), seed: 0x6a0d, maxTris: 2500, margin: 1.0 });
const TUFT_TOP = [0xd8c46c, 0xe6d58a, 0xc2b24e, 0xb0b04c, 0xcfa65a], TUFT_ROOT = [0x8a8a3a, 0x9a8438, 0x7a8a36];
const STONE = [0xa09078, 0xb0a088, 0x8e8068, 0x988c78, 0xa89a80];
const LEAF = [0xc84c30, 0xe0a830, 0xd8782c, 0xb8402c, 0xeab640, 0xa86a2a];
const RUT = 0x946a3c, GRASS = 0xa6a04a;
const PATCH = [0xc8b858, 0x84a040, 0xc4b060, 0xb89a44, 0x94b04a, 0xc0a24c], PATCH_SHADE = [0x7a5c2c, 0x6a6a2c, 0x88682e]; // straw, clover green, bleached, dry, fresh; under the trees: leaf mould and shade

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function groundLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** @type {{ x: number, z: number, r: number }[] | null} */ let solids = null;
/** Everything solid (the walk's colliders), plus the patch's soil and the burrow's door step: nothing of the ground's goes on or against these. */
function keepOut() {
  solids ??= P.hollowColliders().map((c) => ({ x: c.x, z: c.z, r: c.r + 0.4 }));
  return solids;
}
const inPatch = (/** @type {number} */ x, /** @type {number} */ z) => x > P.PATCH.minX - 0.4 && x < P.PATCH.maxX + 0.4 && z > P.PATCH.minZ - 0.4 && z < P.PATCH.maxZ + 0.4;
/** Is (x, z) free for ground detail: inside the bounds, clear of every collider, the burrow's step and (for grass) the patch's soil. */
export function free(/** @type {number} */ x, /** @type {number} */ z, grass = true) {
  const B = P.HOLLOW_BOUNDS, m = GROUND.margin;
  if (x < B.minX + m || x > B.maxX - m || z < B.minZ + m || z > B.maxZ - m) return false;
  if (Math.hypot(x - P.HOLLOW_SPAWN.x, z - P.HOLLOW_SPAWN.z) < 1.2) return false; // the cat's own spot
  if (grass && inPatch(x, z)) return false;
  for (const c of keepOut()) if (Math.hypot(x - c.x, z - c.z) < c.r) return false;
  return Math.hypot(x - P.BURROW.x, z - P.BURROW.z - P.BURROW.r) > 1.4 || z < P.BURROW.z + P.BURROW.r * 0.2;
}
/** How much the turf is wanted at (x, z): thick along the verges and under the ring and the orchard, thinner on the open middle. */
function want(/** @type {number} */ x, /** @type {number} */ z) {
  const gap = P.pathGap(x, z), edge = Math.max(Math.abs(x), Math.abs(z));
  const ring = Math.min(1, Math.max(0, (edge - 14) / 10));
  const orchard = Math.min(1, Math.max(0, 1 - Math.min(...P.orchardTrees().map((t) => Math.hypot(x - t.x, z - t.z))) / 5));
  return Math.min(1, 0.5 + 0.5 * Math.exp(-Math.max(gap, 0) / 3.2) + 0.3 * ring + 0.25 * orchard);
}

/** The plan as plain numbers: every tuft, stone, pebble, leaf and rut run. Same seed, same plan. */
export function groundPlan(level = 'high') {
  if (level === 'lite') return { tufts: [], stones: [], leaves: [], ruts: [], patches: [] };
  const half = level === 'low';
  const rnd = mulberry32(GROUND.seed);
  /** @type {{ x: number, z: number, h: number, yaw: number, tone: number, n: number }[]} */ const tufts = [];
  for (let tries = 0; tufts.length < GROUND.tufts && tries < 9000; tries++) {
    const x = (rnd() - 0.5) * 58, z = (rnd() - 0.5) * 58, take = rnd(), h = 0.4 + rnd() * 0.36, yaw = rnd() * 6.28, tone = rnd();
    if (take > want(x, z) || P.pathGap(x, z) < 0.25 || !free(x, z)) continue;
    tufts.push({ x: r2(x), z: r2(z), h: r2(h), yaw: r2(yaw), tone: r2(tone), n: 0 });
    const bx = x + 0.34 * Math.cos(yaw), bz = z + 0.34 * Math.sin(yaw); // clumps: a second tuft beside it half the time
    if (rnd() < 0.5 && free(bx, bz) && P.pathGap(bx, bz) > 0.25) tufts.push({ x: r2(bx), z: r2(bz), h: r2(h * 0.7), yaw: r2(yaw + 2), tone: r2(tone), n: 0 });
  }
  for (let i = 0; i < 26; i++) { // the lane's hump, between the ruts
    const z = GROUND.ruts.z0 + 1 + (i / 26) * (GROUND.ruts.z1 - GROUND.ruts.z0 - 2) + rnd() * 0.6, x = (rnd() - 0.5) * 0.3;
    if (free(x, z, false) && Math.hypot(x - P.HOLLOW_SPAWN.x, z - P.HOLLOW_SPAWN.z) > 1.8) tufts.push({ x: r2(x), z: r2(z), h: r2(0.3 + rnd() * 0.2), yaw: r2(rnd() * 6.28), tone: r2(rnd()), n: 1 });
  }
  /** @type {{ x: number, z: number, r: number, tone: number, yaw: number, flat: number }[]} */ const stones = [];
  for (const g of P.PATHS) { // cobbles along both edges of every path, in clusters
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let d = 0.5; d < len - 0.4; d += 0.9 + rnd() * 1.1) {
        for (const side of [-1, 1]) {
          if (rnd() > 0.55) continue;
          const off = g.w / 2 + (rnd() - 0.45) * 0.55, x = ax + ux * d - uz * off * side, z = az + uz * d + ux * off * side;
          if (!free(x, z, false)) continue;
          const k = 1 + Math.floor(rnd() * 3);
          for (let c = 0; c < k; c++) stones.push({ x: r2(x + (rnd() - 0.5) * 0.4), z: r2(z + (rnd() - 0.5) * 0.4), r: r2(0.05 + rnd() * rnd() * 0.12), tone: r2(rnd()), yaw: r2(rnd() * 6.28), flat: r2(0.6 + rnd() * 0.25) });
        }
      }
    }
  }
  stones.length = Math.min(stones.length, GROUND.stones);
  for (let i = 0, tries = 0; i < GROUND.pebbles && tries < 900; tries++) { // pebbles on the lane itself
    const x = (rnd() - 0.5) * 2.6, z = 3 + rnd() * 26.5;
    if (!free(x, z, false)) continue;
    stones.push({ x: r2(x), z: r2(z), r: r2(0.04 + rnd() * 0.04), tone: r2(rnd()), yaw: r2(rnd() * 6.28), flat: 0.55 }); i++;
  }
  for (let i = 0, tries = 0; i < 6 && tries < 400; tries++) { // a few bigger stones in the turf near the ring, the kind a plough leaves at a field's edge
    const a = rnd() * 6.28, d = 14 + rnd() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (P.pathGap(x, z) < 2 || !free(x, z)) continue;
    stones.push({ x: r2(x), z: r2(z), r: r2(0.26 + rnd() * 0.12), tone: r2(rnd()), yaw: r2(rnd() * 6.28), flat: 0.55 }); i++;
  }
  /** @type {{ x: number, z: number, s: number, yaw: number, tone: number, tilt: number }[]} */ const leaves = [];
  for (let tries = 0; leaves.length < GROUND.leaves && tries < 6000; tries++) { // drifts: a leaf and two beside it
    const x = (rnd() - 0.5) * 58, z = (rnd() - 0.5) * 58, take = rnd(), s = 0.17 + rnd() * 0.12, yaw = rnd() * 6.28, tone = rnd(), tilt = (rnd() - 0.5) * 0.25;
    const edge = Math.max(Math.abs(x), Math.abs(z)), under = Math.min(1, Math.max(0, (edge - 16) / 8)) * 0.8 + Math.min(1, Math.max(0, 1 - Math.min(...P.orchardTrees().map((t) => Math.hypot(x - t.x, z - t.z))) / 4)) * 0.8;
    if (take > 0.05 + under * 0.9 || P.pathGap(x, z) < -0.4 && rnd() < 0.7 || !free(x, z)) continue;
    for (let k = 0; k < 3; k++) { const dx = k ? (rnd() - 0.5) * 0.9 : 0, dz = k ? (rnd() - 0.5) * 0.9 : 0; if (k && !free(x + dx, z + dz)) continue; leaves.push({ x: r2(x + dx), z: r2(z + dz), s: r2(s * (k ? 0.85 + rnd() * 0.3 : 1)), yaw: r2(k ? rnd() * 6.28 : yaw), tone: r2(k ? (tone + rnd() * 0.3) % 1 : tone), tilt: r2(tilt) }); }
  }
  /** @type {{ x: number, z: number, rx: number, rz: number, yaw: number, tone: number, shade: number }[]} */ const patches = [];
  for (let tries = 0; patches.length < GROUND.patches && tries < 3000; tries++) {
    const x = (rnd() - 0.5) * 58, z = (rnd() - 0.5) * 58, take = rnd(), rx = 1.3 + rnd() * 1.5, rz = rx * (0.55 + rnd() * 0.4), yaw = rnd() * 3.14, tone = rnd();
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (take > 0.55 + 0.4 * Math.exp(-Math.max(P.pathGap(x, z), 0) / 4) || P.pathGap(x, z) < rx + 0.3 || !free(x, z)) continue;
    patches.push({ x: r2(x), z: r2(z), rx: r2(rx), rz: r2(rz), yaw: r2(yaw), tone: r2(tone), shade: edge > 20 ? 1 : 0 });
  }
  const R = GROUND.ruts;
  /** @type {{ x: number, z0: number, z1: number }[]} */ const ruts = [];
  for (const side of [-1, 1]) for (let z = R.z0; z < R.z1; z += 2.4 + rnd() * 1.2) { const z1 = Math.min(R.z1, z + 2.2 + rnd() * 1.6); if (rnd() < 0.9) ruts.push({ x: side * R.x, z0: r2(z), z1: r2(z1) }); }
  /** @template T @param {T[]} a @returns {T[]} */
  const cut = (a) => (half ? a.filter((_, i) => i % 2 === 0) : a);
  return { tufts: cut(tufts), stones: cut(stones), leaves: cut(leaves), ruts: cut(ruts), patches: cut(patches) };
}

const _c = new THREE.Color();
/** @param {number[]} pos @param {number[]} col @param {number[]} nor */
function tri(pos, col, nor, /** @type {number[][]} */ v, /** @type {number[]} */ c) {
  for (let i = 0; i < 3; i++) { pos.push(...v[i]); _c.setHex(c[i]); col.push(_c.r, _c.g, _c.b); nor.push(0, 1, 0); }
}
const hex = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

/** The turf and leaves: one geometry. A tuft is GROUND.blade tapered blades fanned from a root, each bent outward and over at the tip, dark at the root and bright at the tip; a leaf is a pointed diamond with a notch. */
export function turfGeometry(/** @type {ReturnType<typeof groundPlan>} */ plan) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  for (const t of plan.tufts) {
    const rt = TUFT_ROOT[Math.floor(t.tone * 7) % 3], top = TUFT_TOP[Math.floor(t.tone * 31) % TUFT_TOP.length];
    for (let k = 0; k < GROUND.blade; k++) {
      const a = t.yaw + (k / GROUND.blade) * 6.283 + Math.sin(k * 2.1 + t.x) * 0.4, lean = 0.1 + 0.18 * ((k * 37) % 5) / 5, hh = t.h * (0.65 + 0.35 * ((k * 13 + Math.floor(t.z * 10)) % 7) / 6) * (k === 0 ? 1.15 : 1);
      const ca = Math.cos(a), sa = Math.sin(a), w = 0.066 + 0.014 * (k % 3);
      const bx = t.x + ca * 0.03, bz = t.z + sa * 0.03;
      const tx = bx + ca * lean * hh * 1.6, tz = bz + sa * lean * hh * 1.6;
      tri(pos, col, nor, [[bx - sa * w, 0, bz + ca * w], [bx + sa * w, 0, bz - ca * w], [tx, hh, tz]], [rt, rt, hex(top, 0xffffff, 0.06 * (k % 3))]);
    }
  }
  for (const l of plan.leaves) {
    const s = l.s, ca = Math.cos(l.yaw), sa = Math.sin(l.yaw), c = LEAF[Math.floor(l.tone * 31) % LEAF.length], dark = hex(c, 0x6a2a10, 0.2);
    const p = (/** @type {number} */ u, /** @type {number} */ v) => [l.x + u * ca - v * sa, 0.035 + l.tilt * (u + v) * 0.4, l.z + u * sa + v * ca];
    tri(pos, col, nor, [p(-s * 0.3, 0), p(s * 0.3, 0), p(0, s * 0.95)], [dark, dark, c]); // the blade, pointed
    tri(pos, col, nor, [p(-s * 0.3, 0), p(s * 0.3, 0), p(0, -s * 0.55)], [dark, dark, c]); // and its rounded base
  }
  return buffer(pos, col, nor);
}

/** The stones and the ruts: one geometry. A stone is a squashed, jittered octahedron (8 faces, flat shaded) sunk a little into the earth; a rut is a ribbon of darker packed earth with a ragged edge. */
export function stoneGeometry(/** @type {ReturnType<typeof groundPlan>} */ plan) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const s of plan.stones) {
    const g = new THREE.OctahedronGeometry(s.r, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const j = 0.82 + 0.36 * Math.abs(Math.sin((p.getX(i) + s.x * 3) * 91 + (p.getZ(i) + s.z * 5) * 53 + p.getY(i) * 17)); p.setXYZ(i, p.getX(i) * j * 1.15, p.getY(i) * s.flat, p.getZ(i) * j); }
    g.rotateY(s.yaw); g.translate(s.x, s.r * s.flat * 0.55, s.z);
    g.computeVertexNormals();
    const n = p.count, cl = new Float32Array(n * 3);
    _c.setHex(STONE[Math.floor(s.tone * 31) % STONE.length]);
    for (let i = 0; i < n; i++) { const top = 0.78 + 0.3 * Math.max(0, p.getY(i) / (s.r * s.flat)); cl[i * 3] = _c.r * top; cl[i * 3 + 1] = _c.g * top; cl[i * 3 + 2] = _c.b * top; }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    parts.push(g);
  }
  for (const r of plan.ruts) { // ribbon in 0.7 m steps, the edge wandering a little
    const steps = Math.max(2, Math.round((r.z1 - r.z0) / 0.7));
    const at = (/** @type {number} */ i) => { const z = r.z0 + ((r.z1 - r.z0) * i) / steps, w = GROUND.ruts.w * (0.75 + 0.5 * Math.abs(Math.sin(z * 2.3 + r.x * 5))); return { z, xa: r.x - w + Math.sin(z * 0.9) * 0.05, xb: r.x + w + Math.sin(z * 0.9) * 0.05 }; };
    const edge = hex(RUT, 0xb58b5a, 0.5);
    for (let i = 0; i < steps; i++) {
      const a = at(i), b = at(i + 1), y = 0.028;
      tri(pos, col, nor, [[a.xa, y, a.z], [b.xa, y, b.z], [a.xb, y, a.z]], [edge, edge, edge]);
      tri(pos, col, nor, [[a.xb, y, a.z], [b.xa, y, b.z], [b.xb, y, b.z]], [edge, edge, edge]);
    }
  }
  for (const q of plan.patches) { // turf-tone patches: a fan of six to eight triangles, bright at the middle, melting into the lawn colour at the rim
    const n = 7, tone = q.shade ? PATCH_SHADE[Math.floor(q.tone * 31) % PATCH_SHADE.length] : PATCH[Math.floor(q.tone * 31) % PATCH.length], rim = hex(tone, GRASS, 1), ca = Math.cos(q.yaw), sa = Math.sin(q.yaw);
    const pt = (/** @type {number} */ k) => { const a = (k / n) * 6.283, r = 0.8 + 0.35 * Math.abs(Math.sin(k * 2.7 + q.x)), u = Math.cos(a) * q.rx * r, v = Math.sin(a) * q.rz * r; return [q.x + u * ca - v * sa, 0.016, q.z + u * sa + v * ca]; };
    for (let k = 0; k < n; k++) tri(pos, col, nor, [[q.x, 0.016, q.z], pt(k + 1), pt(k)], [tone, rim, rim]);
  }
  const ribbon = buffer(pos, col, nor);
  const out = parts.length ? mergeGeometries([...parts.map((g) => (g.index ? g.toNonIndexed() : g)), ribbon.getAttribute('position').count ? ribbon : null].filter(/** @returns {g is THREE.BufferGeometry} */ (g) => !!g)) : ribbon;
  return out ?? ribbon;
}

function buffer(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/** @param {THREE.BufferGeometry} g */
export const triangles = (g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;

/** Adds the ground's detail to the hollow's life group (hollowlife.js) by chaining dispose onto it. LITE adds nothing. */
export function addHollowGround(/** @type {{ dispose(): void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const plan = groundPlan(groundLevel(ctx?.tier));
  const home = ctx?.scene.getObjectByName('hollow:life');
  if (!home || !(plan.tufts.length + plan.stones.length + plan.leaves.length + plan.ruts.length)) return life;
  const turf = new THREE.Mesh(turfGeometry(plan), litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const rock = new THREE.Mesh(stoneGeometry(plan), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  turf.name = 'hollow:turf'; rock.name = 'hollow:stones';
  for (const m of [turf, rock]) {
    m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    home.add(m);
  }
  let done = false;
  return {
    ...life,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const m of [turf, rock]) { home.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}
