// Shared parts of the guided first walk and the first camp walk: the numbers,
// a leading cat's escort, the paw prints, the ring under the guide.
// (Split out of guidewalk.js; behaviour unchanged.)

import { createLeader, WALK_SPEED, TROT_SPEED } from '../leadwait.js';
import { findPath } from '../pathfind.js';

export const GUIDE_AHEAD_M = 9;       // the guide waits this far ahead of the start
export const CAMP_AHEAD_M = 8;        // the camp walk's cat waits this far along the way
export const CAMP_GIFT = 10;          // points on reaching the camp
export const CAMP_CHIP_AFTER_S = 120; // the camp bubble shrinks, and the goals come anyway
export const CAMP_HERE_S = 9;                // the arrival line stays this long
export const CAMP_FETCH_M = 3.5;             // the cat is at the camp and the child this far off...
export const CAMP_FETCH_S = 6;               // ...for this long: it goes back for the child
export const TRAIL_EVERY_S = 2.5;            // paw prints are laid again this often
export const TRAIL_AHEAD_M = 7;              // and reach this far ahead of the cat
export const REPLAN_S = 1.5;                 // a cat coming after the child looks again this often
export const FACTS_EVERY_S = 0.2;
export const FEED_REACH_M = 2.2;             // step 3: further than this, she comes over
export const GUIDE_LEAD_AHEAD_M = 4.2;       // step 4: she stops this far ahead of the child
export const GUIDE_LEAD_NEAR_M = 2.6;        // and sets off again once the child is this near
export const DEMO_CLEAR_M = 1.7;             // her pounce is shown this far from the child's cat
export const TRAIL_COLOR = 0xf2e04e;         // the paw prints the buried-treasure sniff draws

// A leading cat trots a little faster than the child's cat walks (its pace is
// its breed's), so it stays ahead to be followed; it still stops and waits.
export const leadSpeed = (/** @type {{ pace?: number }} */ L) => Math.max(TROT_SPEED, (Number.isFinite(L?.pace) ? /** @type {number} */ (L.pace) : 0) * 1.15);

// How the camp walk's cat leads: to a few steps inside the camp's circle,
// stopping every few metres like the guide, so the straight line to it is
// (nearly always) the way it went.
export const campLead = (/** @type {import('../types/guidewalk.js').GuideLesson} */ L) => ({
  speed: leadSpeed(L), standoff: Math.max(2, (L.camp.r ?? 6) - 2.5), ahead: GUIDE_LEAD_AHEAD_M, near: GUIDE_LEAD_NEAR_M,
});

// A fixed wobble for the paw prints, so laying them takes nothing from the
// walk's stream (scent.js standSniff's pattern).
export function wobbler() {
  let i = 0;
  return () => {
    i += 1;
    const v = Math.sin(i * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
}

// The world cues (guidecues.js) are a lazy module, loaded as a guided walk begins; `cues` is empty until then.
export const cues = /** @type {Partial<typeof import('./guidecues.js')>} */ ({});
export const loadCues = () => import('./guidecues.js').then((m) => Object.assign(cues, m));

export const flat = (/** @type {import('../types/guidewalk.js').GuideXY} */ a, /** @type {import('../types/guidewalk.js').GuideXY} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- a leading cat on this walk -------------------------------------------
// `cats` is strayCats or clanCats (both have setLead); `cat` one of theirs.
/** @param {import('../types/guidewalk.js').GuideSession} session @param {import('../types/gamefights.js').EscortOwner} cats @param {import('../types/gamefights.js').EscortCat} cat @param {(x: number, z: number) => boolean} walkable */
export function escort(session, cats, cat, walkable) {
  const p = cat.group.position;
  // The leader checks each stride against the ground its owner allows
  // (`hold` arrives with the first frame the owner moves it).
  let hold = /** @type {((...args: unknown[]) => void) | null} */ (null);
  const leader = createLeader({
    x: p.x, z: p.z, yaw: cat.group.rotation.y,
    fix: (/** @type {import('../types/guidewalk.js').GuideXY} */ pos, /** @type {number} */ px, /** @type {number} */ pz) => { if (hold) hold(cat, pos, px, pz); },
  });
  const area = session.areaData;
  const ground = session.ground;
  const canStep = ground && !ground.flat && typeof ground.canStep === 'function'
    ? (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => ground.canStep(ax, az, bx, bz) : null;
  const memo = {};
  const way = (/** @type {import('../types/guidewalk.js').GuideXY} */ from, /** @type {import('../types/guidewalk.js').GuideXY} */ to) => findPath(walkable, area.bounds, from, to, { canStep, memo }) ?? [{ x: to.x, z: to.z }];
  cats.setLead(cat, (/** @type {import('../types/gamefights.js').EscortCat} */ c, /** @type {number} */ dt, /** @type {import('../types/guidewalk.js').GuideXY | undefined} */ catPos, /** @type {(...args: unknown[]) => void} */ holdFn) => {
    hold = holdFn;
    const r = leader.step(dt, catPos);
    c.group.position.x = leader.pos.x;
    c.group.position.z = leader.pos.z;
    c.group.rotation.y = leader.yaw;
    return r;
  });
  const e = {
    cat, leader, way,
    coming: /** @type {false | { standoff: number, speed: number }} */ (false),   // walking to the child
    replan: 0,
    // Walk to the child and sit `standoff` metres off, round whatever is in
    // the way; looked at again every REPLAN_S while the child moves.
    comeTo(/** @type {import('../types/guidewalk.js').GuideXY} */ child, { standoff = 1.5, speed = WALK_SPEED } = /** @type {{ standoff?: number, speed?: number }} */ ({})) {
      e.coming = { standoff, speed };
      e.replan = REPLAN_S;
      leader.goTo(way(leader.pos, child), { standoff, speed });
    },
    tick(/** @type {number} */ dt, /** @type {import('../types/guidewalk.js').GuideXY} */ child) {
      if (!e.coming) return;
      if (flat(leader.pos, child) <= e.coming.standoff + 0.4) { e.coming = false; leader.sit(); return; }
      e.replan -= dt;
      if (e.replan <= 0 || leader.arrived) {
        e.replan = REPLAN_S;
        leader.goTo(way(leader.pos, child), e.coming);
      }
    },
    leadTo(/** @type {import('../types/guidewalk.js').GuideXY} */ dest, opts = {}) {
      e.coming = false;
      leader.lead(way(leader.pos, dest), opts);
    },
    release() {
      cats.setLead(cat, null);
    },
  };
  return e;
}

// ---- paw prints -----------------------------------------------------------
/** @param {{ cat: { position: import('../types/guidewalk.js').GuideXY }, scent?: import('../types/guidewalk.js').GuideSession['scent'] }} session @param {import('../types/guidewalk.js').GuideXY | null | undefined} to @param {() => number} wobble @param {boolean} isReduced */
export function layTrail(session, to, wobble, isReduced) {
  const cat = session.cat.position;
  if (!to || flat(cat, to) < 1.2) return;
  session.scent?.trailTo?.(cat, to, {
    maxDist: TRAIL_AHEAD_M, steps: isReduced ? 3 : 6, life: 4, peak: 0.8, color: TRAIL_COLOR, rand: wobble,
  });
}
