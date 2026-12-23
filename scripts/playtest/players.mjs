// The three players of every item (docs/playtest.md):
//   careful    player.md: a child who reads everything and keeps at it
//   impatient  player-impatient.md: a child who skims (the words reach it cut to their first few), goes for the nearest thing and gives up when bored
//   control    player-control.md: NOT a newcomer. It is told each step and where its goal is (the GUIDE, made from the story's, job's or errand's
//              own data), so a step it cannot finish is a harness fault or a broken game. Its runs are never mixed with the newcomers'.
// The two newcomers are told nothing but what the game shows.
import { ERRAND_SPOTS } from '../../src/errands/spots.js';
import { END_SPOTS } from '../../src/world/scentmeadowtrailplan.js';
import { approachFor, nextWaypoint, waypointsFor } from './walkthroughs.mjs';

export const PLAYERS = Object.freeze({
  careful: { prompt: 'player.md', giveUp: false, guide: false, skim: 0 },
  impatient: { prompt: 'player-impatient.md', giveUp: true, guide: false, skim: 5 },
  control: { prompt: 'player-control.md', giveUp: false, guide: true, skim: 0 },
});
export const PLAYER_KINDS = Object.freeze(/** @type {(keyof typeof PLAYERS)[]} */ (Object.keys(PLAYERS)));

/** A skimming child's reading of a line: its first `n` words. */
export function skim(/** @type {string} */ line, /** @type {number} */ n) {
  const words = String(line).split(/\s+/).filter(Boolean);
  return words.length > n ? `${words.slice(0, n).join(' ')} …` : words.join(' ');
}

/** Where a point is from the cat, as the camera looks (yaw 0 looks along -z): metres, degrees to turn (right is +), and height. */
export function bearing(/** @type {{ x: number, y?: number, z: number }} */ cat, /** @type {number} */ yaw, /** @type {{ x: number, z: number, level?: number | null }} */ goal) {
  const dx = goal.x - cat.x, dz = goal.z - cat.z;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const deg = Math.round((Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) * 180) / Math.PI);
  return { metres: Math.round(Math.hypot(dx, dz) * 10) / 10, deg, up: goal.level === null || goal.level === undefined ? null : Math.round((goal.level - (cat.y ?? 0)) * 10) / 10 };
}
const way = (/** @type {number} */ deg) => (Math.abs(deg) <= 12 ? 'straight ahead' : Math.abs(deg) >= 160 ? `behind you (turn about ${Math.abs(deg)} degrees)` : `turn ${deg > 0 ? 'right' : 'left'} about ${Math.abs(deg)} degrees`);
export function whereWords(/** @type {any} */ cat, /** @type {number} */ yaw, /** @type {any} */ goal) {
  if (!cat || !goal) return 'no place given';
  const b = bearing(cat, yaw ?? 0, goal);
  if (b.metres < 2) return `you are there (${b.metres} m)`;
  return `${b.metres} m away, ${way(b.deg)}${b.up !== null && Math.abs(b.up) > 1 ? `, ${b.up > 0 ? `${b.up} m above you` : `${-b.up} m below you`}` : ''}`;
}

const ERRAND_HOW = Object.freeze({
  race: 'Walk into the flag at the start; then go through the hoops in order (the next one glows) to the finish.',
  hop: 'Walk onto the chalk mark at the start; then go through the five hoops in order, jumping (space) up to the high ones.',
  sniff: 'Walk onto the scent mark at the start; then follow the pale paw prints to their end, where something hidden shows.',
  stalk: 'Walk into the long grass at the start; a small creature sits a few metres off: creep up to it (hold shift and w together) until you are right beside it.',
  lend: 'Walk to the parcel at the start and pick it up (E); carry it to the one who is waiting at the goal and press E there.',
  brave: 'Walk onto the paw mark at the start; then go all the way out to the far mark and back.',
});

