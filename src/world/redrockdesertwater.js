// Red Rock Desert, the water and weather pass (lazy stage, with redrockdesertstageb.js). The rock pool at the end of the dry wash is rebuilt: the square blue plate and its tan frame are gone; in their place
// an uneven pool in the red rock (a gentle colour from pale shallows to deeper middle), a dark wet-rock lip right at the waterline, a ring of low half-sunk boulders with one open side where the wash comes in,
// pebbles that show their tops in the shallows, and a few clumps of rush on the bank. The kit's soft damp bank (makeShoreline, still water: strength 0, no foam) and its rings (makeRipples: a small
// creature touching the water now and then, and the cat when she wades) ride on the life. The dry wash gets washed cobbles and a few lodged boulders. Seeded only (hash01, a seeded stream); no collider, no light;
// the painted pieces join the place's own paint and water meshes (no draw call of their own); the kit pieces are two draw calls. Nothing here reads a clock: the kit's pieces run on the walk's own.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import * as P from './redrockdesertplan.js';
import { makeShoreline } from './naturewatershore.js';
import { makeRipples } from './naturewaterripples.js';

const SEED = 0x7e4d;
const R = P.ROCK_POOL;
const CX = (R.minX + R.maxX) / 2, CZ = (R.minZ + R.maxZ) / 2; // the pool's middle
const BASE_R = 2.95; // the waterline is never nearer than this to the middle (the kit's shore circle lies just inside it)
const WATER_Y = 0.05;
const ENTRY = Math.atan2(-8 - CZ, 5 - CX); // the way the wash comes in: from the north-east (the bed's middle point is (5, -8))
export const POOL_WATER = Object.freeze({ id: 'pool', kind: /** @type {const} */ ('circle'), x: CX, z: CZ, r: BASE_R });

/** The waterline's radius at angle `a`: an uneven round pool, 3.15 to 3.41 m (inside the plan's 7 m square). */
const rim = (/** @type {number} */ a) => BASE_R + 0.14 * (1 + Math.sin(2 * a + 0.7)) + 0.09 * (1 + Math.sin(3 * a + 2.1)) + 0.05 * (1 + Math.sin(5 * a + 4.0));
const col = (/** @type {number} */ hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** A flat ring-grid of triangles facing up: `rings` is [[fraction of the radius, hex, extra metres]...] from the middle out (the first fraction 0 is the middle point). */
function disc(/** @type {number} */ y, /** @type {number} */ seg, /** @type {[number, number, number][]} */ rings) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const rgb = [];
  const at = (/** @type {number} */ i, /** @type {number} */ k) => { const a = (i / seg) * Math.PI * 2, [f, , add] = rings[k], r = f * rim(a) + add; return [CX + Math.cos(a) * r, CZ + Math.sin(a) * r, rings[k][1]]; };
  const push = (/** @type {number[]} */ p) => { pos.push(p[0], y, p[1]); rgb.push(...col(p[2])); };
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    for (let k = 0; k < rings.length - 1; k++) {
      const a0 = at(i, k), a1 = at(j, k), b0 = at(i, k + 1), b1 = at(j, k + 1);
      if (rings[k][0] === 0 && rings[k][2] === 0) { push(a0); push(b1); push(b0); } else { push(a0); push(a1); push(b1); push(a0); push(b1); push(b0); }
    }
  }
  const g = new THREE.BufferGeometry();
  const n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  return g;
}

const ROCKS = [0x9a4a32, 0xb0563a, 0xa8503a, 0xc06a44, 0xb98862, 0xa05a40];
const PEBBLES = [0xb89a7c, 0xa8806a, 0xc9a487, 0x9a6a50, 0x8d7a68, 0xc79a8d, 0xb0907a]; // washed sandstone and chert, warm: never white

