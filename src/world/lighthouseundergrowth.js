// LIGHTHOUSE POINT, UNDERGROWTH PASS (2026-12-22): three tight drifts of dune grass with a few sea holly, thrift-pink, white and yellow flowers on the cove's bare sand, each rooted at something real: the rim of the two
// rock pools nearest the arrival (a pool's shelf holds a little damp and shade, where sand sedge and sea holly take hold) and the foot of the cliff path's retaining wall (the only bank the sand has). Built from the shared
// nature kit (docs/nature-kit/plants.md): makeMeadow for the dune grass (olive-straw, taken from the sand it stands on, tufts at the kit's own size) and makeFlowers' 'thistle' head for the sea holly (steel blue, a
// little under its natural size). Two draw calls, no collider, no light, no see-through layer. Seeded only (the kit's own streams and hash01). The kit halves the count on LOW itself; LITE draws none (the kit's meadow
// keeps a seventh there, so this file does not build it). Reduced motion holds the kit's still frame. Lazy: part of the story stage (lighthousestagestory.js), never the start-up.
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './lighthouseplan.js';

/** @typedef {{ y: (x: number, z: number) => number }} GroundY */
/** @typedef {{ x: number, z: number, scale?: number, colour?: number }} Spot */

export const UNDERGROWTH = Object.freeze({
  seed: 2212, // (the date: a fixed seed, so every walk grows the same drifts)
  tufts: 190, // the meadow's cap (it places about two in five of it inside these drifts: 38 triangles each at HIGH; the kit halves it on LOW)
  holly: 3, // sea holly plants at HIGH (164 triangles each), one among the tufts of each drift
  grass: 0x8c9a58, // dune grass: olive-straw, from the sand it stands on
  flowers: Object.freeze([0xe98fb0, 0xf4f0e2, 0xe9c84a]), // thrift pink, sea campion white, bird's-foot trefoil yellow
  hollyColours: Object.freeze([0x8ea6c6, 0x9fb4d0]), // sea holly's steel blue
  keepOut: 0.7, // metres from a collider, a perch, a spot to do something or a path
  sightLine: 1.7, // metres either side of a line from the arrival spot to an animal
});

/** The drifts: a ring round a rock pool's shelf, or a band along the foot of the cliff path's wall. @type {readonly ({ kind: 'ring', x: number, z: number, r0: number, r1: number } | { kind: 'band', x0: number, x1: number, z0: number, z1: number })[]} */
export const DRIFTS = Object.freeze([
  { kind: 'ring', x: 9, z: 29, r0: 2.75, r1: 4.9 }, // pool 6, the nearest to the arrival
  { kind: 'ring', x: 16, z: 22, r0: 3.55, r1: 5.7 }, // pool 4, dead ahead
  { kind: 'band', x0: -15, x1: -8, z0: 17.4, z1: 20.0 }, // the foot of the cliff path's south wall
]);

const ANIMALS = [...P.LIGHTHOUSE_CRITTERS, ...P.LIGHTHOUSE_MOMENTS, ...P.KITTEN_SPOTS];

/** Distance from (x, z) to the segment a-b. @param {number} x @param {number} z @param {{ x: number, z: number }} a @param {{ x: number, z: number }} b */
function segGap(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (a.x + t * dx), z - (a.z + t * dz));
}

/** Is (x, z) inside one of the drifts' footprints? @param {number} x @param {number} z */
export function inDrift(x, z) {
  return DRIFTS.some((d) => {
    if (d.kind === 'band') return x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1;
    const r = Math.hypot(x - d.x, z - d.z);
    return r >= d.r0 && r <= d.r1;
  });
}

