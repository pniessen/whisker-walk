// THE STORKS COME HOME (Tulip Polder's story, design section 5; a lazy chunk on the place story host, docs/story-host.md; on for everyone; ?polder=0 turns it off). Nobody speaks beyond the design's own two lines:
// Wiek, the mill's cat, points (her bubble: a rope, a windvane, a nest of twigs, a stork), the winch creaks, the pinwheel spins. The four stages in order, any pace, always ending well:
//   1 Pull the brake rope by the mill door      2 Turn the winch wheel: the windvane swings, the pinwheel spins      3 Carry a wheel of twigs from under the windvane to the stork pole      4 Sit on the bench by the pole beside Wiek: the storks come home
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The cast is the life's (src/world/polderlife.js: its `story` hooks keep the storks away until stage 4 and put Wiek on the bench);
// the story only asks. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, TURN_S, LANDED_S, WIND_YAW, ROPE, ROPE_REACH, WHEEL, WHEEL_REACH, VANE, TWIGS, TWIGS_REACH, NEST_FOOT, NEST_REACH, BENCH, BENCH_REACH, WIEK_SEAT, beatAfter } from './beats.js';
import { brakeRope, winchWheel, windvane, twigWheel, bench, bubble } from './props.js';
import { polderCue } from './cue.js';
import { STORK_POLE } from '../../world/polderplan.js';
import { WIEK } from '../../world/tulippolderlifeplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { storks(m: 'away' | 'fly' | 'home' | null): void, flown(): number, wiek(at: { x: number, y: number, z: number } | null): void }, state?: () => { wiek: Pt } }} PolderLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.ROPE]: 'rope', [BEAT.WIND]: 'wind', [BEAT.NEST]: 'twigs', [BEAT.STORKS]: 'stork', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, creak?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: PolderLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const life = () => session.areaLife?.story ? session.areaLife : null;
  const wiekAt = () => { const w = session.areaLife?.state?.().wiek; return w ? { x: w.x, z: w.z } : WIEK.spot; };

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const rope = brakeRope();
  rope.group.position.set(ROPE.x, gy(ROPE), ROPE.z);
  host.add(rope.group);
  const wheel = winchWheel();
  wheel.group.position.set(WHEEL.x, gy(WHEEL), WHEEL.z);
  host.add(wheel.group);
  const vane = windvane();
  vane.group.position.set(VANE.x, gy(VANE), VANE.z);
  host.add(vane.group);
  const nest = host.add(twigWheel());
  nest.position.set(STORK_POLE.x, STORK_POLE.h, STORK_POLE.z - 0.65); // (under the spot where the storks stand, STORK_NEST)
  nest.visible = false;
  const seat = host.add(bench());
  seat.position.set(BENCH.x, gy(BENCH), BENCH.z); seat.rotation.y = Math.atan2(NEST_FOOT.z - BENCH.z, BENCH.x - NEST_FOOT.x); // (facing the nest)
  const bub = bubble();
  host.add(bub.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.ROPE);
  let idle = 0, clock = 0, pullT = -1, turnT = -1, roped = false, winded = false, nested = false, landed = false, sat = false, twigsOut = false;
  const progress = () => { idle = 0; };
  life()?.story?.storks('away');

  function pullRope() {
    if (roped) return;
    roped = true; pullT = 0; progress();
    walk.audio?.creak?.(0.6);
    say('use', at(ROPE, 1.6), { line: phrase('polder.story.rope') });
  }
  function turnWheel() {
    if (turnT >= 0) return;
    turnT = 0; progress();
    walk.audio?.creak?.(0.6);
    say('use', at(WHEEL, 1.4), { line: phrase('polder.story.wheel') });
  }
  function placeNest() {
    if (nested) return;
    if (twigsOut || host.holding() === 'twigs') host.removeItem('twigs');
    twigsOut = false; nested = true; nest.visible = true; progress();
    say('give', { x: STORK_POLE.x, y: STORK_POLE.h + 0.6, z: STORK_POLE.z }, { line: phrase('polder.story.nest') });
  }
  function sitDown() {
    if (sat) return;
    sat = true; progress();
    life()?.story?.storks('fly');
    say('success', at(BENCH, 1), { line: phrase('polder.story.bench') });
    host.say(phrase('polder.story.fly'));
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.NEST) { if (host.addItem({ id: 'twigs', kind: 'ribbon', label: phrase('polder.item.twigs'), mesh: twigWheel(), x: TWIGS.x, z: TWIGS.z, reach: TWIGS_REACH })) twigsOut = true; }
    else if (next === BEAT.STORKS) life()?.story?.wiek({ x: WIEK_SEAT.x, y: gy(WIEK_SEAT), z: WIEK_SEAT.z }); // (she has gone ahead, to the bench by the pole)
    else if (next === BEAT.TOLD) { life()?.story?.storks('home'); walk.audio?.findChime?.(); host.say(phrase('polder.story.home')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.ROPE) pullRope();
    else if (beat === BEAT.WIND) turnWheel();
    else if (beat === BEAT.NEST) placeNest();
    else if (beat === BEAT.STORKS) sitDown();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.ROPE && !roped && dist(p, ROPE) <= ROPE_REACH) return { text: phrase('polder.prompt.rope'), run: pullRope };
    if (beat === BEAT.WIND && turnT < 0 && dist(p, WHEEL) <= WHEEL_REACH) return { text: phrase('polder.prompt.wheel'), run: turnWheel };
    if (beat === BEAT.NEST && host.holding() === 'twigs' && dist(p, NEST_FOOT) <= NEST_REACH) return { text: phrase('polder.prompt.nest'), run: placeNest };
    if (beat === BEAT.STORKS && !sat && dist(p, BENCH) <= BENCH_REACH) return { text: phrase('polder.prompt.bench'), run: sitDown };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false, twigsSaid = false;
  const goals = () => {
    if (beat === BEAT.ROPE) return [wiekAt(), ROPE];
    if (beat === BEAT.WIND) return [WHEEL];
    if (beat === BEAT.NEST) return [host.holding() === 'twigs' ? NEST_FOOT : TWIGS];
    return beat === BEAT.STORKS && !sat ? [BENCH] : [];
  };

  host.say(phrase('polder.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ _p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (pullT >= 0 && pullT < 1) { pullT += d; rope.pull(reduced ? 0 : pullT); }
      if (turnT >= 0 && !winded) {
        turnT += d;
        const k = reduced ? 1 : Math.min(1, turnT / TURN_S);
        wheel.turn(k * Math.PI * 2);
        vane.swing(WIND_YAW * k);
        if (k >= 1) { winded = true; progress(); say('success', at(VANE, 3), { line: phrase('polder.story.spin') }); }
      }
      if (winded && !reduced) vane.spin(clock * 3);
      if (beat === BEAT.NEST && !twigsSaid && host.holding() === 'twigs') { twigsSaid = true; idle = 0; host.say(phrase('polder.story.twigs')); }
      if (sat && !landed && (reduced || (life()?.story?.flown() ?? LANDED_S) >= LANDED_S)) landed = true;
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { rope: roped, wind: winded, nest: nested, landed });
      if (next !== beat) enter(next);
      // Wiek's bubble floats over her head, showing what she points at
      const w = beat === BEAT.STORKS || beat === BEAT.TOLD ? WIEK_SEAT : wiekAt();
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(w.x, gy(w) + 1.2 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), w.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Wiek only points)
    cue: () => polderCue({ beat, wiek: beat === BEAT.STORKS || beat === BEAT.TOLD ? WIEK_SEAT : wiekAt(), holding: host.holding(), twigsOut, sat }),
    dispose() {
      gone = true;
      life()?.story?.storks(null);
      life()?.story?.wiek(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, roped, winded, nested, sat, landed, twigsOut, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
