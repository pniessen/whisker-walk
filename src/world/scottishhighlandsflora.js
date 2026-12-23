// Scottish Highlands: the living plants (the shared nature kit, src/world/natureplant*.js). Broad drifts of purple heather (a carpet of small sprigs, scottishhighlandsheather.js) on the glen's sides, rust bracken between them, and soft clumps along every trail's edge
// (thick enough to walk through: no collider), bracken in golden-brown stands, pale bent-grass, reeds in the loch's shallows and bays, a shingle beach of pebbles in one bay, groups of Scots pine
// and rowan (their trunks are the plan's colliders), and a thin mist lying on the loch. Seeded, so the same every time; all of it in the life, so the stage's build budget is untouched.
// Lazy: only the ground's life wraps it (scottishhighlandsground.js).
import * as P from './scottishhighlandsplan.js';
import { mulberry32 } from '../rng.js';
import { makeFlowers, makeFern, makeGrassClump, makeReeds } from './natureplantflora.js';
import { makeShrub, makeTreeCrown } from './natureplantwoody.js';
import { makeHeatherCarpet, carpetPlacements, driftDepth } from './scottishhighlandsheather.js';
import { makeGroundDressing } from './naturegrounddress.js';
import { makeMist } from './naturedriftmist.js';

/** @typedef {import('./natureplantbase.js').Placement} Placement */
const B = P.SCOTTISHHIGHLANDS_BOUNDS, H = P.BOTHY.hut, S = P.SCOTTISHHIGHLANDS_SPAWN, GW = P.GATE_WALL.line;
const SOLID = P.scottishhighlandsColliders();
export const HEATHER_PURPLE = Object.freeze([0x8a5a8c, 0x7a4f7e, 0x9c6a9a, 0x6e4a72]);
export const HEATHER_RUST = Object.freeze([0xa0583a, 0x8e4e34, 0xb06a40]);
const rectGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(H.minX - x, 0, x - H.maxX), Math.max(H.minZ - z, 0, z - H.maxZ));

/** True where a soft plant of radius r may grow: inside the glen, out of the water and off every trail, clear of the solids, the bothy, the gate wall, the spawn and the story places. */
export function floraRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ pathClear = 0.3) {
  if (x < B.minX + 0.8 || x > B.maxX - 0.8 || z < B.minZ + 0.8 || z > B.maxZ - 0.8) return false;
  if (P.waterGap(x, z) < 0.4 + r || P.pathGap(x, z) < pathClear + r) return false;
  if (SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.25)) return false;
  if (rectGap(x, z) < 1 + r || (Math.abs(x - GW.from[0]) < 1 + r && z > GW.from[1] - 1)) return false;
  if (Math.hypot(x - S.x, z - S.z) < 3.5 || P.SCOTTISHHIGHLANDS_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 1.4 + r)) return false;
  return true;
}

/** Up to `n` spots inside a disc of radius `rad` round (cx, cz), thicker at the middle. */
function cluster(/** @type {() => number} */ rnd, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rad, /** @type {number} */ n, /** @type {(x: number, z: number) => boolean} */ ok) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const a = rnd() * Math.PI * 2, d = rad * Math.sqrt(rnd()) * (0.55 + 0.45 * rnd());
    const x = cx + Math.cos(a) * d * 1.4, z = cz + Math.sin(a) * d; // drifts lie long along the slope
    if (ok(x, z)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
  }
  return out;
}
const pick = (/** @type {() => number} */ rnd, /** @type {readonly number[]} */ list) => list[Math.floor(rnd() * list.length) % list.length];

/** The heather's drifts: long ovals on the glen's sides, lying along the slope (north to south), so that from afar they read as bands. */
export function heatherDrifts() {
  const rnd = mulberry32(0x4ea7), out = /** @type {import('./scottishhighlandsheather.js').HeatherDrift[]} */ ([]);
  for (let tries = 0; out.length < 22 && tries < 600; tries++) {
    const side = out.length % 2 ? 1 : -1, x = 1 + side * (17 + rnd() * 15), z = -30 + rnd() * 62, rx = 2.6 + rnd() * 1.6, rz = 4.5 + rnd() * 3;
    if (floraRoom(x, z, 1)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, rx, rz });
  }
  return out;
}

