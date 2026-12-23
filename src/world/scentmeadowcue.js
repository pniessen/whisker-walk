// SCENT MEADOW'S STORY CARD (placestory/areacues.js and cuestory.js): "Follow a scent trail: N of 3", the next step under it, and the pin.
//   prints    not at an end: press E at the paw prints and follow them; the pin is on the nearest trail not yet done (its end, once she is on it)
//   hedgehog  at the hedgehogs' end: sit still; it says it is waiting, and calls from the nest while it waits
//   mouse     at the mouse's end: the same, from the mouse's door
//   lid       at the basket: press E at the lid
//   rug       all three found: the family is coming to the picnic rug (waiting)
// Nothing once the family has gathered (the story is told). Lazy: the trails' life imports it when the shared cues are on (cues.js).
import { createAreaStoryCues } from '../placestory/areacues.js';
import { phrase } from '../clanphrases.js';
import { solo } from '../coopsolo.js';
import * as T from './scentmeadowtrailplan.js';
import './scentmeadowwords.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ found: Record<string, boolean>, gathered: boolean, on: number }} TrailsState */
const HEDGE = T.END_SPOTS.hedgehog, MOUSE = T.END_SPOTS.mouse, BASKET = T.END_SPOTS.basket;
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The lid step (and its pin on the basket) shows this near: the rug is in sight from here, and a newcomer who came up the trail short of its end still learns what to press. */
const LID_NEAR = 10;
export const WAITING = Object.freeze(new Set(['hedgehog', 'mouse', 'rug']));

/**
 * What the open step wants: { key, cueText, goal, caller }, or null once the family has gathered. Pure.
 * @param {TrailsState} state the trails' life's own (scentmeadowtrailslife.js)
 * @param {Pt} cat where she is
 */
export function scentStep(state, cat) {
  if (state.gathered) return null;
  const f = state.found, n = T.TRAIL_IDS.filter((id) => f[id]).length;
  const card = (/** @type {string} */ text) => phrase('scentmeadow.cue.count', n) + '\n' + text;
  if (n === 3) return { key: 'rug', cueText: card(phrase('scentmeadow.cue.rug')), goal: T.GATHER.cat, caller: T.GATHER.cat };
  if (!f.hedgehog && dist(cat, HEDGE.cat) <= T.HOLD_R) return { key: 'hedgehog' + n, cueText: card(phrase('scentmeadow.cue.hedgehog')), goal: HEDGE.cat, caller: HEDGE.nest };
  if (!f.mouse && dist(cat, MOUSE.cat) <= T.HOLD_R) return { key: 'mouse' + n, cueText: card(phrase('scentmeadow.cue.mouse')), goal: MOUSE.cat, caller: MOUSE.door };
  if (!f.basket && dist(cat, BASKET.at) <= LID_NEAR) return { key: 'lid' + n, cueText: card(phrase('scentmeadow.cue.lid')), goal: BASKET.at, caller: null };
  let best = -1, bd = Infinity, bs = 0;
  for (let i = 0; i < T.TRAILS.length; i++) {
    if (f[T.TRAILS[i].id]) continue;
    const o = T.nearestOn(T.TRAILS[i], cat.x, cat.z), d = i === state.on ? -1 : o.d; // (the one she is on wins)
    if (d < bd) { bd = d; best = i; bs = o.s; }
  }
  const t = T.TRAILS[best];
  const goal = bd <= T.ON_R ? t.end : T.pointAt(t, bs);
  const on = bd <= T.ON_R; // (on a trail: say where it leads, so she knows what to look for at its end)
  return { key: (on ? 'to' + best : 'prints') + n, cueText: card(!on ? phrase('scentmeadow.cue.prints') : t.id === 'hedgehog' ? phrase('scentmeadow.cue.to.hedgehog') : t.id === 'mouse' ? phrase('scentmeadow.cue.to.mouse') : phrase('scentmeadow.cue.to.basket')), goal: { x: goal.x, z: goal.z }, caller: null };
}

/**
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: unknown }} ctx the area life's own
 * @param {{ state: TrailsState }} trails scentmeadowtrailslife.js's
 */
export function createScentmeadowCues(ctx, trails) {
  let at = /** @type {Pt} */ ({ x: 0, z: 0 });
  const held = /** @type {import('../placestory/areacues.js').Cue} */ ({ key: '', cueText: null, goal: null, take: null, caller: null, paused: false, line: null });
  function cue() {
    const want = scentStep(trails.state, at);
    if (!want) return null;
    held.key = want.key; held.cueText = want.cueText; held.goal = want.goal; held.caller = want.caller; // (a waiting step keeps its caller on all the while)
    return held;
  }
  const engine = createAreaStoryCues({ place: 'scentmeadow', scene: ctx.scene, ground: { y: () => 0 }, reducedMotion: !!ctx.reducedMotion, audio: ctx.audio, cue });
  return {
    update(/** @type {number} */ dt, /** @type {Pt | null | undefined} */ cat, /** @type {unknown} */ camera, /** @type {unknown} */ session) {
      if (cat) at = cat;
      engine.update(dt, cat, camera, session, !solo());
    },
    dispose: () => engine.dispose(),
    get open() { return engine.open; },
  };
}
