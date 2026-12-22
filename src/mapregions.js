// The landscape map's data: where every place, road, boat, range and river is, in map units (frame 4800 x 3280, north up).
// Pure data and a few pure look-ups, no imports. Nothing in the game imports this file yet (slice 1 of
// docs/superpowers/plans/2026-12-21-landscape-map.md); the rules in docs/superpowers/specs/2026-12-21-landscape-map-design.md are tests on it.
// A place not built yet has a row already; the maps draw a row only when the game has that area.

/** @template T @param {T} o @returns {T} */
function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

export const FRAME = deepFreeze({ x: 0, y: 0, w: 4800, h: 3280 });
export const REGION_IDS = deepFreeze(['home', 'farm', 'snow', 'mountains', 'drylands', 'jungle', 'coast', 'sky']);

/** @type {Record<string, readonly [string, number, number]>} id to [region, x, y] */
export const PLACES = deepFreeze({
  // snow
  aurora: ['snow', 1320, 530], fjord: ['snow', 1900, 660], kettle: ['snow', 2380, 470], alpine: ['snow', 2270, 780], snowville: ['snow', 2660, 670], himalayantrail: ['snow', 3020, 630],
  // mountains
  scottishhighlands: ['mountains', 910, 840], starobservatory: ['mountains', 1280, 960], granite: ['mountains', 980, 1220], redwoodfog: ['mountains', 650, 1400], treehouse: ['mountains', 1360, 1400], hillpath: ['mountains', 940, 1600], templegarden: ['mountains', 680, 1800], crystal: ['mountains', 1300, 1680], bonebrook: ['mountains', 1000, 1930],
  // home
  pines: ['home', 1700, 1120], moor: ['home', 2020, 1040], gorge: ['home', 2320, 1104], river: ['home', 1660, 1380], woods: ['home', 1970, 1360], neighborhood: ['home', 2270, 1520], roofs: ['home', 2380, 1310], park: ['home', 2600, 1460], fair: ['home', 2620, 1230], house: ['home', 1920, 1620], market: ['home', 2200, 1720], tinytown: ['home', 2640, 1670], greenhouse: ['home', 2840, 1580],
  // farm
  hollow: ['farm', 2880, 940], farm: ['farm', 3000, 1180], lavender: ['farm', 3240, 940], lakefen: ['farm', 3240, 1380], railwayhalt: ['farm', 3380, 1170], steppe: ['farm', 3300, 670], scentmeadow: ['farm', 2960, 1400],
  // coast
  docks: ['coast', 2720, 1870], venice: ['coast', 3090, 1650], seaside: ['coast', 3490, 1490], lighthouse: ['coast', 3800, 1270], tidepoolcove: ['coast', 3280, 2120], reef: ['coast', 3580, 1850], kettlequay: ['coast', 4140, 1260], piratecove: ['coast', 4360, 1724], windisle: ['coast', 4470, 2250],
  // drylands
  savanna: ['drylands', 960, 2260], wattle: ['drylands', 900, 2540], arches: ['drylands', 1680, 2140], canyon: ['drylands', 2020, 2100], souk: ['drylands', 2360, 2100], redrockdesert: ['drylands', 1780, 2400], tumbleford: ['drylands', 2160, 2370], dunes: ['drylands', 1320, 2460], chimneyvale: ['drylands', 1280, 2780], sunreed: ['drylands', 1980, 2700],
  // jungle
  jungle: ['jungle', 3460, 2380], bamboo: ['jungle', 3040, 2320], floatingmarket: ['jungle', 3160, 2620], nightmarket: ['jungle', 3810, 2470], cenote: ['jungle', 3520, 2780], mangroveboardwalk: ['jungle', 3200, 2860],
  // sky
  skyreach: ['sky', 4060, 450], moon: ['sky', 4420, 450],
});

export const SECRET_IDS = deepFreeze(['snowville', 'venice', 'crystal', 'jungle', 'reef', 'moon']);
// The World Tour's stops: not on the land (the tour's own map shows them).
export const TOUR_IDS = deepFreeze(['terraces', 'greatwall', 'silverleaf', 'castlehill', 'clockbend', 'polder', 'canallock', 'paris']);

