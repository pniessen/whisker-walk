// The deputy's three deeds (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.4), and the patrol her duty sends. Same shape as
// deeds.js: each deed is a small machine the controller (index.js) drives once a frame; update(dt, cat) says 'done' when it is over, and nothing
// can fail her (a stranger that is not chased only waits; a patrol that is not met only waits). No fight: the stranger runs at once. The camp's
// own warriors are put out of the way for the length of a deed that uses their places and put back on dispose (createCampHide). Lazy.
import { createActor, createCampHide } from '../placestory/longdry/actors.js';
import { RANK_SCALE } from '../clancast.js';
import { routePoint } from '../intruders.js';
import { stillMotion } from '../reducedmotion.js';
import { castMember, homeSpot, patrolStarts } from './anchors.js';
import { borderMarks, dutyMarks, strangerOf } from './borderspots.js';
import { packDeed } from './queendeeds.js';
import { borderPost, glint } from './meshes.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./deeds.js').Deed} Deed */
/** @typedef {import('./deeds.js').Tools} Tools */

export const MARK_R = 1.3; // metres: a border mark is made by walking up to it
export const CHASE_R = 3.2; // metres: the stranger runs when she comes this close
export const STRANGER_IN = 1.7, STRANGER_OUT = 4.4; // m/s, a slow walk in and a quick run out
export const BACK_R = 2.6; // metres: the patrol is met when it is back this close
export const WAIT_S = 4; // seconds the patrol looks round at its mark
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const bobOf = (/** @type {StoryHost} */ host) => (stillMotion(host.reducedMotion) ? 0 : 0.06); // how far a "mark me" sign rises and falls
/** @type {Deed} */
const NOTHING = Object.freeze({ update: () => 'done', target: () => null, dispose() {} });

/** @template {import("three").Object3D} T @param {StoryHost} host @param {T} o @param {Pt} p @param {number} [lift] @returns {T} */
function put(host, o, p, lift = 0) {
  o.position.set(p.x, host.ground.y(p.x, p.z) + lift, p.z);
  return host.add(o);
}

// ---- deed 1: mark the border -----------------------------------------------------------------------------------------------------------
// Three posts stand on the territory's border; walk up to each to leave her scent (a glow in her own colour). A gold arrow shows over a post
// that is inside the nose's reach.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function markDeed(host, place, tools) {
  const spots = borderMarks(place);
  if (spots.length < 3) return NOTHING;
  const posts = spots.map((at) => ({ at, mesh: put(host, borderPost(), at), g: put(host, glint(), at, 1.1), marked: false }));
  let clock = 0;
  const bob = bobOf(host);
  return {
    update(dt, cat) {
      clock += dt;
      for (const p of posts) {
        if (p.marked) continue;
        p.g.visible = dist(p.at, cat) < tools.reach();
        p.g.position.y = host.ground.y(p.at.x, p.at.z) + 1.1 + Math.sin(clock * 3 + p.at.x) * bob;
        if (dist(p.at, cat) >= MARK_R) continue;
        p.marked = true; p.g.visible = false; p.mesh.userData.mark(true);
        tools.chime(); tools.sparkle(p.at);
      }
      return posts.every((p) => p.marked) ? 'done' : null;
    },
    target: () => posts.filter((p) => !p.marked).sort((a, b) => a.at.x - b.at.x)[0]?.at ?? null,
    dispose() { for (const p of posts) { p.mesh.removeFromParent(); p.g.removeFromParent(); } },
  };
}

// ---- deed 2: lead a patrol -------------------------------------------------------------------------------------------------------------
// Two warriors (slots 4 and 5) fall in behind her; she leads them round the three marks, then back to the den's door.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function patrolDeed(host, place, tools) {
  const marks = borderMarks(place), door = homeSpot(place), starts = patrolStarts(place);
  return marks.length === 3 && door && starts.length === 2
    ? packDeed(host, place, tools, { slots: [4, 5], starts, legs: [...marks, door] })
    : NOTHING;
}

