// THE GORGE'S WILD ANIMALS (beauty pass): two rock squirrels on the sand east of the floor path and a collared lizard on the Narrows' sand, all three the nature kit's own
// bodies (natureanimals.js: one joined skin each, calm clock-driven movement, feet on the ground), only recoloured. Squirrels and collared lizards truly live in a dry sandstone
// canyon: the squirrel is a ground squirrel of the rocks (a grey-brown coat with a pale shoulder), the lizard a bright blue-green one with a yellow head that shows on the pale sand.
// Seeded placement (one stream, every candidate draws all its numbers): each animal's zone is a rectangle 2.4 to 4.3 m from a path's centre line (so 1 to 3 m from its edge), on the
// level floor, clear of every collider, the stream, finds, caves and dens. No collider, no light, one draw call, nothing see-through. LOW keeps every other one, LITE none; under
// reduced motion the kit holds one pleasant frame. Part of the Gorge's chunk (the kit is never at start-up). wrap(life, ctx) hands the animals to the walk's life.
import { mulberry32, seedFromCode } from '../rng.js';
import { segDist } from '../segdist.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** A rock squirrel's look: the kit's squirrel with a grey-brown coat, a dusty tail with a pale rim and dark tip, and grey ears (the kit's own marks are the red squirrel's). */
const SQUIRREL = (/** @type {number} */ coat, /** @type {number} */ size) => Object.freeze({
  size,
  colours: Object.freeze([coat, 0xcdbb9c]),
  marks: Object.freeze([{ on: 'trunk', a: Object.freeze([0.6, 1]), hex: 0xcdbb9c, soft: 0.1 }, { on: 'head', u: Object.freeze([0.5, 1]), a: Object.freeze([0.55, 1]), hex: 0xcdbb9c, soft: 0.1 }, { on: 'tail', hex: 0x8d7d68 }, { on: 'tail', u: Object.freeze([0.6, 1]), hex: 0x4e4236, soft: 0.15 }, { on: 'ear', hex: 0x6b5d4c }]),
});

/** Two rock squirrels and a lizard: where each may be (a rectangle on the floor), and how it looks. Sizes are the kit's bodies, scaled (a rock squirrel is a big squirrel). */
export const WILD = Object.freeze({
  seed: 'gorge-wild', tries: 60, pathMin: 2.2, pathMax: 2.7, hold: 0.7,
  kinds: Object.freeze([
    Object.freeze({ kind: 'squirrel', zone: Object.freeze({ minX: -2.9, maxX: 0.2, minZ: -5, maxZ: 8 }), look: SQUIRREL(0x7d6a55, 3.4) }),
    Object.freeze({ kind: 'squirrel', zone: Object.freeze({ minX: -1.2, maxX: 2.2, minZ: 13, maxZ: 25 }), look: SQUIRREL(0x6b5a4a, 3.4) }),
    Object.freeze({ kind: 'lizard', zone: Object.freeze({ minX: -43, maxX: -36, minZ: -14.4, maxZ: -12.8 }), look: Object.freeze({ size: 2.7, colours: Object.freeze([0x3f9a72, 0xf0d56a]) }) }),
  ]),
});

/** @typedef {{ ground: { y: (x: number, z: number) => number }, paths: readonly (readonly number[])[], colliders: readonly { x: number, z: number, r: number }[], keep: readonly (readonly number[])[], rects: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[], stream: { minX: number, maxX: number } }} WildDeps */

/** Whether a spot is fit for an animal to stand on: level floor all round, off every path, collider, find, cave and the stream. `gap` is the room it wants. */
export function wildFits(/** @type {WildDeps} */ d, /** @type {number} */ x, /** @type {number} */ z, gap = 0.7) {
  const y = d.ground.y(x, z);
  for (let a = 0; a < 8; a++) if (Math.abs(d.ground.y(x + gap * Math.cos(a * 0.785), z + gap * Math.sin(a * 0.785)) - y) > 0.02) return false;
  if (d.paths.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < 1.7)) return false;
  if (x > d.stream.minX - 1.6 && x < d.stream.maxX + 1.6) return false;
  if (d.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + gap + 0.5)) return false;
  if (d.keep.some((k) => Math.hypot(x - k[0], z - k[1]) < 1.8)) return false;
  return !d.rects.some((r) => x > r.minX - 1 && x < r.maxX + 1 && z > r.minZ - 1 && z < r.maxZ + 1);
}

/** The animals' places: the same each time (one seeded stream; every try draws its numbers whether kept or not). */
export function wildPlaces(/** @type {WildDeps} */ d) {
  const rng = mulberry32(seedFromCode(WILD.seed));
  return WILD.kinds.flatMap((k) => {
    let found = /** @type {{ x: number, z: number, yaw: number } | null} */ (null);
    for (let i = 0; i < WILD.tries; i++) {
      const ux = rng(), uz = rng(), uy = rng();
      if (found) continue;
      const x = k.zone.minX + (k.zone.maxX - k.zone.minX) * ux, z = k.zone.minZ + (k.zone.maxZ - k.zone.minZ) * uz;
      const near = Math.min(...d.paths.map((s) => segDist(x, z, s[0], s[1], s[2], s[3])));
      if (near >= WILD.pathMin && near <= WILD.pathMax && wildFits(d, x, z)) found = { x, z, yaw: uy * Math.PI * 2 };
    }
    return found ? [{ kind: k.kind, x: found.x, z: found.z, yaw: found.yaw, scale: 1, look: { size: k.look.size, colours: [...k.look.colours], ...('marks' in k.look ? { marks: k.look.marks.map((m) => ({ ...m })) } : {}) } }] : [];
  });
}

/** Add the animals to a walk's life: they move on its clock and notice the cat, and go when the life does. `ctx` is the life's context. */
export function wrapWild(/** @type {{ update: Function, dispose?: Function }} */ life, /** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: unknown }} */ ctx0, /** @type {WildDeps} */ d) {
  const ctx = { ...ctx0, tier: /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ (ctx0.tier) };
  const rung = ctx.tier?.rung ?? 0, t0 = animalTier(rung);
  const quality = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && t0 === 'high' ? 'low' : t0;
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => wildFits(d, x, z, 0.5);
  const wild = makeAnimals({ animals: /** @type {import('./natureanimals.js').AnimalPlace[]} */ (/** @type {unknown} */ (wildPlaces(d))), seed: 7, quality, reducedMotion: !!ctx.reducedMotion, ground: (x, z) => d.ground.y(x, z), ok, name: 'gorge:wild' });
  if (quality !== 'lite') ctx.scene.add(wild.object);
  wild.update(0, null); // the first frame is already drawn (the held one under reduced motion)
  const { update, dispose } = life;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ one, /** @type {unknown[]} */ ...rest) => {
    if (!ctx.reducedMotion) wild.update(t, one ?? null);
    return update.call(life, dt, t, one, ...rest);
  };
  life.dispose = (/** @type {unknown[]} */ ...a) => { ctx.scene.remove(wild.object); wild.dispose(); return dispose?.apply(life, a); };
  return Object.assign(life, { wild });
}