/** The pool's own pieces, into the place's paint and water meshes: the water, the wet lip, the lip boulders, the pebbles and the rushes. */
function drawPool(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const water = /** @type {[number, number, number][]} */ ([[0, 0x2f6f8e, 0], [0.55, 0x3d8098, 0], [0.88, 0x55908e, 0], [1, 0x6e8466, 0.02]]); // deep sky blue in the middle (deep enough to stay blue under the low sky's glare), green shallows at the edge
  kit.put('water', M.paint, disc(WATER_Y, 24, water), { noCast: true });
  kit.put('paint', M.paint, disc(0.034, 24, [[1, 0x4a2e22, -0.1], [1, 0x5a3b2c, 0.05], [1, 0x7a5640, 0.18]]), { noCast: true }); // the wet rock lip: dark right at the waterline, fading outward (the water lies above it)
  for (const [i, [a, out, r, hex]] of /** @type {[number, number, number, number][]} */ ([ // low boulders half sunk at the lip, in uneven groups (a big one with smaller ones against it), none where the wash comes in
    [2.2, 0.3, 0.42, 0xa8503a], [2.5, 0.5, 0.34, 0xb98862], [2.75, 0.28, 0.24, 0x9a4a32], [3.35, 0.35, 0.36, 0xb0563a], [3.6, 0.55, 0.22, 0xc9a487],
    [4.85, 0.32, 0.38, 0x9a4a32], [5.1, 0.5, 0.24, 0xb98862], [1.55, 0.3, 0.3, 0xa8503a], [0.15, 0.4, 0.26, 0x7a4a3c],
  ]).entries()) {
    const d = Math.atan2(Math.sin(a - ENTRY), Math.cos(a - ENTRY));
    if (Math.abs(d) < 0.5) continue;
    kit.put('paint', M.paint, K.paint(K.blob(CX + Math.cos(a) * (rim(a) + out), 0.04, CZ + Math.sin(a) * (rim(a) + out), r, 900 + i, { detail: r > 0.37 ? 1 : 0, squash: 0.48 + hash01(i, 5, 72) * 0.06 }), hex, hash01(i, 9, 74) - 0.5), { noCast: true });
  }
  for (let i = 0; i < 6; i++) { // pebbles in the shallows beside the lip, pale and grey, showing their tops (two or three together)
    const a = ((i % 3 === 0 ? 2.3 : i % 3 === 1 ? 3.7 : 4.9) + (hash01(i, 11, 75) - 0.5) * 0.9), f = 0.8 + 0.14 * hash01(i, 13, 76), r = 0.08 + hash01(i, 15, 77) * 0.08;
    kit.put('paint', M.paint, K.paint(K.blob(CX + Math.cos(a) * rim(a) * f, 0.045, CZ + Math.sin(a) * rim(a) * f, r, 940 + i, { detail: 0, squash: 0.6 }), PEBBLES[i % PEBBLES.length], hash01(i, 17, 78) - 0.5), { noCast: true });
  }
  for (let i = 0; i < 4; i++) { // rush clumps on the bank beside the wash's mouth, off every path
    const a = ENTRY + (i - 1.5) * 0.45 + (hash01(i, 19, 79) - 0.5) * 0.2, out = rim(a) + 0.4 + hash01(i, 21, 80) * 0.3, x = CX + Math.cos(a) * out, z = CZ + Math.sin(a) * out;
    for (let k = 0; k < 8; k++) {
      const h = 0.6 + hash01(i, k, 81) * 0.4, lean = 0.06 + hash01(i, k, 82) * 0.18, dir = hash01(i, k, 83) * Math.PI * 2;
      const blade = new THREE.ConeGeometry(0.03, h, 3, 1, true);
      blade.translate(0, h / 2, 0);
      kit.put('paint', M.paint, K.paint(K.place(blade, x + (hash01(i, k, 84) - 0.5) * 0.3, 0.03, z + (hash01(i, k, 85) - 0.5) * 0.3, { pitch: Math.cos(dir) * lean, roll: Math.sin(dir) * lean }), k % 3 ? 0x7a9548 : 0x94a45a, hash01(i, k, 86) - 0.5), { noCast: true });
    }
  }
}