export const COAST = deepFreeze([[660, 660], [860, 500], [1000, 530], [1180, 340], [1480, 300], [1630, 380], [1670, 600], [1692, 850], [1768, 860], [1784, 600], [1850, 340], [2120, 240], [2380, 330], [2660, 250], [3000, 340], [3140, 500], [3380, 470], [3600, 660], [3580, 880], [3460, 1020], [3600, 1140], [3820, 1150], [3970, 1280], [3800, 1440], [3580, 1480], [3480, 1600], [3280, 1610], [3180, 1720], [3000, 1700], [2860, 1800], [2800, 1920], [2900, 2080], [3120, 2060], [3300, 2050], [3440, 2150], [3660, 2120], [3880, 2260], [3970, 2500], [3820, 2660], [3860, 2860], [4020, 3060], [3780, 3100], [3540, 2960], [3280, 3080], [3000, 3000], [2860, 2800], [2740, 2580], [2650, 2540], [2580, 2740], [2420, 2880], [2340, 3080], [2100, 3160], [1860, 3060], [1580, 3180], [1320, 3080], [1180, 2940], [900, 2920], [800, 2740], [580, 2620], [640, 2420], [540, 2240], [780, 2100], [660, 2020], [460, 1920], [380, 1660], [520, 1500], [430, 1280], [580, 1080], [540, 860]]);
// islands: [x, y, half width, half height]
export const ISLES = deepFreeze([[4120, 1250, 150, 190], [4260, 1120, 120, 90], [4040, 1430, 80, 80], [4340, 1720, 260, 84], [4180, 1810, 90, 96], [4530, 1790, 80, 110], [4470, 2220, 164, 156], [4180, 2120, 60, 40], [3760, 1800, 56, 36], [4640, 1400, 56, 40], [260, 2260, 92, 60], [340, 2380, 52, 36], [220, 1120, 60, 80], [3400, 280, 112, 52], [4120, 2480, 44, 32]]);
// ranges: the ridge line, its half width, its height 0..1
export const RANGES = deepFreeze([
  { line: [[1120, 880], [1520, 860], [1920, 910], [2440, 940], [2800, 800], [3180, 740]], width: 68, height: 0.8 },
  { line: [[840, 960], [800, 1200], [820, 1460], [840, 1720], [1120, 1800]], width: 92, height: 1.0 },
  { line: [[1140, 1120], [1180, 1360], [1140, 1580]], width: 68, height: 0.8 },
  { line: [[2720, 2100], [2780, 2320], [2800, 2580]], width: 76, height: 0.85 },
  { line: [[1400, 1920], [1720, 1940]], width: 60, height: 0.5 },
  { line: [[1520, 2600], [1700, 2580]], width: 48, height: 0.4 },
]);
export const RIVERS = deepFreeze([
  [[1180, 1220], [1400, 1280], [1520, 1480], [1760, 1500], [2020, 1480], [2120, 1600], [2360, 1600], [2580, 1780], [2800, 1800], [2940, 1810]],
  [[1580, 1920], [1560, 2200], [1580, 2400], [1800, 2600], [2000, 2600], [2080, 2840], [2180, 3120]],
  [[2820, 2400], [3000, 2480], [3320, 2500], [3380, 2660], [3360, 2900], [3400, 3080]],
  [[2840, 860], [3080, 1040], [3120, 1280], [3300, 1480], [3330, 1640]],
]);
export const LAKE = deepFreeze({ x: 3250, y: 1472, rx: 70, ry: 32 });

/** The region id of a place, or null for anything else (a newer save, a typo). @param {string} id @returns {string | null} */
export function regionOf(id) {
  return typeof id === 'string' && Object.hasOwn(PLACES, id) ? PLACES[id][0] : null;
}
/** Where a place stands, or null. @param {string} id @returns {[number, number] | null} */
export function placeAt(id) {
  return typeof id === 'string' && Object.hasOwn(PLACES, id) ? [PLACES[id][1], PLACES[id][2]] : null;
}
/** The ids of a region's places, or [] for an unknown region. @param {string} region @returns {string[]} */
export function placesIn(region) {
  return Object.keys(PLACES).filter((id) => PLACES[id][0] === region);
}

// Ways between places. `road` and `boat` are real (signposts, and they open worlds); `path` is drawn only (border posts, the Park's
// archway); `secret` is drawn once the secret place is found; `beam` is a glow. Only `road` and `boat` count in openFrom.
/** @typedef {{ id: string, from: string, to: string, kind: 'road' | 'boat' | 'path' | 'secret' | 'beam', via?: readonly (readonly [number, number])[] }} Road */
/** @param {string} from @param {string} to @param {Road['kind']} kind @param {[number, number][]} [via] @returns {Road} */
const row = (from, to, kind, via) => (via ? { id: `${from}-${to}`, from, to, kind, via } : { id: `${from}-${to}`, from, to, kind });
const DOCKS_OUT = /** @type {[number, number][]} */ ([[3040, 1910], [3400, 1970], [3700, 1980]]);

