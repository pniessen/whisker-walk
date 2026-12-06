// The first camp walk, on a walk.
// (Split out of guidewalk.js; behaviour unchanged.)

import { AWAY_M } from '../tutorial.js';
import { TROT_SPEED } from '../leadwait.js';
import { findPath, pointAlong, pathLength } from '../pathfind.js';
import { line } from '../tutorialwords.js';
import { isWalkableAt } from '../player.js';
import {
  CAMP_GIFT, CAMP_CHIP_AFTER_S, CAMP_HERE_S, CAMP_FETCH_M, CAMP_FETCH_S, FACTS_EVERY_S, TRAIL_EVERY_S, TRAIL_AHEAD_M,
  GUIDE_LEAD_NEAR_M, flat, wobbler, campLead, escort, layTrail as layTrailAt,
} from './guidewalkkit.js';

/** @param {import('../types/guidewalk.js').GuideCtx} ctx guidewalk.js's shared state (`ctx.rt` is the live lesson) and helpers */
export function createCampWalk(ctx) {
  const { progression, hud, audio, bubble, onLessonChange, paint, showGoals, reduced } = ctx;
  const layTrail = (session, to, wobble) => layTrailAt(session, to, wobble, reduced(session));

  function beginCamp(session) {
    const L = session.lesson;
    const walkable = L.walkable ?? ((x, z) => isWalkableAt(session.areaData, x, z));
    const e = L.cat ? escort(session, session.clanCats, L.cat, walkable) : null;
    const memo = {};
    const ground = session.ground;
    const canStep = ground && !ground.flat && typeof ground.canStep === 'function'
      ? (ax, az, bx, bz) => ground.canStep(ax, az, bx, bz) : null;
    ctx.rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({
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

  function endCamp(session, { arrived }) {
    const L = session.lesson;
    if (session.campMarker) delete session.campMarker.pulse;
    if (ctx.rt.objective) { hud.setObjective(null); ctx.rt.objective = false; }
    // (At the camp the hints wait a little longer, until the arrival words have been read.)
    if (!arrived) session.hints?.setBlocked?.(false);
    progression.setTutorialCamp?.();
    ctx.rt.e?.release();
    showGoals(session);
    L.finished = true;
    if (!arrived) { ctx.rt.done = true; paint(); }
    onLessonChange(session);
  }

  function updateCamp(dt) {
    const { session, e, L } = ctx.rt;
    const child = session.cat.position;
    if (e) e.tick(dt, child);
    ctx.rt.accum += dt;
    if (ctx.rt.accum < FACTS_EVERY_S) return;
    const step = ctx.rt.accum;
    ctx.rt.accum = 0;
    if (ctx.rt.done) return;
    if (ctx.rt.arrived) {
      ctx.rt.hereFor += step;
      if (ctx.rt.hereFor >= CAMP_HERE_S) { ctx.rt.done = true; session.hints?.setBlocked?.(false); paint(); }
      return;
    }
    ctx.rt.t += step;
    const dist = flat(child, ctx.rt.camp);
    // The pill, unless a race or an errand is using it.
    const busy = session.quest?.state === 'active' || (session.race?.state && session.race.state !== 'idle' && session.race.state !== 'done');
    if (!busy) { hud.setObjective(line('camp.pill'), dist); ctx.rt.objective = true; }
    else ctx.rt.objective = false;
    if (dist <= (ctx.rt.camp.r ?? 6) + 0.5) {
      // Arrived: a sparkle, a small gift, the words.
      ctx.rt.arrived = true;
      session.fx?.burst(child, 0xf2c14e, 22);
      audio.chime?.();
      progression.addPoints(CAMP_GIFT);
      hud.setPoints(progression.state.points);
      session.fx?.popup?.(child, `+${CAMP_GIFT} 🐾`, { value: CAMP_GIFT });
      endCamp(session, { arrived: true });
      paint();
      return;
    }
    if (!ctx.rt.chip && ctx.rt.t >= CAMP_CHIP_AFTER_S) {
      // Two minutes of other things: the bubble shrinks and the goals come
      // anyway. The trail and the cat keep pointing.
      ctx.rt.chip = true;
      session.hints?.setBlocked?.(false);
      showGoals(session);
    }
    if (e) {
      // Left far behind, the cat comes back for the child, then leads again.
      const gap = flat(child, e.leader.pos);
      if (gap > AWAY_M && !e.coming) { e.comeTo(child, { standoff: 3, speed: TROT_SPEED * 1.25 }); ctx.rt.relead = true; }
      // She is at the camp and the child is not coming (a ledge or a bank in
      // between: the straight way to her is not the way): she goes back for
      // the child and leads the way round again.
      ctx.rt.waited = e.leader.order === 'lead' && e.leader.arrived && gap > CAMP_FETCH_M ? ctx.rt.waited + step : 0;
      if (ctx.rt.waited >= CAMP_FETCH_S && !e.coming) { ctx.rt.waited = 0; e.comeTo(child, { standoff: 2, speed: TROT_SPEED }); ctx.rt.relead = true; }
      if (ctx.rt.relead && !e.coming && gap < GUIDE_LEAD_NEAR_M + 0.6) {
        ctx.rt.relead = false;
        e.leadTo(L.camp, campLead(L));
      }
    }
    ctx.rt.trailIn -= step;
    if (ctx.rt.trailIn <= 0) {
      ctx.rt.trailIn = TRAIL_EVERY_S;
      const way = ctx.rt.wayFrom(child);
      if (pathLength(child, way) > 1.5) layTrail(session, pointAlong(child, way, TRAIL_AHEAD_M), ctx.rt.wobble);
    }
    paint();
    bubble.update();
  }

  return { begin: beginCamp, end: endCamp, update: updateCamp };
}
