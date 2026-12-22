// The Lighthouse Point's one lazy stage (the Crystal Cave's way, src/world/crystalstages.js). The base chunk (lighthouse.js: the headland, the tower and their drawing, and the life's beam and finds) holds the
// start; the story stage chunk fills ST when it loads, so it is always in before the life runs (the area loader awaits it with the base chunk, in parallel). No change of behaviour: the code moved, nothing else did.
//   lighthouseground: the nature kit's painted ground (lighthousegroundkit.js: sand, turf, stones and tufts)
//   lighthousestory: the headland's life side: the sound (lighthousesound.js), the weather as events (pass 6), the vistas (pass 7), the alive creatures and wonders (lighthousealive.js), the find looks and the keeper's cats
export const ST = /** @type {import('../types/stages.js').LighthouseStages} */ ({});

export const LIGHTHOUSE_STAGE_MODULES = Object.freeze(['src/world/lighthousestagestory.js', 'src/world/lighthousestageground.js', 'src/world/lighthousestageundergrowth.js']);
//   lighthouseundergrowth: the undergrowth pass's dune grass and sea holly drifts (the nature kit's code, its own small chunk): ST.undergrowth, read by lighthouse.js when it builds

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages; the same promise every time. */
export function loadLighthouseStages() {
  loading ??= Promise.all([loadLighthouseStoryStage(), loadLighthouseGroundStage(), loadLighthouseUndergrowthStage()]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}

/** The undergrowth stage alone (vitest loads it with lighthouse.js; the loader above loads it with the base chunk). */
export const loadLighthouseUndergrowthStage = () => import('./lighthousestageundergrowth.js');

/** The story stage alone (vitest loads it with lighthouselife.js; the loader above loads it with the base chunk); the same chunk either way. */
export const loadLighthouseStoryStage = () => import('./lighthousestagestory.js');
/** The painted ground's stage (lighthousestageground.js): the nature kit's code, a chunk of its own. */
export const loadLighthouseGroundStage = () => import('./lighthousestageground.js');
