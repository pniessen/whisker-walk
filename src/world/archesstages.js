// Arches's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (arches.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   archesb: the drawn pieces of the place
//   archesc: the nature kit's ground animals (the lizard, the jackrabbit, the fox), read by archesanimals.js
// A slot with nothing in it answers null, so a later milestone never edits arches.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./archesstagec.js').AnimalKit }} */ ({});

export const ARCHES_STAGE_MODULES = Object.freeze(['src/world/archesstageb.js', 'src/world/archesstagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadArchesStages() {
  loading ??= Promise.all([import('./archesstageb.js'), import('./archesstagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