/** Where each job's trouble waits before it is noticed (the game's own troubleAnchor), by job id: filled by loadJobStarts(). */
const JOB_STARTS = /** @type {Map<string, { x: number, z: number }>} */ (new Map());
/** Reads a place's recipes for where their troubles wait (before a job is noticed the seam has no step, so no aim: the first control runs were told "no place", 2026-12-22). */
export async function loadJobStarts(/** @type {string} */ place) {
  const [{ troubleAnchor }, jobs] = await Promise.all([import('../../src/jobs/notice.js'), import('../../src/jobs/index.js')]);
  await jobs.loadPlace(place);
  for (const r of /** @type {any} */ (jobs.RECIPES_BY_PLACE)[place] ?? []) { const at = troubleAnchor(r); if (at) JOB_STARTS.set(r.id, at); }
}

/** Scent Meadow: the end of the nearest trail not yet found (where to sit or press E), or null once the family has gathered. */
function nextScentEnd(/** @type {any} */ raw) {
  const sc = raw.scent;
  if (!sc || sc.gathered || !raw.cat) return null;
  const left = Object.keys(END_SPOTS).filter((k) => !sc.found?.[k]);
  const d = (/** @type {string} */ k) => Math.hypot(/** @type {any} */ (END_SPOTS)[k].cat.x - raw.cat.x, /** @type {any} */ (END_SPOTS)[k].cat.z - raw.cat.z);
  left.sort((a, b) => d(a) - d(b));
  return left.length ? /** @type {any} */ (END_SPOTS)[left[0]].cat : null;
}

/** The point the control player is walking to now (the step's goal, or an errand's start or end), or null. */
export function goalFor(/** @type {import('./items.mjs').Item} */ item, /** @type {any} */ raw) {
  if (item.watch.type === 'story') return raw.story?.key && !raw.story.told ? raw.story.goal : null;
  if (item.watch.type === 'scent') return nextScentEnd(raw);
  if (item.watch.type === 'job') return raw.job ? raw.aim ?? null : JOB_STARTS.get(item.watch.job) ?? null;
  if (item.watch.type === 'errand') {
    const spot = /** @type {any} */ (ERRAND_SPOTS)[item.place]?.[item.watch.kind];
    const state = raw.errands?.[item.watch.kind];
    if (state === 'running' && item.watch.kind === 'race' && raw.raceNext) return raw.raceNext; // (the race's hoops are laid out at its start: the next one)
    if (state === 'running' && item.watch.kind === 'sniff' && raw.sniffTo) return raw.sniffTo; // (the trail's end, picked at its start)
    return (state === 'running' || state === 'carrying') ? spot?.to ?? null : spot ?? null;
  }
  return null;
}

/**
 * A point `ahead` metres further along the route than the point of the route nearest the cat (the route runs from near her to the goal),
 * so a walker that keeps heading for it stays on the way (a bridge, a stair) instead of cutting a corner. -> null when the route is straight.
 */
export function aheadOn(/** @type {{ x: number, z: number }[] | null} */ route, /** @type {{ x: number, z: number }} */ cat, ahead = 4) {
  if (!route || route.length < 2 || !cat) return null;
  let best = { d: Infinity, i: 0, t: 0 };
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i], b = route[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
    const t = Math.max(0, Math.min(1, ((cat.x - a.x) * (b.x - a.x) + (cat.z - a.z) * (b.z - a.z)) / (len * len)));
    const d = Math.hypot(a.x + (b.x - a.x) * t - cat.x, a.z + (b.z - a.z) * t - cat.z);
    if (d < best.d) best = { d, i, t };
  }
  let left = ahead;
  for (let i = best.i, t = best.t; i < route.length - 1; i++, t = 0) {
    const a = route[i], b = route[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    const rest = len * (1 - t);
    if (rest >= left) { const k = t + left / (len || 1); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }
    left -= rest;
  }
  return route.at(-1) ?? null;
}

const WALK_MPS = 4.5; // the cat's walking speed, measured from the runs' own positions (about 4.3 to 5 m a second)
const LEG_M = 6; // how far along a winding route one move goes: short enough to keep to a bridge or a stair

