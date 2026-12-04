// A TRIAL'S LIVE HAZARDS (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4, §5, §6.5, §6.6; the plan's
// Task 7). createHazards(course, opts) turns a course's hazard list into props in the scene (roofsprops.js,
// lighthouseprops.js), poses them on the hazards' rhythms, plays each tell's sound, and answers "did one hit her?".
//
// THE CLOCK. update(t) takes the ATTEMPT's time: seconds since the attempt started or since "Again". Each hazard's phase
// is core.js hazardPhase(rhythm, t), a pure function of t, so every attempt replays the same rhythm and a child can
// learn it (spec §6.6: never random mid-attempt). `seed` is accepted and unused: the pilot's rhythms are the course's
// own, the same on every walk. If t goes back (Again), any burst still flying is cleared at once.
//
// TELLS. Every hazard shows its tell in its 'tell' phase (about a second before its active window): a visible motion of
// its prop and a sound, played once per tell on the frame the tell begins (not every frame). The sounds are the game's
// own (src/audio.js), each call optional so a missing audio object or sound never throws:
//   washing, wind: zoomWind (a gust); sleeper: trill (a sleepy "brrrup?" as it wakes); flock: a low trill (the coo);
//   gulls: a high trill (a squawk); wave: waterSplash('shake') (spray flung up). A burst of wings: pounceWhoosh.
// Reduced motion keeps every tell, every sound and every hit; the props' motions are smaller (the props modules' AMP).
//
// HIT RULES. hits(cat, hop, crossing, ctx) is asked once a frame, after update(t), and returns the first hazard (in
// course order) that hits her, else null. `cat` is her position; `hop` the traversal's current hop with its progress
// `s` (types/trialhazards.d.ts TrialHop; null when she is not hopping); `crossing` the id of the crossing she is on, or
// null; `ctx.speed` her speed along it in m/s. "Near" a point is within the hazard's radius on the flat and within
// HIT_BAND of its height.
//   washing: active, and she is mid-leap over its gap (hop.id === spec.gap) with s in [0.2, 0.8] (the swing reaches
//            the middle of the gap, not its lips).
//   sleeper: active (awake), and she is near it (on the ground, on a crossing or mid-hop: slip past while it dozes).
//   flock, gulls: they BURST in their own active window, and also for BURST_TIME seconds from the moment she lands
//            near them (a hop whose landing is near them ends, even if a long frame skipped its touchdown). A burst
//            hits her only while she is mid-hop (0 < s < 1) on a hop that takes off or lands within the burst's reach
//            (radius + BURST_REACH: the wings spread out), or while mid-hop within it. Standing among them is safe.
//            "Land beside them and they burst up, and a burst while she is mid-leap knocks her off course" (spec
//            §3.4). So: land, let them settle, then go. (On the Rooftops the climb up from the pigeons' landing takes
//            off 1.57 m from them: within the reach, so hurrying straight on through their burst knocks her off.)
//   wave:    active, and she is on the Pinnacle's top (near its point, not mid-hop elsewhere) or mid-hop on its gap.
//   wind:    active, on its crossing (crossing === spec.crossing), and moving: ctx.speed > WIND_STILL (0.2 m/s).
//            Waiting at a post is safe.
// knock(id, cat) says which way a hit knocks her (the tumble's `away`): the prop's own way where it has one (the
// washing swings out over the leaps, the wind blows out from the tower, the wave out to sea), else away from the hazard.

/** @typedef {import('../types/trials.js').Course} Course */
/** @typedef {import('../types/trials.js').HazardSpec} HazardSpec */
/** @typedef {import('../types/trials.js').HazardRhythm} HazardRhythm */
/** @typedef {import('../types/trials.js').HazardPhase} HazardPhase */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */
/** @typedef {import('../types/trialhazards.js').TrialHop} TrialHop */
/** @typedef {import('../types/trialhazards.js').HazardsOpts} HazardsOpts */
/** @typedef {import('../types/trialhazards.js').Hazards} Hazards */
/** @typedef {import('../types/trialhazards.js').HazardPropSet} HazardPropSet */
/** @typedef {import('../types/trialhazards.js').HazardAudio} HazardAudio */
/** @typedef {import('../types/trialhazards.js').FlatDir} FlatDir */

import { hazardPhase } from './core.js';
import { createRoofsProps } from './roofsprops.js';
import { createLighthouseProps } from './lighthouseprops.js';

