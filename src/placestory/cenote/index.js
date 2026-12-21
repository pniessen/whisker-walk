// THE BELL HAS NO ROPE (Cenote Pueblo's story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?cenote=1 with the world). Nobody speaks: Miel, the old honey-coloured village cat, points
// (her bubble: a cord, a hook, a handle, a bell), nods and hums; the swallows and the motmot are the place's own life. The beats in order, any pace, always ending well:
//   1 Say hello to Miel at the bell post   2 Walk down to the blue door: the dog sighs and the coil of cord is free; carry it up and hang it   3 The iron hook, at the iguana wall's far end: carry it up and hang it
//   4 The wooden handle floats in the wade band of the pool: carry it up the whole lane   5 Hang it on the cord: the bell rings once, plain and clear   6 The bell keeps its cord and rings whenever she presses
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// (The design tells it one stage a day; a day's wait needs a saved step, which is a save-format change, so all four stages are played in the one walk, at any pace.)
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. Miel is the story's own. No random number, no clock (the caller's dt). Reduced motion gives the end states (still rings, nothing swaying).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, ITEM_OF, NUDGE_S, HEAR, RING_S, POST, MIEL, GREET_REACH, POST_REACH, DOG_NEAR, CORD_AT, HOOK_AT, HANDLE_AT, OUT_AT, beatAfter } from './beats.js';
import { DOG } from '../../world/cenotelifeplan.js';
import { mielCat, cordCoil, ironHook, woodHandle, hangingCord, bubble, soundRings } from './props.js';
import { cenoteCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.MEET]: 'cord', [BEAT.CORD]: 'cord', [BEAT.HOOK]: 'hook', [BEAT.HANDLE]: 'handle', [BEAT.RING]: 'bell', [BEAT.TOLD]: null });
const MAKE = { cord: cordCoil, hook: ironHook, handle: woodHandle };
const LABEL = { cord: () => phrase('cenote.item.cord'), hook: () => phrase('cenote.item.hook'), handle: () => phrase('cenote.item.handle') };
const WHERE = { cord: CORD_AT, hook: HOOK_AT, handle: HANDLE_AT };
const ARM = 2.45; // metres up the post where the bell's arm is (cenotestageb.js drawPlaza)

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, peep?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff2c0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const cat = mielCat();
  host.add(cat.group);
  cat.group.position.set(MIEL.x, gy(MIEL), MIEL.z);
  const hung = hangingCord(ARM);
  hung.group.position.set(POST.x, gy(POST), POST.z + 0.4);
  host.add(hung.group);
  const bub = bubble();
  host.add(bub.group);
  const rings = soundRings();
  rings.group.position.set(POST.x, gy(POST) + 2.2, POST.z + 0.5);
  host.add(rings.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MEET);
  let idle = 0, clock = 0, chimed = 0, ringT = -1, dogSaid = false, floated = false;
  let met = false, corded = false, hooked = false, taken = false, rung = false, out = false;
  /** the thing lying out for this beat, and where */
  let lying = /** @type {string | null} */ (null), lyingAt = /** @type {Pt | null} */ (null);
  const progress = () => { idle = 0; };
  const holding = () => host.holding();

  /** Lay the beat's thing out in the world (replacing any other of the story's). */
  function lay(/** @type {'cord' | 'hook' | 'handle'} */ name, /** @type {Pt} */ p = WHERE[name]) {
    host.removeItem(name);
    lying = host.addItem({ id: name, kind: 'ribbon', label: LABEL[name](), mesh: MAKE[name](), x: p.x, z: p.z }) ? name : null;
    lyingAt = p;
  }
  function clear() { if (lying) host.removeItem(lying); lying = null; lyingAt = null; }
  function meet() {
    if (met) return;
    met = true; progress();
    say('success', at(MIEL, 0.8), { line: phrase('cenote.story.met') });
  }
  const hang = (/** @type {number} */ n, /** @type {string} */ line) => {
    clear(); progress();
    hung.show(n);
    say('give', at(POST, 1.6), { line });
    walk.audio?.findChime?.();
    sparkle(at(POST, 1.5), 0xfff2c0, 10);
  };
  function hangCord() { if (corded) return; corded = true; hang(1, phrase('cenote.story.cord')); }
  function hangHook() { if (hooked) return; hooked = true; hang(2, phrase('cenote.story.hook')); }
  function ring() {
    if (rung) { ringBell(); return; }
    rung = true; clear(); progress();
    hung.show(3);
    ringBell();
    say('success', at(POST, 2.2), { line: phrase('cenote.story.ring') });
    sparkle(at(POST, 2.2), 0xffe9a8, 16);
  }
  function ringBell() { ringT = 0; walk.audio?.chime?.(); walk.audio?.peep?.(0.7); }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0; out = false;
    if (next === BEAT.CORD) lay('cord');
    else if (next === BEAT.HOOK) lay('hook');
    else if (next === BEAT.HANDLE) lay('handle');
    else if (next === BEAT.TOLD) host.say(phrase('cenote.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. (A thing she is not carrying is set down by the post first; the next ninety seconds hang it.) */
  function nudge() {
    idle = 0;
    if (beat === BEAT.MEET) meet();
    else if (beat === BEAT.RING) { taken = true; ring(); }
    else if (!holding() && !out && lying && lyingAt) { lay(/** @type {'cord' | 'hook' | 'handle'} */ (lying), OUT_AT); out = true; host.say(phrase('cenote.story.out')); }
    else if (beat === BEAT.CORD) hangCord();
    else if (beat === BEAT.HOOK) hangHook();
    else if (beat === BEAT.HANDLE) { taken = true; clear(); }
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.MEET && dist(p, MIEL) <= GREET_REACH) return { text: phrase('cenote.prompt.greet'), run: meet };
    const nearPost = dist(p, POST) <= POST_REACH;
    if (beat === BEAT.CORD && holding() === 'cord' && nearPost) return { text: phrase('cenote.prompt.cord'), run: hangCord };
    if (beat === BEAT.HOOK && holding() === 'hook' && nearPost) return { text: phrase('cenote.prompt.hook'), run: hangHook };
    if (beat === BEAT.RING && holding() === 'handle' && nearPost) return { text: phrase('cenote.prompt.handle'), run: ring };
    if (beat === BEAT.TOLD && nearPost) return { text: phrase('cenote.prompt.ring'), run: () => { ringBell(); say('use', at(POST, 2.2), { line: phrase('cenote.story.again') }); } };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.MEET) return [MIEL];
    if (beat === BEAT.TOLD) return [];
    return [holding() === ITEM_OF[/** @type {keyof typeof ITEM_OF} */ (beat)] ? POST : lyingAt ?? POST];
  };

  host.say(phrase('cenote.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // Miel turns her head toward the cat, and her tail sways (still under reduced motion)
      cat.group.rotation.y = Math.atan2(p.x - MIEL.x, p.z - MIEL.z);
      cat.look(0);
      cat.tail(reduced ? 0 : 0.3 * Math.sin(clock * 1.4));
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.MEET ? MIEL : lyingAt && holding() !== ITEM_OF[/** @type {keyof typeof ITEM_OF} */ (beat)] ? lyingAt : null;
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      // the dog, once: she sighs and rolls over as the cat comes softly by (the life's own dog; she never gets up)
      if (beat === BEAT.CORD && !dogSaid && dist(p, DOG) <= DOG_NEAR) { dogSaid = true; progress(); host.say(phrase('cenote.story.dog')); }
      if (beat === BEAT.HANDLE && !floated && lyingAt && dist(p, lyingAt) <= 6) { floated = true; progress(); host.say(phrase('cenote.story.floats')); } // (the line comes as she nears the pool)
      // taking the handle is the end of its beat: she has it in her mouth and the lane to climb
      if (beat === BEAT.HANDLE && holding() === 'handle' && !taken) { taken = true; progress(); host.say(phrase('cenote.story.handle')); }
      if (beat === BEAT.RING && holding() !== 'handle' && !lying && !rung && !out) lay('handle', lyingAt ?? HANDLE_AT); // (the handle is hers to carry: if the story took it away, it lies again)
      if (ringT >= 0) { ringT += d / RING_S; if (ringT >= 1) ringT = -1; }
          rings.set(ringT, reduced);
      hung.swing(ringT >= 0 && !reduced ? 0.22 * Math.sin(clock * 9) * (1 - ringT) : 0);
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { met, corded, hooked, taken, rung });
      if (after !== beat) enter(after);
      // Miel's bubble floats over what she points at
      const spot = beat === BEAT.CORD || beat === BEAT.HOOK || beat === BEAT.HANDLE ? (holding() ? at(POST, 3.4) : at(lyingAt ?? POST, 2.2)) : beat === BEAT.RING ? at(POST, 3.4) : at(MIEL, 1.5);
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Miel only points)
    cue: () => cenoteCue({ beat, miel: MIEL, holding: holding(), lying, at: lyingAt }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get miel() { return MIEL; },
    get ringing() { return ringT >= 0; },
    get state() { return { beat, met, corded, hooked, taken, rung, idle, floated }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
