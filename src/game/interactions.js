// Player interactions and prompts, lifted out of main.js's init() closure.
//
// Two related layers live here:
//   * the touch dispatch that shares the action helpers (interactactions.js: doMeow/doPounceOrClimb/doCameraToggle)
//     with the keydown handler, and
//   * the per-frame prompt scan (updateInteractions/setPrompt) and the E-press
//     handler it feeds (handleInteract), together with the one shared stray
//     greet-award body (awardStrayGreet).
//
// The prompt/interact functions already took the live session `s` as their
// first argument. The action helpers instead read main.js's live `session`
// binding, which is now reached through the injected getSession() accessor —
// each takes a synchronous snapshot at entry so its body is unchanged, and
// doMeow's reply timeout still re-reads getSession() so an ended walk stays
// silent exactly as before.

import { PERSONALITIES } from '../cat/brain.js';
import { FLAT_GROUND } from '../ground.js';
import { isGrudgeableStray } from '../straycats.js';
import { keySniff } from './autosniff.js';
import { CATALOG } from '../progression.js';
import { nowSec } from './util.js';
import { hatAtDoor } from './farmplay.js';
import { treatItemId } from '../marketnone.js';
import { knockNoun } from '../propsets.js';
import { borderMarkId } from '../marks.js';
import { postsFor } from '../borderposts.js';
import { postStatus } from '../bordercross.js';
import { liveEndsFor, GATE_PREFETCH_REACH } from '../gateways.js';
import { gateStatus } from '../gatecross.js';
import { phrase } from '../clanphrases.js';
import { startRest, REST_TOASTS, NAP_PURR_LEN, REST_REACH } from '../rests.js';
import { bus } from '../events.js';
import { note, track } from '../diagnostics.js';
import { coop } from '../coopseam.js';

// How far off the cat spots the Gorge's goat for the journal: past its 6 m
// notice (critters.js GOAT_NOTICE), so she sees it before it bolts.

// ---------------------------------------------------------------------------
// v20 "Ruffled Fur" — the constants this module owns.
//
// STRAY_PROMPT_RANGE is the shipped 2.5m greet reach, named rather than
// retyped because v20 gives the same slot a second prompt (the reconciliation)
// and the two must not drift apart — a treat you can only offer from closer
// than you can greet would be a bug nobody would find.
//
// SCUFFLE_RANGE is where a cross cat swats. Deliberately well inside
// STRAY_PROMPT_RANGE: the swat is the price of CROWDING a cross cat, so the
// reconciliation prompt has to be reachable from outside it — otherwise the
// only way to offer the treat would be to get swatted first, which inverts the
// whole beat. (Pressing E while frozen does work — main.js's KeyE handler has
// no freeze guard, unlike Space — so a player who gets it wrong is not locked
// out either.) The cost and the freeze are enemies.js's, not ours.
//
// TREAT_COST is the reconciliation price, and it is a decision, not a
// derivation: the user resolved the spec's open question by making the "gift"
// a TREAT BOUGHT WITH WHISKER POINTS at 10 points, deliberately the same 10
// AWARDS.gift pays for a gift found — you hand back exactly what a gift is
// worth. It is written as its own constant rather than read off AWARDS
// because AWARDS.gift is what a discovery PAYS and this is what a treat
// COSTS; test/interactions.test.js asserts the two are equal so the
// deliberate match cannot silently become a mismatch.
// ---------------------------------------------------------------------------
import { createStrayCare } from './straycare.js';
import { createInteractSenses } from './interactsenses.js';
import { createInteractMarks } from './interactmarks.js';
import { createInteractActions } from './interactactions.js';
import { createPromptScan, GOAT_SPOT, STRAY_PROMPT_RANGE, TREAT_COST } from './interactprompts.js';
export { GOAT_SPOT, TREAT_COST } from './interactprompts.js';
import { handleInteract as runInteract } from './interacthandle.js';
import { createInteractCarry, yarnInReach } from './interactcarry.js';
export { yarnInReach } from './interactcarry.js';
export { CLAN_PAY_CAP } from './straycare.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
// How close you stand to pet a tamed cat at home in the den.
// v21 3b Task 10: how close a perched cat must be to something on its ledge
// to knock it off.
// v21 3b Task 15: REST_REACH, how close the cat must be to a bowl, a dish or a
// cushion to drink, eat or nap there, is rests.js's (imported above; the
// Market's fountain and flour-sack finds read the same one).

