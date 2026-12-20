// Andean Terraces's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (terraces.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   terracesb: the drawn pieces of the place (and the mist, slice 1)
//   terracesl: the life (slice 2: the llama family, the vizcacha, the condors, the sun-stone's shadow, the pool's wisps)
// A slot with nothing in it answers null, so a later milestone never edits terraces.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, life?: import('../types/stages.js').StageSlot }} */ ({});

export const TERRACES_STAGE_MODULES = Object.freeze(['src/world/terracesstageb.js', 'src/world/terracesstagelife.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadTerracesStages() {
  loading ??= Promise.all([import('./terracesstageb.js'), import('./terracesstagelife.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
