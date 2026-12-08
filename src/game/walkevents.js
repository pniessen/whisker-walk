// The walk's reactions to the bus: a discovery's pay-out, goal progress, and
// the pointer lock coming and going. They lived in main.js, reading its
// `session` variable; they take the session store instead, so main.js is not
// the one place that holds the walk.
//
// createWalkEvents({...}) subscribes to the bus once and returns the two goal
// functions other modules call (applyGoalResult for a result from our own
// action or a partner's synced duo goal, noteGoal for our own).
//
// Each handler reads the store when it runs, never earlier: crossing.onLockChange
// can end the walk, so the code after it reads again.

import { bus as sharedBus } from '../events.js';
import { rankFor } from '../progression.js';
import { hapticForDiscovery } from '../haptics.js';
import { takeArrivalLine } from '../housecats.js';
import { takeMoveLines } from '../fightmoves.js';
import { crumb } from '../diagnostics.js';
import { markSpark } from './winterlights.js';
import { chatHintLine, pauseCardFor, takeStartLines } from './walk.js';

/** @typedef {{ id: string, text: string, duo?: boolean }} Goal */
/** @typedef {{ bonus?: Goal | null, completed?: Goal | null, jackpot?: boolean }} GoalResult */
/** @typedef {import('../types/session.js').WalkSession} WalkSession */
/** @typedef {WalkSession & { goals: { goals: Goal[], bonus?: Goal | null } }} GoalSession */
/** @param {import('../types/walkevents.js').WalkEventsDeps} deps @returns {{ applyGoalResult(s: Pick<WalkSession, 'scene' | 'cat'>, res: unknown): void, noteGoal(type: string): void }} */
export function createWalkEvents({
  sessionStore, hud, haptics, audio, progression, log, tips, overlay,
  getIsTouch, pauseSound, handleTouchAction, getCrossing, getFindCard,
  bus = sharedBus, // the game's bus; a test hands its own
}) {
  // Shared goal-completion handler: turns a goals.note()/noteDuoRemote()
  // result into awards + HUD refresh + fx, regardless of whether the
  // progress came from our own action (noteGoal) or a partner's synced
  // duo-goal event (applyRemoteEvent's 'goal-progress') — completion pays
  // the normal goal award either way, so a duo goal your partner finishes
  // still pays you too, plus the extra 'duogoal' bonus on a duo completion.
  function applyGoalResult(/** @type {GoalSession} */ s, /** @type {GoalResult} */ res) {
    hud.setGoals(s.goals.bonus ? [...s.goals.goals, s.goals.bonus] : s.goals.goals); // the three, then her role's row (goals.js goalRows)
    if (res.bonus) { // her role's extra row (game/rolewalk.js): paid like any goal, never part of the jackpot
      log.award('goal', `goal-${res.bonus.id}`, `goal complete: ${res.bonus.text}`);
      s.fx?.burst(s.cat.position, 0x8ae08a, 14);
    }
    if (res.completed) {
      log.award('goal', `goal-${res.completed.id}`, `goal complete: ${res.completed.text}`);
      s.fx?.burst(s.cat.position, 0x8ae08a, 14);
      if (res.completed.duo) {
        log.awardOnce('duogoal', res.completed.id, 'a goal completed TOGETHER! 🤝');
      }
    }
    if (res.jackpot) { log.award('jackpot', 'jackpot', 'ALL GOALS COMPLETE! 🎯'); import('./homecue.js').then((m) => m.beginHomeCue(/** @type {Parameters<typeof m.beginHomeCue>[0]} */ (/** @type {unknown} */ (s)), hud)).catch(() => {}); } // then the one gentle cue home
  }

  function noteGoal(/** @type {string} */ type) {
    const session = sessionStore.get();
    if (!session?.goals) return;
    // captured BEFORE note() mutates it — the duo goal may transition from
    // not-done to done in this very call, and we still want to broadcast
    // that final increment to the partner (see the send below).
    const duo = session.goals.goals.find((g) => g.duo);
    const duoWasDone = duo?.done ?? true;
    const res = session.goals.note(type);
    applyGoalResult(/** @type {GoalSession} */ (session), /** @type {GoalResult} */ (res));
    if (type === 'friend' && duo && !duoWasDone && session.net) {
      session.net.sendEvent({ v: 1, id: session.playerId, type: 'goal-progress', goalId: duo.id });
    }
  }

  bus.on('discovery', (/** @type {{ type: string, key: string, points: number, repeat?: boolean }} */ { type, key, points, repeat }) => {
    markSpark(log, { type, key, repeat }); // Light the Lights: a counted finish marks its kind on the walk (game/winterlights.js)
    let session = sessionStore.get();
    hud.setPoints(progression.state.points);
    haptics.play(hapticForDiscovery(type));
    if (type === 'jackpot') {
      audio.fanfare();
    } else if (type === 'collectible' || type === 'treasure') {
      audio.collectArp();
    } else {
      audio.chime();
    }
    // Critters fold into one floater, as they do into one toast ("You
    // spotted 4 critters +20" over a "+20 🐾"); the rest stack (fx.js).
    if (session?.fx && points > 0) {
      session.fx.popup(session.cat.position, `+${points} 🐾`, type === 'critter'
        ? { merge: 'critter', value: points, mergeText: (/** @type {number} */ total) => `+${total} 🐾` }
        : { value: points });
    }
    if (session && type !== 'goal' && type !== 'jackpot') session.discoveryCount += 1;
    noteGoal(type);
    session = sessionStore.get();
    if (session) {
      const r = rankFor(progression.state.lifetimePoints).title;
      if (r !== session.rankTitle) {
        session.rankTitle = r;
        hud.setRank(r);
        hud.toast(`RANK UP — ${r}! 🏆`);
        haptics.play('success');
      }
    }
  });

  bus.on('player:lockchange', (/** @type {{ locked: boolean }} */ { locked }) => {
    let session = sessionStore.get();
    if (!locked) haptics.stopPurr(); // paused: the purr stops with the walk
    // A walk-on waiting for its place: the "Off to ..." moment stays up over
    // the paused walk, and a re-lock gives control straight back.
    if (locked && session?.walkingOn) {
      handleTouchAction('pause');
      return;
    }
    if (session) crumb(locked ? 'resume' : 'pause');
    if (session) overlay.classList.toggle('hidden', locked);
    // The first engage is the walk beginning: from here on the card behind
    // the walk is the "Paused" one (walk.js pauseCardFor), and a touch walk
    // that began without its Ready? card gets that card's lines as toasts.
    if (session && locked && !session.started) {
      session.started = true;
      tips.begin(session);
      overlay.innerHTML = pauseCardFor(session, getIsTouch(), pauseSound());
      for (const line of takeStartLines(session)) hud.toast(line);
    }
    // Paused again: the card is drawn afresh, so its switches and View chips
    // show what a pinch, the wheel or M changed during the walk. Only the
    // pause card itself (a crossing card keeps its place).
    if (session && !locked && session.started && overlay.querySelector('#btn-resume')) {
      overlay.innerHTML = pauseCardFor(session, getIsTouch(), pauseSound());
    }
    getCrossing()?.onLockChange(locked);
    // Re-locking with the find card up is Later: the card closes, and the
    // lock itself is the walk going on (as the crossing card).
    getFindCard()?.onLockChange(locked);
    session = sessionStore.get(); // the crossing card can end the walk
    if (session && !locked) { session.cameraMode = false; hud.setCamera(false); }
    // Kittypets: a wanderer's arrival line, kept by walk.js until the walk
    // starts (the Ready? card covers the toasts). Pointer lock and the touch
    // engage both land here; the line is given once, then cleared.
    if (session && locked) {
      // The chat hint goes first: if a big unlock overfills the toast queue,
      // the oldest line (this hint) is the one dropped. isTouch is read here,
      // not at walk start: a hybrid device's engage tap reveals it as touch.
      if (session.chatHintPending) { session.chatHintPending = false; hud.toast(chatHintLine(getIsTouch())); }
      hud.setToastHold?.(!!(session.storyCard?.isOpen?.() || session.storyCard?.isPending?.()), true); // the story card first: the toasts below wait for it
      const line = takeArrivalLine(session);
      if (line) hud.toast(line);
      for (const moveLine of takeMoveLines(session)) hud.toast(moveLine);
    }
  });

  return { applyGoalResult, noteGoal };
}