/** The heather's taller flower sprigs: thick in the drifts' middles, and soft clumps hugging the trails' edges. All purple: the rust is the bracken's, apart from the drifts. */
export function heatherPlacements() {
  const rnd = mulberry32(0x4ea8), out = /** @type {Placement[]} */ ([]);
  for (const d of heatherDrifts()) for (const s of cluster(rnd, d.x, d.z, d.rx * 0.6, 30, (px, pz) => floraRoom(px, pz, 0.3) && Math.abs(pz - d.z) < d.rz * 0.7)) out.push({ ...s, yaw: rnd() * 6.283, scale: 1 + rnd() * 0.6, colour: pick(rnd, HEATHER_PURPLE) });
  for (let k = 0, n = 0; k < 2000 && n < 110; k++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ), g = P.pathGap(x, z);
    if (g < 0.35 || g > 1.1 || !floraRoom(x, z, 0.3, 0.05)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: rnd() * 6.283, scale: 0.9 + rnd() * 0.6, colour: pick(rnd, HEATHER_PURPLE) });
    n++;
  }
  return out;
}

/** A few rust bracken fronds, on open ground between the drifts (never in one). */
export function rustBrackenPlacements() {
  const rnd = mulberry32(0x7a51), drifts = heatherDrifts(), out = /** @type {Placement[]} */ ([]);
  for (let k = 0; k < 3000 && out.length < 28; k++) {
    const x = 1 + (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 19), z = -30 + rnd() * 62;
    if (driftDepth(drifts, x, z) < 1.4 || !floraRoom(x, z, 0.45)) continue;
    for (const s of cluster(rnd, x, z, 0.8, 3, (px, pz) => floraRoom(px, pz, 0.4) && driftDepth(drifts, px, pz) >= 1.4)) out.push({ ...s, yaw: rnd() * 6.283, scale: 0.8 + rnd() * 0.4 });
  }
  return out;
}

/** The bracken: golden-brown stands, mostly under the trees and the field wall, a few out on the sides. */
export function brackenPlacements() {
  const rnd = mulberry32(0xb7ac), out = /** @type {Placement[]} */ ([]);
  const near = [...P.pines(), ...P.rowans(), ...P.birches()].filter((_, i) => i % 2 === 0).map((t) => ({ x: t.x + 1.6, z: t.z + 0.8 }));
  for (const w of [-30, -19, -9]) near.push({ x: w, z: P.FIELD_WALL.z + 1.6 });
  for (const c of near) for (const s of cluster(rnd, c.x, c.z, 1.6, 4, (px, pz) => floraRoom(px, pz, 0.45))) out.push({ ...s, yaw: rnd() * 6.283, scale: 1 + rnd() * 0.5 });
  return out;
}

/** Pale bent-grass, scattered over the open floor. */
export function paleGrassPlacements() {
  const rnd = mulberry32(0x9a55), out = /** @type {Placement[]} */ ([]);
  for (let k = 0; k < 3000 && out.length < 90; k++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ);
    if (floraRoom(x, z, 0.2, 0.1)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: rnd() * 6.283, scale: 0.9 + rnd() * 0.6 });
  }
  return out;
}

/** Reeds in the loch's shallows and bays: in the water a little from the shore, never at the heron's spot, the stones or the bridge. */
export function reedPlacements() {
  const rnd = mulberry32(0x7eed), out = /** @type {Placement[]} */ ([]);
  for (let k = 0; k < 6000 && out.length < 56; k++) {
    const x = -26 + rnd() * 46, z = -33 + rnd() * 28, g = P.waterGap(x, z);
    if (g > -0.2 || g < -1.3 || P.pathGap(x, z) < 0.6) continue;
    if (Math.hypot(x - P.HERON_SPOT.x, z - P.HERON_SPOT.z) < 2.6 || P.SCOTTISHHIGHLANDS_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 1.8)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 0.55)) continue;
    if (Math.sin(x * 0.45) + Math.cos(z * 0.6) < -0.2) continue; // in beds, with open water between
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: rnd() * 6.283, scale: 0.7 + rnd() * 0.4 });
  }
  return out;
}

/** A shingle beach: pebbles and a few stones in the bay south of the loch, by the burn's mouth. */
export function shinglePlacements() {
  const rnd = mulberry32(0x5e11), out = /** @type {{ x: number, z: number, kind: 'pebble' | 'stone', scale: number, yaw: number }[]} */ ([]);
  for (let k = 0; k < 4000 && out.length < 150; k++) {
    const x = Math.round((-13 + rnd() * 11) * 100) / 100, z = Math.round((-9 + rnd() * 7) * 100) / 100, g = P.waterGap(x, z);
    if (g < 0.05 || g > 1.6 || P.pathGap(x, z) < 0.1 || SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3)) continue;
    if (Math.hypot(x - P.HERON_SPOT.x, z - P.HERON_SPOT.z) < 1.2) continue;
    out.push({ x, z, kind: out.length % 12 === 0 ? 'stone' : 'pebble', scale: 0.7 + rnd() * 0.8, yaw: rnd() * 6.283 });
  }
  return out;
}

