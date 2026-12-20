// Dev-switch worlds: a world that is built but not on the map yet is reached with ?<id>=1 in the address (a solo walk there, never in a room; walk.js beginWalkFromHomebase).
// One line per world; scripts/newworld.mjs adds it. Read at call time, never at import. Tiny on purpose: it is in the start-up download.
const SWITCHES = {
  hollow: (/** @type {URLSearchParams} */ q) => q.get('hollow') === '1',
  lakefen: (/** @type {URLSearchParams} */ q) => q.get('lakefen') === '1',
  arches: (/** @type {URLSearchParams} */ q) => q.get('arches') === '1',
  aurora: (/** @type {URLSearchParams} */ q) => q.get('aurora') === '1',
  venice: (/** @type {URLSearchParams} */ q) => q.get('venice') === '1',
  bonebrook: (/** @type {URLSearchParams} */ q) => q.get('bonebrook') === '1',
  savanna: (/** @type {URLSearchParams} */ q) => q.get('savanna') === '1',
  canallock: (/** @type {URLSearchParams} */ q) => q.get('canallock') === '1',
  canyon: (/** @type {URLSearchParams} */ q) => q.get('canyon') === '1',
  castlehill: (/** @type {URLSearchParams} */ q) => q.get('castlehill') === '1',
  clockbend: (/** @type {URLSearchParams} */ q) => q.get('clockbend') === '1',
  dunes: (/** @type {URLSearchParams} */ q) => q.get('dunes') === '1',
  floatingmarket: (/** @type {URLSearchParams} */ q) => q.get('floatingmarket') === '1',
  granite: (/** @type {URLSearchParams} */ q) => q.get('granite') === '1',
  greatwall: (/** @type {URLSearchParams} */ q) => q.get('greatwall') === '1',
  terraces: (/** @type {URLSearchParams} */ q) => q.get('terraces') === '1',
  windisle: (/** @type {URLSearchParams} */ q) => q.get('windisle') === '1',
  sunreed: (/** @type {URLSearchParams} */ q) => q.get('sunreed') === '1',
  nightmarket: (/** @type {URLSearchParams} */ q) => q.get('nightmarket') === '1',
  alpine: (/** @type {URLSearchParams} */ q) => q.get('alpine') === '1',
  fjord: (/** @type {URLSearchParams} */ q) => q.get('fjord') === '1',
  polder: (/** @type {URLSearchParams} */ q) => q.get('polder') === '1',
  chimneyvale: (/** @type {URLSearchParams} */ q) => q.get('chimneyvale') === '1',
  cenote: (/** @type {URLSearchParams} */ q) => q.get('cenote') === '1',
  kettle: (/** @type {URLSearchParams} */ q) => q.get('kettle') === '1',
  bamboo: (/** @type {URLSearchParams} */ q) => q.get('bamboo') === '1',
  silverleaf: (/** @type {URLSearchParams} */ q) => q.get('silverleaf') === '1',
  lavender: (/** @type {URLSearchParams} */ q) => q.get('lavender') === '1',
  wattle: (/** @type {URLSearchParams} */ q) => q.get('wattle') === '1',
  kettlequay: (/** @type {URLSearchParams} */ q) => q.get('kettlequay') === '1',
  souk: (/** @type {URLSearchParams} */ q) => q.get('souk') === '1',
};
/** The ids of every dev-switch world (the tests that list the places read them here). */
export const DEV_WORLD_IDS = Object.keys(SWITCHES);
/** The id of the dev-switch world the address names, or null. */
export function devWorldShortcut() {
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '');
    return Object.keys(SWITCHES).find((id) => /** @type {Record<string, (q: URLSearchParams) => boolean>} */ (SWITCHES)[id](q)) ?? null;
  } catch {
    return null;
  }
}
