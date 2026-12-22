// Venice's undergrowth (stage b, part of the place's life): two tight drifts of wild grass and flowers where such plants really root in a stone town: at the foot of the house walls, along the lane's two verges that
// the arrival path looks up, and along the promenade's wall foot east of the lane. Grass seeds itself into the grit of a quay wall's foot, and the flowers that follow it are the ones that grow on Venetian walls
// and banks: red valerian (pink), white wall-flowers and chamomile (white rays, a golden eye). The grass takes the stone's colour: dry straw and olive over the warm sand-grey paving, never a lawn green.
// Two kit builders, so two draw calls: makeMeadow (the tufts at the kit's height 1, its own LOW half and its own thin LITE rule kept off here: LITE draws none) and makeFlowers 'daisy' set among them.
// Seeded only (hash01 and the kit's own streams), off every path (0.5 m), off every collider, clear of the finds and job spots; no light, no collider, no clock of its own (the life's seconds). Reduced
// motion holds the kit's still frame. Part of the lazy stage (venicestageb.js). Docs: docs/nature-kit/plants.md.
import * as P from './veniceplan.js';
import { mulberry32 } from '../rng.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Box */

/** The two drifts, as rectangles of ground at the foot of a wall (metres): the lane's west and east verges, and the promenade's wall foot east of the lane. */
export const DRIFTS = Object.freeze([
  Object.freeze({ minX: -4.7, maxX: -4.0, minZ: 15.5, maxZ: 20.9 }),
  Object.freeze({ minX: 3.9, maxX: 4.5, minZ: 15.5, maxZ: 20.9 }),
  Object.freeze({ minX: 4.5, maxX: 11.1, minZ: 20.9, maxZ: 21.6 }),
]);
export const AREA = Object.freeze({ minX: -4.7, maxX: 11.1, minZ: 15.5, maxZ: 21.6 });
/** Placement (HQ, round two): a tuft stands at most this far from a wall, and at least this far from a door. */
export const WALL_REACH = 0.6, DOOR_CLEAR = 1;
export const SEED = 17;
export const TUFTS = 150, DAISIES = 5; // TUFTS: tries (the kit tries 14 times this; the wall-foot strips are a few per cent of the box, so about 40 stand)
/** The grass's colours: olive green and dry straw, the stone's own warm sand under them. */
export const OLIVE = 0x8a8c52;
export const STRAW = [0xd2c48c, 0xbcb67e, 0xc9b98a];
/** The flowers that really grow on Venice's walls: red valerian's pink, a white, a pale yellow. */
export const BLOOM = [0xd9889a, 0xf1ece0, 0xe3c75a];

/** @type {{ x: number, z: number, r: number }[] | null} */ let solids = null;
/** @type {{ x: number, z: number }[] | null} */ let doorList = null;
/** Every door on the houses of the lane's row (the ground floor's middle bay of each face, both ways along it, so the answer holds whichever way the face is drawn). */
export function doors() {
  if (doorList) return doorList;
  const out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (const u of P.houseUnits()) {
    if (u.z < 10) continue;
    for (const sz of [-1, 1]) { const cols = Math.max(2, Math.round(u.w / 1.55)), off = (((cols >> 1) + 0.5) / cols - 0.5) * u.w; for (const o of [-off, off]) out.push({ x: u.x + o, z: u.z + sz * u.d / 2 }); }
    for (const sx of [-1, 1]) { const cols = Math.max(2, Math.round(u.d / 1.55)), off = (((cols >> 1) + 0.5) / cols - 0.5) * u.d; for (const o of [-off, off]) out.push({ x: u.x + sx * u.w / 2, z: u.z + o }); }
  }
  return (doorList = out);
}
/** How far (x, z) is outside the nearest house's footprint (0 inside it). */
export function wallGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const h of P.HOUSES) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - h.x) - h.w / 2), Math.max(0, Math.abs(z - h.z) - h.d / 2)));
  return best;
}
/** Ground the plants may stand on: inside a drift, within 0.6 m of a wall, 1 m clear of every door, 0.5 m off every path, 0.35 m off every solid circle, off the finds and the job spots. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (!DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ)) return false;
  if (P.pathGap(x, z) < 0.5 || wallGap(x, z) > WALL_REACH) return false;
  if (doors().some((d) => Math.hypot(x - d.x, z - d.z) < DOOR_CLEAR)) return false;
  solids ??= P.veniceColliders();
  if (solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35)) return false;
  return ![...P.FINDS, ...P.SCENICS, P.PARCEL_PICKUP, P.LAMP_HOOK].some((s) => Math.hypot(x - s.x, z - s.z) < 1.2);
}

/** The tufts' places (the kit's own seeded scatter, thick at the wall foot, taller toward the north end of the lane). */
export async function tuftPlacements() {
  const { meadowPlacements } = await import('./natureplantmeadow.js'); // lazy: the kit is its own download, not part of the Venice stage
  return meadowPlacements({ area: AREA, ok: undergrowthOk, count: TUFTS, edge: 0.1, back: [0, -1], flowers: 0.55, colours: BLOOM, seedColours: STRAW, grass: OLIVE, seed: SEED });
}
/** The daisies' places: a few in the gaps, each at least 0.6 m from the next, seeded. */
export function daisyPlacements() {
  const rnd = mulberry32(SEED * 5 + 1), ok = undergrowthOk, out = /** @type {{ x: number, z: number, scale: number, colour: number }[]} */ ([]);
  for (let i = 0; i < 6000 && out.length < DAISIES; i++) {
    const x = AREA.minX + rnd() * (AREA.maxX - AREA.minX), z = AREA.minZ + rnd() * (AREA.maxZ - AREA.minZ);
    if (!ok(x, z) || out.some((p) => Math.hypot(p.x - x, p.z - z) < 0.6)) continue;
    out.push({ x, z, scale: 1, colour: 0xf4f1e6 });
  }
  return out;
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx */
export function addUndergrowth(ctx) {
  const tier = ctx.tier, still = !!ctx.reducedMotion;
  /** @type {Plant[]} */ const parts = [];
  const lite = typeof tier === 'object' && tier ? !!tier.bare || (tier.rung ?? 0) >= 5 : tier === 'lite';
  let gone = false, last = 0;
  const ready = lite ? Promise.resolve() : Promise.all([import('./natureplantmeadow.js'), import('./natureplantflora.js')]).then(([{ makeMeadow }, { makeFlowers }]) => { // lazy: the kit is its own download, not part of the Venice stage
    if (gone) return;
    parts.push(makeMeadow({ area: AREA, ok: undergrowthOk, count: TUFTS, edge: 0.1, back: [0, -1], flowers: 0.55, colours: BLOOM, seedColours: STRAW, grass: OLIVE, seed: SEED, tier, reducedMotion: still }));
    parts.push(makeFlowers({ head: 'daisy', placements: daisyPlacements(), colours: [0xf4f1e6], seed: SEED + 2, tier, reducedMotion: still }));
    parts[0].object.name = 'venice:undergrowth-grass'; parts[1].object.name = 'venice:undergrowth-daisies';
    for (const p of parts) ctx.scene.add(p.object);
  });
  return {
    parts,
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      last = still ? last : t;
      for (const p of parts) p.update(last, cat ?? undefined);
    },
    dispose() {
      if (gone) return;
      gone = true;
      for (const p of parts) { p.object.removeFromParent(); p.dispose(); }
    },
  };
}
