// THE ERRANDS' START SPOTS (job sets B3.0; docs/superpowers/specs/2026-12-03-job-sets-and-errands-design.md section 3.1). Pure data: no THREE, no DOM.
// One row per place, one spot per errand that fits there; the kinds are exactly the spec's table. A lazy file (the errands chunk).
// test/errandspots.test.js checks every spot against the built world: in bounds, on ground a cat can stand on and walk to. The built ones' starts
// also stand clear of the Big Jobs' troubles, so walking up to an errand never starts a job instead (jobs/notice.js NOTICE_R).
//
// BUILT SO FAR: race and lend. The hop, stalk, sniff and brave spots are reserved marks (checked for ground only): the errand that lands on each
// confirms it against the place's own actors, climbs, water and dark, and moves it if it must. Nothing is drawn for them yet.
//
// LEND A PAW (`deeds`: which the place has; the walk's seed picks one):
//   deliver  a parcel waits at the spot; she takes it to `to`           fetch  an owner has lost something: find it and bring it back
//   greet    a stray sits at the spot; stay close and gentle until it trusts her
// `who` is who is glad at the other end: 'neighbor' (the place's second person), 'keeper:<stall>' (a Market stallholder), a story character's
// scene name, 'cat' (a friend drawn there), or 'door' (a door: nobody is drawn).

/** @typedef {'race'|'hop'|'stalk'|'sniff'|'brave'|'lend'} ErrandKind */
/** @typedef {{ x: number, z: number, look: string, deeds?: readonly ('deliver'|'fetch'|'greet')[], who?: string, to?: { x: number, z: number }, course?: readonly { x: number, z: number }[] }} ErrandSpot */

const s = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ look, extra = {}) => Object.freeze({ x, z, look, ...extra });
const at = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const flag = (/** @type {number} */ x, /** @type {number} */ z, extra = {}) => s(x, z, 'flag', extra);
const hop = (/** @type {number} */ x, /** @type {number} */ z) => s(x, z, 'chalk');
const stalk = (/** @type {number} */ x, /** @type {number} */ z) => s(x, z, 'prey');
const sniff = (/** @type {number} */ x, /** @type {number} */ z) => s(x, z, 'scent');
const brave = (/** @type {number} */ x, /** @type {number} */ z, look = 'dark') => s(x, z, look);
// a parcel at (x, z) for `who`, who stands at (tx, tz)
const parcel = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ who, /** @type {number} */ tx, /** @type {number} */ tz) => s(x, z, 'parcel', { deeds: Object.freeze(['deliver']), who, to: at(tx, tz) });
// the town places: the second person is the one who gets the parcel, or has lost something
const neighbor = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => s(x, z, 'parcel', { deeds: Object.freeze(['deliver', 'fetch']), who: 'neighbor', to: at(tx, tz) });
const stray = (/** @type {number} */ x, /** @type {number} */ z) => s(x, z, 'stray', { deeds: Object.freeze(['greet']), who: 'stray' });

