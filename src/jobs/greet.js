// PLACE JOBS: A JOB'S CHARACTER MET OUT OF ORDER ALWAYS ANSWERS (lazy jobs chunk). She walks (or climbs) up to Old Salty before there is anything to bring him: he
// turns to her, calls, then looks to what is wanted first, and that gets the job's own help (the Pillar, the paw trail). Every place job, no recipe lines.
// Not answering: the one the step is about (near its goal), a watcher (coming close is being seen), a creature, whoever is being followed, and the one who is given
// what she finds (the search step has its own answer).
import { RING_NEAR } from '../cuemarks.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {import('../types/jobs.js').PlacedActor} Actor */
/** @typedef {import('../types/jobs.js').StepHandle} StepHandle */

export const MEET = Object.freeze({ near: 3.2, up: 2.5, after: 1.5, call: 0.6, point: 2.4, end: 5, again: 8 }); // metres, then seconds

/**
 * -> update(dt, handle, goal, secs): each frame of an open step. `goal` is what is wanted now, `secs` how long the step has been open.
 * @param {{ session: { cat: { position: Pt }, notice?: unknown }, cues: { play(name: 'call', at: Pt, o: { loop: boolean }): unknown }, now: () => number, point: () => void }} deps
 */
export function createGreeter({ session, cues, now, point }) {
  /** @type {Set<Actor>} */ const beside = new Set(); // already answered while she stayed
  /** @type {WeakMap<Actor, number>} */ const lastAt = new WeakMap();
  /** @type {{ a: Actor, h: StepHandle, t: number, pacing: StepHandle['pacers'], looking: boolean } | null} */ let turn = null;

  function answering(/** @type {number} */ dt, /** @type {Pt} */ goal) {
    const m = /** @type {NonNullable<typeof turn>} */ (turn), was = m.t, cat = session.cat.position;
    m.t += dt;
    const passed = (/** @type {number} */ s) => was < s && m.t >= s;
    if (passed(MEET.call)) { m.a.call?.(); cues.play('call', /** @type {Pt} */ (m.a.group?.position), { loop: false }); }
    if (passed(MEET.point)) {
      const to = { x: goal.x, y: goal.y ?? 0.4, z: goal.z };
      m.a.faceTo?.(to); m.a.lookAt?.(to);
      session.notice = { at: to, until: now() + MEET.end - MEET.point, kind: 'perk' };
      point();
    }
    if (m.t >= MEET.end) {
      m.a.lookAt?.(null);
      m.h.pacers.push(...m.pacing);
      for (const p of m.pacing) p.a.walkTo?.(p.pts[p.i], 1);
      if (m.looking) m.h.lookers.push(m.a);
      turn = null;
    } else if (m.t < MEET.point) m.a.lookAt?.(cat);
  }

  function meets(/** @type {Actor} */ a, /** @type {Pt} */ goal, /** @type {Pt | undefined} */ where) {
    const p = a.group?.position, cat = session.cat.position;
    if (!p || a.group?.visible === false || a.type || Math.hypot(p.x - cat.x, p.z - cat.z) > MEET.near || Math.abs(p.y - (cat.y ?? 0)) > MEET.up) return false;
    return Math.hypot(p.x - goal.x, p.z - goal.z) > RING_NEAR && !(where && Math.hypot(p.x - where.x, p.z - where.z) <= RING_NEAR); // (nor the one the step ends at)
  }
  /** @type {WeakMap<Actor, { x: number, z: number }>} */ const stood = new WeakMap();
  // On their way somewhere (an act of the story under way): left alone until they have arrived. A pacer only walks to and fro, so that one does answer.
  function walking(/** @type {Actor} */ a, /** @type {StepHandle} */ h) {
    const p = a.group?.position, was = stood.get(a);
    if (!p) return false;
    stood.set(a, { x: p.x, z: p.z });
    return !!was && Math.hypot(p.x - was.x, p.z - was.z) > 1e-3 && !h.pacers.some((x) => x.a === a);
  }

  return (/** @type {number} */ dt, /** @type {StepHandle | null} */ handle, /** @type {Pt | null} */ goal, /** @type {number} */ secs) => {
    if (!handle || !goal) { turn = null; return; }
    if (turn && turn.h !== handle) { turn.a.lookAt?.(null); turn = null; } // the step moved on: its own acts take over
    if (turn) answering(dt, goal);
    const step = /** @type {{ where?: Pt, watcher?: { actor?: { who?: string } }, give?: { who?: string } }} */ (/** @type {unknown} */ (handle.step)), skip = [step.watcher?.actor?.who, step.give?.who];
    for (const [who, a] of handle.actors) {
      const going = walking(a, handle);
      if (!meets(a, goal, step.where) || skip.includes(who) || a === handle.moverActor) { beside.delete(a); continue; }
      if (turn || going ||secs < MEET.after || beside.has(a) || now() - (lastAt.get(a) ?? -Infinity) < MEET.again) continue;
      beside.add(a); lastAt.set(a, now());
      const pacing = handle.pacers.filter((x) => x.a === a), looking = handle.lookers.includes(a);
      handle.pacers = handle.pacers.filter((x) => x.a !== a);
      handle.lookers = handle.lookers.filter((x) => x !== a);
      if (pacing.length && a.group) a.walkTo?.({ x: a.group.position.x, y: a.group.position.y, z: a.group.position.z }, 1);
      a.faceTo?.(session.cat.position);
      turn = { a, h: handle, t: 0, pacing, looking };
    }
  };
}
