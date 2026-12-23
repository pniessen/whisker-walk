// Snowville beauty pass (undergrowth), the builders. Loaded lazily by snowvilleundergrowth.js, so the story stage does not carry the
// kit's meadow and fern code. Two kit builders, so two draw calls: a meadow of tufts that thicken by the rocks and the pond, and ferns
// in the shade at the foot of the firs. Built in withLocalUuids. Static (no life). Fungi: the kit has no fungus builder, so none here.
import * as P from './snowvilleplan.js';
import { Group } from 'three';
import { SNOWVILLE_PATHS } from './snowvilleground.js';
import { makeMeadow } from './natureplantmeadow.js';
import { makeFern } from './natureplantflora.js';
import { stream } from './natureplantgeo.js';
import { withLocalUuids } from './localuuids.js';

const MEADOW = Object.freeze({ seed: 67, count: 32, flowers: 0.3, height: 1 }); // 32 tufts x 38 triangles on HIGH = 1,216
const FERNS = Object.freeze({ seed: 71, max: 6 }); // 6 ferns x 210 triangles on HIGH = 1,260; the pass total is 2,476 (the cap is 2,500)
const ZONE = Object.freeze({ minX: -17, maxX: 1, minZ: 0, maxZ: 15 }); // the drifts' box: the arrival frame and the lane's foot, where the arrival and the close views look (tight, so the 32 tufts read as drifts)
const WINTER_GRASS = 0xb3a878; // dry winter straw (pale tan): last summer's grass poking through the snow, never a lawn green
const WINTER_FLOWERS = Object.freeze([0xf1f4f6, 0x8f7fb5, 0xd6b34e]); // snow-white, winter heath, lichen gold
const SEED_HEADS = Object.freeze([0xb5a27a, 0x8c8a5c, 0xa8a88c]); // dried seed heads, the snow's own straw
const FERN_GREENS = Object.freeze([0x5d7a52, 0x4d6b48]); // the shade's dark green

/** Distance from (x, z) to the segment [x1, z1, x2, z2]. */
function segDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ [x1, z1, x2, z2]) {
  const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (x1 + dx * t), z - (z1 + dz * t));
}

/** The point in front of each cottage door (the door is the local +z side, facing `to`). No tuft or fern within 1.8 m of a door or the board. */
const DOORS = P.COTTAGES.map((c) => [c.x + Math.sin(c.yaw) * (c.d / 2 + 1.2), c.z + Math.cos(c.yaw) * (c.d / 2 + 1.2)]);

/** Whether a spot is clear of the paths, the pond, the sled hill, the doors, the board and every collider (the plan's `clearOf` covers the cottages and the bounds). */
function clearSpot(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders, extra = 0) {
  if (!P.clearOf(x, z, extra)) return false;
  if (DOORS.some(([dx, dz]) => Math.hypot(x - dx, z - dz) < 1.8 + extra)) return false;
  if (Math.hypot(x - P.BOARD.x, z - P.BOARD.z) < 1.8 + extra) return false;
  for (const p of SNOWVILLE_PATHS) for (const s of p.segs) if (segDist(x, z, /** @type {number[]} */ (s)) < p.w + 0.6 + extra) return false;
  if (Math.hypot(x - P.POND.x, z - P.POND.z) < P.POND.r + 1 + extra) return false;
  if (Math.hypot(x - P.HILL.x, z - P.HILL.z) < P.HILL.r + extra) return false;
  return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + extra + 0.3);
}

/** The drifts: tufts ride the paths' edges (within 5 m), and gather by the pond (within 6 m) and the rocks (within 3.5 m), so they stand where the camera looks. */
function meadowOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders) {
  if (!clearSpot(x, z, colliders)) return false;
  const nearWater = Math.hypot(x - P.POND.x, z - P.POND.z) - P.POND.r < 6;
  const nearRock = colliders.some((c) => Math.hypot(x - c.x, z - c.z) - c.r < 3.5);
  const nearLane = SNOWVILLE_PATHS.some((p) => p.segs.some((s) => segDist(x, z, /** @type {number[]} */ (s)) < p.w + 5));
  return nearWater || nearRock || nearLane;
}

/** Ferns on a ring of 0.9 to 2.5 m outside each fir's trunk, seeded and in the shade. */
function fernPlacements(/** @type {(x: number, z: number) => number} */ heightAt, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders) {
  const rnd = stream(FERNS.seed * 37 + 11), out = [];
  for (const k of P.scatterFirs()) {
    if (k.rim || out.length >= FERNS.max || rnd() < 0.5) continue;
    const r = Math.round(35 * k.s) / 100, a = rnd() * Math.PI * 2, d = r + 0.9 + rnd() * 1.6;
    const x = k.x + Math.sin(a) * d, z = k.z + Math.cos(a) * d;
    if (!clearSpot(x, z, colliders, 0.2)) continue;
    out.push({ x, z, y: heightAt(x, z), scale: 0.9 + rnd() * 0.4, colour: FERN_GREENS[out.length % FERN_GREENS.length] });
  }
  return out;
}

/**
 * Builds the undergrowth group, adds it to the scene, and returns the teardown.
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown, ground?: { y: (x: number, z: number) => number } }} ctx
 * @returns {() => void}
 */
export function buildUndergrowth(ctx) {
  const tier = /** @type {Parameters<typeof makeMeadow>[0]['tier']} */ (ctx.tier), reducedMotion = !!ctx.reducedMotion;
  const heightAt = ctx.ground?.y ?? P.snowY;
  const colliders = P.snowvilleColliders();
  const group = new Group();
  group.name = 'snowville:undergrowth';
  const parts = withLocalUuids('snowville-undergrowth', () => [
    makeMeadow({
      seed: MEADOW.seed, tier, reducedMotion, colours: [...WINTER_FLOWERS], seedColours: [...SEED_HEADS], grass: WINTER_GRASS,
      area: ZONE, ok: (/** @type {number} */ x, /** @type {number} */ z) => meadowOk(x, z, colliders),
      count: MEADOW.count, flowers: MEADOW.flowers, height: MEADOW.height, y: heightAt,
    }),
    makeFern({ placements: fernPlacements(heightAt, colliders), colours: [...FERN_GREENS], seed: FERNS.seed, tier, reducedMotion }),
  ]);
  for (const p of parts) group.add(p.object);
  ctx.scene.add(group);
  return () => { ctx.scene.remove(group); for (const p of parts) p.dispose(); };
}
