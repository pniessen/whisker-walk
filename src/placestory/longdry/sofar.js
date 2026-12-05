// The "Story so far" card in the middle of a part: the running chapter says where she has got to (its soFar), and the card
// (../cards.js) shows that instead of how the part began. Lazy: the card and the chapters bring it.
let now = /** @type {(() => string[] | null) | null} */ (null);
export const tellSoFar = (/** @type {(() => string[] | null) | null | undefined} */ soFar) => { now = soFar ?? null; };
export const soFarNow = () => now?.() ?? null;
