// Seaside: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The beach keeps its mesh (seaside.js); its material is swapped for the kit's painted
// sand, read by world x and z, so there is no new draw: wind-rippled dry sand in four warm tones, firmer packed sand along the boardwalk's foot, drier dune sand and grass-gold patches at the back of the
// beach, grit and broken stone at the cliff's foot. The wet band, the foam and the sea are untouched (they lie over the ground's wet edge). Then one merged mesh of marram tufts, a few shell-pale stones and
// pebbles in the life (LOW half, LITE none). Seeded, no light, no collider, nothing moves. Lazy: part of the Seaside's own chunk, never start-up.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { seasideSpots, PIER_DECK, BOARDWALK, REEF_GATE_END, SEASIDE_TOWELS, SEASIDE_UMBRELLA } from './seasideplan.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const WALK = Object.freeze({ minX: -48, maxX: 36, minZ: -34, maxZ: 48 });
const SPINE = BOARDWALK.minX / 2 + BOARDWALK.maxX / 2;

/** Metres to the nearest towel (and the umbrella over them): the ripples are kept off that sand. */
function towelGap(/** @type {number} */ x, /** @type {number} */ z) { return Math.min(Math.hypot(x - SEASIDE_UMBRELLA.x, z - SEASIDE_UMBRELLA.z), ...SEASIDE_TOWELS.map((t) => Math.hypot(x - t.x, z - t.z))); }
export const RIPPLE_STRENGTH = 0.5; // of the kit's sand (round two: about half)

/** The recipe: the beach's whole 140 m square, edge to edge. */
export const SEASIDE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('sand'),
  box: Object.freeze({ minX: -70, maxX: 70, minZ: -70, maxZ: 70 }),
  size: 512,
  seed: 23,
  colours: [0xd7bc85, 0xdec591, 0xcdaf76, 0xe2cd9d], // the beach's own warm sand (0xdcc28e, sandTint), as four tones the noise drifts between
  paths: [{ w: BOARDWALK.maxX - BOARDWALK.minX, segs: [[SPINE, BOARDWALK.minZ, SPINE, BOARDWALK.maxZ]] }], // the boardwalk: trodden, drier sand at its foot
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 8, within: 0.3, colour: 0xd8be8b, amount: 0.12, mode: 0.12, modeAmount: 1 }, // smooth, wind-swept flats where the ripples die away: most of the beach, so the ripples lie only in patches
    { near: towelGap, from: 0, within: 4.5, colour: 0xdcc28e, amount: 0, mode: 0.12, modeAmount: 1, wobble: 1.5 }, // no ripples round the arrival towels
    { near: 'noise', scale: 7, within: 0.68, ground: 'dampSand', amount: 0.22, modeAmount: 0.3 }, // firmer, slightly darker sand in broad patches
    { near: (/** @type {number} */ x) => x + 24, from: 0, within: 16, ground: 'straw', amount: 0.3, modeAmount: 0.2, wobble: 7 }, // the back beach dries to dune gold
    { near: (/** @type {number} */ x, /** @type {number} */ z) => z + 37, from: 0, within: 8, ground: 'scree', amount: 0.55, wobble: 3 }, // grit and broken stone at the cliff's foot
  ]),
  key: 'seaside',
});

/** @type {WeakMap<import('three').Scene, import('./naturegroundmat.js').PaintedGround>} */
export const painted = new WeakMap(); // each build's painted beach, tiered and dressed by that scene's life

/** Paints the beach (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is none. */
export function paintSeasideGround(/** @type {import('three').Scene} */ scene) {
  const sand = /** @type {import('three').Mesh | undefined} */ ((scene.children ?? []).find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail && c.name !== 'wet-sand'));
  const old = /** @type {import('three').MeshStandardMaterial | undefined} */ (sand?.material);
  const p = sand ? makePaintedGround({ ...SEASIDE_GROUND_RECIPE, onto: sand, grain: 0.4 }) : null;
  if (p && old?.map) { p.material.map = old.map; p.material.needsUpdate = true; } // the old sand's fine speckle stays under the painted ripples, so the beach paint (beachdress.js) that wears it still matches
  if (p) { p.material.ngUniforms.ngAmt.value.x *= RIPPLE_STRENGTH; painted.set(scene, p); } // the ripples at half strength (the uniforms are shared by every clone of the material)
  return p;
}


const onDeck = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => x > PIER_DECK.minX - 1 - m && z > PIER_DECK.minZ - 1 - m && z < PIER_DECK.maxZ + 1 + m;
/**
 * The dressing's places: marram tufts along the back of the beach, a few shell-pale stones and pebbles at the cliff's foot and the back beach; never on the boardwalk, the pier, the wet sand, a spot, a find, a prop or a collider. Same every time.
 * @param {{ x: number, z: number, r: number }[]} keep the area's keep-outs (beachKeepOut), the colliders and the spawn
 */
export function seasideDressingPlacements(keep) {
  const B = WALK;
  const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + r + 0.2)
    && !seasideSpots().some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + 0.2) && !onDeck(x, z, r) && Math.hypot(x - REEF_GATE_END.x, z - REEF_GATE_END.z) > 2.5 && x < BOARDWALK.minX - 1.2 - r;
  const paths = SEASIDE_GROUND_RECIPE.paths;
  const box = { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.2, maxZ: B.maxZ - 1.2 };
  const tufts = dressingPlacements({ box, seed: 31, tufts: 24, stones: 0, pebbles: 0, paths, avoid: (x, z, r) => !clear(x, z, r) || x > -16 });
  const stones = dressingPlacements({ box, seed: 37, tufts: 0, stones: 16, pebbles: 36, paths, avoid: (x, z, r) => !clear(x, z, r) || (x > -26 && z > -24) });
  return [...tufts, ...stones];
}

const STONES = [0xb9ae9a, 0xa89d8a, 0xc4b8a0, 0x9a9484, 0xb0a48e];
const TUFTS = [0x8a9a4c, 0x9aa85a, 0x7c9048, 0xa8a864, 0xb4a86c];

/** Adds the painted beach's tier and the dressing to the place's life (the tier is known only here); the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {{ x: number, z: number, r: number }[]} */ keep) {
  const paint = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: seasideDressingPlacements(keep), colours: STONES, tuftColours: TUFTS, seed: 31, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); paint?.dispose(); painted.delete(ctx.scene); done.call(life); };
  return life;
}

