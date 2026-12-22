import { hash01 } from './builder.js';
import { segDist } from '../segdist.js';
import { makeFern, makeGrassClump } from './natureplantflora.js';
import { PINES_PATHS } from './pinespaths.js';

// The Pines' first view beauty pass (docs/superpowers/specs/2026-11-19-bigger-areas-pines.md; the design: a dark pine forest and a boggy swamp).
// What a child sees in the first ten seconds: the arrival on the truce path and the way on to its first bend. The meadow beside the path there
// was bare, with a few lone grass blades that read as loose green triangles close up. Now three little stands of what really grows together at a
// pine wood's edge on damp, mossy ground stand beside the path: a bracken-like fern (the shared nature kit's fern, at its natural size) with (all but one) a tuft of
// meadow grass at its foot, each stand sharing one patch of ground. The kit draws them (natureplant.js): one instanced draw for the ferns and one for the grass,
// wind and the cat parting them, LOW keeps about half, LITE none, reduced motion one still frame. Seeded only (hash01 of the place), no collider, no light,
// clear of the paths, the camp, the trunks and the spawn (the caller's `fits`). Part of the Pines' own download, never start-up.

const SEED = 0x91a;
const ARRIVAL = PINES_PATHS[0], BEND = PINES_PATHS[1]; // [-26, 50, -26, 34] and [-26, 34, -10, 18]
// where each stand wants to be: along which path piece, how far along it, on which side
const SLOTS = Object.freeze([
  { seg: ARRIVAL, d: 9, side: 1 },
  { seg: ARRIVAL, d: 13.5, side: -1 },
  { seg: ARRIVAL, d: 9.5, side: -1, tuft: false },
  { seg: BEND, d: 4, side: 1 },
]);
export const MAX_STANDS = SLOTS.length;
const PATH_HALF = 1.5;

/** The stands as placements: ferns and grass tufts (the kit's { x, z, y, yaw, scale }). `fits(x, z)` is the Pines' rule for something standing on the ground. */
export function firstViewPlan(/** @type {(x: number, z: number) => boolean} */ fits) {
  const ferns = /** @type {{ x: number, z: number, y: number, yaw: number, scale: number }[]} */ ([]);
  const grass = /** @type {{ x: number, z: number, y: number, yaw: number, scale: number }[]} */ ([]);
  const used = /** @type {[number, number][]} */ ([]);
  SLOTS.forEach((slot, i) => {
    const [x1, z1, x2, z2] = slot.seg, len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    for (let tryN = 0; tryN < 10; tryN++) {
      const d = slot.d + (hash01(i, tryN, SEED + 1) - 0.5) * 2.4, off = PATH_HALF + 1.5 + 1.0 * hash01(i, tryN, SEED + 2);
      const x = Math.round((x1 + ux * d - uz * slot.side * off) * 100) / 100, z = Math.round((z1 + uz * d + ux * slot.side * off) * 100) / 100;
      const a1 = hash01(i, tryN, SEED + 3) * Math.PI * 2;
      const tufts = slot.tuft === false ? [] : [[x + Math.cos(a1) * 0.6, z + Math.sin(a1) * 0.6]]; // the last stand is a fern alone: the triangle budget
      const all = [[x, z], ...tufts];
      // the whole stand must fit: off every path (the near edge of the leaves, not just the root), clear of the other stands
      if (!all.every(([px, pz]) => fits(px, pz) && PINES_PATHS.every((q) => segDist(px, pz, ...q) > PATH_HALF + 0.6))) continue;
      if (used.some(([ux2, uz2]) => Math.hypot(ux2 - x, uz2 - z) < 3.5)) continue;
      used.push([x, z]);
      ferns.push({ x, z, y: -0.02, yaw: hash01(x, z, SEED + 5) * Math.PI * 2, scale: 0.95 + 0.1 * hash01(x, z, SEED + 6) });
      tufts.forEach(([px, pz], k) => grass.push({ x: px, z: pz, y: -0.02, yaw: hash01(px, pz, SEED + 7) * Math.PI * 2, scale: 0.9 + 0.1 * hash01(px, pz, SEED + 8 + k) }));
      break;
    }
  });
  return { ferns, grass };
}

/**
 * Makes the stands into `scene`. `ctx` is the walk's area life context ({ tier, reducedMotion }); `fits` the Pines' standing rule. Returns { update(dt, t, cat), dispose(), triangles(), plan }.
 */
export function createFirstView(/** @type {{ scene: import('three').Object3D, fits: (x: number, z: number) => boolean, tier?: { name?: string, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} */ o) {
  const plan = firstViewPlan(o.fits);
  const opt = { tier: o.tier, reducedMotion: o.reducedMotion };
  const ferns = makeFern({ placements: plan.ferns, seed: SEED, frond: 0x42703a, ...opt });
  const grass = makeGrassClump({ placements: plan.grass, seed: SEED + 1, blade: 0x5e8040, dry: 0.15, ...opt });
  ferns.object.name = 'pines:first-view-ferns'; grass.object.name = 'pines:first-view-grass';
  o.scene.add(ferns.object, grass.object);
  const parts = [ferns, grass];
  return {
    plan,
    triangles: () => parts.reduce((s, p) => s + p.stats.count * p.stats.trianglesEach, 0),
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (typeof t === 'number') for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { o.scene.remove(p.object); p.dispose(); } },
  };
}
