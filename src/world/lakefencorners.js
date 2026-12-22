// LAKE AND FEN AT DUSK: NATURE CORNERS (beauty pass, 2026-12-22). Four small natural scenes close beside the paths, each one composed group: a big thing, some middle things, a few tiny ones.
//   A  a fallen spruce on the camp lawn by the arrival trail: moss painted on its shaded side, red-belted bracket fungi on the side that faces the path, a snapped branch stub, toadstools and cones
//      at its foot, kit ferns at both ends.
//   B  a mossy stump across the trail from it: buttress roots, bracket fungi, a snail on its top, brown boletes and cones round the foot, kit ferns behind.
//   C  a granite erratic on the sand above the lake by the jetty trail, swan mussel shells and pebbles on the sand and a fern (the ice leaves such stones at a lake's edge).
//   D  a bird's nest, olive-buff eggs in a woven cup on a sedge mound, a stride from the fen's boardwalk (ground-nesting ducks and waders really do nest in a fen's tussocks).
// All of it boreal lake and fen: spruce, red-belted conk, fly agaric and bolete, bracken-like ferns on a damp lawn's shady edge, swan mussel, granite, sedge. ONE merged vertex-coloured mesh (one draw call,
// no alpha, no collider, no light, never casting) plus the kit's ferns in ONE call: two draws. Seeded (fixed places, hash01 only); nothing moves but the ferns' own wind (reduced motion holds a still frame).
// LOW draws the big things of A and B without the tiny finds (under half the triangles); LITE draws none. Part of the lazy stage (lakefenstageb.js chains addCorners onto the life slot).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './lakefenplan.js';
import { makeFern } from './natureplant.js';
import { groundLevel } from './lakefenground.js';
import { soup, toGeometry, rock } from './lakefenbark.js';
import { shelf, toadstool, cone, snail, shell, pebble, nest, limb } from './lakefencornerparts.js';

/** @typedef {import('./lakefenbark.js').Soup} Soup */

export const CORNERS_TRI_CAP = 2500;
const SEED = 0x2c0a;
const LOG = Object.freeze({ x: 8.1, z: 25.0, yaw: -0.785, len: 2.8, r0: 0.4, r1: 0.31 }); // axis runs (+x, +z), its thick (root) end to the south-west; its side vector (sin yaw, cos yaw) faces the path and the camera
const STUMP = Object.freeze({ x: 0.0, z: 26.8, r: 0.42, h: 0.68 });
const ROCK = Object.freeze({ x: 7.6, z: 12.8, r: 0.9 });
const NEST = Object.freeze({ x: 2.8, z: -22.8, r: 0.5, h: 0.12 });

/** Where each corner is (the middle and how far it reaches), as plain data: the tests keep these off paths, water and colliders. */
export const CORNERS = Object.freeze([
  { id: 'log', x: LOG.x, z: LOG.z, r: 2.0, low: true },
  { id: 'stump', x: STUMP.x, z: STUMP.z, r: 1.0, low: true },
  { id: 'rock', x: ROCK.x, z: ROCK.z, r: 1.6, low: false },
  { id: 'nest', x: NEST.x, z: NEST.z, r: 0.55, low: false },
]);

/** The kit ferns' places, each with its corner: the log's two ends, the stump's back, the rock's shade. Scale 1 is the kit's own size and stays. */
export const FERNS = Object.freeze([
  { corner: 'log', x: 6.75, z: 23.5, yaw: 0.4 }, { corner: 'log', x: 9.6, z: 27.0, yaw: 2.1 },
  { corner: 'stump', x: -0.95, z: 27.3, yaw: 1.2 }, { corner: 'stump', x: -0.45, z: 25.6, yaw: 3.3 },
  { corner: 'rock', x: 6.75, z: 12.0, yaw: 5.0 },
].map((fern) => Object.freeze({ ...fern, scale: 1 })));

/** Everything a level draws: the corners kept, the fern list, and whether the tiny finds are in. LITE: nothing. The kit halves its own ferns on LOW, so the list is not thinned again. */
export function cornersPlan(level = 'high') {
  if (level === 'lite') return { corners: [], ferns: [], fine: false };
  const corners = level === 'low' ? CORNERS.filter((c) => c.low) : [...CORNERS];
  return { corners, ferns: FERNS.filter((fern) => corners.some((c) => c.id === fern.corner)), fine: level === 'high' };
}

