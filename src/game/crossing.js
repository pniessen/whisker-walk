// The crossing card: a border post's or a gate's "Head to ...?" question.
// Opens over the pause overlay (the walk is paused like ⏸), and either walks
// her straight on (walk.js walkOn) or puts the pause card back. Pure wiring;
// the words live in bordercross.js and gatecross.js. In a room with a member
// on an older build a crossing still ends the walk: the host tells the room
// before it ends, and a guest follows the host's event (onRemote).
//
// World map step 3: a gate's card (askGate) and, since Task 10, a post's
// (ask) ask the same question, and one yes path serves both. A
// gate to a place she can open but has not yet asks first through the usual
// "Get it?" card (askGateBuy, buyYes): never spent by accident, and its yes
// opens the place and puts the gate's card up. The words live in gatecross.js.
// s.crossing is this module's: it sets it, and clears it on every answer,
// including a walk-on that walk.js refused or could not load.
//
// Task 9, a room walks on together, and both devices have the place before
// anyone moves. The host's yes shows the "Off to ..." moment, asks the room
// (walk-on-ask, sent twice) and fetches the place itself; each guest fetches
// it and answers (walk-on-have, sent twice). Once the host has the place and
// every friend still in the room has said yes, it sends walk-on (twice, the
// room's next seed) and walks on; the guests follow it (onRemoteWalkOn), so
// every device builds the same next walk. A no, its own failure, or no full
// answer within WALK_ON_WAIT_MS puts its pause card back with a line, and
// nobody moves. A room with a member on an older build (no walkOn in its
// room profile) crosses as at a border post: the walk ends, the room closes.

import { CATALOG } from '../progression.js';
import { carryLabel } from '../carry.js';
import { crossCardHtml, crossExtras, decideBorderCross, targetName, lower } from '../bordercross.js';
import {
  gateStatus, gateCardHtml, gateBuyHtml, gateMomentHtml, nextRoomSeed, roomWalksOn, WALK_ON, WALK_ON_MAP,
  decideWalkOn, decideWalkOnAsk, decideWalkOnHave, decideGateCross, decideHostThere,
} from '../gatecross.js';
import { safeRemoteName } from '../net.js';
import { AREA_LOAD_TIMEOUT_MS } from './areaload.js';
import { endById } from '../gateways.js';
import { tele as teleHook } from '../telehook.js';
import { deliberateTap } from '../ui/confirmcard.js';
import { phrase } from '../clanphrases.js';
import { placeName } from '../edition.js';
import { pauseCardFor } from './walk.js';

export const CROSS_RESEND_MS = 150;
export const CROSS_END_MS = 400;
export const LED_DELAY_MS = 1500;
// How long a room's host waits for every friend to have the place: a little
// longer than one place load may take.
export const WALK_ON_WAIT_MS = AREA_LOAD_TIMEOUT_MS + 1000;
// A guest takes an ask heard again this soon for the host's resend.
const ASK_SAME_MS = 1000;
// The most answers the host keeps for one ask (each friend sends two).
const MAX_HAVES = 32;

// swallowsCanvasClick(session) -> true while a room host's confirmed crossing
// is on its way out (the CROSS_END_MS "Off we go!" pause), and while a walk-on
// waits for its place (walk.js session.walkingOn: the "Off to ..." moment over
// a live, paused walk). main.js stops a game-canvas click then, so it cannot
// re-lock the pointer for a walk that is about to end.
export function swallowsCanvasClick(/** @type {Pick<import('../types/session.js').WalkSession, 'crossing' | 'walkingOn'> | null | undefined} */ s) {
  return !!s?.crossing?.going || !!s?.walkingOn;
}

