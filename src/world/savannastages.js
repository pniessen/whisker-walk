// Sunset Savanna's lazy stage (Hollow's way, src/world/hollowstages.js). The base chunk (savanna.js) holds the landing (sky, ground, structures); the stage chunk fills ST when it loads,
// so it is always in before build() runs (the area loader awaits them together). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   savannab: the herds (slice 2a: three species in three levels of detail, the drinkers at the hole, the butterflies over the tall grass)
// A slot with nothing in it answers undefined, so a later slice never edits savanna.js to add one (the story is slice 3).
//   savannac: the small wild animals (hyraxes, a frog; the nature kit), read by savannastageb.js
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./savannastagec.js').WildKit }} */ ({});

export const SAVANNA_STAGE_MODULES = /** @type {readonly string[]} */ (Object.freeze(['src/world/savannastageb.js', 'src/world/savannastagec.js']));

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadSavannaStages() {
  loading ??= Promise.all([import('./savannastageb.js'), import('./savannastagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
