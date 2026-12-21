// Juniper's tour balloon (?tour=1; src/tourflag.js). A lazy chunk, installed once at start-up with the walk's own doors: it marks
// the 2-D world map, opens the stop card, flies the trip, lands the balloon in the stop's walk and flies the cat home. Nothing here
// writes the save: a stop is walked as a place visited this once (areaOverride), as a dev-switch world is.
import { tourSeam } from '../tourflag.js';
import { bus } from '../events.js';
import { AREA_LOADERS } from '../world/areas.js';
import { openStops, STOPS } from './stops.js';
import { tourWords } from './words.js';
import { openCard, flight, markMap } from './ui.js';
import { openAtlas } from './atlas.js';
import { landBalloon } from './land.js';

/**
 * @typedef {{ doc?: Document, getSession: () => any, startWalkWhenReady: (o: { areaOverride: string, arrive: { x: number, z: number, yaw: number } }) => Promise<string>,
 *   endWalk: () => void, getPendingRoom: () => unknown, reduced: () => boolean, toast: (line: string) => void, engaged: () => boolean,
 *   pause?: () => void, wakeSound?: () => void, built?: Record<string, unknown>, land?: typeof landBalloon }} Doors
 */

export function install(/** @type {Doors} */ d) {
  const doc = d.doc ?? document;
  const land = d.land ?? landBalloon;
  let busy = false;

  /** The system's setting counts as well as the game's. */
  const reduced = () => d.reduced() || !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  async function travel(/** @type {import('./stops.js').Stop} */ stop) {
    if (busy || d.getSession() || d.getPendingRoom()) return;
    busy = true;
    try {
      d.wakeSound?.(); // inside the tap: iOS starts sound only there
      const words = tourWords();
      await new Promise((done) => flight({ doc, words, line: words.flying, reduced: reduced(), done: () => done(null) }));
      if (d.getPendingRoom()) return;
      if (await d.startWalkWhenReady({ areaOverride: stop.areaId, arrive: { ...stop.arrive } }) !== 'started') return;
      const session = d.getSession();
      if (session) land({ session, stop, words, doc, reduced: reduced(), toast: d.toast, engaged: d.engaged, onHome: () => flyHome(stop) });
    } finally { busy = false; }
  }

  function flyHome(/** @type {import('./stops.js').Stop} */ stop) {
    const session = d.getSession();
    if (busy || !session) return;
    busy = true;
    d.pause?.();
    const words = tourWords();
    flight({ doc, words, line: words.homeward, reduced: reduced(), done: () => {
      busy = false;
      if (d.getSession() !== session) return; // the walk ended some other way
      d.endWalk();
      bus.emit('tour:finished', { stopId: stop.id, areaId: stop.areaId }); // the Postcard Album's seam
    } });
  }

  function open() {
    if (busy || d.getSession()) return;
    tourSeam.close?.();
    const available = openStops(d.built ?? AREA_LOADERS);
    // Use atlas page instead of card for the World Tour
    openAtlas({ doc, words: tourWords(), stops: available, onPick: (stop) => { travel(stop); } });
  }
  tourSeam.open = open;

  // The 2-D map is drawn again on every change of the home screen: mark each new one.
  const home = doc.getElementById('homebase') ?? doc.body;
  const mark = () => { markMap(home, tourWords().balloon, open); };
  const Observer = doc.defaultView?.MutationObserver ?? globalThis.MutationObserver;
  const watch = Observer ? new Observer(mark) : null;
  watch?.observe(home, { childList: true, subtree: true });
  mark();

  return { open, travel, flyHome, dispose() { watch?.disconnect(); tourSeam.close?.(); tourSeam.open = null; } };
}
