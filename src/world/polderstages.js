// Tulip Polder's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (polder.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   polderb: the drawn pieces of the place
//   polderc: the nature kit's ground animals (the hares and the otter), read by polderwild.js
// A slot with nothing in it answers null, so a later milestone never edits polder.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./polderstagec.js').AnimalKit, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const POLDER_STAGE_MODULES = Object.freeze(['src/world/polderstageb.js', 'src/world/polderstagec.js', 'src/world/polderstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadPolderStages() {
  loading ??= Promise.all([import('./polderstageb.js'), import('./polderstagec.js'), import('./polderstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