/** The fallen log's surface at `u` metres from its middle along it and `deg` degrees up from its side (`out` metres inside the surface): the point and the side it faces. */
function onLog(/** @type {number} */ u, /** @type {number} */ deg, /** @type {number} */ out = 0) {
  const cs = Math.cos(LOG.yaw), sn = Math.sin(LOG.yaw), a = (deg * Math.PI) / 180, k = u / LOG.len + 0.5, r = LOG.r0 + (LOG.r1 - LOG.r0) * k - out;
  return { x: LOG.x + u * cs + Math.cos(a) * r * sn, y: logY(k) + Math.sin(a) * r, z: LOG.z - u * sn + Math.cos(a) * r * cs, ox: sn, oz: cs };
}
const logY = (/** @type {number} */ k) => LOG.r0 * 0.94 + (LOG.r1 * 0.94 - LOG.r0 * 0.94) * k; // the axis height: the log rests on the ground all along, a hair sunk

function drawLog(/** @type {Soup} */ s, /** @type {boolean} */ fine) {
  const cs = Math.cos(LOG.yaw), sn = Math.sin(LOG.yaw), h = LOG.len / 2;
  limb(s, { a: [LOG.x - h * cs, logY(0), LOG.z + h * sn], b: [LOG.x + h * cs, logY(1), LOG.z - h * sn], r0: LOG.r0, r1: LOG.r1, hex: 0x7a6858, seg: 12, rings: 4, seed: SEED + 1, capA: 0xa88860, capHex: 0xb89870, moss: 1 });
  for (const [u, deg, r, k] of /** @type {[number, number, number, number][]} */ ([[-0.7, 20, 0.2, 1], [-0.66, 52, 0.14, 2], [0.3, 28, 0.17, 3], [0.5, 56, 0.12, 4], [-0.2, 10, 0.1, 5], [1.0, 22, 0.1, 6]])) {
    const p = onLog(u, deg, 0.02);
    shelf(s, { x: p.x, y: p.y, z: p.z, ox: p.ox, oz: p.oz, r, seed: SEED + k });
  }
  const b = onLog(-1.15, 78, 0.03); // a snapped branch stub, its break pale
  limb(s, { a: [b.x, b.y, b.z], b: [b.x + b.ox * 0.1, b.y + 0.32, b.z + b.oz * 0.1], r0: 0.065, r1: 0.045, hex: 0x5a4636, seg: 6, rings: 2, seed: SEED + 7, capHex: 0xc8a878, moss: 0.5 });
  if (!fine) return;
  const foot = (/** @type {number} */ u, /** @type {number} */ d) => { const p = onLog(u, 0, -d); return [p.x, p.z]; }; // d metres out from the log's side, on the ground
  const stools = /** @type {[number, number, number, number, number, boolean][]} */ ([[-0.35, 0.3, 0.14, 0.085, 0xc23a2a, true], [-0.12, 0.45, 0.1, 0.06, 0xc8402e, true], [0.75, 0.36, 0.11, 0.065, 0x8a5a36, false]]);
  stools.forEach(([u, d, hh, r, cap, spots], i) => { const [x, z] = foot(u, d); toadstool(s, { x, z, h: hh, r, cap, spots, stem: spots ? 0xe8e0cc : 0xd8c9a4, seed: i }); });
  [[-0.6, 0.55, 0.4], [0.3, 0.5, 2.2], [1.1, 0.5, 1.1]].forEach(([u, d, yaw], i) => { const [x, z] = foot(u, d); cone(s, { x, z, yaw, seed: SEED + i }); });
}

