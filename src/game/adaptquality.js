// Adaptive Auto quality at runtime: the glue between the frame governor and
// rung memory (render/adaptive.js) and the renderer/composer.
//
// beginWalk() picks the walk's tier and sets the pixel ratio in every mode
// (manual too). frame() is called once per rendered frame; on a sustained
// slow stretch it steps down one rung. What changes live and what waits:
//   rung 1  pixel ratio cap 2 → 1.5          live, the very next frame
//   rung 2  post-fx off                      live: bloom fades to 0 over
//                                            1.5 s, then the composer is
//                                            dropped, so nothing pops
//   rung 3  shadow map, normal maps, env,    next walk: they are baked into
//           stray count (today's LOW)        materials and the area build.
//                                            Nothing more is tried in the
//                                            walk that stepped here: LOW has
//                                            not been seen yet, and stepping
//                                            past it unseen would remember a
//                                            rung nobody measured
//   rung 4  small parts stop casting         live, the very next frame, and
//           shadows (a cat: 31 draws → 10)   nothing visibly changes
//   rung 5  pixel ratio cap 1                live, the very next frame
//           no shadow pass                   live: the shadows fade out over
//                                            1.5 s, then the pass stops
//           strays 8, no clouds, thinner     next walk: counts are baked
//           grass and ambient                into the area build
//   30 fps  after rung 5, the last resort:   live: every other display frame
//           a steady 30 (CAP_RUNG)           is skipped (shouldRender), game
//                                            time untouched. Taken only if
//                                            the slow frames were UNEVEN; a
//                                            walk already steady at 30 (a
//                                            capped display) gains nothing
//                                            and is left alone
//   bare    after rung 5, when the frames are slow and STEADY (a mean
//           over BARE_STEP.minMeanMs, so not a display held at 30):
//           0.75 pixel ratio, the pooled Points life gone, the fog's far
//           end pulled in   live; strays, grass, splash pools next walk.
//           Always on the 30 fps pacer. Reached from the table for an
//           A10-class iPad (render/deviceprofile.js), and held there:
//           the retry never climbs above a table-seeded bottom rung.
// Every step is written to storage at once, so the next walk starts there,
// with one exception: if the live steps bought under ADAPT.minGain by the
// time LOW is due, the frames are capped (Low Power Mode, 30 Hz), so
// the start-of-walk memory is put back and adapting stops for the walk.
// The governor's warm-up is armed by the first frame, not by beginWalk.
// frame() must run BEFORE the frame's draw: a pixel-ratio change clears the
// canvas, and after the draw that would present a blank frame.
// Manual High/Low and reduced motion never adapt and never touch storage.
// Neither does a forced rung (?rung=N, quality.js parseForcedRung): with the
// setting on Auto, every walk of the page load starts on that rung and stays
// there. It is how a rung is looked at on a device too fast to reach it.
//
// The device profile (render/deviceprofile.js; only the iPhone and iPad app
// supplies one) adds four things, none of which exist in Safari or on desktop:
//   - a first walk with no memory starts on the profile's table rung;
//   - running hot (thermal serious or critical) and a memory warning each
//     drop ONE rung at once, live where the rung allows, and TEMPORARILY:
//     nothing is written, so when the device has cooled the next walk
//     starts back on the remembered rung (a memory warning lasts until the
//     page is reloaded);
//   - Low Power Mode says outright that the display is held at 30, so the
//     governor judges against that instead of inferring a cap;
//   - the profile is shown in the ?perf readout.

import { resolveQuality, isAdaptive, LADDER, LOW_RUNG, FLOOR_RUNG, CAP_RUNG, BARE_RUNG, BARE } from '../render/quality.js';
import { setBareGate } from '../render/baregate.js';
import {
  ADAPT, ADAPT_CAPPED, BARE_STEP, CAP30, DEFAULT_MEMORY, createFrameGovernor, createFramePacer, hasMemory, readMemory,
  writeMemory, planWalkStart, noteStepDown, noteRetryHeld,
} from '../render/adaptive.js';
import { sanitizeProfile, startRungFor, isHot, describeProfile } from '../render/deviceprofile.js';
import { BLOOM_STRENGTH } from './composer.js';
import { trimShadowCasters } from '../render/rig.js';

