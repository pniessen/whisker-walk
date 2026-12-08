// Where the role quests put things (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 4): pure data, no THREE, no DOM.
// Every spot is made from anchors the territory already has: the camp's layout (den, centre) and the errands' start spots
// (src/errands/spots.js, each checked against the built world by test/errandspots.test.js). test/rolequest.spots.test.js checks every
// spot made here against the built world too (on ground a cat can stand on and walk to). A lazy file (the role quests' chunk).
import { campLayout } from '../world/camplayout.js';
import { castFor, CLAN_COATS, clanCast } from '../clancast.js';
import { seedFromCode } from '../rng.js';

/** @typedef {{ x: number, z: number }} Pt */

/** The five clan territories: each has a camp, a clan and a home to be the guest of. */
export const CLAN_PLACES = Object.freeze(['woods', 'river', 'moor', 'pines', 'gorge']);
export const isClanPlace = (/** @type {unknown} */ p) => typeof p === 'string' && CLAN_PLACES.includes(p);

// The errands' start spots (src/errands/spots.js, a lazy chunk nothing may import statically): the controller fetches them with import() and
// hands them over before any spot is asked for (a test does the same).
/** @type {typeof import('../errands/spots.js').ERRAND_SPOTS} */ let ERRAND_SPOTS = /** @type {never} */ (Object.freeze({}));
export const setErrandSpots = (/** @type {typeof ERRAND_SPOTS} */ rows) => { ERRAND_SPOTS = rows; };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (/** @type {Pt} */ from, /** @type {Pt} */ to, /** @type {number} */ m) => {
  const d = dist(from, to) || 1;
  return { x: from.x + ((to.x - from.x) / d) * m, z: from.z + ((to.z - from.z) / d) * m };
};

/** The camp's den, its centre and the spot in front of the den's door: { den, centre, door } or null where there is no camp. @param {string} place */
export function campSpots(place) {
  const L = campLayout(place);
  if (!L) return null;
  const centre = { x: L.cx, z: L.cz };
  const den = { x: L.den.x, z: L.den.z, r: L.den.r };
  return { den, centre, door: toward(den, centre, den.r + 0.9) };
}

/** Where the old medicine cat sits: by the den, a little to the side of its door. @param {string} place */
export function mentorSpot(place) {
  const c = campSpots(place);
  if (!c) return null;
  const side = { x: -(c.centre.z - c.den.z), z: c.centre.x - c.den.x };
  const n = Math.hypot(side.x, side.z) || 1;
  return { x: c.door.x + (side.x / n) * 0.9, z: c.door.z + (side.z / n) * 0.9 };
}

/** The herb store: three piles in a short row across the den's door, 1.3 m further out than the mentor. @param {string} place @returns {Pt[]} */
export function storeSpots(place) {
  const c = campSpots(place);
  if (!c) return [];
  const front = toward(c.den, c.centre, c.den.r + 1.9);
  const side = { x: -(c.centre.z - c.den.z), z: c.centre.x - c.den.x };
  const n = Math.hypot(side.x, side.z) || 1;
  return [-0.75, 0, 0.75].map((k) => ({ x: front.x + (side.x / n) * k, z: front.z + (side.z / n) * k }));
}

// The errand spots a territory has, in a fixed order, as places a plant can grow: each moved 1.5 m toward the camp (not the gorge's) so the errand's own
// marker is not stood on. A candidate is any of these; the medicine cat's quest takes the first three (seed 0), a duty rotates them.
/** @param {string} place @returns {Pt[]} */
export function plantSpots(place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  const c = campSpots(place);
  if (!row || !c) return [];
  /** @type {(Pt | undefined)[]} */
  const raw = [row.sniff, row.lend, row.stalk?.to, row.race, row.hop, row.brave, row.stalk];
  const shift = place === 'gorge' ? 0 : 1.5; // (the gorge's paths are narrow: a spot moved off one is in the air)
  return raw.filter((p) => !!p).map((p) => toward(/** @type {Pt} */ (p), c.centre, shift));
}

