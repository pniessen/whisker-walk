// The Secret Garden's lazy stage (the Lighthouse Point's way, src/world/lighthousestages.js). The base chunk (garden.js: the walls, the beds, the fountain and the life) holds the
// start; the undergrowth stage chunk fills ST when it loads, so it is always in before the life runs (the area loader awaits it with the base chunk, in parallel).
//   gardenundergrowth: the grass tufts in the drifts and the bluebells under the apple tree (the nature kit's code, gardenundergrowth.js): ST.undergrowth, read by garden.js when it builds
export const ST = /** @type {import('../types/stages.js').GardenStages} */ ({});

export const GARDEN_STAGE_MODULES = Object.freeze(['src/world/gardenstageundergrowth.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages; the same promise every time. */
export function loadGardenStages() {
  loading ??= Promise.all([loadGardenUndergrowthStage()]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}

/** The undergrowth stage alone (vitest loads it with garden.js; the loader above loads it with the base chunk). */
export const loadGardenUndergrowthStage = () => import('./gardenstageundergrowth.js');
