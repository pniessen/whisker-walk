// THE BELLS OF THE VILLAGE (Alpine Village's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?alpine=1, the only way into the village). Nobody speaks: the cheesemakers wave and point
// (a bubble with a bell in it), the animals ring, the village bell tolls. Three animals have wandered off to the far meadows, one bell at a time, always in this order:
//   1 Bruna the cow (west meadow)   2 Heidi the goat (mid meadow)   3 the tan cow (east meadow): the bell rings until she is found; one press calls her, and she follows the cat's own steps to the pasture gate.
//   Home: the first starts a new cheese, the second makes the fountain sparkle, the third rings the village bell. Then it is told.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake, no paw: the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 120 seconds with nothing done and the story brings the animal home itself. The animal cannot be left behind (it waits and rings) and cannot be blocked (it only walks where the cat walked).
// A bell is a sound, so a child who looks away still finds the way; after 40 seconds a soft glow shows where it is, for a muted or deaf child. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, SHIMMER_S, TOLL_S, ringEvery, beatAfter, newFollow, followStep, stroll } from './rules.js';
import { ANIMALS, CALL_R, FOUND_R, HOME, HOME_R, BELL_POST, CHEESE, FOUNTAIN_AT } from './spots.js';
import { animal, shimmer, bubble, cheese, sparkle, villageBell } from './props.js';
import { alpineCue } from './cue.js';
import { CHEESEMAKER_DAIRY } from '../../world/alpinevillagelifeplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { state?: () => { cheesemakers?: Pt[] } } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const makerAt = () => session.areaLife?.state?.().cheesemakers?.[0] ?? CHEESEMAKER_DAIRY.spot;

  // ---- the things in the world: the three animals out in their meadows, the glow, the bubbles, the cheese, the sparkle, the village bell ---------------------------------------------------------------------------
  const herd = ANIMALS.map((def) => {
    const m = animal(/** @type {'cow' | 'goat'} */ (def.kind), def.look);
    host.add(m.group);
    return { def, m, pos: { x: def.at.x, z: def.at.z, yaw: Math.PI, moving: false }, phase: /** @type {'wait' | 'follow' | 'home'} */ ('wait'), follow: /** @type {ReturnType<typeof newFollow> | null} */ (null), seen: false, ringT: 0, amp: 0 };
  });
  const glow = shimmer();
  host.add(glow.group);
  const maker = bubble();
  host.add(maker.group);
  const over = bubble();
  host.add(over.group);
  const wheel = cheese();
  wheel.group.position.set(CHEESE.x, gy(CHEESE), CHEESE.z);
  host.add(wheel.group);
  const spray = sparkle();
  spray.group.position.set(FOUNTAIN_AT.x, gy(FOUNTAIN_AT) + 0.58, FOUNTAIN_AT.z);
  host.add(spray.group);
  const bell = villageBell();
  bell.group.position.set(BELL_POST.x, gy(BELL_POST), BELL_POST.z);
  host.add(bell.group);

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.BRUNA), homeCount = 0;
  let clock = 0, idle = 0, beatT = 0, toll = -1, tollRing = 0, thanked = false, gone = false;
  const cur = () => (beat <= BEAT.TAN ? herd[beat - 1] : null);

  const draw = (/** @type {(typeof herd)[number]} */ h) => {
    const p = h.pos;
    h.m.group.position.set(p.x, gy(p) + (p.moving && !reduced ? 0.03 * Math.abs(Math.sin(clock * 9)) : 0), p.z);
    h.m.group.rotation.y = p.yaw;
    h.m.ring(h.amp > 0.01 && !reduced ? h.amp * Math.sin(clock * 16) : 0);
  };
  herd.forEach(draw);

  function arrive(/** @type {(typeof herd)[number]} */ h) {
    h.phase = 'home'; h.follow = null;
    homeCount++;
    idle = 0; beatT = 0;
    walk.audio?.findChime?.();
    say('success', at(HOME, 1.2));
    if (homeCount === 1) { wheel.show(); host.say(phrase('alpine.story.home1')); host.say(phrase('alpine.story.next2')); }
    else if (homeCount === 2) { spray.show(); host.say(phrase('alpine.story.home2')); host.say(phrase('alpine.story.next3')); }
    else { toll = 0; host.say(phrase('alpine.story.home3')); }
    beat = beatAfter(homeCount);
  }
  function call(/** @type {(typeof herd)[number]} */ h, /** @type {Pt} */ cat) {
    h.phase = 'follow'; h.follow = newFollow(h.pos, cat);
    idle = 0;
    say('accept', at(h.pos, 1.2), { line: beat === BEAT.BRUNA ? phrase('alpine.story.call1') : beat === BEAT.HEIDI ? phrase('alpine.story.call2') : phrase('alpine.story.call3') });
  }
  function nudge() {
    const h = cur();
    if (!h) return;
    idle = 0;
    h.pos.x = HOME.x; h.pos.z = HOME.z; h.pos.moving = false;
    arrive(h);
  }

  /** What she is offered: calling the animal whose bell is ringing, when she stands near it. */
  function act(/** @type {Pt} */ p) {
    const h = cur();
    if (!h || h.phase !== 'wait' || dist(p, h.pos) > CALL_R) return null;
    return { text: beat === BEAT.BRUNA ? phrase('alpine.prompt.call1') : beat === BEAT.HEIDI ? phrase('alpine.prompt.call2') : phrase('alpine.prompt.call3'), run() { call(h, host.cat.position); } };
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  host.say(phrase('alpine.story.look'));
  const live = {
    targets: () => { const h = cur(); return h ? [h.phase === 'follow' ? HOME : h.pos].map((g) => ({ x: g.x, z: g.z })) : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d; idle += d; beatT += d;
      const h = cur();
      for (const a of herd) {
        a.amp = Math.max(0, a.amp - d * 0.5);
        if (a.phase === 'follow' && a.follow) {
          followStep(a.follow, p, d);
          Object.assign(a.pos, { x: a.follow.x, z: a.follow.z, yaw: a.follow.yaw, moving: a.follow.moving });
          if (a === h && dist(a.pos, HOME) <= HOME_R) arrive(a);
        } else if (a.phase === 'home') stroll(a.pos, a.def.rest, 1.8, d);
        draw(a);
      }
      // the bell of the animal still out: it rings, sooner as she nears
      if (h && h.phase === 'wait') {
        const far = dist(p, h.pos);
        h.ringT -= d;
        if (h.ringT <= 0) { h.ringT = ringEvery(far); h.amp = 0.5; walk.audio?.trill?.(h.def.pitch); }
        if (!h.seen && far <= FOUND_R) { h.seen = true; host.say(beat === BEAT.BRUNA ? phrase('alpine.story.found1') : beat === BEAT.HEIDI ? phrase('alpine.story.found2') : phrase('alpine.story.found3')); }
        glow.group.position.set(h.pos.x, gy(h.pos), h.pos.z);
        glow.show(beatT >= SHIMMER_S && far > CALL_R, clock, reduced);
        over.show(far <= FOUND_R + 6 ? 'bell' : null);
      } else { glow.show(false, clock, reduced); over.show(h?.phase === 'follow' ? 'home' : null); }
      if (h) over.group.position.set(h.pos.x, gy(h.pos) + 2.2 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), h.pos.z);
      // the cheesemaker points at the bell (and holds up the cheese when the village has rung)
      const mk = makerAt();
      maker.show(beat <= BEAT.TAN ? 'bell' : 'cheese');
      maker.group.position.set(mk.x, gy(mk) + 2.5 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2 + 1)), mk.z);
      spray.tick(clock, reduced);
      // the village bell
      if (toll >= 0 && toll < TOLL_S) {
        toll += d; tollRing += d;
        bell.lit(true);
        bell.swing(reduced ? 0.25 : 0.5 * Math.sin(clock * 5) * (1 - toll / TOLL_S));
        if (tollRing >= 1.2) { tollRing = 0; walk.audio?.findChime?.(); walk.audio?.chime?.(); }
        if (toll >= TOLL_S) { bell.lit(false); bell.swing(0); }
      } else if (toll >= TOLL_S && !thanked) { thanked = true; host.say(phrase('alpine.story.thanks')); }
      if (idle >= NUDGE_S && beat <= BEAT.TAN) nudge();
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow(/** @type {{ x: number, z: number }} */ p) { const h = cur(); if (h && h.phase === 'wait' && dist(p, h.pos) <= CALL_R + 3) call(h, p); }, // (calling out loud calls her, a little further than the press)
    cue: () => { const h = cur(); return alpineCue({ beat, animal: h ? h.pos : null, following: h?.phase === 'follow', caller: makerAt() }); },
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, home: homeCount, phases: herd.map((h) => h.phase), toll, idle, cheese: wheel.group.visible, fountain: spray.group.visible, shimmer: glow.group.visible }; },
    get herd() { return herd.map((h) => ({ ...h.pos, phase: h.phase })); },
  };
  running.now = live;
  return live;
}

export const story = { start };
