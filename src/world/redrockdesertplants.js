// Red Rock Desert: THE PLANTS (lazy: built with the life, never at start-up). Junipers that branch (a twisted fluted trunk, two arms, round dark masses and a bleached dead limb), Mosey's old wide juniper,
// one dead grey juniper among the fins, sagebrush (low grey-green mounds), prickly pear (flat pads, a few pink-yellow blooms), clumps of bunch grass and flowering desert plants (orange globemallow,
// yellow brittlebush) tucked against the middle's rock groups, and a fringe of reeds on one side of the dry pool. They stand on the plan's own scatter spots (each already has its trunk collider in
// redrockdesertplan.js), so no collider changes. Built with the shared nature kit's mesher and assembler (natureplantgeo.js, natureplantbase.js) the way the Arches plants are: the kit's tree crowns
// are broadleaf, poplar, conifer and willow, and none is a juniper. One draw; trunks are rigid, only the foliage leans in the kit's wind; reduced motion holds still. No light, no see-through layer.
import * as THREE from 'three';
import { createMesher, rgb, stream, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import * as P from './redrockdesertplan.js';
import { middleColliders } from './redrockdesertmiddle.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {{ x: number, z: number, s: number, yaw: number, seed: number, kind: string }} Spot */
/** @typedef {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} LifeCtx */

const BARK = [0x6e4e3a, 0x957a62], SNAG = [0x9d9282, 0xd2c9b8], JUNIPER = [0x5a7253, 0x6b8262, 0x4f6549];
const SAGE = [0x8a9a6a, 0xa2ae82], PEAR = [0x6f8f4a, 0x8aa65a], GRASS = [0xb9a66a, 0xd8c78c], REED = [0x7a8a48, 0xa9a35e];
const BLOOM = { mallow: 0xe8743a, brittle: 0xf0c83c, pear: 0xf2a0b8 };

/** The plan's scatter, each spot given a kind: the big ones junipers, one dead snag among the fins, the small ones sage or (every third) prickly pear. Mosey's juniper last. @returns {Spot[]} */
export function plantSpots() {
  /** @type {Spot[]} */
  const out = [];
  [...P.flatsScatter(), ...P.windowsScatter()].forEach((t, i) => {
    const kind = t.s >= 0.85 ? (t.z < -60 && i % 4 === 1 ? 'snag' : 'juniper') : i % 3 === 0 ? 'pear' : 'sage';
    out.push({ x: t.x, z: t.z, s: t.s, yaw: t.yaw, seed: i + 1, kind });
  });
  if (!out.some((s) => s.kind === 'snag')) { const w = out.filter((s) => s.kind === 'juniper' && s.z < -42).pop(); if (w) w.kind = 'snag'; } // always one dead juniper
  const J = P.JUNIPER_SHADE;
  out.push({ x: J.x, z: J.z, s: 1.55, yaw: 0.6, seed: 99, kind: 'juniper' });
  return out;
}

/** Soft plants (no collider: a cat walks through grass): bunch grass and flowers by the middle's rocks, off the paths, the pool and every solid circle. @returns {Spot[]} */
export function softSpots() {
  const solid = [...P.redrockdesertColliders(), ...middleColliders()];
  const clear = (/** @type {number} */ x, /** @type {number} */ z) => P.pathGap(x, z) > 0.8 && !P.inWater(x, z) && solid.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.35);
  /** @type {Spot[]} */
  const out = [];
  const rnd = stream(77);
  const anchors = [[9, 14], [-14, -2], [12, 2], [-20, -18], [40, 10], [-40, -12], [38, -14], [-38, 28], [-28, 2], [24, 12], [6, -20], [-6, 32], [8, 32], [-22, 30], [20, 4], [32, -4], [-34, -16], [-16, 36]];
  const kinds = ['grass', 'mallow', 'grass', 'brittle', 'grass'];
  anchors.forEach(([x, z], g) => {
    for (let k = 0; k < 3; k++) {
      const a = rnd() * 6.283, d = 2.6 + rnd() * 1.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (clear(px, pz)) out.push({ x: px, z: pz, s: 1.05 + rnd() * 0.45, yaw: a, seed: 200 + g * 5 + k, kind: kinds[(g + k) % kinds.length] });
    }
  });
  const R = P.ROCK_POOL; // reeds along the pool's west side, standing in its damp edge
  for (let k = 0; k < 7; k++) out.push({ x: R.minX + 0.35 + (k % 2) * 0.35, z: R.minZ + 0.8 + k * 0.85, s: 0.85 + (k % 3) * 0.15, yaw: k * 1.3, seed: 400 + k, kind: 'reed' });
  return out;
}

