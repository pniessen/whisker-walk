// Where the deputy's quest puts things on her territory's border (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.4): pure data.
// The border is the territory's own intruder routes (src/intruders.js INTRUDER_ROUTES, hand-probed: every 0.5 m of each is clan ground, clear of
// every collider and water, and each starts and ends within 1.5 m of the map's edge facing a neighbour). Marks are placed on those routes, so no
// coordinate is typed here. test/rolequest.deputyspots.test.js checks each one against the built world. A lazy file (the role quests' chunk).
import { INTRUDER_ROUTES, routeLength, routePoint } from '../intruders.js';
import { clanCast, RAIDER_SLOTS } from '../clancast.js';
import { campSpots } from './anchors.js';
import { RANK_KEYS } from '../wordset.js';

/** @typedef {{ x: number, z: number }} Pt */
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {string} place @returns {[string, readonly Pt[]][]} the neighbours' routes through this territory, in the table's order */
export const routesOf = (place) => (Object.hasOwn(INTRUDER_ROUTES, place) ? Object.entries(INTRUDER_ROUTES[/** @type {keyof typeof INTRUDER_ROUTES} */ (place)]) : []);

const EDGE = 5; // metres in from the end of a route: the mark stands just inside the border

/** The three border marks, at least 12 m apart: a mark just inside the start of each neighbour's route, then the ends, then the middles; walked nearest-first from the camp. @param {string} place @returns {Pt[]} */
export function borderMarks(place) {
  const rows = routesOf(place);
  const pool = [
    ...rows.map(([, r]) => routePoint(r, EDGE)),
    ...rows.map(([, r]) => routePoint(r, routeLength(r) - EDGE)),
    ...rows.map(([, r]) => routePoint(r, routeLength(r) / 2)),
  ].map((p) => ({ x: p.x, z: p.z }));
  const picked = /** @type {Pt[]} */ ([]);
  for (const p of pool) if (picked.length < 3 && picked.every((q) => dist(p, q) >= 12)) picked.push(p);
  const c = campSpots(place);
  if (!c) return picked;
  const out = /** @type {Pt[]} */ ([]);
  let at = c.centre;
  while (picked.length) {
    picked.sort((a, b) => dist(a, at) - dist(b, at));
    at = /** @type {Pt} */ (picked.shift());
    out.push(at);
  }
  return out;
}

/** The two marks her duty offers: the two nearest the camp. @param {string} place @returns {Pt[]} */
export const dutyMarks = (place) => borderMarks(place).slice(0, 2);

/** The stranger: the first neighbour's route, the clan's coat (a raider's slot of that clan's cast), where it stands to be seen off. @param {string} place @returns {{ clan: string, route: readonly Pt[], hold: number, member: ReturnType<typeof clanCast>[number] } | null} */
export function strangerOf(place) {
  const row = routesOf(place)[0];
  if (!row) return null;
  const [clan, route] = row;
  const member = clanCast(clan)[RAIDER_SLOTS[0]];
  return member ? { clan, route, hold: Math.min(26, routeLength(route) * 0.34), member } : null;
}

// ---- the leader's peace deed (section 5.5): where the neighbour's leader meets her, just inside the border on the first neighbour's route ----------
/** @param {string} place @returns {{ clan: string, route: readonly Pt[], mark: Pt, meet: Pt, from: Pt, leader: ReturnType<typeof clanCast>[number] } | null} */
export function peaceOf(place) {
  const row = routesOf(place)[0];
  if (!row) return null;
  const [clan, route] = row;
  const leader = clanCast(clan).find((/** @type {import('../types/clancast.js').CastMember} */ m) => m.rank === RANK_KEYS.leader);
  if (!leader) return null;
  const p = (/** @type {number} */ a) => { const q = routePoint(route, a); return { x: q.x, z: q.z }; };
  return { clan, route, mark: p(EDGE), meet: p(EDGE - 2), from: p(0), leader };
}
