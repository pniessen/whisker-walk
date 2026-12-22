// Istanbul Cats's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (kettlequay.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   kettlequayb: the drawn pieces of the place
//   kettlequayc: the birds and insects (the nature kit: kettlequaybirds.js)
// A slot with nothing in it answers null, so a later milestone never edits kettlequay.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: { createBirds: typeof import('./kettlequaybirds.js').createKettlequayBirds } }} */ ({});

export const KETTLEQUAY_STAGE_MODULES = Object.freeze(['src/world/kettlequaystageb.js', 'src/world/kettlequaystagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadKettlequayStages() {
  loading ??= Promise.all([import('./kettlequaystageb.js'), import('./kettlequaystagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
