// THE MAGPIE'S STASH, the Rooftops' story (a lazy chunk on the place story host, docs/story-host.md). A magpie steals the
// pigeons' bell. Its nest is on the lantern roof: with Long Leap she lures it away with a scrap of foil in the sun and leaps;
// without it the skill's course lands her there. She tips the nest and takes three things home: the bell (sneak), a brass
// eyepiece (the telescope shows a bare spike) and a little weathercock (to the top of the clock tower, last). Without the
// skill, the third walk after the theft is windy and the nest blows down by itself, so nobody is stuck.
//
// It begins on a walk alone once she has Long Leap or its trial is ready, and is saved in the shared record only (rules.js).
// Nothing is told in cue cards: the magpie, the glints and the prompts beside things say it all.
import { hasSkill } from '../../skills.js';
import { phrase } from '../../clanphrases.js';
import { cuesOn } from '../../cues.js';
import { storyAnswers } from '../../answers/index.js';
import { NAMES, PAID } from './words.js';
import { LEAP, FLAG, MOUTH, WINDY_WALK, readState, released, storyDue, waitsOf, waitBits } from './rules.js';
import { createMagpieScene, homeOf } from './scene.js';
import { createSpyglass } from './view.js';
import { createAntics } from './antics.js';
import { magpieCue } from './cue.js';
import {
  HIGH_Y, TOP_Y, LANTERN, LOFT, TAKEOFF, NEST, THEFT_FROM, THEFT_PASS, THEFT_LAND, PILE, GUARD, FOIL_SPOTS, SUN, SCARED_AT, LOFT_PERCH, TOWER_PERCH,
  TELESCOPE_AT, SPIKE_AT, TAKE_R, TAKEOFF_R, NEST_R, TELESCOPE_R, SPIKE_R,
} from './spots.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').MagpieState} MagpieState */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ text: string, run: () => void }} Act */
/** @typedef {{ audio?: { bell?(): void, chime?(): void, peep?(v?: number): void, creak?(v?: number): void, trill?(v?: number): void } | null, player?: object | null }} Walk */
/** @typedef {{ traversal?: { busy?: boolean, hop?: unknown, pressKind?(c: object): string | null } | null, perched?: { x: number, z: number } | null, trialStory?: { holdOffer(): boolean, failed(): void } | null, storyLooking?: boolean, storyCard?: { isOpen?(): boolean } | null }} Sess */

export const LOOK = Object.freeze({ preen: 3.5, rise: 0.9, look: 2.2 }); // the magpie's round while she has the bell (s)
const THEFT_WAIT = 1.5; // a clear view this long before the theft: the start card (and its download) first
const HEARD_S = 0.12; // moving this long under its eye
const MOVING = 0.25; // m/s
const THEFT_SWOOP = 1.8, THEFT_SHOW = 2.4, THEFT_IN = 2.2, THEFT_SIT = 3, THEFT_OUT = 4;
export const THEFT_S = THEFT_SWOOP + THEFT_SHOW + THEFT_IN + THEFT_SIT + THEFT_OUT; // (after THEFT_WAIT)
export const WINDY_S = 5; // into a windy walk, the nest blows down
const WINDY_REST = 1.05; // the washing's lean: standing out
const LOOK_S = 0.5; // on the crate before the view comes
const CRATE = Object.freeze({ x: 35.85, z: 8.15 }); // world/roofsplan.js TELESCOPE_CRATE
const WHEEL_S = 30;

const flat = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const LOFT_AT = { x: (LOFT.x0 + LOFT.x1) / 2, y: HIGH_Y, z: (LOFT.z0 + LOFT.z1) / 2 }; // (the middle of the loft, where the bell hangs)
const near = (/** @type {At} */ p, /** @type {At} */ s, /** @type {number} */ r) => Math.abs(p.y - s.y) < 0.9 && flat(p, s) <= r;
const inside = (/** @type {At} */ p, /** @type {{ x0: number, x1: number, z0: number, z1: number }} */ b, m = 0.3) => p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m;
const onLantern = (/** @type {At} */ p) => p.y > HIGH_Y - 0.3 && p.y < HIGH_Y + 1 && inside(p, LANTERN);
const onStoryRoofs = (/** @type {At} */ p) => p.y > 8.5 && p.x > -40.5 && p.z < 12.5; // the warehouse, the corner shop and what stands on them

