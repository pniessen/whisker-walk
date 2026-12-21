// THE BOAT THAT MUST REACH THE TOP (Canal Lock's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?canallock=1 like the place). Nobody speaks: Tansy, the cottage cat, purrs, points and nods
// (her bubble: a crank, two hands, a rising bar, a lantern, a bowl); the windlass clanks, the gauge climbs, the lanterns glow. The four stages in order, any pace, always ending well:
//   1 Find the red crank in the reeds, fit it on the windlass      2 It takes two: wind the windlass, push the beam      3 The gauge rises: walk the steps up to the top      4 Light the three lanterns, fill Tansy's bowl at the cottage
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The lock's gates and the boat's ride are not built (the sim is a later slice): the story is on the ground. Tansy is the life's
// (src/world/canallocklife.js); the story only reads where she is. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import { canallockOn } from '../../canallockflag.js';
import './words.js';
import { BEAT, NUDGE_S, RISE_S, LIGHT_S, CRANK, WINDLASS, BEAM, POST_REACH, GAUGE, TOP, TOP_REACH, LANTERNS, LANTERN_REACH, BOWL, BOWL_REACH, beatAfter } from './beats.js';
import { crank, fittedCrank, gauge, lantern, bowl, bubble } from './props.js';
import { canallockCue } from './cue.js';
import { TANSY } from '../../world/canallocklifeplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.CRANK]: 'crank', [BEAT.TURN]: 'two', [BEAT.UP]: 'up', [BEAT.TOP]: 'lamp', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  if (!canallockOn()) return null; // (behind ?canallock=1: the place itself is only reached with it)
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, creak?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { state?: () => { tansy?: Pt } } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const tansyAt = () => session.areaLife?.state?.().tansy ?? TANSY.spot;

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const fitted = fittedCrank();
  fitted.group.position.set(WINDLASS.x, gy(WINDLASS), WINDLASS.z);
  host.add(fitted.group);
  const board = gauge();
  board.group.position.set(GAUGE.x, gy(GAUGE), GAUGE.z);
  host.add(board.group);
  const lamps = LANTERNS.map((p) => { const l = lantern(); l.group.position.set(p.x, gy(p), p.z); host.add(l.group); return l; });
  const dish = bowl();
  dish.group.position.set(BOWL.x, gy(BOWL), BOWL.z);
  host.add(dish.group);
  const bub = bubble();
  host.add(bub.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.CRANK);
  let idle = 0, clock = 0, riseT = -1, crankOut = false, isFitted = false, wound = false, beamed = false, topped = false, supper = false, told = -1;
  const lit = lamps.map(() => false), glowT = lamps.map(() => -1);
  const progress = () => { idle = 0; };

  function fit() {
    if (isFitted) return;
    host.removeItem('crank');
    crankOut = false;
    isFitted = true;
    fitted.show();
    fitted.turn(0.9);
    progress();
    say('use', at(WINDLASS, 1.2), { line: phrase('canallock.story.fit') });
    walk.audio?.creak?.(0.8);
  }
  function wind() {
    if (wound) return;
    wound = true;
    fitted.turn(2.6);
    progress();
    say('use', at(WINDLASS, 1.2), { line: phrase('canallock.story.wind') });
    walk.audio?.creak?.(1);
  }
  function push() {
    if (beamed) return;
    beamed = true;
    progress();
    say('use', at(BEAM, 1.2), { line: phrase('canallock.story.beam') });
    walk.audio?.creak?.(0.6);
  }
  let here = /** @type {Pt} */ (TANSY.spot);
  function lightNear() { const i = LANTERNS.findIndex((l, k) => !lit[k] && dist(here, l) <= LANTERN_REACH); if (i >= 0) light(i); }
  function light(/** @type {number} */ i) {
    if (lit[i]) return;
    lit[i] = true;
    glowT[i] = 0;
    progress();
    say('success', at(LANTERNS[i], 2), { line: lit.every(Boolean) ? phrase('canallock.story.lamps') : phrase('canallock.story.lamp') });
  }
  function fill() {
    if (supper) return;
    supper = true;
    dish.fill();
    progress();
    say('give', at(BOWL, 0.6), { line: phrase('canallock.story.supper') });
  }

  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.CRANK) { if (host.holding() === 'crank') host.removeItem('crank'); fit(); }
    else if (beat === BEAT.TURN) { if (!wound) wind(); else push(); }
    else if (beat === BEAT.UP) { topped = true; progress(); }
    else if (beat === BEAT.TOP) { const i = lit.indexOf(false); if (i >= 0) light(i); else fill(); }
  }

  // ---- the beats -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.TURN) walk.audio?.chime?.();
    else if (next === BEAT.UP) { riseT = 0; host.say(phrase('canallock.story.water')); }
    else if (next === BEAT.TOP) { walk.audio?.chime?.(); host.say(phrase('canallock.story.top')); }
    else if (next === BEAT.TOLD) { told = 0; walk.audio?.findChime?.(); }
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    here = p;
    if (beat === BEAT.CRANK && !isFitted && host.holding() === 'crank' && dist(p, WINDLASS) <= POST_REACH) return { text: phrase('canallock.prompt.fit'), run: fit };
    if (beat === BEAT.TURN) {
      if (!wound && dist(p, WINDLASS) <= POST_REACH) return { text: phrase('canallock.prompt.wind'), run: wind };
      if (wound && !beamed && dist(p, BEAM) <= POST_REACH) return { text: phrase('canallock.prompt.beam'), run: push };
      if (!wound && dist(p, BEAM) <= POST_REACH) return { text: phrase('canallock.prompt.beam'), run() { say('notyet', at(BEAM, 1.2), { line: phrase('canallock.story.notyet') }); } }; // (the windlass first: the beam answers "not yet")
    }
    if (beat === BEAT.TOP) {
      if (LANTERNS.some((l, k) => !lit[k] && dist(p, l) <= LANTERN_REACH)) return { text: phrase('canallock.prompt.lamp'), run: lightNear };
      if (lit.every(Boolean) && !supper && dist(p, BOWL) <= BOWL_REACH) return { text: phrase('canallock.prompt.bowl'), run: fill };
    }
    return null;
  }
  let gone = false;
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  const goals = () => {
    if (beat === BEAT.CRANK) return [host.holding() === 'crank' ? WINDLASS : CRANK];
    if (beat === BEAT.TURN) return [wound ? BEAM : WINDLASS];
    if (beat === BEAT.UP) return [TOP];
    if (beat === BEAT.TOP) return lit.every(Boolean) ? [BOWL] : LANTERNS.filter((_, i) => !lit[i]);
    return [];
  };

  host.say(phrase('canallock.story.look'));
  if (host.addItem({ id: 'crank', kind: 'ribbon', label: phrase('canallock.item.crank'), mesh: crank(), x: CRANK.x, z: CRANK.z })) crankOut = true;
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (beat === BEAT.CRANK && crankOut && host.holding() === 'crank') { crankOut = false; progress(); host.say(phrase('canallock.story.crank')); } // (picked up: a step forward)
      if (riseT >= 0 && riseT < RISE_S) { riseT += d; board.rise(reduced ? 1 : riseT / RISE_S); if (riseT >= RISE_S) board.rise(1); }
      if (beat === BEAT.UP && riseT >= RISE_S && dist(p, TOP) <= TOP_REACH) { topped = true; progress(); }
      glowT.forEach((g, i) => { if (g >= 0 && g < LIGHT_S) { glowT[i] = g + d; lamps[i].glowTo(reduced ? 1 : Math.min(1, glowT[i] / LIGHT_S)); } });
      if (told >= 0) { told += d; if (told >= 3 && told - d < 3) host.say(phrase('canallock.story.told')); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { fitted: isFitted, turned: wound && beamed, topped, supper });
      if (next !== beat) enter(next);
      // Tansy's bubble floats over her head, showing what she points at
      const k = tansyAt(), icon = ICON[/** @type {keyof typeof ICON} */ (beat)];
      bub.show(icon);
      bub.group.position.set(k.x, gy(k) + 1.0 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), k.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Tansy only points)
    cue: () => canallockCue({ beat, tansy: tansyAt(), holding: host.holding(), crankOut, wound, beamed, lit }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, fitted: isFitted, wound, beamed, risen: riseT >= RISE_S, topped, lit: [...lit], supper, crankOut, idle, told: told >= 0 }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
