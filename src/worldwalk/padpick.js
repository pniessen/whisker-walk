// What a push lights on the world map with a game pad (padmap.js): pure, so a test can count the pushes to every place.
// A push lights the place the eye sees that way on the screen (not only along a road), open or shut, so a flag the names hide is
// still a push away. A held push slides on, faster the longer it is held. L1 / R1 jump between the map's own neighbourhoods:
// today's map's lands (maplands.js) and the landscape map's regions (mapregions.js), each lit on the open place nearest its middle.
import { addPhrases } from '../clanphrases.js';
import { LAND_LINES, landName } from '../maplandwords.js';
import { REGION_LINES, regionName } from '../landscapewords.js';
import { landAt } from '../maplands.js';
import { regionOf } from '../mapregions.js';
import { SCALE } from './graph.js';

addPhrases(LAND_LINES);
addPhrases(REGION_LINES);

/** @typedef {{ x: number, y: number }} Pt */
/** @typedef {{ id: string, x: number, y: number, far?: number }} Spot a place on the screen (far: how much dearer it is to light, a shut place) */
/** @typedef {{ key: string, ids: string[], x: number, z: number }} Group a neighbourhood: its open places and its middle */

export const PICK_CONE = 0.42; // a push lights a place within about 65° of it
const SIDE = 2.2; // how much a place off to the side of the push costs, against one straight along it

const BEAM = 0.94; // a place within about 20° of the push is one the eye is aiming at
/** The place a push lights from `from`: within the cone, the nearest along the push, a place off to its side counting dearer. Null when none.
 * A held push passes `line`, where it began: off to the side is then counted from that line, so a slide keeps to where the eye pointed.
 * Never a dead end: when places lie straight that way (the beam), only a place nearer to every one of them than `from` is lit, so a push
 * held at a place always comes nearer to it. `skipIf`: places a big step passes over (the lit place's own area). */
export function pickToward(/** @type {Spot[]} */ spots, /** @type {Pt} */ from, /** @type {Pt} */ dir, /** @type {string | null} */ skip = null, /** @type {Pt} */ line = from, /** @type {(s: Spot) => boolean} */ skipIf = () => false) {
  const ahead = spots.filter((s) => { const dx = s.x - from.x, dy = s.y - from.y, n = Math.hypot(dx, dy); return s.id !== skip && n >= 1 && (dx * dir.x + dy * dir.y) / n >= BEAM; });
  const nearer = (/** @type {Spot} */ s) => ahead.every((b) => b === s || Math.hypot(s.x - b.x, s.y - b.y) < Math.hypot(from.x - b.x, from.y - b.y));
  let best = /** @type {{ id: string, cost: number } | null} */ (null);
  for (const s of spots) {
    if (s.id === skip || skipIf(s)) continue;
    const dx = s.x - from.x, dy = s.y - from.y, n = Math.hypot(dx, dy);
    if (n < 1) continue;
    const along = dx * dir.x + dy * dir.y;
    if (along / n < PICK_CONE || !nearer(s)) continue;
    const lx = s.x - line.x, ly = s.y - line.y;
    const cost = (along + SIDE * Math.abs(lx * dir.y - ly * dir.x)) * (s.far ?? 1);
    if (!best || cost < best.cost) best = { id: s.id, cost };
  }
  return best?.id ?? null;
}

/** Seconds between the steps of a held push, after the first (at once): quicker and quicker. */
export const SLIDE = Object.freeze([0.4, 0.34]);
export const slideGap = (/** @type {number} */ step) => SLIDE[Math.min(step, SLIDE.length - 1)];
/** After this many steps one way, a held push steps area to area (into the next neighbourhood that way), this many seconds apart. */
export const AREA_AFTER = 3;
export const AREA_GAP = 0.36;
const TURN = 0.64; // a push is still "the same way" while within about 50° of where the hold began

/** A held push, frame by frame (padmap.js and the tests share it): `tick(dir, dt)` says when to step and how big: 'hop' (the next place),
 * 'area' (the next neighbourhood that way) or null. A push answers at once; a turn onto a new way answers at once, and a big turn starts the count again. */