// What is worth a look now (the glints), from the record and whether she leaps. Nothing before the theft.
/** @returns {At[]} */
function targetsOf(/** @type {ReturnType<typeof readState>} */ st, /** @type {() => boolean} */ leaps) {
  const has = (/** @type {number} */ bit) => (st.flags & bit) !== 0;
  if (st.step === 0) return [];
  if (!has(FLAG.DOWN)) {
    if (st.mouth === 'foil') return [FOIL_SPOTS[SUN]];
    if (has(FLAG.LURED)) return [TAKEOFF, NEST];
    return leaps() ? [homeOf('foil'), NEST] : [NEST];
  }
  if (st.mouth === 'bell') return [{ x: -33, y: HIGH_Y, z: -43.4 }];
  if (st.mouth === 'eyepiece') return [TELESCOPE_AT];
  if (st.mouth === 'cock') return [SPIKE_AT];
  const out = /** @type {At[]} */ ([]);
  if (!has(FLAG.BELL)) out.push(PILE.bell);
  if (!has(FLAG.EYE)) out.push(PILE.eyepiece);
  if (released(st)) out.push(PILE.cock);
  else if (has(FLAG.EYE) && !has(FLAG.LOOKED)) out.push({ ...TELESCOPE_AT, x: CRATE.x, z: CRATE.z });
  return out;
}

