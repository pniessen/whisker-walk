// The queen's reaction (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.3): in her own camp the two kits notice her, trot after her for a
// few metres, then go back to what they were doing, and wait a while before they do it again. `trotTick` is the pure rule (tested alone); `createTrot` draws
// it: the camp's real kits step aside (createCampHide) for stand-in actors that follow her footprints, and are put back on the way home. Never while a deed or the
// duty has the kits (the controller does not call it then). Lazy, with the role quests' chunk; no save, no new shape.
import { createActor, createCampHide } from '../placestory/longdry/actors.js';
import { RANK_SCALE } from '../clancast.js';
import { castMember, campSpots } from './anchors.js';
import { campLayout } from '../world/camplayout.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ phase: 'idle' | 'trot' | 'home', walked: number, cool: number, last: Pt | null }} TrotState */

export const NOTICE_R = 5; // metres: a kit this close to her, walking, notices
export const TROT_DIST = 4; // metres she walks with them behind her before they stop
export const COOLDOWN = 30; // seconds before they trot again
export const CAMP_R = 7; // metres from the camp's centre: "in her camp"
export const KIT_PACE = 2.4; // m/s: a kitten's trot, about her walking pace
const MOVING = 0.35; // m/s: she is walking, not sitting
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @returns {TrotState} */
export const trotStart = (cool = 5) => ({ phase: 'idle', walked: 0, cool, last: null });

/**
 * One step of the rule. `f.go` is false when the reaction may not run at all (not queen, not her camp, a deed or the duty leading the kits, the flag off).
 * Returns the next state and, when the phase changed, what happened: 'start' (they trot after her), 'stop' (they head home).
 * @param {TrotState} s @param {{ go: boolean, cat: Pt, kits: Pt[], dt: number }} f @returns {{ s: TrotState, event: 'start' | 'stop' | null }}
 */
export function trotTick(s, f) {
  const moved = s.last ? dist(s.last, f.cat) : 0;
  const walking = f.dt > 0 && moved / Math.max(f.dt, 1e-3) > MOVING;
  const n = { ...s, last: { x: f.cat.x, z: f.cat.z } };
  if (n.phase === 'home') return { s: n, event: null }; // (the driver walks them home and calls trotHome)
  if (n.phase === 'trot') {
    if (!f.go) return { s: { ...n, phase: 'home', walked: 0 }, event: 'stop' };
    n.walked += moved;
    return n.walked >= TROT_DIST ? { s: { ...n, phase: 'home', walked: 0 }, event: 'stop' } : { s: n, event: null };
  }
  n.cool = Math.max(0, n.cool - f.dt);
  if (!f.go || n.cool > 0 || !walking) return { s: n, event: null };
  if (!f.kits.length || !f.kits.some((k) => dist(k, f.cat) < NOTICE_R)) return { s: n, event: null };
  return { s: { ...n, phase: 'trot', walked: 0 }, event: 'start' };
}

/** They are home again (or the reaction was cut off): back to what they were doing, and the cooldown starts. @param {TrotState} s @returns {TrotState} */
export const trotHome = (s) => ({ ...s, phase: 'idle', walked: 0, cool: COOLDOWN });

/** Whether the reaction may run: she wears the queen's role, is in her own clan's camp, and no lead (a deed, or her duty) has the kits.
 * @param {{ queen: boolean, mine: boolean, cat: Pt, centre: Pt | null, leading: boolean }} a */
export const trotAllowed = (a) => a.queen && a.mine && !a.leading && !!a.centre && dist(a.cat, a.centre) < CAMP_R;

/** @param {import('../types/placestory.js').StoryHost} host @param {string} place @param {number} [cool] seconds before the first trot */
export function createTrot(host, place, cool = 5) {
  const members = [2, 3].map((slot) => castMember(place, slot));
  const L = campLayout(place);
  const homes = members.map((m, i) => L?.seats.kits[i] ?? null);
  const usable = members.every(Boolean) && homes.every(Boolean);
  const camp = createCampHide(host.session, (c) => [2, 3].includes(/** @type {{ slot?: number }} */ (c).slot ?? -1));
  /** @type {ReturnType<typeof createActor>[]} */ let actors = [];
  let s = trotStart(cool);
  const clear = () => { for (const a of actors) a.group.removeFromParent(); actors = []; camp.restore(); };
  const kitsAt = () => {
    const list = /** @type {{ slot?: number, group: { position: { x: number, z: number } } }[]} */ (/** @type {{ clanCats?: { list?: unknown[] } }} */ (host.session).clanCats?.list ?? []);
    return [2, 3].map((slot) => list.find((c) => c.slot === slot)?.group.position).filter((p) => !!p).map((p) => /** @type {Pt} */ (p));
  };
  return {
    active: () => s.phase !== 'idle',
    /** @param {number} dt @param {Pt} cat @param {boolean} allowed */
    update(dt, cat, allowed) {
      if (!usable) return;
      const live = actors.length > 0;
      const r = trotTick(s, { go: allowed, cat, kits: live ? actors.map((a) => a.group.position) : kitsAt(), dt });
      if (r.event === 'start') {
        const at = kitsAt();
        actors = members.map((m, i) => createActor(host, { name: `rq:trot${i}`, coat: /** @type {never} */ (m?.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[m?.rank ?? ''] ?? 0.6, x: at[i]?.x ?? homes[i]?.x ?? cat.x, z: at[i]?.z ?? homes[i]?.z ?? cat.z, yaw: i * 2.1, pose: 'perch' }));
        camp.hide();
      }
      s = r.s;
      for (const a of actors) a.animate(dt);
      if (s.phase === 'trot') actors.forEach((a, i) => { a.crumb(cat); a.follow(cat, 1.4 + i * 0.7, KIT_PACE, dt); });
      else if (s.phase === 'home' && actors.length) {
        let back = 0;
        actors.forEach((a, i) => { if (a.walkTo(/** @type {Pt} */ (homes[i]), KIT_PACE, dt)) back++; });
        if (back === actors.length) { clear(); s = trotHome(s); }
      }
    },
    abort() { clear(); s = trotHome(s); },
    dispose: clear,
    campCentre: () => campSpots(place)?.centre ?? null,
  };
}
