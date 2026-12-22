// =============================================================================
// TULIP POLDER, BIRDS AND INSECTS (a beauty pass). Built from the nature kit (docs/nature-kit/birds.md), coloured and placed for this land: a loose group of three lapwings (the grassland bird
// of every polder: dark green-black back, white belly, a black breast band, a thin crest, pink legs) feeding on the open grass west of the entry track, 5 to 7 m from it, where the walk begins; and,
// over the east edge of the white-and-red tulip field beside that track, three butterflies (a brimstone, an orange tortoiseshell and a cabbage white, as in an April polder) and a bee, each
// perching on and working the very tulips the kit draws there. The storks' new drawing is polderstork.js. Two draws in all (the birds' one mesh and the insects' one); no collider, no light,
// no shadow. Seeded: the same seed, the same flock. LOW draws about half of each, LITE none; reduced motion holds one still frame. While she stands near the lapwings they give the game's own
// existing 'peep' now and then (the polder's duck call), quietly. Part of the lazy stage (polderstageb.js); nothing here runs at start-up.
// =============================================================================

import { Group } from 'three';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import { tulipPlacements } from './polderland.js';
import { createPolderGround, polderColliders } from './polderplan.js';
import { pathGap, inWater, FIELDS } from './tulippolderplan.js';

/** The lapwing: the kit's 'crow' (a ground walker that pecks), small, with a short dark beak, rounded tail and pink legs; back green-black, belly white, head black, accent (wing tips and tail end) black. */
export const LAPWING = Object.freeze({ size: 0.95, beak: { len: 0.045, depth: 0.011, curve: 0.04, wide: 0.8 }, tail: { len: 0.12, width: 0.07 }, legLen: 0.085, neck: 0.04, colours: [0x2f4a3c, 0xf5f2ea, 0x16191a, 0x141617], beakColour: 0x2b2a28, legColour: 0xc97a6a });
/** Where the three lapwings feed: open grass between the entry track (x 50) and the stork pole's meadow, 5 to 7 m from the track's edge. */
export const LAPWING_HOMES = Object.freeze([{ x: 42.4, z: 21.4, yaw: 2.2 }, { x: 43.2, z: 23.4, yaw: 3.6 }, { x: 41.6, z: 24.2, yaw: 1.4 }]);
/** The grass they may feed on (the kit keeps them inside it): clear of the paths, the ditches, the pole and the barn. */
export const LAPWING_GROUND = Object.freeze({ minX: 37.5, maxX: 44.8, minZ: 18.2, maxZ: 29.5 });
/** The insects' homes, on the white-and-red field's east edge (F4), within sight of the entry track: three butterflies and a bee. Each { kind, x, z, colour } (an index into the palette below, or -1 for the kit's own). */
export const INSECT_HOMES = Object.freeze([/** @type {{ kind: 'butterfly' | 'bee', x: number, z: number, colour: number }} */ ({ kind: 'butterfly', x: 43.0, z: 11.5, colour: 1 })]);
/** The east-edge tulips an insect may visit: [x, bloom height, z]; a seeded handful of the field's flowers within 3.5 m of its edge. */
export function insectSites() {
  const F4 = FIELDS.find((f) => f.id === 'F4');
  const edge = (F4?.maxX ?? 46) - 2.1;
  return tulipPlacements().filter((p) => p.x > edge - 3.5 && p.z > -6 && p.z < 14.2 && hash01(p.x, p.z, 41) < 0.28).map((p) => [p.x, 0.03 + 0.4 * p.scale, p.z]);
}

/** A bird may land where it is inside the lapwings' grass, clear of the path, the water and every collider. */
const solids = () => polderColliders();
export function lapwingOk(/** @type {number} */ x, /** @type {number} */ z, circles = solids()) {
  const G = LAPWING_GROUND;
  return x > G.minX && x < G.maxX && z > G.minZ && z < G.maxZ && pathGap(x, z) > 1.5 && !inWater(x, z) && !circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}

/**
 * The polder's birds and insects: { object (a group of two meshes), update(t, cat), dispose(), info }.
 * @param {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null }} ctx
 */
export function createPolderWings(ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion, ground = createPolderGround(), circles = solids();
  const birds = makeBirds({
    birds: LAPWING_HOMES.map((h) => ({ kind: 'crow', x: h.x, z: h.z, y: ground.y(h.x, h.z), yaw: h.yaw, scale: 1.5 })),
    look: LAPWING, seed: 17, quality, reducedMotion: still, lean: true, ground: (x, z) => ground.y(x, z), ok: (x, z) => lapwingOk(x, z, circles), name: 'polder:lapwings',
  });
  const sites = insectSites();
  const insects = makeInsects({
    insects: INSECT_HOMES.map(({ kind, x, z, colour }) => ({ kind, x, z, y: 0.03 + 0.4, scale: kind === 'bee' ? 1.5 : 2.1, ...(colour >= 0 ? { colours: PALETTE[colour] } : {}) })),
    sites, seed: 9, quality, reducedMotion: still, near: 13, name: 'polder:insects',
  });
  const object = new Group();
  object.name = 'polder:wings';
  object.add(birds.object, insects.object);
  let calledAt = -99;
  return {
    object, info: Object.freeze({ count: birds.info.count + insects.info.count, triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }), birds, insects,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      birds.update(t, cat); insects.update(t, cat);
      // the lapwings call while she is near (the game's existing peep, quietly), no oftener than every nine seconds
      if (cat && !still && birds.info.count && t - calledAt > 9 && LAPWING_HOMES.some((h) => Math.hypot(cat.x - h.x, cat.z - h.z) < 12)) { calledAt = t; ctx.audio?.peep?.(0.2); }
    },
    dispose() { birds.dispose(); insects.dispose(); object.removeFromParent(); },
  };
}

/** The three butterflies' colours: [wing, margin, spot]. A brimstone's sulphur yellow, a small tortoiseshell's orange, a cabbage white. */
const PALETTE = [[0xe8742a, 0x2a1810, 0xf4efe0], [0xf3d84a, 0x7a6a22, 0xe8742a], [0x5b8fe0, 0x23283a, 0xf4efe0], [0xf5f3ea, 0x23201c, 0x23201c]];
