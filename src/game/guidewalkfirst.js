// The guided first walk, on a walk.
// (Split out of guidewalk.js; behaviour unchanged.)

import { STEP, AWAY_M } from '../tutorial.js';
import { WALK_SPEED, TROT_SPEED } from '../leadwait.js';
import { isWalkableAt } from '../player.js';
import { line } from '../tutorialwords.js';
import { tvState } from '../tvseam.js';
import { track } from '../diagnostics.js';
import { showGuide, guideInView, TURN_GAP_S, TURNS_MAX, OUT_TURN_S } from './guideview.js';
import {
  FACTS_EVERY_S, FEED_REACH_M, GUIDE_LEAD_AHEAD_M, GUIDE_LEAD_NEAR_M, DEMO_CLEAR_M, TRAIL_EVERY_S,
  flat, leadSpeed, wobbler, cues, escort, layTrail as layTrailAt,
} from './guidewalkkit.js';

const HALFBACK_M = 4.5; // the nudge: she walks back to this far from the child, and looks at her

// The small picture beside each line (touch), and the key shapes (keyboard).
const PICS = Object.freeze({
  'guide.walk': '🐾', 'guide.go': '🐾', 'guide.hello': '😺', 'guide.hello-other': '😺', 'guide.fish': '🐟',
  'guide.follow': '🐾', 'guide.pick-up': '🧶', 'guide.pounce': '🐾', 'guide.done': '⭐', 'guide.home': '🏠',
});
const KEYS = Object.freeze({
  'guide.walk': ['←', '↑', '↓', '→'], 'guide.hello': ['E'], 'guide.fish': ['E'], 'guide.pick-up': ['E'],
  'guide.pounce': ['Space'], 'guide.home': ['Esc'],
});