/** Where the dry wash's cobbles (gravel bars along the bed) and the boulders the last flood left lodged at its edge lie: { x, z, r, boulder }. Pure and seeded; off every path, the pool, the rim rocks and the plants. */
export function washStones() {
  const W = P.DRY_WASH, mid = [(W.from.x + W.to.x) / 2 + 3, (W.from.z + W.to.z) / 2 - 2];
  const along = (/** @type {number} */ t) => (t < 0.5 ? [W.from.x + (mid[0] - W.from.x) * t * 2, W.from.z + (mid[1] - W.from.z) * t * 2, mid[0] - W.from.x, mid[1] - W.from.z] : [mid[0] + (W.to.x - mid[0]) * (t - 0.5) * 2, mid[1] + (W.to.z - mid[1]) * (t - 0.5) * 2, W.to.x - mid[0], W.to.z - mid[1]]);
  const rnd = mulberry32(SEED), rocks = P.rimRocks(), plants = [...P.flatsScatter(), ...P.windowsScatter()];
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => P.pathGap(x, z) > 0.6 + r && Math.hypot(x - CX, z - CZ) > BASE_R + 1.2 + r && !rocks.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1 + r) && !plants.some((c) => Math.hypot(x - c.x, z - c.z) < 0.9 + r);
  /** @type {{ x: number, z: number, r: number, boulder: boolean }[]} */ const out = [];
  for (let bar = 0; bar < 9; bar++) { // gravel bars: a handful of cobbles together, one bigger among smaller
    const t = 0.06 + 0.88 * ((bar + hash01(bar, 2, 90) * 0.7) / 9), [px, pz, dx, dz] = along(t), len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len;
    const side = (hash01(bar, 4, 91) - 0.5) * 4.2;
    for (let k = 0; k < 2; k++) {
      const r = k === 0 ? 0.17 + rnd() * 0.1 : 0.09 + rnd() * 0.07, x = px + nx * (side + (rnd() - 0.5) * 1.4) + (dx / len) * (rnd() - 0.5) * 1.6, z = pz + nz * (side + (rnd() - 0.5) * 1.4) + (dz / len) * (rnd() - 0.5) * 1.6;
      if (free(x, z, r)) out.push({ x, z, r, boulder: false });
    }
  }
  for (const [t, side] of /** @type {[number, number][]} */ ([[0.32, -2.3], [0.58, 2.4], [0.8, -1.9]])) {
    const [px, pz, dx, dz] = along(t), len = Math.hypot(dx, dz), x = px - (dz / len) * side, z = pz + (dx / len) * side, r = 0.3 + hash01(t * 100, 1, 92) * 0.12;
    if (free(x, z, r)) out.push({ x, z, r, boulder: true });
  }
  return out;
}

function drawWash(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  washStones().forEach((s, n) => {
    const blob = s.boulder ? K.blob(s.x, 0.03, s.z, s.r, 980 + n, { detail: 1, squash: 0.5 }) : K.blob(s.x, s.r * 0.15, s.z, s.r, 960 + n, { detail: 0, squash: 0.55 });
    kit.put('paint', M.paint, K.paint(blob, s.boulder ? ROCKS[n % ROCKS.length] : PEBBLES[n % PEBBLES.length], s.boulder ? 0.2 : hash01(n, 3, 93) - 0.5), { noCast: true });
  });
}

/** The painted and merged pieces (called by the place's own build with its kit: they join its paint and water meshes). */
export function drawRedrockWater(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  drawPool(kit, M);
  drawWash(kit, M);
}

/** The kit's live pieces for the pool: a soft damp bank (still water: no foam) and rings where something touches the water. One draw call each; LITE draws none. */
export function createRedrockWater(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: [POOL_WATER], y: WATER_Y, ground: 0.014, strength: 0, minAcross: 0, wetWidth: 1.4, water: P.LOOK.water, light: 0xf2ddba, foam: 0x7a9a96, wet: 0x4a2e22 });
  const rip = makeRipples({ ...base, max: 4, y: WATER_Y, color: 0xdcebee, every: 5.5, ambient: [{ x: CX - 1.0, z: CZ + 0.6 }, { x: CX + 0.9, z: CZ - 0.9 }, { x: CX - 0.2, z: CZ + 1.6 }] });
  const parts = [shore, rip];
  for (const p of parts) { if (!(/** @type {import('three').Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); }
  let lastTouch = -9;
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (cat && !ctx.reducedMotion && t - lastTouch > 0.45 && Math.hypot(cat.x - CX, cat.z - CZ) < BASE_R - 0.15) { lastTouch = t; rip.touch(cat.x, cat.z, t); } // her paws in the shallows
      for (const p of parts) p.update(t, cat);
    },
    dispose() { for (const p of parts) p.dispose(); },
  };
}
