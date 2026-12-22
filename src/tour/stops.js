// The World Tour's stops: the one list a stop registers in (docs/new-world.md, "A World Tour stop"). Pure data: no DOM, no THREE.
// A stop is offered only when its world is built into the game (a loader in src/world/areas.js) AND its own flag is on. While no
// real stop is offered, the practice stop is (a trial hop for tests and pictures). A season calendar can narrow `openStops` later.
//
// `balloon` is where the balloon stands in the stop's world; `arrive` is where the cat steps out (its yaw looks at the basket).
// A world with no landing spot of its own uses its start point for `balloon` and a few steps behind it for `arrive`.

/** @typedef {{ id: string, areaId: string, practice?: boolean, flag: (search: string) => boolean,
 *   balloon: { x: number, z: number }, arrive: { x: number, z: number, yaw: number } }} Stop */

/** @type {readonly Stop[]} */
export const STOPS = Object.freeze([
  // Not a World Tour place: Harvest Hollow (a dev-switch world with no walk count and no save key), borrowed to try the trip.
  { id: 'practice', areaId: 'hollow', practice: true, flag: () => true, balloon: { x: 0, z: 18 }, arrive: { x: 0, z: 24, yaw: 0 } },
  // Andean Terraces (docs/superpowers/specs/2026-12-09-andean-terraces-design.md): the balloon sets down on the water terrace, by the spawn. On for everyone; ?terraces=0 turns it off (src/terracesflag.js).
  { id: 'terraces', areaId: 'terraces', flag: (search) => new URLSearchParams(search).get('terraces') !== '0', balloon: { x: 0, z: 20 }, arrive: { x: 0, z: 26, yaw: 0 } },
  // The Great Wall (docs/superpowers/specs/2026-12-09-great-wall-design.md): the balloon sets down on the south shoulder east of the Gate stair, the cat steps out south of it. On for everyone; ?greatwall=0 turns it off (src/greatwallflag.js).
  { id: 'greatwall', areaId: 'greatwall', flag: (search) => new URLSearchParams(search).get('greatwall') !== '0', balloon: { x: -38, z: 13 }, arrive: { x: -38, z: 18, yaw: 0 } },
  // Greece (Silverleaf; docs/superpowers/specs/2026-12-10-greece-design.md): the balloon sets down on the quay east of the spawn, the cat steps out a few steps south of it. On for everyone; ?silverleaf=0 turns it off (src/silverleafflag.js).
  { id: 'silverleaf', areaId: 'silverleaf', flag: (search) => new URLSearchParams(search).get('silverleaf') !== '0', balloon: { x: 8, z: 33.5 }, arrive: { x: 8, z: 37, yaw: 0 } },
  // Castle Hill (slice 1: the meadow below the hill): the balloon sets down in the meadow west of the path's foot, the cat steps out a few steps south of it. On for everyone; ?castlehill=0 turns it off (src/castlehillflag.js).
  { id: 'castlehill', areaId: 'castlehill', flag: (search) => new URLSearchParams(search).get('castlehill') !== '0', balloon: { x: -7, z: 34 }, arrive: { x: -7, z: 38, yaw: 0 } },
  // Clockbend (the clock-tower river town): the balloon sets down on the embankment path west of the landing, the cat steps out a few steps south of it, looking back at the basket and the river beyond. On for everyone; ?clockbend=0 turns it off (src/clockbendflag.js).
  { id: 'clockbend', areaId: 'clockbend', flag: (search) => new URLSearchParams(search).get('clockbend') !== '0', balloon: { x: -8, z: 10.8 }, arrive: { x: -8, z: 14.3, yaw: 0 } },
  // Tulip Polder (docs/superpowers/specs/2026-12-10-tulip-polder-design.md): the balloon sets down on the entry track a few steps north of the spawn, the cat steps out toward the spawn. On for everyone; ?polder=0 turns it off (src/polderflag.js).
  { id: 'polder', areaId: 'polder', flag: (search) => new URLSearchParams(search).get('polder') !== '0', balloon: { x: 50, z: 38 }, arrive: { x: 50, z: 42, yaw: 0 } },
  // The Zinc Quays, Paris (slice 1: the place): the balloon sets down on the little paved square, the cat steps out at the spawn a few steps south of it. On for everyone; ?paris=0 turns it off (src/parisflag.js).
  { id: 'paris', areaId: 'paris', flag: (search) => new URLSearchParams(search).get('paris') !== '0', balloon: { x: 0, z: 26 }, arrive: { x: 0, z: 31, yaw: 0 } },
  // Canal Lock (docs/superpowers/specs/2026-12-10-canal-lock-design.md): the balloon sets down on the meadow path a few steps north of the spawn, the cat steps out at the spawn. On for everyone; ?canallock=0 turns it off (src/canallockflag.js).
  { id: 'canallock', areaId: 'canallock', flag: (search) => new URLSearchParams(search).get('canallock') !== '0', balloon: { x: -52, z: 23 }, arrive: { x: -52, z: 28, yaw: 0 } },
]);

/** The stops on offer. @param {Record<string, unknown>} built the area loaders @param {string} [search] @param {readonly Stop[]} [list] */
export function openStops(built, search = globalThis.location?.search ?? '', list = STOPS) {
  const there = list.filter((s) => Object.hasOwn(built, s.areaId) && s.flag(search));
  const real = there.filter((s) => !s.practice);
  return real.length ? real : there;
}

/** The balloon's spot on the world map, in map units: the Fairground's north edge (docs/superpowers/specs, world map expansion). */
export const MAP_SPOT = Object.freeze({ x: 985, y: 165 });
/** The balloon's tap target on the 2-D map: 92 units across is still 44 px at the map's least zoom (as the island's star). */
export const MAP_HIT_R = 52;
