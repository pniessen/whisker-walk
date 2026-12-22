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
import { balloonViewMode } from '../balloonviewflag.js';

/**
 * @typedef {{ doc?: Document, getSession: () => any, startWalkWhenReady: (o: { areaOverride: string, arrive: { x: number, z: number, yaw: number } }) => Promise<string>,
 *   endWalk: () => void, getPendingRoom: () => unknown, reduced: () => boolean, toast: (line: string) => void, engaged: () => boolean,
 *   pause?: () => void, wakeSound?: () => void, built?: Record<string, unknown>, land?: typeof landBalloon,
 *   camera?: import('three').PerspectiveCamera, getState?: () => any, view?: () => Promise<typeof import('./view/index.js') | null> }} Doors
 */

export function install(/** @type {Doors} */ d) {
  const doc = d.doc ?? document;
  const land = d.land ?? landBalloon;
  let busy = false;

  /** The system's setting counts as well as the game's. */
  const reduced = () => d.reduced() || !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  /** The balloon view (?balloonview=1, its own lazy chunk), or null: today's drawing (switched off, reduced motion, no chunk). */
  const viewOn = () => !!balloonViewMode() && !reduced();
  const view = () => (viewOn() ? (d.view ?? (() => import('./view/index.js')))().catch(() => null) : Promise.resolve(null));
  /** The view's shared options. @param {string} line */
  const seen = async (line) => { const v = await view(); return { doc, words: tourWords(), line, state: d.getState?.(), camera: d.camera, force: balloonViewMode() === 2, landmarks: await v?.loadLandmarks(), kit: await v?.loadKit() }; };

  async function travel(/** @type {import('./stops.js').Stop} */ stop) {
    if (busy || d.getSession() || d.getPendingRoom()) return;
    busy = true;
    try {
      d.wakeSound?.(); // inside the tap: iOS starts sound only there
      const words = tourWords();
      const v = viewOn() ? await view() : null; // (switched off: today's trip, unchanged)
      if (v) { // the cat looks out of the basket; the walk starts in the cloud. 'slow' or 'failed': nothing started, so today's drawing
        void AREA_LOADERS[/** @type {keyof typeof AREA_LOADERS} */ (stop.areaId)]?.().catch?.(() => {}); // (the world comes down while she drifts)
        const start = () => (d.getPendingRoom() ? Promise.resolve(null) : d.startWalkWhenReady({ areaOverride: stop.areaId, arrive: { ...stop.arrive } }).then((r) => (r === 'started' ? d.getSession() : null)));
        const r = await v.flyOut({ ...(await seen(words.flying)), stop, start, land: () => { const session = d.getSession(); if (session) land({ session, stop, words, doc, reduced: false, toast: d.toast, engaged: d.engaged, onHome: () => flyHome(stop), down: true }); } });
        if (r !== 'slow' && r !== 'failed') return;
      }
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
    const home = () => bus.emit('tour:finished', { stopId: stop.id, areaId: stop.areaId }); // the Postcard Album's seam
    const drawn = () => flight({ doc, words, line: words.homeward, reduced: reduced(), done: () => {
      busy = false;
      if (d.getSession() !== session) return; // the walk ended some other way
      d.endWalk();
      home();
    } });
    if (!viewOn()) { drawn(); return; }
    view().then(async (v) => {
      if (!v) { drawn(); return; }
      const r = await v.flyHome({ ...(await seen(words.homeward)), stop, session, current: () => d.getSession() === session, end: () => d.endWalk() });
      if (r === 'slow' || r === 'failed') { drawn(); return; } // (the walk untouched: today's drawing ends it)
      busy = false;
      if (r === 'home') home();
    }, () => drawn());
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
