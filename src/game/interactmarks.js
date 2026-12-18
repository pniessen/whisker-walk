// Scratch marks and border scent marks, lifted out of createInteractions: which post the cat can scratch, which
// rival decal it can scent over, and leaving the mark. Marks pay nothing, record no feat and never go on a wire.
// One factory over the progression and hud; nothing here assigns an outer binding.

import { FLAT_GROUND } from '../ground.js';
import { propsFor } from '../propsets.js';
import { markKey, borderMarkId } from '../marks.js';
import { phrase } from '../clanphrases.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
/** @typedef {Pick<Parameters<import('../types/gameplay.js').Progression['addMark']>[1], 'kind' | 'id' | 'x' | 'z'>} NewMark */

// v21 3b Task 11: how close the cat must be to a post, trunk or bollard to
// scratch its mark into it (test/propsets.test.js places every markable's
// standing spot inside this).
const MARK_REACH = 1.2;
// v21 3b Task 12: how close the cat must be to one of a rival's border decals
// to scent over it.
const BORDER_MARK_REACH = 1.0;

/** @param {{ progression: import('../types/gameplay.js').Progression, hud: import('../types/gameplay.js').Hud }} deps */
export function createInteractMarks({ progression, hud }) {
  // Each area's markables, read once: propsFor hands back a fresh deep copy,
  // too dear for every frame. Curated data that never changes while the game
  // runs, so one copy per area serves every walk.
  const markablesByArea = new Map();
  function markablesIn(/** @type {string} */ areaId) {
    let list = markablesByArea.get(areaId);
    if (!list) {
      list = propsFor(areaId).markables;
      markablesByArea.set(areaId, list);
    }
    return list;
  }

  // The nearest markable within MARK_REACH that has no uncontested scratch of
  // mine on it, or null. "Mine" is read off the marks renderer's own list,
  // which sync() rebuilds from the save whenever a mark is added and which
  // setContested updates when a rival scents one over — so no save copy is
  // made per frame. (A scratch on a current markable is always drawn, so the
  // list holds every one there is.)
  function markableToScratch(/** @type {PlaySession} */ s, /** @type {import('three').Vector3} */ catP) {
    const drawn = s.playerMarks.list;
    let best = null;
    let bestD = MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a post on her own level
    for (const m of markablesIn(s.areaId)) {
      const d = Math.hypot(m.x - catP.x, m.z - catP.z);
      if (d >= bestD || !g.sameLevel(catP.x, catP.z, m.x, m.z)) continue;
      const key = markKey({ kind: 'scratch', id: m.id });
      if (drawn.some((e) => e.key === key && !e.contested)) continue;
      best = m;
      bestD = d;
    }
    return best;
  }

  // The nearest of the rival's rendered border decals within BORDER_MARK_REACH
  // whose ring has no border mark of mine, as { index, ring, x, z } (index is
  // the decal's place in borderMarks.list, ring its place in the full ring:
  // they differ on the low tier), or null. "Mine" is read off the marks
  // renderer's list, as markableToScratch does: nothing is copied per frame.
  function borderDecalToScent(/** @type {PlaySession} */ s, /** @type {import('three').Vector3} */ catP) {
    const decals = s.rival.borderMarks.list;
    const drawn = s.playerMarks.list;
    let best = /** @type {{ index: number, ring: number, x: number, z: number } | null} */ (null);
    let bestD = BORDER_MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a mark on her own level
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      const dist = Math.hypot(d.x - catP.x, d.z - catP.z);
      if (dist >= bestD || !g.sameLevel(catP.x, catP.z, d.x, d.z)) continue;
      const key = markKey({ kind: 'border', id: borderMarkId(s.areaId, d.ring) });
      if (drawn.some((e) => e.key === key)) continue;
      best = { index: i, ring: d.ring, x: d.x, z: d.z };
      bestD = dist;
    }
    return best;
  }

  // A mark's `at`: now, or one past the same-key mark already in the save if
  // that one is newer (the clock stepped back). marks.js keeps the newer of two
  // same-key marks, so a re-mark stamped earlier would be dropped silently.
  function markStamp(/** @type {PlaySession} */ s, /** @type {string} */ key) {
    const prior = progression.marksIn(s.areaId).find((m) => markKey(m) === key);
    const now = Date.now();
    return prior && Number.isFinite(prior.at) ? Math.max(now, prior.at + 1) : now;
  }

  // Write one private mark and redraw this area's marks. Marks pay nothing,
  // record no feat, and never go on any wire.
  function leaveMark(/** @type {PlaySession} */ s, /** @type {NewMark} */ mark) {
    const full = { contested: false, item: null, ...mark, at: markStamp(s, markKey(mark)) };
    if (!progression.addMark(s.areaId, full)) return false;
    s.playerMarks?.sync(progression.marksIn(s.areaId));
    // Task 6: a clanmate on patrol with me marks it too. Display only.
    if (s.clanBuddy) { s.clanCats?.markBeside?.(s.clanBuddy); hud.toast(phrase('mark.buddyToo', s.clanBuddy.name)); }
    return true;
  }

  return { markableToScratch, borderDecalToScent, leaveMark };
}
