// =============================================================================
// ANDEAN TERRACES (slice 2): THE HERD CHAIN. Pure (no THREE, no clock, no random number). The family is a chain of five: the young llama is the lead (the job's lead mover moves it, jobs/movers.js leadMover),
// and each of the other four follows the one in front of it along the way that one walked: it takes the front one's footprints in turn (so a stair is walked as a stair and a wall is never cut), and stands
// still once it is within HERD.gap of it. So there is one lead step, the family arrives together, and nothing needs herd physics (design section 4). If the lead stops or waits, every follower comes up
// behind it and stops; if the cat comes back, they all come on. Nothing is ever faster than HERD.vMax.
// =============================================================================
import { HERD } from './terraceslifeplan.js';

/** @typedef {{ x: number, z: number, yaw: number, v: number, trail: { x: number, z: number }[], last: { x: number, z: number } }} Link */
const dist = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.hypot(ax - bx, az - bz);
const TRAIL_MAX = 60;

/** A chain with each llama at its place: `starts` is [{ x, z, yaw }] in order, the lead first. */
export function createChain(/** @type {readonly { x: number, z: number, yaw?: number }[]} */ starts) {
  return starts.map((s) => /** @type {Link} */ ({ x: s.x, z: s.z, yaw: s.yaw ?? 0, v: 0, trail: [], last: { x: s.x, z: s.z } }));
}

/** Puts the lead at (x, z) this frame (the job's lead mover has moved it): its speed and heading come from the move. */
export function moveLead(/** @type {Link[]} */ chain, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dt) {
  const l = chain[0], d = dist(l.x, l.z, x, z);
  l.v = dt > 0 ? d / dt : 0;
  if (d > 1e-4) l.yaw = Math.atan2(x - l.x, z - l.z);
  l.x = x; l.z = z;
}

/** One frame of the followers. The lead's footprints (and each follower's, for the one behind it) are kept every HERD.crumb metres. Returns the chain (the same array). */
export function stepChain(/** @type {Link[]} */ chain, /** @type {number} */ dt) {
  dt = Math.min(dt, 0.1);
  for (let i = 0; i < chain.length; i++) {
    const a = chain[i];
    if (dist(a.last.x, a.last.z, a.x, a.z) >= HERD.crumb) { a.trail.push({ x: a.x, z: a.z }); a.last = { x: a.x, z: a.z }; if (a.trail.length > TRAIL_MAX) a.trail.shift(); }
    if (i === 0) continue;
    const ahead = chain[i - 1];
    // reached footprints are done with; the front one's own place is the goal when it has left none
    while (ahead.trail.length > 0 && dist(a.x, a.z, ahead.trail[0].x, ahead.trail[0].z) < 0.3) ahead.trail.shift();
    const gap = dist(a.x, a.z, ahead.x, ahead.z);
    if (gap <= HERD.gap) { a.v = 0; continue; }
    const goal = ahead.trail[0] ?? ahead;
    const gd = dist(a.x, a.z, goal.x, goal.z);
    const v = Math.min(HERD.vMax, ahead.v * 1.25 + (gap - HERD.gap) * 1.5 + 0.2);
    const most = Math.min(v * dt, gap - HERD.gap, gd); // never closer than the gap, never past the footprint
    if (most <= 1e-6) { a.v = 0; continue; }
    const k = most / gd;
    a.yaw = Math.atan2(goal.x - a.x, goal.z - a.z);
    a.x += (goal.x - a.x) * k; a.z += (goal.z - a.z) * k;
    a.v = most / Math.max(dt, 1e-6);
  }
  return chain;
}
