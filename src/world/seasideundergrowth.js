// SEASIDE BEAUTY PASS: THE UNDERGROWTH. Two tight drifts of dune plants bank up against the west kerb of the boardwalk, where wind-blown sand heaps against the timber and marram, thrift, sea campion and sea
// holly really root: one beside the arrival (z 38 to 44) and one a little way up the path (z 21 to 30). Both come from the shared nature kit (docs/nature-kit/plants.md), nothing is modelled by hand:
//   * makeMeadow: marram-like tufts in olive green with straw seed heads, and flowering tufts in thrift pink, sea-campion white and bird's-foot-trefoil yellow (one draw call);
//   * makeFlowers 'thistle': a few sea hollies (silver-blue heads on spiny grey-green bulbs) standing in the same drifts (one draw call).
// Tufts are kept at the kit's own size (never enlarged); the kit already halves the count on LOW (not halved again here); LITE draws nothing. Seeded only (the kit's seeded scatter and hash01), no random number,
// no clock of its own (the walk's clock drives the wind), no collider, no light, reduced motion holds the kit's still frame. The kit loads lazily, from the Seaside's own chunk: nothing joins the start-up code.
import { hash01 } from './hashmath.js';

/** The two drifts, by the kerb (the boardwalk's west kerb stands at x 18): x and z limits in metres. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'arrival', minX: 14.9, maxX: 17.5, minZ: 38.2, maxZ: 43.8 }),
  Object.freeze({ id: 'path', minX: 15.1, maxX: 17.5, minZ: 24, maxZ: 29.6 }),
]);
/** Ground the drifts keep clear of, { x, z, r }: the billboard (its collider 2.3) and its posts, the pot, the bench and the lamp's and bin's feet, the towel and the umbrella. */
export const KEEP_CLEAR = Object.freeze([
  { x: 15, z: 34, r: 2.8 }, { x: 17, z: 15, r: 1.5 }, { x: 18, z: 14, r: 1.5 }, { x: 20, z: 30, r: 1.4 }, { x: 21, z: 29, r: 1.4 },
  { x: 12.5, z: 39.5, r: 1.6 }, { x: 11.2, z: 40.6, r: 2.2 }, { x: 18, z: 42, r: 2.1 }, { x: 17.2, z: 21.8, r: 1.2 },
]);
export const SEED = 4417;
const MEADOW_COUNT = 50, HOLLIES = 3;
/** The colours, taken from the ground they stand on (pale gold sand): olive and straw, never lawn green. */
export const COLOURS = Object.freeze({
  grass: 0x87904e, seedHeads: Object.freeze([0xd8c488, 0xc9b27a, 0xb4a368]),
  flowers: Object.freeze([0xe6a0b4, 0xf2efe6, 0xe8c23a]), // sea thrift, sea campion, bird's-foot trefoil
  holly: Object.freeze([0x8fa6c0, 0x9db2c6]),
});

/** Whether (x, z) is in a drift and clear of the things that stand near it. */
export function inDrift(/** @type {number} */ x, /** @type {number} */ z) {
  return DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) && KEEP_CLEAR.every((k) => Math.hypot(x - k.x, z - k.z) >= k.r);
}

/** The sea hollies' places: seeded, two or three to a drift, each within the drift's ground, set a little in from the kerb. */
export function hollyPlaces() {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  for (let k = 0; out.length < HOLLIES && k < 400; k++) {
    const d = DRIFTS[out.length >= 2 ? 1 : 0];
    const x = d.minX + 0.3 + hash01(k, 1, SEED) * (d.maxX - d.minX - 0.5), z = d.minZ + 0.8 + hash01(k, 2, SEED) * (d.maxZ - d.minZ - 1.6);
    if (inDrift(x, z) && out.every((p) => Math.hypot(p.x - x, p.z - z) > 0.9)) out.push({ x, z, scale: 0.85 + hash01(k, 3, SEED) * 0.15 });
  }
  return out;
}

/** @typedef {{ x: number, z: number }} XZ */
/**
 * Builds the drifts into `scene` (the kit arrives lazily). ctx: { scene, tier, reducedMotion }. Returns { update(t, cat), dispose(), ready }.
 * @param {{ scene?: import('three').Object3D | null, tier?: unknown, reducedMotion?: boolean }} ctx
 */
export function createUndergrowth(ctx = {}) {
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: XZ) => void, dispose: () => void }[]} */ let parts = [];
  let gone = false;
  const scene = ctx.scene ?? null;
  const ready = scene ? import('./natureplant.js').then((kit) => {
    if (gone) return;
    const tier = kit.tierName(/** @type {Parameters<typeof kit.tierName>[0]} */ (ctx.tier));
    if (tier === 'lite') return;
    const base = { tier, reducedMotion: !!ctx.reducedMotion, seed: SEED };
    const meadow = kit.makeMeadow({
      ...base, area: { minX: 14.9, maxX: 17.5, minZ: 24, maxZ: 43.8 }, ok: inDrift, count: MEADOW_COUNT, edge: 0.7, flowers: 0.6, height: 0.76,
      grass: COLOURS.grass, seedColours: [...COLOURS.seedHeads], colours: [...COLOURS.flowers],
    });
    const hollies = kit.makeFlowers({ ...base, head: 'thistle', placements: hollyPlaces(), colours: [...COLOURS.holly] });
    parts = [meadow, hollies];
    for (const p of parts) { p.object.name = 'seasideUndergrowth'; scene.add(p.object); }
  }).catch(() => {}) : Promise.resolve();
  return {
    ready,
    update(/** @type {number} */ t, /** @type {XZ | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { gone = true; for (const p of parts.splice(0)) { scene?.remove(p.object); p.dispose(); } },
  };
}
