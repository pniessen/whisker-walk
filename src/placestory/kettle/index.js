// THREE HELLOS (Geyser Basin's story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?kettle=1 with the world). Nobody speaks: Ranger Ivy points, hums and nods (her bubble: a paw, a puff,
// the big plume, a stamp), the vents say hello with a bigger puff and a chime, and everyone on the deck cheers. The beats, any pace, always ending well (beats.js has the list). WALK-SCOPED: nothing is saved (no record, no step,
// no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, no countdown, no real time, and a missed day costs nothing. It cannot stall: 90 seconds without
// a step forward and the story takes the next step itself. The steam is the walk's own particle burst (session.fx.burst, the one shared particle machinery every place uses; the basin has no weather Points of its own yet): no mesh of ours, a few short-lived bursts only while a vent or the big one puffs, held still by reduced motion.
// No random number, no clock (the caller's dt): the vents' own beats come from the host's seeded stream, so the same walk makes the same beats.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, PUFF_S, REACH, SIGN_REACH, MUD_R, GEYSER_S, GEYSER_TOTAL, GEYSER_TOP, IVY_AT, DECK_RANGER_AT, SIGN_AT, GEYSER_AT, MUD_AT, DECK_AT, HELLO_SPOTS, onDeck, plateAt, ventBeats, helloOrder, plumeAt, beatAfter } from './beats.js';
import { bubble, plateGlow } from './props.js';
import { kettleCue } from './cue.js';
import { erupt } from '../../world/kettleerupt.js'; // the plume the life draws reads this (kettleplume.js)

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const STEAM = 0xf2efe6;
const VENT_TOP = 0.7; // metres: the small vents' mouths
const SMALL = { ttl: 1.8, gravity: 0, speed: 1, size: 0.34 }, BIG = { ttl: 2, gravity: 0, speed: 1.8, size: 0.6 }, PLUME = { ttl: 2, gravity: 0, speed: 2.6, size: 1.3 }; // (steam: soft, big motes, no fall)
const PLUME_EVERY = 0.45; // seconds between two bursts of the big one (one burst at a time: at most three or so alive together, so the plume never costs more than a few short-lived draws)
const CONFETTI = [0xffffff, 0xffd98a, 0x8fd0c4, 0xff9fc8];

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { trill?: (v?: number, p?: number) => void, chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const fx = () => /** @type {{ fx?: { burst(at: object, color: number, count?: number, opts?: object): void } }} */ (host.session).fx;
  const puff = (/** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ count, /** @type {object} */ opts = SMALL) => fx()?.burst(p, STEAM, count, opts);

  // ---- the things she finds in the world: Ivy's bubble and the glow on each plate ----------------------------------------------------------------------------------------------------------------
  const bubble_ = bubble();
  host.add(bubble_.group);
  const glows = HELLO_SPOTS.map((s, i) => { const g = plateGlow(s.plate, gy(s.plate) + 0.07, i); host.add(g.mesh); return g; });

  // ---- the story's state (in memory only) ----------------------------------------------------------------------------------------------------------------------------------------------------
  const periods = ventBeats(host.rng), order = helloOrder(host.rng);
  let beat = /** @type {number} */ (BEAT.HUT);
  let idle = 0, clock = 0, geyserT = -1, cheered = false, wasOnDeck = false, mudSaid = false;
  let greeted = false, geyserDone = false, stamped = false, lastPlate = -1;
  const held = [0, 0, 0], lit = [false, false, false], paused = [false, false, false];
  const ventNext = periods.slice(); // each vent's next small puff, in clock seconds
  const progress = () => { idle = 0; };
  const hellos = () => lit.filter(Boolean).length;
  const nextPlate = () => order.find((i) => !lit[i]) ?? order[0];

  // ---- the deeds -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function greet() {
    if (greeted) return;
    greeted = true; progress();
    walk.audio?.trill?.(0.35, 0.8);
    say('look', at(IVY_AT, 1.4));
    host.say(phrase('kettle.story.greeted'));
  }
  function stamp() {
    if (stamped) return;
    stamped = true; progress();
    walk.audio?.findChime?.();
    say('success', at(DECK_RANGER_AT, 1.2));
    for (const c of CONFETTI) fx()?.burst(at(DECK_RANGER_AT, 1.6), c, 8);
  }
  function readSign() {
    progress();
    walk.audio?.trill?.(0.3, 0.9);
    say('look', at(SIGN_AT, 1.4));
    host.say(phrase('kettle.story.sign'));
  }
  function hello(/** @type {number} */ i) {
    if (lit[i]) return;
    lit[i] = true; held[i] = PUFF_S; progress();
    walk.audio?.findChime?.();
    puff(at(HELLO_SPOTS[i].vent, VENT_TOP + 0.2), 44, BIG); // the bigger puff
    say('success', at(HELLO_SPOTS[i].vent, 1.4));
    host.say(hellos() === 1 ? phrase('kettle.story.hello1') : hellos() === 2 ? phrase('kettle.story.hello2') : phrase('kettle.story.hello3'));
    if (hellos() >= 3) { walk.audio?.chime?.(); walk.audio?.trill?.(0.5, 0.5); host.say(phrase('kettle.story.horn')); } // (the hut's horn, far off, is a chime and a trill)
  }
  function goGeyser() {
    if (geyserT >= 0) return;
    geyserT = 0; cheered = false; progress();
    walk.audio?.trill?.(0.6, 0.4);
    host.say(phrase('kettle.story.deck'));
  }
  function cheer() {
    cheered = true;
    walk.audio?.chime?.();
    walk.audio?.findChime?.();
    for (const c of CONFETTI) fx()?.burst(at(DECK_RANGER_AT, 1.6), c, 8);
    say('success', at(DECK_RANGER_AT, 1.2));
    host.say(phrase('kettle.story.cheer'));
  }

  // ---- the beats --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.HELLOS) host.say(phrase('kettle.story.plate'));
    else if (next === BEAT.TOLD) host.say(phrase('kettle.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HUT) greet();
    else if (beat === BEAT.HELLOS) hello(nextPlate());
    else if (beat === BEAT.BIG) { if (!geyserDone && geyserT < 0) goGeyser(); else if (geyserDone) stamp(); }
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.HUT && !greeted && dist(p, IVY_AT) <= REACH) return { text: phrase('kettle.prompt.greet'), run: greet };
    if (beat === BEAT.BIG && geyserDone && !stamped && dist(p, DECK_RANGER_AT) <= REACH) return { text: phrase('kettle.prompt.stamp'), run: stamp };
    if (dist(p, SIGN_AT) <= SIGN_REACH) return { text: phrase('kettle.prompt.sign'), run: readSign };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.HUT) return [IVY_AT];
    if (beat === BEAT.HELLOS) return [HELLO_SPOTS[nextPlate()].plate];
    if (beat === BEAT.BIG) return [geyserDone ? DECK_RANGER_AT : DECK_AT];
    return [];
  };

  host.say(phrase('kettle.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;

      // the three small vents keep their own beats (a small puff each; steam only, nothing else moves)
      HELLO_SPOTS.forEach((s, i) => { if (clock >= ventNext[i]) { ventNext[i] = clock + periods[i]; puff(at(s.vent, VENT_TOP), 12); } });

      // the paw plates: one puff of standing, any plate in any order; stepping off pauses it, nothing resets
      const on = beat >= BEAT.HELLOS ? plateAt(p) : -1;
      if (on >= 0 && !lit[on]) {
        held[on] = Math.min(PUFF_S, held[on] + d); paused[on] = false; progress();
        if (held[on] >= PUFF_S) hello(on);
      }
      if (lastPlate >= 0 && lastPlate !== on && !lit[lastPlate] && held[lastPlate] > 0 && !paused[lastPlate]) { paused[lastPlate] = true; host.say(phrase('kettle.story.pause')); }
      lastPlate = on;
      glows.forEach((g, i) => g.fill(lit[i] ? 1 : held[i] > 0 ? (reduced ? 0.5 : 0.15 + 0.7 * (held[i] / PUFF_S)) : 0));

      // the big one: it goes when she stands on the deck (once the three have said hello), and it waits for her; nothing here is timed against her
      const deck = onDeck(p);
      if (beat >= BEAT.BIG && deck && !wasOnDeck && geyserT < 0) goGeyser();
      wasOnDeck = deck;
      if (geyserT >= 0) {
        const before = geyserT;
        geyserT += d;
        erupt.level = plumeAt(geyserT); erupt.t = geyserT;
        if (Math.floor(before / PLUME_EVERY) !== Math.floor(geyserT / PLUME_EVERY)) {
          const h = plumeAt(geyserT) * GEYSER_TOP;
          puff(at(GEYSER_AT, Math.max(0.8, h * [0.3, 0.65, 1][Math.floor(geyserT / PLUME_EVERY) % 3])), 48, PLUME);
        }
        if (!cheered && geyserT >= GEYSER_S.up) cheer();
        if (geyserT >= GEYSER_TOTAL) { erupt.level = 0; erupt.t = 0; geyserT = -1; geyserDone = true; progress(); }
      }

      // a gag: the mud pots say plop (a line, once)
      if (!mudSaid && dist(p, MUD_AT) <= MUD_R) { mudSaid = true; host.say(phrase('kettle.story.mud')); }

      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { greeted, hellos: hellos(), geyserDone, stamped });
      if (after !== beat) enter(after);

      // Ivy's bubble floats over what she points at: Ivy, the next plate's vent, the deck, the ranger with the stamp
      let spot = at(IVY_AT, 2.1), icon = /** @type {'paw' | 'puff' | 'plume' | 'stamp' | null} */ ('paw');
      if (beat === BEAT.HELLOS) { spot = at(HELLO_SPOTS[nextPlate()].vent, 2.3); icon = 'puff'; }
      else if (beat === BEAT.BIG) { spot = geyserDone ? at(DECK_RANGER_AT, 2.1) : at(DECK_AT, 2.3); icon = geyserDone ? 'stamp' : 'plume'; }
      else if (beat === BEAT.TOLD) icon = null;
      bubble_.show(icon);
      bubble_.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Ivy only hums)
    cue: () => kettleCue({ beat, next: nextPlate(), geyserDone }),
    dispose() {
      gone = true;
      erupt.level = 0; erupt.t = 0;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, greeted, hellos: hellos(), lit: lit.slice(), held: held.slice(), geyserT, geyserDone, stamped, idle, order: order.slice(), periods: periods.slice() }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