export const HIT_BAND = 1.5; // m: "near" a hazard is within this of its height as well as within its radius
export const BURST_TIME = 1.2; // s: a landing burst lasts this long
export const BURST_REACH = 0.5; // m: a burst's wings reach this far past the flock's radius
export const WIND_STILL = 0.2; // m/s: at or under this she is waiting, and the wind can't take her
const WASH_S = Object.freeze([0.2, 0.8]); // the share of the leap the washing's swing reaches

/** @type {Record<string, (audio: HazardAudio) => void>} */
const TELL_SOUND = {
  washing: (a) => a.zoomWind?.(),
  wind: (a) => a.zoomWind?.(),
  sleeper: (a) => a.trill?.(0.45, 0.9),
  flock: (a) => a.trill?.(0.5, 0.55),
  gulls: (a) => a.trill?.(0.45, 1.7),
  wave: (a) => a.waterSplash?.('shake'),
};

/**
 * The phase at time t (exactly hazardPhase's) and how far into it, from 0 up to (not including) 1.
 * @param {HazardRhythm} h
 * @param {number} t
 * @returns {{ phase: HazardPhase, u: number }}
 */
export function phaseProgress(h, t) {
  const phase = hazardPhase(h, t);
  const period = h.period;
  if (!(period > 0) || !Number.isFinite(period) || !Number.isFinite(t)) return { phase, u: 0 };
  // the same lengths hazardPhase uses (a warning is never cut; the active window is shortened to fit)
  const tell = Math.min(Math.max(h.tell, 0) || 0, period);
  const active = Math.min(Math.max(h.active, 0) || 0, period - tell);
  const c = (((t + (Number.isFinite(h.offset) ? h.offset : 0)) % period) + period) % period;
  const idleEnd = period - tell - active;
  /** @type {[number, number]} */
  const span = phase === 'idle' ? [0, idleEnd] : phase === 'tell' ? [idleEnd, tell] : [idleEnd + tell, active];
  const u = span[1] > 0 ? (c - span[0]) / span[1] : 0;
  return { phase, u: Math.min(Math.max(u, 0), 1 - 1e-9) };
}

/** @param {TrialVec3} cat @param {TrialVec3} at @param {number} r */
function near(cat, at, r) {
  return Math.hypot(cat.x - at.x, cat.z - at.z) <= r && Math.abs(cat.y - at.y) <= HIT_BAND;
}
/** @param {number | undefined} x @param {number | undefined} z @param {HazardSpec} h @param {number} [r] */
function nearFlat(x, z, h, r = h.radius) {
  return Number.isFinite(x) && Number.isFinite(z) && Math.hypot(/** @type {number} */ (x) - h.at.x, /** @type {number} */ (z) - h.at.z) <= r;
}
/** @param {TrialHop | null} hop */
const midHop = (hop) => !!hop && hop.s > 0 && hop.s < 1;

/**
 * The props for a course's place, or none (a place with no trial props draws nothing, and its hazards still run).
 * @param {Course} course @param {import('three').Object3D} scene @param {boolean} reducedMotion
 * @returns {HazardPropSet}
 */
function propsFor(course, scene, reducedMotion) {
  if (course.area === 'roofs') return createRoofsProps(scene, course.hazards, { reducedMotion });
  if (course.area === 'lighthouse') return createLighthouseProps(scene, course.hazards, { reducedMotion });
  return { props: new Map(), dispose() {} };
}

/**
 * The live hazards of one course (see the top of this file).
 * @param {Course} course
 * @param {HazardsOpts} opts
 * @returns {Hazards}
 */