/** @param {ReturnType<typeof createMesher>} m @param {Spot} s */
function drawPlant(m, s) {
  const S = s.s, c = Math.cos(s.yaw), n = Math.sin(s.yaw), rnd = stream(s.seed * 7 + 3);
  /** @param {number} px @param {number} py @param {number} pz @returns {V3} */
  const T = (px, py, pz) => [s.x + (c * px + n * pz) * S, py * S, s.z + (-n * px + c * pz) * S];
  const lean = (/** @type {number} */ top) => (/** @type {number} */ _x, /** @type {number} */ y) => clamp(y / (top * S), 0, 1) * 0.95;
  const mass = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ salt, top = 3.6, flat = 0.78, detail = 0) =>
    m.blob(T(px, py, pz), [r * S, r * flat * S, r * S], salt + s.seed, rgb(hex, 1.25), rgb(hex, 0.45), lean(top), { detail, jitter: 0.24, lowest: 0.6 });
  const limb = (/** @type {V3[]} */ pts, /** @type {number} */ r0, /** @type {number[]} */ col, sides = 4, shag = 0) =>
    m.tube(pts.map((p) => T(p[0], p[1], p[2])), (t) => S * r0 * (1 - 0.72 * t) * (1 + shag * Math.sin(t * 17 + s.seed)), sides, rgb(col[0]), rgb(col[1]), 0);
  const blade = (/** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ up, /** @type {number} */ w, /** @type {number[]} */ col) =>
    m.ribbon([T(0, 0, 0), T(Math.cos(a) * len * 0.3, up * len * 0.7, Math.sin(a) * len * 0.3), T(Math.cos(a) * len * 0.6, up * len, Math.sin(a) * len * 0.6)], (t) => w * S * (1 - t * 0.85), [-Math.sin(a), Math.cos(a)], rgb(col[0], 0.8), rgb(col[1], 1.2), lean(up * len), 0.2);

  if (s.kind === 'juniper') {
    const old = s.seed === 99, lx = (rnd() - 0.5) * 0.6, lz = (rnd() - 0.5) * 0.4, h = 1.05;
    limb([[0, -0.15, 0], [lx * 0.2, h * 0.3, lz * 0.2], [lx * 0.6, h * 0.65, lz * 0.5], [lx, h, lz]], 0.36, BARK, 5, 0.2); // a twisted, fluted trunk with a flared foot
    const arms = old ? 3 : 2;
    for (let k = 0; k < arms; k++) {
      const a = k * (6.283 / arms) + rnd() * 1.0, ex = lx + Math.cos(a) * 0.7, ez = lz + Math.sin(a) * 0.7, ey = h - 0.1 + k * 0.45 + rnd() * 0.25;
      limb([[lx * 0.7, h * 0.5 + k * 0.15, lz * 0.7], [lx + Math.cos(a) * 0.4, ey - 0.15, lz + Math.sin(a) * 0.4], [ex, ey + 0.2, ez]], 0.18, BARK, 4);
      mass(ex, ey + 0.45, ez, 0.78 + rnd() * 0.22, JUNIPER[k % 3], 10 + k * 3, 3.2, 1.08); // round, uneven clumps at staggered heights, not a flat umbrella
    }
    mass(lx + 0.15, h + 1.35, lz - 0.1, 0.95 + rnd() * 0.2, JUNIPER[1], 30, 3.2, 1.2, old ? 1 : 0); // the crown: taller than wide
    const a = rnd() * 6.283; // a dead limb, bleached silver, out of the crown
    limb([[lx, h * 0.8, lz], [lx + Math.cos(a) * 0.5, h + 0.9, lz + Math.sin(a) * 0.5], [lx + Math.cos(a) * 0.95, h + 1.8, lz + Math.sin(a) * 0.95]], 0.09, SNAG, 3);
  } else if (s.kind === 'snag') { // a dead juniper: a silver trunk, twisted, with bare reaching limbs
    limb([[0, -0.15, 0], [0.15, 0.7, 0.05], [-0.1, 1.4, 0.1], [0.12, 2.1, -0.05]], 0.3, SNAG, 5, 0.22);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.3 + rnd(), y0 = 0.8 + k * 0.4;
      limb([[0, y0, 0], [Math.cos(a) * 0.45, y0 + 0.4, Math.sin(a) * 0.45], [Math.cos(a) * 0.95, y0 + 0.85 + rnd() * 0.4, Math.sin(a) * 0.95]], 0.09, SNAG, 3);
    }
  } else if (s.kind === 'sage') { // two round grey-green mounds
    for (let k = 0; k < 2; k++) { const a = k * 3.1 + rnd(); mass(Math.cos(a) * 0.26, 0.42 + k * 0.12, Math.sin(a) * 0.26, 0.5 + rnd() * 0.15, SAGE[k % 2], 40 + k, 1.0, 1.0); } // round shrubby mounds standing up off the sand, not flat discs
  } else if (s.kind === 'pear') { // flat pads standing on edge, a bloom on two of them
    for (let k = 0; k < 4; k++) {
      const a = k * 1.3 + rnd() * 0.5, r = k < 2 ? 0 : 0.35, py = k < 2 ? 0.3 : 0.55 + (k - 2) * 0.12;
      m.blob(T(Math.cos(a) * r, py, Math.sin(a) * r), [0.32 * S, 0.3 * S, 0.09 * S], s.seed + 60 + k, rgb(PEAR[k % 2], 1.2), rgb(PEAR[0], 0.5), lean(1.2), { detail: 0, jitter: 0.1, lowest: 0.2 });
      if (k === 3) mass(Math.cos(a) * r, py + 0.32, Math.sin(a) * r, 0.1, BLOOM.pear, 70 + k, 1.2, 1);
    }
  } else if (s.kind === 'grass') { // a bunch of pale blades fanning out
    for (let k = 0; k < 4; k++) blade(k * 1.57 + rnd() * 0.4, 0.55 + rnd() * 0.25, 0.9, 0.07, GRASS);
  } else if (s.kind === 'reed') { // tall green stems, one brown head on the tallest
    for (let k = 0; k < 4; k++) blade(k * 1.6 + rnd() * 0.5, 1.2 + rnd() * 0.4, 1.4, 0.05, REED);
    mass(0.05, 1.55, 0, 0.07, 0x7a5238, 90, 1.6, 2.4);
  } else { // a flowering mound: a few green blades and a scatter of bright heads
    const bloom = s.kind === 'mallow' ? BLOOM.mallow : BLOOM.brittle;
    mass(0, 0.18, 0, 0.32, s.kind === 'mallow' ? SAGE[1] : 0x9aa874, 50, 0.8, 0.7);
    for (let k = 0; k < 2; k++) { const a = k * 3.1 + rnd() * 0.6; mass(Math.cos(a) * 0.22, 0.4 + rnd() * 0.15, Math.sin(a) * 0.22, 0.09, bloom, 52 + k, 0.8, 0.8); }
  }
}