function drawStump(/** @type {Soup} */ s, /** @type {boolean} */ fine) {
  const S = STUMP;
  limb(s, { a: [S.x, -0.03, S.z], b: [S.x, 0.16, S.z], r0: S.r * 1.22, r1: S.r * 1.02, hex: 0x5a4636, seg: 12, rings: 1, seed: SEED + 10, moss: 0.9 }); // the flared foot
  limb(s, { a: [S.x, 0.15, S.z], b: [S.x, S.h, S.z], r0: S.r * 1.02, r1: S.r * 0.86, hex: 0x6a5646, seg: 12, rings: 3, seed: SEED + 11, moss: 1, capHex: 0xb89a6c }); // the trunk, snapped off; moss up the shaded side
  const ox = 0.6, oz = 0.8; // the trail and the camera are on this side
  shelf(s, { x: S.x + ox * 0.4, y: 0.34, z: S.z + oz * 0.4, ox, oz, r: 0.22, top: 0x9a4a2a, rim: 0xf0e2b8, seed: SEED + 12 });
  shelf(s, { x: S.x + 0.8 * 0.36, y: 0.52, z: S.z + 0.6 * 0.36, ox: 0.8, oz: 0.6, r: 0.15, top: 0x9a4a2a, rim: 0xf0e2b8, seed: SEED + 13 });
  if (!fine) return;
  snail(s, { x: S.x + 0.06, y: S.h + 0.012, z: S.z - 0.02, yaw: 0.8, seed: SEED + 14 });
  [[0.5, 0.7, 0.1, 0.06], [0.62, 0.56, 0.07, 0.042], [0.4, 0.84, 0.075, 0.048]].forEach(([dx, dz, hh, r], i) => toadstool(s, { x: S.x + dx, z: S.z + dz, h: hh, r, cap: 0x8a5a36, stem: 0xd8c9a4, seed: i + 5 }));
  [[-0.3, 0.7, 0.5], [0.15, 0.8, 2.4], [-0.6, 0.4, 1.3]].forEach(([dx, dz, yaw], i) => cone(s, { x: S.x + dx, z: S.z + dz, yaw, seed: SEED + 20 + i }));
}

function drawRock(/** @type {Soup} */ s) {
  const R = ROCK;
  rock(s, { x: R.x, y: 0.3, z: R.z, r: R.r, hex: 0x77757e, sy: 0.62, seed: SEED + 31, cut: 4, floor: 0, lichen: 0.7, moss: 0.95, wetH: 0, coarse: false });
  rock(s, { x: R.x + 0.95, y: 0.1, z: R.z + 1.0, r: 0.3, hex: 0x938c88, sy: 0.7, seed: SEED + 32, cut: 3, floor: 0, lichen: 0.6, moss: 0.7, coarse: true });
  rock(s, { x: R.x - 0.65, y: 0.07, z: R.z + 1.15, r: 0.2, hex: 0x7f8088, sy: 0.7, seed: SEED + 33, cut: 2, floor: 0, lichen: 0.5, moss: 0.6, coarse: true });
  [[0.3, 1.9, 0.6], [0.6, 2.1, 2.2], [-0.1, 2.0, 4.0]].forEach(([dx, dz, yaw], i) => shell(s, { x: R.x + dx, z: R.z + dz, yaw, r: 0.05 + i * 0.006, seed: SEED + 40 + i }));
  [[-1.0, 1.6, 0.05], [1.5, 1.4, 0.04], [1.2, 2.2, 0.035]].forEach(([dx, dz, r], i) => pebble(s, { x: R.x + dx, z: R.z + dz, r, hex: [0x9d968c, 0x7a7684, 0xa9a192][i], seed: SEED + 40 + i }));
}

function drawNest(/** @type {Soup} */ s) {
  nest(s, { x: NEST.x, z: NEST.z, r: NEST.r, h: NEST.h, eggs: 4, seed: 3 });
}

/** One level's pieces as ONE painted geometry. */
export function cornersGeometry(/** @type {ReturnType<typeof cornersPlan>} */ plan) {
  const s = soup();
  for (const c of plan.corners) {
    if (c.id === 'log') drawLog(s, plan.fine);
    else if (c.id === 'stump') drawStump(s, plan.fine);
    else if (c.id === 'rock') drawRock(s);
    else drawNest(s);
  }
  return toGeometry(s);
}

/** Triangles a plan draws in its own mesh (the kit's ferns count on top). */
export function planTriangles(/** @type {ReturnType<typeof cornersPlan>} */ plan) {
  const g = cornersGeometry(plan), n = g.attributes.position.count / 3;
  g.dispose();
  return n;
}

/** Chains the corners onto the life object (lakefenlife.js's group): LITE adds nothing. The ferns are the kit's (natureplant.js), one call, loaded here, not at start-up. */
export function addCorners(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ tier?: Parameters<typeof groundLevel>[0], reducedMotion?: boolean } | undefined} */ ctx) {
  const level = groundLevel(ctx?.tier);
  if (!life.group || level === 'lite') return life;
  const plan = cornersPlan(level);
  const geo = cornersGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lakefen:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  const ferns = makeFern({ placements: plan.ferns, seed: SEED, tier: P.kitTier(ctx?.tier), reducedMotion: !!ctx?.reducedMotion, frond: 0x4f8a3e });
  life.group.add(ferns.object);
  return {
    ...life,
    corners: mesh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ cam) { life.update(dt, t, cat, cam); ferns.update(t, cat); },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      life.group.remove(ferns.object);
      ferns.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
