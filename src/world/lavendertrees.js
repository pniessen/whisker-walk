// LAVENDER VALLEY beauty pass "big plants": the valley's trees. The place drew every cypress as one smooth green cone, every olive as a tube under two faceted lumps and the courtyard's plane tree as a
// tube under four. Round two: the cypresses are our own slim spires (lavenderspire.js: widest just above the ground, an uneven tufted outline, the foot sunk in the grass; the kit's 'poplar' crown was a fat teardrop),
// and the olives and the plane tree are one spreading tree of our own (the kit has no olive: a short bent trunk that splits into three limbs, each carrying a flat, wide mass of small leaves, silver-green
// for an olive, green and tall for the plane; built with the kit's mesher and carried by the kit's own instancing, so it sways the same way). Every old tree of these three kinds is replaced WHOLE
// (never a new crown on an old trunk); where the kit drops a tree (LOW keeps about half, LITE none) the old drawing stays, so no tree is ever bare. The hidden hive's hollow olive is the story's own and stays.
// Three instanced meshes (spires, spreading trees near the path, spreading trees far from it with about half the triangles), no light, no new collider (every trunk stands on the plan's own circle), seeded by the plan's own trees; no random number and no clock of its own
// (the walk's time comes in through tickCrowns). Reduced motion holds the kit's still frame.
import * as P from './lavenderplan.js';
import { hash01 } from './hashmath.js';
import { spireGeometry } from './lavenderspire.js';
import { assemble, tierName } from './natureplantbase.js';
import { createMesher, rgb, clamp, stream } from './natureplantgeo.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number, y: number, colour: number }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {[number, number, number]} V3 */

export const CYPRESS_SEED = 11, SPREAD_SEED = 17, PLANE_SCALE = 2.3, NEAR_PATH = 6, NEAR_SPAWN = 28;
const OLIVE_GREENS = [0x8a9c76, 0x7d8f6a, 0x93a384, 0x6f8460];
const PLANE_GREEN = 0x6f9250;
const CYPRESS_GREENS = [0x3f5f3a, 0x486b41, 0x37563a];
const OLIVE_BARK = 0x7a6e5c;
const TAU = Math.PI * 2;
const SEEDS = /** @type {Record<string, number>} */ ({ cypress: CYPRESS_SEED, near: SPREAD_SEED, far: SPREAD_SEED });

/** The crowns, pure: every cypress, every olive terrace tree and the courtyard's plane tree of the plan, each with its scale, turn and the height of the ground under it. */
export function treePlan() {
  const ground = P.createLavenderGround();
  const cypress = P.cypressRows().map((c) => {
    const j = hash01(c.x, c.z, 51), k = 0.9 * c.s * (0.9 + 0.2 * j);
    // our own slim spire (lavenderspire.js): its foot is sunk below the ground it stands on, so it shows neither a trunk nor a rounded foot
    return /** @type {Crown} */ ({ x: c.x, z: c.z, scale: k, yaw: hash01(c.x, c.z, 52) * TAU, y: ground.y(c.x, c.z), colour: c.colour });
  });
  const olives = P.oliveTerraces().map((o) => /** @type {Crown} */ ({ x: o.x, z: o.z, scale: 0.85 * o.s * (0.92 + 0.16 * hash01(o.x, o.z, 53)), yaw: hash01(o.x, o.z, 54) * TAU, y: ground.y(o.x, o.z), colour: OLIVE_GREENS[Math.floor(hash01(o.x, o.z, 55) * OLIVE_GREENS.length)] }));
  const p = P.planeTree();
  const plane = /** @type {Crown} */ ({ x: p.x, z: p.z, scale: PLANE_SCALE * (p.s / 1.8), yaw: 0.7, y: ground.y(p.x, p.z), colour: PLANE_GREEN });
  return { cypress, spread: [...olives, plane] };
}

