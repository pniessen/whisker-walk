// Australia's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (wattle.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   wattleb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits wattle.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const WATTLE_STAGE_MODULES = Object.freeze(['src/world/wattlestageb.js', 'src/world/wattlestagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadWattleStages() {
  loading ??= Promise.all([import('./wattlestageb.js'), import('./wattlestagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
