// PLACE JOBS: the mother and her little one, as the place files see it (the code is cuddlelive.js, in the finish scene's chunk: stay.js).
/** @typedef {Pick<typeof import('./cuddlelive.js'), 'reunion' | 'cuddle'>} Kit */
let kit = /** @type {Kit} */ (/** @type {unknown} */ ({}));
export const useCuddle = (/** @type {Kit} */ k) => { kit = k; };
export const reunion = (/** @type {Parameters<Kit['reunion']>} */ ...a) => kit.reunion(...a);
export const cuddle = (/** @type {Parameters<Kit['cuddle']>} */ ...a) => kit.cuddle(...a);
