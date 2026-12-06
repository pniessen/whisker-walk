// The guided first walk and the first camp walk, on a walk (design:
// .claude/plans/guided-first-walk-design.md, sections 3, 7 and 8).
//
// src/tutorial.js is the script (which step, what ends it, the nudges);
// src/leadwait.js is how a leading cat moves; src/ui/guidebubble.js is the
// bubble and the ring. This file joins them to a live walk: it reads what the
// child is doing, tells the script, moves the guide, lays the paw prints,
// gives the gift, and switches the things in the design's "switched off"
// table off and back on.
//
// Everything here is this device's own. Nothing is sent to a co-walker and
// nothing is read from one, and no number is taken from the walk's seeded
// streams: the paw prints wobble by a fixed pattern, the guide is moved by
// plain arithmetic. A walk in a room is never a guided first walk; a first
// camp walk in a room shows only the trail, the pill and the bubble.
//
// walk.js decides whether a walk has a lesson (lessonFor) and puts it on the
// session (session.lesson) before the first frame; main.js hands this module
// to game/tips.js as its `coach`, which begins it on the walk's first engage,
// updates it with real seconds while the walk is played (never while paused)
// and ends it with the walk.

import { createTutorial, guidedStart, STEP } from '../tutorial.js';
import { yawToward } from '../leadwait.js';
import { pointAlong } from '../pathfind.js';
import { line } from '../tutorialwords.js';
import { tvState } from '../tvseam.js';
import { bus } from '../events.js';
import { isWalkableAt } from '../player.js';
import { GUIDE_AHEAD_M, CAMP_AHEAD_M } from './guidewalkkit.js';
import { createFirstWalk } from './guidewalkfirst.js';
import { createCampWalk } from './guidewalkcamp.js';

export { GUIDE_AHEAD_M, CAMP_AHEAD_M, CAMP_GIFT, CAMP_CHIP_AFTER_S } from './guidewalkkit.js';


// The small picture beside each line (touch), and the key shapes (keyboard).
const PICS = Object.freeze({
  'guide.walk': '🐾', 'guide.go': '🐾', 'guide.hello': '😺', 'guide.hello-other': '😺', 'guide.fish': '🐟',
  'guide.follow': '🐾', 'guide.pick-up': '🧶', 'guide.pounce': '🐾', 'guide.done': '⭐', 'guide.home': '🏠',
  'camp.follow': '🏡', 'camp.trail': '🏡', 'camp.here': '🏡',
});
const KEYS = Object.freeze({
  'guide.walk': ['←', '↑', '↓', '→'], 'guide.hello': ['E'], 'guide.fish': ['E'], 'guide.pick-up': ['E'],
  'guide.pounce': ['Space'], 'guide.home': ['Esc'],
});

// Is a lesson's "switched off" table in force on this walk right now? (The
// guided first walk's steps 1 to 5.) Read by walk.js and interactions.js.
export const lessonOpen = (s) => s?.lesson?.open === true;

// ---------------------------------------------------------------------------
// Which lesson, if any, a walk about to start has.
//
//   first  the guided first walk: a solo walk on the street, for a save whose
//          tutorial.first is null (the whole walk) or 'part' (one more try,
//          from step 2). A walk picked up again carries its own step.
//   camp   the first walk on home land after the pick: once (tutorial.camp),
//          In a room it is the trail, the pill and
//          the bubble only.
// Pure over the save and the walk's facts.
// ---------------------------------------------------------------------------
export function lessonFor(state, { areaId, room = false, resume = null, hasCamp = false } = /** @type {any} */ ({})) {
  const t = state?.tutorial ?? {};
  if (!room && areaId === 'neighborhood') {
    if (resume) {
      const g = resume.guide;
      if (g && Number.isInteger(g.step) && g.step < STEP.off) return { kind: 'first', step: g.step, did: g.did ?? {}, name: g.name ?? null, gift: g.gift ?? 0, resumed: true };
    } else {
      const start = guidedStart(Object.hasOwn(t, 'first') ? t.first : 'old'); // null is a new save; no field at all is not
      if (start) return { kind: 'first', step: start.step, did: {}, name: start.step > STEP.walk ? t.guide ?? null : null, resumed: false };
    }
  }
  if (hasCamp && t.camp === false && !!state?.clanPick?.mine && areaId === state.clanPick.mine) {
    return { kind: 'camp', room: !!room, resumed: !!resume };
  }
  return null;
}

