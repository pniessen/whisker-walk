// THE DRYING DAY (Fjord Harbour's story, spec section 5.2; a lazy chunk on the place story host, docs/story-host.md; behind ?fjord=1 with the world). Nobody speaks: Tangle, the otter in the red neckerchief, points, hums and
// nods (the bubble over what Tangle points at), and the walls answer. The beats (beats.js) in order, any pace, always ending well:
//   1 Say hello to Tangle   2 Carry the three fish from the crate to the three racks   3 Find three glass floats on the west bank (they go on the boathouse rail)   4 Climb to Curtain Ledge: a splash, and the walls answer
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. Tangle is the life's own otter (src/world/fjordlife.js): the story asks it where it stands (session.areaLife) and draws no second one.
// No random number, no clock (the caller's dt). Reduced motion gives the end states (the rings shown whole, no bobbing).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, ECHO_S, TANGLE, GREET_REACH, FISH_SPOTS, RACK_AT, RACK_STAND, RACK_REACH, HOOK_Y, FLOAT_SPOTS, FLOAT_REACH, FISH_REACH, RAIL, LEDGE_AT, LEDGE_R, LEDGE_UP, ECHO_AT, beatAfter } from './beats.js';
import { fish, hungFish, glassFloat, rail, bubble, splashRings } from './props.js';
import { lightColumn, placeColumn } from '../lightcolumn.js';
import { fjordCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.HELLO]: 'fish', [BEAT.FISH]: 'fish', [BEAT.FLOATS]: 'float', [BEAT.LEDGE]: 'up', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xcdeeff, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };
  /** Where Tangle stands now: the life's otter, or its starting spot (the life is a later chunk, or absent). */
  const tangle = () => {
    const life = /** @type {{ areaLife?: { state?: () => { otter?: { x: number, z: number } } } }} */ (/** @type {unknown} */ (host.session)).areaLife;
    const o = life?.state?.().otter;
    return o && Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x, z: o.z } : TANGLE;
  };

  // ---- the things she finds in the world ----------------------------------------------------------------------------------------------------------------------------------------------------
  const hung = RACK_AT.map((r) => { const g = hungFish(HOOK_Y + 0.4); g.position.set(r.x, gy(r), r.z); return host.add(g); });
  const floatMeshes = FLOAT_SPOTS.map((p) => { const f = glassFloat(true); f.position.set(p.x, gy(p), p.z); return host.add(f); });
  const railFloats = RAIL.map((p) => { const f = glassFloat(false); f.position.set(p.x, gy(p) + 0.92, p.z); f.visible = false; return host.add(f); });
  const theRail = rail();
  theRail.position.set(RAIL[0].x, gy(RAIL[0]), RAIL[0].z - 0.6);
  host.add(theRail);
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);
  const column = host.add(lightColumn('fjord-story')); // (play-fix 17: the column over the next place, seen from afar)
  const rings = splashRings();
  rings.group.position.set(ECHO_AT.x, gy(ECHO_AT) + 0.12, ECHO_AT.z);
  host.add(rings.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.HELLO);
  let idle = 0, clock = 0, chimed = 0, echo = -1;
  let met = false, echoed = false;
  const fishOut = FISH_SPOTS.map(() => false);
  const rackFull = RACK_AT.map(() => false);
  const found = FLOAT_SPOTS.map(() => false);
  const progress = () => { idle = 0; };
  const holdingFish = () => host.holding()?.startsWith('fish') ?? false;
  const hungCount = () => rackFull.filter(Boolean).length;
  const foundCount = () => found.filter(Boolean).length;

  function layFish() { FISH_SPOTS.forEach((p, i) => { if (!fishOut[i]) fishOut[i] = host.addItem({ id: `fish${i}`, kind: 'ribbon', label: phrase('fjord.item.fish'), mesh: fish(), x: p.x, z: p.z }); }); }
  function meet() {
    if (met) return;
    met = true; progress();
    say('success', at(tangle(), 0.7), { line: phrase('fjord.story.met') });
  }
  /** Hang a fish on rack i: the one in her mouth, or (the nudge) the next one still lying by the crate. */
  function hang(/** @type {number} */ i, /** @type {boolean} */ lying = false) {
    if (rackFull[i]) return;
    const id = lying ? `fish${fishOut.findIndex(Boolean)}` : host.holding();
    const n = id ? Number(id.slice(4)) : -1;
    if (id && n >= 0) { host.removeItem(id); fishOut[n] = false; }
    rackFull[i] = true; hung[i].visible = true; progress();
    say('give', at(RACK_AT[i], 1.8), { line: hungCount() >= RACK_AT.length ? phrase('fjord.story.racks') : phrase('fjord.story.hang') });
    walk.audio?.findChime?.();
    sparkle(at(RACK_AT[i], 1.6), 0xe8f4ff, 8);
  }
  function findFloat(/** @type {number} */ i) {
    if (found[i]) return;
    found[i] = true; progress();
    floatMeshes[i].visible = false;
    const k = foundCount();
    railFloats[k - 1].visible = true;
    say('take', at(FLOAT_SPOTS[i], 0.6), { line: k >= FLOAT_SPOTS.length ? phrase('fjord.story.rail') : phrase('fjord.story.float') });
    walk.audio?.findChime?.();
    sparkle(at(RAIL[k - 1], 1.2), 0xbff5e0, 10);
  }
  function listen() {
    if (echoed) return;
    echoed = true; progress();
    echo = reduced ? ECHO_S : 0;
    say('success', at(ECHO_AT, 0.8), { line: phrase('fjord.story.ledge') });
    walk.audio?.chime?.();
    sparkle(at(ECHO_AT, 0.4), 0xeaf6ff, 14);
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.FISH) layFish();
    else if (next === BEAT.FLOATS) host.say(phrase('fjord.story.floats'));
    else if (next === BEAT.TOLD) host.say(phrase('fjord.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HELLO) meet();
    else if (beat === BEAT.FISH) { const i = rackFull.findIndex((f) => !f); if (i >= 0) hang(i, true); }
    else if (beat === BEAT.FLOATS) { const i = found.findIndex((f) => !f); if (i >= 0) findFloat(i); }
    else if (beat === BEAT.LEDGE) listen();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  let chosen = 0; // the rack or float the prompt was offered for
  const hangChosen = () => { hang(chosen); };
  const floatChosen = () => { findFloat(chosen); };
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.HELLO && !met && dist(p, tangle()) <= GREET_REACH) return { text: phrase('fjord.prompt.greet'), run: meet };
    if (beat === BEAT.FISH && holdingFish()) {
      const i = RACK_AT.findIndex((r, k) => !rackFull[k] && dist(p, r) <= RACK_REACH + 0.3);
      if (i >= 0) { chosen = i; return { text: phrase('fjord.prompt.fish'), run: hangChosen }; }
    }
    if (beat === BEAT.FISH && !host.holding()) {
      const i = FISH_SPOTS.findIndex((f, k) => fishOut[k] && dist(p, f) <= FISH_REACH);
      if (i >= 0) return { text: phrase('fjord.prompt.take'), run: () => { host.hold(`fish${i}`); say('take', at(FISH_SPOTS[i], 0.5)); } };
    }
    if (beat === BEAT.FLOATS) {
      const i = FLOAT_SPOTS.findIndex((f, k) => !found[k] && dist(p, f) <= FLOAT_REACH);
      if (i >= 0) { chosen = i; return { text: phrase('fjord.prompt.float'), run: floatChosen }; }
    }
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.HELLO) return [tangle()];
    if (beat === BEAT.FISH) { const i = rackFull.findIndex((f) => !f); return holdingFish() ? [RACK_STAND[Math.max(i, 0)]] : FISH_SPOTS.filter((_, k) => fishOut[k]); }
    if (beat === BEAT.FLOATS) return FLOAT_SPOTS.filter((_, k) => !found[k]);
    return beat === BEAT.LEDGE ? [LEDGE_AT] : [];
  };
  const onLedge = (/** @type {Pt} */ p) => dist(p, LEDGE_AT) <= LEDGE_R && gy(p) >= LEDGE_UP;

  host.say(phrase('fjord.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.HELLO ? tangle() : beat === BEAT.FISH ? (holdingFish() ? null : FISH_SPOTS[0]) : beat === BEAT.FLOATS ? FLOAT_SPOTS[found.findIndex((f) => !f)] ?? null : beat === BEAT.LEDGE ? LEDGE_AT : null;
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      floatMeshes.forEach((f, i) => { f.position.y = gy(FLOAT_SPOTS[i]) + (reduced ? 0 : 0.15 + 0.15 * Math.sin(clock * 2 + i)); }); // (the bank's floats bob, to be seen)
      if (beat === BEAT.LEDGE && !echoed && onLedge(p)) listen();
      if (echo >= 0) { echo = Math.min(ECHO_S, echo + d); rings.spread(reduced ? 1 : echo / ECHO_S); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { met, hung: hungCount(), floats: foundCount(), echoed });
      if (after !== beat) enter(after);
      // Tangle's bubble floats over what Tangle points at
      const spot = beat === BEAT.FISH ? (holdingFish() ? at(RACK_AT[Math.max(rackFull.findIndex((f) => !f), 0)], 2.9) : at(FISH_SPOTS[0], 1.6)) : beat === BEAT.FLOATS ? at(FLOAT_SPOTS[Math.max(found.findIndex((f) => !f), 0)], 1.4) : beat === BEAT.LEDGE ? at(LEDGE_AT, 3.2) : at(tangle(), 1.9);
      bubbleApi.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
      placeColumn(column, !host.marks && beat !== BEAT.HELLO && beat !== BEAT.TOLD ? spot : null, gy(spot), p); // (with the cue marks here, their light stands on the thing: goalmark.js)
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Tangle only points)
    cue: () => fjordCue({ beat, tangle: tangle(), holding: host.holding(), hung: [...rackFull], floats: [...found], fishOut: [...fishOut] }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, met, hung: hungCount(), floats: foundCount(), echoed, idle, told: beat === BEAT.TOLD }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