// ---- deed 3: see off a stranger --------------------------------------------------------------------------------------------------------
// A cat of the neighbour clan walks in from the edge on the shape of an intruder's route (src/intruders.js), and stands to look round. Run
// at it, and it bolts back out along the same route; the deed is over when it has crossed. No fight, and the clock's own intruders are untouched.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function strangerDeed(host, place, tools) {
  const s = strangerOf(place);
  if (!s) return NOTHING;
  const start = routePoint(s.route, 0);
  const who = createActor(host, { name: 'rq:stranger', coat: /** @type {never} */ (s.member.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[s.member.rank] ?? 0.85, x: start.x, z: start.z, yaw: 0, pose: 'cross' });
  let along = 0, over = 0;
  /** @type {'in' | 'out' | 'gone'} */ let stage = 'in';
  return {
    update(dt, cat) {
      who.animate(dt);
      const here = { x: who.group.position.x, z: who.group.position.z };
      if (stage === 'in') {
        along = Math.min(s.hold, along + STRANGER_IN * dt);
        who.walkTo(routePoint(s.route, along), STRANGER_IN + 0.8, dt);
        if (along >= s.hold) who.rest('cross');
        if (dist(here, cat) < CHASE_R) { stage = 'out'; tools.chime(); }
      } else if (stage === 'out') {
        along = Math.max(0, along - STRANGER_OUT * dt);
        who.walkTo(routePoint(s.route, along), STRANGER_OUT + 1.5, dt);
        if (along <= 0.2 && dist(here, start) < 1.2) { stage = 'gone'; tools.sparkle(start); who.group.visible = false; }
      } else {
        over += dt;
        if (over > 0.8) return 'done';
      }
      return null;
    },
    target: () => (stage === 'gone' ? null : { x: who.group.position.x, z: who.group.position.z }),
    dispose() { who.group.removeFromParent(); },
  };
}

// ---- her duty: send a patrol -----------------------------------------------------------------------------------------------------------
// Two border marks stand with a gold arrow over each. She walks to one; the two warriors set off there, look round a moment, and come back
// to her. Done when they are with her (the controller pays the finds).
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function sendDeed(host, place, tools) {
  const marks = dutyMarks(place), starts = patrolStarts(place);
  const members = [4, 5].map((slot) => castMember(place, slot));
  if (marks.length < 2 || starts.length < 2 || members.some((m) => !m)) return NOTHING;
  const camp = createCampHide(host.session, (c) => [4, 5].includes(/** @type {{ slot?: number }} */ (c).slot ?? -1));
  /** @type {ReturnType<typeof createActor>[]} */ let who = [];
  const posts = marks.map((at) => ({ at, mesh: put(host, borderPost('rq:dutypost'), at), g: put(host, glint(), at, 1.1) }));
  for (const p of posts) p.g.visible = true;
  /** @type {'choose' | 'out' | 'look' | 'back' | 'met'} */ let stage = 'choose';
  /** @type {Pt | null} */ let goal = null;
  let clock = 0, look = 0, met = 0;
  const bob = bobOf(host);
  return {
    update(dt, cat) {
      clock += dt;
      for (const p of posts) p.g.position.y = host.ground.y(p.at.x, p.at.z) + 1.1 + Math.sin(clock * 3 + p.at.x) * bob;
      if (stage === 'choose') {
        const p = posts.find((q) => dist(q.at, cat) < MARK_R + 0.4);
        if (!p) return null;
        goal = p.at; stage = 'out';
        p.mesh.userData.mark(true); tools.chime(); tools.sparkle(p.at);
        for (const q of posts) q.g.visible = false;
        camp.hide();
        who = [0, 1].map((i) => {
          const m = /** @type {NonNullable<ReturnType<typeof castMember>>} */ (members[i]);
          return createActor(host, { name: `rq:patrol${i}`, coat: /** @type {never} */ (m.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[m.rank] ?? 0.85, x: starts[i].x, z: starts[i].z, yaw: 0, pose: 'follow' });
        });
        return null;
      }
      for (const a of who) a.animate(dt);
      if (stage === 'out' && goal) {
        const to = goal;
        const there = who.map((a, i) => a.walkTo({ x: to.x + (i ? 0.7 : -0.7), z: to.z + 0.5 }, 2.6, dt));
        if (there.every(Boolean)) { stage = 'look'; look = 0; for (const a of who) a.rest('perch'); }
      } else if (stage === 'look') {
        look += dt;
        if (look > WAIT_S) { stage = 'back'; tools.chime(); for (const a of who) a.rest('follow'); }
      } else if (stage === 'back') {
        for (const a of who) if (dist(a.group.position, cat) > BACK_R) a.walkTo({ x: cat.x, z: cat.z }, 2.6, dt);
        if (who.every((a) => dist(a.group.position, cat) <= BACK_R)) { stage = 'met'; tools.sparkle(cat); tools.chime(); }
      } else {
        met += dt;
        if (met > 1.2) return 'done';
      }
      return null;
    },
    target: () => (stage === 'choose' ? posts[0].at : stage === 'back' ? { x: who[0].group.position.x, z: who[0].group.position.z } : null),
    dispose() { for (const a of who) a.group.removeFromParent(); for (const p of posts) { p.mesh.removeFromParent(); p.g.removeFromParent(); } camp.restore(); },
  };
}
