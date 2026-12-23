// Copy a world's life object and add to it, keeping its getters live (a plain spread would freeze `get gateDown()` at its first value).
/** @template {object} A @template {object} B @param {A} life @param {B} over @returns {A & B} */
export function copyLife(life, over) {
  const out = {};
  Object.defineProperties(out, Object.getOwnPropertyDescriptors(life));
  Object.defineProperties(out, Object.getOwnPropertyDescriptors(over));
  return /** @type {A & B} */ (out);
}