/** The loch's thin lying mist: a few soft patches over the open water. */
export const LOCH_MIST = Object.freeze([{ x: -14, z: -20, r: 8 }, { x: -2, z: -14, r: 7 }, { x: 8, z: -24, r: 7 }, { x: -21, z: -12, r: 5 }].map((p) => Object.freeze(p)));
const treeSpot = (/** @type {{ x: number, z: number, s: number, yaw: number }} */ t) => ({ x: t.x, z: t.z, scale: t.s, yaw: t.yaw });

/** Adds the plants and the mist to the place's life; the life comes back with its update and dispose wrapped. @template {{ dispose: () => void, update(dt?: number, ...rest: unknown[]): unknown }} T */
export function withFlora(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const tier = /** @type {import('./natureplantbase.js').TierLike} */ (ctx.tier), reducedMotion = !!ctx.reducedMotion;
  const drifts = heatherDrifts(), heather = heatherPlacements(), edge = heather.filter((h) => P.pathGap(h.x, h.z) < 1.2);
  const parts = [
    makeHeatherCarpet({ placements: carpetPlacements(drifts, edge, (x, z) => floraRoom(x, z, 0.08, 0.1)), tier, reducedMotion }), // the carpet of small sprigs
    makeShrub({ placements: drifts.filter((d) => floraRoom(d.x, d.z, 0.4)).map((d) => ({ x: d.x, z: d.z, yaw: d.x, scale: 0.2 })), colours: [0x4e3a4e, 0x463446, 0x54403c], blossom: true, twig: 0x2a201a, seed: 60, tier, reducedMotion, near: 20 }), // a low dark woody mound in a drift's middle
    makeFlowers({ placements: heather.filter((_, i) => i % 3 === 0), head: 'sprig', leaf: 0x4e5a34, seed: 61, tier, reducedMotion, near: 20 }), // the taller flower sprigs standing out of it
    makeFern({ placements: rustBrackenPlacements(), frond: 0x9a5434, seed: 62, tier, reducedMotion, near: 24 }), // a few rust fronds apart from the heather
    makeFern({ placements: brackenPlacements(), frond: 0x8c7a3c, seed: 63, tier, reducedMotion, near: 26 }),
    makeGrassClump({ placements: paleGrassPlacements(), blade: 0xb8b47a, dry: 0.7, seed: 65, tier, reducedMotion, near: 26 }),
    makeReeds({ placements: reedPlacements(), head: 'plume', seed: 67, tier, reducedMotion, near: 30 }),
    makeTreeCrown({ kind: 'conifer', placements: P.pines().map(treeSpot), colours: [0x2f4a36, 0x3a5640, 0x2a4232], trunk: 0x9a5a3a, seed: 69, tier, reducedMotion, keep: 'all', shadow: true }),
    makeTreeCrown({ kind: 'broadleaf', placements: P.rowans().map(treeSpot), colours: [0x5a7a3a, 0x6a8a44, 0x4e6e34, 0x5e7e3c], trunk: 0x6e6a60, seed: 71, tier, reducedMotion, keep: 'all', shadow: true }),
    makeGroundDressing({ placements: shinglePlacements(), seed: 73, tier, reducedMotion, colours: [0x9a968c, 0x8a8780, 0xb0aaa0, 0x7d776c, 0xa49e92] }),
    makeMist({ patches: [...LOCH_MIST], y: 0.06, height: 0.5, color: 0xe6ecf0, alpha: 0.22, seed: 75, tier, reducedMotion }),
  ];
  for (const p of parts) { p.object.name ||= 'scottishhighlands:flora'; ctx.scene.add(p.object); }
  const done = life.dispose, step = life.update;
  let clock = 0;
  life.update = (/** @type {number} */ dt = 0, ...rest) => {
    clock += dt;
    const cat = /** @type {{ x: number, z: number } | undefined} */ (rest[1]);
    for (const p of parts) p.update(clock, cat);
    return step.call(life, dt, ...rest);
  };
  life.dispose = () => { for (const p of parts) { p.object.removeFromParent(); p.dispose(); } done.call(life); };
  return life;
}
