// The cats at rest in a den-like place (lazy: the walk's live chunk, game/walklive.js, carries it, never start-up).
// The den: the colony's tamed cats, each at its fixed home spot (taming order -> DEN_HOMES index), and each UTC day
// gets into something different. Built from the save, draws nothing from walkRng. denResidents leaves out a tamed
// cat past the last home (tamed cats are never trimmed, so there can be more of them than COLONY_MAX).
// The Secret Garden: her other cats, resting where the garden plans them (world/garden.js hideaway); the same
// cats-at-rest code, so petting one works as in the den. Nothing about them is saved.
import { createDenCats } from '../dencats.js';
import { NO_DEN_CATS } from './walkconsts.js';
import { denResidents, colonyWear, denMoment } from '../colony.js';
import { placedKits } from '../clanroles.js';
import { strayBreed } from '../straynames.js';
import { CATALOG } from '../progression.js';
import { attachDenWishes } from '../world/denwishdraw.js'; // the wishes' keepsakes, bubbles and feast (a lazy chunk with the den)

/** @typedef {{ hideaway?: (state: import('../types/gameplay.js').SaveState, catalog: typeof CATALOG) => Parameters<typeof createDenCats>[1] | null | undefined, colliders: { x: number, z: number, r: number }[], boxes?: { x: number, z: number }[] }} HomeArea */
/** The walk's den cats: the Garden's hideaway, the den's colony, or the inert stand-in. */
/** @param {import('three').Scene} scene @param {HomeArea} areaData @param {import('../types/gameplay.js').SaveState} state @param {boolean} reducedMotion @param {boolean} isDen */
export function createHomeCats(scene, areaData, state, reducedMotion, isDen) {
  const hideaway = areaData.hideaway?.(state, CATALOG);
  if (hideaway) return createDenCats(scene, hideaway, { reducedMotion, obstacles: areaData.colliders });
  if (!isDen || !state.colony) return NO_DEN_CATS;
  return attachDenWishes(createDenCats(scene, denResidents(state.colony).map(({ cat: c, home }) => ({
    name: c.name,
    breed: strayBreed(c.name),
    wear: colonyWear(c.wear, CATALOG.accessories),
    home: { x: home.x, z: home.z },
    moment: denMoment(c.name, new Date().toISOString().slice(0, 10)),
  })), {
    reducedMotion,
    // A queen's little ones sit beside her: derived from the same residents and the colony's cats (a fed one is a
    // colony cat, so it drops out), nothing stored and no den slot of their own.
    kits: placedKits(denResidents(state.colony), state.colony.cats),
    // Keep cats off the den's fixed props and the furniture the player placed: areaData.colliders already holds both
    // (fixtures plus placed pieces); boxes are the cardboard box, the paper bag and any placed box, which have no collider.
    obstacles: [
      ...areaData.colliders.map((c) => ({ x: c.x, z: c.z, r: c.r })),
      ...(areaData.boxes ?? []).map((bx) => ({ x: bx.x, z: bx.z, r: 0.5 })),
    ],
  }), scene, state, reducedMotion);
}
