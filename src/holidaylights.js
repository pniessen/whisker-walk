// "Light the Lights" (docs/superpowers/specs/2026-12-03-light-the-lights-design.md, sections 9 and 10): the pure rules.
// Finishing things earns sparks; a place needs SPARKS_PER_PLACE of them to be fully lit; places fully lit earn the four Winter
// Lights pieces. The save holds { winter2026: { <areaId>: 0..3 } }. No THREE, no DOM, no imports.

export const SPARKS_A_WALK = 3;
export const SPARKS_PER_PLACE = 3;
// Places fully lit -> the winter piece bits 0..3 (Lantern Charm, Snow Cap, Light-string Scarf, Star Topper Halo).
export const PIECE_AT = Object.freeze([1, 3, 6, 10]);

// The discovery types that count, each its own kind (once a walk): the hand-built jobs and games, and the errand of the day.
const SPARK_TYPES = Object.freeze([
  'farmjob', 'marketjob', 'lighthousejob', 'greenhousejob', 'placejob', 'fairgame',
  'reefjob', 'moonjob', 'cavejob', 'deepjob', 'snowjob', 'treejob', 'junglejob',
]);
// Every kind a walk can count, so a walk's tally is the number of these it has marked.
export const SPARK_KINDS = Object.freeze([...SPARK_TYPES, 'quest', 'race', 'story', 'find']);

// sparkKind({ type, key, repeat }) -> the kind it counts as, or null (moments, goals, finds and the rest never spark).
export function sparkKind({ type, key, repeat } = /** @type {{ type?: string, key?: string, repeat?: boolean }} */ ({})) {
  if (type && SPARK_TYPES.includes(type)) return type;
  if (type === 'quest') return repeat ? null : 'quest';
  if (key === 'race-done' || key === 'errand-race') return 'race'; // (the race is a goal with jobs off, an errand with them on)
  return null;
}

/** @param {unknown} id */
const idOk = (id) => typeof id === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(id);
const third = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, SPARKS_PER_PLACE) : 0);

// litThirds(winterMap, area) -> 0..3.
export function litThirds(winterMap, area) {
  return winterMap && typeof winterMap === 'object' && Object.hasOwn(winterMap, area) ? third(winterMap[area]) : 0;
}
// placesFullyLit(winterMap) -> how many places have all three thirds.
export function placesFullyLit(winterMap) {
  if (!winterMap || typeof winterMap !== 'object') return 0;
  return Object.keys(winterMap).filter((a) => litThirds(winterMap, a) >= SPARKS_PER_PLACE).length;
}
// piecesDue(winterMap) -> the winter piece bits her lit places have earned, in order.
export function piecesDue(winterMap) {
  const n = placesFullyLit(winterMap);
  return PIECE_AT.flatMap((at, bit) => (n >= at ? [bit] : []));
}

// sanitizeWinterMap(v, known) -> { <area>: 1..3 }: own keys of a safe shape (and in `known` when given), each cut to 0..3, zeros and
// anything else dropped; at most `max` places.
/** @param {unknown} v @param {Set<string> | null} [known] @param {number} [max] @returns {Record<string, number>} */
export function sanitizeWinterMap(v, known = null, max = 64) {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  let n = 0;
  for (const key of Object.keys(v)) {
    if (n >= max) break;
    if (!idOk(key) || (known && !known.has(key))) continue;
    const c = third(Number(v[key]));
    if (c < 1) continue;
    out[key] = c;
    n += 1;
  }
  return out;
}
// mergeWinterMaps(a, b, known) -> the larger of each place's count.
/** @param {unknown} a @param {unknown} b @param {Set<string> | null} [known] */
export function mergeWinterMaps(a, b, known = null) {
  const x = sanitizeWinterMap(a, known), y = sanitizeWinterMap(b, known), out = {};
  for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) out[key] = Math.max(x[key] ?? 0, y[key] ?? 0);
  return out;
}

// applySparks(winterMap, area, n) -> { map, lit, full }: up to n sparks applied to `area` (a new map; lit is how many took; full
// is true when this made the place fully lit).
export function applySparks(winterMap, area, n) {
  const before = litThirds(winterMap, area);
  const add = Math.max(0, Math.min(Math.floor(Number(n)) || 0, SPARKS_PER_PLACE - before));
  const map = add > 0 ? { ...sanitizeWinterMap(winterMap), [area]: before + add } : winterMap;
  return { map, lit: add, full: before < SPARKS_PER_PLACE && before + add >= SPARKS_PER_PLACE };
}
