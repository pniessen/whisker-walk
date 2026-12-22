// ARCHES beauty pass: THE BIG PLANTS (lazy: loaded with the life, never at start-up). Utah junipers (old and twisted with a bleached dead limb, young and narrow), pinyon pines (round dark domes),
// the grey skeleton of a dead juniper, cliffrose (a tall pale-blossomed shrub) and banana yucca (a rosette and a cream spike), placed by archesplantplan.js. Built from the shared nature kit's mesher and
// assembler (natureplantgeo.js, natureplantbase.js): the kit's own tree crowns are broadleaf, poplar, conifer and willow, and none makes a gnarled juniper, a dome pinyon, a snag or a yucca (a kit crown also
// costs 832 triangles a tree against the 2,500 this pass has). Every plant is its own shape (not an instanced copy), merged into ONE draw. Trunks are rigid; only the foliage leans in the kit's wind.
// Reduced motion holds the kit's still frame; LOW keeps half the plants, LITE none. No collider, no light, no see-through layer.
import * as THREE from 'three';
import { createMesher, rgb, stream, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { archesPlantSpots, keepForTier } from './archesplantplan.js';
import { withLightShade } from './archesshade.js';
import { withNatureCorners } from './archescorners.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {import('./archesplantplan.js').PlantSpot} PlantSpot */
/** @typedef {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} LifeCtx */

const BARK = [0x7a5a47, 0x9c8570], SNAG = [0xa59a88, 0xcfc6b4], JUNIPER = [0x66765a, 0x74835f, 0x56654d], PINYON = [0x3d5a3a, 0x486a42], ROSE = [0x7b8a62, 0x6c7b56];
const BLOSSOM = 0xefe6c0, BLADE = 0x7f9a58, STALK = 0xbaa66c;

/** @param {ReturnType<typeof createMesher>} m @param {PlantSpot} s */
function drawPlant(m, s) {
  const S = s.scale, c = Math.cos(s.yaw), n = Math.sin(s.yaw), rnd = stream(s.seed * 7 + 3), far = s.far;
  /** @param {number} px @param {number} py @param {number} pz @returns {V3} */
  const T = (px, py, pz) => [s.x + (c * px + n * pz) * S, s.y + py * S, s.z + (-n * px + c * pz) * S];
  const lean = (/** @type {number} */ top) => (/** @type {number} */ _x, /** @type {number} */ y) => clamp((y - s.y) / (top * S), 0, 1) * 0.95;
  /** A leaf mass at local (px, py, pz). */
  const mass = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ salt, top = 3.6, flat = 0.78, detail = 0) =>
    m.blob(T(px, py, pz), [r * S, r * flat * S, r * S], salt + s.seed, rgb(hex, 1.25), rgb(hex, 0.4), lean(top), { detail, jitter: 0.24, lowest: 0.6 });
  /** A rigid limb through local points, tapering from r0. */
  const limb = (/** @type {V3[]} */ pts, /** @type {number} */ r0, /** @type {number[]} */ col, sides = 4, shag = 0) =>
    m.tube(pts.map((p) => T(p[0], p[1], p[2])), (t) => S * r0 * (1 - 0.72 * t) * (1 + shag * Math.sin(t * 17 + s.seed)), sides, rgb(col[0]), rgb(col[1]), 0);

  if (s.kind === 'juniper' || s.kind === 'young') {
    const young = s.kind === 'young', lx = (rnd() - 0.5) * 0.6, lz = (rnd() - 0.5) * 0.4, h = young ? 1.0 : 1.05;
    limb([[0, -0.2, 0], [lx * 0.2, h * 0.3, lz * 0.2], [lx * 0.6, h * 0.65, lz * 0.5], [lx, h, lz]], young ? 0.2 : 0.4, BARK, far ? 5 : 6, young ? 0.05 : 0.2); // a thick, twisted, fluted trunk with a flared foot
    if (young) { // a narrow cone of three lumps
      mass(lx, h + 0.25, lz, 0.7, JUNIPER[0], 1, 2.6, 1.2); mass(lx, h + 0.95, lz, 0.5, JUNIPER[1], 2, 2.6, 1.25); mass(lx * 1.1, h + 1.55, lz, 0.3, JUNIPER[2], 3, 2.6, 1.3);
      return;
    }
    const arms = far ? 1 : 2;
    for (let k = 0; k < arms; k++) {
      const a = k * 3.1 + rnd() * 1.1, ex = lx + Math.cos(a) * 0.95, ez = lz + Math.sin(a) * 0.95, ey = h + 0.35 + rnd() * 0.3;
      limb([[lx * 0.7, h * 0.6 + k * 0.2, lz * 0.7], [lx + Math.cos(a) * 0.45, h + 0.1, lz + Math.sin(a) * 0.45], [ex, ey, ez]], 0.2, BARK, 4);
      mass(ex, ey + 0.3, ez, 0.95 + rnd() * 0.25, JUNIPER[k % 3], 10 + k * 3, 3.2, 0.85);
    }
    mass(lx, h + 0.95, lz, 1.25 + rnd() * 0.2, JUNIPER[1], 30, 3.2, 0.9, far ? 0 : 1); // the crown: one dense round mass
    if (!far) { // a dead limb, bleached silver, reaching out of the crown: a juniper's signature
      const a = rnd() * 6.283;
      limb([[lx, h * 0.8, lz], [lx + Math.cos(a) * 0.5, h + 0.9, lz + Math.sin(a) * 0.5], [lx + Math.cos(a) * 1.0, h + 1.9, lz + Math.sin(a) * 1.0]], 0.1, SNAG, 4);
    }
  } else if (s.kind === 'pinyon') {
    limb([[0, -0.2, 0], [0.04, 0.45, 0.02], [-0.03, 0.9, 0.05]], 0.3, BARK, far ? 5 : 6, 0.12);
    const ring = 2;
    for (let k = 0; k < ring; k++) {
      const a = k * (6.283 / ring) + rnd(), r = 0.95 + rnd() * 0.2;
      mass(Math.cos(a) * 0.7, 1.35 + rnd() * 0.2, Math.sin(a) * 0.7, r, PINYON[k % 2], 50 + k, 3.2, 0.8);
    }
    mass(0, 1.9, 0, 1.2, PINYON[0], 60, 3.2, 0.8, far ? 0 : 1); // the dome's crown, a round dark mass
  } else if (s.kind === 'snag') {
    limb([[0, -0.15, 0], [0.12, 0.7, 0.05], [-0.1, 1.5, 0.1], [0.1, 2.3, -0.05]], 0.24, SNAG, 5, 0.18);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.3 + rnd(), y0 = 0.9 + k * 0.4;
      limb([[0, y0, 0], [Math.cos(a) * 0.45, y0 + 0.45, Math.sin(a) * 0.45], [Math.cos(a) * 0.9, y0 + 0.95 + rnd() * 0.4, Math.sin(a) * 0.9]], 0.09, SNAG, 4);
    }
  } else if (s.kind === 'cliffrose') { // a dense mound of grey-green lumps over short grey stems, the cream blossom heaped on top
    limb([[0.1, -0.05, 0], [0.15, 0.3, 0.1], [0.2, 0.55, 0.15]], 0.07, BARK, 4);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + rnd();
      mass(Math.cos(a) * 0.4, 0.7 + rnd() * 0.15, Math.sin(a) * 0.4, 0.55 + rnd() * 0.1, ROSE[k % 2], 70 + k, 1.6, 1.0);
    }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 1; mass(Math.cos(a) * 0.4, 1.0 + k * 0.06, Math.sin(a) * 0.4, 0.3, BLOSSOM, 80 + k, 1.6, 0.85); } // the cream blossom
  } else { // yucca: a rosette of stiff blades and one tall cream spike
    const blades = 10;
    for (let k = 0; k < blades; k++) {
      const a = (k / blades) * 6.283 + rnd() * 0.3, len = 1.25 + rnd() * 0.3, up = 0.35 + (k % 3) * 0.2;
      m.ribbon([T(0, 0.08, 0), T(Math.cos(a) * len * 0.55, 0.08 + up * len * 0.8, Math.sin(a) * len * 0.55), T(Math.cos(a) * len, 0.08 + up * len * 0.55, Math.sin(a) * len)], (t) => 0.2 * S * (1 - t * 0.85), [-Math.sin(a), Math.cos(a)], rgb(BLADE, 0.7), rgb(BLADE, 1.3), lean(1.2), 0.25);
    }
    limb([[0, 0.1, 0], [0.04, 1.0, 0], [0.02, 2.0, 0.03]], 0.05, [STALK, STALK], 3);
    mass(0.02, 2.15, 0.03, 0.28, BLOSSOM, 90, 2.4, 1.9);
  }
}

