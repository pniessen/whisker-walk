// THE FIRST WATER (Red Rock Desert, "Long Shadow Flats"; a lazy chunk on the place story host, docs/story-host.md; the design is "The story" in docs/superpowers/specs/2026-12-10-red-rock-desert-design.md). The animals never talk: they
// point, hum, peep and nod, with icon bubbles; the lines on the screen are the world's. Three chapters, sixteen small steps, one walk:
//   1 The dry pool      Mosey the tortoise in the juniper shade; walk with her to the rock pool; look in: it is dry
//   2 The first water   follow Skitter to where the wash starts; sit in the shade while a far shower falls; the rainbow; run the HIGH BANK beside the water to the full pool and splash. She is never in the wash:
//                       the water front waits while she is in the dry bed (Mosey calls "Up on the bank!") and while she is far behind
//   3 The stone windows through the Gap in the long shadows (Skitter); meet Rusk the bighorn lamb; follow her to the wren and the little stone window, and see the herd; sit by a full pothole; sit on the worn stone as the sun
//                       sets in the arch; the stars come out
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk, all three chapters in one; no danger, no chase, no loss, no timer against her, and a missed day costs nothing.
// Every step says its words when it opens and every press says what to press. The first step opens by itself. Mosey, Skitter and the wren are the life's (life.story); Rusk, the herd and the weather are the story's.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import { skyBackground } from '../../render/sky.js';
import { LOOK } from '../../world/redrockdesertplan.js';
import './words.js';
import { BEAT, GUIDE_MPS, RUNNER_MPS, FADE_S, DUSK_S, ICON_AT, routeLength, routePoint, frontStep, inBed, ramp, mix, duskTwelfths } from './beats.js';
import * as S from './spots.js';
import { bubble as makeBubble, dryPool, waterFront, shower, rainbow, longShadows, potholeWater, peekWindow, lowSun, stars } from './props.js';
import { createCast, createGuide } from './actors.js';
import { redrockCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const NIGHT = Object.freeze({ top: 0x2b3a5c, horizon: 0x8a6a70 }); // the plan's own dusk (the world's skyDusk): deep blue over a rose-brown haze
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Who the bubble sits over at each step, and how high above their feet. */
const SPEAKER = Object.freeze(/** @type {Record<number, 'mosey' | 'skitter' | 'rusk' | null>} */ ({
  [BEAT.MEET]: 'mosey', [BEAT.TO_POOL]: 'mosey', [BEAT.EMPTY]: 'mosey', [BEAT.SKITTER]: 'skitter', [BEAT.SHELTER]: 'mosey', [BEAT.RAIN]: 'mosey', [BEAT.BOW]: 'mosey', [BEAT.RUN]: 'skitter', [BEAT.SPLASH]: 'skitter',
  [BEAT.GAP]: 'skitter', [BEAT.RUSK]: 'rusk', [BEAT.WREN]: 'rusk', [BEAT.PEEK]: 'rusk', [BEAT.POTHOLE]: 'rusk', [BEAT.FRAME]: 'rusk', [BEAT.SUN]: 'rusk', [BEAT.TOLD]: null,
}));
const RISE = Object.freeze({ mosey: 1.2, skitter: 1.9, rusk: 2.0 });

/** The words a step says when it opens (every step has some). */
function openLine(/** @type {number} */ beat) {
  switch (beat) {
    case BEAT.MEET: return phrase('redrockdesert.story.look');
    case BEAT.TO_POOL: return phrase('redrockdesert.story.hello');
    case BEAT.EMPTY: return phrase('redrockdesert.story.pool');
    case BEAT.SKITTER: return phrase('redrockdesert.story.skitter');
    case BEAT.SHELTER: return phrase('redrockdesert.story.head');
    case BEAT.RAIN: return phrase('redrockdesert.story.rain');
    case BEAT.BOW: return phrase('redrockdesert.story.bow');
    case BEAT.RUN: return phrase('redrockdesert.story.run');
    case BEAT.SPLASH: return phrase('redrockdesert.story.full');
    case BEAT.GAP: return phrase('redrockdesert.story.gap');
    case BEAT.RUSK: return phrase('redrockdesert.story.landing');
    case BEAT.WREN: return phrase('redrockdesert.story.rusk');
    case BEAT.PEEK: return phrase('redrockdesert.story.slot');
    case BEAT.POTHOLE: return phrase('redrockdesert.story.potholes');
    case BEAT.FRAME: return phrase('redrockdesert.story.frame');
    case BEAT.SUN: return phrase('redrockdesert.story.sun');
    default: return phrase('redrockdesert.story.told');
  }
}

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void, peep?: (v?: number) => void }, camera?: { position: Pt } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { story?: import('./actors.js').LifeHook } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const cast = createCast({ host, life: () => session.areaLife?.story ?? null, reduced });

  // ---- the story's own things: all drawn from the start, shown when their step comes ----------------------------------------------------------------------------------------------------------
  const bubble = makeBubble(); host.add(bubble.group);
  const pool = dryPool(); host.add(pool.group);
  const front = waterFront(); host.add(front.group);
  const rain = shower(); host.add(rain.group);
  const bow = rainbow(); host.add(bow.group);
  const shadows = longShadows(); host.add(shadows.group);
  const potholes = potholeWater(); host.add(potholes.group);
  const window_ = host.add(peekWindow()); window_.visible = false;
  const sun = lowSun(); host.add(sun.object);
  const night = stars(); host.add(night.object);
  const was = { bg: host.scene.background, fog: /** @type {import('three').Color | null} */ (host.scene.fog ? host.scene.fog.color.clone() : null) };

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MEET);
  let clock = 0, t = 0, gone = false, gap = 0; // t: seconds in this step
  let poolK = 1, bowK = 0, shadowK = 0, waterK = 0, windowOn = false, herdK = 0, sunK = 0, nightK = 0, dusk = 0, duskShown = 0, tinyK = 0;
  let frontS = 0, frontStarted = false, frontDone = false, bankCool = 0, bankCalls = 0, emptied = false, sat = 0, peeked = false;
  /** @type {ReturnType<typeof createGuide> | null} */ let guide = null;
  const total = routeLength(S.WASH), bankLen = routeLength(S.BANK);
  let goalPt = /** @type {Pt | null} */ (S.MOSEY_HOME);

  const holdMosey = () => cast.stand('mosey', { ...S.MOSEY_HOME, yaw: Math.atan2(S.SHADE.x - S.MOSEY_HOME.x, S.SHADE.z - S.MOSEY_HOME.z), walking: false });
  let guideNear = S.NEAR_R, waiting = false, waitCool = 0; // waiting: the guide stands still because she is too far behind
  const goTo = (/** @type {string} */ id, /** @type {readonly Pt[]} */ route, /** @type {number} */ speed, /** @type {number} */ near) => { guide = createGuide({ cast, id, route, speed, near, reduced }); guideNear = near; waiting = false; };

  // ---- the sky: the evening comes a twelfth at a time (at most thirteen paintings) ------------------------------------------------------------------------------------------------------
  function paintDusk(/** @type {number} */ k) {
    try { host.scene.background = skyBackground(mix(LOOK.top, NIGHT.top, k), mix(LOOK.horizon, NIGHT.horizon, k)); } catch { /* no canvas (a test, a headless run): the sky stays as it was */ }
    if (host.scene.fog) host.scene.fog.color.setHex(mix(LOOK.horizon, NIGHT.horizon, k));
  }

  // ---- the steps ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next; t = 0; sat = 0; guide = null;
    const speaker = SPEAKER[next];
    bubble.show(speaker ? ICON_AT[next] : null);
    if (next !== BEAT.MEET) walk.audio?.chime?.();
    host.say(openLine(next));
    if (next === BEAT.MEET) { holdMosey(); goalPt = S.MOSEY_HOME; }
    else if (next === BEAT.TO_POOL) { goTo('mosey', S.MOSEY_ROUTE, GUIDE_MPS, S.NEAR_R); goalPt = S.POOL_SPOT; }
    else if (next === BEAT.EMPTY) goalPt = S.POOL_SPOT;
    else if (next === BEAT.SKITTER) { cast.release('mosey'); goTo('skitter', S.SKITTER_ROUTE, RUNNER_MPS, S.NEAR_R + 3); goalPt = S.HEAD_SPOT; }
    else if (next === BEAT.SHELTER) { cast.stand('skitter', { ...S.HEAD_SPOT, yaw: Math.PI * 0.75 }); holdMosey(); goalPt = S.SHADE; }
    else if (next === BEAT.RAIN) goalPt = S.SHADE;
    else if (next === BEAT.BOW) goalPt = { x: 14, z: -80 };
    else if (next === BEAT.RUN) { cast.release('mosey'); goalPt = S.HEAD_SPOT; }
    else if (next === BEAT.SPLASH) goalPt = S.POOL_SPOT;
    else if (next === BEAT.GAP) { goTo('skitter', S.GAP_TRAIL, RUNNER_MPS, S.NEAR_R + 3); goalPt = S.LANDING; }
    else if (next === BEAT.RUSK) { cast.release('skitter'); cast.stand('rusk', { ...S.RUSK_AT, yaw: Math.PI * 0.8 }); goalPt = S.RUSK_AT; }
    else if (next === BEAT.WREN) { goTo('rusk', S.RUSK_ROUTE, GUIDE_MPS, S.NEAR_R); goalPt = S.WREN; }
    else if (next === BEAT.PEEK) { windowOn = true; goTo('rusk', [cast.where('rusk') ?? S.RUSK_ROUTE[5], ...S.PEEK_ROUTE.slice(1)], GUIDE_MPS, S.NEAR_R); goalPt = S.PEEK_SPOT; }
    else if (next === BEAT.POTHOLE) { goTo('rusk', [cast.where('rusk') ?? S.POTHOLE_ROUTE[0], ...S.POTHOLE_ROUTE.slice(1)], GUIDE_MPS * 1.5, S.NEAR_R + 3); goalPt = S.POTHOLE_SPOT; }
    else if (next === BEAT.FRAME) { cast.stand('rusk', { ...S.RUSK_FRAME, yaw: Math.atan2(S.FRAME_SPOT.x - S.RUSK_FRAME.x, S.FRAME_SPOT.z - S.RUSK_FRAME.z) }); goalPt = S.FRAME_SPOT; }
    else if (next === BEAT.SUN) goalPt = S.FRAME_SPOT;
    else if (next === BEAT.TOLD) { walk.audio?.findChime?.(); goalPt = null; }
  }

  /** The things a step shows each frame (fades, weather, the sky). */
  function worldUpdate(/** @type {number} */ dt) {
    poolK = frontDone ? Math.max(0, poolK - (reduced ? 1 : dt / FADE_S)) : poolK;
    pool.set(poolK);
    const showerK = beat === BEAT.RAIN ? ramp(sat, FADE_S, reduced) : beat === BEAT.BOW ? (reduced ? 0 : Math.max(0, 1 - t / FADE_S)) : 0;
    rain.set(showerK); rain.sway(clock, reduced);
    const bowOn = beat >= BEAT.BOW && beat <= BEAT.SPLASH;
    bowK = bowOn ? Math.min(1, bowK + (reduced ? 1 : dt / FADE_S)) : Math.max(0, bowK - (reduced ? 1 : dt / FADE_S));
    bow.set(bowK);
    shadowK = beat >= BEAT.GAP ? Math.min(1, shadowK + (reduced ? 1 : dt / FADE_S)) : 0; shadows.set(shadowK);
    waterK = beat >= BEAT.POTHOLE ? Math.min(1, waterK + (reduced ? 1 : dt / FADE_S)) : 0; potholes.set(waterK);
    tinyK = beat === BEAT.POTHOLE && sat > 0 ? Math.min(1, tinyK + (reduced ? 1 : dt / FADE_S)) : beat > BEAT.POTHOLE ? tinyK : 0; potholes.life(tinyK, clock, reduced);
    window_.visible = windowOn;
    herdK = peeked ? Math.min(1, herdK + (reduced ? 1 : dt / FADE_S)) : 0; cast.showHerd(herdK > 0.5);
    const sunning = beat === BEAT.SUN || beat === BEAT.TOLD, k = sunning ? ramp(sat, DUSK_S, reduced) : 0;
    dusk = beat === BEAT.TOLD ? 1 : k;
    const shown = duskTwelfths(dusk);
    if (shown !== duskShown) { duskShown = shown; paintDusk(shown); }
    sunK = sunning ? Math.min(1, k * 1.6) : 0; sun.set(beat === BEAT.TOLD ? 1 : sunK);
    nightK = beat === BEAT.TOLD ? Math.min(1, nightK + (reduced ? 1 : dt / FADE_S)) : 0; night.set(nightK); night.twinkle(clock, reduced);
  }

  /** The water front and Skitter on the high bank beside it. */
  function runUpdate(/** @type {number} */ dt, /** @type {Pt} */ p) {
    const head = routePoint(S.WASH, frontS);
    if (!frontStarted && dist(p, S.HEAD_SPOT) <= S.FRONT_START_R) { frontStarted = true; host.say(phrase('redrockdesert.story.runs')); goalPt = S.POOL_SPOT; walk.audio?.trill?.(0.5); }
    const bed = frontStarted && !frontDone && inBed(S.WASH, S.BED_R, p);
    bankCool = Math.max(0, bankCool - dt);
    if (bed && bankCool <= 0 && frontS > 0) { bankCool = 14; bankCalls++; host.say(phrase('redrockdesert.story.bank')); }
    if (frontStarted && !frontDone) frontS = frontStep(frontS, dt, total, S.FRONT_MPS, { inBed: bed, gap: dist(p, head) }, S.FRONT_WAIT_R, reduced);
    front.set(frontS);
    const k = frontS / total, b = routePoint(S.BANK, k * bankLen);
    if (frontStarted) cast.stand('skitter', { x: b.x, z: b.z, yaw: b.yaw, walking: !frontDone && !reduced, step: clock * 7 });
    if (frontStarted && frontS >= total - 1e-6 && !frontDone) { frontDone = true; enter(BEAT.SPLASH); }
  }

  // ---- what she is offered (a press beside a thing of the story's; each answers in the world and says what it was) -------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const near = (/** @type {Pt | null} */ q, /** @type {number} */ r) => !!q && dist(p, q) <= r;
    const lift = (/** @type {Pt} */ q, /** @type {number} */ y) => ({ x: q.x, y: gy(q) + y, z: q.z });
    if (beat === BEAT.MEET && near(cast.where('mosey'), S.MEET_R)) return { text: phrase('redrockdesert.prompt.hello'), run() { say('give', lift(S.MOSEY_HOME, 1.2)); enter(BEAT.TO_POOL); } };
    if (beat === BEAT.EMPTY && !emptied && near(S.POOL_SPOT, S.POOL_R)) return { text: phrase('redrockdesert.prompt.look'), run() { emptied = true; t = 0; say('look', lift(S.POOL_SPOT, 0.3), { line: phrase('redrockdesert.story.empty') }); } };
    if (beat === BEAT.SHELTER && near(S.SHADE, S.SHELTER_R)) return { text: phrase('redrockdesert.prompt.sit'), run() { say('use', lift(S.SHADE, 0.4)); enter(BEAT.RAIN); } };
    if (beat === BEAT.SPLASH && near(S.POOL_SPOT, S.SPLASH_R)) return { text: phrase('redrockdesert.prompt.splash'), run() { say('success', lift(S.POOL_SPOT, 0.4), { line: phrase('redrockdesert.story.splash') }); enter(BEAT.GAP); } };
    if (beat === BEAT.RUSK && near(cast.where('rusk'), S.MEET_R)) return { text: phrase('redrockdesert.prompt.rusk'), run() { say('give', lift(S.RUSK_AT, 1.4)); enter(BEAT.WREN); } };
    if (beat === BEAT.WREN && near(S.WREN, S.WREN_R)) return { text: phrase('redrockdesert.prompt.wren'), run() { walk.audio?.peep?.(0.5); say('look', lift(S.WREN, 0.6), { line: phrase('redrockdesert.story.wren') }); enter(BEAT.PEEK); } };
    if (beat === BEAT.PEEK && !peeked && near(S.PEEK_SPOT, S.PEEK_R)) return { text: phrase('redrockdesert.prompt.peek'), run() { peeked = true; t = 0; say('look', lift(S.PEEK_ARCH, 0.6), { line: phrase('redrockdesert.story.peek') }); } };
    if (beat === BEAT.POTHOLE && sat === 0 && near(S.POTHOLE_SPOT, S.POTHOLE_R)) return { text: phrase('redrockdesert.prompt.pothole'), run() { sat = 0.01; say('use', lift(S.POTHOLE_SPOT, 0.3), { line: phrase('redrockdesert.story.pothole') }); } };
    if (beat === BEAT.FRAME && near(S.FRAME_SPOT, S.FRAME_R)) return { text: phrase('redrockdesert.prompt.frame'), run() { sat = 0.01; say('use', lift(S.FRAME_SPOT, 0.5)); enter(BEAT.SUN); sat = 0.01; } };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  /** What each step does by itself as time goes (a sit that counts only while she stays near, a guide, a fade). */
  function tick(/** @type {number} */ dt, /** @type {Pt} */ p) {
    guide?.update(dt, p);
    waitCool = Math.max(0, waitCool - dt);
    waiting = !!guide && !guide.done && !reduced && dist(p, guide.at) > guideNear; // the guide waits for her: say so, and mark the guide herself
    if (waiting && waitCool <= 0) { waitCool = 20; host.say(guide?.id === 'rusk' ? phrase('redrockdesert.story.waits.rusk') : guide?.id === 'skitter' ? phrase('redrockdesert.story.waits.skitter') : phrase('redrockdesert.story.waits.mosey')); }
    if (beat === BEAT.TO_POOL && guide?.done && dist(p, S.POOL_SPOT) <= S.POOL_R + 2) enter(BEAT.EMPTY);
    else if (beat === BEAT.EMPTY && emptied && t >= 3.5) enter(BEAT.SKITTER);
    else if (beat === BEAT.SKITTER && guide?.done && dist(p, S.HEAD_SPOT) <= S.HEAD_R) enter(BEAT.SHELTER);
    else if (beat === BEAT.RAIN) { if (dist(p, S.SHADE) <= S.SHELTER_R + 2) sat += dt; if (sat >= S.SIT_S) enter(BEAT.BOW); }
    else if (beat === BEAT.BOW && t >= S.BOW_S) enter(BEAT.RUN);
    else if (beat === BEAT.RUN) runUpdate(dt, p);
    else if (beat === BEAT.GAP && guide?.done && dist(p, S.LANDING) <= S.LANDING_R) enter(BEAT.RUSK);
    else if (beat === BEAT.PEEK && peeked && t >= 4) enter(BEAT.POTHOLE);
    else if (beat === BEAT.POTHOLE && sat > 0) { if (dist(p, S.POTHOLE_SPOT) <= S.POTHOLE_R + 2) sat += dt; if (sat >= S.SIT_POTHOLE_S) enter(BEAT.FRAME); }
    else if (beat === BEAT.SUN) {
      if (dist(p, S.FRAME_SPOT) <= S.FRAME_R + 2) sat += dt;
      if (sat > DUSK_S * 0.5) { const w = ramp(sat - DUSK_S * 0.5, 4, reduced), r = S.RUSK_FRAME; cast.stand('rusk', { x: r.x + (S.RUSK_END.x - r.x) * w, z: r.z + (S.RUSK_END.z - r.z) * w, yaw: Math.atan2(S.RUSK_END.x - r.x, S.RUSK_END.z - r.z), walking: w > 0 && w < 1 }); }
      if (sat >= DUSK_S + 3) enter(BEAT.TOLD);
    }
  }

  /** The bubble over whoever is speaking, turned to the camera. */
  function bubbleUpdate() {
    const who = SPEAKER[beat], at = who ? cast.where(who) : null;
    if (!who || !at) { bubble.group.visible = false; return; }
    bubble.show(ICON_AT[beat]);
    const y = gy(at) + RISE[who] + (reduced ? 0 : Math.sin(clock * 2) * 0.04), cam = walk.camera?.position;
    bubble.group.position.set(at.x, y, at.z);
    bubble.group.rotation.y = cam ? Math.atan2(cam.x - at.x, cam.z - at.z) : 0;
  }

  enter(BEAT.MEET); // (the first step opens by itself: Mosey is held in the shade, and her words are said)
  const live = {
    targets: () => { const g = waiting && guide ? guide.at : goalPt; return g ? [{ x: g.x, z: g.z }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d; t += d; gap = dist(p, goalPt ?? p);
      tick(d, p);
      cast.animate(d);
      worldUpdate(d);
      bubbleUpdate();
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the animals only hum)
    cue: () => redrockCue({ beat, waiting, guide: guide?.id, goal: waiting && guide ? guide.at : goalPt, caller: SPEAKER[beat] ? cast.where(/** @type {string} */ (SPEAKER[beat])) : null, n: Math.floor(sat) + (emptied ? 1 : 0) + (peeked ? 1 : 0) }),
    dispose() {
      gone = true;
      for (const id of ['mosey', 'skitter']) cast.release(id);
      host.scene.background = was.bg;
      if (was.fog && host.scene.fog) host.scene.fog.color.copy(was.fog);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, frontS, frontTotal: total, frontStarted, bankCalls, poolDry: poolK, bow: bowK, shadows: shadowK, water: waterK, herd: herdK, dusk: duskShown, stars: nightK, sat, emptied, peeked, goal: goalPt, gap, guideDone: guide?.done ?? null, rusk: cast.where('rusk'), mosey: cast.where('mosey'), skitter: cast.where('skitter') }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
