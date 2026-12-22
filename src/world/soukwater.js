// MARRAKECH SOUK, BEAUTY PASS: WATER AND WEATHER. The courtyard's fountain is the only water in the Souk, and it was a flat blue disc with a cone for a jet. Now it plays like a real tiered fountain:
//   - a TULIP JET (a slim column and sixteen arching sprays, 1 to 1.1 m across, 2.4 m high) rises from the upper bowl and falls back into it, bands of light running up and down it,
//   - the bowl overflows in a CURTAIN of falling water (36 strands, a thin sheet that bends outward) that lands in the basin,
//   - a broken FOAM ring where it lands, three spreading RINGS that cross the basin and fade into the water, a little water lying on the upper bowl,
//   - WET EDGES: the tiled drum is dark and damp where the splash reaches it, and the paving round its foot is a darker halo that dries out to the dry tile (a gradient, no hard line).
// All of it is ONE merged mesh in one draw call (one geometry, vertex colours, the same lit material the courtyard uses, so the colours match the basin's own water). The shared nature kit (naturewater.js) cannot make
// this: its falls are a flat sheet facing one way, and its rings and foam run over the lip of a raised basin; here the curtain is a ring round a bowl and every ring is clipped inside the twelve-sided basin.
// Everything is seeded (hash01), no random number and no clock read: motion is a pure function of the walk's seconds, which the life hands us as dt. No collider, no light, nothing casts a shadow.
// LOW draws half (fewer segments, one ring, eight sprays), LITE none. Reduced motion holds one still frame (T = STILL_T). Part of the lazy stage (soukstageb.js wraps the life slot with addSoukWater).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './soukplan.js';
import { windLevel } from './soukwind.js';

