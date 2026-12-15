// A Button for a Key, the Market Square's story (docs/story-drafts/market.md): a boy by the fountain, his toy boat's key
// lost, a chain of swaps; then its little flag blown up to a balcony and two boards to earn for the way up. The rules are
// rules.js, the world is scene.js; here: what interact does, what the prompt says, and what moves by itself. Everything is
// told in the world: the only words are the prompt lines.
import { createMarketScene } from './scene.js';
import { createKeyView } from './view.js';
import { marketCue } from './cue.js';
import { stillMotion } from '../../reducedmotion.js';
import { FLAG, LABELS, KEY_IDS, ITEMS, STALL_IDS, isKey, readState, slotsOf, placeOf, take, putBack, offer, atBoy, finishLunch, neededStalls } from './rules.js';
import { BOY, BASKET, HOMES, BALCONY, BOY_R, BASKET_R, KEY_R, FLAG_R, OFFER_R, SEEN_R, AWAY_R, MIDDLE_R, BOAT, munchAt, offerSpot, keySpot } from './layout.js';
import { answer } from '../../answers/index.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').MarketState} MarketState */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ text: string, run: () => void }} Act */

export const STUCK_S = 45, SIGH_EVERY = 9, SIGH_S = 2.2; // s with nothing swapped before the next seller sighs over his broken thing
const NOD_S = 0.8;
const TAKE_R = 1.2;
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const label = (/** @type {string} */ id) => LABELS[/** @type {keyof typeof LABELS} */ (id)];