/**
 * The big plants of Arches as one kit result ({ object, update(t, cat), dispose() }, one draw). Same tier, same plants; LITE an empty group.
 * @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o
 */
export function makeArchesPlants(o) {
  const tier = tierName(o.tier), spots = keepForTier(archesPlantSpots(), tier);
  if (!spots.length) return { object: new THREE.Group(), update() {}, dispose() {}, stats: { count: 0, trianglesEach: 0, draws: 0 } };
  const m = createMesher();
  for (const s of spots) drawPlant(m, s);
  // One placement at the origin: the trees are already where they stand (the tier was cut above, so the kit gets 'high').
  const r = assemble({ placements: [{ x: 0, z: 0, yaw: 0 }], seed: 5, tier: 'high', reducedMotion: !!o.reducedMotion, geometry: m.build(), kind: 'arches-plants', amp: 0.3, push: 0, reach: 0 });
  return { ...r, stats: { ...r.stats, count: spots.length, trianglesEach: r.stats.trianglesEach } };
}

/** Wraps the life's maker so the plants come and go with the life, on its clock. @template {LifeCtx} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withBigPlants(createLife) {
  return withLightShade(withNatureCorners(withPlantsOnly(createLife)));
}

/** @template {LifeCtx} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
function withPlantsOnly(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const plants = makeArchesPlants({ tier: ctx?.tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(plants.object);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
        life.update(dt, t, cat);
        plants.update(t, cat);
      },
      dispose() {
        life.group.remove(plants.object);
        plants.dispose();
        life.dispose();
      },
    };
  };
}
