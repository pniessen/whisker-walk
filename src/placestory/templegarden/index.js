// MOSS SEES THE KOI (Temple Garden's story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?templegarden=1 with the world). Nobody speaks: Moss the turtle nods, looks and swims,
// and a little picture floats over what she means (the pond, the koi, a leaf, the tea house, a sleeping moon). The beats in order, any pace, always ending well (beats.js has them):
//   1 Lead Moss from the moss garden to the pond's south bank      2 Sit still by the water until the koi come (the heron steps back to its rock)
//   3 Carry the fallen bamboo leaf to the water, and Moss rides it for a swim among the koi      4 Lead her to the veranda, where she sleeps on a cushion in the late light
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk. No danger, no chase, no loss: Moss waits where she was left, and a missed day costs nothing.
// The life (src/world/templegardenlife.js) draws Moss, the heron and the school; the story only tells it where Moss is (life.setStory). No offering, no prayer, no bell. It cannot stall: 90 seconds without a step forward and the story takes the next step itself.
// No random number, no clock (the caller's dt). Reduced motion gives the end states (no loop in the swim, no fade).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { inWater, onPath, LANTERNS } from '../../world/templegardenplan.js';
import { BEAT, NUDGE_S, FOLLOW_RANGE, MEET_R, STILL_MOVE, SIT_MAX_S, SWIM_S, GATHERED, LEAF_Y, MOSS_AT, BANK, BANK_R, LEAF, FLOAT, SWIM, EXIT, CUSHION, CUSHION_R, CUSHION_TOP, beatAfter, settleStep, dropCrumb, mossStep, mossGo, swimAt, turn } from './beats.js';
import { leaf, bubble, cushion, lanternGlows } from './props.js';
import { templegardenCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.LEAD]: 'pond', [BEAT.KOI]: 'koi', [BEAT.LEAF]: 'leaf', [BEAT.VERANDA]: 'house', [BEAT.TOLD]: 'moon' });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff2c0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };
  const life = () => /** @type {{ setStory?: (h: object | null) => void, state?: () => { moss?: Pt, gather?: number } } | null | undefined} */ (/** @type {{ areaLife?: unknown }} */ (host.session).areaLife);

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const bub = bubble();
  host.add(bub.group);
  const floatLeaf = leaf();
  floatLeaf.visible = false;
  host.add(floatLeaf);
  const bed = cushion();
  bed.visible = false;
  bed.position.set(CUSHION.x, gy(CUSHION), CUSHION.z);
  host.add(bed);
  const glows = lanternGlows(LANTERNS, (x, z) => host.ground.y(x, z));
  host.add(glows.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.LEAD);
  let idle = 0, clock = 0, glowK = 0, still = 0, swimT = 0, best = Infinity;
  let carried = false;
  let met = false, arrived = false, sitting = false, koi = false, swum = false, bedded = false, sleeping = false;
  let mode = /** @type {'idle' | 'follow' | 'enter' | 'swim' | 'out' | 'bed' | 'sleep'} */ ('idle');
  let sitFrom = /** @type {Pt | null} */ (null);
  const moss = { x: MOSS_AT.x, z: MOSS_AT.z, yaw: 0, y: 0, walking: false };
  const trail = /** @type {Pt[]} */ ([]);
  const progress = () => { idle = 0; };
  const swimming = () => mode === 'enter' || mode === 'swim' || mode === 'out';
  const mossNear = (/** @type {Pt} */ p) => dist(moss, p) <= FOLLOW_RANGE;
  const holding = () => host.holding() === 'leaf';
  const hold = () => {
    const wet = (swimming() && mode !== 'out') || (inWater(moss.x, moss.z) && !onPath(moss.x, moss.z));
    const y = mode === 'sleep' ? gy(CUSHION) + CUSHION_TOP : wet ? -0.03 : gy(moss);
    const c = host.cat.position, near = dist(moss, c) < 6 && mode !== 'sleep' && mode !== 'swim';
    const head = near ? Math.max(-0.9, Math.min(0.9, turn(0, Math.atan2(c.x - moss.x, c.z - moss.z) - moss.yaw, 1e6))) : 0; // (turn() with a huge dt is just the wrapped angle)
    life()?.setStory?.({ moss: mode === 'idle' ? null : { x: moss.x, z: moss.z, y, yaw: moss.yaw, head, walking: moss.walking, sleep: mode === 'sleep' }, heron: koi, koiAt: swimming() && mode !== 'out' ? SWIM : null });
  };
  const mossNow = () => (mode === 'idle' ? (life()?.state?.().moss ?? MOSS_AT) : moss);

  // ---- the steps ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function meet() {
    if (met) return;
    met = true; progress();
    const m = life()?.state?.().moss ?? MOSS_AT;
    moss.x = m.x; moss.z = m.z; moss.yaw = Math.atan2(host.cat.position.x - m.x, host.cat.position.z - m.z);
    mode = 'follow';
    say('accept', at(moss, 0.6), { line: phrase('templegarden.story.follow') });
    walk.audio?.chime?.();
  }
  function arrive() {
    if (arrived) return;
    arrived = true; progress();
    say('success', at(BANK, 0.8), { line: phrase('templegarden.story.bank') });
    walk.audio?.chime?.();
  }
  function sit() {
    if (sitting) return;
    sitting = true; progress();
    sitFrom = { x: host.cat.position.x, z: host.cat.position.z };
    say('look', at(FLOAT, 0.6), { line: phrase('templegarden.story.sit') });
  }
  function koisCome() {
    if (koi) return;
    koi = true; progress();
    say('success', at(FLOAT, 0.5), { line: phrase('templegarden.story.koi') });
    walk.audio?.findChime?.();
    sparkle(at(FLOAT, 0.4), 0xffb070);
  }
  function floatIt() {
    if (swum || mode === 'enter' || mode === 'swim') return;
    progress();
    host.removeItem('leaf');
    floatLeaf.position.set(FLOAT.x, LEAF_Y, FLOAT.z);
    floatLeaf.visible = true;
    mode = 'enter'; trail.length = 0;
    say('give', at(FLOAT, 0.3), { line: phrase('templegarden.story.float') });
    walk.audio?.findChime?.();
    sparkle(at(FLOAT, 0.3), 0xd8f0a0);
  }
  function putToBed() {
    if (bedded) return;
    bedded = true; progress();
    mode = 'bed'; trail.length = 0;
    say('accept', at(CUSHION, 0.6));
  }
  function sleep() {
    if (sleeping) return;
    sleeping = true; mode = 'sleep';
    moss.x = CUSHION.x; moss.z = CUSHION.z; moss.walking = false;
    say('success', at(CUSHION, 0.9), { line: phrase('templegarden.story.told') });
    walk.audio?.chime?.();
    sparkle(at(CUSHION, 0.7), 0xffe9a8, 16);
  }

  function enter(/** @type {number} */ next) {
    beat = next;
    best = Infinity; idle = 0;
    if (next === BEAT.LEAF) {
      host.addItem({ id: 'leaf', kind: 'ribbon', label: phrase('templegarden.item.leaf'), mesh: leaf(), x: LEAF.x, z: LEAF.z });
      host.say(phrase('templegarden.story.leaf'));
    } else if (next === BEAT.VERANDA) { bed.visible = true; host.say(phrase('templegarden.story.veranda')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.LEAD) { if (!met) meet(); moss.x = EXIT.x; moss.z = EXIT.z; arrive(); }
    else if (beat === BEAT.KOI) koisCome();
    else if (beat === BEAT.LEAF) { if (mode !== 'enter' && mode !== 'swim' && mode !== 'out') floatIt(); else if (mode !== 'out') swimT = SWIM_S; }
    else if (beat === BEAT.VERANDA) { putToBed(); sleep(); }
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.KOI && !sitting && dist(p, BANK) <= BANK_R) return { text: phrase('templegarden.prompt.sit'), run: sit };
    if (beat === BEAT.LEAF && holding() && !swum && mode === 'follow' && dist(p, BANK) <= BANK_R && mossNear(p)) return { text: phrase('templegarden.prompt.leaf'), run: floatIt };
    if (beat === BEAT.VERANDA && !bedded && dist(p, CUSHION) <= CUSHION_R && mossNear(p)) return { text: phrase('templegarden.prompt.bed'), run: putToBed };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.LEAD) return [met ? BANK : mossNow()];
    if (beat === BEAT.KOI) return [BANK];
    if (beat === BEAT.LEAF) return [holding() ? BANK : LEAF];
    return beat === BEAT.VERANDA ? [CUSHION] : [];
  };

  host.say(phrase('templegarden.story.look'));
  hold();
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // Moss: where she is led, and what she does
      if (beat === BEAT.LEAD && !met && dist(p, mossNow()) <= MEET_R) meet();
      if (holding() && !carried) { carried = true; progress(); host.say(phrase('templegarden.story.carry')); }
      if (mode === 'follow') {
        if (dist(moss, p) <= FOLLOW_RANGE) dropCrumb(trail, p);
        Object.assign(moss, mossStep(moss, trail, p, d));
      } else if (mode === 'enter') {
        const go = mossGo(moss, FLOAT, d);
        Object.assign(moss, go);
        if (go.arrived) { mode = 'swim'; swimT = 0; host.say(phrase('templegarden.story.swim')); }
      } else if (mode === 'swim') {
        swimT += d;
        Object.assign(moss, swimAt(swimT, reduced), { walking: false });
        floatLeaf.position.set(moss.x, LEAF_Y, moss.z);
        if (swimT >= SWIM_S) { mode = 'out'; host.say(phrase('templegarden.story.out')); }
      } else if (mode === 'out') {
        const go = mossGo(moss, EXIT, d);
        Object.assign(moss, go);
        floatLeaf.position.y = LEAF_Y;
        if (go.arrived) { mode = 'follow'; swum = true; progress(); trail.length = 0; walk.audio?.chime?.(); }
      } else if (mode === 'bed') {
        const go = mossGo(moss, CUSHION, d);
        Object.assign(moss, go);
        if (go.arrived) sleep();
      }
      // the beats
      if (beat === BEAT.LEAD) {
        const left = dist(moss, BANK);
        if (met && left < best - 0.5) { best = left; progress(); } // (leading her along is moving forward)
        if (met && left <= 3.4 && dist(p, BANK) <= BANK_R + 1) arrive();
      }
      if (beat === BEAT.KOI && sitting && !koi) {
        const calm = !!sitFrom && dist(p, sitFrom) <= STILL_MOVE;
        const before = still;
        still = settleStep(still, calm, d);
        if (still > before) progress(); // (sitting is moving forward; walking off only waits)
        if ((life()?.state?.().gather ?? 0) >= GATHERED || still >= SIT_MAX_S) koisCome();
      }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { arrived, koi, swum, bed: sleeping });
      if (after !== beat) enter(after);
      // the late light comes up over the lanterns once the veranda is next
      if (beat >= BEAT.VERANDA) { glowK = reduced ? 1 : Math.min(1, glowK + d / 6); glows.fade(glowK); }
      hold();
      // Moss's bubble floats over what she means
      const spot = beat === BEAT.LEAD ? (met ? at(BANK, 2.3) : at(mossNow(), 1.2)) : beat === BEAT.KOI ? at(FLOAT, 1.5) : beat === BEAT.LEAF ? (swimming() ? at(moss, 1.5) : holding() ? at(FLOAT, 1.6) : at(LEAF, 1.8)) : beat === BEAT.VERANDA ? at(CUSHION, 2.2) : at(CUSHION, 1.3);
      bub.show(beat === BEAT.LEAF && swimming() ? null : ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Moss only nods and points)
    cue: () => templegardenCue({ beat, met, sitting, holding: host.holding(), moss: mossNow(), mossNear: mossNear(host.cat.position) || mode === 'idle', swimming: swimming() }),
    dispose() {
      gone = true;
      life()?.setStory?.(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get moss() { return { x: moss.x, z: moss.z, mode }; },
    get state() { return { beat, met, arrived, sitting, koi, swum, sleeping, still, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
