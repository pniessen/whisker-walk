// What a walk in a room does with what the room sends: who is here (the roster), where each co-walker
// is (state), world events, and chat. Lifted out of walk.js's startWalk with the text unchanged: every
// handler's remover is kept in session.netOffs (freeWalk takes them all off), and each handler re-reads
// the session through the store, so one landing after the walk ended finds nothing and returns.

import { togetherAgreed } from './together.js';
import { findsAgreed, roomFindRoster } from '../foundwear/rules.js';
import { NO_FIND } from '../foundwear/live.js';
import { stateIsHere } from '../gatecross.js';
import { phraseById, shouldShowIncomingChat } from '../chat.js';

/** @typedef {import('../types/gamewalkparts.js').NetSession} Net */

/**
 * wireNetHandlers(session, deps): call it for a walk that has a room (session.net).
 * @param {import('../types/session.js').WalkSession} session
 */
export function wireNetHandlers(session, /** @type {import('../types/gamewalkparts.js').NetDeps} */ {
  sessionStore, blockList, remotes, jobs, areaId, nowSec, hud, applyRemoteEvent, settings, mutedIds, chatRate, chatBubbles,
}) {
    const net = session.net;
  if (!net) return; // the walk asks only when it has a room
    // A hidden visitor ("Hide this visitor", src/blocklist.js) is never
    // drawn or named, and netevents.js shows nothing she sends.
    session.isBlocked = (id) => blockList.has(id);
    // Who was here when the walk began; anyone after that is toasted, so a
    // child always knows who has come into her walk.
    let rosterSeen = /** @type {Set<string> | null} */ (null);
    // The roster as last heard (net.onRoster replays it at once), for a
    // co-walker drawn again by its state below.
    let rosterNow = /** @type {import('../types/net.js').PresenceProfile[]} */ ([]);
    // Every handler's remover is kept (session.netOffs): freeWalk takes them
    // all off, so a room kept for a walk-on hands nothing to this walk.
    const keep = (/** @type {(() => void) | undefined} */ off) => { if (typeof off === 'function') session.netOffs.push(off); };
    keep(net.onRoster((roster) => {
      const session = /** @type {Net | null} */ (/** @type {unknown} */ (sessionStore.get()));
      if (!session) return; // presence sync can land after endWalk tore the session down
      rosterNow = Array.isArray(roster) ? roster : [];
      const liveIds = new Set(roster.filter((p) => !blockList.has(p.playerId)).map((p) => p.playerId));
      for (const r of remotes.list) {
        if (!liveIds.has(r.playerId)) { remotes.remove(r.playerId); session.intruders.dropHolder(r.playerId); }
        if (!liveIds.has(r.playerId)) session.rival.foe?.dropHolder(r.playerId);
      }
      // Found outfits: a member who does not carry this build's key (an
      // older build joining mid-walk) ends the find for the rest of the
      // walk: finds never show for one child only.
      if (!session.find.taken && !findsAgreed(roomFindRoster(roster, session.playerId))) {
        session.find.dispose();
        session.find = NO_FIND;
      }
      jobs.roomCheck(/** @type {Parameters<typeof jobs.roomCheck>[0]} */ (/** @type {unknown} */ (session)), areaId, roster); // place jobs: the same rule
      session.together = togetherAgreed(roster, session.playerId); // co-walk finds pay every cat only while every member's build agrees (game/together.js)
      const firstSync = rosterSeen === null;
      rosterSeen ??= new Set();
      for (const p of roster) {
        if (p.playerId === session.playerId) continue; // don't render yourself as a remote pet
        if (!liveIds.has(p.playerId)) continue;
        const entry = remotes.upsert(p, nowSec());
        if (!rosterSeen.has(p.playerId)) {
          rosterSeen.add(p.playerId);
          if (!firstSync) hud.toast(`${entry.petName} joined in 🐾`); // sanitized by remotecats
        }
      }
      hud.setRoster(remotes.list.map((/** @type {{ petName: string }} */ r) => r.petName));
      session.chatWheel?.refresh();
    }));
    keep(net.onState((state) => {
      const session = /** @type {Net | null} */ (/** @type {unknown} */ (sessionStore.get()));
      if (!session) return; // a state can land after endWalk tore the session down
      if (state.id === session.playerId) return; // explicit self-filter; applyState is a no-op for us anyway
      // World map step 3: a co-walker in another place (a walk-on a moment
      // ahead or behind) is not drawn here. An older build sends no area.
      if (!stateIsHere(state, session.areaId)) return;
      // F6: a co-walker whose device was still loading its place sent no
      // state, so its cat went after remotecats' DESPAWN_AFTER, and its
      // presence never changed, so no roster sync brings it back. Its first
      // state draws it again from the roster, where it is. State for anyone
      // not in the roster, or hidden, is still dropped (applyState ignores
      // an id it has no cat for).
      if (!remotes.list.some((/** @type {{ playerId: string }} */ r) => r.playerId === state.id) && !blockList.has(state.id)) {
        const p = rosterNow.find((m) => m?.playerId === state.id);
        if (p) {
          remotes.upsert(p, nowSec());
          hud.setRoster(remotes.list.map((/** @type {{ petName: string }} */ r) => r.petName));
          session.chatWheel?.refresh();
        }
      }
      remotes.applyState(state, nowSec());
      // yarn-rally ghost tracking: remember the latest reported position of
      // whichever remote is currently broadcasting an active toy. Only the
      // owner clears it (toy: null in their own state) — a different
      // remote's null toy shouldn't clear someone else's ghost.
      if (Array.isArray(state.toy) && state.toy.length === 2 &&
          Number.isFinite(state.toy[0]) && Number.isFinite(state.toy[1])) {
        session.remoteToy = { ownerId: state.id, pos: state.toy, at: nowSec() };
      } else if (session.remoteToy && session.remoteToy.ownerId === state.id) {
        session.remoteToy = null;
      }
    }));
    keep(net.onEvent((ev) => applyRemoteEvent(sessionStore.get(), ev)));
    keep(net.onChat((msg) => {
      if (!shouldShowIncomingChat(msg.id, {
        hideChat: settings.get('hideChat'),
        isMuted: (/** @type {string} */ id) => mutedIds.has(id),
        isBlocked: (/** @type {string} */ id) => blockList.has(id),
      })) return;
      if (!chatRate.allow(msg.id)) return;
      const p = phraseById(msg.phraseId);
      if (!p) return;
      const entry = /** @type {Net} */ (/** @type {unknown} */ (sessionStore.get())).remotes.list.find((/** @type {{ playerId: string }} */ r) => r.playerId === msg.id);
      if (entry) chatBubbles.show(entry.group, p.text);
    }));
}