/**
 * The one move to make now, first in the guide: turn so many degrees, then hold w so long. The first control runs headed
 * straight at a far goal (round 1 of 2026-12-22) and fell off a bank, so a winding way is given a leg at a time.
 * @param {any} raw @param {{ x: number, z: number }[] | null} route @param {any} via @param {any} goal
 */
export function nextMove(raw, route, via, goal) {
  const m = moveFor(raw, route, via, goal);
  if (!m) return '';
  if (m.there) return 'NEXT MOVE: you are at the goal. Press the key the game shows (or wait a moment if none shows).\n';
  const turn = Math.abs(m.deg) <= 12 ? 'no turn needed' : `turn ${m.deg > 0 ? 'right' : 'left'} ${Math.abs(m.deg)} degrees`;
  return `NEXT MOVE (the go tool does it for you): ${turn}, then hold w for ${m.secs} seconds (${m.metres} m${m.leg ? ', one leg of a winding way' : ''}).\n`;
}
/**
 * The next move as numbers: degrees to turn (right +), seconds to hold w; `there` when the cat is at the goal. The go tool makes it from a
 * fresh state, because the camera is still swinging behind the cat after a walk and a turn told from the last picture came out tens of degrees off.
 * @param {any} raw @param {{ x: number, z: number }[] | null} route @param {any} via @param {any} goal
 */
export function moveFor(raw, route, via, goal) {
  if (!raw?.cat || !goal) return null;
  const leg = route && route.length >= 2 ? aheadOn([{ x: raw.cat.x, z: raw.cat.z }, ...route], raw.cat, LEG_M) : null;
  const to = leg ?? via ?? goal;
  const b = bearing(raw.cat, raw.view ?? 0, to);
  if (!leg && !via && b.metres < 2) return { there: true, deg: 0, secs: 0, metres: b.metres, leg: false };
  return { there: false, deg: b.deg, secs: Math.max(0.25, Math.min(4, Math.round((b.metres / WALK_MPS) * 100) / 100)), metres: b.metres, leg: !!leg };
}

/**
 * The control player's GUIDE for the item, from the judge's state (never shown to a newcomer): the next move first, then the step and its goal.
 * @param {import('./items.mjs').Item} item @param {any} raw the seam's state @param {{ x: number, z: number }[] | null} [route] the way to walkTarget()
 */
export function guideFor(item, raw, route = null, via = null, aim = /** @type {{ goal?: any, follow?: boolean } | null} */ (null)) {
  const up = via ? ` The way goes first by ${via.what}${via.n ? ` (waypoint ${via.n} of ${via.of})` : ''}.` : '';
  const follow = aim?.follow ? ' (A follow step: keep a few metres behind the animal; the go tool creeps after it.)' : '';
  return `${nextMove(raw, route, via, aim?.goal ?? goalFor(item, raw))}${guideLine(item, raw)}${up}${follow}`;
}

