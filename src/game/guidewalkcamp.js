// The first camp walk, on a walk.
// (Split out of guidewalk.js; behaviour unchanged.)

import { AWAY_M } from '../tutorial.js';
import { TROT_SPEED } from '../leadwait.js';
import { findPath, pointAlong, pathLength } from '../pathfind.js';
import { line } from '../tutorialwords.js';
import { isWalkableAt } from '../player.js';
import {
  CAMP_GIFT, CAMP_CHIP_AFTER_S, CAMP_HERE_S, CAMP_FETCH_M, CAMP_FETCH_S, FACTS_EVERY_S, TRAIL_EVERY_S, TRAIL_AHEAD_M,
  GUIDE_LEAD_NEAR_M, flat, wobbler, campLead, cues, escort, layTrail as layTrailAt,
} from './guidewalkkit.js';

const PICS = Object.freeze({ 'camp.follow': '🏡', 'camp.trail': '🏡', 'camp.here': '🏡' });

/** @param {ReturnType<typeof import('../progression.js').createProgression>} progression @param {ReturnType<typeof import('../ui/hud.js').createHud>} hud @param {ReturnType<typeof import('../audio.js').createAudio>} audio @param {ReturnType<typeof import('../ui/guidebubble.js').createGuideBubble>} bubble @param {() => boolean} getIsTouch @param {(session: import('../types/guidewalk.js').GuideSession) => void} onLessonChange @param {(session: import('../types/guidewalk.js').GuideSession) => boolean} reduced @param {(session: import('../types/guidewalk.js').GuideSession) => void} showGoals @param {ReturnType<typeof import('../player.js').createPlayer>} player @param {import('three').Camera} camera */
export function createCampWalk(progression, hud, audio, bubble, getIsTouch, onLessonChange, reduced, showGoals, player, camera) {
  let rt = /** @type {import('../types/guidewalk.js').GuideRt} */ (/** @type {unknown} */ (null)); // the live lesson's running state
  const layTrail = (/** @type {import('../types/guidewalk.js').GuideSession} */ session, /** @type {import('../types/guidewalk.js').GuideXY} */ to, /** @type {() => number} */ wobble) => layTrailAt(session, to, wobble, reduced(session));

  function paint() {
    if (!rt) return;
    const touch = !!getIsTouch();
    const id = rt.arrived ? 'camp.here' : rt.name ? 'camp.follow' : 'camp.trail';
    bubble.guide(rt.done ? null : {
      text: line(id, { touch, name: rt.name ?? '', glyph: true }), pic: PICS[id], more: null, keys: null,
      chip: rt.chip && !rt.arrived ? 'paw' : null, ring: null, grow: false, thumb: null,
    });
  }

  function beginCamp(/** @type {import('../types/guidewalk.js').GuideSession} */ session) {
    const L = /** @type {import('../types/guidewalk.js').GuideLesson} */ (session.lesson);
    const walkable = L.walkable ?? ((/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(session.areaData, x, z));
    const e = L.cat ? escort(session, /** @type {import('../types/gamefights.js').EscortOwner} */ (session.clanCats), L.cat, walkable) : null;
    const memo = {};
    const ground = session.ground;
    const canStep = ground && !ground.flat && typeof ground.canStep === 'function'
      ? (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => ground.canStep(ax, az, bx, bz) : null;
    rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({
      kind: 'camp', session, L, e, wobble: wobbler(),
      name: L.cat ? L.cat.name : null,
      camp: L.camp,
      wayFrom: (from) => findPath(walkable, session.areaData.bounds, from, L.camp, { canStep, memo }) ?? [{ x: L.camp.x, z: L.camp.z }],
      accum: FACTS_EVERY_S, trailIn: 0, t: 0, hereFor: 0, waited: 0,
      arrived: false, done: false, chip: false, objective: false,
    });
    if (session.campMarker) session.campMarker.pulse = reduced(session) ? 'still' : 'beat';
    if (e) e.leadTo(L.camp, campLead(L));
    // One thing at a time: no hint takes the bubble on the way to the camp.
    session.hints?.setBlocked?.(true);
    paint();
  }

  function endCamp(/** @type {import('../types/guidewalk.js').GuideSession} */ session, /** @type {{ arrived: boolean }} */ { arrived }) {
    const L = /** @type {import('../types/guidewalk.js').GuideLesson} */ (session.lesson);
    if (session.campMarker) delete session.campMarker.pulse;
    if (rt.objective) { hud.setObjective(null); rt.objective = false; }
    // (At the camp the hints wait a little longer, until the arrival words have been read.)
    if (!arrived) session.hints?.setBlocked?.(false);
    progression.setTutorialCamp?.();
    rt.e?.release();
    showGoals(session);
    L.finished = true;
    if (!arrived) { rt.done = true; paint(); }
    onLessonChange(session);
  }

  function updateCamp(/** @type {number} */ dt) {
    const { session, e, L } = rt;
    const child = session.cat.position;
    if (e) e.tick(dt, child);
    rt.accum += dt;
    if (rt.accum < FACTS_EVERY_S) return;
    const step = rt.accum;
    rt.accum = 0;
    cues.yarnTick?.(rt, session);
    if (rt.done) return;
    if (rt.arrived) {
      rt.hereFor += step;
      if (rt.hereFor >= CAMP_HERE_S) { rt.done = true; session.hints?.setBlocked?.(false); paint(); }
      return;
    }
    rt.t += step;
    const dist = flat(child, rt.camp);
    // The pill, unless a race or an errand is using it.
    const busy = session.quest?.state === 'active' || (session.race?.state && session.race.state !== 'idle' && session.race.state !== 'done');
    if (!busy) { hud.setObjective(line('camp.pill'), dist); rt.objective = true; }
    else rt.objective = false;
    if (dist <= (rt.camp.r ?? 6) + 0.5) {
      // Arrived: a sparkle, a small gift, the words.
      rt.arrived = true;
      session.fx?.burst(child, 0xf2c14e, 22);
      audio.chime?.();
      progression.addPoints(CAMP_GIFT);
      hud.setPoints(progression.state.points);
      session.fx?.popup?.(child, `+${CAMP_GIFT} 🐾`, { value: CAMP_GIFT });
      endCamp(session, { arrived: true });
      cues.arrivalCues?.(rt, session, child, { camera, player });
      paint();
      return;
    }
    if (!rt.chip && rt.t >= CAMP_CHIP_AFTER_S) {
      // Two minutes of other things: the bubble shrinks and the goals come
      // anyway. The trail and the cat keep pointing.
      rt.chip = true;
      session.hints?.setBlocked?.(false);
      showGoals(session);
    }
    if (e) {
      // Left far behind, the cat comes back for the child, then leads again.
      const gap = flat(child, e.leader.pos);
      if (gap > AWAY_M && !e.coming) { e.comeTo(child, { standoff: 3, speed: TROT_SPEED * 1.25 }); rt.relead = true; }
      // She is at the camp and the child is not coming (a ledge or a bank in
      // between: the straight way to her is not the way): she goes back for
      // the child and leads the way round again.
      rt.waited = e.leader.order === 'lead' && e.leader.arrived && gap > CAMP_FETCH_M ? rt.waited + step : 0;
      if (rt.waited >= CAMP_FETCH_S && !e.coming) { rt.waited = 0; e.comeTo(child, { standoff: 2, speed: TROT_SPEED }); rt.relead = true; }
      if (rt.relead && !e.coming && gap < GUIDE_LEAD_NEAR_M + 0.6) {
        rt.relead = false;
        e.leadTo(L.camp, campLead(L));
      }
    }
    rt.trailIn -= step;
    if (rt.trailIn <= 0) {
      rt.trailIn = TRAIL_EVERY_S;
      const way = rt.wayFrom(child);
      if (pathLength(child, way) > 1.5) layTrail(session, pointAlong(child, way, TRAIL_AHEAD_M), rt.wobble);
    }
    paint();
    bubble.update();
  }

  return {
    get rt() { return rt; },
    clear() { rt = /** @type {typeof rt} */ (/** @type {unknown} */ (null)); },
    begin: beginCamp, end: endCamp, update: updateCamp,
  };
}