export const BLOOM_FADE_MS = 1500;
// The step to the lite rung fades the real shadows out the way rung 2 fades
// the bloom, and for the same reason: every shadow in view vanishing in one
// frame is a pop a child sees; a second and a half of them thinning is not.
export const SHADOW_FADE_MS = 1500;

// TRIAL (2026-11-30, to revert or keep after one reading): inside the iPhone/iPad app only (a device profile at
// boot), the bare rung draws at 0.5 instead of BARE's 0.75. Charlie's iPad 7 spends about 30 of its ~40 ms frame
// waiting on the graphics side at 0.75; one Gorge walk at 0.5 says whether that cost is pixels (the wait falls to
// about 13-15 ms, 44% of the pixels) or fixed per frame (it barely moves). The perf log's pxRatio column tells
// the two readings apart. Browsers keep 0.75, and BARE itself is unchanged (quality.test.js pins it at 0.6 or more).
export const BARE_APP_TRIAL_CAP = 0.5;

/** @typedef {{ scene?: import('three').Scene, useComposer?: boolean, shadows?: unknown }} FadeSession */
/** @typedef {{ stop(): void, setStrength(k: number): void }} ShadowRig */
/** @typedef {Pick<ReturnType<typeof import('./composer.js').createComposerRig>, 'setPixelRatio' | 'setBloomStrength'>} ComposerKnobs */
/** @typedef {{ renderer: Pick<import('three').WebGLRenderer, 'getPixelRatio' | 'setPixelRatio'>, composerRig: ComposerKnobs, storage: Parameters<typeof readMemory>[0] & Parameters<typeof writeMemory>[0], devicePixelRatio?: () => number, wallClock?: () => number, forcedRung?: number | null | ((place: string | undefined) => number | null), device?: ReturnType<typeof sanitizeProfile> }} QualityDeps */
/** @typedef {{ override: Parameters<typeof isAdaptive>[0]['override'], reducedMotion?: boolean, nowMs: number, place?: string }} BeginWalk */
export function createQualityAdapter(/** @type {QualityDeps} */ {
  renderer,
  composerRig,
  storage,
  devicePixelRatio = () => window.devicePixelRatio,
  wallClock = () => Date.now(),
  forcedRung = /** @type {number | null | ((place: string | undefined) => number | null)} */ (null), // a function: a rung per place (the Board builds)
  device: deviceAtBoot = /** @type {ReturnType<typeof sanitizeProfile>} */ (null),
}) {
  // Two governors, one in use: the ordinary one, and the one for a display
  // the app says is held at 30 (Low Power Mode). See ADAPT_CAPPED.
  const openGovernor = createFrameGovernor();
  const cappedGovernor = createFrameGovernor(ADAPT_CAPPED);
  let device = sanitizeProfile(deviceAtBoot); // null in Safari and on desktop
  let governor = device?.lowPower ? cappedGovernor : openGovernor;
  let limits = device?.lowPower ? ADAPT_CAPPED : ADAPT;
  const pacer = createFramePacer();
  // One object, mutated in place, so a HUD can hold on to it. `rung` runs to
  // CAP_RUNG (the lite rung with the 30 fps cap on); `cap30` says the same
  // thing as a flag, for the render loop and the readout.
  // `device` is the profile as one line of text ('' without one).
  const status = {
    mode: 'auto', rung: 0, startRung: 0, startReason: 'top', change: '', cap30: false,
    device: describeProfile(device),
  };
  let adaptive = false;
  let mem = /** @type {import('../types/render.js').AdaptMemory | null} */ (null);
  let startMem = /** @type {import('../types/render.js').AdaptMemory | null} */ (null);     // the memory beginWalk wrote, restored on a frame-cap skip
  let armPending = false;  // the warm-up starts at the first frame, after the area build
  let halted = false;      // a frame-cap skip ends adapting for this walk
  let retryPending = false; // a retry walk not yet judged
  let baselineMeanMs = 0;  // mean frame time at this walk's first trigger (0: none yet)
  let fadeSession = /** @type {FadeSession | null} */ (null); // the session a fade belongs to, or null
  let fadeStart = 0;
  let fadeKind = 'bloom'; // 'bloom' (rung 2) or 'shadows' (rung 5)
  // Temporary rungs: taken because of the device's state right now, never
  // written to the memory. memoryPressed is "iOS warned about memory during
  // this page load". tempDrop is how many temporary rungs this walk is
  // carrying on top of the remembered one; pendingDrops are temporary steps
  // asked for mid-walk (deviceChanged has no session), taken one a frame.
  let memoryPressed = false;
  let tempDrop = 0;
  let pendingDrops = 0;
  let pendingWhy = '';
  // Couch play on a slow device: one more rung for as long as cat two is
  // there, never written to the memory. couchUndo holds the parts it stopped
  // casting, so leaving can switch them back on.
  let couchDrop = 0;
  let couchUndo = /** @type {import('three').Object3D[] | null} */ (null);
  let walking = false; // between an Auto beginWalk and the next beginWalk

  const tempWanted = () => (isHot(device?.thermal) ? 1 : 0) + (memoryPressed ? 1 : 0);
  const tempWhy = () => [isHot(device?.thermal) ? 'running hot' : '', memoryPressed ? 'memory warning' : '']
    .filter(Boolean).join(', ');

  // setPixelRatio reassigns canvas.width, which clears the drawing buffer, so
  // an unchanged ratio (a dpr-1 desktop stepping to rung 1) touches neither.
  // The composer is only ever set here, beside the renderer, and is built
  // from the renderer's ratio, so the two cannot drift apart while skipped.
  function applyPixelRatio(/** @type {{ bare?: boolean, pixelRatioCap: number }} */ tier) {
    const cap = tier.bare && deviceAtBoot ? Math.min(tier.pixelRatioCap, BARE_APP_TRIAL_CAP) : tier.pixelRatioCap;
    const pr = Math.min(devicePixelRatio(), cap);
    if (pr === renderer.getPixelRatio()) return;
    renderer.setPixelRatio(pr);
    composerRig.setPixelRatio(renderer.getPixelRatio());
  }

  function beginWalk(/** @type {BeginWalk} */ { override, reducedMotion, nowMs, place = /** @type {string | undefined} */ (undefined) }) {
    // A fade left over from the last walk belongs to that walk.
    fadeSession = null;
    adaptive = isAdaptive({ override, reducedMotion });

    let tier;
    // The rung the walk starts on. The tier's own rung, except on CAP_RUNG, which is the lite tier plus the 30 fps cap.
    let startRung = -1;
    tempDrop = 0;
    pendingDrops = 0;
    couchDrop = 0;
    couchUndo = null;
    const forced = typeof forcedRung === 'function' ? forcedRung(place) : forcedRung;
    if (adaptive && forced != null) {
      // Forced: Auto's ladder, but no governor and no memory. `adaptive` off
      // is what keeps frame() from sampling; storage is not even read.
      adaptive = false;
      mem = null;
      startMem = null;
      retryPending = false;
      tier = resolveQuality({ reducedMotion, override, rung: forced });
      startRung = forced;
      status.mode = 'forced';
      status.startReason = 'forced';
    } else if (adaptive) {
      // No memory yet: the device profile's table says where to start (0
      // without a profile, which is the top, as it always was). From this
      // walk on the memory exists, so the table is never asked again and
      // what the frames say is what is remembered. steppedAt stays 0, so
      // the retry tries one rung higher as soon as five walks have started:
      // the table is a guess, and this is how a low guess is corrected.
      const fresh = !hasMemory(storage);
      const seeded = fresh ? startRungFor(device) : 0;
      const remembered = fresh ? { ...DEFAULT_MEMORY, rung: seeded } : readMemory(storage);
      const plan = planWalkStart(remembered, wallClock(), startRungFor(device) >= BARE_RUNG ? BARE_RUNG : 0);
      mem = plan.mem;
      startMem = { ...plan.mem };
      writeMemory(storage, mem);
      retryPending = plan.reason === 'retry';
      // Running hot, or warned about memory: one rung lower each for this
      // walk, on top of the remembered rung and never written to it.
      tempDrop = Math.min(tempWanted(), BARE_RUNG - plan.rung);
      startRung = plan.rung + tempDrop;
      tier = resolveQuality({ reducedMotion, override, rung: startRung });
      status.mode = 'auto';
      status.startReason = (seeded > 0 ? 'device' : plan.reason) + (tempDrop > 0 ? ` +${tempDrop} ${tempWhy()}` : '');
    } else {
      mem = null;
      startMem = null;
      retryPending = false;
      tier = resolveQuality({ reducedMotion, override });
      status.mode = override === 'auto' ? 'reduced-motion' : 'manual';
      status.startReason = status.mode;
    }
    if (startRung < 0) startRung = tier.rung;
    status.rung = startRung;
    status.startRung = startRung;
    status.change = '';
    status.cap30 = startRung >= CAP_RUNG;
    if (startRung < BARE_RUNG) setBareGate(null, false);
    pacer.reset();

    applyPixelRatio(tier);
    composerRig.setBloomStrength(BLOOM_STRENGTH);
    // beginWalk runs before the area build, which can take seconds on a
    // phone; the warm-up is armed by the first frame instead (see frame()).
    armPending = true;
    halted = false;
    baselineMeanMs = 0;
    walking = adaptive;
    governor.restart(nowMs, ADAPT.warmupMs);
    return tier;
  }

  // What a step to rung `to` changes in the walk that is running (the table
  // at the top of this file). Everything else about the rung waits for the
  // next walk to be built on it.
  function applyLive(/** @type {number} */ to, /** @type {FadeSession} */ session, /** @type {number} */ nowMs) {
    const tier = LADDER[to] ?? BARE;
    if (to === BARE_RUNG) {
      applyPixelRatio(BARE);
      setBareGate(null, true, session?.scene);
    } else if (to === 1) {
      applyPixelRatio(tier);
    } else if (to === 2) {
      fadeSession = session;
      fadeStart = nowMs;
      fadeKind = 'bloom';
    } else if (to === 4) {
      if (session.scene) trimShadowCasters(session.scene, tier.shadowMinPart);
    } else if (to === 5) {
      // The pixels at once (as rung 1 does), the shadows over SHADOW_FADE_MS.
      applyPixelRatio(tier);
      fadeSession = session;
      fadeStart = nowMs;
      fadeKind = 'shadows';
    }
    // to === LOW_RUNG: nothing live; the next walk starts there.
  }

  // What the memory holds after a step the frames earned: one rung below what
  // it held. That is `to` itself on an ordinary walk; on a walk carrying a
  // temporary rung (hot, memory warning) it is one less, so the heat is not
  // remembered along with the slowness.
  const rememberedAfterStep = () => Math.min(CAP_RUNG, /** @type {NonNullable<typeof mem>} */ (mem).rung + 1);
  const bareNow = () => status.rung >= BARE_RUNG;

  // A temporary step: the same live changes as a step the frames earned,
  // with nothing judged and nothing written. On the floor rung the step is
  // the 30 fps cap, taken without the evenness test (nothing was measured).
  function tempStep(/** @type {FadeSession} */ session, /** @type {number} */ nowMs, /** @type {string} */ why) {
    const from = status.rung;
    if (from >= BARE_RUNG) return;
    const to = from + 1;
    if (to === CAP_RUNG) {
      status.cap30 = true;
      pacer.reset();
    } else if (to === BARE_RUNG) {
      status.cap30 = true;
      pacer.reset();
      applyLive(to, session, nowMs);
    } else {
      applyLive(to, session, nowMs);
    }
    tempDrop += 1;
    status.rung = to;
    status.change = `${from}→${to === CAP_RUNG ? '30 fps' : to === BARE_RUNG ? 'bare' : to}: ${why} (not remembered` +
      (to === LOW_RUNG ? ', next walk)' : ')');
    governor.restart(nowMs, ADAPT.settleMs);
  }

  // The app's 'whisker-device' event (main.js passes event.detail straight
  // in). Running hot and a memory warning each ask for one temporary rung,
  // once: a second 'serious' while already hot, or a second warning in the
  // same page load, asks for nothing more. Cooling down changes nothing in
  // the walk that is on (nothing pops back); the next walk starts without
  // the rung. A change of Low Power Mode swaps the governor and gives it a
  // fresh warm-up, since every frame time has just changed meaning.
  function deviceChanged(/** @type {NonNullable<Parameters<typeof sanitizeProfile>[0]> & { memoryWarning?: unknown }} */ detail) {
    const next = sanitizeProfile(detail);
    if (!next) return;
    const wasHot = isHot(device?.thermal);
    const wasCapped = device?.lowPower === true;
    device = next;
    status.device = describeProfile(device);
    if (next.lowPower !== wasCapped) {
      governor = next.lowPower ? cappedGovernor : openGovernor;
      limits = next.lowPower ? ADAPT_CAPPED : ADAPT;
      armPending = true;
    }
    const asks = [];
    if (isHot(next.thermal) && !wasHot) asks.push('running hot');
    if (detail.memoryWarning === true && !memoryPressed) {
      memoryPressed = true;
      asks.push('memory warning');
    }
    // Never more temporary rungs than there are reasons for right now: a
    // device that cools and heats again within one walk already has its rung.
    const room = tempWanted() - (tempDrop - couchDrop) - pendingDrops;
    if (walking && asks.length > 0 && room > 0) {
      pendingDrops += Math.min(asks.length, room);
      pendingWhy = asks.join(', ');
    }
  }

  // Couch play (src/coop/): cat two has joined (on) or gone (off). On Auto, on
  // the walk's LOW rung, the walk steps to the shadow-light rung while two
  // cats are drawn, so the small parts of both stop casting. A fast device
  // (rung 0 to 2), a manual High or Low, a forced rung and a walk already on
  // rung 4 or lower are left as they are, except that a trim already on is
  // run again over cat two. Nothing is written: the setting and the memory
  // are the solo ones, and the next walk starts from them. Leaving puts the
  // trimmed parts back unless Auto has stepped on in the meantime.
  function couch(/** @type {boolean} */ on, /** @type {unknown} */ session) {
    if (!adaptive || !session) return;
    const nowMs = performance.now();
    if (on) {
      if (couchDrop === 0 && status.rung === LOW_RUNG) {
        couchDrop = 1;
        tempDrop += 1;
        couchUndo = [];
        status.rung = LOW_RUNG + 1;
        status.change = '3→4: couch play';
        governor.restart(nowMs, ADAPT.settleMs);
      }
      const min = LADDER[Math.min(status.rung, FLOOR_RUNG)].shadowMinPart;
      if (min > 0 && /** @type {FadeSession} */ (session).scene && status.rung < FLOOR_RUNG) trimShadowCasters(/** @type {NonNullable<FadeSession['scene']>} */ (/** @type {FadeSession} */ (session).scene), min, couchUndo);
    } else if (couchDrop > 0) {
      couchDrop = 0;
      tempDrop -= 1;
      if (status.rung === LOW_RUNG + 1) {
        for (const m of couchUndo ?? []) m.castShadow = true;
        status.rung = LOW_RUNG;
        status.change = 'couch over';
        governor.restart(nowMs, ADAPT.settleMs);
      }
      couchUndo = null;
    }
  }

  function stepDown(/** @type {FadeSession} */ session, /** @type {number} */ nowMs) {
    const from = status.rung;
    const to = from + 1;
    const mean = governor.lastMeanMs();
    if (baselineMeanMs === 0) baselineMeanMs = mean;
    // The live steps are judged as a whole at the step to LOW: if they bought
    // less than minGain, the frames are capped (Low Power Mode, a 30 Hz
    // display), and LOW would be remembered for weeks for nothing.
    if (to === LOW_RUNG && status.startRung < 2 && mean > baselineMeanMs * (1 - ADAPT.minGain)) {
      mem = { .../** @type {NonNullable<typeof startMem>} */ (startMem) };
      writeMemory(storage, mem);
      retryPending = false;
      halted = true;
      status.change = `${from}→${to} skipped: no gain from stepping down (frame cap?)`;
      return;
    }
    const pct = Math.round(governor.lastSlowFraction() * 100);
    if (to === CAP_RUNG) {
      // The cap evens out frames that alternate between making and missing
      // the display's refresh. A window with next to no fast frames in it
      // is not alternating: it is already steady at 30 or slower (Low Power
      // Mode, a 30 Hz display, or a device missing every refresh), and a
      // cap would change nothing on screen. Not taken, not remembered.
      if (governor.lastFastFraction() < CAP30.unevenMin) {
        // Steady but SLOW, not steady at 30: the bottom rung, not a skip.
        if (limits === ADAPT && mean >= BARE_STEP.minMeanMs) {
          applyLive(BARE_RUNG, session, nowMs);
          status.cap30 = true;
          pacer.reset();
          mem = noteStepDown(/** @type {import('../types/render.js').AdaptMemory} */ (mem), BARE_RUNG, wallClock());
          writeMemory(storage, mem);
          retryPending = false;
          status.rung = BARE_RUNG;
          status.change = `${from}→bare: frames averaging ${Math.round(mean)} ms, ${pct}% over ${limits.slowMs} ms for ${limits.windowMs / 1000} s (fewer pixels, no sparkle effects; fewer strays next walk)`;
          governor.restart(nowMs, ADAPT.settleMs);
          return;
        }
        halted = true;
        status.change = `${from}→30 fps skipped: frames already steady at 30 or slower (display cap?)`;
        return;
      }
      status.cap30 = true;
      pacer.reset();
      mem = noteStepDown(/** @type {import('../types/render.js').AdaptMemory} */ (mem), rememberedAfterStep(), wallClock());
      writeMemory(storage, mem);
      retryPending = false;
      status.rung = to;
      status.change = `${from}→30 fps: ${pct}% of frames over ${limits.slowMs} ms for ${limits.windowMs / 1000} s`;
      return;
    }
    applyLive(to, session, nowMs);
    mem = noteStepDown(/** @type {import('../types/render.js').AdaptMemory} */ (mem), rememberedAfterStep(), wallClock());
    writeMemory(storage, mem);
    retryPending = false;
    status.rung = to;
    status.change = `${from}→${to}: ${pct}% of frames over ${limits.slowMs} ms for ${limits.windowMs / 1000} s` +
      (to === LOW_RUNG ? ' (next walk)' : to === FLOOR_RUNG ? ' (fewer strays, no clouds, thinner grass next walk)' : '');
    // LOW changes nothing in this walk, so this walk can say nothing about
    // it: adapting rests until the next walk has been built on it.
    if (to === LOW_RUNG) halted = true;
    governor.restart(nowMs, ADAPT.settleMs);
  }

  // Allocates nothing except at a step-down.
  function frame(/** @type {FadeSession | null | undefined} */ session, /** @type {number} */ nowMs) {
    if (!adaptive || !session) return;
    if (armPending) {
      armPending = false;
      governor.restart(nowMs, ADAPT.warmupMs);
    }
    if (fadeSession) {
      // Finish the fade before anything else, even at the floor.
      if (session !== fadeSession) return;
      if (fadeKind === 'shadows') {
        // session.shadows is render/shadowfit.js's rig.
        const k = (nowMs - fadeStart) / SHADOW_FADE_MS;
        if (k >= 1) {
          /** @type {ShadowRig | undefined} */ (session.shadows)?.stop();
          fadeSession = null;
          governor.restart(nowMs, ADAPT.settleMs);
        } else {
          /** @type {ShadowRig | undefined} */ (session.shadows)?.setStrength(1 - Math.max(0, k));
        }
        return;
      }
      const k = (nowMs - fadeStart) / BLOOM_FADE_MS;
      if (k >= 1) {
        composerRig.setBloomStrength(0);
        session.useComposer = false;
        fadeSession = null;
        governor.restart(nowMs, ADAPT.settleMs);
      } else {
        composerRig.setBloomStrength(BLOOM_STRENGTH * (1 - Math.max(0, k)));
      }
      return;
    }
    // A temporary step asked for since the last frame (the device ran hot,
    // or iOS warned about memory). After any fade, one a frame, and even on
    // a walk that has stopped judging its frames.
    if (pendingDrops > 0) {
      pendingDrops -= 1;
      tempStep(session, nowMs, pendingWhy);
      return;
    }
    if (halted || status.rung >= CAP_RUNG) return;
    // On a display already held at 30 the cap has nothing to even out.
    if (limits === ADAPT_CAPPED && status.rung >= FLOOR_RUNG) return;
    if (governor.sample(nowMs)) {
      stepDown(session, nowMs);
    } else if (retryPending && tempDrop === 0 && governor.judged()) {
      // (A retry judged while a temporary rung is on was not judged on the
      // rung being retried: it stays pending and the next walk tries again.)
      retryPending = false;
      mem = noteRetryHeld(/** @type {import('../types/render.js').AdaptMemory} */ (mem));
      writeMemory(storage, mem);
    }
  }

  // Asked once per display refresh, before anything else in the render loop:
  // false means "skip this one entirely" (no update, no draw, the clock not
  // read, so the next frame's dt covers both). Always true unless the 30 fps
  // cap is on. Time-based, so a display that is itself held at 30 (Low Power
  // Mode) is not halved again.
  function shouldRender(/** @type {number} */ nowMs) {
    return !status.cap30 || pacer.due(nowMs);
  }

  return { beginWalk, frame, shouldRender, deviceChanged, couch, status, bareNow };
}