/** The point the control and the pilot walk to now: the walkthrough's next waypoint (a raised goal), else the goal itself. */
export function walkTarget(/** @type {import('./items.mjs').Item} */ item, /** @type {any} */ raw, /** @type {Map<string, number>} */ memo) {
  const goal = goalFor(item, raw);
  const key = item.watch.type === 'story' ? raw.story?.key : item.watch.type === 'job' ? `${raw.job}.${raw.index}` : null;
  const list = goal && raw.cat ? waypointsFor(item.world ?? item.place, key, goal, raw.cat) : null;
  // a search step (three ripples) is several spots, all to be walked up to: they count as waypoints, in the recipe's own order
  const spots = item.watch.type === 'job' && raw.job && raw.items?.length && raw.cat ? raw.items.map((/** @type {any} */ p, /** @type {number} */ i) => ({ ...p, what: `spot ${i + 1} to walk up to` })) : null;
  // a follow step (the pigeons, the pika): the animal moves on only while she keeps behind it, so she aims 3.5 m short of where it is now
  if (item.watch.type === 'job' && raw.mover && raw.cat && raw.steps?.[raw.index] === 'follow') {
    const dx = raw.mover.x - raw.cat.x, dz = raw.mover.z - raw.cat.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - 3.5) / d;
    const behind = { x: raw.cat.x + dx * k, z: raw.cat.z + dz * k };
    return { goal: behind, via: null, to: behind, follow: true };
  }
  // below the world's one way up (Castle Hill's winding path): a point a few metres along it, as a waypoint with no route of its own (n 0)
  const up = goal ? approachFor(item.world ?? item.place, raw.cat) : null;
  // (off the path by more than a metre, the point is only 2 m on, so the move steers back onto it instead of running beside it: second control run)
  const nearest = up ? aheadOn(up.path, raw.cat, 0) : null;
  const along = up ? aheadOn(up.path, raw.cat, nearest && Math.hypot(nearest.x - raw.cat.x, nearest.z - raw.cat.z) > 1 ? 2 : LEG_M) : null;
  if (up && along) { const via = { ...along, what: up.what, n: 0, of: 0 }; return { goal, via, to: via }; }
  const via = list ? nextWaypoint(list, raw.cat, memo, String(key)) : spots ? nextWaypoint(spots, raw.cat, memo, `${key}.spots`) : null;
  return { goal, via, to: via ?? goal };
}
function guideLine(/** @type {import('./items.mjs').Item} */ item, /** @type {any} */ raw) {
  const cat = raw.cat, yaw = raw.view ?? 0;
  if (item.watch.type === 'story') {
    const s = raw.story;
    if (!s) return 'GUIDE: no story is running on this walk.';
    if (s.told) return 'GUIDE: the story is told. Nothing more to do.';
    if (!s.key) return 'GUIDE: the story names no step just now (something may be playing: wait or look around).';
    const take = (s.take ?? []).filter(Boolean).map((/** @type {any} */ t) => whereWords(cat, yaw, t));
    return `GUIDE: the step now is "${s.words ?? s.key}". Its goal: ${whereWords(cat, yaw, { ...s.goal, level: s.level })}.${take.length ? ` Things to take: ${take.join('; ')}.` : ''} At the goal, press the key the game shows.`;
  }
  if (item.watch.type === 'scent') {
    const goal = nextScentEnd(raw);
    if (!goal) return raw.scent?.gathered ? 'GUIDE: the family has gathered at the rug. Nothing more to do.' : 'GUIDE: all three trails are found. Wait a few seconds: the family comes to the rug.';
    return `GUIDE: three smell trails lead from the gate to a leaf bed, a haystack door and a picnic basket. At each end sit still, or press E when the button shows. The next end: ${whereWords(cat, yaw, goal)}.`;
  }
  if (item.watch.type === 'job') {
    const meant = raw.job === item.watch.job ? raw.meant?.[raw.index] : null;
    const what = meant ? meant.replace('{Act}', 'Press E') : 'Find who needs help: walk to the goal and stand still there a moment; the job starts there.';
    return `GUIDE: ${what} Goal: ${whereWords(cat, yaw, goalFor(item, raw))}.`;
  }
  if (item.watch.type === 'errand') {
    const kind = item.watch.kind;
    const spot = /** @type {any} */ (ERRAND_SPOTS)[item.place]?.[kind];
    const state = raw.errands?.[kind];
    const how = ERRAND_HOW[/** @type {keyof typeof ERRAND_HOW} */ (kind)] ?? '';
    if (state === 'running' || state === 'carrying') {
      const goal = goalFor(item, raw);
      const hoops = kind === 'hop' && spot?.course ? ` The hoops, in order: ${spot.course.map((/** @type {any} */ h) => whereWords(cat, yaw, h)).join('; ')}.` : '';
      return `GUIDE: the errand is under way. ${how}${goal ? ` Goal: ${whereWords(cat, yaw, goal)}.` : ''}${hoops}`;
    }
    return `GUIDE: ${how} The start: ${whereWords(cat, yaw, spot)}.`;
  }
  return 'GUIDE: (none for this kind of item)';
}
