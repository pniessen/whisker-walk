// Aurora Ice Bay's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (aurora.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   aurorab: the drawn pieces of the place
//   aurorac: the slide ride (the belly pose, the gates, the hop on and off)
//   aurorad: the colony, Fizz, the seal pup and the lookout's northern-lights show (slice 3)
// A slot with nothing in it answers null, so a later milestone never edits aurora.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('../types/stages.js').StageSlot, d?: import('../types/stages.js').StageSlot }} */ ({});

export const AURORA_STAGE_MODULES = Object.freeze(['src/world/aurorastageb.js', 'src/world/aurorastagec.js', 'src/world/aurorastaged.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadAuroraStages() {
  loading ??= Promise.all([import('./aurorastageb.js'), import('./aurorastagec.js'), import('./aurorastaged.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