/** Three spots at least 6 m apart, starting `seed` places along the candidates. @param {string} place @param {number} [seed] @returns {Pt[]} */
export function herbSpots(place, seed = 0) {
  const all = plantSpots(place);
  const out = /** @type {Pt[]} */ ([]);
  for (let i = 0; i < all.length && out.length < 3; i++) {
    const p = all[(i + Math.max(0, Math.floor(seed))) % all.length];
    if (out.every((q) => dist(p, q) >= 6)) out.push(p);
  }
  return out;
}

/** Where the hurt warrior sits: a candidate spot further than 12 m from the den (she has a walk to take him a plant). @param {string} place */
export function hurtSpot(place) {
  const c = campSpots(place);
  const far = c ? plantSpots(place).filter((p) => dist(p, c.den) > 12) : [];
  return far[far.length - 1] ?? plantSpots(place)[0] ?? null;
}

/** The hurt warrior: the cast's first warrior (slot 4), so she knows him by his coat. @param {string} place */
export const hurtCat = (place) => castFor(place).find((/** @type {import('../types/clancast.js').CastMember} */ m) => m.slot === 4) ?? null;

// The old medicine cat's coat: a row of this clan's palette picked by a seed of her own (never a cast cat's seat), and her name: the
// name of a cat of the neighbouring clan's cast (so it is a name of the set in use, never a character's, never one of this camp's).
const NEIGHBOUR = Object.freeze({ woods: 'moor', river: 'woods', moor: 'river', pines: 'gorge', gorge: 'pines' });
/** @param {string} place @returns {{ name: string, style: object } | null} */
export function mentorLook(place) {
  if (!isClanPlace(place)) return null;
  const palette = /** @type {Readonly<Record<string, readonly object[]>>} */ (CLAN_COATS)[place];
  const style = palette[seedFromCode(`${place}|medicine`) % palette.length];
  const other = clanCast(/** @type {Record<string, string>} */ (NEIGHBOUR)[place]);
  return { name: other[1 + (seedFromCode(`${place}|medicine|name`) % 2) * 9]?.name ?? 'Old One', style };
}

/** The order the three piles glow in, a seed of the territory's own (a permutation of 0, 1, 2 that is never in order). @param {string} place @returns {number[]} */
export function pileOrder(place) {
  const all = [[1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]];
  return all[seedFromCode(`${place}|piles`) % all.length];
}

// ---- the elder's quest (section 5.2): the camp's old cat is the mentor and sits where the camp seats her -------------------------

/** The cast cat in a slot (the elder is slot 1, the kits 2 and 3, the first apprentice 7). @param {string} place @param {number} slot */
export const castMember = (place, slot) => castFor(place).find((/** @type {import('../types/clancast.js').CastMember} */ m) => m.slot === slot) ?? null;

/** Where the camp's elder sits (the cast's own seat, slot 1 is elders[0]). @param {string} place @returns {Pt | null} */
export function elderSeat(place) {
  const L = campLayout(place);
  return L ? { x: L.seats.elders[0].x, z: L.seats.elders[0].z } : null;
}

/** The spot beside the elder where she sits to hear (and to tell) the old stories: 1.1 m from the elder's seat, on the side away from the den (the den's own side is wall). @param {string} place @returns {Pt | null} */
export function sitSpot(place) {
  const L = campLayout(place);
  const seat = elderSeat(place);
  if (!L || !seat) return null;
  const from = L.den.r > 0 ? L.den : { x: L.cx, z: L.cz };
  return toward(from, seat, dist(from, seat) + 1.1);
}

/** Where the two kits sit to hear: either side of her (across the way out from the den), a little further out. @param {string} place @returns {Pt[]} */
export function kitSpots(place) {
  const seat = elderSeat(place);
  const me = sitSpot(place);
  if (!seat || !me) return [];
  const d = dist(seat, me) || 1;
  const out = { x: (me.x - seat.x) / d, z: (me.z - seat.z) / d };
  return [-1, 1].map((k) => ({ x: me.x - out.z * 0.55 * k + out.x * 0.1, z: me.z + out.x * 0.55 * k + out.z * 0.1 }));
}

