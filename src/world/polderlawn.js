// Tulip Polder, beauty pass (ground, round 2): the lawn is the shared nature kit's painted turf (src/world/natureground*.js, docs/nature-kit/ground.md). The lawn mesh the walk stands on keeps its
// draw call; its material is swapped for the kit's, read by world x and z, so the whole 160 m floor, edge to edge, carries clumped turf and fine blades at the cat's feet, lusher and yellower
// drifts across the polder, a damp green edge along every ditch and the canal, litter-brown round the tree feet, and the clay-and-sand farm tracks calm and clear. Then a few half-sunk flints and
// pebbles (one draw) in the life, where the tier is known (LOW: half and a thinner grain; LITE: the colours only, nothing strewn). The wheel ruts, the tussocks and the mole hills are
// polderground.js (round 1). Seeded only; nothing moves, so reduced motion is the same picture; no light, no collider, no see-through layer.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import * as P from './polderplan.js';
import { isClear } from './polderground.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const H = 80; // the lawn is 160 m square (polder.js): painted edge to edge
const BOX = Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H });
/** The tracks as the kit's paths (the plan's own groups: width and segments). */
export const LAWN_PATHS = Object.freeze(P.PATHS.slice(0, 6).map((g) => Object.freeze({ w: g.w, segs: g.segs })));
/** Signed distance to the nearest ditch or canal (negative inside). The river lies beyond the dyke: left out. */
const waterDist = (/** @type {number} */ x, /** @type {number} */ z) => {
  let best = Infinity;
  for (const w of P.WATERS) {
    if (w.id === 'river') continue;
    const dx = Math.max(w.minX - x, 0, x - w.maxX), dz = Math.max(w.minZ - z, 0, z - w.maxZ);
    best = Math.min(best, dx || dz ? Math.hypot(dx, dz) : -Math.min(x - w.minX, w.maxX - x, z - w.minZ, w.maxZ - z));
  }
  return best;
};
const TREES = P.polderColliders().filter((c) => c.r > 0.3 && c.r < 1.2).map((c) => ({ x: c.x, z: c.z, r: c.r }));

/** The recipe: turf (the kit's), tuned to this polder's brighter spring green (the colours match what the plain lawn was, so the view keeps its brightness). */
export const LAWN_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('turf'),
  box: BOX,
  size: 512, // 31 cm a texel over 160 m: the zones are metres wide; the clumps and the blades are the repeating tile's
  seed: 41,
  colours: Object.freeze([0x99c273, 0x90ba6d, 0xa4c675, 0x96b867]),
  paths: LAWN_PATHS,
  water: waterDist,
  trees: Object.freeze(TREES),
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 17, within: 0.5, colour: 0x7daf5d, amount: 0.45, modeAmount: 0 }, // lusher, darker drifts (rain-fed, well-grazed grass)
    { near: 'noise', scale: 9, within: 0.42, colour: 0xb5c578, amount: 0.35, modeAmount: 0 }, // drier, yellower patches
    { near: 'noise', scale: 6, within: 0.3, ground: 'meadow', amount: 0.4, wobble: 1.5 }, // the same turf grown longer and looser in places
    { near: 'path', from: 0.15, within: 1.6, ground: 'straw', amount: 0.5, wobble: 0.7 }, // the track's dry, trodden verge
    { near: 'path', from: -0.1, within: 1.2, colour: 0xc4b384, amount: 0.8, mode: 0.14, wobble: 0.45 }, // the clay-and-sand tracks: packed, calm, the clearest strip
  ]),
  key: 'polder-lawn',
});

/** The painted lawns by scene (the stage paints at build; the life, which knows the tier, finishes). */
const PAINTED = /** @type {WeakMap<object, ReturnType<typeof makePaintedGround> | null>} */ (new WeakMap());

/** Paints the scene's lawn (the 160 m ground mesh), once. Returns the kit's handle, or null when there is no lawn. */
export function paintPolderLawn(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality = undefined) {
  if (PAINTED.has(scene)) return PAINTED.get(scene) ?? null;
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((o) => o.userData?.ground && /** @type {import('three').Mesh} */ (o).isMesh));
  const painted = lawn ? makePaintedGround({ ...LAWN_RECIPE, onto: lawn, grain: 0.8, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (quality) }) : null;
  PAINTED.set(scene, painted);
  return painted;
}

/** The dressing's places: a few flints and pebbles, thicker at the tracks' edges; never on a track, in water, a field or a collider. Same every time. */
export function lawnDressingPlacements() {
  const B = P.POLDER_BOUNDS;
  return dressingPlacements({
    box: { minX: Math.max(B.minX, P.FLOOR_X0) + 2, maxX: B.maxX - 2, minZ: B.minZ + 2, maxZ: B.maxZ - 2 },
    seed: 53, tufts: 0, stones: 14, pebbles: 16,
    paths: LAWN_PATHS, water: waterDist, trees: TREES, edge: 0.7,
    avoid: (x, z, r) => !isClear(x, z, r, 0.1, 0.3),
  });
}
/** Flint and river gravel: grey, buff and brown. */
export const FLINT = Object.freeze([0x8c8a80, 0xa39d8a, 0x6e6c66, 0xb7ae94, 0x7d7566, 0x9a8f78]);

/** Strews the flints and pebbles into the scene (one draw; the build knows the quality, so the tier is set here: LOW half, LITE none). */
export function dressPolderLawn(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality) {
  const dress = makeGroundDressing({ placements: lawnDressingPlacements(), colours: FLINT, seed: 53, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (quality) });
  dress.object.name = 'polder:lawn-dressing';
  scene.add(dress.object);
  return dress;
}

/** Sets the painted lawn's tier from the life (the one place the tier is certain: LOW a thinner grain, LITE the colours only) and lets it go with the life. @template {{ dispose: () => void }} T */
export function withPolderLawn(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, tier?: unknown }} */ ctx) {
  const painted = paintPolderLawn(ctx.scene);
  painted?.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const done = life.dispose;
  life.dispose = () => { painted?.dispose(); PAINTED.delete(ctx.scene); done.call(life); };
  return life;
}