/** @param {StoryHost} host */
export function start(host) {
  const session = /** @type {Sess} */ (/** @type {unknown} */ (host.session));
  const walk = /** @type {Walk} */ (host.walk);
  const sound = walk.audio;
  const say = storyAnswers(host, walk); // every press answers (src/answers/index.js): the reaction at `at`, its sound, its line
  const state = () => host.progression.state;
  const rec = host.record();
  let st = readState(rec);
  const scene = createMagpieScene(host);
  const { bird } = scene;
  const cued = cuesOn(); // (read once, not per frame: it builds a URLSearchParams. ?cues=1: the shared marks, not these)
  const view = createSpyglass(typeof document === 'undefined' ? null : document);
  const leaps = () => hasSkill(state(), LEAP);
  const has = (/** @type {number} */ bit) => (st.flags & bit) !== 0;
  const mouthFree = () => !host.session.carry?.mouth.held;
  const doneBefore = host.isDone();

  // ---- the walks waited, and a windy one --------------------------------------
  let windy = 0; // s until the wind takes the nest (0: a calm walk)
  const wash = /** @type {{ washSway?: { uWashRest?: { value: number } } }} */ (/** @type {unknown} */ (host.areaData)).washSway?.uWashRest ?? null;
  const calm = wash?.value ?? 0;
  if (!doneBefore) {
    if (!(host.resumed && host.slot(1) === 1)) {
      const counts = st.step >= 1 && !has(FLAG.DOWN) && !leaps();
      host.setSlot(1, counts ? 1 : 0);
      if (counts) {
        host.setFlags(waitBits(waitsOf(st.flags) + 1));
        st = readState(host.record());
      }
    }
    if (st.step >= 1 && !has(FLAG.DOWN) && !leaps() && waitsOf(st.flags) >= WINDY_WALK) {
      windy = WINDY_S;
      if (wash) wash.value = WINDY_REST;
    }
  }

  let t = 0;
  let theft = /** @type {{ t: number, leg: number, wait: number } | null} */ (!doneBefore && st.step === 0 ? { t: 0, leg: -1, wait: 0 } : null);
  const sneak = { t: 0, moved: 0, jingle: 0 };
  const last = { x: NaN, y: 0, z: 0 };
  let looked = 0;
  let ending = 0; // s of the pigeons' wheeling left
  let endAt = /** @type {At} */ (SPIKE_AT);
  let swoop = 0; // s left of the magpie taking the bell back
  let aim = ''; // where the magpie is bound
  const antics = createAntics({ bird, sound, reducedMotion: host.reducedMotion });

  const hooks = { holdOffer: () => st.step === 0 || !!theft, failed: () => {} }; // the course's offer waits for the theft
  if (!doneBefore) session.trialStory = hooks;

  const foilOut = () => !doneBefore && st.step >= 1 && !has(FLAG.LURED) && !has(FLAG.DOWN) && (leaps() || st.mouth === 'foil');
  let drawnFoil = foilOut();
  const refresh = () => {
    scene.sync(st, { foilOut: (drawnFoil = foilOut()) });
    session.storyLooking = has(FLAG.EYE) && !has(FLAG.COCK) && !doneBefore; // no moon over the look for the spike (world/roofsmoments.js)
  };
  function save() {
    host.setFlags(st.flags);
    host.advance(st.step);
    host.setSlot(0, MOUTH.indexOf(st.mouth));
  }
  function apply(/** @type {Partial<MagpieState>} */ change) {
    st = { ...st, ...change };
    save();
    refresh();
  }
  // a thing home, saved and paid a few paws (once ever: only the first write of its flag says true)
  function home(/** @type {number} */ bit, /** @type {string} */ id, /** @type {Partial<MagpieState>} */ change = {}) {
    const first = !host.hasFlags(bit);
    apply({ mouth: '', flags: st.flags | bit, ...change });
    if (first) host.walk.log && /** @type {{ awardOnce(type: string, key: string, label: string): number }} */ (host.walk.log).awardOnce('perk', `placestory-roofs-${id}`, PAID[id]());
    sound?.chime?.();
  }

  function tip() {
    apply({ flags: st.flags | FLAG.DOWN, step: Math.max(st.step, 2), mouth: st.mouth === 'foil' ? '' : st.mouth });
    scene.tip();
    bird.flap();
    sound?.creak?.(0.6);
    sound?.bell?.(); say('success', NEST, { lineId: 'answer.success.tip' });
  }
  // At the take-off, with the magpie sitting on its nest, she will not leap at it.
  const guards = (/** @type {At} */ p) => !doneBefore && !theft && !has(FLAG.DOWN) && !has(FLAG.LURED) && st.step !== 0 && leaps()
    && !session.perched && !session.traversal?.busy && near(p, TAKEOFF, TAKEOFF_R);
  function setCock() {
    home(FLAG.COCK, 'cock', { step: 3 }); say('success', SPIKE_AT, { lineId: 'answer.success.cock' });
    host.finish(phrase('magpie.award'));
    ending = WHEEL_S;
    const p = host.cat.position;
    endAt = { x: p.x + (p.x < SPIKE_AT.x - 0.1 ? -0.45 : 0.45), y: TOP_Y, z: p.z + 0.35 };
  }

  // ---- what the action button does where she stands ---------------------------
  const nearThing = (/** @type {At} */ p) => {
    const out = /** @type {string[]} */ ([]);
    if (foilOut()) out.push('foil');
    if (has(FLAG.DOWN)) {
      if (!has(FLAG.BELL)) out.push('bell');
      if (!has(FLAG.EYE)) out.push('eyepiece');
      if (!has(FLAG.COCK) && released(st)) out.push('cock');
    }
    return out.find((id) => id !== st.mouth && near(p, homeOf(id), TAKE_R)) ?? null;
  };
  /** @returns {Act | null} */
  function deliver(/** @type {At} */ p) {
    if (st.mouth === 'foil') {
      const i = FOIL_SPOTS.findIndex((s) => near(p, s, TAKE_R));
      if (i < 0) return null;
      // in a shadow nothing flashes: she keeps hold of it
      // (the shade shows nothing: the foil stays in her mouth, and only the sun makes it flash)
      return { text: phrase('magpie.foil.put'), run: () => { if (i !== SUN) say('notyet', FOIL_SPOTS[i], { lineId: 'answer.notyet.foil' });
        else { apply({ mouth: '', flags: st.flags | FLAG.LURED }); sound?.bell?.(); say('give', FOIL_SPOTS[i], { lineId: 'answer.give.foil' }); } } };
    }
    if (st.mouth === 'bell' && p.y > HIGH_Y - 0.4 && inside(p, LOFT)) return { text: phrase('magpie.bell.hang'), run: () => { home(FLAG.BELL, 'bell'); scene.ring(); sound?.bell?.(); say('give', LOFT_AT, { lineId: 'answer.give.bell' }); } };
    if (st.mouth === 'eyepiece' && near(p, TELESCOPE_AT, TELESCOPE_R)) return { text: phrase('magpie.eyepiece.fit'), run: () => { home(FLAG.EYE, 'eyepiece'); say('give', TELESCOPE_AT, { lineId: 'answer.give.eyepiece' }); } };
    if (st.mouth === 'cock' && near(p, SPIKE_AT, SPIKE_R)) return { text: phrase('magpie.cock.set'), run: setCock };
    return null;
  }
  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);
  /** @returns {Act | null} */
  function act(/** @type {At} */ p) {
    if (doneBefore || theft || session.perched || session.traversal?.busy) return null;
    if (!has(FLAG.DOWN) && onLantern(p) && near(p, NEST, NEST_R)) return { text: phrase('magpie.tip'), run: tip };
    const there = deliver(p);
    if (there) return there;
    const mine = host.holding();
    const id = mine !== null || mouthFree() ? nearThing(p) : null;
    return id ? { text: phrase(mine ? 'magpie.swap' : 'magpie.take', NAMES[id]()), run: () => { sneak.t = 0; sneak.moved = 0; apply({ mouth: id }); if (id === 'bell') { sneak.jingle = 0.6; sound?.bell?.(); } say('take', homeOf(id), { lineId: mine ? 'answer.swap.thing' : 'answer.take.thing' }); } } : null;
  }

  // ---- the magpie ---------------------------------------------------------------
  function stepTheft(/** @type {number} */ dt) {
    if (!theft) return false;
    // not behind the start card: she is to see it (and the card is not to run ahead of her)
    if (theft.leg < 0) {
      theft.wait = session.storyCard?.isOpen?.() ? 0 : theft.wait + dt;
      bird.group.visible = theft.wait >= THEFT_WAIT;
      if (!bird.group.visible) return true;
    }
    if (st.step === 0) apply({ step: 1 });
    const was = theft.leg;
    theft.t += dt;
    // down to her, chattering with the bell; up to the course's start, chattering again; away to the nest
    const up = THEFT_SWOOP + THEFT_SHOW, sat = up + THEFT_IN;
    const x = theft.t;
    theft.leg = x < THEFT_SWOOP ? 0 : x < up ? 1 : x < sat ? 2 : x < sat + THEFT_SIT ? 3 : x < THEFT_S ? 4 : 5;
    if (theft.leg !== was) {
      if (theft.leg === 0) { bird.place(THEFT_FROM); bird.fly(THEFT_PASS, THEFT_SWOOP, 0.4); }
      if (theft.leg === 1) { bird.place(THEFT_PASS); bird.face(host.cat.position); }
      if (theft.leg === 2) bird.fly(THEFT_LAND, THEFT_IN, 3);
      if (theft.leg === 3) bird.place(THEFT_LAND);
      if (theft.leg === 4) bird.fly(NEST, THEFT_OUT, 9);
    }
    const chatter = theft.leg === 1 || theft.leg === 3;
    scene.carry('bell');
    sneak.jingle -= dt;
    if (sneak.jingle <= 0) {
      sneak.jingle = chatter ? 0.55 : 0.4;
      if (chatter) sound?.peep?.(0.5);
      else sound?.bell?.();
    }
    bird.update(dt, chatter ? 'chatter' : 'sit', host.reducedMotion);
    if (theft.leg === 5) {
      theft = null;
      aim = 'nest';
      bird.place(NEST);
      scene.carry(null);
    }
    return true;
  }

  // Where it wants to be, and what it does there.
  /** @returns {{ key: string, at: At, face?: At }} */
  function wants(/** @type {At} */ p) {
    if (ending > 0) return { key: 'end', at: endAt, face: p };
    if (doneBefore || host.isDone()) return { key: 'tower', at: TOWER_PERCH };
    if (!has(FLAG.DOWN)) {
      if (has(FLAG.LURED)) return { key: 'foil', at: { ...FOIL_SPOTS[SUN], x: FOIL_SPOTS[SUN].x + 0.4 }, face: FOIL_SPOTS[SUN] };
      return onLantern(p) ? { key: 'scared', at: SCARED_AT, face: p } : { key: 'nest', at: NEST };
    }
    if (st.mouth === 'bell') return { key: 'loft', at: LOFT_PERCH, face: p };
    if (!released(st) && !has(FLAG.COCK)) return { key: 'guard', at: GUARD, face: PILE.cock };
    return { key: 'tower', at: TOWER_PERCH, face: p };
  }

  // the look-then-freeze round, while she has the bell and it is watching from the loft
  function stepSneak(/** @type {number} */ dt, /** @type {At} */ p) {
    const speed = Number.isNaN(last.x) || !(dt > 0) ? 0 : Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) / dt;
    const moving = speed > MOVING;
    sneak.jingle -= dt;
    if (moving && sneak.jingle <= 0) { sneak.jingle = 0.6; sound?.bell?.(); } // the bell tinkles as she goes
    if (bird.flying) return /** @type {const} */ ('sit');
    sneak.t = (sneak.t + dt) % (LOOK.preen + LOOK.rise + LOOK.look);
    const phase = sneak.t < LOOK.preen ? 'preen' : sneak.t < LOOK.preen + LOOK.rise ? 'rise' : 'look';
    if (phase !== 'preen' && bird.group.userData.pose !== phase) sound?.peep?.(phase === 'look' ? 1 : 0.6); // its head is coming up; it is looking
    // (a hop under way cannot be stopped: it is not held against her)
    sneak.moved = phase === 'look' && moving && !session.traversal?.hop ? sneak.moved + dt : 0;
    if (sneak.moved >= HEARD_S) heard(p);
    return phase;
  }
  // heard: the bell goes back to the pile, and the magpie with it
  function heard(/** @type {At} */ p) {
    apply({ mouth: '' });
    bird.place({ x: p.x, y: p.y + 0.5, z: p.z });
    bird.fly(PILE.bell, 1.6, 1.2);
    swoop = 1.6;
    aim = '';
    sneak.t = 0;
    sneak.moved = 0;
    sound?.peep?.(0.9);
  }

  function stepBird(/** @type {number} */ dt, /** @type {At} */ p) {
    if (stepTheft(dt)) return;
    if (swoop > 0) {
      swoop -= dt;
      scene.carry('bell');
      bird.update(dt, 'sit', host.reducedMotion);
      return;
    }
    const antic = antics.step(dt, p);
    if (antic.back) aim = 'back'; // (and off to its place again)
    if (antic.busy) { scene.carry(null); return; }
    const want = wants(p);
    if (want.key !== aim) {
      if (!aim) bird.place(want.at); // the walk's start: it is simply there
      else bird.fly(want.at, want.key === 'tower' ? 2.8 : 1.8, want.key === 'end' ? 0.6 : 1.8);
      aim = want.key;
    } else if (!bird.flying) {
      bird.group.position.set(want.at.x, want.at.y, want.at.z);
      if (want.face) bird.face(want.face);
    }
    scene.carry(want.key === 'end' ? 'foil' : null);
    let pose = /** @type {'sit' | 'preen' | 'rise' | 'look' | 'chatter'} */ ('sit');
    if (st.mouth === 'bell') pose = stepSneak(dt, p);
    else if (want.key === 'foil') pose = t % 2 < 1 ? 'preen' : 'sit';
    else if (want.key === 'nest' || want.key === 'guard') pose = t % 7 < 1.4 ? 'preen' : 'sit';
    bird.update(dt, pose, host.reducedMotion);
  }

  // ---- the telescope ------------------------------------------------------------
  function stepLook(/** @type {number} */ dt) {
    const on = !!session.perched && flat(session.perched, CRATE) < 0.3 && has(FLAG.EYE) && !has(FLAG.COCK) && !doneBefore;
    looked = on ? looked + dt : 0;
    if (looked >= LOOK_S) {
      view.show();
      if (!has(FLAG.LOOKED)) { apply({ flags: st.flags | FLAG.LOOKED }); sound?.chime?.(); }
    } else if (!on) view.close();
  }

  // Her mouth is wanted elsewhere (a job, a second cat): what she holds of the story's goes back where it lay.
  const letGo = () => { if (st.mouth) apply({ mouth: '' }); };

  save(); // (what a merge of two devices left askew is put right once)
  refresh();
  bird.update(0, 'sit', host.reducedMotion);

  return {
    paused() { view.close(); session.storyLooking = false; letGo(); },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      t += dt;
      // A job under way gets her mouth once she is off the story's roofs; up here she may carry on.
      if (host.jobBusy() && !onStoryRoofs(p)) letGo();
      else if (st.mouth && host.holding() !== st.mouth && mouthFree()) refresh();
      if (windy > 0 && !theft && !session.storyCard?.isOpen?.() && (windy -= dt) <= 0) {
        windy = 0;
        if (!has(FLAG.DOWN)) {
          tip();
          antics.blown(p, /** @type {{ forward?(): { x: number, z: number } } | null} */ (walk.player)?.forward?.() ?? { x: 0, z: -1 });
        }
      }
      if (foilOut() !== drawnFoil || session.storyLooking !== (has(FLAG.EYE) && !has(FLAG.COCK) && !doneBefore)) refresh(); // (a trial passed, a second cat gone)
      stepBird(dt, p);
      stepLook(dt);
      scene.update(dt);
      scene.loftMark(st.mouth === 'bell' && !cued && !doneBefore && !theft && !host.isDone(), dt, p);
      scene.sun(t);
      if (ending > 0) { ending -= dt; scene.wheel(t); }
      scene.glint(cued || doneBefore || theft || host.isDone() ? [] : targetsOf(st, leaps), p, t, antics.pointing ? 2.6 : 1);
      last.x = p.x; last.y = p.y; last.z = p.z;
    },
    prompt: (/** @type {At} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    targets: () => (doneBefore || theft || host.isDone() ? [] : targetsOf(st, leaps)),
    interact() { lastPrompt?.run?.(); },
    jump() {
      const p = host.cat.position;
      if (!guards(p)) return false;
      antics.warnOff(p);
      return true;
    },
    noClimb: () => guards(host.cat.position),
    cue: () => (doneBefore || theft || host.isDone() ? null : magpieCue(st, leaps())),
    dispose() {
      view.close();
      session.storyLooking = false;
      if (session.trialStory === hooks) session.trialStory = null;
      if (wash) wash.value = calm;
    },
  };
}

// The walk after the end: the bell in the loft, the eyepiece in its ring, the weathercock on its spike.
export const story = {
  /** @param {StoryHost} host */
  start(host) {
    const rec = host.record();
    return rec.done || storyDue(host.progression.state, rec) ? start(host) : null;
  },
};
