// The loads of the couch chunk's lazy parts (rides, fights, finds), so a test can wait for them.
/** @type {Set<Promise<unknown>>} */
const loading = new Set();
/** @template T @param {Promise<T>} p @returns {Promise<T>} */
export function track(p) { loading.add(p); const d = () => { loading.delete(p); }; p.then(d, d); return p; }
export const settled = () => Promise.all([...loading]).then(() => {});
/** Modules a test has already imported, by name: `load` uses one at once instead of fetching it (the rigs press before a fetch could land). @type {Record<string, unknown>} */
export const warm = {};
/** Run `use` with the lazy module `name`: at once when warm, otherwise after `imp()` came. @template M @param {string} name @param {() => Promise<M>} imp @param {(m: M) => void} use */
export function load(name, imp, use) {
  const m = /** @type {M | undefined} */ (warm[name]);
  if (m) { use(m); return; }
  track(imp().then(use)).catch(() => {});
}