export function createHazards(course, { scene, audio = null, reducedMotion = false }) {
  const specs = Array.isArray(course.hazards) ? course.hazards : [];
  const set = propsFor(course, scene, !!reducedMotion);
  const live = specs.map((spec) => ({
    spec,
    phase: /** @type {HazardPhase} */ ('idle'),
    burstAt: -Infinity, // the attempt time a landing burst began
  }));
  const byId = new Map(live.map((l) => [l.spec.id, l]));
  const roots = new Map([...set.props].map(([id, p]) => [id, p.root]));
  const flocking = (/** @type {HazardSpec} */ h) => h.kind === 'flock' || h.kind === 'gulls';
  let now = 0;
  let lastT = NaN;
  // the hop she is on (copied, so a runner that reuses one scratch object for every hop still works) and whether
  // its landing has been counted
  const cur = { id: /** @type {string | null} */ (null), x1: NaN, z1: NaN, landed: false };
  let disposed = false;

  /** @param {(typeof live)[number]} l */
  const bursting = (l) => l.phase === 'active' || now - l.burstAt < BURST_TIME;

  /** @param {number} x @param {number} z */
  function landedAt(x, z) {
    for (const l of live) {
      if (!flocking(l.spec) || !nearFlat(x, z, l.spec) || bursting(l)) continue;
      l.burstAt = now;
      try { audio?.pounceWhoosh?.(); } catch { /* a sound is never worth a crash */ }
    }
  }

  /** @param {TrialHop | null} hop */
  function trackLanding(hop) {
    if (cur.id !== null && !cur.landed && (!hop || hop.id !== cur.id)) landedAt(cur.x1, cur.z1); // ended between frames
    if (!hop) { cur.id = null; return; }
    if (hop.id !== cur.id) { cur.id = hop.id; cur.x1 = hop.x1 ?? NaN; cur.z1 = hop.z1 ?? NaN; cur.landed = false; }
    if (!cur.landed && hop.s >= 1) { cur.landed = true; landedAt(cur.x1, cur.z1); }
  }

  /** @param {(typeof live)[number]} l @param {TrialVec3} cat @param {TrialHop | null} hop @param {string | null} crossing @param {number} speed */
  function hitBy(l, cat, hop, crossing, speed) {
    const h = l.spec;
    switch (h.kind) {
      case 'washing':
        return l.phase === 'active' && !!hop && hop.id === h.gap && hop.s >= WASH_S[0] && hop.s <= WASH_S[1];
      case 'sleeper':
        return l.phase === 'active' && near(cat, h.at, h.radius);
      case 'flock':
      case 'gulls': {
        const reach = h.radius + BURST_REACH;
        return bursting(l) && midHop(hop) && (near(cat, h.at, reach) || nearFlat(hop?.x0, hop?.z0, h, reach) || nearFlat(hop?.x1, hop?.z1, h, reach));
      }
      case 'wave':
        return l.phase === 'active' && ((!!hop && hop.id === h.gap && midHop(hop)) || (!midHop(hop) && near(cat, h.at, h.radius)));
      case 'wind':
        return l.phase === 'active' && !!crossing && crossing === h.crossing && speed > WIND_STILL;
      default:
        return false;
    }
  }

  return {
    props: roots,
    specs,
    update(t) {
      if (disposed) return;
      const tt = Number.isFinite(t) ? t : 0;
      if (tt < lastT) { for (const l of live) l.burstAt = -Infinity; cur.id = null; } // Again: the birds are back on their perch, and a hop cut short by the hit is no landing
      now = tt;
      for (const l of live) {
        const { phase, u } = phaseProgress(l.spec.rhythm, tt);
        if (phase === 'tell' && l.phase !== 'tell') {
          try { if (audio) TELL_SOUND[l.spec.kind]?.(audio); } catch { /* a sound is never worth a crash */ }
        }
        if (phase === 'active' && l.phase !== 'active' && flocking(l.spec)) {
          try { audio?.pounceWhoosh?.(); } catch { /* as above */ }
        }
        l.phase = phase;
        const sinceLanding = tt - l.burstAt;
        const burst = phase === 'active' && flocking(l.spec) ? u : sinceLanding < BURST_TIME ? sinceLanding / BURST_TIME : -1;
        set.props.get(l.spec.id)?.pose({ phase, u, t: tt, burst });
      }
      lastT = tt;
    },
    hits(cat, hop, crossing, ctx) {
      if (disposed) return null;
      trackLanding(hop);
      const speed = Number.isFinite(ctx?.speed) ? /** @type {number} */ (ctx?.speed) : 0;
      for (const l of live) if (hitBy(l, cat, hop, crossing, speed)) return l.spec.id;
      return null;
    },
    phaseOf(id) {
      const l = byId.get(id);
      if (!l) return 'idle';
      return flocking(l.spec) && bursting(l) ? 'active' : l.phase;
    },
    knock(id, cat) {
      /** @type {FlatDir} */
      const out = { x: 1, z: 0 };
      const l = byId.get(id);
      const own = l && set.props.get(id)?.knock;
      if (own) return own(cat, out);
      if (!l) return out;
      const dx = cat.x - l.spec.at.x, dz = cat.z - l.spec.at.z, d = Math.hypot(dx, dz);
      if (d > 1e-6) { out.x = dx / d; out.z = dz / d; }
      return out;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      set.dispose();
    },
  };
}