/** One spreading tree at scale 1: 2.8 m tall, 3.2 m across. A stout bent trunk that splits into three limbs, and a dense rounded crown of overlapping leaf masses (leaves take the instance's colour, light on top and dark underneath) with a dark mass inside. */
function spreaderGeometry(/** @type {boolean} */ hi) { // hi: a tree near the path (a rounder top, a trunk of seven sides, a dark mass inside); else the far one, about half the triangles
  const m = createMesher(), rnd = stream(SPREAD_SEED * 29 + 3), bark = rgb(OLIVE_BARK), barkTip = rgb(OLIVE_BARK, 0.7);
  const crownBend = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - 1.2) / 1.6) * 0.6 + Math.hypot(x, z) * 0.15, 0, 1);
  m.tube([[0, -0.12, 0], [0.07, 0.3, 0.04], [-0.05, 0.62, 0.08], [0.02, 0.9, -0.03]], (t) => 0.25 * (1 - 0.45 * t) + 0.16 * Math.max(0, 1 - t * 5), hi ? 7 : 5, bark, barkTip, 0);
  const a0 = rnd() * TAU;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * TAU + (rnd() - 0.5) * 0.5, reach = 0.5 + rnd() * 0.2, h = 1.45 + rnd() * 0.25, dx = Math.cos(a), dz = Math.sin(a);
    m.tint = 0;
    m.tube([[0.02, 0.8, 0], [dx * reach * 0.5 + 0.03, 1.15, dz * reach * 0.5], [dx * reach, h, dz * reach]], (t) => 0.12 * (1 - 0.6 * t), hi ? 4 : 3, bark, barkTip, 0);
    m.tint = 1; // the leaves take the instance's own colour
    const r = 0.92 + rnd() * 0.14;
    m.blob([dx * (reach + 0.35), h + 0.3, dz * (reach + 0.35)], [r, r * 0.8, r], 70 + i, rgb(0xffffff, 1.22), rgb(0xffffff, 0.42), crownBend, { detail: 0, jitter: 0.34, lowest: 0.55 });
  }
  m.blob([0.05, 2.15, 0], [0.95, 0.72, 0.95], 80, rgb(0xffffff, 1.3), rgb(0xffffff, 0.5), crownBend, { detail: hi ? 1 : 0, jitter: 0.34, lowest: 0.55 });
  if (hi) m.blob([-0.05, 1.5, 0.05], [0.75, 0.55, 0.75], 81, rgb(0xffffff, 0.75), rgb(0xffffff, 0.35), crownBend, { detail: 0, jitter: 0.3, lowest: 0.6 }); // a dark mass inside, so the crown has depth
  return m.build();
}

/** The spreading trees seen from the path (within NEAR_PATH of a path, or NEAR_SPAWN of the arrival) get the fuller drawing; the far ones about half the triangles. @param {Crown[]} list @returns {[Crown[], Crown[]]} */
export function splitByDistance(list) {
  const s = P.LAVENDER_SPAWN, near = list.filter((c) => P.pathGap(c.x, c.z) < NEAR_PATH || Math.hypot(c.x - s.x, c.z - s.z) < NEAR_SPAWN);
  return [near, list.filter((c) => !near.includes(c))];
}

/** Whether the kit keeps this place on LOW (natureplantbase.js's own rule, checked against its count when built). */
const keptOnLow = (/** @type {Crown} */ c, /** @type {string} */ kind) => hash01(c.x, c.z, (SEEDS[kind] ?? 1) + 91) < 0.5;

/** @type {Plant[]} */ let live = [];
/**
 * Builds the crowns into `scene`. Returns the set of "x,z" keys of the trees that now have a new crown, so the stage leaves the old drawing off exactly those.
 * @param {import('three').Scene} scene @param {'high' | 'low' | 'lite'} tier
 */
export function drawCrowns(scene, tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  if (tier === 'lite') return done;
  const plan = treePlan(), [near, far] = splitByDistance(plan.spread);
  const calls = /** @type {[string, Crown[], Plant][]} */ ([
    ['cypress', plan.cypress, assemble({ kind: 'crown-spire', geometry: spireGeometry(), placements: plan.cypress, colours: CYPRESS_GREENS, seed: CYPRESS_SEED, tier, reducedMotion, amp: 0.1, push: 0, reach: 0 })],
    ['near', near, assemble({ kind: 'crown-spreader', geometry: spreaderGeometry(tier === 'high'), placements: near, colours: OLIVE_GREENS, seed: SPREAD_SEED, tier, reducedMotion, amp: 0.2, push: 0, reach: 0 })],
    ['far', far, assemble({ kind: 'crown-spreader-far', geometry: spreaderGeometry(false), placements: far, colours: OLIVE_GREENS, seed: SPREAD_SEED, tier, reducedMotion, amp: 0.2, push: 0, reach: 0 })],
  ]);
  for (const [kind, list, plant] of calls) {
    const want = tier === 'high' ? list.length : list.filter((c) => keptOnLow(c, kind)).length;
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old trees rather than leave one bare
    scene.add(plant.object); live.push(plant);
    for (const c of list) if (tier === 'high' || keptOnLow(c, kind)) done.add(`${c.x},${c.z}`);
  }
  return done;
}

/** True where the plan's tree at (x, z) has a new crown. */
export const crowned = (/** @type {Set<string>} */ done, /** @type {{ x: number, z: number }} */ t) => done.has(`${t.x},${t.z}`);

/** The walk's clock and the cat's spot, once a frame (lavenderlife.js calls it). */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live crowns draw now (a test and the picture sheet read it). */
export function crownTriangles() { return live.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }

/** The clock each live crown mesh shows (a test reads it: reduced motion holds one value). */
export function liveClocks() { return live.map((p) => /** @type {{ plantUniforms: { uTime: { value: number } } }} */ (/** @type {import('three').Material} */ (/** @type {import('three').Mesh} */ (p.object.children[0]).material).userData).plantUniforms.uTime.value); }

/** The tier a quality value stands for (a name, or quality.js's tier object). */
export const crownTier = (/** @type {unknown} */ quality) => tierName(/** @type {never} */ (quality));
