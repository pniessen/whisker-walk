// ZINC'S POSTCARDS (The Zinc Quays' story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?paris=1 with the world). Nobody speaks: Zinc, the booksellers' grey-blue cat, points
// (his bubble: a postcard, a loaf, a lamp, a stamp), nods and hums; the pigeons and the baker's cat are the place's own life. The beats in order, any pace, always ending well:
//   1 Say hello to Zinc by the last box     2 Three postcards blew away (the towpath, a cafe table, the bridge): carry each back to the box     3 The long loaf from the bakery to the foot of the zinc roof: the pigeon flutters down
//   4 Cross the bridge: its four lamps light, round and white, as she passes (Zinc walks ahead)     5 Sit with Zinc by the carousel: he stamps the card, round lights twinkle     6 He stays there, and she can sit with him again
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// (The design tells it one stage a day; a day's wait needs a saved step, which is a save-format change, so all four stages are played in the one walk, at any pace. The roof garden is reached by leaps that are not built, so the loaf goes to the roof's foot.)
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The far tower is never touched: no light, no glow, nothing near it. No random number, no clock (the caller's dt). Reduced motion gives the end states.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, LAMP_NEAR, SHOW_S, ZINC_AT, BOX, BOX_REACH, GREET_REACH, CARD_AT, LOAF_AT, FOOT, FOOT_REACH, PIGEON, OUT_AT, OUT_LOAF, RIDE_AT, RIDE_REACH, WALK_MPS, ZINC_WAIT_FAR, ROUTE, LAMPS, itemOf, beatAfter, zincAlong } from './beats.js';
import { animateCat } from '../../cat/animator.js';
import { aimHead } from '../../cat/headaim.js';
import { zincCat } from './zinccat.js';
import { postcard, longLoaf, roofPigeon, boxCards, lampGlow, stampMark, bubble } from './props.js';
import { parisCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.MEET]: 'card', [BEAT.CARDS]: 'card', [BEAT.LOAF]: 'loaf', [BEAT.LAMPS]: 'lamp', [BEAT.RIDE]: 'stamp', [BEAT.TOLD]: null });
const TRAIL = ROUTE.reduce((n, p, i) => (i ? n + dist(p, ROUTE[i - 1]) : 0), 0); // metres of Zinc's way to the carousel

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, peep?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff2c0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const zinc = zincCat();
  host.add(zinc.group);
  const inBox = boxCards();
  inBox.group.position.set(BOX.x, gy(BOX) + 1.15, BOX.z + 0.62);
  host.add(inBox.group);
  const pigeon = roofPigeon();
  pigeon.position.set(PIGEON.x, PIGEON.y, PIGEON.z);
  host.add(pigeon);
  const bread = longLoaf();
  bread.position.set(FOOT.x + 0.2, gy(FOOT) + 0.02, FOOT.z + 0.5);
  bread.visible = false;
  host.add(bread);
  const glows = LAMPS.map((l) => { const g = lampGlow(); g.group.position.set(l.x, l.y, l.z); host.add(g.group); return g; });
  const stamp = stampMark();
  host.add(stamp.group);
  const bub = bubble();
  host.add(bub.group);
  /** The life's own Zinc sleeps by the box: the story's Zinc stands in for him while it runs. */
  let lifeZinc = /** @type {import('three').Object3D | null} */ (null);
  const hideLifeZinc = () => { lifeZinc ??= host.scene.getObjectByName('paris:zinc') ?? null; if (lifeZinc) lifeZinc.visible = false; };

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MEET);
  let idle = 0, clock = 0, chimed = 0, walked = 0, fedT = -1, stampT = 0, lampT = /** @type {number[]} */ (LAMPS.map((_l, i) => (i % 2 ? -0.35 : 0))); // (the second lamp of a pair comes up a moment after the first: in turn)
  let wokeT = 0, saidWait = false;
  let met = false, cards = 0, fed = false, lamps = 0, stamped = false, out = false;
  /** the thing lying out for this beat, and where */
  let lying = /** @type {string | null} */ (null), lyingAt = /** @type {Pt | null} */ (null);
  const progress = () => { idle = 0; };
  const holding = () => host.holding();
  const zincAt = () => (beat >= BEAT.RIDE || (reduced && beat === BEAT.LAMPS) ? zincAlong(Infinity) : beat === BEAT.LAMPS ? zincAlong(walked) : { ...zincAlong(0), yaw: 0 });

  /** Lay the beat's thing out in the world (replacing any other of the story's). */
  function lay(/** @type {string} */ id, /** @type {Pt} */ p) {
    clear();
    const loaf = id === 'loaf';
    lying = host.addItem({ id, kind: 'ribbon', label: phrase(loaf ? 'paris.item.loaf' : 'paris.item.card'), mesh: loaf ? longLoaf() : postcard(), x: p.x, z: p.z }) ? id : null;
    lyingAt = p;
  }
  function clear() { if (lying) host.removeItem(lying); lying = null; lyingAt = null; }
  function meet() {
    if (met) return;
    met = true; progress();
    say('success', at(ZINC_AT, 1), { line: phrase('paris.story.met') });
  }
  function putCard() {
    if (cards >= CARD_AT.length) return;
    clear(); progress();
    cards++;
    inBox.show(cards);
    say('give', at(BOX, 1.7), { line: phrase(cards === 1 ? 'paris.story.card0' : cards === 2 ? 'paris.story.card1' : 'paris.story.card2') });
    walk.audio?.findChime?.();
    sparkle(at(BOX, 1.7), 0xfff2c0, 10);
    if (cards < CARD_AT.length) lay(`card${cards}`, CARD_AT[cards]);
  }
  function feed() {
    if (fed) return;
    fed = true; clear(); progress();
    bread.visible = true;
    fedT = 0;
    say('give', at(FOOT, 0.8), { line: phrase('paris.story.loaf') });
    walk.audio?.findChime?.();
    walk.audio?.peep?.(0.8);
    sparkle(at(FOOT, 0.8), 0xfff2c0, 10);
  }
  function light(/** @type {number} */ i) {
    if (lamps & (1 << i)) return;
    lamps |= 1 << i; progress();
    say('look', { x: LAMPS[i].x, y: LAMPS[i].y, z: LAMPS[i].z }, { line: phrase('paris.story.lamp') });
    walk.audio?.chime?.();
  }
  const lampCount = () => LAMPS.reduce((n, _l, i) => n + (lamps & (1 << i) ? 1 : 0), 0);
  function sit() {
    if (stamped) { say('use', at(RIDE_AT, 1.2), { line: phrase('paris.story.again') }); walk.audio?.peep?.(0.6); return; }
    stamped = true; progress(); stampT = reduced ? 1 : 0.001;
    say('success', at(RIDE_AT, 1.4), { line: phrase('paris.story.ride') });
    walk.audio?.chime?.();
    sparkle(at(RIDE_AT, 1.6), 0xffe9a8, 16);
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0; out = false;
    if (next === BEAT.CARDS) lay('card0', CARD_AT[0]);
    else if (next === BEAT.LOAF) { lay('loaf', LOAF_AT); host.say(phrase('paris.story.loafLook')); }
    else if (next === BEAT.LAMPS) { clear(); host.say(phrase('paris.story.lamps')); }
    else if (next === BEAT.RIDE) host.say(phrase('paris.story.lit'));
    else if (next === BEAT.TOLD) host.say(phrase('paris.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. (A thing she is not carrying is set down by its place first; the next ninety seconds finish it.) */
  function nudge() {
    idle = 0;
    if (beat === BEAT.MEET) meet();
    else if (beat === BEAT.LAMPS) { const i = LAMPS.findIndex((_l, k) => !(lamps & (1 << k))); if (i >= 0) light(i); }
    else if (beat === BEAT.RIDE) sit();
    else if (!holding() && !out && lying) { lay(lying, beat === BEAT.LOAF ? OUT_LOAF : OUT_AT); out = true; host.say(phrase(beat === BEAT.LOAF ? 'paris.story.outLoaf' : 'paris.story.out')); }
    else if (beat === BEAT.CARDS) putCard();
    else if (beat === BEAT.LOAF) feed();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.MEET && dist(p, ZINC_AT) <= GREET_REACH) return { text: phrase('paris.prompt.greet'), run: meet };
    if (beat === BEAT.CARDS && holding() === itemOf(beat, cards) && dist(p, BOX) <= BOX_REACH) return { text: phrase('paris.prompt.card'), run: putCard };
    if (beat === BEAT.LOAF && holding() === 'loaf' && dist(p, FOOT) <= FOOT_REACH) return { text: phrase('paris.prompt.loaf'), run: feed };
    if (beat === BEAT.RIDE && dist(p, zincAt()) <= RIDE_REACH) return { text: phrase('paris.prompt.ride'), run: sit };
    if (beat === BEAT.TOLD && dist(p, zincAt()) <= RIDE_REACH) return { text: phrase('paris.prompt.again'), run: sit };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.MEET) return [ZINC_AT];
    if (beat === BEAT.TOLD) return [];
    if (beat === BEAT.LAMPS) return [LAMPS[Math.min(lampCount(), LAMPS.length - 1)]];
    if (beat === BEAT.RIDE) return [zincAt()];
    return [holding() === lying || holding() === itemOf(beat, cards) ? (beat === BEAT.LOAF ? FOOT : BOX) : lyingAt ?? BOX];
  };

  host.say(phrase('paris.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      hideLifeZinc();
      // Zinc: asleep by the box (head down, still) until she says hello; then he looks at her; he walks over the bridge while the lamps light and waits by the carousel
      const z = zincAt();
      // far ahead of her, Zinc stops, turns round and waits (and says so, once), then walks on when she is near again
      const waiting = beat === BEAT.LAMPS && !reduced && !z.done && dist(p, z) > ZINC_WAIT_FAR;
      if (beat === BEAT.LAMPS && !reduced && !waiting) walked = Math.min(TRAIL, walked + WALK_MPS * d);
      if (waiting && !saidWait) { saidWait = true; host.say(phrase('paris.story.wait')); }
      else if (!waiting && dist(p, z) < ZINC_WAIT_FAR * 0.6) saidWait = false;
      zinc.group.position.set(z.x, gy(z), z.z);
      const striding = beat === BEAT.LAMPS && !reduced && !z.done && !waiting;
      zinc.group.rotation.y = (striding ? z.yaw : Math.atan2(p.x - z.x, p.z - z.z)) + Math.PI; // (the cat model faces -z)
      if (met && wokeT < 1.6) wokeT += d;
      const pose = !met ? 'nap' : stampT > 0 && stampT < 1 ? 'swipe' : striding ? 'follow' : wokeT < 1.6 && !reduced ? 'stretch' : 'requestPet'; // (asleep; a paw press for the stamp; a real walk; a stretch on waking; then sitting, looking at her)
      const speed = striding ? WALK_MPS : 0;
      animateCat(zinc.cat, pose, clock, speed, reduced);
      if (!reduced) aimHead(zinc.cat, { x: p.x, y: gy(p) + 0.5, z: p.z }, d, pose, speed);
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.MEET ? ZINC_AT : beat === BEAT.RIDE ? z : lyingAt && holding() !== lying ? lyingAt : null;
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      if (beat === BEAT.LAMPS) LAMPS.forEach((l, i) => { if (dist(p, l) <= LAMP_NEAR) light(i); });
      // the lamps' glows come up
      glows.forEach((g, i) => { if (lamps & (1 << i)) lampT[i] = Math.min(1, lampT[i] + (reduced ? 1 : d / SHOW_S)); g.set(lampT[i]); });
      // the pigeon flutters down to the loaf, with a small hop at the end
      if (fedT >= 0) {
        fedT = Math.min(1, fedT + (reduced ? 1 : d / 1.6));
        const k = fedT, to = at({ x: FOOT.x + 0.9, z: FOOT.z + 0.9 });
        pigeon.position.set(PIGEON.x + (to.x - PIGEON.x) * k, PIGEON.y + (to.y - PIGEON.y) * k + (reduced ? 0 : Math.sin(k * Math.PI) * 0.9), PIGEON.z + (to.z - PIGEON.z) * k);
      } else pigeon.rotation.y = Math.PI + (reduced ? 0 : 0.35 * Math.sin(clock * 0.9));
      // the stamp floats up over Zinc and settles
      if (stampT > 0 && stampT < 1) stampT = Math.min(1, stampT + d / 1.2);
      if (stamped) { const s = at(RIDE_AT, 1.7 + (reduced ? 0 : 0.12 * Math.sin(clock * 2))); stamp.group.position.set(s.x, s.y, s.z); stamp.show(stampT); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { met, cards, fed, lamps: lampCount(), stamped });
      if (after !== beat) enter(after);
      // Zinc's bubble floats over what he points at
      const spot = beat === BEAT.MEET ? at(z, 1.7) : beat === BEAT.CARDS || beat === BEAT.LOAF ? (holding() ? (beat === BEAT.LOAF ? { x: PIGEON.x, y: PIGEON.y + 1.1, z: PIGEON.z } : at(BOX, 2.6)) : at(lyingAt ?? BOX, 2.2)) : beat === BEAT.LAMPS ? at(LAMPS[Math.min(lampCount(), LAMPS.length - 1)], 1.2) : at(z, 1.7);
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Zinc only points)
    cue: () => parisCue({ beat, zinc: zincAt(), holding: holding(), lying, at: lyingAt, cards, lamps: lampCount() }),
    dispose() {
      gone = true;
      if (lifeZinc) lifeZinc.visible = true;
      zinc.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get zinc() { return zincAt(); },
    get state() { return { beat, met, cards, fed, lamps: lampCount(), stamped, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
