// THE ERRANDS' START SPOTS (job sets B3.0; docs/superpowers/specs/2026-12-03-job-sets-and-errands-design.md section 3.1). Pure data: no THREE, no DOM.
// One row per place, one spot per errand that fits there; the kinds are exactly the spec's table. A lazy file (the errands chunk).
// test/errandspots.test.js checks every spot against the built world: in bounds, on ground a cat can stand on and walk to, and every start stands clear
// of the Big Jobs' troubles (jobs/notice.js NOTICE_R), the hand-built jobs and the errands of the day, so walking up to an errand never starts a job.
// All six are built; each errand's own test checks its course, targets, prey and far mark.
//
// HOP: `course`. STALK: `to` is where the prey sits. SNIFF: the trail ends at one of the place's finds (`targets` where it has none to use).
// BRAVE: `to` is the far mark; `look` says what is frightening (brave.js). A water mark is in the shallows every cat wades.
//
// LEND A PAW (`deeds`: which the place has; the walk's seed picks one):
//   deliver  a parcel waits at the spot; she takes it to `to`           fetch  an owner has lost something: find it and bring it back
//   greet    a stray sits at the spot; stay close and gentle until it trusts her
// `who` is who is glad at the other end: 'neighbor' (the place's second person), 'keeper:<stall>' (a Market stallholder), a story character's
// scene name, 'cat' (a friend drawn there), or 'door' (a door: nobody is drawn).

/** @typedef {'race'|'hop'|'stalk'|'sniff'|'brave'|'lend'} ErrandKind */
/** @typedef {{ x: number, z: number, look: string, deeds?: readonly ('deliver'|'fetch'|'greet')[], who?: string, to?: { x: number, z: number }, course?: readonly { x: number, z: number, y?: number }[], prey?: string, targets?: readonly { x: number, z: number }[], dogAt?: { x: number, z: number } }} ErrandSpot */

const s = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ look, extra = {}) => Object.freeze({ x, z, look, ...extra });
const at = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const flag = (/** @type {number} */ x, /** @type {number} */ z, extra = {}) => s(x, z, 'flag', extra);
// a Hop course: five hoops in order, [x, z, height of her paws over the ground there] (0: a leap on the ground itself, raised ground too)
const hop = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[][]} */ hoops) => s(x, z, 'chalk', { course: Object.freeze(hoops.map(([hx, hz, y]) => Object.freeze({ x: hx, z: hz, y }))) });
// where the prey sits, and which
const stalk = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz, prey = 'mouse') => s(x, z, 'grass', { to: at(tx, tz), prey });
const sniff = (/** @type {number} */ x, /** @type {number} */ z, extra = {}) => s(x, z, 'scent', extra);
// the paw mark, the far mark, and what is frightening
const brave = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz, look = 'dark', extra = {}) => s(x, z, look, { to: at(tx, tz), ...extra });
// a parcel at (x, z) for `who`, who stands at (tx, tz)
const parcel = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ who, /** @type {number} */ tx, /** @type {number} */ tz) => s(x, z, 'parcel', { deeds: Object.freeze(['deliver']), who, to: at(tx, tz) });
// the town places: the second person is the one who gets the parcel, or has lost something
const neighbor = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => s(x, z, 'parcel', { deeds: Object.freeze(['deliver', 'fetch']), who: 'neighbor', to: at(tx, tz) });
const stray = (/** @type {number} */ x, /** @type {number} */ z) => s(x, z, 'stray', { deeds: Object.freeze(['greet']), who: 'stray' });

