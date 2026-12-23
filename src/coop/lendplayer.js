// The walk's player, answering for cat two while cat two acts (src/coop/acts.js `as`). Places, stories and jobs hold on to the walk's one player and
// ask it for the cat's speed, height, water and so on. Both players come from the same createPlayer, so each has every field of the other: for as
// long as cat two is in the walk every field of the walk's player is a doorway, to its own value, or to cat two's while `isTwo()`.
/** @param {object} one the walk's player @param {object} two cat two's @param {() => boolean} isTwo @returns {() => void} puts the walk's player back as it was */
export function lendPlayer(one, two, isTwo) {
  const was = Object.getOwnPropertyDescriptors(one);
  const other = /** @type {Record<string, unknown>} */ (two);
  const kept = /** @type {Record<string, unknown>} */ ({});
  for (const [k, d] of Object.entries(was)) {
    if (!d.configurable || !(k in two)) continue;
    const plain = 'value' in d;
    if (plain) kept[k] = d.value;
    Object.defineProperty(one, k, {
      configurable: true, enumerable: d.enumerable,
      get: () => (isTwo() ? other[k] : plain ? kept[k] : d.get?.call(one)),
      set: (v) => { if (isTwo()) other[k] = v; else if (plain) kept[k] = v; else d.set?.call(one, v); },
    });
  }
  return () => { for (const [k, d] of Object.entries(was)) if (d.configurable && k in two) Object.defineProperty(one, k, k in kept ? { ...d, value: kept[k] } : d); };
}
