// Alpine Village's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (alpine.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   alpineb: the drawn pieces of the place
//   alpinec: the nature kit's ground animals (the marmots, the hare and their burrow), read by alpinelife.js
// A slot with nothing in it answers null, so a later milestone never edits alpine.js.
//   alpinelively: the lively plan and the shared lively kit (alpinestagelively.js)
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./alpinestagec.js').AnimalKit, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const ALPINE_STAGE_MODULES = Object.freeze(['src/world/alpinestageb.js', 'src/world/alpinestagec.js', 'src/world/alpinestagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages together; the same promise every time. */
export function loadAlpineStages() {
  loading ??= Promise.all([import('./alpinestageb.js'), import('./alpinestagec.js'), import('./alpinestagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