// `reduced(session)` is the reduced-motion test; `switchOff`, `switchOn` and `showGoals` are guidewalk.js's.
/** @param {ReturnType<typeof import('../player.js').createPlayer>} player @param {ReturnType<typeof import('../progression.js').createProgression>} progression @param {ReturnType<typeof import('../ui/hud.js').createHud>} hud @param {ReturnType<typeof import('../audio.js').createAudio>} audio @param {ReturnType<typeof import('../ui/guidebubble.js').createGuideBubble>} bubble @param {ReturnType<typeof import('../ui/touchui.js').createTouchUI> | null | undefined} touchUI @param {() => boolean} getIsTouch @param {(session: import('../types/guidewalk.js').GuideSession, stray: import('../types/guidewalk.js').GuideLesson['stray']) => unknown} canFeedStray @param {(session: import('../types/guidewalk.js').GuideSession) => void} onLessonChange @param {(session: import('../types/guidewalk.js').GuideSession) => boolean} reduced @param {(session: import('../types/guidewalk.js').GuideSession) => void} switchOff @param {(session: import('../types/guidewalk.js').GuideSession, opts?: { hints?: boolean }) => void} switchOn @param {(session: import('../types/guidewalk.js').GuideSession) => void} showGoals @param {import('three').Camera} camera */
export function createFirstWalk(player, progression, hud, audio, bubble, touchUI, getIsTouch, canFeedStray, onLessonChange, reduced, switchOff, switchOn, showGoals, camera) {
  let rt = /** @type {import('../types/guidewalk.js').GuideRt} */ (/** @type {unknown} */ (null)); // the live lesson's running state
  const layTrail = (/** @type {import('../types/guidewalk.js').GuideSession} */ session, /** @type {import('../types/guidewalk.js').GuideXY} */ to, /** @type {() => number} */ wobble) => layTrailAt(session, to, wobble, reduced(session));

  function paint() {
    if (!rt) return;
    const touch = !!getIsTouch();
    const v = rt.tut.view({ prompt: promptOf(rt.session) });
    bubble.guide(v ? {
      text: line(v.id, { touch, name: rt.name, glyph: true }),
      more: v.more ? line(v.more, { touch }) : null,
      pic: PICS[/** @type {keyof typeof PICS} */ (v.id)] ?? '🐾',
      keys: touch || tvState.input === 'pad' ? null : KEYS[/** @type {keyof typeof KEYS} */ (v.id)] ?? null,
      chip: v.chip, ring: v.ring, grow: v.grow, thumb: v.thumb,
    } : null);
  }

  // What the child just did, from interactions.js.
  function note(/** @type {{ what?: unknown, stray?: unknown }} */ ev) {
    if (!rt || !ev || typeof ev.what !== 'string') return;
    const guide = !!ev.stray && ev.stray === rt.L.stray;
    applyFirst(rt.tut.note(ev.what, { guide }));
    paint();
  }

  function beginFirst(/** @type {import('../types/guidewalk.js').GuideSession} */ session) {
    const L = /** @type {import('../types/guidewalk.js').GuideLesson} */ (session.lesson);
    const stray = L.stray;
    const name = stray.name;
    const wobble = wobbler();
    if (L.finished) {
      // A walk picked up again after its finish: only the small last line.
      rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({ kind: 'first', session, L, name, tut: L.tutorial, idle: true });
      session.hints?.setBlocked?.(false);
      showGoals(session);
      paint();
      return;
    }
    const walkable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(session.areaData, x, z);
    const e = escort(session, /** @type {import('../types/gamefights.js').EscortOwner} */ (session.strayCats), stray, walkable);
    e.leader.sit();
    rt = /** @type {import('../types/guidewalk.js').GuideRt} */ ({
      kind: 'first', session, L, e, name, wobble,
      tut: L.tutorial,
      last: { x: session.cat.position.x, z: session.cat.position.z },
      moved: L.tutorial.step > STEP.walk ? 99 : 0,
      accum: FACTS_EVERY_S, trailIn: 0, restIn: 2,
      turns: 0, stillS: 0, outS: 0, turnGap: 0, slow: false, target: null, ring: null, freeIn: null, demoIn: null,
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
    // She meows once: here I am.
    audio.trill?.(0.7, 1.35);
    paint();
  }

  function dropGroundRing() {
    if (!rt?.ring) return;
    rt.ring.parent?.remove(rt.ring);
    rt.ring.geometry.dispose();
    rt.ring.material.dispose();
    rt.ring = null;
  }

  // The treasure she leads to: the nearest one still on the ground.
  function pickTreasure(/** @type {import('../types/guidewalk.js').GuideSession} */ session, /** @type {import('../types/guidewalk.js').GuideXY} */ from) {
    let best = /** @type {NonNullable<import('../types/guidewalk.js').GuideSession['areaData']['collectibles']>[number] | null} */ (null);
    let bestD = Infinity;
    for (const c of session.areaData.collectibles ?? []) {
      if (!session.collectibleMeshes.has(c.id) || (c.y ?? 0) > 0.5) continue;
      const d = flat(from, c);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  const treasureLeft = (/** @type {import('../types/guidewalk.js').GuideSession} */ session) => session.walk.carried < session.walk.carryCap && !!pickTreasure(session, session.cat.position);

  function startLead() {
    const { session, e } = rt;
    if (rt.atTreasure) return; // she is at the treasure already: she stays
    rt.target = pickTreasure(session, e.leader.pos);
    if (!rt.target) return;
    // She stops every few metres and looks back (closer than a leader's usual
    // gap: on a phone a cat six metres off to one side is out of the picture).
    e.leadTo(rt.target, { speed: rt.slow ? WALK_SPEED : leadSpeed(rt.L), standoff: 1.1, ahead: GUIDE_LEAD_AHEAD_M, near: GUIDE_LEAD_NEAR_M });
  }

  function promptOf(/** @type {import('../types/guidewalk.js').GuideSession} */ session) {
    const p = session.prompt;
    if (!p) return null;
    if (p.kind === 'stray' && p.data === rt.L.stray) return 'hello';
    if (p.kind === 'stray-feed' && p.data === rt.L.stray) return 'fish';
    if (p.kind === 'collect' && session.walk.carried < session.walk.carryCap) return 'pickup';
    return null;
  }

  function finishFirst() {
    const { session, L, e } = rt;
    L.open = false;
    L.finished = true;
    switchOn(session, { hints: false });
    dropGroundRing();
    progression.setTutorialFirst('done');
    const gift = progression.giveTutorialGift?.() ?? 0;
    L.gift = gift;
    // She jumps for joy; leaves burst; the new-skill tune.
    e.coming = false;
    rt.demoIn = null;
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
    rt.freeIn = 5; // then she wanders like any friendly stray
    onLessonChange(session);
  }

  function applyFirst(/** @type {import('../types/gamefights.js').TutorialFx[]} */ effects) {
    const { session, e, L } = rt;
    const child = session.cat.position;
    for (const fx of effects) {
      // Sitting by the treasure she stays; the nudge only turns the view to her again.
      if (rt.atTreasure && (fx.t === 'halfback' || fx.t === 'back')) rt.turns = 0;
      else if (fx.t === 'meow') {
        audio.trill?.(0.7, 1.35);
      } else if (fx.t === 'steps') {
        // (Already on her way to the child: she just keeps coming.)
        if (!e.coming) e.leader.steps(fx.n);
      } else if (fx.t === 'come') {
        e.comeTo(child, { standoff: 1.4 });
      } else if (fx.t === 'rub') {
        e.comeTo(child, { standoff: 0.8 });
      } else if (fx.t === 'trail') {
        rt.trailIn = 0;
      } else if (fx.t === 'lead') {
        rt.slow = false;
        startLead();
        // (The view never turns by itself: turned to her unless she is in the picture. Not on a walk picked up again. Looked at again below, once she has trotted off to one side.)
        rt.turns = L.resumed ? TURNS_MAX : 0; rt.stillS = 0; rt.outS = 0; rt.turnGap = 0; rt.restIn = 0;
        if (!L.resumed && showGuide(camera, player, child, e.leader.pos)) { rt.turns = 1; rt.turnGap = TURN_GAP_S; }
      } else if (fx.t === 'halfback') {
        rt.turns = 0; // the nudge: she walks back to within sight, and the view turns to her again
        e.coming = false;
        e.leader.approach({ standoff: HALFBACK_M, speed: TROT_SPEED }); // back to within sight, not up to the child
        rt.relead = true;
      } else if (fx.t === 'back') {
        rt.turns = 0;
        e.comeTo(child, { standoff: 1.6, speed: TROT_SPEED });
        rt.slow = true;
        rt.relead = true;
      } else if (fx.t === 'demo') {
        // She pounces on the spot, a clear step away from the child's cat.
        e.coming = false;
        const gap = flat(e.leader.pos, child);
        if (gap < DEMO_CLEAR_M) {
          const ux = gap > 0.05 ? (e.leader.pos.x - child.x) / gap : 1;
          const uz = gap > 0.05 ? (e.leader.pos.z - child.z) / gap : 0;
          e.leader.goTo({ x: child.x + ux * DEMO_CLEAR_M, z: child.z + uz * DEMO_CLEAR_M }, { speed: TROT_SPEED });
          rt.demoIn = 1.2;
        } else {
          e.leader.sit();
          rt.demoIn = 0;
        }
      } else if (fx.t === 'finish') {
        finishFirst();
      } else if (fx.t === 'step') {
        track('first-walk', { step: fx.step });
        if (/** @type {number} */ (fx.step) > STEP.hello) dropGroundRing();
        // The last line is a chip now: the hints may have the bubble again.
        if (fx.step === STEP.free) session.hints?.setBlocked?.(false);
        L.open = rt.tut.open;
        rt.relead = false;
      }
    }
  }

  function updateFirst(/** @type {number} */ dt) {
    if (rt.idle) return;
    const { session, tut, e, L } = rt;
    const child = session.cat.position;
    // Metres walked: a jump of more than a stride or two is not walking.
    const d = flat(child, rt.last);
    if (d < 1.5) rt.moved += d;
    rt.last.x = child.x; rt.last.z = child.z;
    e.tick(dt, child);
    cues.treasureCue?.(rt, child);
    // The ring under her (steps 1 and 2), once the lazy cues have loaded.
    if (!rt.ring && tut.open && tut.step <= STEP.hello && cues.groundRing) { rt.ring = cues.groundRing(); L.stray.group.add(rt.ring); }
    if (rt.demoIn !== null) {
      rt.demoIn -= dt;
      if (rt.demoIn <= 0 || (e.leader.order === 'go' && e.leader.arrived)) {
        rt.demoIn = null;
        e.leader.sit();
        e.leader.pose('pounce', 0.9);
        session.fx?.burst(L.stray.group.position, 0xd8cdb8, 6);
      }
    }
    if (rt.freeIn !== null) {
      rt.freeIn -= dt;
      if (rt.freeIn <= 0) { rt.freeIn = null; e.release(); }
    }
    rt.accum += dt;
    if (rt.accum < FACTS_EVERY_S) return;
    const step = rt.accum;
    rt.accum = 0;
    const f = rt.facts;
    f.moved = rt.moved;
    f.active = (player.speed ?? 0) > 0.3;
    f.guideDist = flat(child, e.leader.pos);
    if (tut.open) {
      f.canFeed = !!canFeedStray(session, L.stray) || tut.did.fish;
      f.hasTreasure = treasureLeft(session);
    }
    applyFirst(tut.update(step, f));
    if (!rt) return;
    const at = tut.step;
    hud.setToastHold?.(tut.open && at === STEP.follow); // step 4: toasts wait in the queue, nothing over the line; shown when it ends
    if (tut.open && at === STEP.follow) {
      // She stands still and the guide is out of the picture (she trotted off to one side): the view turns to her, a few times at most.
      rt.stillS = f.active ? 0 : rt.stillS + step;
      rt.outS = guideInView(camera, e.leader.pos) ? 0 : rt.outS + step; // how long she has been out of the picture
      rt.turnGap = Math.max(0, rt.turnGap - step);
      if ((rt.stillS >= 1 || rt.outS >= OUT_TURN_S) && rt.turnGap <= 0 && rt.turns < TURNS_MAX && showGuide(camera, player, child, e.leader.pos)) { rt.turns += 1; rt.turnGap = TURN_GAP_S; }
    }
    if (tut.open) {
      // Steps 1 and 4: the walk circle is shown again if a first touch put it away. Step 4 also holds the toasts: nothing over the line.
      if (at === STEP.walk || at === STEP.follow) {
        rt.restIn -= step;
        if (!f.active && rt.restIn <= 0) { rt.restIn = 2; touchUI?.restAgain?.(); }
      }
      // She never lets the child get lost: far off, she trots after and sits
      // a little way ahead (steps 2 to 4); in step 3 she stays in reach.
      const far = at === STEP.fish ? FEED_REACH_M : AWAY_M;
      if (at >= STEP.hello && at <= STEP.follow && f.guideDist > far && !e.coming && !e.leader.posing && !rt.atTreasure) {
        e.comeTo(child, { standoff: at === STEP.fish ? 1.4 : 3, speed: TROT_SPEED * 1.25 });
        if (at === STEP.follow) rt.relead = true;
      }
      // Step 4: back beside the child, she sets off for the treasure again.
      if (at === STEP.follow && rt.relead && !e.coming && f.guideDist < GUIDE_LEAD_NEAR_M + 0.6
          && (e.leader.order !== 'approach' || e.leader.arrived)) {
        rt.relead = false;
        startLead();
      }
      // Paw prints: to her (step 2), and to her as she leads (step 4).
      rt.trailIn -= step;
      if (rt.trailIn <= 0 && (at === STEP.hello || at === STEP.follow) && !promptOf(session)) {
        rt.trailIn = TRAIL_EVERY_S;
        layTrail(session, e.leader.pos, rt.wobble);
      }
    }
    paint();
    bubble.update();
  }

  return {
    get rt() { return rt; },
    clear() { rt = /** @type {typeof rt} */ (/** @type {unknown} */ (null)); },
    begin: beginFirst, update: updateFirst, note, dropGroundRing,
  };
}