/** The broken thing a seller sighs over. */
export function brokenAt(/** @type {MarketState} */ st, /** @type {string} */ stall) {
  if (stall === 'bric') return st.stage === 4 ? 'stand' : 'vase';
  if (stall === 'butcher') return st.flags & FLAG.FITTED ? 'block' : 'apron';
  return stall;
}

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  const scene = createMarketScene(host);
  const walk = /** @type {{ audio?: { trill?: (v: number) => void, landThump?: () => void, tick?: (v: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const { session } = host;
  const view = createKeyView(typeof document === 'undefined' ? null : document);
  const spots = Object.fromEntries(STALL_IDS.map((id) => [id, offerSpot(id)]));
  let stuck = 0, sigh = /** @type {{ stall: string, t: number, still: boolean } | null} */ (null), seen = false;
  let nod = /** @type {{ stall: string, t: number, still: boolean } | null} */ (null);
  let eat = /** @type {{ t: number, bite: number, still: boolean } | null} */ (null);

  function save() {
    host.setFlags(st.flags);
    host.advance(st.step);
    slotsOf(st).forEach((v, i) => host.setSlot(i, v));
    if (st.flags & FLAG.HOME) {
      host.finish('the toy boat sailing with its flag');
      host.keep(0);
    }
  }
  function apply(/** @type {MarketState} */ next) {
    st = next;
    save();
    scene.sync(st);
    stuck = 0;
    sigh = null;
  }
  save(); // (what a merge of two devices left askew is put right once)
  scene.sync(st);

  // every press answers (src/answers/index.js): the reaction at `where`, its sound, and the line (a phrase id, or none)
  /** @param {import('../../answers/index.js').Kind} kind @param {{ x: number, z: number, y?: number }} where @param {string | null} [lineId] */
  const say = (kind, where, lineId = null) => answer(kind, where, { session, audio: walk.audio, scene: host.scene, ground: host.ground, reduced: !!host.reducedMotion, lineId });
  const boatAt = () => ({ x: BOAT.x, z: BOAT.z, y: host.ground.y(BOAT.x, BOAT.z) + 0.9 });
  const flagAt = () => ({ x: BALCONY.x, z: BALCONY.z, y: BALCONY.y });

  const mouthFree = () => !session.carry?.mouth.held || host.holding() !== null;
  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);

  function boyAct() {
    if (st.flags & FLAG.HOME) return null;
    const fitted = (st.flags & FLAG.FITTED) !== 0;
    if (isKey(st.mouth)) {
      return {
        text: 'E — show him the key',
        run() {
          const r = atBoy(st);
          if (r?.result === 'fitted') {
            view.close();
            apply(r.st);
            scene.sail();
            walk.audio?.trill?.(1);
            say('success', boatAt(), 'answer.success.sail');
          } else {
            scene.shake();
            view.show(true, st.mouth);
            walk.audio?.landThump?.();
            say('notyet', boatAt(), 'answer.notyet.key');
          }
        },
      };
    }
    if (st.mouth === 'flag') {
      return { text: 'E — give him the flag', run: () => { const r = atBoy(st); if (r) { apply(r.st); walk.audio?.trill?.(1); say('success', boatAt(), 'answer.success.sail'); } } };
    }
    return fitted ? null : { text: 'E — look at the boat', run: () => { view.show(st.stage >= 5, st.mouth); say('look', boatAt(), 'answer.look.boat'); } };
  }

  function basketAct() {
    const id = st.basket;
    if (!id || !mouthFree()) return null;
    return { text: `E — take the ${label(id)} from the basket`, run: () => { const next = take(st, id); if (next) { apply(next); say('take', BASKET, 'answer.take.thing'); } else say('notyet', BASKET, 'answer.notyet.else'); } };
  }

  function keyAct(/** @type {At} */ p) {
    if (st.stage < 5 || st.flags & FLAG.FITTED || !mouthFree()) return null;
    let best = -1, d = KEY_R;
    KEY_IDS.forEach((_id, i) => { const k = dist(p, keySpot(i)); if (k <= d) { d = k; best = i; } });
    if (best < 0) return null;
    const id = KEY_IDS[best];
    if (placeOf(st, id) === 'home') {
      return { text: isKey(st.mouth) ? 'E — change keys' : 'E — take this key', run: () => { const next = take(st, id); if (next) { apply(next); say('take', keySpot(best), 'answer.take.key'); } else say('notyet', keySpot(best), 'answer.notyet.else'); } };
    }
    return st.mouth === id ? { text: 'E — put the key back', run: () => { const next = putBack(st); if (next) { apply(next); say('give', keySpot(best), 'answer.give.key'); } else say('notyet', keySpot(best), 'answer.notyet.else'); } } : null;
  }

  // holding one thing, beside another lying in the square: the first goes back where it came from
  function swapAct(/** @type {At} */ p) {
    if (!st.mouth || host.holding() === null) return null;
    const id = ITEMS.find((i) => Object.hasOwn(HOMES, i) && placeOf(st, i) === 'home' && dist(p, HOMES[/** @type {keyof typeof HOMES} */ (i)]) <= TAKE_R);
    return id ? { text: `E — take the ${label(id)}`, run: () => { const next = take(st, id); if (next) { apply(next); say('take', HOMES[/** @type {keyof typeof HOMES} */ (id)], 'answer.take.thing'); } else say('notyet', HOMES[/** @type {keyof typeof HOMES} */ (id)], 'answer.notyet.else'); } } : null;
  }

  function offerAct(/** @type {At} */ p) {
    const gave = st.mouth;
    if (!gave || host.holding() !== gave) return null;
    let stall = /** @type {string | null} */ (null), d = OFFER_R;
    for (const id of STALL_IDS) { const k = dist(p, spots[id]); if (k <= d) { d = k; stall = id; } }
    if (!stall || !offer(st, stall)) return null;
    const at = stall;
    return {
      text: `E — offer the ${label(gave)}`,
      run() {
        const r = offer(st, at);
        if (!r) { say('notyet', spots[at], 'answer.notyet.else'); return; }
        apply(r.st);
        say('give', spots[at], 'answer.give.stall');
        if (r.result === 'basket') {
          scene.fly(gave, at);
          walk.audio?.landThump?.();
        } else {
          nod = { stall: at, t: 0, still: stillMotion(host.reducedMotion) };
          walk.audio?.trill?.(0.8);
        }
      },
    };
  }

  /** @returns {Act | null} */
  function act(/** @type {At} */ p) {
    if (view.open) return { text: 'E — close the picture', run: () => { view.close(); say('look', boatAt(), 'answer.look.away'); } };
    if (session.perched) {
      if (placeOf(st, 'flag') !== 'home' || scene.flagFlying || !mouthFree() || p.y < BALCONY.y - 0.2 || dist(p, BALCONY) > FLAG_R) return null;
      // (the flag is gone until the key is fitted, so this prompt is not offered before it: the else is kept so a take that cannot happen is never silent)
      return { text: 'E — take the little flag', run: () => { const next = take(st, 'flag'); if (next) apply(next); else say('notyet', flagAt(), 'answer.notyet.boatkey'); } };
    }
    const toBoy = dist(p, BOY), toBasket = dist(p, BASKET);
    const basket = toBasket <= BASKET_R ? basketAct() : null;
    const boy = toBoy <= BOY_R ? boyAct() : null;
    return (basket && (!boy || toBasket < toBoy) ? basket : boy) ?? keyAct(p) ?? swapAct(p) ?? offerAct(p);
  }

  // She took something up with the walk's own "pick up", or her mouth should hold something it does not.
  function mind() {
    const held = host.holding();
    if (held && held !== st.mouth) {
      const next = take(st, held);
      if (next) apply(next);
    } else if (!held && st.mouth && !session.carry?.mouth.held) scene.sync(st);
  }

  // the cheese seller finishes his lunch: once, after she has seen what he wanted, and while she is in the middle of the square
  function lunch(/** @type {At} */ p) {
    if (!finishLunch(st)) return;
    const d = dist(p, spots.cheese);
    if (d <= SEEN_R) seen = true;
    else if (seen && d >= AWAY_R && Math.hypot(p.x, p.z) <= MIDDLE_R) {
      const next = finishLunch(st);
      if (next) apply(next);
      session.fx?.burst({ x: spots.cheese.x, y: 1.1, z: spots.cheese.z }, 0xf6d98a, 24);
      eat = { t: 0, bite: -1, still: stillMotion(host.reducedMotion) };
    }
  }

  function arm(/** @type {string} */ stall, /** @type {number} */ k) {
    const keeper = session.market?.keepers?.[stall];
    if (keeper?.arm) keeper.arm.rotation.z += 1.3 * k; // (after the stalls' own frame, which sets it afresh each time)
  }
  // the cheese seller eats what was left: three bites, an arm to his mouth and a small tick each (the crumbs are on his counter already). Reduce motion: the arm is held, the ticks stay
  function munch(/** @type {number} */ dt) {
    if (!eat) return;
    eat.t += dt;
    const m = munchAt(eat.t);
    if (!m) { eat = null; return; }
    if (m.bite !== eat.bite) { eat.bite = m.bite; walk.audio?.tick?.(0.8); }
    if (!eat.still) arm('cheese', m.k);
  }
  function gestures(/** @type {number} */ dt, /** @type {At} */ p) {
    munch(dt);
    if (nod) {
      nod.t += dt;
      if (nod.t >= NOD_S) nod = null;
      else if (!nod.still) arm(nod.stall, Math.sin((Math.PI * nod.t) / NOD_S));
    }
    const needed = neededStalls(st);
    if (!needed.length || st.flags & FLAG.HOME) return;
    stuck += dt;
    if (!sigh) {
      if (stuck < STUCK_S) return;
      const stall = needed.reduce((a, b) => (dist(p, spots[b]) < dist(p, spots[a]) ? b : a));
      sigh = { stall, t: 0, still: stillMotion(host.reducedMotion) };
      session.fx?.burst({ x: spots[stall].x, y: 1.9, z: spots[stall].z }, 0xe8e4dc, 5);
    }
    sigh.t += dt;
    const k = sigh.t < SIGH_S ? Math.sin((Math.PI * sigh.t) / SIGH_S) : 0;
    scene.lift(brokenAt(st, sigh.stall), k);
    if (k && !sigh.still) arm(sigh.stall, k);
    if (sigh.t >= SIGH_S) { sigh = null; stuck = STUCK_S - SIGH_EVERY; }
  }

  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      mind();
      if (view.open && dist(p, BOY) > BOY_R + 1.2) view.close();
      lunch(p);
      scene.update(dt, st, view.open);
      gestures(dt, p);
    },
    prompt: (/** @type {At} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    cue: () => marketCue(st, session.cat.position),
    interact() { lastPrompt?.run?.(); },
    paused() { view.close(); }, // a second cat has joined on this screen: nothing of the story's stays over it
    dispose() {
      view.close();
      scene.dispose();
    },
    // (for the tests)
    get state() { return st; },
    view,
    scene,
  };
}

export const story = { start };
