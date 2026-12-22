// THE JAMMED WINDMILL (Tumbleford; a lazy chunk on the place story host, docs/story-host.md; the design is section 7 of docs/superpowers/specs/2026-12-10-western-design.md; the steps are beats.js). Saffron, who keeps
// the Milk Bar, shows her that the far windmill has stopped; she walks there beside Chaparral, pounces a tumbleweed out of it, and sits beside Saffron while the herd comes down Main Street at sundown.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; no danger, no chase, no loss, no timer against her, and a missed day costs nothing.
// Every step says its words when it opens and every press says what to press. The pony and the herd are the life's (src/world/tumblefordlife.js: the story only holds them, `life.story`); Saffron and the things are drawn here.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import { animateCat } from '../../cat/animator.js';
import { skyBackground } from '../../render/sky.js';
import { LOOK } from '../../world/tumblefordplan.js';
import './words.js';
import { BEAT, BUBBLE, SAFFRON_AT, SIT_SPOT, PONY_HOME, TRAIL, BALL_AT, TUB_AT, MEET_R, PONY_R, BALL_R, SIT_R, ARRIVE_R, ROLL_S, WATCH_S, DUSK_S, HERD_FROM_S, HERD_STILL_S, routeLength, routePoint, ponyStep, ramp, mix } from './beats.js';
import { saffron, bubble as makeBubble, stuckWeed, pump, townWater } from './props.js';
import { tumblefordCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ pony(at: { x: number, z: number, yaw: number, walking: boolean, step: number } | null): void, herd(s: number | null): void }} LifeHook */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const GOLD = Object.freeze({ top: 0x6f7fae, horizon: 0xf2a862 }); // the sundown over the street
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const RISE = Object.freeze({ saffron: 1.35, pony: 2.35 });
/** The words a step says when it opens, one per step (the ids written out: the phrase table's test reads them). */
const OPEN = Object.freeze([
  () => phrase('tumbleford.story.quiet'), () => phrase('tumbleford.story.point'), () => phrase('tumbleford.story.walk'), () => phrase('tumbleford.story.jam'),
  () => phrase('tumbleford.story.free'), () => phrase('tumbleford.story.sit'), () => phrase('tumbleford.story.told'),
]);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number, p?: number) => void, creak?: (v?: number) => void, pounceWhoosh?: () => void, moo?: (v?: number) => void }, camera?: { position: Pt } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { story?: LifeHook } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => session.areaLife?.story ?? null;

  // ---- the story's own things -----------------------------------------------------------------------------------------------------------------------------------------------------------------
  const her = saffron();
  her.group.position.set(SAFFRON_AT.x, gy(SAFFRON_AT), SAFFRON_AT.z);
  host.add(her.group);
  const bub = makeBubble(); host.add(bub.group);
  const weed = stuckWeed(); weed.group.position.set(BALL_AT.x, gy(BALL_AT), BALL_AT.z); host.add(weed.group);
  const mill = pump(); host.add(mill.group);
  const water = townWater(); host.add(water.group);
  const wheel = () => host.scene.getObjectByName('tumbleford:wheel');
  const was = { bg: host.scene.background, fog: /** @type {import('three').Color | null} */ (host.scene.fog ? host.scene.fog.color.clone() : null) };

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MEET);
  let clock = 0, t = 0, gone = false, sat = 0, freedAt = -1, fill = 0, spin = 0, herdS = -1, dusk = 0, duskShown = 0;
  let ponyS = 0, ponyStride = 0;
  const trail = TRAIL, trailLen = routeLength(TRAIL), back = [...TRAIL].reverse();
  let ponyAt = { ...PONY_HOME, yaw: -Math.PI / 2, walking: false, step: 0 };
  let goalPt = /** @type {Pt | null} */ (SAFFRON_AT);

  function enter(/** @type {number} */ next) {
    beat = next; t = 0;
    bub.show(BUBBLE[next]?.icon ?? null);
    if (next !== BEAT.MEET) walk.audio?.chime?.();
    host.say(OPEN[next]());
    if (next === BEAT.CORRAL) goalPt = PONY_HOME;
    else if (next === BEAT.TRAIL) { ponyS = 0; goalPt = trail[trail.length - 1]; }
    else if (next === BEAT.JAM) goalPt = BALL_AT;
    else if (next === BEAT.HOME) { ponyS = 0; goalPt = SIT_SPOT; }
    else if (next === BEAT.WATCH) { goalPt = SIT_SPOT; herdS = reduced ? HERD_STILL_S : HERD_FROM_S; walk.audio?.moo?.(0.35); }
    else if (next === BEAT.TOLD) { goalPt = null; walk.audio?.findChime?.(); }
  }

  /** The pony: it waits at its gate, walks to the windmill beside her, and goes home by itself afterwards (then it is the life's again). */
  function ponyUpdate(/** @type {number} */ dt, /** @type {Pt} */ p) {
    const L = life();
    if (beat === BEAT.TRAIL || beat === BEAT.JAM) {
      const before = ponyS;
      ponyS = beat === BEAT.JAM ? trailLen : ponyStep(ponyS, dt, trail, p, reduced);
      ponyStride += (ponyS - before) * 4.5;
      const q = routePoint(trail, ponyS);
      ponyAt = { x: q.x, z: q.z, yaw: ponyS >= trailLen ? Math.atan2(BALL_AT.x - q.x, BALL_AT.z - q.z) : q.yaw, walking: ponyS > before && ponyS < trailLen, step: ponyStride };
    } else if (beat >= BEAT.HOME && ponyS < trailLen) {
      const before = ponyS;
      ponyS = reduced ? trailLen : Math.min(trailLen, ponyS + 3 * dt);
      ponyStride += (ponyS - before) * 4.5;
      const q = routePoint(back, ponyS);
      ponyAt = { x: q.x, z: q.z, yaw: q.yaw, walking: ponyS < trailLen, step: ponyStride };
    } else if (beat >= BEAT.HOME) { L?.pony(null); return; }
    L?.pony(beat === BEAT.MEET || beat === BEAT.CORRAL ? null : ponyAt);
  }

  /** The wheel, the freed tumbleweed, the water and the sky. */
  function worldUpdate(/** @type {number} */ dt) {
    const free = freedAt >= 0;
    if (free) {
      const k = ramp(clock - freedAt, ROLL_S, reduced);
      weed.group.position.set(BALL_AT.x - 5 * k, gy(BALL_AT) + (reduced ? 0 : Math.abs(Math.sin(k * Math.PI * 3)) * 0.6 * (1 - k)), BALL_AT.z - 2.5 * k);
      weed.ball.rotation.z = k * 9;
      weed.group.visible = k < 1;
      spin = reduced ? 0 : Math.min(1.6, spin + dt * 0.8);
      fill = reduced ? 1 : Math.min(1, fill + dt / 5);
      mill.set(fill); water.set(fill);
      if (!reduced) { mill.pump(clock); water.drip(clock); }
      const w = wheel(); if (w) w.rotation.x += spin * dt;
    }
    if (herdS >= 0 && !reduced) herdS += dt;
    life()?.herd(herdS);
    dusk = beat === BEAT.TOLD ? 1 : beat === BEAT.WATCH ? ramp(sat, DUSK_S, reduced) : 0;
    const shown = Math.round(dusk * 12) / 12; // (painted at most thirteen times)
    if (shown !== duskShown) {
      duskShown = shown;
      try { host.scene.background = skyBackground(mix(LOOK.top, GOLD.top, shown), mix(LOOK.horizon, GOLD.horizon, shown)); } catch { /* no canvas (a test, a headless run): the sky stays as it was */ }
      host.scene.fog?.color.setHex(mix(LOOK.horizon, GOLD.horizon, shown));
    }
  }

  function free() {
    freedAt = clock;
    walk.audio?.pounceWhoosh?.(); walk.audio?.creak?.(0.7); walk.audio?.trill?.(0.6, 1.1);
    say('success', { x: BALL_AT.x, y: gy(BALL_AT) + 1.2, z: BALL_AT.z });
    enter(BEAT.HOME);
  }

  // ---- what she is offered (a press beside a thing of the story's; each answers in the world) -----------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const lift = (/** @type {Pt} */ q, /** @type {number} */ y) => ({ x: q.x, y: gy(q) + y, z: q.z });
    if (beat === BEAT.MEET && dist(p, SAFFRON_AT) <= MEET_R) return { text: phrase('tumbleford.prompt.hello'), run() { walk.audio?.trill?.(0.5, 1); say('give', lift(SAFFRON_AT, 1)); enter(BEAT.CORRAL); } };
    if (beat === BEAT.CORRAL && dist(p, PONY_HOME) <= PONY_R) return { text: phrase('tumbleford.prompt.pony'), run() { walk.audio?.trill?.(0.6, 0.8); say('use', lift(PONY_HOME, 1.6)); enter(BEAT.TRAIL); } };
    if (beat === BEAT.JAM && dist(p, BALL_AT) <= BALL_R) return { text: phrase('tumbleford.prompt.pounce'), run: free };
    if (beat === BEAT.HOME && dist(p, SIT_SPOT) <= SIT_R) return { text: phrase('tumbleford.prompt.sit'), run() { say('use', lift(SIT_SPOT, 0.5)); enter(BEAT.WATCH); } };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  function characters(/** @type {number} */ dt, /** @type {Pt} */ p) {
    // Saffron turns to look at her (and back to the street), sitting while they watch
    const near = dist(p, SAFFRON_AT) < 9 && !(beat >= BEAT.WATCH);
    const yaw = near ? Math.atan2(p.x - SAFFRON_AT.x, p.z - SAFFRON_AT.z) + Math.PI : Math.PI; // (the cat models face -z)
    const d = Math.atan2(Math.sin(yaw - her.group.rotation.y), Math.cos(yaw - her.group.rotation.y));
    her.group.rotation.y += reduced ? d : d * Math.min(1, dt * 4);
    animateCat(her.cat, beat >= BEAT.WATCH || near ? 'requestPet' : 'idle', clock, 0, reduced);
    const b = BUBBLE[beat];
    if (!b) { bub.group.visible = false; return; }
    const at = b.who === 'pony' ? ponyAt : SAFFRON_AT, cam = walk.camera?.position;
    bub.show(b.icon);
    bub.group.position.set(at.x, gy(at) + RISE[b.who] + (reduced ? 0 : Math.sin(clock * 2) * 0.04), at.z);
    bub.group.rotation.y = cam ? Math.atan2(cam.x - at.x, cam.z - at.z) : 0;
  }

  her.group.rotation.y = Math.PI;
  life()?.herd(-1); // (the herd waits for the story's sundown)
  enter(BEAT.MEET);
  const live = {
    targets: () => (goalPt ? [{ x: goalPt.x, z: goalPt.z }] : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d; t += d;
      ponyUpdate(d, p);
      if (beat === BEAT.TRAIL && ponyS >= trailLen - 1e-6 && dist(p, BALL_AT) <= ARRIVE_R) enter(BEAT.JAM);
      else if (beat === BEAT.WATCH) { if (dist(p, SIT_SPOT) <= SIT_R + 2) sat += d; if (sat >= WATCH_S) enter(BEAT.TOLD); }
      worldUpdate(d);
      characters(d, p);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    /** The jump button by the stuck tumbleweed pounces it too (the design's own verb). */
    jump() { const p = host.cat.position; if (beat !== BEAT.JAM || dist(p, BALL_AT) > BALL_R) return false; free(); return true; },
    paw: () => (beat === BEAT.JAM && dist(host.cat.position, BALL_AT) <= BALL_R ? /** @type {const} */ ('up') : null),
    meow() {}, // (calling: the help is the cue marks'; the animals only hum)
    cue: () => tumblefordCue({ beat, goal: goalPt, caller: beat === BEAT.TRAIL || beat === BEAT.JAM ? ponyAt : SAFFRON_AT, n: Math.floor(sat / 6) }),
    paused() { life()?.herd(herdS); },
    dispose() {
      gone = true;
      life()?.pony(null); life()?.herd(null);
      const w = wheel(); if (w) w.rotation.x = 0;
      host.scene.background = was.bg;
      if (was.fog && host.scene.fog) host.scene.fog.color.copy(was.fog);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, t, pony: ponyAt, ponyS, trailLen, freed: freedAt >= 0, fill, spin, herd: herdS, dusk: duskShown, sat, goal: goalPt, tub: TUB_AT }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