/** The plants as one kit result ({ object, update(t, cat), dispose(), stats }, one draw). Every tier gets them all: the bigger plants stand on colliders, so they must be seen. */
export function makeRedrockdesertPlants(/** @type {LifeCtx} */ o) {
  const m = createMesher(), sh = createMesher(), big = plantSpots();
  for (const s of [...big, ...softSpots()]) drawPlant(m, s);
  for (const s of big) if (s.kind === 'juniper' || s.kind === 'snag') { // the shadow stand-in: a trunk and one round crown per tree (HIGH only)
    sh.tube([[s.x, 0, s.z], [s.x, 1.2 * s.s, s.z]], () => 0.25 * s.s, 4, [0, 0, 0], [0, 0, 0], 0);
    if (s.kind === 'juniper') sh.blob([s.x, 2.1 * s.s, s.z], [1.5 * s.s, 1.1 * s.s, 1.5 * s.s], s.seed, [0, 0, 0], [0, 0, 0], () => 0, { detail: 0, jitter: 0.1, lowest: 0.6 });
  }
  const r = assemble({ placements: [{ x: 0, z: 0, yaw: 0 }], seed: 9, tier: tierName(o?.tier), reducedMotion: !!o?.reducedMotion, geometry: m.build(), kind: 'redrockdesert-plants', amp: 0.3, push: 0, reach: 0, keep: 'all', shadow: true, shadowGeometry: sh.build() });
  r.object.name = 'redrockdesert:plants';
  return r;
}

/** Wraps the life's maker so the plants come and go with the life, on its clock. @template {LifeCtx} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withRedrockdesertPlants(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx), plants = makeRedrockdesertPlants({ tier: ctx?.tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(plants.object);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); plants.update(t, cat); },
      dispose() { life.group.remove(plants.object); plants.dispose(); life.dispose(); },
    };
  };
}
