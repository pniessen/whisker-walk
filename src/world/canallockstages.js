// Canal Lock's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (canallock.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   canallockb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits canallock.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const CANALLOCK_STAGE_MODULES = Object.freeze(['src/world/canallockstageb.js', 'src/world/canallockstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadCanallockStages() {
  loading ??= Promise.all([import('./canallockstageb.js'), import('./canallockstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
