// Fjord Harbour's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (fjord.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   fjordb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits fjord.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./fjordstagec.js').AnimalKit }} */ ({});

export const FJORD_STAGE_MODULES = Object.freeze(['src/world/fjordstageb.js', 'src/world/fjordstagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages together; the same promise every time. */
export function loadFjordStages() {
  loading ??= Promise.all([import('./fjordstageb.js'), import('./fjordstagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
