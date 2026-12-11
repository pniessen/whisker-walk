// =============================================================================
// THE LAUNCH COMPLEX ON A WALK: the rules half of world/moonlaunchlive.js (saving a step, the flight, the postcard, Earth's answer).
// `w` is the walk's one state object (clock, flight, second, carryingCard, reply, ...), owned by moonlaunchlive.js; `env` is what it reads from the walk.
// =============================================================================

import { phrase } from '../clanphrases.js';
import * as M from './moonmission.js';
import * as L from './moonlaunch.js';
import { REPLY_SEQ, say } from './moonlaunchview.js';

/**
 * @typedef {{ state?: { moon?: Parameters<typeof M.apply>[0], unlocked?: { accessories?: string[] }, equipped?: { collar?: string | null } }, addPoints?: (n: number) => void, recordSighting?: (k: string) => void }} LaunchProgression
 * @param {import('./moonlaunchview.js').LaunchWalk} w the walk's state object
 * @param {{ progression: LaunchProgression | null, log: { awardOnce: (a: string, b: string, c: string) => void } | null, sound: ReturnType<typeof import('./moonsound.js').createMoonSound>, postcard: { draw: (id: number) => void }, ctx: { pip?: { dance?: () => void, beep?: () => void } }, reducedMotion: boolean, norm: () => { step: number }, stampNow: () => number }} env
 */
export function createLaunchRules(w, env) {
  const { progression, log, sound, postcard, ctx, reducedMotion, norm, stampNow } = env;

  function commit(/** @type {ReturnType<typeof M.normalize>} */ next) {
    const pr = progression;
    if (!pr?.state) return;
    pr.state.moon = { ...(pr.state.moon ?? {}), step: next.step, cells: next.cells, scope: M.scopeBits(next), stamp: M.stampOf(next) };
    pr.addPoints?.(0); // the save's own "persist now": adds nothing
  }
  function perform(/** @type {Parameters<typeof M.apply>[1]} */ ev, /** @type {{ remote?: boolean }} */ { remote = false } = {}) {
    const r = remote ? M.credit(progression?.state?.moon, ev) : M.apply(progression?.state?.moon, ev);
    if (!r.changed) return null;
    commit(r.moon);
    return r.effect;
  }

  function finishStory() {
    const pr = progression;
    const st = pr?.state;
    if (st?.unlocked?.accessories && !st.unlocked.accessories.includes('moonbadge')) st.unlocked.accessories.push('moonbadge');
    if (st?.equipped && st.equipped.collar == null) st.equipped.collar = 'moonbadge';
    try { pr?.recordSighting?.('mnstory'); } catch { /* a stand-in save */ }
    if (log) log.awardOnce('moonstory', 'moon-story', phrase('moon.story.pay'));
    w.later.push({ at: w.clock + REPLY_SEQ.badge, fn: () => say('moon-badge', phrase('moon.badge')) });
  }
  function startReply() {
    if (w.reply) return;
    const effect = perform({ kind: 'reply' });
    if (!effect) return;
    w.reply = { t0: w.clock };
    sound.reply();
    ctx.pip?.dance?.();
    ctx.pip?.beep?.();
    w.later.push({ at: w.clock + 1.2, fn: () => say('moon-reply', phrase('moon.reply')) });
    w.later.push({ at: w.clock + REPLY_SEQ.pay, fn: finishStory });
  }

  function startFlight(/** @type {{ t0: number, real: boolean, demo?: boolean, silent?: boolean, second?: boolean }} */ { t0, real, demo = false, silent = false, second: isSecond = false }) {
    if (w.flight) return false;
    w.flight = { t0, real, demo, second: isSecond, reduced: reducedMotion, cd: L.createCountdown(reducedMotion) };
    if (silent && w.flight.cd.advance(w.clock - t0).some((ev) => ev.kind === 'go')) onGo(true); // joined late: what was already counted is not counted again, but the ignition still counts
    return true;
  }
  function onGo(silent = false) {
    const f = /** @type {NonNullable<typeof w.flight>} */ (w.flight);
    if (f.second && w.second) { const done = w.second.onDone; w.second = null; try { done?.(); } catch { /* the errand's hook must never stop a launch */ } }
    if (!silent) {
      sound.tick(true);
      sound.rumble();
      if (!f.demo) say('moon-go', phrase('moon.count.go')); // a demo's lift-off is only to watch: no toast, no count
    }
    if (!f.demo && !w.countedThisWalk) {
      w.countedThisWalk = true; // the journal's "Rocket Launch" page counts the walks a rocket was launched on
      try { progression?.recordSighting?.('mnlaunch'); } catch { /* a stand-in save */ }
    }
    if (f.real && perform({ kind: 'launch' })) {
      w.lastLaunchAt = f.t0;
      if (!silent) w.later.push({ at: w.clock + 5, fn: () => say('moon-sent', phrase('moon.launch.sent')) });
    }
  }
  // her own press on the big red button: a real launch with the postcard posted, else a free test launch
  function press() {
    if (w.flight) {
      if (w.flight.demo && !w.flight.real && norm().step === M.STEP.loaded && (w.clock - w.flight.t0) < L.countOf(reducedMotion)) w.flight.real = true; // she joined a demo's count: it is hers
      return;
    }
    startFlight({ t0: w.clock, real: norm().step === M.STEP.loaded, second: w.second?.stage === 2 });
  }

  function choose(/** @type {number} */ id) {
    if (w.second && norm().step >= M.STEP.replied) { // the second rocket's fresh stamp: not saved (the story's own stamp is kept)
      w.second.stage = 1;
      w.carryingCard = id;
      postcard.draw(id);
      sound.chirp?.();
      say('moon-card-got', phrase('moon.card.got'));
      return;
    }
    const effect = perform({ kind: 'stamp', id });
    if (effect === null && stampNow() !== id) return; // not at this step
    w.carryingCard = id;
    postcard.draw(id);
    sound.chirp?.();
    say('moon-card-got', phrase('moon.card.got'));
  }
  function post() {
    if (w.second && w.second.stage === 1 && norm().step >= M.STEP.replied) {
      w.second.stage = 2;
      w.carryingCard = -1;
      sound.click();
      say('moon-card-posted', phrase('moon.rocket.loaded'));
      return;
    }
    const effect = perform({ kind: 'load' });
    if (!effect) return;
    w.carryingCard = -1;
    sound.click();
    say('moon-card-posted', phrase('moon.rocket.loaded'));
  }

  return { startFlight, onGo, press, choose, post, startReply };
}