// The view heading (player.setViewYaw, cat.rotation.y) that looks from one
// spot toward another.
export function headingToward(from, to) {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

// Where the guide waits: GUIDE_AHEAD_M ahead of the start, the way the cat
// faces (into the area, -z), or the furthest spot short of that a cat can
// stand on.
export function guideSpot(areaData, ahead = GUIDE_AHEAD_M) {
  const s = areaData.spawn;
  for (let d = ahead; d >= 4; d -= 1) {
    if (isWalkableAt(areaData, s.x, s.z - d)) return { x: s.x, z: s.z - d };
  }
  return { x: s.x, z: s.z - 4 };
}

// A spot `dist` metres from (x, z) that a cat can stand on: the first of
// eight ways round, starting ahead (-z).
function spotNear(areaData, at, dist) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const p = { x: at.x - Math.sin(a) * dist, z: at.z - Math.cos(a) * dist };
    if (isWalkableAt(areaData, p.x, p.z)) return p;
  }
  return { x: at.x, z: at.z };
}

// Picks this walk's guide and stands her where she waits. `name` asks for the
// same cat as before (a walk picked up again, a second try); `near` stands
// her beside the child instead of ahead of the start. Moves one cat; draws
// nothing. null when the walk has no stray to be a guide.
export function placeGuide(strayCats, areaData, { name = null, near = null } = /** @type {any} */ ({})) {
  const named = typeof name === 'string' ? strayCats.strays.find((s) => s.name === name && !s.cross) : null;
  const stray = named ?? strayCats.pickGuide?.() ?? null;
  if (!stray) return null;
  const from = near ?? areaData.spawn;
  const spot = near ? spotNear(areaData, near, 2.5) : guideSpot(areaData);
  strayCats.standAt(stray, spot.x, spot.z, yawToward(spot.x, spot.z, from.x, from.z));
  return stray;
}

// The camp walk's waiting cat: one of the group's roaming cats (never one
// that keeps the camp), stood CAMP_AHEAD_M along the way to the camp.
export function placeCampGuide(clanCats, way, from) {
  const cat = clanCats?.list?.find((c) => !c.camp && !c.buddy) ?? null;
  if (!cat || !way || !way.length) return null;
  const spot = pointAlong(from, way, CAMP_AHEAD_M);
  if (!clanCats.standAt?.(cat, spot.x, spot.z, yawToward(spot.x, spot.z, from.x, from.z))) return null;
  return cat;
}