export function holdClock() {
  let way = /** @type {Pt | null} */ (null), n = 0, wait = 0, fresh = false;
  return {
    /** The last tick was a new push or a turn (the line a held push keeps to starts again from the lit place). */
    get fresh() { return fresh; },
    tick(/** @type {Pt | null} */ dir, /** @type {number} */ dt) {
      fresh = false;
      if (!dir) { way = null; return null; }
      if (!way || way.x * dir.x + way.y * dir.y < TURN) { way = dir; n = 0; wait = 0; fresh = true; } // (a thumb drifting a little is the same push)
      if ((wait -= dt) > 0) return null;
      n++;
      wait = n >= AREA_AFTER ? AREA_GAP : slideGap(n - 1);
      return n > AREA_AFTER ? 'area' : 'hop';
    },
  };
}

/** One step of a held push from the lit place: a 'hop' lights the next place that way; an 'area' step passes over the rest of the lit
 * place's own area (all but the places straight ahead) to the first place of the next area that way. Null: nothing further that way. */
export function holdPick(/** @type {Spot[]} */ spots, /** @type {Pt} */ from, /** @type {Pt} */ dir, /** @type {string | null} */ lit, /** @type {Pt} */ line, /** @type {string | null} */ kind, /** @type {(id: string) => string} */ groupOf) {
  if (kind !== 'area' || !lit) return pickToward(spots, from, dir, lit, line);
  const mine = groupOf(lit);
  const pass = (/** @type {Spot} */ s) => { const dx = s.x - from.x, dy = s.y - from.y; return groupOf(s.id) === mine && (dx * dir.x + dy * dir.y) / (Math.hypot(dx, dy) || 1) < BEAM; };
  return pickToward(spots, from, dir, lit, line, pass) ?? pickToward(spots, from, dir, lit, line);
}
/** Seconds between neighbourhoods while L1 / R1 is held (each name is read as it goes by). */
export const GROUP_GAP = 0.5;
/** How much dearer a shut place is to light than an open one: a push prefers the worlds she can enter. */
export const SHUT = 3;

/** Which neighbourhood a place is in: a landscape region, or today's land (a place in none of them: the World Tour's). */
export function groupKey(/** @type {{ id: string, x: number, z: number }} */ s, /** @type {boolean} */ landscape) {
  if (landscape) return regionOf(s.id) ?? 'other';
  return landAt(s.x / SCALE, s.z / SCALE) ?? 'atlas';
}

/** A neighbourhood's name, said large when L1 / R1 lands in it. */
export const groupName = (/** @type {string} */ key, /** @type {boolean} */ landscape) => (landscape ? regionName(key) : landName(key));

/** The neighbourhoods that have an open place, clockwise on the screen from the top, round the middle of them all. @returns {Group[]} */
export function groupsOf(/** @type {{ stops: { id: string, x: number, z: number, open?: boolean }[] }} */ m, /** @type {boolean} */ landscape) {
  /** @type {Map<string, { id: string, x: number, z: number }[]>} */
  const by = new Map();
  for (const s of m.stops) if (s.open) { const k = groupKey(s, landscape); by.set(k, [...(by.get(k) ?? []), s]); }
  const groups = [...by].map(([key, list]) => ({ key, ids: list.map((s) => s.id), x: list.reduce((a, s) => a + s.x, 0) / list.length, z: list.reduce((a, s) => a + s.z, 0) / list.length }));
  const cx = groups.reduce((a, g) => a + g.x, 0) / (groups.length || 1), cz = groups.reduce((a, g) => a + g.z, 0) / (groups.length || 1);
  const ang = (/** @type {Group} */ g) => (Math.atan2(g.x - cx, cz - g.z) + 2 * Math.PI) % (2 * Math.PI);
  return groups.sort((a, b) => ang(a) - ang(b));
}

/** The neighbourhood `step` (1 or -1) round from the one this place is in. */
export function groupStep(/** @type {Group[]} */ groups, /** @type {string | null} */ id, /** @type {number} */ step) {
  if (!groups.length) return null;
  const i = id ? groups.findIndex((g) => g.ids.includes(id)) : -1;
  return groups[i < 0 ? (step > 0 ? 0 : groups.length - 1) : (i + step + groups.length) % groups.length];
}

/** The open place a jump lights in a neighbourhood: the one nearest its middle (the same one every time, so it can be learnt). */
export function groupLanding(/** @type {Group} */ g, /** @type {(id: string) => { x: number, z: number } | null} */ where) {
  let best = /** @type {{ id: string, d: number } | null} */ (null);
  for (const id of g.ids) { const p = where(id); if (!p) continue; const d = Math.hypot(p.x - g.x, p.z - g.z); if (!best || d < best.d) best = { id, d }; }
  return best?.id ?? g.ids[0] ?? null;
}
