// The Shop screen's lazy door (src/ui/shopscreen.js): null until it has loaded, then the module; `ready` is called once
// when it arrives, so the dressing room can draw again. Like src/catstats/liveload.js.
/** @type {typeof import('./shopscreen.js') | null} */
let mod = null;
let busy = false;
/** @param {() => void} ready */
export function shopScreen(ready) {
  if (!mod && !busy) {
    busy = true;
    import('./shopscreen.js').then((m) => { mod = m; busy = false; ready(); }, () => { busy = false; });
  }
  return mod;
}