/** @param {any} opts @returns {import('../types/gameplay.js').InteractionCalls} */
export function createInteractions({
  // getIsTouch, not a captured boolean: a hybrid device upgrades into touch
  // mode mid-session (onFirstTouch), and setPrompt must see that upgrade.
  MP, pid, getCloud, getPsecret, getSession, getIsTouch,
  player, progression, log, hud, audio, catVoice, snapPhoto,
  petNameFor, completeBoop,
  // v21 Stream 2: game/colonysync.js. Optional (tests and a bare boot omit
  // it); the feed handler (feedStray) calls colonySync?.pushFeed, which is
  // fire-and-forget and a no-op while unpaired or offline.
  colonySync,
  // Border crossings: the crossing card's opener (game/crossing.js). Optional.
  askCrossing = () => {},
  // World map step 3: a gate's crossing card and its "Get it?" card
  // (game/crossing.js askGate / askGateBuy), and the place loader's prefetch
  // (main.js: areas.prefetch, which never throws). Optional.
  askGate = () => {},
  askGateBuy = () => {},
  prefetchArea = () => {},
}) {
  // The gate ends and border posts whose place beyond has been fetched, per
  // walk (session), by id.
  const gatesFetched = new WeakMap();
  // Nearing a gate she can go through or open (gateStatus 'go' or 'buy'), or
  // a border post she can go through (postStatus 'go', Task 10), the place
  // beyond starts downloading, once per end or post per walk.
  function prefetchNearGates(/** @type {PlaySession} */ s, /** @type {import('three').Vector3} */ catP) {
    let done = gatesFetched.get(s);
    const fetch = (/** @type {string} */ id, /** @type {string} */ to) => {
      if (!done) { done = new Set(); gatesFetched.set(s, done); }
      done.add(id);
      prefetchArea(to);
    };
    const near = (/** @type {{ x: number, z: number }} */ p) => Math.hypot(p.x - catP.x, p.z - catP.z) <= GATE_PREFETCH_REACH;
    for (const end of liveEndsFor(s.areaId, CATALOG)) {
      if (done?.has(end.id) || !near(end)) continue;
      const kind = gateStatus(end, progression.state, CATALOG).kind;
      if (kind === 'go' || kind === 'buy') fetch(end.id, end.to);
    }
    for (const post of postsFor(s.areaId)) {
      if (done?.has(post.id) || !near(post)) continue;
      if (postStatus(post, progression.state, CATALOG, s.areaId).kind === 'go') fetch(post.id, post.to);
    }
  }
  const { doMeow, doPounceOrClimb, doCameraToggle, doLift, doHopIfAny } =
    createInteractActions({ progression, hud, audio, log, player, catVoice, petNameFor, getSession });

  // Touch action-cluster/pause/prompt-pill dispatch — mirrors the same
  // session/engaged/mode guards the keydown handler below applies per key.
  function handleTouchAction(/** @type {string} */ name) {
    const session = getSession(); track('use', `btn:${name}`);
    if (name === 'pause') {
      player.setTouchEngaged(false);
      // A hybrid device can upgrade into touch mode mid-walk while still
      // pointer-locked from before the upgrade — without this, ⏸ would
      // disengage touch but the mouse would stay captured and the pause
      // overlay's buttons would be unreachable.
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }
    if (!session || !player.engaged) return;
    if (name === 'pounce') {
      if (!session.cameraMode && session.freezeTime <= 0) doPounceOrClimb();
    } else if (name === 'meow') {
      doMeow();
    } else if (name === 'camera') {
      doCameraToggle();
    } else if (name === 'interact') {
      if (session.prompt) handleInteract(session); else if (session.job?.active) keySniff(session, () => {}, doHopIfAny); else doHopIfAny(); // the pad's X with nothing to do: as the E key, no words
    } else if (name === 'tapWorld') {
      if (session.cameraMode) snapPhoto(session);
    }
  }

  // touch has no E key — the prompt pill becomes tappable there (hud.js
  // strips the "E — " prefix and wires the tap to hud.onPromptTap above).
  function setPrompt(/** @type {string | null} */ text) {
    hud.setPrompt(text, getIsTouch());
  }

  const { updateSenses, openScenicNear, claimFoundGift, maybeScuffle, restInReach } =
    createInteractSenses({ progression, hud, audio, log, player, getSession });
  const { markableToScratch, borderDecalToScent, leaveMark } = createInteractMarks({ progression, hud });


  const { spendablePoints, clanPay, endClanPatrol, awardStrayGreet, outsider, livesElsewhere, canFeedStray, feedStray, feedDenLittle } =
    createStrayCare({ progression, hud, audio, log, pid, colonySync, catVoice });

  const { pickUpYarn, pickUpCarryable, putDownCarried, tickCarryRain } = createInteractCarry({ hud, player, audio });

  // Built here, after the stray and carry helpers it hands on (a const is not usable before its line).
  const scanDeps = {
    progression, log, hud, audio, player, pid, getSession, getIsTouch, colonySync, prefetchArea, askCrossing, askGate, askGateBuy,
    setPrompt, spendablePoints, outsider, livesElsewhere, restInReach, markableToScratch, borderDecalToScent, openScenicNear,
    claimFoundGift, maybeScuffle, prefetchNearGates, updateSenses, canFeedStray, catVoice, petNameFor, MP, getCloud, getPsecret,
  };
  const updateInteractions = createPromptScan(scanDeps);

  // Every press answers (src/answers/index.js): a lazy chunk fetched once here, at walk start. A press before it has arrived keeps its old toast only.
  /** @type {{ answer?: typeof import('../answers/index.js').answer, answerWalk?: typeof import('../answers/index.js').answerWalk }} */
  const answers = {};
  import('../answers/index.js').then((m) => { answers.answer = m.answer; answers.answerWalk = m.answerWalk; }, (err) => note('area', err));
  // The E press itself lives in interacthandle.js; this hands it what the closure shares.
  const interactCtx = {
    log, hud, audio, catVoice, progression, completeBoop, spendablePoints, MP, pid, getCloud, getPsecret, doPounce: doPounceOrClimb,
    pickUpYarn, pickUpCarryable, putDownCarried, leaveMark,
    awardStrayGreet, feedStray, feedDenLittle, clanPay, endClanPatrol, askCrossing, askGate, askGateBuy, doLift, player,
    // the walk's own E press, answered by its prompt kind (src/answers/walkkinds.js): ok false is a press that could not work
    answerWalk: (/** @type {Record<string, unknown>} */ s, /** @type {boolean} */ ok = true) => answers.answerWalk?.(/** @type {never} */ (s), ok, audio),
    answer: (/** @type {string} */ kind, /** @type {{ x: number, z: number, y?: number }} */ at, /** @type {Record<string, unknown>} */ opts) =>
      answers.answer?.(/** @type {import('../answers/index.js').Kind} */ (kind), at, /** @type {import('../answers/index.js').AnswerOpts} */ (opts)),
  };
  /** @param {import("../game/interacthandle.js").Loose} s */
  function handleInteract(s) { runInteract(s, interactCtx); }
  coop.hands = { scan: (over) => createPromptScan({ ...scanDeps, ...over }), press: handleInteract, jump: doPounceOrClimb, hop: doHopIfAny }; // couch play: cat two's own asking and press (src/coop/acts.js)

  return {
    doMeow, doPounceOrClimb, doCameraToggle, doHopIfAny, handleTouchAction,
    setPrompt, updateInteractions, awardStrayGreet, handleInteract, tickCarryRain,
    // Task 6: walk.js's onClanBuddyEnd calls it (patrol together).
    endClanPatrol,
    // The guided first walk (game/guidewalk.js) asks before step 3.
    canFeedStray,
    // Exported for test/interactions.test.js. updateInteractions calls it
    // itself — main.js does not need to, and must not start, or the senses
    // would run twice a frame.
    updateSenses,
  };
}