/** @type {Readonly<Record<string, Readonly<Partial<Record<ErrandKind, ErrandSpot>>>>>} */
export const ERRAND_SPOTS = Object.freeze({
  neighborhood: { race: flag(1.5, -35), hop: hop(-14, 18.5), stalk: stalk(-4, -10), brave: brave(22, -17, 'dog'), lend: neighbor(-16, 29, 14, 34) },
  park: { race: flag(-5, 3), hop: hop(5, 29), stalk: stalk(-9, 25), sniff: sniff(21, -23), lend: neighbor(12, 14, -8, -22) },
  seaside: { race: flag(-8, 10), hop: hop(-28, 18), stalk: stalk(-18, 2), sniff: sniff(-2, -14), brave: brave(22.5, 20, 'water'), lend: parcel(16, 19, 'neighbor', 32, -10) }, // (a delivery only: the lunch job's trouble is at the neighbour, so nothing can be asked of them there)
  docks: { race: flag(-4, -12), hop: hop(12, 9), stalk: stalk(-16.5, 18), sniff: sniff(28, -32), brave: brave(-31, 26), lend: stray(-28, -30) },
  woods: { race: flag(4, 12), hop: hop(-12, 32), stalk: stalk(-9, 25), sniff: sniff(30, -24), brave: brave(-24, 40), lend: stray(-36, 22) },
  river: { race: flag(2, 28), hop: hop(-22, -25), stalk: stalk(-36, -2), sniff: sniff(8, -42), brave: brave(23.5, -39, 'water'), lend: stray(-24, 4) },
  moor: { race: flag(6, -14), hop: hop(-18, -32), stalk: stalk(34, -29), sniff: sniff(20, -40), lend: stray(-30, -14) },
  pines: { race: flag(-18, 6), hop: hop(-37, -13), stalk: stalk(10, -36), sniff: sniff(-14, 30), brave: brave(-25, -22, 'water'), lend: stray(-34, 25) },
  gorge: { race: flag(-34, -8), hop: hop(-3, -2), stalk: stalk(-15, 36), sniff: sniff(0, 24), brave: brave(-16.5, 22), lend: stray(-13, 42) },
  farm: { race: flag(6, -5), hop: hop(6, -8.5), stalk: stalk(12, 1), sniff: sniff(30, 8), brave: brave(-12.5, 13, 'dog'), lend: parcel(10, 24, 'cat', -16, 5) },
  fair: { race: flag(5, -17), hop: hop(-16.5, 20), stalk: stalk(14, 14.4), sniff: sniff(-9, 34), brave: brave(14, 29), lend: parcel(8, 40, 'cat', -15, -22) },
  roofs: { race: flag(-3, 38), hop: hop(7.5, 26), stalk: stalk(16, 21), sniff: sniff(-24, 38), lend: stray(-38, 20) },
  market: { race: flag(6, 5), hop: hop(9, -4), stalk: stalk(-2, 12), sniff: sniff(-8.5, 3), lend: parcel(-5.5, -9, 'keeper:toys', -17.5, -5.4) },
  house: { race: flag(-9, 8, { course: Object.freeze([at(-8, 4), at(-6, -5), at(0, -4), at(9, -5), at(9, 4)]) }), hop: hop(3, 3), stalk: stalk(11, 1), sniff: sniff(7, 6), brave: brave(14.5, -5), lend: stray(-9, 4) },
  lighthouse: { race: flag(11, 24), hop: hop(-20, 8), sniff: sniff(8, 4), brave: brave(34, 10, 'water') },
  greenhouse: { race: flag(-4, 24), hop: hop(-8, 6), sniff: sniff(16, 20) },
  moon: { race: flag(14, 36), hop: hop(-6, 14), sniff: sniff(21, 26), brave: brave(0, -40, 'edge'), lend: parcel(26, 30, 'door', -19, 28) },
  reef: { race: flag(0, 28), hop: hop(6, 6), sniff: sniff(-24, 24), brave: brave(-33, -30), lend: parcel(24, 24, 'reef:marlo', -4, 33.5) },
  crystal: { race: flag(0, 22), hop: hop(-8, 16), sniff: sniff(24, 4), brave: brave(8, -16), lend: parcel(28, 22, 'crystal:lumi', 3.4, 21.2) },
  treehouse: { race: flag(3, 19), hop: hop(-8, 15), sniff: sniff(14, 6), lend: parcel(-17, 8, 'treehouse:nutmeg', 1.6, 22.6) },
  jungle: { race: flag(0, 22), hop: hop(-14, 24), sniff: sniff(20, 2), brave: brave(-30, -2, 'water'), lend: parcel(34, 14, 'jungle:mossy', -5.8, 15.4) },
  snowville: { race: flag(-5.5, 7.5), hop: hop(14, -10), sniff: sniff(20, 14), brave: brave(-17, -6, 'water'), lend: parcel(20, 20, 'snowville:tilly', -8, 20) },
});

export const KINDS = Object.freeze(/** @type {const} */ (['race', 'hop', 'stalk', 'sniff', 'brave', 'lend']));

/** The errands that fit a place (spec 3.1), in KINDS order. */
export function errandsFor(/** @type {string} */ place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  return row ? KINDS.filter((k) => row[k]) : [];
}
