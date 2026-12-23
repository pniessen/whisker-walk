// Marrakech Souk's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (souk.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   soukb: the drawn pieces of the place
//   souklively: the lively plan and the shared lively kit (soukstagelively.js)
// A slot with nothing in it answers null, so a later milestone never edits souk.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const SOUK_STAGE_MODULES = Object.freeze(['src/world/soukstageb.js', 'src/world/soukstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages together; the same promise every time. */
export function loadSoukStages() {
  loading ??= Promise.all([import('./soukstageb.js'), import('./soukstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
