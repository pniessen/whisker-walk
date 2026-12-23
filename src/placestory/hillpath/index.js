// THE TEA TRAY (The Long Hill's story, spec sections 5 and 10; a lazy chunk on the place story host, docs/story-host.md; behind ?hillpath=1 with the world). Nobody speaks: the tea-house cat, the young fox and the old cat
// point, hum and nod (the bubble over what they point at). The beats (beats.js) in order, any pace, always ending well:
//   1 Say hello to the tea-house cat   2 Sit a while beside the fox kit   3 Follow three fallen leaves down the side track to the hidden bamboo grove   4 Carry the tea tray up to the old cat at the lookout, never rushing
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written, so there is no save-format change), so the story plays again on every walk. No danger, no chase, no loss, no timer,
// no spill, and a missed day costs nothing. It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The three animals are the life's own (src/world/hillpathlife.js): the story asks
// where each stands (session.areaLife) and draws no second one. Animals only; nothing is a rite (spec R1 to R6). No random number, no clock (the caller's dt). Reduced motion gives the end states (no bobbing).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, TEA_CAT, OLD, KIT, GREET_REACH, SIT_REACH, TRAY_AT, TRAY_REACH, LEAF_SPOTS, LEAF_REACH, TRACK_FOOT, GLINT_EVERY, GLINT_NEAR, GROVE_AT, GROVE_R, DELIVER_REACH, TRAY_SET, beatAfter } from './beats.js';
import { tray, leaf, bubble, sitRing } from './props.js';
import { hillpathCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.HELLO]: 'tray', [BEAT.FOX]: 'ring', [BEAT.GROVE]: 'leaf', [BEAT.TRAY]: 'tray', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xf6f0cf, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };
  /** Where an animal stands now: the life's own, or its starting spot (the life is a later chunk, or absent). */
  const animal = (/** @type {'teahouseCat' | 'oldCat' | 'fox'} */ id, /** @type {Pt} */ home) => {
    const life = /** @type {{ areaLife?: { state?: () => { animals?: Record<string, { x: number, z: number }> } } }} */ (/** @type {unknown} */ (host.session)).areaLife;
    const o = life?.state?.().animals?.[id];
    return o && Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x, z: o.z } : home;
  };
  const teaCat = () => animal('teahouseCat', TEA_CAT);
  const oldCat = () => animal('oldCat', OLD);
  const fox = () => animal('fox', KIT);

  // ---- the things she finds in the world ----------------------------------------------------------------------------------------------------------------------------------------------------
  const leafMeshes = LEAF_SPOTS.map((p) => { const f = leaf(true); f.position.set(p.x, gy(p), p.z); return host.add(f); });
  const served = tray();
  served.position.set(TRAY_SET.x, gy(TRAY_SET), TRAY_SET.z);
  served.visible = false;
  host.add(served);
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);
  const sit = sitRing();
  host.add(sit.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.HELLO);
  let idle = 0, clock = 0, chimed = 0, sitAt = -1, glint = 0;
  let met = false, sat = false, grove = false, done = false;
  let trayOut = false;
  const found = LEAF_SPOTS.map(() => false);
  const progress = () => { idle = 0; };
  const holdingTray = () => host.holding()?.startsWith('tray') ?? false;
  const foundCount = () => found.filter(Boolean).length;

  function layTray() { if (!trayOut) trayOut = host.addItem({ id: 'tray0', kind: 'ribbon', label: phrase('hillpath.item.tray'), mesh: tray(), x: TRAY_AT.x, z: TRAY_AT.z }); }
  function meet() {
    if (met) return;
    met = true; progress();
    say('success', at(teaCat(), 0.8), { line: phrase('hillpath.story.met') });
  }
  function sitDown() {
    if (sat) return;
    sat = true; progress();
    const f = fox();
    sit.group.position.set(f.x, gy(f) + 0.08, f.z);
    sitAt = reduced ? 1 : 0;
    say('success', at(f, 0.7), { line: phrase('hillpath.story.sat') });
    sparkle(at(f, 0.5), 0xf6f0cf, 8);
  }
  function findLeaf(/** @type {number} */ i) {
    if (found[i]) return;
    found[i] = true; progress();
    leafMeshes[i].visible = false;
    walk.audio?.findChime?.();
    sparkle(at(LEAF_SPOTS[i], 0.5), 0xe8f0c8, 8);
    say('take', at(LEAF_SPOTS[i], 0.6), { line: foundCount() >= LEAF_SPOTS.length ? phrase('hillpath.story.leaves') : phrase('hillpath.story.leaf') });
  }
  function restInGrove() {
    if (grove) return;
    grove = true; progress();
    say('success', at(GROVE_AT, 0.9), { line: phrase('hillpath.story.grove') });
    walk.audio?.chime?.();
    sparkle(at(GROVE_AT, 0.8), 0xcfe8b4, 12);
  }
  /** Set the tray down by the old cat: the one in her mouth, or (the nudge) the one still standing in the yard. */
  function serve() {
    if (done) return;
    done = true; progress();
    const held = host.holding();
    if (held?.startsWith('tray')) host.removeItem(held);
    else if (trayOut) host.removeItem('tray0');
    trayOut = false;
    served.visible = true;
    say('give', at(oldCat(), 1), { line: phrase('hillpath.story.served') });
    walk.audio?.chime?.();
    sparkle(at(TRAY_SET, 0.6), 0xf6f0cf, 14);
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.TRAY) { layTray(); host.say(phrase('hillpath.story.tray')); }
    else if (next === BEAT.TOLD) host.say(phrase('hillpath.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HELLO) meet();
    else if (beat === BEAT.FOX) sitDown();
    else if (beat === BEAT.GROVE) { const i = found.findIndex((f) => !f); if (i >= 0) findLeaf(i); else restInGrove(); }
    else if (beat === BEAT.TRAY) serve();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  let chosen = 0; // the leaf the prompt was offered for
  const leafChosen = () => { findLeaf(chosen); };
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.HELLO && !met && dist(p, teaCat()) <= GREET_REACH) return { text: phrase('hillpath.prompt.greet'), run: meet };
    if (beat === BEAT.FOX && !sat && dist(p, fox()) <= SIT_REACH) return { text: phrase('hillpath.prompt.sit'), run: sitDown };
    if (beat === BEAT.GROVE) {
      const i = found.findIndex((f, k) => !f && dist(p, LEAF_SPOTS[k]) <= LEAF_REACH);
      if (i >= 0) { chosen = i; return { text: phrase('hillpath.prompt.leaf'), run: leafChosen }; }
      if (foundCount() >= LEAF_SPOTS.length && !grove && dist(p, GROVE_AT) <= GROVE_R) return { text: phrase('hillpath.prompt.grove'), run: restInGrove };
    }
    if (beat === BEAT.TRAY && holdingTray() && !done && dist(p, oldCat()) <= DELIVER_REACH) return { text: phrase('hillpath.prompt.serve'), run: serve };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.HELLO) return [teaCat()];
    if (beat === BEAT.FOX) return [fox()];
    if (beat === BEAT.GROVE) { const rest = LEAF_SPOTS.filter((_, k) => !found[k]); return rest.length ? rest : [GROVE_AT]; }
    if (beat === BEAT.TRAY) return holdingTray() ? [oldCat()] : trayOut ? [TRAY_AT] : [];
    return [];
  };

  host.say(phrase('hillpath.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = goals()[0] ?? null;
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      // a glint on the next leaf, and a small drift of leaves where the side track begins, so the leaves are seen from the path
      if (beat === BEAT.GROVE && !reduced) {
        glint += d;
        if (glint >= GLINT_EVERY) { glint = 0; const l = goals()[0]; if (l) sparkle(at(dist(p, l) > GLINT_NEAR ? TRACK_FOOT : l, 0.6), 0xe8f0c8, 6); }
      }
      if (sitAt >= 0) { sitAt = Math.min(1, sitAt + d / 1.2); sit.show(reduced ? 1 : sitAt); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { met, sat, leaves: foundCount(), grove, served: done });
      if (after !== beat) enter(after);
      // the bubble floats over what the animal points at
      const spot = beat === BEAT.GROVE ? at(goals()[0] ?? GROVE_AT, 1.4) : beat === BEAT.TRAY ? (holdingTray() ? at(oldCat(), 1.9) : at(TRAY_AT, 1.6)) : beat === BEAT.FOX ? at(fox(), 1.5) : at(teaCat(), 1.9);
      bubbleApi.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the animals only point)
    cue: () => hillpathCue({ beat, teaCat: teaCat(), fox: fox(), oldCat: oldCat(), holding: host.holding(), leaves: [...found], trayOut }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, met, sat, leaves: foundCount(), grove, served: done, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
