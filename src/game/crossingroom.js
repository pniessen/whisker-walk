// The room side of a crossing (split out of crossing.js::createCrossing, a pure move): the host's ask and its
// settling, a guest's answer and its watch on the host, and the roster helpers they share. createCrossingRoom
// takes the closure state the crossing card owns (session store, overlay, hud, clock) and returns the pieces.

import { decideWalkOn, decideWalkOnAsk, decideWalkOnHave, gateMomentHtml, nextRoomSeed, decideHostThere } from '../gatecross.js';
import { safeRemoteName } from '../net.js';
import { targetName, lower } from '../bordercross.js';
import { phrase } from '../clanphrases.js';
import { AREA_LOAD_TIMEOUT_MS } from './areaload.js';

export const CROSS_RESEND_MS = 150;
// How long a room's host waits for every friend to have the place: a little
// longer than one place load may take.
export const WALK_ON_WAIT_MS = AREA_LOAD_TIMEOUT_MS + 1000;
// A guest takes an ask heard again this soon for the host's resend.
const ASK_SAME_MS = 1000;
// The most answers the host keeps for one ask (each friend sends two).
const MAX_HAVES = 32;

/** @param {Parameters<typeof import('./crossing.js').createCrossing>[0]} opts */ export function createCrossingRoom({
  sessionStore, overlay, hud, setTimeout, now, catalog, getEdition, getRoster, getRoomNet, ensureArea, isOnline,
  walkOn, teleLook, goOn, restoreCard,
}) {
  // Who is in the room, and so who its host is, comes from the room's
  // roster (live presence), never from the walk's drawn cats: remotecats.js
  // drops a cat after 5 s without a state, and a paused device, or one
  // reading a card, sends none. Names may come from either.
  const rosterOf = () => { const r = getRoster(); return Array.isArray(r) ? r : []; };
  const roomIdsOf = (/** @type {import('../types/gamenet.js').CrossSession} */ s) => rosterOf().map((m) => m?.playerId).filter((id) => id !== s.playerId);
  const remotesOf = (/** @type {import('../types/gamenet.js').CrossSession} */ s) => (Array.isArray(s.remotes?.list) ? s.remotes.list : []);
  // A hidden visitor (ruling R17: "Hide this visitor") is in the roster but
  // never named: she is "A friend" in every line, and left out of who came.
  const hiddenIn = (/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {string} */ id) => !!s.isBlocked?.(id);
  const petNameOf = (/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {string} */ id) => (hiddenIn(s, id) ? 'A friend'
    : remotesOf(s).find((r) => r.playerId === id)?.petName
      ?? safeRemoteName(rosterOf().find((m) => m?.playerId === id)?.petName, 'A friend'));
  // A net handler this walk-on path adds: freeWalk takes it off with the
  // walk's own (session.netOffs); the caller may take it off sooner.
  function keepOff(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {(() => void) | undefined} */ off) {
    if (typeof off !== 'function') return () => {};
    if (Array.isArray(s.netOffs)) s.netOffs.push(off);
    return off;
  }
  // The place's load, started now; a loader that throws is a failed load.
  function ensure(/** @type {string} */ id) {
    try { return Promise.resolve(ensureArea(id)); } catch (err) { return Promise.reject(err); }
  }
  const notReadyLine = () => phrase(isOnline() ? 'start.notReady' : 'start.notReadyOffline');

  // The host's yes in a room that walks on: the moment, the ask (twice), and
  // its own place; settle decides as the answers come in.
  function askRoom(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {import('../types/gamenet.js').CrossState} */ c) {
    const room = { haves: [], ready: false, failed: false, done: false, off: () => {} };
    c.room = room;
    overlay.innerHTML = gateMomentHtml({ name: c.name });
    // A friend who leaves the room mid-wait is not waited for: the roster
    // changing decides again at once (net.onRoster also replays it now).
    room.off = keepOff(s, /** @type {import('../types/gamenet.js').CrossNet} */ (s.net).onRoster?.(() => settle(s, c)));
    const ask = { v: 1, id: s.playerId, type: 'walk-on-ask', from: s.areaId, via: c.via };
    /** @type {import('../types/gamenet.js').CrossNet} */ (s.net).sendEvent(ask);
    setTimeout(() => {
      if (sessionStore.isCurrent(s) && s.crossing === c && !room.done) /** @type {import('../types/gamenet.js').CrossNet} */ (s.net).sendEvent(ask);
    }, CROSS_RESEND_MS);
    setTimeout(() => settle(s, c, { timedOut: true }), WALK_ON_WAIT_MS);
    ensure(c.to)
      .then(() => { room.ready = true; }, () => { room.failed = true; })
      .then(() => settle(s, c));
  }

  function settle(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {import('../types/gamenet.js').CrossState} */ c, /** @type {{ timedOut?: boolean }} */ { timedOut = false } = {}) {
    const room = c.room;
    if (!room) return;
    if (room.done || !sessionStore.isCurrent(s) || s.crossing !== c) { room.off(); return; }
    if (room.failed) { stayHere(s, room, notReadyLine()); return; }
    const d = decideWalkOnHave(room.haves, {
      areaId: s.areaId, via: c.via, selfId: s.playerId, remoteIds: roomIdsOf(s), catalog, ready: room.ready, tele: teleLook(),
    });
    if (d.kind === 'no') { stayHere(s, room, phrase('gate.friendNotReady', petNameOf(s, /** @type {string} */ (d.id)))); return; }
    if (d.kind === 'wait') {
      if (!timedOut) return;
      stayHere(s, room, room.ready ? phrase('gate.friendNotReady', petNameOf(s, /** @type {string} */ (d.waiting[0]))) : notReadyLine());
      return;
    }
    // Every device has the place: tell the room (twice), then walk on at
    // once; the room is kept, so there is nothing to wait for. The resend
    // goes only into the room it was made in.
    room.done = true;
    room.off();
    const net = /** @type {import('../types/gamenet.js').CrossNet} */ (s.net);
    const ev = { v: 1, id: s.playerId, type: 'walk-on', from: s.areaId, via: c.via, seed: nextRoomSeed(/** @type {number} */ (s.roomSeed), c.via) };
    net.sendEvent(ev);
    setTimeout(() => { if (getRoomNet() === net) net.sendEvent(ev); }, CROSS_RESEND_MS);
    goOn(s, c);
  }

  // Nobody moves: the pause card comes back with one line.
  function stayHere(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {import('../types/gamenet.js').CrossRoom} */ room, /** @type {string} */ line) {
    room.done = true;
    room.off();
    restoreCard(s, line);
    hud.toast(line);
  }

  // A friend's answer reached the host.
  function onWalkOnHave(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    const c = s?.crossing;
    if (!c || !c.room || c.room.done || c.room.haves.length >= MAX_HAVES) return;
    c.room.haves.push(ev);
    settle(s, c);
  }

  // The host's ask reached a guest: fetch the place and answer, twice. The
  // host's resend, heard while the answer is on its way (or just after), is
  // the same ask; a later one (she tried again) is answered afresh. Her own
  // load failing gives her its own line too.
  function onWalkOnAsk(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    // A walk-on of her own under way would refuse the host's: no answer.
    if (!s || !s.net || s.walkingOn) return;
    const d = decideWalkOnAsk(ev, { areaId: s.areaId, selfId: s.playerId, remoteIds: roomIdsOf(s), catalog, tele: teleLook() });
    if (!d) return;
    const last = s.walkOnAnswer;
    if (last && last.via === d.via && (last.pending || now() - last.at < ASK_SAME_MS)) return;
    const answer = { via: d.via, at: now(), pending: true };
    s.walkOnAnswer = answer;
    // A new ask is the one she follows now: the last one's watch comes off.
    s.walkOnWatch?.();
    s.walkOnWatch = null;
    const net = /** @type {import('../types/gamenet.js').CrossNet} */ (s.net);
    // A way or place this build does not have (the host is on a newer
    // build): no at once, so the host does not wait the whole while.
    const loaded = d.to === null ? Promise.reject(new Error('not in this build')) : ensure(d.to);
    loaded
      .then(() => true, () => false)
      .then((ok) => {
        answer.pending = false;
        if (!sessionStore.isCurrent(s)) return;
        if (!ok && d.to !== null) hud.toast(notReadyLine());
        const have = { v: 1, id: s.playerId, type: 'walk-on-have', via: d.via, ok };
        net.sendEvent(have);
        setTimeout(() => { if (sessionStore.isCurrent(s)) net.sendEvent(have); }, CROSS_RESEND_MS);
        if (ok) watchHost(s, net, answer, { via: d.via, to: /** @type {string} */ (d.to), hostId: ev.id });
      });
  }

  // Ruling R15: having said yes, a guest also follows the host when a state
  // from the host (by the roster) shows it in the place, so both walk-on
  // copies lost do not split the room. Ruling R18: the watch lasts until her
  // walk ends (freeWalk takes it off with the walk's handlers; the host
  // sends no state until it plays there, and may sit on that walk's Ready?
  // card a long while), and it is for the via she was last asked about: a
  // new ask takes it off (onWalkOnAsk), so she never follows an older way.
  function watchHost(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {import('../types/gamenet.js').CrossNet} */ net, /** @type {import('../types/gamenet.js').WalkOnAnswer} */ answer, /** @type {{ via: string, to: string, hostId: string }} */ { via, to, hostId }) {
    if (s.walkOnAnswer !== answer) return; // a newer ask came meanwhile
    let off = () => {};
    off = keepOff(s, net.onState?.((/** @type {import('../types/net.js').StateMsg} */ state) => {
      if (!sessionStore.isCurrent(s) || s.crossLed) { off(); return; }
      if (!decideHostThere(state, { hostId, to, selfId: s.playerId, remoteIds: roomIdsOf(s) })) return;
      off();
      follow(s, { via, to, hostId });
    }));
    s.walkOnWatch = off;
  }

  // A guest walks on behind the host: once a walk, as a guest (nothing is
  // ever spent for her), into the same next room seed (walk.js derives it).
  function follow(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {{ via: string, to: string, hostId: string }} */ { via, to, hostId }) {
    if (s.crossLed) return;
    s.crossLed = true;
    const name = petNameOf(s, hostId);
    hud.toast(phrase('cross.leading', name, lower(targetName(to, getEdition(), catalog))));
    walkOn({ via, ledBy: name, guest: true }).then((/** @type {string} */ answer) => {
      // Her place could not come: she is still in this walk, and the host's
      // resend may lead her on.
      if (answer === 'failed' && sessionStore.isCurrent(s)) s.crossLed = false;
    });
  }

  // The host's walk-on reached a guest: follow it.
  function onRemoteWalkOn(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/net.js').EventMsg | null | undefined} */ ev) {
    if (!s || !ev || s.crossLed) return;
    const d = decideWalkOn(ev, {
      areaId: s.areaId, selfId: s.playerId, remoteIds: roomIdsOf(s), catalog, roomSeed: s.roomSeed, tele: teleLook(),
    });
    if (!d) return;
    follow(s, { via: d.via, to: d.to, hostId: ev.id });
  }

  return { rosterOf, roomIdsOf, hiddenIn, petNameOf, askRoom, onWalkOnHave, onWalkOnAsk, onRemoteWalkOn };
}