/** @type {Readonly<Record<string, Readonly<Partial<Record<ErrandKind, ErrandSpot>>>>>} */
export const ERRAND_SPOTS = Object.freeze({
  neighborhood: { race: flag(1.5, -35), hop: hop(-14, 18.5, [[-9, 17.5, 1.3], [-4, 20, 1.35], [-10, 21, 0], [-15, 21, 0], [-17, 17, 0]]), stalk: stalk(-4, -10, -6, -17), brave: brave(17.5, -14.5, 28, -18, 'dog', { dogAt: at(22, -24) }), lend: neighbor(-16, 29, 14, 34) },
  park: { race: flag(-5, 3), hop: hop(8, 23, [[3, 26, 0.58], [2.8, 22.2, 0.75], [-4, 14, 0.58], [2, 16, 0], [6, 21, 0]]), stalk: stalk(-9, 25, -12, 18), sniff: sniff(21, -23), lend: neighbor(12, 14, -8, -22) },
  seaside: { race: flag(-8, 11.4), hop: hop(-25, 18, [[-28, 18, 0.72], [-29, 19, 1.9], [-23, 20, 0], [-25, 15, 0], [-26, 21, 0]]), stalk: stalk(-18, 2, -23, -4, 'crab'), sniff: sniff(-2, -14), brave: brave(20.5, 20, 26.2, 20, 'water'), lend: parcel(16, 19, 'neighbor', 32, -10) }, // (a delivery only: the lunch job's trouble is at the neighbour, so nothing can be asked of them there)
  docks: { race: flag(-4, -12), hop: hop(12, 9, [[16.2, 9.2, 1.15], [6, 4.2, 0.55], [6, 8, 0], [12, 6, 0], [18, -4.2, 0.55]]), stalk: stalk(-16.5, 18, -19, 25, 'rat'), sniff: sniff(28, -32), brave: brave(-31, 26, -31, 34), lend: stray(-28, -30) },
  woods: { race: flag(4, 12), hop: hop(-5, 13, [[-4, 15, 0], [-2, 16, 0.5], [3, 18, 0], [8, 20, 0.72], [9.6, 21.4, 2.1]]), stalk: stalk(-12, 22, -19, 25), sniff: sniff(30, -24), brave: brave(-24, 40, -30, 40), lend: stray(-36, 22) },
  river: { race: flag(2, 28), hop: hop(-22, -25, [[-14, -24.5, 0.72], [-12.4, -23.1, 2.1], [-18, -25, 0], [-24, -27, 0], [-22, -22, 0]]), stalk: stalk(-36, -2, -42, -7), sniff: sniff(8, -42), brave: brave(23.5, -39, 27, -39, 'water'), lend: stray(-24, 4) },
  moor: { race: flag(6, -14), hop: hop(-18, -32, [[-18, -34, 0.72], [-19, -35, 1.9], [-20, -30, 0], [-15, -32, 0], [-16, -37, 0]]), stalk: stalk(36.5, -30, 34.5, -37, 'rabbit'), sniff: sniff(20, -40), lend: stray(-30, -14) },
  pines: { race: flag(-18, 6), hop: hop(-37, -13, [[-37, -15, 0.72], [-38, -16, 1.9], [-39, -11, 0], [-34, -13, 0], [-35, -18, 0]]), stalk: stalk(10, -36, 13, -43), sniff: sniff(-14, 30), brave: brave(-23, -22, -27.9, -22, 'water'), lend: stray(-34, 25) },
  gorge: { race: flag(-34, -8), hop: hop(-10, 4, [[-14.2, 0.93, 1.15], [-12.9, -4.74, 1.13], [-13, -12.5, 0], [-12.68, -20.31, 1.32], [-13.99, -35.58, 1.05]]), stalk: stalk(-15, 36, -13, 43), sniff: sniff(0, 24), brave: brave(-16.5, 22, -28.5, 32.5), lend: stray(-13, 42) },
  farm: { race: flag(6, -5), hop: hop(6, -8.5, [[4.6, -9.55, 0.9], [3.2, -9.95, 1.8], [1.2, -10.8, 3], [0.3, -12.8, 3], [2, -7, 0]]), stalk: stalk(12, 0, 12, -7), sniff: sniff(30, 8), brave: brave(-12.5, 19, -12.5, 7, 'dog', { dogAt: at(-13.7, 13.2) }), lend: parcel(10, 24, 'cat', -16, 5) },
  fair: { race: flag(5, -17), hop: hop(-16.5, 20, [[-20.5, 25, 0.75], [-28.5, 20, 0.75], [-31, 27.5, 0.54], [-22.6, 35, 0.6], [-21, 29, 0]]), stalk: stalk(14, 14.4, 17, 7), sniff: sniff(-9, 34), brave: brave(10.5, 27, 14, 19), lend: parcel(8, 40, 'cat', -15, -22) },
  roofs: { race: flag(-3, 38), hop: hop(13.5, 40, [[14.5, 35.35, 0], [14.5, 33.4, 0], [16.4, 18.4, 0], [12.6, 18, 0], [7.8, 18, 0]]), stalk: stalk(16, 21, 19, 14, 'bird'), sniff: sniff(-24, 38, { targets: Object.freeze([at(4, 31), at(-12.5, 24), at(28, 40), at(-38, 18), at(0, -30), at(42, 0)]) }), lend: stray(-38, 20) },
  market: { race: flag(6, 5), hop: hop(9, -4, [[12.1, -2.5, 0.78], [12.2, 1.95, 0.95], [14.36, 8.85, 0.95], [13.89, 9.85, 0.9], [16.34, 12.97, 1.04]]), stalk: stalk(-5, 9.5, 2, 9.5, 'bird'), sniff: sniff(-8.5, 3), lend: parcel(-5.5, -9, 'keeper:toys', -17.5, -5.4) },
  house: { race: flag(-9, 8, { course: Object.freeze([at(-8, 4), at(-6, -5), at(0, -4), at(9, -5), at(9, 4)]) }), hop: hop(8, 8, [[-3.71, 4.2, 0.8], [-9, 11.55, 0.8], [-6, 7, 0], [0, 5, 0], [9, -3.2, 0.76]]), stalk: stalk(13, 4.5, 6, 4.5), sniff: sniff(11, 7.5, { targets: Object.freeze([at(-8, 4), at(-6, -5), at(0, -4)]) }), brave: brave(14.5, -5, 26, -5), lend: stray(-9, 4) },
  lighthouse: { race: flag(11, 24), hop: hop(-20, 8, [[-13.55, 10.58, 0], [-7.1, 13.16, 0], [-4.73, 12.96, 0], [-9.5, 7.91, 0], [-12, 3, 0]]), sniff: sniff(8, 4), brave: brave(33, 10, 36.8, 10, 'water') },
  greenhouse: { race: flag(-4, 24), hop: hop(-8, 6, [[-16.5, 14.5, 0.7], [-12, 24, 0.5], [-5.5, 32.5, 0.5], [-8, 27, 0], [-8, 21, 0]]), sniff: sniff(16, 20) },
  moon: { race: flag(14, 36), hop: hop(22.5, 21.5, [[24.99, 21.39, 0.8], [27.2, 18.7, 1.6], [29, 15.8, 2.4], [30.4, 12.6, 3], [31.6, 9.4, 2.7]]), sniff: sniff(21, 26), brave: brave(0, -40, 0, -47, 'edge'), lend: parcel(26, 30, 'door', -19, 28) },
  reef: { race: flag(0, 28), hop: hop(6, 6, [[8.28, 3.72, 0], [10.55, 1.45, 0], [12.46, -1.08, 0], [13.73, -4.04, 0], [15, -7, 0]]), sniff: sniff(-24, 24), brave: brave(-33, -30, -38, -36), lend: parcel(24, 24, 'reef:marlo', -4, 33.5) },
  crystal: { race: flag(0, 22), hop: hop(8.5, -6, [[13.2, -6.2, 1.26], [14.35, -6.2, 1.39], [16.7, -6.2, 1.1], [14, -2, 0], [9, 0, 0]]), sniff: sniff(24, 4), brave: brave(8, -16, 8, -26), lend: parcel(28, 22, 'crystal:lumi', 3.4, 21.2) },
  treehouse: { race: flag(3, 17.5), hop: hop(-8, 15, [[-8.2, 10.36, 0], [-3.08, 7.24, 0], [2.03, 4.13, 0], [7.42, 1.65, 0], [7, -4, 0]]), sniff: sniff(16, 7), lend: parcel(-17, 8, 'treehouse:nutmeg', 1.6, 22.6) },
  jungle: { race: flag(0, 22), hop: hop(-14, 24, [[-11.21, 22.08, 0], [-8.42, 20.16, 0], [-5.63, 18.24, 0], [-2.38, 17.89, 0], [1, 18, 0]]), sniff: sniff(20, 2), brave: brave(-30, -2, -30, -8.6, 'water'), lend: parcel(34, 14, 'jungle:mossy', -5.8, 15.4) },
  snowville: { race: flag(-5.5, 7.5), hop: hop(15, -9, [[16.6, -12, 0], [19.2, -14, 0], [21.8, -16, 0], [24.4, -18, 0], [27, -20, 0]]), sniff: sniff(20, 14), brave: brave(-17, -6, -24, -9, 'edge'), lend: parcel(20, 20, 'snowville:tilly', -8, 20) },
  // Sunset Savanna (?savanna=1): the race flag on the open plain, the hop up the kopje's three rocks, and the butterfly in the tall grass (its prey is a butterfly)
  savanna: { race: flag(14, 28), hop: hop(-17, -15, [[-27.21, -23.79, 0.8], [-28, -26, 1.6], [-30.1, -25.4, 2.4], [-30, -20.5, 0], [-25, -19, 0]]), stalk: stalk(33, 33, 42, 34, 'butterfly') },
  // Granite Valley (?granite=1): the race flag in the open meadow, the hop over two of the stones at the wall's foot, and the butterfly in the meadow flowers (its prey is a butterfly)
  granite: { race: flag(2, 10), hop: hop(-20, -23, [[-12, -32.5, 1.2], [-3, -24, 0], [6, -31.5, 1.4], [12, -26, 0], [18, -21, 0]]), stalk: stalk(30, 10, 36, 5, 'butterfly') },
  // Andean Terraces (?terraces=1): the race flag on the water terrace, the hop over five leaps along its length (all on the ground: a terrace is wide land), and the mouse in the second terrace's grass
  terraces: { race: flag(-5, 18), hop: hop(8, 20, [[12, 22, 0], [16, 24, 0], [20, 22, 0], [24, 20, 0], [26, 16, 0]]), stalk: stalk(-4, 7, -8, 9) },
  venice: { race: flag(-28, 12.5), hop: hop(-15, 24, [[-10, 24, 0], [-5, 24, 0], [5, 24, 0], [15, 24, 0], [20, 24, 0]]), sniff: sniff(26, -8), lend: parcel(20, 12.5, 'baker', 16.9, -17) },
});

export const KINDS = Object.freeze(/** @type {const} */ (['race', 'hop', 'stalk', 'sniff', 'brave', 'lend']));

/** The errands that fit a place (spec 3.1), in KINDS order. */
export function errandsFor(/** @type {string} */ place) {
  const row = Object.hasOwn(ERRAND_SPOTS, place) ? ERRAND_SPOTS[place] : null;
  return row ? KINDS.filter((k) => row[k]) : [];
}