/** May a plant stand here: in a drift, on the sand, off every collider, perch, pool, path, job spot, find, animal and the line from the arrival to an animal. @param {GroundY} ground @param {number} x @param {number} z */
export function undergrowthOk(ground, x, z) {
  const K = UNDERGROWTH.keepOut;
  if (!inDrift(x, z) || Math.abs(ground.y(x, z)) > 0.02) return false;
  if (x < P.LIGHTHOUSE_BOUNDS.minX + 1 || x > P.SEA_EAST.minX - 3 || z > P.LIGHTHOUSE_BOUNDS.maxZ - 1) return false;
  for (const k of P.LIGHTHOUSE_COLLIDERS) if (Math.hypot(x - k.x, z - k.z) < k.r + K) return false;
  for (const p of P.LIGHTHOUSE_PERCHES) if (Math.hypot(x - p.x, z - p.z) < (p.kind === 'furniture' ? 2.6 : 1.7)) return false; // (the upturned boat is long)
  for (const w of P.POOLS) if (Math.hypot(x - w.x, z - w.z) < w.r + 1.35) return false; // the pool's shelf is wider than its water
  for (const o of [...P.LIGHTHOUSE_TIPPABLES, ...P.LIGHTHOUSE_COLLECTIBLES, ...P.LIGHTHOUSE_BOXES, ...P.LIGHTHOUSE_POIS, ...P.LIGHTHOUSE_SCENICS, ...P.LIGHTHOUSE_GOLD]) if (Math.hypot(x - o.x, z - o.z) < 1.5) return false;
  const near = (/** @type {{ x: number, z: number }} */ a) => Math.hypot(a.x - P.LIGHTHOUSE_SPAWN.x, a.z - P.LIGHTHOUSE_SPAWN.z) < 25; // an animal within sight of the arrival
  for (const a of ANIMALS) if (Math.hypot(x - a.x, z - a.z) < 2 || (near(a) && segGap(x, z, P.LIGHTHOUSE_SPAWN, a) < UNDERGROWTH.sightLine)) return false;
  if (Math.hypot(x - P.LIGHTHOUSE_SPAWN.x, z - P.LIGHTHOUSE_SPAWN.z) < 3) return false;
  const f = P.CLIFF_PATH.f1, half = P.CLIFF_PATH.width / 2 + 0.5; // the path's ramp, and a berth beside it
  if (x > f.x1 - 2 && x < f.x0 + 1 && Math.abs(z - f.z0) < half) return false;
  return true;
}

const AREA = Object.freeze({ minX: -17, maxX: 20.5, minZ: 14, maxZ: 34 });

/** The meadow's own options (the same for the tests and for the build). @param {GroundY} ground */
export function meadowOptions(ground) {
  return { area: AREA, ok: (/** @type {number} */ x, /** @type {number} */ z) => undergrowthOk(ground, x, z), count: UNDERGROWTH.tufts, edge: 1.1, flowers: 0.45, colours: [...UNDERGROWTH.flowers], grass: UNDERGROWTH.grass, height: 1, seed: UNDERGROWTH.seed };
}

/** The dune grass's spots at HIGH (the kit's own seeded scatter). @param {GroundY} ground */
export const grassSpots = (ground) => meadowPlacements(meadowOptions(ground));

/** The sea holly: one plant beside the middle tuft of each drift, inside it. @param {GroundY} ground @returns {Spot[]} */
export function hollySpots(ground) {
  /** @type {Spot[]} */ const out = [];
  const tufts = grassSpots(ground);
  for (const d of DRIFTS) {
    const mine = tufts.filter((t) => (d.kind === 'band' ? t.x >= d.x0 && t.x <= d.x1 && t.z >= d.z0 && t.z <= d.z1 : Math.hypot(t.x - d.x, t.z - d.z) >= d.r0 && Math.hypot(t.x - d.x, t.z - d.z) <= d.r1));
    for (const t of mine.slice(Math.floor(mine.length / 2))) {
      const a = hash01(t.x, t.z, 31) * 6.283, x = t.x + Math.cos(a) * 0.5, z = t.z + Math.sin(a) * 0.5;
      if (undergrowthOk(ground, x, z)) { out.push({ x, z, scale: 0.8 + 0.1 * hash01(x, z, 5) }); break; }
    }
    if (out.length >= UNDERGROWTH.holly) break;
  }
  return out;
}

/**
 * The undergrowth for one walk. `{ scene, ground, tier, reducedMotion }`; returns `{ update(t, cat), dispose(), stats }`. LITE builds nothing at all.
 * @param {{ scene?: import('three').Object3D | null, ground: GroundY, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o
 */
export function createLighthouseUndergrowth({ scene = null, ground, tier = null, reducedMotion = false }) {
  const name = tierName(tier);
  if (name === 'lite') return { parts: [], update() {}, dispose() {}, stats: { draws: 0, tufts: 0, holly: 0 } };
  const common = { seed: UNDERGROWTH.seed, tier: name, reducedMotion };
  const grass = makeMeadow({ ...meadowOptions(ground), ...common });
  const holly = makeFlowers({ head: 'thistle', placements: hollySpots(ground).map((p) => ({ ...p, y: 0 })), colours: [...UNDERGROWTH.hollyColours], ...common, seed: UNDERGROWTH.seed + 1 });
  const parts = [grass, holly];
  for (const p of parts) scene?.add(p.object);
  return {
    parts,
    /** @param {number} t @param {{ x: number, z: number } | null} [cat] */
    update(t, cat = null) { for (const p of parts) p.update(t, cat ?? undefined); },
    dispose() { for (const p of parts) { scene?.remove(p.object); p.dispose(); } },
    stats: { draws: parts.reduce((n, p) => n + p.stats.draws, 0), tufts: grass.stats.count, holly: holly.stats.count },
  };
}
