// startWalkWhenReady (lifted out of walk.js's createWalkLifecycle): the one door every walk start goes through.
import { crumb, note } from '../diagnostics.js';
import { phrase } from '../clanphrases.js';
import { withPlaceStory } from '../placestory/hook.js';


// startWalkWhenReady's two numbers (F6): how long a wait goes before the
// Explore button says "Getting ready…" (a quicker load never shows it), and
// how many failed loads, online, before the next Explore starts the
// page again fresh (a deploy that swapped the files underneath).
export const GETTING_READY_DELAY_MS = 150;
export const RELOAD_AFTER_FAILURES = 1;

export function createStartWhenReady(c) {
  const { progression, getPendingRoom, decor, jobs, areas, startWalk, counters, isOnline, reloadPage, audio, getHomebase, sessionStore, homeToast } = c;
  // F6: the one door every walk start goes through (Explore, the den, a room
  // start, a walk picked up again). A place already loaded starts in the same
  // tick, exactly as startWalk always did, and a throw from the build comes
  // straight out. Otherwise the place is fetched first and home stays up:
  //   - the sound context is made now, inside the tap (iOS lets it start only
  //     there), not after the wait;
  //   - a wait longer than GETTING_READY_DELAY_MS says "Getting ready…" on
  //     the Explore button (a quicker one never shows it);
  //   - a second start while one waits is ignored ('busy'): one load, one walk;
  //   - the place came: the walk starts, unless one has started some other
  //     way meanwhile, the room it belonged to has changed (a room start whose
  //     room went, or another took its place; a solo, den or Rooftops start
  //     made before she joined one: startWalk would put her solo world on the
  //     room's line), or her place changed while it came (Change place, a
  //     room's start) ('dropped');
  //   - it did not: she stays home with one gentle line ('failed'). Online,
  //     the first failure (RELOAD_AFTER_FAILURES; any walk that starts clears
  //     the count) makes the line say the game will start fresh, and the next
  //     Explore reloads the page: the browser remembers a failed import, so
  //     trying again cannot help while the page lives. A failure offline
  //     says the place needs the internet, never counts and never reloads;
  //     back online, one tap tries (and fails fast) before the line appears.
  //     Only her own tap for a place not
  //     here reloads: a place already here just starts, and a room start
  //     (heard from the room, no tap of hers) never reloads, never counts and
  //     never offers it: it stays home with the plain line. A place this build
  //     does not have at all (AreaLoadError 'unknown') never counts: a reload
  //     cannot bring it.
  // Nothing here draws a random number, so a walk that waited is the same
  // walk, draw for draw, as one whose place was already here.
  // Resolves to 'started' | 'busy' | 'failed' | 'dropped'; a build throw on the
  // waiting path rejects it.
  let waiting = /** @type {number | null} */ (null); // the token of the start now waiting, else null
  let waitTokens = 0;
  /** @param {{ duskMode?: boolean, areaOverride?: string, roomSeed?: number, birthday?: boolean, arrive?: { x: number, z: number, yaw: number } | null }} [opts] */
  function startWalkWhenReady(opts = {}) {
    const areaId = opts.areaOverride ?? progression.state.area; crumb(`load:${areaId}`); // (the reports time the place's load from here: docs/telemetry.md)
    const inRoom = opts.roomSeed !== undefined;
    // Every start belongs to the room it was made in, or to none: a room left
    // (and perhaps another joined), or one joined, during the wait drops it.
    const roomAtCall = getPendingRoom();
    if (waiting !== null) return Promise.resolve('busy');
    const decorP = withPlaceStory(areaId, inRoom, decor.load()), jobsP = jobs.load(areaId, inRoom);
    if (areas.loaded(areaId) && !decorP && !jobsP) {
      startWalk(opts);
      counters.failures = 0;
      return Promise.resolve('started');
    }
    if (!inRoom && counters.failures >= RELOAD_AFTER_FAILURES && isOnline()) {
      reloadPage();
      return Promise.resolve('failed');
    }
    audio?.getContext?.();
    const token = ++waitTokens;
    waiting = token;
    const timer = setTimeout(() => {
      if (waiting === token) getHomebase()?.setGettingReady?.(true);
    }, GETTING_READY_DELAY_MS);
    const done = () => {
      clearTimeout(timer);
      if (waiting === token) waiting = null;
      getHomebase()?.setGettingReady?.(false);
    };
    return Promise.all([areas.ensure(areaId), decorP && Promise.race([decorP, new Promise((r) => setTimeout(r, 4000))]), jobsP && Promise.race([jobsP, new Promise((r) => setTimeout(r, 4000))])]).then(
      () => {
        const stale = waiting !== token;
        done();
        if (stale || sessionStore.get() || getPendingRoom() !== roomAtCall || (inRoom && !roomAtCall)) return 'dropped';
        // startWalk reads her place again when there is no override: a place
        // changed during the wait would build somewhere other than what came.
        if ((opts.areaOverride ?? progression.state.area) !== areaId) return 'dropped';
        startWalk(opts);
        counters.failures = 0;
        return 'started';
      },
      (err) => {
        done();
        note('area', err);
        const online = isOnline();
        const counts = !inRoom && err?.kind !== 'unknown' && online;
        if (counts) counters.failures += 1;
        const reload = counts && counters.failures >= RELOAD_AFTER_FAILURES;
        homeToast(reload ? phrase('start.notReadyReload') : !online ? phrase('start.notReadyOffline') : phrase('start.notReady'));
        return 'failed';
      },
    );
  }
  return startWalkWhenReady;
}
