// THE SLOW AFTERNOON (Lavender Valley's story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?lavender=1 with the world). Nobody speaks: the unnamed apprentice points and waves (the life's own figure),
// a lead bee hums on ahead, the village bell rings; their bubble shows a bunch, a barn, a bee, a bench. The beats in order, any pace, always ending well:
//   1 Take a cut bunch from the basket and hang it on the barn's rack      2 Follow the lead bee through the rows to the hollow olive      3 Sit still on the marked row until the bees settle and one lands on her paw      4 Walk up to the view bench
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the afternoon plays again on every walk; "one stage a day" waits for the save step. No danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. No random number, no clock (the caller's dt). Reduced motion gives the end states (no bobbing).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, SETTLE_S, STILL_MOVE, HEAR, BASKET, APPRENTICE, RACK, RACK_REACH, ROUTE, HOLLOW, HOLLOW_REACH, ROW, ROW_REACH, VIEW, VIEW_REACH, beatAfter, beeStep, settleStep } from './beats.js';
import { bunch, bee, bubble } from './props.js';
import { lavenderCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.BUNCH]: 'bunch', [BEAT.BEES]: 'bee', [BEAT.SIT]: 'bee', [BEAT.BENCH]: 'bench', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xe8d8ff, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };
  const apprenticeAt = () => /** @type {Pt} */ (/** @type {{ areaLife?: { state?: () => { apprentice?: Pt } } }} */ (host.session).areaLife?.state?.().apprentice ?? APPRENTICE);

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const lead = bee();
  lead.scale.setScalar(2.6); // (bigger than the life's bees, so the one to follow reads across the rows)
  host.add(lead);
  const bub = bubble();
  host.add(bub.group);
  const paw = bee(); // the one that lands on her paw
  paw.visible = false;
  paw.scale.setScalar(0.7); // (a tiny one, on her paw: not the lead bee's size)
  host.add(paw);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.BUNCH);
  let idle = 0, clock = 0, chimed = 0, said = false;
  let hung = false, found = false, settled = false, viewed = false, sitting = false, still = 0, onPaw = 0;
  let bunchAt = /** @type {Pt | null} */ (null);
  let sitFrom = /** @type {Pt | null} */ (null);
  let beeNow = { x: ROUTE[0].x, z: ROUTE[0].z, i: 0 };
  const progress = () => { idle = 0; };
  const holding = () => host.holding() === 'bunch';
  const putBee = () => { lead.position.set(beeNow.x, gy(beeNow) + 1.1 + (reduced ? 0 : 0.12 * Math.sin(clock * 3)), beeNow.z); };

  /** Set the bunch down in the world (replacing any other of the story's). */
  function placeBunch(/** @type {Pt} */ p) {
    host.removeItem('bunch');
    host.addItem({ id: 'bunch', kind: 'ribbon', label: phrase('lavender.item.bunch'), mesh: bunch(), x: p.x, z: p.z });
    bunchAt = p;
  }
  function hang() {
    if (hung) return;
    hung = true; progress();
    host.removeItem('bunch'); bunchAt = null;
    say('give', at(RACK, 1.2), { line: phrase('lavender.story.hung') });
    walk.audio?.findChime?.();
    sparkle(at(RACK, 1.4));
  }
  function arrive() {
    if (found) return;
    found = true; progress();
    walk.audio?.chime?.();
    say('success', at(HOLLOW, 1.2), { line: phrase('lavender.story.found') });
  }
  function sit(/** @type {Pt} */ p) {
    if (sitting) return;
    sitting = true; progress();
    sitFrom = { x: p.x, z: p.z };
    say('look', at(ROW, 0.8), { line: phrase('lavender.story.sitting') });
  }
  function settle() {
    if (settled) return;
    settled = true; progress();
    onPaw = 1;
    say('success', at(ROW, 0.8), { line: phrase('lavender.story.settled') });
    walk.audio?.findChime?.();
    sparkle(at(ROW, 0.7), 0xfff2c0);
  }
  function view() {
    if (viewed) return;
    viewed = true; progress();
    walk.audio?.chime?.();
    say('success', at(VIEW, 1.4), { line: phrase('lavender.story.told') });
    sparkle(at(VIEW, 1.4), 0xffe9a8, 16);
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.BEES) { beeNow = { x: ROUTE[0].x, z: ROUTE[0].z, i: 0 }; host.say(phrase('lavender.story.bee')); }
    else if (next === BEAT.SIT) host.say(phrase('lavender.story.sit'));
    else if (next === BEAT.BENCH) { sitting = false; host.say(phrase('lavender.story.bench')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.BUNCH) hang();
    else if (beat === BEAT.BEES) { beeNow = { x: HOLLOW.x, z: HOLLOW.z, i: ROUTE.length - 1 }; arrive(); }
    else if (beat === BEAT.SIT) settle();
    else if (beat === BEAT.BENCH) view();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.BUNCH && !hung && holding() && dist(p, RACK) <= RACK_REACH) return { text: phrase('lavender.prompt.bunch'), run: hang };
    if (beat === BEAT.SIT && !settled && !sitting && dist(p, ROW) <= ROW_REACH) return { text: phrase('lavender.prompt.sit'), run: () => sit(p) };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.BUNCH) return [holding() ? RACK : bunchAt ?? BASKET];
    if (beat === BEAT.BEES) return [found ? HOLLOW : beeNow];
    return beat === BEAT.SIT ? [ROW] : beat === BEAT.BENCH ? [VIEW] : [];
  };

  placeBunch(BASKET);
  host.say(phrase('lavender.story.look'));
  putBee();
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.BUNCH ? (holding() ? RACK : BASKET) : beat === BEAT.SIT ? ROW : beat === BEAT.BENCH ? VIEW : null;
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      if (beat === BEAT.BUNCH && holding() && !said) { said = true; host.say(phrase('lavender.story.bunch')); progress(); }
      if (beat === BEAT.BEES) {
        beeNow = beeStep(beeNow, p, d);
        if (dist(p, HOLLOW) <= HOLLOW_REACH && beeNow.i >= ROUTE.length - 1) arrive();
      }
      if (beat === BEAT.SIT && sitting && !settled) {
        const calm = !!sitFrom && dist(p, sitFrom) <= STILL_MOVE;
        const before = still;
        still = settleStep(still, calm, d);
        if (still > before) progress(); // (sitting is moving forward; walking off only waits)
        if (still >= SETTLE_S) settle();
      }
      if (beat === BEAT.BENCH && dist(p, VIEW) <= VIEW_REACH) view();
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { hung, found, settled, viewed });
      if (after !== beat) enter(after);
      // the lead bee hums on ahead (it goes home to the hive at the end); one bee rests on her paw once the bees settle, then goes
      if (beat === BEAT.TOLD) beeNow = { ...beeNow, x: HOLLOW.x, z: HOLLOW.z };
      putBee();
      lead.visible = beat === BEAT.BEES || beat === BEAT.SIT;
      paw.visible = onPaw > 0 && onPaw < 6;
      if (paw.visible) { onPaw += d; paw.position.set(p.x + 0.22, gy(p) + 0.18 + (reduced ? 0 : 0.015 * Math.sin(clock * 6)), p.z + 0.22); }
      // the apprentice's bubble floats over what she points at
      const spot = beat === BEAT.BUNCH ? at(holding() ? RACK : bunchAt ?? BASKET, 1.9) : beat === BEAT.BEES ? at(found ? HOLLOW : beeNow, 2.2) : beat === BEAT.SIT ? at(ROW, 1.7) : at(VIEW, 2.3);
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the apprentice only points)
    cue: () => lavenderCue({ beat, apprentice: apprenticeAt(), bee: beeNow, holding: host.holding(), bunchAt, sitting, stops: ROUTE.length }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get bee() { return beeNow; },
    get state() { return { beat, hung, found, settled, viewed, sitting, still, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