export function createGuideWalk({
  player, progression, settings, hud, audio, bubble, touchUI,
  getIsTouch = () => false,
  // interactions.js: can this stray be fed on this walk? (The colony's rules.)
  canFeedStray = () => true,
  // The pause card is rebuilt when the lesson's state changes under it.
  onLessonChange = () => {},
} = /** @type {any} */ ({})) {

  const reduced = (s) => !!s?.reducedMotion || settings?.get?.('reducedMotion') === true;
  // The live lesson's running state, shared with the first-walk and camp-walk modules.
  const ctx = /** @type {import('../types/guidewalk.js').GuideCtx} */ (/** @type {unknown} */ ({
    rt: /** @type {import('../types/guidewalk.js').GuideRt} */ (/** @type {unknown} */ (null)),
    player, progression, hud, audio, bubble, touchUI, canFeedStray, onLessonChange, reduced,
  }));

  // ---- the things switched off, and back on ---------------------------------
  function switchOff(session) {
    session.strayCats?.setCalm?.(true);
    session.hints?.setBlocked?.(true);
    hud.setToastCap?.(1);
  }
  // `hints` false keeps the hints held back a little longer: at the finish
  // they wait until the finish line and the way home have been read.
  function switchOn(session, /** @type {{ hints?: boolean }} */ { hints = true } = {}) {
    session.strayCats?.setCalm?.(false);
    if (hints) session.hints?.setBlocked?.(false);
    hud.setToastCap?.(null);
  }
  function showGoals(session) {
    const L = session.lesson;
    if (!L || !L.heldGoals || session.goals) return;
    session.goals = L.heldGoals;
    L.heldGoals = null;
    hud.setGoals(session.goals.goals);
  }

  function paint() {
    if (!ctx.rt) return;
    const touch = !!getIsTouch();
    if (ctx.rt.kind === 'first') {
      const v = ctx.rt.tut.view({ prompt: first.promptOf(ctx.rt.session) });
      bubble.guide(v ? {
        text: line(v.id, { touch, name: ctx.rt.name, glyph: true }),
        more: v.more ? line(v.more, { touch }) : null,
        pic: PICS[v.id] ?? '🐾',
        keys: touch || tvState.input === 'pad' ? null : KEYS[v.id] ?? null,
        chip: v.chip, ring: v.ring, grow: v.grow, thumb: v.thumb,
      } : null);
    } else {
      const id = ctx.rt.arrived ? 'camp.here' : ctx.rt.name ? 'camp.follow' : 'camp.trail';
      bubble.guide(ctx.rt.done ? null : {
        text: line(id, { touch, name: ctx.rt.name ?? '', glyph: true }), pic: PICS[id], more: null, keys: null,
        chip: ctx.rt.chip && !ctx.rt.arrived ? 'paw' : null, ring: null, grow: false, thumb: null,
      });
    }
  }

  ctx.paint = paint;
  ctx.switchOff = switchOff;
  ctx.switchOn = switchOn;
  ctx.showGoals = showGoals;
  const first = createFirstWalk(ctx);
  const camp = createCampWalk(ctx);

  // What the child just did, from interactions.js.
  bus.on('guide:did', (ev) => {
    if (!ctx.rt || ctx.rt.kind !== 'first' || !ev || typeof ev.what !== 'string') return;
    const guide = !!ev.stray && ev.stray === ctx.rt.L.stray;
    first.apply(ctx.rt.tut.note(ev.what, { guide }));
    paint();
  });

  return {
    // The walk's first engage.
    begin(session) {
      ctx.rt = /** @type {typeof ctx.rt} */ (/** @type {unknown} */ (null));
      bubble.guide(null);
      const L = session?.lesson;
      if (!L) return;
      if (L.kind === 'first' && L.stray && L.tutorial && !L.tutorial.skipped) first.begin(session);
      else if (L.kind === 'camp' && !L.finished && !session.job) camp.begin(session); // (a co-walk with a place job: the camp walk waits for the next walk)
    },
    // Once a frame while the walk is played, with real seconds.
    update(session, dt) {
      if (!ctx.rt || ctx.rt.session !== session) return;
      if (ctx.rt.kind === 'first') first.update(dt);
      else camp.update(dt);
    },
    // "Skip the lesson" on the pause card: one tap, nothing asked. The walk
    // becomes an ordinary walk and the three goals appear.
    skip(session) {
      const L = session?.lesson;
      if (!L || L.finished || L.skipped) return false;
      L.skipped = true;
      if (L.kind === 'first') {
        L.tutorial.skip();
        L.open = false;
        progression.setTutorialFirst('skipped');
        if (ctx.rt && ctx.rt.session === session) {
          switchOn(session);
          first.dropGroundRing();
          ctx.rt.e.release();
        }
        hud.setLesson?.(false);
        showGoals(session);
      } else if (ctx.rt && ctx.rt.session === session) {
        camp.end(session, { arrived: false });
      } else {
        progression.setTutorialCamp?.();
        showGoals(session);
      }
      ctx.rt = /** @type {typeof ctx.rt} */ (/** @type {unknown} */ (null));
      bubble.guide(null);
      onLessonChange(session);
      return true;
    },
    end() {
      if (ctx.rt) {
        hud.setToastCap?.(null);
        if (ctx.rt.objective) hud.setObjective(null);
      }
      ctx.rt = /** @type {typeof ctx.rt} */ (/** @type {unknown} */ (null));
      bubble.clear();
    },
  };
}

// The lesson a walk carries on its session, built by walk.js once the cats
// exist. null when the walk turns out to have nobody to lead (no stray).
export function buildFirstLesson(plan, { strayCats, areaData, goals, resume, pace = 0 }) {
  const stray = placeGuide(strayCats, areaData, {
    name: plan.name,
    near: plan.resumed && resume ? { x: resume.x, z: resume.z } : null,
  });
  if (!stray) return null;
  // A walk picked up again after the hello: she has been greeted on this walk
  // already, so the yellow button goes straight on to the fish.
  if (plan.resumed && plan.did?.hello) stray.greeted = true;
  return {
    kind: 'first', stray, pace, open: plan.step <= STEP.pounce, resumed: !!plan.resumed,
    // Picked up again after its finish: straight to the small last line.
    tutorial: createTutorial({ step: plan.step >= STEP.finish ? STEP.free : plan.step, did: plan.did }),
    heldGoals: goals, finished: plan.step >= STEP.finish, skipped: false, gift: plan.gift ?? 0,
  };
}
