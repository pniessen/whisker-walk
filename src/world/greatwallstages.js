// The Great Wall's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (greatwall.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   greatwallb: the drawn pieces of the place
//   greatwalllife: the walk's life (slice 2: the beacons, the lamps, the scroll, the magpie, the hares, the chimes and the wind)
// A slot with nothing in it answers null, so a later milestone never edits greatwall.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, life?: import('../types/stages.js').StageSlot, wild?: typeof import('./greatwallwild.js').addWild }} */ ({});

export const GREATWALL_STAGE_MODULES = Object.freeze(['src/world/greatwallstageb.js', 'src/world/greatwallstagelife.js', 'src/world/greatwallstagewild.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadGreatwallStages() {
  loading ??= Promise.all([import('./greatwallstageb.js'), import('./greatwallstagelife.js'), import('./greatwallstagewild.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