/** @type {readonly Road[]} */
export const ROADS = deepFreeze([
  row('neighborhood', 'park', 'road'), row('neighborhood', 'roofs', 'road'), row('neighborhood', 'market', 'road'), row('neighborhood', 'house', 'road'), row('neighborhood', 'docks', 'road'),
  row('park', 'fair', 'road'), row('park', 'farm', 'road', [[2800, 1380]]),
  row('roofs', 'gorge', 'road'), row('house', 'woods', 'road'), row('river', 'treehouse', 'road'), row('treehouse', 'granite', 'road'),
  row('granite', 'hillpath', 'road'), row('hillpath', 'bonebrook', 'road'), row('bonebrook', 'savanna', 'road'),
  row('farm', 'hollow', 'road'), row('farm', 'lakefen', 'road'), row('lakefen', 'seaside', 'road'), row('seaside', 'lighthouse', 'road'),
  row('gorge', 'alpine', 'road'), row('alpine', 'fjord', 'road'), row('fjord', 'aurora', 'road', [[1850, 840], [1730, 936], [1580, 800]]),
  row('market', 'souk', 'road'), row('souk', 'canyon', 'road'), row('canyon', 'arches', 'road'), row('canyon', 'sunreed', 'road'),
  row('arches', 'savanna', 'road', [[1320, 2150]]), row('savanna', 'wattle', 'road'), row('savanna', 'dunes', 'road'),
  row('docks', 'bamboo', 'road'), row('bamboo', 'floatingmarket', 'road'), row('floatingmarket', 'cenote', 'road'), row('cenote', 'nightmarket', 'road'),
  // worlds to come
  row('alpine', 'kettle', 'road'), row('hollow', 'himalayantrail', 'road'), row('hollow', 'steppe', 'road'),
  row('granite', 'scottishhighlands', 'road'), row('granite', 'starobservatory', 'road'),
  row('hillpath', 'redwoodfog', 'road'), row('hillpath', 'templegarden', 'road'),
  row('park', 'tinytown', 'road'), row('farm', 'lavender', 'road'), row('lakefen', 'railwayhalt', 'road'),
  row('bamboo', 'tidepoolcove', 'road'), row('arches', 'redrockdesert', 'road'), row('canyon', 'tumbleford', 'road'),
  row('dunes', 'chimneyvale', 'road'), row('floatingmarket', 'mangroveboardwalk', 'road'), row('farm', 'scentmeadow', 'road'),
  // boats
  row('docks', 'seaside', 'boat', [[3000, 1780], [3240, 1700]]),
  row('docks', 'windisle', 'boat', [...DOCKS_OUT, [3920, 2140], [4160, 2250]]),
  row('docks', 'piratecove', 'boat', [...DOCKS_OUT, [3920, 1860], [4120, 1760]]),
  row('lighthouse', 'kettlequay', 'boat', [[3970, 1230]]),
  // paths: the Park's archway, and the clan lands' border posts (BORDER_POSTS, src/borderposts.js)
  row('park', 'greenhouse', 'path'),
  row('neighborhood', 'woods', 'path'), row('neighborhood', 'moor', 'path'), row('neighborhood', 'river', 'path'),
  row('woods', 'river', 'path'), row('woods', 'moor', 'path'), row('river', 'pines', 'path'),
  row('moor', 'gorge', 'path'), row('moor', 'pines', 'path'), row('gorge', 'neighborhood', 'path'),
  // secret
  row('hollow', 'snowville', 'secret'), row('treehouse', 'crystal', 'secret'), row('greenhouse', 'venice', 'secret'), row('nightmarket', 'jungle', 'secret'), row('docks', 'reef', 'secret'),
  // beams
  row('treehouse', 'skyreach', 'beam'), row('park', 'moon', 'beam'),
]);

// Places a road must never open: the paid places and the clan lands, as they are today.
export const TODAY_ONLY = deepFreeze(['neighborhood', 'park', 'farm', 'fair', 'roofs', 'market', 'house', 'docks', 'seaside', 'lighthouse', 'greenhouse', 'skyreach', 'woods', 'river', 'moor', 'pines', 'gorge']);

/** Steps from the neighborhood over road, boat, path and beam rows. @type {Map<string, number>} */
const STEPS = new Map([['neighborhood', 0]]);
for (let queue = ['neighborhood']; queue.length;) {
  const next = [];
  for (const at of queue) {
    for (const r of ROADS) {
      if (r.kind === 'secret') continue;
      const other = r.from === at ? r.to : r.to === at ? r.from : null;
      if (other && !STEPS.has(other)) { STEPS.set(other, /** @type {number} */ (STEPS.get(at)) + 1); next.push(other); }
    }
  }
  queue = next;
}

/**
 * The worlds a signpost in `id` may point to by road or boat, the way from home first. Empty for an unknown id, a paid place, a clan
 * land, a secret place or a World Tour stop. Never a secret place, never a world `shown` refuses.
 * @param {string} id @param {(id: string) => boolean} shown @returns {string[]}
 */
export function openFrom(id, shown) {
  if (typeof id !== 'string' || !Object.hasOwn(PLACES, id)) return [];
  if (TODAY_ONLY.includes(id) || SECRET_IDS.includes(id) || TOUR_IDS.includes(id)) return [];
  /** @type {string[]} */
  const out = [];
  for (const r of ROADS) {
    if (r.kind !== 'road' && r.kind !== 'boat') continue;
    const other = r.from === id ? r.to : r.to === id ? r.from : null;
    if (!other || SECRET_IDS.includes(other) || out.includes(other) || !shown(other)) continue;
    out.push(other);
  }
  return out
    .map((o, i) => ({ o, i }))
    .sort((a, b) => (STEPS.get(a.o) ?? Infinity) - (STEPS.get(b.o) ?? Infinity) || a.i - b.i)
    .map((e) => e.o);
}
