// THE JAR IN THE THREAD GARDEN (Silverleaf's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?silverleaf=1 with the world). Nobody speaks: Saffron, the cream harbour cat, points
// (her bubble: a jar, an up-arrow, a flame), nods and hums; the hill rings. The beats in order, any pace, always ending well:
//   1 Say hello to Saffron on the quay      2 Climb the Tumble Yard to the Overlook: the maze lies open below      3 Walk into the Thread Garden (a blue thread follows her) and take the jar from the stone bowl
//   4 Carry it back along the thread (it reels in) to Saffron at the gate      5 Carry it up to the amphitheatre's stage and pour it into the stone lamp: it lights once
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. Saffron is the story's own (the place has no life yet: no goats, owl or boat here; they are a later slice).
// No random number, no clock (the caller's dt). Reduced motion gives the end states (the lamp lit at once, nothing swaying).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, GLOW_S, SAFFRON_QUAY, SAFFRON_GATE, SAFFRON_STAGE, GREET_REACH, OVERLOOK_AT, OVERLOOK_UP, GATE, BOWL, JAR, JAR_OUT, JAR_STAGE, SHOW_REACH, LAMP, LAMP_REACH, threadStep, beatAfter } from './beats.js';
import { saffronCat, jar, lamp, bubble, threadRibbon } from './props.js';
import { silverleafCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.QUAY]: 'jar', [BEAT.OVERLOOK]: 'up', [BEAT.THREAD]: 'jar', [BEAT.HOME]: 'jar', [BEAT.NIGHT]: 'flame', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff2c0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const cat = saffronCat();
  host.add(cat.group);
  let where = /** @type {Pt} */ (SAFFRON_QUAY);
  const seat = (/** @type {Pt} */ p) => { where = p; cat.group.position.set(p.x, gy(p), p.z); };
  seat(SAFFRON_QUAY);
  const stoneLamp = lamp();
  stoneLamp.group.position.set(LAMP.x, gy(LAMP), LAMP.z);
  host.add(stoneLamp.group);
  const bub = bubble();
  host.add(bub.group);
  const thread = threadRibbon();
  host.add(thread.mesh);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.QUAY);
  let idle = 0, clock = 0, chimed = 0, lit = -1, said = false;
  let met = false, looked = false, jarTaken = false, shown = false, poured = false, jarOut = false;
  let jarAt = /** @type {Pt | null} */ (null);
  let points = /** @type {readonly { x: number, z: number }[]} */ ([]);
  const progress = () => { idle = 0; };
  const holdingJar = () => host.holding() === 'jar';
  const baseY = gy({ x: GATE.x, z: -18 }); // the maze's own floor, so the Overlook's two metres can be seen

  /** Set the jar down in the world (replacing any other of the story's). */
  function placeJar(/** @type {Pt} */ p) {
    host.removeItem('jar');
    jarOut = host.addItem({ id: 'jar', kind: 'ribbon', label: phrase('silverleaf.item.jar'), mesh: jar(), x: p.x, z: p.z });
    jarAt = p;
  }
  function meet() {
    if (met) return;
    met = true; progress();
    const k = at(where, 0.7);
    say('success', k, { line: phrase('silverleaf.story.met') });
  }
  function overlooked() {
    if (looked) return;
    looked = true; progress();
    walk.audio?.chime?.();
    host.say(phrase('silverleaf.story.overlook'));
  }
  function takeJar() {
    if (jarTaken) return;
    jarTaken = true; progress();
    say('take', at(BOWL, 0.8), { line: phrase('silverleaf.story.jar') });
  }
  function showJar() {
    if (shown) return;
    shown = true; progress();
    say('give', at(where, 0.8), { line: phrase('silverleaf.story.show') });
    walk.audio?.findChime?.();
  }
  function pour() {
    if (poured) return;
    poured = true; progress();
    host.removeItem('jar'); jarAt = null; jarOut = false;
    lit = 0;
    say('success', at(LAMP, 1.0), { line: phrase('silverleaf.story.pour') });
    walk.audio?.findChime?.();
    sparkle(at(LAMP, 1.3), 0xffe9a8, 16);
    sparkle(at(LAMP, 1.0), 0xffffff, 10);
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.THREAD) placeJar(JAR);
    else if (next === BEAT.HOME) { seat(SAFFRON_GATE); host.say(phrase('silverleaf.story.out')); }
    else if (next === BEAT.NIGHT) {
      seat(SAFFRON_STAGE); points = []; thread.set(points, (x, z) => host.ground.y(x, z));
      if (!holdingJar()) placeJar(JAR_STAGE);
      host.say(phrase('silverleaf.story.stage'));
    } else if (next === BEAT.TOLD) host.say(phrase('silverleaf.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.QUAY) meet();
    else if (beat === BEAT.OVERLOOK) overlooked();
    else if (beat === BEAT.THREAD) { placeJar(JAR_OUT); host.say(phrase('silverleaf.story.out')); jarTaken = true; }
    else if (beat === BEAT.HOME) showJar();
    else if (beat === BEAT.NIGHT) pour();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.QUAY && !met && dist(p, where) <= GREET_REACH) return { text: phrase('silverleaf.prompt.greet'), run: meet };
    if (beat === BEAT.HOME && !shown && holdingJar() && dist(p, where) <= SHOW_REACH) return { text: phrase('silverleaf.prompt.jar'), run: showJar };
    if (beat === BEAT.NIGHT && !poured && holdingJar() && dist(p, LAMP) <= LAMP_REACH) return { text: phrase('silverleaf.prompt.lamp'), run: pour };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.QUAY) return [where];
    if (beat === BEAT.OVERLOOK) return [OVERLOOK_AT];
    if (beat === BEAT.THREAD) return [holdingJar() ? GATE : jarAt ?? BOWL];
    if (beat === BEAT.HOME) return [holdingJar() ? where : jarAt ?? where];
    return beat === BEAT.NIGHT ? [holdingJar() ? LAMP : jarAt ?? LAMP] : [];
  };

  host.say(phrase('silverleaf.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // Saffron turns her head toward the cat when it is near, and her tail sways (still under reduced motion)
      const toCat = Math.atan2(p.x - where.x, p.z - where.z);
      cat.group.rotation.y = toCat;
      cat.look(0);
      cat.tail(reduced ? 0 : 0.35 * Math.sin(clock * 1.6));
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.QUAY ? where : beat === BEAT.OVERLOOK ? OVERLOOK_AT : beat === BEAT.THREAD ? BOWL : null;
      if (next && !chimed && dist(p, next) <= HEAR && (beat !== BEAT.OVERLOOK || gy(p) - baseY > 0.3)) { chimed = 1; walk.audio?.chime?.(); }
      if (beat === BEAT.OVERLOOK && !looked && p.x > OVERLOOK_AT.x - 10 && p.x < OVERLOOK_AT.x + 10 && p.z < -23 && p.z > -28 && gy(p) - baseY >= OVERLOOK_UP) overlooked();
      // the thread: laid behind her inside the garden while the jar is not yet taken, and reeled in as she walks back with it
      const holds = holdingJar();
      if (holds && beat === BEAT.THREAD && !jarTaken) takeJar();
      if (beat === BEAT.THREAD || beat === BEAT.HOME) {
        const before = points.length;
        points = threadStep(points, p, holds || jarTaken);
        if (points.length !== before) thread.set(points, (x, z) => host.ground.y(x, z));
        if (!said && points.length > 2) { said = true; host.say(phrase('silverleaf.story.thread')); }
      }
      if (lit >= 0) {
        lit = Math.min(GLOW_S, lit + d);
        stoneLamp.light(reduced ? 1 : lit / GLOW_S, reduced ? 0 : 0.2 * Math.sin(clock * 5));
      }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { met, looked, jarTaken, shown, poured });
      if (after !== beat) enter(after);
      // Saffron's bubble floats over what she points at
      const spot = beat === BEAT.OVERLOOK ? at(OVERLOOK_AT, 3.4) : beat === BEAT.THREAD ? at(BOWL, 1.9) : beat === BEAT.NIGHT ? at(LAMP, 2.1) : at(where, 1.3);
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Saffron only points)
    cue: () => silverleafCue({ beat, saffron: where, holding: host.holding(), jarOut, jarAt }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get saffron() { return where; },
    get thread() { return points.length; },
    get state() { return { beat, met, looked, jarTaken, shown, poured, jarOut, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
