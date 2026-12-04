// The Long Leap stories' saved state and the rules read off it (docs/superpowers/specs/2026-12-03-long-leap-stories-design.md,
// "Shared rules"). Start-up code, pure, no imports: progression.js, catmerge.js and the walk's start ask it.
//
//   state.lightstory = { pebble: 0 | 1 | 2 }   Pebble on Gull Rock (Lighthouse Point)
//   state.roofstory  = { magpie: 0 | 1 | 2 }   the magpie and the pigeons' bell (the Rooftops)
//
// 0 not started, 1 started (the want has been shown), 2 done. A step only moves forward, and two devices merge as the
// larger number. Both are additive: a save without them reads as 0, 0. The step within a walk is not saved.

/** The magpie story's prize (src/progression.js CATALOG, src/cat/foundneck.js): owned once roofstory.magpie is 2. */
export const STORY_CHARM = 'magpiecharm';

/** Which save key holds which story's number. */
const KEYS = Object.freeze({ pebble: 'lightstory', magpie: 'roofstory' });

const stepOf = (/** @type {unknown} */ v) => (v === 1 || v === 2 ? v : 0);

export const freshStories = () => ({ lightstory: { pebble: 0 }, roofstory: { magpie: 0 } });

/** The two records of an untrusted save, each cut to its one number. @param {any} v */
export const cleanStories = (v) => ({
  lightstory: { pebble: stepOf(v?.lightstory?.pebble) },
  roofstory: { magpie: stepOf(v?.roofstory?.magpie) },
});

/** A story's step in a save, 0 where there is none. @param {any} state @param {'pebble' | 'magpie'} which @returns {number} */
export const storyStep = (state, which) => stepOf(state?.[KEYS[which]]?.[which]);

/**
 * Moves a story forward in `state` (and gives the charm with the magpie story's end). False when nothing changed.
 * @param {any} state @param {string} which @param {number} step @returns {boolean}
 */
export function setStoryStep(state, which, step) {
  if (!Object.hasOwn(KEYS, which) || stepOf(step) <= storyStep(state, /** @type {'pebble' | 'magpie'} */ (which))) return false;
  state[KEYS[/** @type {'pebble' | 'magpie'} */ (which)]] = { [which]: step };
  const owned = state.unlocked?.accessories;
  if (which === 'magpie' && step === 2 && Array.isArray(owned) && !owned.includes(STORY_CHARM)) owned.push(STORY_CHARM);
  return true;
}

// Pebble's chapter comes on the first Lighthouse walk after the kitten job has been done twice, and stays until she is home.
/** @param {any} state */
export const pebbleDue = (state) => {
  const step = storyStep(state, 'pebble');
  return step === 1 || (step === 0 && (state?.journal?.lhjobkitten ?? 0) >= 2);
};

/** The bell is gone and not yet home. @param {any} state */
export const magpieStarted = (state) => storyStep(state, 'magpie') === 1;

// Story first (as src/jobs/jobflag.js STORY_DONE_STEP does for the story places): a solo walk at one of these two places
// has no place job until its story is told, because the story takes the same characters (Biscuit, the guide pigeon)
// and Pebble's chapter needs the kitten job, which a job walk keeps quiet.
/** @param {string} areaId @param {any} state */
export const leapStoryPending = (areaId, state) => (areaId === 'lighthouse' && storyStep(state, 'pebble') < 2)
  || (areaId === 'roofs' && storyStep(state, 'magpie') < 2);
