// The door to the lazy stats screens (live.js): null until the chunk is here, then the module. `ready` runs once,
// when it arrives, so the owner can draw again. A fetch that fails is tried again at the next ask.
/** @type {typeof import('./live.js') | null} */
let mod = null;
let busy = false;

/** @param {() => void} ready @returns {typeof import('./live.js') | null} */
export function liveStats(ready) {
  if (!mod && !busy) {
    busy = true;
    import('./live.js').then((m) => { mod = m; busy = false; ready(); }, () => { busy = false; });
  }
  return mod;
}
