// KUMQUAT'S BELL (the Night Market's story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?nightmarket=1 with the world). Nobody speaks: Kumquat, the stall cat, points (her bubble: a crate, an up-arrow, a bell),
// the bell chimes, the lanterns glow. The four stages in order, any pace, always ending well:
//   1 Look in the crate under the first noodle stall: only the red ribbon that tied her bell      2 Climb the iron stairs to the roof, where the washing basket swings on its rope
//   3 Nudge the bell out from behind the middle water tank: it rolls and chimes down the drainpipe      4 Carry it from the gutter grate to Kumquat and hang it on her collar: a wave of lantern light, and every stall puffs its steam
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The cast is the life's (src/world/nightmarketlife.js: Kumquat strolls by her stall; the story only reads where she is).
// No random number, no clock (the caller's dt). Reduced motion gives the end states (the bell has landed, the lanterns settled, no puff).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, ROLL_S, HEAR, WAVE_END_S, CRATE, CRATE_REACH, BASKET, BASKET_NEAR, BELL_HID, BELL_REACH, GRATE, KUMQUAT_REACH, rollAt, showAt, puffAt, beatAfter } from './beats.js';
import { crate, washingBasket, bell, grate, bubble, ringLights } from './props.js';
import { nightmarketCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ state?: () => { kumquat: { x: number, z: number, yaw: number } } }} NightLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.CRATE]: 'crate', [BEAT.ROOF]: 'up', [BEAT.TANK]: 'bell', [BEAT.HOME]: 'bell', [BEAT.TOLD]: null });
const START = Object.freeze({ x: -15.2, z: 3.6 }); // where Kumquat sits if the life is not there (a test)

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: NightLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const kumquat = () => session.areaLife?.state?.().kumquat ?? { ...START, yaw: 0 };

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const box = crate();
  box.group.position.set(CRATE.x, gy(CRATE), CRATE.z);
  host.add(box.group);
  const basket = washingBasket();
  basket.group.position.set(BASKET.x, gy(BASKET), BASKET.z);
  host.add(basket.group);
  const rolling = host.add(bell());
  rolling.position.set(BELL_HID.x, gy(BELL_HID) + 0.02, BELL_HID.z);
  rolling.visible = false;
  const drain = host.add(grate());
  drain.position.set(GRATE.x, gy(GRATE) + 0.01, GRATE.z);
  const collar = host.add(bell());
  collar.scale.setScalar(0.55);
  collar.visible = false;
  const bub = bubble();
  host.add(bub.group);
  const lights = ringLights(showAt, puffAt);
  host.add(lights.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.CRATE);
  let idle = 0, clock = 0, rollT = -1, ringT = -1, ribbon = false, roof = false, rolled = false, rung = false, bellOut = false, chimed = 0;
  const progress = () => { idle = 0; };

  function lookInCrate() {
    if (ribbon) return;
    ribbon = true; box.reveal(); progress();
    say('take', at(CRATE, 0.7), { line: phrase('nightmarket.story.crate') });
  }
  function climbed() {
    if (roof) return;
    roof = true; progress();
    walk.audio?.chime?.();
    host.say(phrase('nightmarket.story.roof'));
  }
  function nudgeBell() {
    if (rollT >= 0) return;
    rollT = 0; progress();
    say('use', at(BELL_HID, 0.4), { line: phrase('nightmarket.story.nudge') });
  }
  function landed() {
    rolled = true; rolling.visible = false; progress();
    say('success', at(GRATE, 0.5), { line: phrase('nightmarket.story.grate') });
  }
  function ringCollar() {
    if (rung) return;
    if (bellOut) host.removeItem('bell');
    rung = true; ringT = 0; progress();
    const k = kumquat();
    say('give', { x: k.x, y: gy(k) + 0.9, z: k.z }, { line: phrase('nightmarket.story.ring') });
    walk.audio?.findChime?.();
    collar.visible = true;
    lights.group.visible = true;
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.TANK) rolling.visible = true;
    else if (next === BEAT.HOME) bellOut = host.addItem({ id: 'bell', kind: 'ribbon', label: phrase('nightmarket.item.bell'), mesh: bell(), x: GRATE.x, z: GRATE.z });
    else if (next === BEAT.TOLD) host.say(phrase('nightmarket.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.CRATE) lookInCrate();
    else if (beat === BEAT.ROOF) climbed();
    else if (beat === BEAT.TANK) nudgeBell();
    else if (beat === BEAT.HOME) ringCollar();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.CRATE && !ribbon && dist(p, CRATE) <= CRATE_REACH) return { text: phrase('nightmarket.prompt.crate'), run: lookInCrate };
    if (beat === BEAT.TANK && rollT < 0 && dist(p, BELL_HID) <= BELL_REACH) return { text: phrase('nightmarket.prompt.bell'), run: nudgeBell };
    if (beat === BEAT.HOME && !rung && host.holding() === 'bell' && dist(p, kumquat()) <= KUMQUAT_REACH) return { text: phrase('nightmarket.prompt.ring'), run: ringCollar };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.CRATE) return [kumquat(), CRATE];
    if (beat === BEAT.ROOF) return [BASKET];
    if (beat === BEAT.TANK) return [BELL_HID];
    return beat === BEAT.HOME ? [host.holding() === 'bell' ? kumquat() : GRATE] : [];
  };

  host.say(phrase('nightmarket.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      basket.sway(reduced ? 0 : 0.05 * Math.sin(clock * 1.3));
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.CRATE ? CRATE : beat === BEAT.ROOF ? BASKET : beat === BEAT.TANK ? BELL_HID : null;
      if (next && !chimed && dist(p, next) <= HEAR && (beat !== BEAT.ROOF || gy(p) > 1)) { chimed = 1; walk.audio?.chime?.(); }
      if (beat === BEAT.ROOF && !roof && gy(p) > 4.5 && dist(p, BASKET) <= BASKET_NEAR) climbed();
      if (rollT >= 0 && !rolled) {
        rollT += d;
        const k = reduced ? 1 : Math.min(1, rollT / ROLL_S), r = rollAt(k);
        rolling.position.set(r.x, gy(BELL_HID) - r.drop + 0.02, r.z);
        rolling.rotation.set(0, r.spin, Math.PI / 2 * Math.sin(Math.min(1, k / 0.6) * Math.PI));
        if (k >= 1) landed();
      }
      if (ringT >= 0) {
        ringT += d;
        if (reduced) lights.still(); else lights.at(Math.min(ringT, WAVE_END_S));
        const kq = kumquat();
        collar.position.set(kq.x + Math.sin(kq.yaw) * 0.4, gy(kq) + 0.24, kq.z + Math.cos(kq.yaw) * 0.4);
        collar.rotation.x = reduced ? 0 : 0.12 * Math.sin(clock * 5) * Math.max(0, 1 - ringT / 3); // (it swings a moment, then hangs still)
      }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { ribbon, roof, rolled, rung });
      if (after !== beat) enter(after);
      // Kumquat's bubble floats over what she points at
      const k = kumquat();
      const where = beat === BEAT.ROOF ? at(BASKET, 3.4) : beat === BEAT.TANK ? at(BELL_HID, 1.5) : at(k, 1.3);
      bub.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bub.group.position.set(where.x, where.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), where.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Kumquat only points)
    cue: () => nightmarketCue({ beat, kumquat: kumquat(), holding: host.holding(), bellOut }),
    dispose() {
      gone = true;
      lights.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, ribbon, roof, rolled, rung, bellOut, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