/** The apprentice's place in camp, where she waits to be led: in front of the den's door, past the herb store. @param {string} place @returns {Pt | null} */
export function apprenticeStart(place) {
  const c = campSpots(place);
  return c ? toward(c.den, c.centre, c.den.r + 2.6) : null;
}

/** The scenic spot the old path leads to: the territory's hop errand's start, moved 1.5 m toward the camp (not in the gorge). @param {string} place @returns {Pt | null} */
export function pathEnd(place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  const c = campSpots(place);
  if (!row?.hop || !c) return null;
  return toward(row.hop, c.centre, place === 'gorge' ? 0 : 1.5);
}

/** Where the mouse sits (the stalk errand's prey place) and what it is. @param {string} place @returns {{ at: Pt, prey: string } | null} */
export function preySpot(place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  const s = row?.stalk;
  return s ? { at: { x: (s.to ?? s).x, z: (s.to ?? s).z }, prey: 'mouse' } : null;
}

// ---- the queen's quest (section 5.3): the camp's elder is the mentor again; the kits are slots 2 and 3 --------------------------------

/** The spot in front of the den's door, where a kit is led home to. @param {string} place @returns {Pt | null} */
export const homeSpot = (place) => campSpots(place)?.door ?? null;

/** The soft patch the moss is gathered from: the lend errand's spot (else the sniff's, else the hop's), moved 1.5 m toward the camp (not in the gorge). @param {string} place @returns {Pt | null} */
export function mossSpot(place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  const c = campSpots(place);
  const at = row?.lend ?? row?.sniff ?? row?.hop;
  return at && c ? toward(at, c.centre, place === 'gorge' ? 0 : 1.5) : null;
}

/** Where the two kits hide: the first two errand-spot places more than 9 m from the den's door and 6 m from each other (the wanderer's far path is not one of them). @param {string} place @returns {Pt[]} */
export function hideSpots(place) {
  const door = homeSpot(place), end = pathEnd(place);
  const out = /** @type {Pt[]} */ ([]);
  for (const p of plantSpots(place).slice().reverse()) {
    if (door && dist(p, door) > 9 && (!end || dist(p, end) > 4) && out.every((q) => dist(p, q) >= 6)) out.push(p);
    if (out.length === 2) break;
  }
  return out;
}

// ---- the deputy's quest (section 5.4): the clan's leader (slot 0) is the mentor, and sits on the camp's rock -----------------------------

/** Where the camp's leader sits: on the rock's top (`y` is metres above the ground under it, as the camp seats it). @param {string} place @returns {{ x: number, z: number, y: number } | null} */
export function leaderSeat(place) {
  const L = campLayout(place);
  return L ? { x: L.seats.leader.x, z: L.seats.leader.z, y: L.seats.leader.y ?? L.rock.h } : null;
}

/** Where the two warriors of the patrol wait: the deputy's seat by the rock, and the camp's middle. @param {string} place @returns {Pt[]} */
export function patrolStarts(place) {
  const L = campLayout(place);
  return L ? [{ x: L.seats.deputy.x, z: L.seats.deputy.z }, { x: L.cx, z: L.cz }] : [];
}

// ---- the leader's quest (section 5.5): the clan's leader (slot 0) is the mentor again; she speaks from the camp's rock ------------------------

/** Where she stands to speak: at the rock's foot on the camp's side, clear of its stepped boulder (a cat cannot stand on the rock itself, so "reaching the rock" is reaching this spot). @param {string} place @returns {Pt | null} */
export function rockFoot(place) {
  const L = campLayout(place);
  return L ? toward({ x: L.rock.x, z: L.rock.z }, { x: L.cx, z: L.cz }, L.rock.r + 1.7) : null;
}

/** Where the old leader sits while a new leader leads: with the elders, on the second seat the camp keeps for them (else beside the first). @param {string} place @returns {Pt | null} */
export function oldLeaderSeat(place) {
  const L = campLayout(place);
  if (!L) return null;
  const e = L.seats.elders;
  return e[1] ? { x: e[1].x, z: e[1].z } : e[0] ? { x: e[0].x + 0.9, z: e[0].z + 0.5 } : null;
}
