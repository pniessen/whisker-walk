// The guided first walk, on a walk.
// (Split out of guidewalk.js; behaviour unchanged.)

import { STEP, AWAY_M } from '../tutorial.js';
import { WALK_SPEED, TROT_SPEED } from '../leadwait.js';
import { isWalkableAt } from '../player.js';
import {
  FACTS_EVERY_S, FEED_REACH_M, GUIDE_LEAD_AHEAD_M, GUIDE_LEAD_NEAR_M, DEMO_CLEAR_M, TRAIL_EVERY_S,
  flat, leadSpeed, wobbler, groundRing, escort, layTrail as layTrailAt,
} from './guidewalkkit.js';

/** @param {import('../types/guidewalk.js').GuideCtx} ctx guidewalk.js's shared state (`ctx.rt` is the live lesson) and helpers */
export function createFirstWalk(ctx) {
  const { player, progression, hud, audio, bubble, touchUI, canFeedStray, onLessonChange, paint, switchOff, switchOn, showGoals } = ctx;
  const layTrail = (session, to, wobble) => layTrailAt(session, to, wobble, ctx.reduced(session));

  function beginFirst(session) {
    const L = session.lesson;
    const stray = L.stray;
    const name = stray.name;
    const wobble = wobbler();
    if (L.finished) {
      // A walk picked up again after its finish: only the small last line.
      ctx.rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({ kind: 'first', session, L, name, tut: L.tutorial, idle: true });
      session.hints?.setBlocked?.(false);
      showGoals(session);
      paint();
      return;
    }
    const walkable = (x, z) => isWalkableAt(session.areaData, x, z);
    const e = escort(session, session.strayCats, stray, walkable);
    e.leader.sit();
    ctx.rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({
      kind: 'first', session, L, e, name, wobble,
      tut: L.tutorial,
      last: { x: session.cat.position.x, z: session.cat.position.z },
      moved: L.tutorial.step > STEP.walk ? 99 : 0,
      accum: FACTS_EVERY_S, trailIn: 0, restIn: 2,
      slow: false, target: null, ring: null, freeIn: null, demoIn: null,
      facts: { moved: 0, active: false, guideDist: 0, canFeed: true, hasTreasure: true },
    });
    L.open = L.tutorial.open;
    if (L.open) switchOff(session);
    // The save: a new child's guided walk is now "left half way" until its
    // finish; a second try is the last one. A walk picked up again changes
    // nothing here.
    if (!L.resumed) {
      if (progression.state.tutorial.first === 'part') progression.setTutorialFirst('done');
      else progression.setTutorialFirst('part');
    }
    progression.setTutorialGuide?.(name);
    if (L.tutorial.step <= STEP.hello) {
      ctx.rt.ring = groundRing();
      stray.group.add(ctx.rt.ring);
    }
    // She meows once: here I am.
    audio.trill?.(0.7, 1.35);
    paint();
  }

  function dropGroundRing() {
    if (!ctx.rt?.ring) return;
    ctx.rt.ring.parent?.remove(ctx.rt.ring);
    ctx.rt.ring.geometry.dispose();
    ctx.rt.ring.material.dispose();
    ctx.rt.ring = null;
  }

  // The treasure she leads to: the nearest one still on the ground.
  function pickTreasure(session, from) {
    let best = null;
    let bestD = Infinity;
    for (const c of session.areaData.collectibles ?? []) {
      if (!session.collectibleMeshes.has(c.id) || (c.y ?? 0) > 0.5) continue;
      const d = flat(from, c);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  const treasureLeft = (session) => session.walk.carried < session.walk.carryCap && !!pickTreasure(session, session.cat.position);

  function startLead() {
    const { session, e } = ctx.rt;
    ctx.rt.target = pickTreasure(session, e.leader.pos);
    if (!ctx.rt.target) return;
    // She stops every few metres and looks back (closer than a leader's usual
    // gap: on a phone a cat six metres off to one side is out of the picture).
    e.leadTo(ctx.rt.target, { speed: ctx.rt.slow ? WALK_SPEED : leadSpeed(ctx.rt.L), standoff: 1.1, ahead: GUIDE_LEAD_AHEAD_M, near: GUIDE_LEAD_NEAR_M });
  }

  function promptOf(session) {
    const p = session.prompt;
    if (!p) return null;
    if (p.kind === 'stray' && p.data === ctx.rt.L.stray) return 'hello';
    if (p.kind === 'stray-feed' && p.data === ctx.rt.L.stray) return 'fish';
    if (p.kind === 'collect' && session.walk.carried < session.walk.carryCap) return 'pickup';
    return null;
  }
  function finishFirst() {
    const { session, L, e } = ctx.rt;
    L.open = false;
    L.finished = true;
    switchOn(session, { hints: false });
    dropGroundRing();
    progression.setTutorialFirst('done');
    const gift = progression.giveTutorialGift?.() ?? 0;
    L.gift = gift;
    // She jumps for joy; leaves burst; the new-skill tune.
    e.coming = false;
    ctx.rt.demoIn = null;
    e.leader.sit();
    e.leader.pose('pounce', 1.4);
    session.fx?.burst(L.stray.group.position, 0xf2c14e, 26);
    session.fx?.burst(session.cat.position, 0x8ae08a, 18);
    audio.unlockFanfare?.();
    if (gift > 0) {
      hud.setPoints(progression.state.points);
      session.fx?.popup?.(session.cat.position, `+${gift} 🐾`, { value: gift });
    }
    showGoals(session);
    ctx.rt.freeIn = 5; // then she wanders like any friendly stray
    onLessonChange(session);
  }

  function applyFirst(effects) {
    const { session, e, L } = ctx.rt;
    const child = session.cat.position;
    for (const fx of effects) {
      if (fx.t === 'meow') {
        audio.trill?.(0.7, 1.35);
      } else if (fx.t === 'steps') {
        // (Already on her way to the child: she just keeps coming.)
        if (!e.coming) e.leader.steps(fx.n);
      } else if (fx.t === 'come') {
        e.comeTo(child, { standoff: 1.4 });
      } else if (fx.t === 'rub') {
        e.comeTo(child, { standoff: 0.8 });
      } else if (fx.t === 'trail') {
        ctx.rt.trailIn = 0;
      } else if (fx.t === 'lead') {
        ctx.rt.slow = false;
        startLead();
      } else if (fx.t === 'halfback') {
        e.coming = false;
        e.leader.approach({ standoff: 2, budget: flat(e.leader.pos, child) / 2, speed: TROT_SPEED });
        ctx.rt.relead = true;
      } else if (fx.t === 'back') {
        e.comeTo(child, { standoff: 1.6, speed: TROT_SPEED });
        ctx.rt.slow = true;
        ctx.rt.relead = true;
      } else if (fx.t === 'demo') {
        // She pounces on the spot, a clear step away from the child's cat.
        e.coming = false;
        const gap = flat(e.leader.pos, child);
        if (gap < DEMO_CLEAR_M) {
          const ux = gap > 0.05 ? (e.leader.pos.x - child.x) / gap : 1;
          const uz = gap > 0.05 ? (e.leader.pos.z - child.z) / gap : 0;
          e.leader.goTo({ x: child.x + ux * DEMO_CLEAR_M, z: child.z + uz * DEMO_CLEAR_M }, { speed: TROT_SPEED });
          ctx.rt.demoIn = 1.2;
        } else {
          e.leader.sit();
          ctx.rt.demoIn = 0;
        }
      } else if (fx.t === 'finish') {
        finishFirst();
      } else if (fx.t === 'step') {
        if (fx.step > STEP.hello) dropGroundRing();
        // The last line is a chip now: the hints may have the bubble again.
        if (fx.step === STEP.free) session.hints?.setBlocked?.(false);
        L.open = ctx.rt.tut.open;
        ctx.rt.relead = false;
      }
    }
  }

  function updateFirst(dt) {
    if (ctx.rt.idle) return;
    const { session, tut, e, L } = ctx.rt;
    const child = session.cat.position;
    // Metres walked: a jump of more than a stride or two is not walking.
    const d = flat(child, ctx.rt.last);
    if (d < 1.5) ctx.rt.moved += d;
    ctx.rt.last.x = child.x; ctx.rt.last.z = child.z;
    e.tick(dt, child);
    if (ctx.rt.demoIn !== null) {
      ctx.rt.demoIn -= dt;
      if (ctx.rt.demoIn <= 0 || (e.leader.order === 'go' && e.leader.arrived)) {
        ctx.rt.demoIn = null;
        e.leader.sit();
        e.leader.pose('pounce', 0.9);
        session.fx?.burst(L.stray.group.position, 0xd8cdb8, 6);
      }
    }
    if (ctx.rt.freeIn !== null) {
      ctx.rt.freeIn -= dt;
      if (ctx.rt.freeIn <= 0) { ctx.rt.freeIn = null; e.release(); }
    }
    ctx.rt.accum += dt;
    if (ctx.rt.accum < FACTS_EVERY_S) return;
    const step = ctx.rt.accum;
    ctx.rt.accum = 0;
    const f = ctx.rt.facts;
    f.moved = ctx.rt.moved;
    f.active = (player.speed ?? 0) > 0.3;
    f.guideDist = flat(child, e.leader.pos);
    if (tut.open) {
      f.canFeed = !!canFeedStray(session, L.stray) || tut.did.fish;
      f.hasTreasure = treasureLeft(session);
    }
    applyFirst(tut.update(step, f));
    if (!ctx.rt) return;
    const at = tut.step;
    if (tut.open) {
      // Step 1: the walk circle is shown again if a first touch put it away.
      if (at === STEP.walk) {
        ctx.rt.restIn -= step;
        if (!f.active && ctx.rt.restIn <= 0) { ctx.rt.restIn = 2; touchUI?.restAgain?.(); }
      }
      // She never lets the child get lost: far off, she trots after and sits
      // a little way ahead (steps 2 to 4); in step 3 she stays in reach.
      const far = at === STEP.fish ? FEED_REACH_M : AWAY_M;
      if (at >= STEP.hello && at <= STEP.follow && f.guideDist > far && !e.coming && !e.leader.posing) {
        e.comeTo(child, { standoff: at === STEP.fish ? 1.4 : 3, speed: TROT_SPEED * 1.25 });
        if (at === STEP.follow) ctx.rt.relead = true;
      }
      // Step 4: back beside the child, she sets off for the treasure again.
      if (at === STEP.follow && ctx.rt.relead && !e.coming && f.guideDist < GUIDE_LEAD_NEAR_M + 0.6
          && (e.leader.order !== 'approach' || e.leader.arrived)) {
        ctx.rt.relead = false;
        startLead();
      }
      // Paw prints: to her (step 2), and to her as she leads (step 4).
      ctx.rt.trailIn -= step;
      if (ctx.rt.trailIn <= 0 && (at === STEP.hello || at === STEP.follow) && !promptOf(session)) {
        ctx.rt.trailIn = TRAIL_EVERY_S;
        layTrail(session, e.leader.pos, ctx.rt.wobble);
      }
    }
    paint();
    bubble.update();
  }

  return { begin: beginFirst, update: updateFirst, apply: applyFirst, dropGroundRing, promptOf };
}
