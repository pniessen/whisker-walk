// startWalk's chat and room wiring, lifted out of walk.js's startWalk unchanged (engineering review F).

import { createChatBubbles } from '../chatbubble.js';
import { createChatRateLimiter, phraseById } from '../chat.js';
import { createChatWheel } from '../ui/chatwheel.js';
import { TOUCH_HINT_WALKS } from './walkcards.js';
import { unlockToast } from '../fightmoves.js';
import { wireNetHandlers } from './walknet.js';
import { nowSec, hashName } from './util.js';
import { bus } from '../events.js';
import { seedFromCode } from '../rng.js';
import { replyFor, countsAsGreet } from '../catreplies.js';

// The walk's chat: the pending room's net, the bubbles, the wheel, sendPhrase, the touch labels and the room's net handlers.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @typedef {import('../types/gamewalkparts.js').ChatSession} Chat */
/** @param {W['applyRemoteEvent']} applyRemoteEvent @param {W['areaId']} areaId @param {W['awardStrayGreet']} awardStrayGreet @param {W['blockList']} blockList @param {W['buttonUses']} buttonUses @param {W['getPendingRoom']} getPendingRoom @param {W['hud']} hud @param {W['jobs']} jobs @param {W['pid']} pid @param {W['progression']} progression @param {W['remotes']} remotes @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['session']} session @param {W['sessionStore']} sessionStore @param {W['settings']} settings @param {W['state']} state @param {W['touchUI']} touchUI */
export function wireChat(applyRemoteEvent, areaId, awardStrayGreet, blockList, buttonUses, getPendingRoom, hud, jobs, pid, progression, remotes, roomSeed, scene, session, sessionStore, settings, state, touchUI,) {
  // co-walks: a room formed on the home base screen (host/join) carries
  // its net/playerId/petName into the session here; solo walks never set
  // pendingRoom at all, so session.net stays undefined and every co-walk
  // branch below is a no-op.
  const pendingRoom = getPendingRoom();
  if (pendingRoom) {
    session.net = pendingRoom.net;
    session.playerId = pid;
    session.petName = /** @type {string} */ (progression.state.petName);
  }

  // In-game chat (Task 6/10): the wheel is created every walk and is now
  // visible in every walk (solo included, Task 10) — the receive handler
  // below (net.onChat) is still only ever wired inside the `if
  // (session.net)` block below, so solo walks never touch the v8
  // player-to-player receive path; they only ever show local + AI-cat
  // reply bubbles via sendPhrase.
  // session.cat is already set via the `cat` shorthand in the session
  // object literal above; chatBubbles anchors on that same Object3D.
  const chatBubbles = createChatBubbles(scene);
  const chatRate = createChatRateLimiter({ perMs: 1200 });   // receive-side, per remote sender
  const sendGate = createChatRateLimiter({ perMs: 1500 });   // local self-send cooldown
  const mutedIds = new Set();                                // per-walk, ephemeral
  session.chatBubbles = chatBubbles;

  // Greet-by-chat: reuses awardStrayGreet — the SAME body the E-to-boop
  // interact prompt uses (see above) — so friendship is truly capped:
  // talking to an already-greeted cat (booped OR previously chat-greeted)
  // still gets a reply, but never a second award.
  function greetStrayByChat(/** @type {{ greeted?: boolean }} */ stray) {
    if (stray.greeted) return;
    awardStrayGreet(sessionStore.get(), stray);
  }

  function sendPhrase(/** @type {string} */ phraseId) {
    const session = /** @type {Chat} */ (/** @type {unknown} */ (sessionStore.get()));
    const p = phraseById(phraseId);
    if (!p) return;
    if (!sendGate.allow(/** @type {string} */ (session.playerId))) return;          // reuse existing 1500ms self-cooldown
    chatBubbles.show(session.cat, p.text);                   // local bubble
    bus.emit('tip:did', { id: 'chat' });                     // she knows how to say something
    if (session.net) session.net.sendChat({ v: 1, id: /** @type {string} */ (session.playerId), phraseId }); // players (v8)
    // Aim at the nearest AI cat and let it answer.
    const catP = session.cat.position;
    const target = session.strayCats.nearest(catP, 5);       // no ungreetedOnly — talk to any nearby cat
    if (target) {
      const breed = target.breed ?? target.group?.userData?.breed;
      const seed = (seedFromCode(session.walkStamp ?? '') + hashName(target.name)) >>> 0;
      const line = replyFor(breed, phraseId, seed);
      setTimeout(() => {
        const live = /** @type {Chat} */ (/** @type {unknown} */ (sessionStore.get()));
        if (live && live.strayCats.strays.includes(target)) chatBubbles.show(target.group, line);
      }, 600);
      // Friendship: a greeting counts once, only if this cat is still ungreeted this walk.
      if (countsAsGreet(phraseId)) greetStrayByChat(target);
    } else {
      // No stray in range — try the nearest ghost (befriended cross-walk
      // pet visiting this solo walk). Reply-only: no greetStrayByChat/
      // awardStrayGreet call here — ghost greets are earned exclusively
      // via the E-boop 'ghost' interact branch above, so chatting near a
      // ghost never double-awards friendship.
      const ghost = session.ghosts.nearest(catP, 5);
      if (ghost) {
        // ghost.petName is server-derived (untrusted) — it is ONLY hashed
        // below, never rendered; `line` comes from the static catreplies
        // catalog keyed on ghost.breed, so nothing untrusted reaches the
        // bubble text.
        const seed = (seedFromCode(session.walkStamp ?? '') + hashName(ghost.petName)) >>> 0;
        const line = replyFor(ghost.breed, phraseId, seed);
        setTimeout(() => {
          const live = /** @type {Chat} */ (/** @type {unknown} */ (sessionStore.get()));
          if (live && live.ghosts.list.includes(ghost)) chatBubbles.show(ghost.group, line);
        }, 600);
      }
    }
  }
  session.sendPhrase = sendPhrase; // exposed for Task 3's keyboard-driven send

  const chatWheel = createChatWheel(document.body, {
    onPick: sendPhrase,
    getPlayers: () => {
      const live = /** @type {Chat} */ (/** @type {unknown} */ (sessionStore.get()));
      return live.net ? live.remotes.list.map((r) => ({ id: r.playerId, name: r.petName })) : [];
    },
    isMuted: (/** @type {string} */ id) => mutedIds.has(id),
    toggleMute: (/** @type {string} */ id) => { if (mutedIds.has(id)) mutedIds.delete(id); else mutedIds.add(id); },
  });
  session.chatWheel = chatWheel;
  // Only in a walk together (controls review, 2026-11-19): alone there is
  // nobody to talk to, and the button was one more thing on a small screen.
  chatWheel.setVisible(!!session.net);
  // The chat hint, once per walk (startWalk runs once per walk). It waits
  // on the session like the arrival line: under the Ready? card a toast is
  // never seen. main.js toasts chatHintLine on the first engage. Only on a
  // player's first TOUCH_HINT_WALKS walks (the touch controls hint's rule);
  // the touch buttons' word labels follow the same rule.
  const earlyWalk = Object.values(state.walks).reduce((n, w) => n + w, 0) < TOUCH_HINT_WALKS;
  // Only in a room: alone there is nobody to chat to (guided-first-walk
  // design, section 4). roomSeed is what makes this walk a room's.
  session.chatHintPending = earlyWalk && roomSeed !== undefined;
  // Each touch button keeps its small word until it has been used twice
  // (ui/buttonwords.js, counted by main.js), not for a fixed three walks.
  touchUI.setLabels?.(buttonUses ? buttonUses.words() : earlyWalk);
  // R18: moves the save granted on load (fights she won before moves
  // existed) are toasted once, at the next Clan Edition walk. The lines wait
  // on the session (the Ready? card covers toasts); main.js toasts them on
  // the first engage (takeMoveLines).
  session.moveLines = progression.takeNewMoves().map(unlockToast);

  if (session.net) wireNetHandlers(session, { sessionStore, blockList, remotes, jobs, areaId, nowSec, hud, applyRemoteEvent, settings, mutedIds, chatRate, chatBubbles });
}
