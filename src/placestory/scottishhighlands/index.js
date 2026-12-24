// THE LANTERN AT THE BOTHY (Scottish Highlands' story, spec section 4; a lazy chunk on the place story host, docs/story-host.md; behind ?scottishhighlands=1 with the world). Nobody speaks: Bramble the lamb bleats,
// the ewe answers, and the lantern shows the way. The beats (beats.js) in order, any pace, always ending well:
//   1 Take the lantern from its hook   2 Stand by the peat fire until it is lit (the mist pulls back)   3 Carry it over the stones to Bramble   4 Walk home, Bramble behind   5 Hang it: the window glows, and the ewe comes down
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: after 90 seconds at the door the story takes the next step itself; out on the walk it says again what to do. A job that wants her mouth gets it: she may set the lantern down and pick it up after.
// The lamb and the ewe are the life's own (src/world/scottishhighlandslife.js): the story tells the life where they walk (tell) and draws no second ones.
// No random number, no clock (the caller's dt). Reduced motion gives the end states (no bobbing).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, BLEAT_S, HOOK, HOOK_Y, HOOK_REACH, PORCH, GLOW, GLOW_R, HOLD_S, LAMB_AT, FIND_REACH, FOUND_ALONE, HOME_R, LAMB_HOME_R, WINDOW, EWE_FROM, EWE_TO, EWE_SPEED, follow, stepTo } from './beats.js';
import { lantern, lightPool, bothyWindow, bubble } from './props.js';
import { highlandsCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, yaw: number, walking: boolean }} Walker */
/** @typedef {{ state?: () => { lamb?: Pt }, tell?: (t: { lamb?: Walker | null, ewe?: Walker | null, hook?: boolean, lift?: number } | null) => void, setLantern?: (p: Pt | null) => void }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ITEM = 'story-scottishhighlands-lantern'; // (the host's own id for the item 'lantern')
const PICKUP_REACH = 1.4;
const AT_REST = 0, IN_MOUTH = -0.36; // the lantern body's height inside its own group: set down, or hanging from the cat's mouth

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, bleat?: (vol?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xffe0a0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };
  const life = () => /** @type {{ areaLife?: Life }} */ (/** @type {unknown} */ (host.session)).areaLife;
  const carry = /** @type {{ carry?: { mouth: { held: unknown }, items: { list?: { id: string, onGround: boolean }[], placeAt(id: string, x: number, z: number): unknown } } }} */ (/** @type {unknown} */ (host.session));

  // ---- the story's things -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const lamp = lantern(); // (the one she carries)
  const hung = lantern(); // (the same, lit, back on its hook at the end)
  hung.group.position.set(HOOK.x, gy(HOOK) + HOOK_Y - 0.17, HOOK.z);
  hung.light(true);
  hung.group.visible = false;
  host.add(hung.group);
  const pool = lightPool();
  host.add(pool);
  const pane = bothyWindow();
  pane.group.position.set(WINDOW.x, gy(WINDOW) + 1.35, WINDOW.z);
  host.add(pane.group);
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.TAKE);
  let idle = 0, clock = 0, bleatIn = 2, held = 0, spark = 0, lift = 0, thanked = false;
  let taken = false, lit = false, gone = false;
  /** @type {Walker | null} */
  let lamb = null;
  /** @type {Walker | null} */
  let ewe = null;
  /** @type {Pt[]} */
  const trail = [];
  /** @type {Pt | null} */
  let was = null;
  const progress = () => { idle = 0; };
  const carried = () => host.holding() === 'lantern';
  const down = () => taken && beat < BEAT.TOLD && !carried() && carry.carry?.items.list?.find((i) => i.id === ITEM)?.onGround !== false; // (lying on the ground: in the other cat's mouth it is not hers to pick up)
  /** Where Bramble is now: her own walk once found, else the life's lamb (or the far shore, before the life is here). */
  const lambNow = () => lamb ?? life()?.state?.().lamb ?? LAMB_AT;

  function take() {
    if (taken) return;
    if (!host.addItem({ id: 'lantern', kind: 'ribbon', label: phrase('highlands.item.lantern'), mesh: lamp.group, x: HOOK.x, z: HOOK.z })) return;
    if (!host.hold('lantern')) return;
    taken = true; beat = BEAT.LIGHT; progress();
    say('take', at(HOOK, HOOK_Y), { line: phrase('highlands.story.taken') });
  }
  function light() {
    if (lit) return;
    lit = true; beat = BEAT.CROSS; progress();
    lamp.light(true);
    say('success', at(PORCH, 1), { line: phrase('highlands.story.lit') });
    walk.audio?.chime?.();
    sparkle(at(GLOW, 0.8), 0xffd27a, 18);
  }
  function find() {
    if (beat !== BEAT.CROSS) return;
    const l = lambNow();
    lamb = { x: l.x, z: l.z, yaw: 0, walking: false };
    beat = BEAT.LEAD; progress();
    say('success', at(lamb, 0.8), { line: phrase('highlands.story.found') });
    walk.audio?.bleat?.(1);
    sparkle(at(lamb, 0.6), 0xf8a0b8, 14);
  }
  function arrive() {
    beat = BEAT.HANG; progress();
    say('success', at(PORCH, 1), { line: phrase('highlands.story.there') });
    walk.audio?.findChime?.();
  }
  function hang() {
    if (beat !== BEAT.HANG) return;
    host.removeItem('lantern');
    hung.group.visible = true;
    pane.light(true);
    beat = BEAT.TOLD; progress();
    ewe = { x: EWE_FROM.x, z: EWE_FROM.z, yaw: 0, walking: true };
    say('give', at(HOOK, HOOK_Y), { line: phrase('highlands.story.home') });
    walk.audio?.chime?.();
    walk.audio?.bleat?.(1);
    sparkle(at(HOOK, HOOK_Y), 0xffd98a, 20);
  }
  /** Set the lantern at her feet (a job wants her mouth): it stays lit where it is. */
  function setDown() {
    if (!carried()) return;
    const c = host.cat.position;
    host.removeItem('lantern');
    carry.carry?.items.placeAt(ITEM, c.x, c.z);
    lamp.body.position.y = AT_REST;
    sparkle(at(c, 0.3), 0xffe0a0, 6);
  }
  function pickUpAgain() { if (host.hold('lantern')) { progress(); sparkle(at(host.cat.position, 0.8), 0xffe0a0, 6); } }

  /** Ninety seconds with nothing done: at the door the story takes the step itself; out on the walk it says what to do. */
  function nudge() {
    idle = 0;
    if (down()) { pickUpAgain(); return; }
    if (beat === BEAT.TAKE && !carry.carry?.mouth.held) take();
    else if (beat === BEAT.LIGHT) light();
    else if (beat === BEAT.HANG) hang();
    else if (beat === BEAT.CROSS || beat === BEAT.LEAD) { host.say(phrase(beat === BEAT.CROSS ? 'highlands.story.hint.cross' : 'highlands.story.hint.lead')); walk.audio?.bleat?.(0.8); }
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  /** @returns {{ text: string, run: () => void } | null} */
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.TOLD) return null;
    if (down()) return !carry.carry?.mouth.held && dist(p, lamp.group.position) <= PICKUP_REACH ? { text: phrase('highlands.prompt.pickup'), run: pickUpAgain } : null;
    if (beat === BEAT.TAKE) return dist(p, HOOK) <= HOOK_REACH && !carry.carry?.mouth.held && !host.jobBusy() ? { text: phrase('highlands.prompt.take'), run: take } : null;
    if (beat === BEAT.LIGHT && dist(p, GLOW) <= GLOW_R) return { text: phrase('highlands.prompt.light'), run: light };
    if (beat === BEAT.CROSS && dist(p, lambNow()) <= FIND_REACH) return { text: phrase('highlands.prompt.find'), run: find };
    if (beat === BEAT.HANG && dist(p, HOOK) <= HOOK_REACH) return { text: phrase('highlands.prompt.hang'), run: hang };
    return host.jobBusy() && carried() ? { text: phrase('highlands.prompt.down'), run: setDown } : null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  // ---- each frame -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  /** Standing still in the fire's glow lights the lantern (E lights it at once). */
  function warm(/** @type {number} */ d, /** @type {Pt} */ p) {
    const still = was !== null && d > 0 && dist(p, was) / d < 0.3;
    held = beat === BEAT.LIGHT && carried() && still && dist(p, GLOW) <= GLOW_R ? held + d : 0;
    if (held > 0 && (spark -= d) <= 0) { spark = 0.45; sparkle(at(GLOW, 0.5 + held * 0.3), 0xffc060, 4); }
    if (held >= HOLD_S) light();
  }
  function walkThem(/** @type {number} */ d, /** @type {Pt} */ p) {
    if (beat === BEAT.CROSS && carried() && dist(p, lambNow()) <= FOUND_ALONE) find();
    if (lamb && (beat === BEAT.LEAD || beat === BEAT.HANG)) follow(lamb, trail, p, d);
    if (beat === BEAT.LEAD && lamb && dist(p, PORCH) <= HOME_R && dist(lamb, PORCH) <= LAMB_HOME_R) arrive();
    if (beat !== BEAT.TOLD || !ewe || !lamb) return;
    lift = Math.min(1, lift + d / 4);
    const met = stepTo(ewe, EWE_TO, EWE_SPEED, d);
    stepTo(lamb, { x: ewe.x - 0.9, z: ewe.z - 0.5 }, EWE_SPEED * 1.2, d);
    if (met && !thanked) {
      thanked = true;
      say('success', at(ewe, 1.2), { line: phrase('highlands.story.ready') });
      walk.audio?.bleat?.(0.7);
      sparkle(at(ewe, 1), 0xf8a0b8, 16);
    }
  }
  /** The lantern's own light, the bubble over who needs it, and what the life is told. */
  function show(/** @type {Pt} */ p) {
    const mine = carried();
    lamp.body.position.y = mine ? IN_MOUTH : AT_REST;
    const where = mine ? p : lamp.group.position;
    const shining = lit && beat < BEAT.TOLD ? where : beat === BEAT.TOLD ? HOOK : null;
    pool.visible = shining !== null || held > 0;
    const spot = shining ?? GLOW;
    pool.position.set(spot.x, gy(spot) + 0.05, spot.z);
    pool.scale.setScalar(shining ? 1 : 0.3 + 0.7 * Math.min(1, held / HOLD_S));
    const l = life();
    l?.setLantern?.(shining);
    l?.tell?.({ lamb, ewe, hook: !taken, lift });
    const who = beat === BEAT.TOLD ? ewe : lambNow();
    bubbleApi.show(beat === BEAT.TOLD ? (thanked ? 'heart' : null) : beat === BEAT.LEAD || beat === BEAT.HANG ? null : 'lantern'); // (walking home she is beside her: nothing over her)
    if (who) bub.position.set(who.x, gy(who) + 1.55 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), who.z);
  }

  function cue() {
    if (!down()) return highlandsCue({ beat, cat: host.cat.position, lamb: lambNow() });
    return { key: `${beat}.pickup`, goal: { x: lamp.group.position.x, z: lamp.group.position.z }, caller: null, cueText: phrase('highlands.cue.pickup') };
  }

  host.say(phrase('highlands.story.open'));
  const live = {
    targets: () => { const g = cue()?.goal; return g ? [{ x: g.x, z: g.z }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d; idle += d;
      // Bramble calls until she is found (the clue is never the sound alone: the bubble and the marks show it too)
      if (beat <= BEAT.CROSS && (bleatIn -= d) <= 0) { bleatIn = BLEAT_S; walk.audio?.bleat?.(Math.max(0.2, 1 - dist(p, lambNow()) / 70)); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      warm(d, p);
      walkThem(d, p);
      was = { x: p.x, z: p.z };
      show(p);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks')
    cue,
    dispose() {
      gone = true;
      life()?.tell?.(null);
      life()?.setLantern?.(null);
      lamp.free(); hung.free(); pane.free();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, taken, lit, carried: carried(), down: down(), idle, lamb: lamb ? { ...lamb } : null, ewe: ewe ? { ...ewe } : null, told: beat === BEAT.TOLD }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
