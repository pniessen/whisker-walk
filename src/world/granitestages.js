// Granite Valley's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (granite.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   graniteb: the drawn pieces of the place
//   granitelife: the walk's life (slice 2: the cast, the gags, the float, the mist and the glow)
// A slot with nothing in it answers null, so a later milestone never edits granite.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, life?: import('../types/stages.js').StageSlot }} */ ({});

export const GRANITE_STAGE_MODULES = Object.freeze(['src/world/granitestageb.js', 'src/world/granitestagelife.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadGraniteStages() {
  loading ??= Promise.all([import('./granitestageb.js'), import('./granitestagelife.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
