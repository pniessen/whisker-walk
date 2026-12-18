// walkOn (lifted out of walk.js's createWalkLifecycle): the one way through a gate or a border post.
import { CATALOG } from '../progression.js';
import { GATE_MOMENT_MS, gateMomentHtml, nextRoomSeed, viaPlan, walkOnMove } from '../gatecross.js';
import { crumb, note } from '../diagnostics.js';
import { endById } from '../gateways.js';
import { pauseCardFor } from './walkcards.js';
import { pauseSoundOf } from './pausebits.js';
import { phrase } from '../clanphrases.js';
import { placeName } from '../edition.js';
import { postArrival, postById } from '../borderposts.js';
import { tele } from '../telehook.js';
import { prefersReducedMotion } from '../reducedmotion.js';


export function createWalkOn(c) {
  const { sessionStore, reloadPage, overlay, getHomebase, homeToast, isOnline, onWalkedOn, progression, settings, onWalkEnded, arrivalLines, bankWalk, freeWalk, jobs, counters, startWalk, areas, releaseControl, getIsTouch, hud } = c;
  // The next walk of a walk-on could not be built (a throw in startWalk at
  // the moment's end): "Off to ..." must not stay up with no way on. As a
  // start whose place did not come, she goes home with the gentle line (the
  // walk just left is already banked, so the save still goes up); a walk
  // left half-built starts the page fresh, as a walk picked up again does
  // (walkresume.js pickUpWalk).
  function cannotStart(/** @type {unknown} */ err) {
    note('walk', err);
    console.warn('Whisker Walk: the walk-on could not start the next walk', err);
    if (sessionStore.get()) { reloadPage(); return; }
    overlay.innerHTML = '';
    overlay.classList.add('hidden');
    try { getHomebase()?.show?.(); } catch (homeErr) { note('walk', homeErr); }
    homeToast(phrase(isOnline() ? 'start.notReady' : 'start.notReadyOffline'));
    onWalkedOn([]);
  }

  // walkOn({ via, ledBy, guest }) -> Promise of 'walked' | 'refused' |
  // 'failed' | 'dropped'. THE one way through a gate (world map step 3) or a
  // border post (Task 10): the walk is banked quietly (no summary), a short
  // "Off to the Farm!" moment shows, and the next walk starts by itself just
  // inside the twin gate or post, or at the spawn for a post with no twin.
  //   - 'refused': no walk, a gate or post this walk does not have (`via`
  //     names a gate end or a post of this walk's place; her own post in
  //     Clan Edition only, a guest's in either), or a walk-on already under way.
  //   - The next place already here (the usual case: it is prefetched as she
  //     nears the gate): banked, freed and the moment up before this returns,
  //     so there is no session right after the call; 'walked'.
  //   - Not here: the walk stays live and paused, the moment shows over it,
  //     and session.walkingOn turns a second walkOn away while the place
  //     comes. When it comes (and the walk is still this one) the walk is
  //     banked and freed, 'walked'; the moment's GATE_MOMENT_MS count from
  //     when it first showed. When it does not, the pause card comes back
  //     with one line (hud.toast: she is still in her walk), nothing is banked
  //     and the page never reloads mid-walk, 'failed'; an online failure for a
  //     place this build has counts toward startWalkWhenReady's fresh start,
  //     on her own solo walk-on only (R14).
  //     A walk that ended (or changed) while it came: 'dropped'.
  // The moment's end starts the next walk with startWalk itself (its place is
  // here), only if no walk has started meanwhile, in the room's next seed
  // when it was a room walk (nextRoomSeed: the same on every device, drawing
  // nothing). A place she owns becomes her place, a free open one is taken
  // (price 0, solo only), and anything else is walked this once
  // (gatecross.js walkOnMove: a walk-on never buys).
  /** @param {{ via?: string, ledBy?: string | null, guest?: boolean, hopPlan?: { from: string, to: string, arrive?: { x: number, z: number, yaw: number }, name?: string } | null }} [opts] */
  function walkOn({ via, ledBy = null, guest = false, hopPlan = null } = {}) { // hopPlan: a flap's own plan (world/denflap.js DEN_HOP, world/garden.js GARDEN_HOP)
    const s = sessionStore.get();
    // A teleport gate (?gates=1, src/teleport.js) is planned by its own table; the map's gates and posts by the map's.
    const tp = typeof via === 'string' && tele.kit ? tele.kit.walkOn(via, progression.state, prefersReducedMotion(settings)) : null;
    const plan = hopPlan ?? tp?.plan ?? (typeof via === 'string' ? viaPlan(via) : null);
    if (!s || s.walkingOn || !plan || plan.from !== s.areaId) return Promise.resolve('refused');
    const post = postById(via);
    const { to, arrive } = plan;
    const twin = tp ? tp.twin : post ? postArrival(/** @type {string} */ (via)) : (endById(/** @type {string} */ (via))?.end.twin ?? null);
    const keepRoom = !!s.net;
    const roomSeed = keepRoom ? nextRoomSeed(s.roomSeed, /** @type {string} */ (via)) : undefined;
    const duskMode = s.duskMode;
    // A teleport gate's moment is the swirl (1.2 s; a 0.4 s fade under reduced motion), else "Off to ...!" (1.2 s).
    const momentHtml = tp ? tp.html : gateMomentHtml({ name: hopPlan?.name ?? placeName(to, progression.state.edition, CATALOG), ledBy });
    const momentMs = tp ? tp.ms : GATE_MOMENT_MS;
    const shownAt = Date.now();
    const showMoment = () => {
      overlay.innerHTML = momentHtml;
      overlay.classList.remove('hidden');
    };
    const go = () => {
      onWalkEnded();
      const lines = arrivalLines(bankWalk(s));
      if (tp?.suitLine) lines.push(tp.suitLine);
      if (tp?.line) lines.push(tp.line);
      crumb(`gate:${to}`);
      const move = walkOnMove(progression.state, CATALOG, to, { guest });
      if (move === 'set') progression.setArea(to);
      else if (move === 'take' && progression.buy('areas', to)) progression.setArea(to);
      freeWalk(s, { keepRoom });
      showMoment(); const jobsW = jobs.loadWithin(to, roomSeed !== undefined); // the destination's place-jobs chunk comes during the moment (at most 4 s)
      const startsAtMoment = counters.walksStarted;
      const launch = () => {
        if (sessionStore.get() || counters.walksStarted !== startsAtMoment) return;
        try {
          startWalk({ duskMode, roomSeed, areaOverride: progression.state.area === to ? undefined : to, arrive, suitUp: !!tp?.montage, cameFrom: post || !twin ? null : plan.from });
        } catch (err) {
          cannotStart(err);
          return;
        }
        counters.failures = 0;
        const next = sessionStore.get();
        if (next) next.arrivedVia = twin;
        tp?.opened(progression); // the swirl opens on the arrival (a tunnel's crawl writes its find)
        // A touch walk has begun at once (its engage toasted its start
        // lines): the lines are toasted now. A desktop walk waits on its
        // Ready? card, which covers toasts, so they wait with its start
        // lines for the first engage (main.js takeStartLines).
        if (next && !next.started && lines.length) {
          next.startLines = [...(Array.isArray(next.startLines) ? next.startLines : []), ...lines];
          onWalkedOn([]);
        } else onWalkedOn(lines);
      }; setTimeout(() => (jobsW ? jobsW.then(launch) : launch()), Math.max(0, momentMs - (Date.now() - shownAt)));
    };
    if (areas.loaded(to) && (!tp || tp.kitReady())) {
      go();
      return Promise.resolve('walked');
    }
    s.walkingOn = true;
    showMoment();
    // The place is slow: the swirl keeps turning and the line says so.
    if (tp) setTimeout(() => { if (sessionStore.isCurrent(s) && s.walkingOn) tp.slow(overlay); }, tp.slowMs);
    releaseControl();
    // The suit kit comes with the place; if it will not come she still goes, in her own clothes (no fail state).
    return Promise.all([areas.ensure(to), tp ? tp.loadKit() : null]).then(
      () => {
        if (!sessionStore.isCurrent(s) || !s.walkingOn) return 'dropped';
        s.walkingOn = false;
        go();
        return 'walked';
      },
      (err) => {
        note('area', err);
        if (!sessionStore.isCurrent(s) || !s.walkingOn) return 'dropped';
        s.walkingOn = false;
        const online = isOnline();
        // Ruling R14: only her own solo walk-on counts toward a fresh start
        // (as F6: a start heard from the room never counts), never a guest's
        // and never in a room.
        if (online && err?.kind !== 'unknown' && !guest && !s.net) counters.failures += 1;
        // Back in her walk: the pause card. The crossing card's state is
        // crossing.js's own, cleared there on this answer.
        const line = phrase(online ? 'start.notReady' : 'start.notReadyOffline');
        overlay.innerHTML = pauseCardFor(s, getIsTouch(), pauseSoundOf(settings), line);
        overlay.classList.remove('hidden');
        hud.toast(line);
        return 'failed';
      },
    );
  }

  return { walkOn };
}
