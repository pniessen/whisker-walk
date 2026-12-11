// PLACE JOBS: whoever was helped stays, as the place files see it. The code (staylive.js) is in the finish scene's own chunk (scenekit.js, fetched beside a place's
// recipes by places/registry.js), so that no place's download carries it; that chunk fills this in, as the walk fills tools.js.
/** @typedef {Pick<typeof import('./staylive.js'), 'stayWith' | 'shotView'>} Kit */
let kit = /** @type {Kit} */ (/** @type {unknown} */ ({}));
export const useStay = (/** @type {Kit} */ k) => { kit = k; };
export const stayWith = (/** @type {Parameters<Kit['stayWith']>} */ ...a) => kit.stayWith(...a);
export const shotView = (/** @type {Parameters<Kit['shotView']>} */ ...a) => kit.shotView(...a);