/** @typedef {import('./soukwind.js').Tier} Tier */
export const TRI_CAP = 2500; // this pass's own addition, at most (the slowest device designed for is an M1 iPad Air)
export const STILL_T = 2.6; // reduced motion: one fixed moment, with rings spread and the jet in full play
const TAU = Math.PI * 2;
const F = P.FOUNTAIN;
const WATER_Y = 0.64, DRUM_TOP = 0.62, DRUM_RC = F.r + 0.2, DRUM_SIDES = 12; // the basin's own numbers (soukstageb.js drawFountain)
const BOWL_Y = 1.35, JET_TOP = 2.42;
const TILE = 0xe6d3a8, BLUE = 0x2f6f9f, WATER = 0x6fc3d9;
const rgb = (/** @type {number} */ hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The radius at which a ray at angle phi (x = sin, z = cos, as three's cylinders) meets a regular polygon of `sides` whose corners lie at `rc`. */
const polyR = (/** @type {number} */ rc, /** @type {number} */ sides, /** @type {number} */ phi) => {
  const seg = TAU / sides;
  return (rc * Math.cos(Math.PI / sides)) / Math.cos((((phi % seg) + seg) % seg) - Math.PI / sides);
};
/** A seeded smooth wobble of an angle, 0..1. */
const wob = (/** @type {number} */ phi, /** @type {number} */ salt) => 0.5 + 0.28 * Math.sin(phi * 3 + salt * 2.1) + 0.14 * Math.sin(phi * 7 + salt * 5.3) + 0.08 * Math.sin(phi * 13 + salt);

/** @typedef {(i: number, j: number, t: number, o: Float32Array) => void} VertexFn  fills o: x, y, z, r, g, b */
/** @typedef {{ start: number, cols: number, rows: number, fn: VertexFn, dyn: boolean }} Grid */

/** Where the fountain's pieces lie, for the tests and the pictures: the drawn water's footprint (the basin's disc), the rings' outer reach, and the wet halo's reach on the paving. */
export const FOOTPRINT = Object.freeze({ basinR: F.r - 0.1, ringReach: 1.95, haloReach: 2.82, haloFrom: 2.28 });

/** Builds the fountain as plain arrays: `level` 'high' or 'low' ('lite' draws nothing). Returns the geometry, its dynamic grids and its triangle count. */
export function buildWater(/** @type {'high' | 'low'} */ level = 'high') {
  const low = level === 'low', N = low ? 18 : 36;
  /** @type {number[]} */ const idx = [];
  /** @type {Grid[]} */ const grids = [];
  let nv = 0;
  const grid = (/** @type {number} */ nu, /** @type {number} */ rows, /** @type {VertexFn} */ fn, dyn = false, closed = true) => {
    const cols = closed ? nu + 1 : nu, g = { start: nv, cols, rows, fn, dyn };
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < nu; i++) { const a = g.start + j * cols + i, b = a + 1, c = a + cols, d = c + 1; idx.push(a, c, b, b, c, d); }
    nv += cols * rows; grids.push(g);
    return g;
  };
  const ang = (/** @type {number} */ i, /** @type {number} */ n) => (i / n) * TAU;

  // ---- the wet halo on the paving round the drum: dark by the drum, dry again at the edge (the gradient is the edge, so no line)
  const dry = rgb(TILE), wetA = dry.map((v) => v * 0.14), wetB = dry.map((v) => v * 0.4);
  grid(N, 4, (i, j, t, o) => {
    const phi = ang(i % N, N), w = wob(phi, 3), outer = Math.min(2.55 + 0.3 * w, FOOTPRINT.haloReach);
    const r = j === 0 ? FOOTPRINT.haloFrom : j === 1 ? 2.42 : j === 2 ? 2.42 + (outer - 2.42) * 0.5 : outer;
    const c = j <= 1 ? wetA : j === 2 ? wetB : dry;
    o[0] = F.x + Math.sin(phi) * r; o[1] = 0.092; o[2] = F.z + Math.cos(phi) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
  });
  // ---- the damp on the drum itself: darker toward its foot, an uneven top edge (lies on the twelve flat faces, a centimetre proud of them)
  const blue = rgb(BLUE);
  grid(N, 3, (i, j, t, o) => {
    const phi = ang(i % N, N), y = j === 0 ? 0.03 : j === 1 ? 0.1 : 0.17 + 0.2 * wob(phi, 9);
    const rc = DRUM_RC - 0.1 * (y / DRUM_TOP), r = polyR(rc, DRUM_SIDES, phi) + 0.012;
    const c = j === 0 ? blue.map((v) => v * 0.12) : j === 1 ? blue.map((v) => v * 0.3) : blue;
    o[0] = F.x + Math.sin(phi) * r; o[1] = y; o[2] = F.z + Math.cos(phi) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
  });

  // ---- the water on the upper bowl
  const upper = rgb(0x8fd0e0);
  grid(12, 2, (i, j, t, o) => {
    const phi = ang(i % 12, 12), r = j === 0 ? 0.06 : 0.7;
    o[0] = F.x + Math.sin(phi) * r; o[1] = BOWL_Y + 0.008; o[2] = F.z + Math.cos(phi) * r; o[3] = upper[0]; o[4] = upper[1]; o[5] = upper[2];
  });

  // ---- the curtain: the bowl overflows in separate streams all round (gaps between them show the bowl and the column behind), each bending outward as it falls and brighter where it breaks on the water
  const sheetA = rgb(0x86c8dc), sheetB = rgb(0xdcf1f6), streams = low ? 12 : 24;
  for (let k = 0; k < streams; k++) {
    const mid = ang(k, streams) + (hash01(k, 7, 77) - 0.5) * 0.12, hw = (TAU / streams) * (0.2 + 0.1 * hash01(k, 8, 77)), slim = 0.55 + 0.45 * hash01(k, 9, 77);
    grid(1, 6, (i, j, t, o) => {
      const phi = mid + (i ? hw : -hw), s = j / 5, r = 0.78 + 0.3 * Math.pow(s, 1.7) * (0.9 + 0.2 * slim);
      const tone = clamp01(0.25 + 0.5 * (0.5 + 0.5 * Math.sin(k * 2.3 + s * 8 - t * 6.5)) + (j === 5 ? 0.3 : 0)), c = mix(sheetA, sheetB, tone);
      o[0] = F.x + Math.sin(phi) * r; o[1] = 1.352 - 0.7 * s; o[2] = F.z + Math.cos(phi) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
    }, true);
  }

  // ---- the foam where it lands: a broken band, dense at the foot of the curtain, torn into wisps farther out (it never covers the whole basin)
  const water = rgb(WATER), foam = rgb(0xf4fbfb), foamB = rgb(0xcfeaf0);
  grid(N, 3, (i, j, t, o) => {
    const k = i % N, phi = ang(k, N), n = clamp01(0.5 + 0.5 * Math.sin(k * 1.3 + hash01(k, 2, 78) * 4 + t * 0.7)), reach = 1.17 + 0.28 * n * (0.5 + hash01(k, 3, 78));
    const r = j === 0 ? 1.0 : j === 1 ? 1.14 : reach;
    const c = j === 0 ? foam : j === 1 ? foamB : water;
    o[0] = F.x + Math.sin(phi) * r; o[1] = WATER_Y + 0.014; o[2] = F.z + Math.cos(phi) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
  }, true);

  // ---- rings on the water: each starts at the foam, spreads toward the rim and fades into the water's own colour (clipped inside the basin: never past 1.95 m)
  const ringC = rgb(0xe3f3f6), rings = low ? 1 : 3;
  for (let k = 0; k < rings; k++) {
    grid(N, 2, (i, j, t, o) => {
      const u = ((t / 2.7 + k / rings) % 1 + 1) % 1, phi = ang(i % N, N), half = 0.03 + 0.03 * u;
      const r = 1.45 + 0.38 * u + (j ? half : -half) + 0.03 * Math.sin(phi * 3 + k * 2.1), c = mix(ringC, water, clamp01(Math.pow(u, 0.7)));
      o[0] = F.x + Math.sin(phi) * r; o[1] = WATER_Y + 0.011; o[2] = F.z + Math.cos(phi) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
    }, true);
  }

  // ---- the jet: a slim column, and sprays that arch out of its crown and fall back into the upper bowl (tubes of three faces, each in its own plane)
  const jetLo = rgb(0xb7e2ee), jetHi = rgb(0xffffff);
  grid(6, 5, (i, j, t, o) => {
    const s = j / 4, a = ang(i % 6, 6), r = 0.055 * (1 - 0.5 * s), y = BOWL_Y + 0.02 + (JET_TOP - BOWL_Y - 0.02) * s;
    const c = mix(jetLo, jetHi, clamp01(0.5 + 0.5 * Math.sin(s * 9 - t * 9)));
    o[0] = F.x + Math.sin(a) * r; o[1] = y; o[2] = F.z + Math.cos(a) * r; o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
  }, true);
  const sprays = low ? 8 : 16;
  for (let k = 0; k < sprays; k++) {
    const outer = low || k % 2 === 0, phi = ang(Math.floor(k / (low ? 1 : 2)), low ? 8 : 8) + (outer ? 0 : TAU / 16) + hash01(k, 4, 79) * 0.2;
    const reachR = (outer ? 0.62 : 0.4) + 0.08 * hash01(k, 5, 79), apex = (outer ? JET_TOP : 2.0) + 0.06 * hash01(k, 6, 79), land = BOWL_Y + 0.03, drop = apex - land;
    const cp = Math.cos(phi), sp = Math.sin(phi);
    grid(3, 7, (i, j, t, o) => {
      const s = j / 6, rr = reachR * s, y = land + drop * (1 - s * s), a = ang(i % 3, 3);
      // the tube's frame: e1 runs across the spray, e2 is the curve's normal in its own vertical plane
      const dx = reachR * cp, dy = -2 * s * drop, dz = reachR * sp, tl = Math.hypot(dx, dy, dz) || 1, tx = dx / tl, ty = dy / tl, tz = dz / tl;
      const e1x = -sp, e1z = cp, e2x = ty * e1z, e2y = tz * e1x - tx * e1z, e2z = -ty * e1x, el = Math.hypot(e2x, e2y, e2z) || 1;
      const rad = (0.032 - 0.012 * s) * (outer ? 1 : 0.85), ca = Math.cos(a) * rad, sa = Math.sin(a) * rad;
      o[0] = F.x + rr * cp + ca * e1x + (sa * e2x) / el; o[1] = y + (sa * e2y) / el; o[2] = F.z + rr * sp + ca * e1z + (sa * e2z) / el;
      const c = mix(jetLo, jetHi, clamp01(0.45 + 0.55 * Math.sin(j * 1.15 + k * 0.8 - t * 7.5)));
      o[3] = c[0]; o[4] = c[1]; o[5] = c[2];
    }, true);
  }

  const positions = new Float32Array(nv * 3), colors = new Float32Array(nv * 3), o = new Float32Array(6);
  /** Writes the grids (all of them, or the moving ones) for the second t. */
  const fill = (/** @type {number} */ t, /** @type {boolean} */ onlyDyn) => {
    for (const g of grids) {
      if (onlyDyn && !g.dyn) continue;
      for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.cols; i++) {
        g.fn(i, j, t, o);
        const v = g.start + j * g.cols + i;
        positions[v * 3] = o[0]; positions[v * 3 + 1] = o[1]; positions[v * 3 + 2] = o[2];
        colors[v * 3] = o[3]; colors[v * 3 + 1] = o[4]; colors[v * 3 + 2] = o[5];
      }
    }
  };
  fill(STILL_T, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, fill, triangles: idx.length / 3 };
}

/** Wraps a built life with the fountain's water. Returns it unchanged on LITE. Adds `water` ({ object, info, still, enable(on) }) for the pictures and the tests. */
export function addSoukWater(/** @type {ReturnType<typeof import('./souklife.js').createSoukLife>} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite') return life;
  const still = !!ctx?.reducedMotion, built = buildWater(level);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x4a382a });
  const mesh = new THREE.Mesh(built.geo, mat);
  mesh.name = 'souk:fountain'; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let T = STILL_T, done = false;
  const attrs = built.geo.attributes;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (still || !mesh.visible) return;
      T += Math.min(dt, 0.1);
      built.fill(T, true);
      attrs.position.needsUpdate = true; attrs.color.needsUpdate = true;
    },
    water: {
      object: mesh, level, still,
      enable(/** @type {boolean} */ v) { mesh.visible = v; },
      info: Object.freeze({ triangles: built.triangles, drawCalls: 1 }),
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh); built.geo.dispose(); mat.dispose();
    },
  };
}
