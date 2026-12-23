// Castle Hill's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (castlehill.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   castlehillb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits castlehill.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const CASTLEHILL_STAGE_MODULES = Object.freeze(['src/world/castlehillstageb.js', 'src/world/castlehillstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadCastlehillStages() {
  loading ??= Promise.all([import('./castlehillstageb.js'), import('./castlehillstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
