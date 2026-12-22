// Lake and Fen at Dusk's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (lakefen.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   lakefenb: the camp (fire, logs, tents, blanket line, lanterns), the moored canoe, and the fen's lanterns, snags, reeds and lily pads
//   lakefenc: the nature kit's ground animals (otters on the east shore, a toad by the jetty): out of stage b
// A slot with nothing in it answers null, so a later milestone never edits lakefen.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./lakefenstagec.js').AnimalKit }} */ ({});

export const LAKEFEN_STAGE_MODULES = Object.freeze(['src/world/lakefenstageb.js', 'src/world/lakefenstagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadLakefenStages() {
  loading ??= Promise.all([import('./lakefenstageb.js'), import('./lakefenstagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
