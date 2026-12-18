// Sunset Savanna's lazy stages. Slice 1 (layout) has no stage yet; animals (slice 2) and story (slice 3) land in stages.
// The base chunk (savanna.js) holds the landing (sky, ground, structures); a stage chunk fills ST when it loads.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const SAVANNA_STAGE_MODULES = /** @type {readonly string[]} */ (Object.freeze([]));

/** Loads the stages; for slice 1 this is a no-op since there are no stages yet. */
export function loadSavannaStages() {
  return Promise.resolve(ST);
}
