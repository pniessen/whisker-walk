// CASTLE HILL: THE BIG PLANTS. Three old oaks, built from the shared nature kit (natureplantwoody.js, docs/nature-kit/plants.md): a trunk that forks into limbs, each limb carrying a cluster of leaf with sky between. They stand on
// the places three of the meadow's old trees already stand (each with its collider from castlehillplan.js), nearly twice as tall as the plain drawn tree there, which stays underneath as the dark inside of the crown. One kit draw,
// no collider, no light, no random draw (hash01 of the place through the kit), the leaves sway on the kit's own clock (the walk's time, from the life's update); reduced motion holds the kit's still frame. LOW draws about half
// (the kit's tier rule, fewer lumps per crown), LITE none. Part of the lazy stage (castlehillstageb.js wraps the life slot with addBigPlants); nothing runs at start-up.
import * as P from './castlehillplan.js';
import { rockLevel } from './castlehillrock.js';
import { makeTreeCrown } from './natureplant.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** The oaks' size against the plain tree beneath: the crown nearly twice as tall and as wide, so the new leaf stands out over the old. */
const GROW = 1.9;
/** Which of the plan's meadow trees (by index in meadowTrees()) get an oak: one on the near east flank, one on the near west, one by the bank. */
const MEADOW_PICK = Object.freeze([8, 3, 0]);
const OAK_GREENS = Object.freeze([0x7a9f5a, 0x86ab62, 0x6f9455, 0x7fa35e]);
const TRUNK = 0x5e4630;

/** Where the oaks stand: meadow trees' own places (so each has its collider already), `scale` the plain tree's size times GROW. */
export function oakPlan() {
  const trees = P.meadowTrees();
  return MEADOW_PICK.filter((i) => trees[i]).map((i) => ({ x: trees[i].x, z: trees[i].z, y: 0, scale: Math.round(trees[i].s * GROW * 100) / 100 }));
}

/**
 * Adds the oaks to the life object (castlehilllife.js's, already wrapped by castlehillrock.js) by chaining update and dispose onto it and keeping every other member. LITE adds nothing.
 * @template {{ group: import('three').Object3D, update?: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void, dispose: () => void }} L
 */
export function addBigPlants(/** @type {L} */ life, /** @type {{ tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = rockLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const still = !!ctx?.reducedMotion;
  const oaks = makeTreeCrown({ tier: level, reducedMotion: still, kind: 'broadleaf', trunk: TRUNK, placements: oakPlan(), colours: [...OAK_GREENS], seed: 31 });
  oaks.object.name = 'castlehill:oaks';
  life.group.add(oaks.object);
  let clock = 0, done = false;
  return {
    ...life,
    oaks,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (still) return;
      clock += dt;
      oaks.update(clock, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(oaks.object);
      oaks.dispose();
    },
  };
}