/** @param {any} opts */ export function createCrossing({
  sessionStore, overlay, hud, releaseControl, resumeWalk, endWalk, getIsTouch, getEdition,
  getSound = () => null, catalog = CATALOG, setTimeout = globalThis.setTimeout,
  // F6: the place over the border is its own download. A yes (or the host's
  // lead) starts fetching it at once, so it is likely here by the time the
  // summary's Continue starts the walk there. main.js passes the area
  // loader's prefetch, which never throws.
  prefetchArea = () => {},
  // World map step 3: the one way through a gate (walk.js walkOn, a Promise of
  // 'walked' | 'refused' | 'failed' | 'dropped'), the save a gate opens a
  // place on, and the clock the "Get it?" card's delay reads.
  walkOn = () => Promise.resolve('refused'),
  progression = null,
  now = () => Date.now(),
  // Task 9: the pending room's roster (every member's room profile, her own
  // included) and its net, the one place load a room's walk-on waits for
  // (main.js passes the area loader's ensure), and whether the device is
  // online (which line a failed load says).
  getRoster = () => [],
  getRoomNet = () => null,
  ensureArea = () => Promise.resolve(),
  isOnline = () => globalThis.navigator?.onLine !== false,
}) {
  // The teleport gates' lookup for the room's decisions (null with the gates off or their code not loaded: a gate id
  // is then unknown here, and a guest answers no). A teleport gate's walk-on wants every member at WALK_ON.
  const teleLook = () => teleHook.kit?.roomLook ?? null;
  const needFor = (/** @type {string} */ via) => (teleLook()?.areaOf(via) ? WALK_ON : WALK_ON_MAP);

  // The pause card back; `note` is the line why nobody moved, carried on
  // the card (a toast would sit under it).
  function restoreCard(/** @type {import('../types/gamenet.js').CrossSession} */ s, note = /** @type {string | null} */ (null)) {
    overlay.innerHTML = pauseCardFor(s, getIsTouch(), getSound(), note);
    s.crossing = null;
  }

  // Who may open a card now: no card up, no fight, no walk-on waiting for its
  // place, and solo or a room's host (a guest reads the sign only).
  function mayAsk(/** @type {import('../types/gamenet.js').CrossSession} */ s) {
    if (s.crossing || s.fight || s.clanFight?.uiShowing || s.walkingOn) return false;
    return !(s.net && !s.net.isHost?.());
  }

  // Who "comes too": the drawn friends. A gate's crossing that ends the walk
  // (a room with an older build) is followed only by this build (an older
  // one's check wants a post), so that card lists the roster's members on
  // this build, never a hidden one.
  function togetherFor(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {{ kind: string, endsHere: boolean, via: string }} */ { kind, endsHere, via }) {
    if (!s.net) return (s.remotes?.list ?? []).filter((r) => r.local).map((r) => r.petName); // couch play: the second cat comes too
    if (kind === 'gate' && endsHere) {
      return rosterOf()
        .filter((m) => m && typeof m.walkOn === 'number' && m.walkOn >= needFor(via) && m.playerId !== s.playerId && !hiddenIn(s, m.playerId))
        .map((m) => petNameOf(s, m.playerId));
    }
    return (s.remotes?.list ?? []).map((r) => r.petName);
  }

  function extrasFor(/** @type {import('../types/gamenet.js').CrossSession} */ s, card = /** @type {any} */ ({})) {
    const held = s.carry?.mouth?.held;
    return crossExtras({
      raceRunning: s.race?.state === 'running',
      questActive: s.quest?.state === 'active',
      carried: held ? carryLabel(held.kind) : null,
      buddyName: /** @type {{ name?: string } | null | undefined} */ (s.clanBuddy)?.name ?? null,
      together: togetherFor(s, card),
    });
  }

  // Ruling R16: the card says what its yes will do, decided once, when it
  // goes up. In a room with a member on an older build (the roster cannot
  // walk on) the crossing ends the walk, as posts always did, and the card
  // says so ("Your trip ends here"); anywhere else she walks on. confirmGate
  // reads s.crossing.endsHere, never the roster again, so the card and what
  // happens always agree.
  function showCrossing(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {{ to: string, name: string, via: string, kind: 'gate' | 'post', card?: string | null }} */ { to, name, via, kind, card = null }) {
    const endsHere = !!s.net && !roomWalksOn(getRoster(), needFor(via));
    s.crossing = { to, name, via, kind, endsHere };
    overlay.innerHTML = card ?? (endsHere ? crossCardHtml : gateCardHtml)({ name, extras: extrasFor(s, { kind, endsHere, via }) });
    releaseControl();
  }

  // A border post she can go through now (Task 10): the gate's card and the
  // gate's yes. Asking starts fetching the place beyond, as at a gate.
  function ask(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/gamenet.js').CrossAsk | null | undefined} */ data) {
    if (!s || !data || !data.post || !data.status || data.status.kind !== 'go') return;
    if (!mayAsk(s)) return; // only a room's host crosses
    const { to, name } = data.status;
    prefetchArea(to);
    showCrossing(s, { to, name, via: data.post.id, kind: 'post' });
  }

  // A gate she can go through now: the crossing card, whose yes walks on.
  function askGate(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/gamenet.js').CrossAsk | null | undefined} */ data) {
    if (!s || !data || !data.end || data.status?.kind !== 'go') return;
    if (!mayAsk(s)) return;
    // A teleport gate stays shut for the host while any member is on an older build: nobody is split, nobody moves.
    if (s.net && teleLook()?.areaOf(data.end.id) && !roomWalksOn(getRoster(), WALK_ON)) { hud.toast(phrase('tele.older')); return; }
    const { to, name } = data.status;
    prefetchArea(to);
    // A teleport gate's question is its own card (src/teleui.js).
    showCrossing(s, { to, name, via: data.end.id, kind: 'gate', card: data.card?.(extrasFor(s, { kind: 'gate', endsHere: false, via: data.end.id })) });
  }

  // A gate to a place she can open now: the usual "Get it?" card first.
  function askGateBuy(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/gamenet.js').CrossAsk | null | undefined} */ data) {
    if (!s || !data || !data.end || data.status?.kind !== 'buy') return;
    if (!mayAsk(s)) return;
    const { to, name, price } = data.status;
    prefetchArea(to);
    s.crossing = { to, name, via: data.end.id, kind: 'gate', asking: 'buy', shownAt: now() };
    overlay.innerHTML = gateBuyHtml({ name, price, points: progression?.state?.points ?? 0 });
    // The safe answer takes focus, so an Enter reaches "Not now".
    try { overlay.querySelector?.('#confirm-card-no')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    releaseControl();
  }

  // The "Get it?" card's yes: only a deliberate tap (never the tail of a
  // double-tap, never within CONFIRM_DELAY_MS of the card going up), only
  // while that card is up. Bought: the gate swings open and its crossing card
  // follows. Refused: the pause card comes back and the walk goes on.
  function buyYes(/** @type {{ detail?: number } | null | undefined} */ e) {
    const s = sessionStore.get();
    const c = s?.crossing;
    if (!c || c.kind !== 'gate' || c.asking !== 'buy' || c.going) return;
    if (s.net && !s.net.isHost?.()) return;
    if (!deliberateTap({ detail: e?.detail, shownAt: c.shownAt, now: now() })) return;
    const end = endById(c.via)?.end ?? null;
    if (!end || !progression?.buy('areas', c.to)) {
      restoreCard(s);
      resumeWalk();
      return;
    }
    /** @type {import('../types/gamenet.js').CrossGates | undefined} */ (s.gates)?.setOpen?.(c.via, true);
    s.crossing = null;
    askGate(s, { end, status: gateStatus(end, progression.state, catalog) });
    if (!s.crossing) { restoreCard(s); resumeWalk(); }
  }

  // The pause card's "Back to <place>": the return arch's own crossing (suit and gear come off, the walk counts as any
  // walk-on's), asked for with the button instead of a walk into the arch, so it has no card of its own. Solo or a room's host.
  function back() {
    const s = sessionStore.get();
    if (!s?.cameFrom || !s.arrivedVia || !mayAsk(s)) return;
    const via = /** @type {string} */ (s.arrivedVia);
    if (s.net && teleLook()?.areaOf(via) && !roomWalksOn(getRoster(), WALK_ON)) { restoreCard(s, phrase('tele.older')); return; }
    const to = s.cameFrom;
    s.crossing = { to, name: placeName(to, getEdition(), catalog), via, kind: 'gate', endsHere: !!s.net && !roomWalksOn(getRoster(), needFor(via)) };
    confirmGate(s);
  }

  // A gate's yes, and a post's: walk on. walk.js shows the moment and, when
  // the place cannot come, puts the pause card back with its line; this
  // module clears the card's state whatever the answer, so s.crossing has
  // one writer.
  function confirmGate(/** @type {import('../types/gamenet.js').CrossSession} */ s) {
    const c = /** @type {import('../types/gamenet.js').CrossState} */ (s.crossing);
    if (c.asking) return; // the "Get it?" card answers through buyYes
    prefetchArea(c.to);
    c.going = true;
    if (!s.net) { goOn(s, c); return; }
    // A room with a member on an older build, as the card said: the walk ends.
    if (c.endsHere) { crossRoom(s, c.to); return; }
    askRoom(s, c);
  }

  function goOn(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {import('../types/gamenet.js').CrossState} */ c) {
    walkOn({ via: c.via }).then((/** @type {string} */ answer) => {
      if (!sessionStore.isCurrent(s) || s.crossing !== c) return;
      if (answer === 'failed') s.crossing = null; // walk.js put the pause card back
      else if (answer === 'refused' && !s.walkingOn) restoreCard(s);
    });
  }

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
    const net = s.net;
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

  // A gate's or a post's yes takes one path: solo, she walks on; a room's
  // host asks the room and walks it on, or, in a room with an older build,
  // crosses as posts always did (the walk ends).
  function confirm() {
    const s = sessionStore.get();
    if (!s || !s.crossing) return;
    if (s.crossing.going) return; // a second click changes nothing
    confirmGate(s);
  }

  // A room's host crossing that ends the walk (a room with a member on an
  // older build): tell the room (twice, in case one is lost), then end once
  // the broadcast has left, since endWalk closes the room.
  function crossRoom(/** @type {import('../types/gamenet.js').CrossSession} */ s, /** @type {string} */ to) {
    const ev = { v: 1, id: s.playerId, type: 'border-cross', from: s.areaId, to };
    /** @type {import('../types/gamenet.js').CrossNet} */ (s.net).sendEvent(ev);
    setTimeout(() => { if (sessionStore.isCurrent(s)) /** @type {import('../types/gamenet.js').CrossNet} */ (s.net).sendEvent(ev); }, CROSS_RESEND_MS);
    overlay.innerHTML = '<div class="pause-card cross-card"><h1>Off we go! 🧭</h1></div>';
    setTimeout(() => { if (sessionStore.isCurrent(s)) endWalk({ crossTo: to }); }, CROSS_END_MS);
  }

  // Keep exploring, Not now and Back: the card closes (a "Get it?" card buys
  // nothing) and the walk goes on. Never over a yes on its way or a walk-on
  // waiting for its place.
  function cancel() {
    const s = sessionStore.get();
    if (!s || !s.crossing || s.crossing.going || s.walkingOn) return;
    restoreCard(s);
    resumeWalk();
  }

  function onLockChange(/** @type {boolean} */ locked) {
    const s = sessionStore.get();
    if (locked && s && s.crossing && !s.crossing.going && !s.walkingOn) restoreCard(s);
  }

  // The host's event reached a guest: validate it, say so, and end this walk
  // the same way, once. Who she walked with is read now, from the roster, as
  // the host's leaving empties the room before the timer fires.
  function onRemote(/** @type {import('../types/gamenet.js').CrossSession | null | undefined} */ s, /** @type {import('../types/net.js').EventMsg | null | undefined} */ ev) {
    if (!s || !ev || s.crossLed) return;
    // A post's or a gate's crossing in a room with an older build. Its room
    // and host are the roster's, as every room decision here is: a host
    // reading its card sends no state, and the drawn cats drop it after 5 s.
    const ctx = { areaId: s.areaId, selfId: s.playerId, catalog, remoteIds: roomIdsOf(s), tele: teleLook() };
    const d = decideBorderCross(ev, ctx) ?? decideGateCross(ev, ctx);
    if (!d) return;
    prefetchArea(d.to);
    s.crossLed = true;
    const together = roomIdsOf(s).filter((id) => !hiddenIn(s, id)).map((id) => petNameOf(s, id));
    const name = petNameOf(s, ev.id);
    hud.toast(phrase('cross.leading', name, lower(targetName(d.to, getEdition(), catalog))));
    setTimeout(() => { if (sessionStore.isCurrent(s)) endWalk({ crossTo: d.to, ledBy: name, together }); }, LED_DELAY_MS);
  }

  return { ask, askGate, askGateBuy, back, buyYes, confirm, cancel, onLockChange, onRemote, onRemoteWalkOn, onWalkOnAsk, onWalkOnHave };
}
