// Greece's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (silverleaf.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   silverleafb: the drawn pieces of the place
//   silverleafc: the nature kit's ground animals (the tortoise, the lizard and the crab), read by silverleaflife.js
// A slot with nothing in it answers null, so a later milestone never edits silverleaf.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./silverleafstagec.js').AnimalKit }} */ ({});

export const SILVERLEAF_STAGE_MODULES = Object.freeze(['src/world/silverleafstageb.js', 'src/world/silverleafstagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadSilverleafStages() {
  loading ??= Promise.all([import('./silverleafstageb.js'), import('./silverleafstagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
