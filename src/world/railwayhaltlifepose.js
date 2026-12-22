// Railway Halt, slice 2: where the life IS. Pure functions of one clock T (seconds) and the cat's spot; no THREE, no clock, no random number (the seeded numbers are hash01). The numbers are
// railwayhaltlifeplan.js's; this file only moves things between them. Under reduced motion the life's T stays at STILL_T, so everything holds still. Nothing is solid, nothing chases, nothing frightens.
import { hash01 } from './hashmath.js';
import { STATIONMASTER_SPOT, HEN_BASKET, CASES_SPOT, SHEEP_SPOT, SOUND_SPOTS, TIMING } from './railwayhaltlifeplan.js';

/** The clock the life holds at under reduced motion: phase 0 of the timetable (the train in, the green flag up). */
export const STILL_T = 0;
/** The platform's height: the stationmaster, the hen's basket and the hat box stand on it. */
export const PLATFORM_Y = 0.4;

/** How near the cat must be before each one notices her (metres, the data's own radii). */
export const NOTICE = Object.freeze({ stationmaster: 8, hen: 6, sheep: 9 });

/** The extra luggage the plan has no spot for: a hat box beside the hen's basket on the platform, the trolley and the three cases' row by the office (all clear of the colliders, checked by the contract test). */
export const HAT_BOX = Object.freeze({ x: -12.8, z: -1.5, y: PLATFORM_Y });
export const TROLLEY = Object.freeze({ x: CASES_SPOT.x + 3.2, z: CASES_SPOT.z + 0.3, yaw: 0.2 });
/** The three cases stand in a row east from CASES_SPOT, each with a coloured tag (the carry job's later slice matches the tags to the van's stripes). */
export const CASES = Object.freeze([0, 1, 2].map((i) => Object.freeze({ x: CASES_SPOT.x + i * 0.85, z: CASES_SPOT.z, yaw: (i - 1) * 0.12, tag: [0xd8503a, 0x3a78c8, 0xe6b73a][i], body: [0x8a5a34, 0x5a6a4a, 0x7a4a5a][i], w: 0.62 - i * 0.04, h: 0.4 + i * 0.05 })));

/** The sheep's roaming spot's reach (m): it browses within this of SHEEP_SPOT, on the meadow side of the lane fence. */
export const SHEEP_ROAM = 0.9;

const phaseOf = (/** @type {number} */ T) => ((T % TIMING.periodS) + TIMING.periodS) % TIMING.periodS;
const yawTo = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz);
const near = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {number} */ r) => {
  if (!cat) return 0;
  const k = 1 - Math.hypot(cat.x - x, cat.z - z) / r;
  return k <= 0 ? 0 : k * k * (3 - 2 * k);
};
/** How strongly the cat is near (0..1, eased) a point within r metres; exported for the picture sheet and the test. */
export const notice = near;

/** The flag the stationmaster holds up: green while the train is in with its doors open (phase 1), red otherwise (the spec's section 5: the flags follow the timetable phase). */
export function flagAt(/** @type {number} */ T) { return phaseOf(T) < TIMING.dwellHaltS ? 'green' : 'red'; }

/** The stationmaster: a slow pace of 0.6 m along the platform walk by her doors, turning to face the cat within reach, her flag arm raised and waving a little more when the cat is near. */
export function stationmasterPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, arm: number, wave: number, walking: boolean }} */ out) {
  const x = STATIONMASTER_SPOT.x + 0.6 * Math.sin(T * 0.22), z = STATIONMASTER_SPOT.z;
  const k = near(x, z, cat, NOTICE.stationmaster);
  out.x = x; out.y = PLATFORM_Y; out.z = z;
  out.yaw = k > 0 && cat ? yawTo(cat.x - x, cat.z - z) : yawTo(Math.cos(T * 0.22) * 0.05, 1); // looks down the platform, or at the cat
  out.walking = k === 0 && Math.abs(Math.cos(T * 0.22)) > 0.35;
  out.arm = 1.25 + 0.2 * k; // the flag arm's lift from hanging (radians)
  out.wave = (0.1 + 0.18 * k) * Math.sin(T * 2.4);
  return out;
}

/** The hen in her basket: she pecks at the straw now and then (seeded beats) and turns her head to the cat within reach. */
export function henPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, peck: number, yaw: number, puff: number }} */ out) {
  const k = near(HEN_BASKET.x, HEN_BASKET.z, cat, NOTICE.hen);
  const beat = Math.floor(T / 3.1), on = hash01(beat, 1, 71) < 0.6 ? Math.max(0, Math.sin(((T / 3.1) % 1) * Math.PI * 3)) : 0;
  out.x = HEN_BASKET.x; out.y = PLATFORM_Y; out.z = HEN_BASKET.z;
  out.peck = k > 0.05 ? 0 : on * 0.55; // she looks up from pecking when someone comes
  out.yaw = k > 0 && cat ? yawTo(cat.x - HEN_BASKET.x, cat.z - HEN_BASKET.z) : Math.sin(T * 0.3) * 0.5;
  out.puff = 1 + 0.015 * Math.sin(T * 1.9);
  return out;
}

/** The sheep: browses in a slow ellipse by the lane fence (its route), head down; when the cat is within reach it lifts its head and turns to look, and keeps its place. It never comes nearer than its own ellipse. */
export function sheepPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, head: number, walking: boolean }} */ out) {
  const k = near(SHEEP_SPOT.x, SHEEP_SPOT.z, cat, NOTICE.sheep), s = hash01(3, 9, 83) * 6.28;
  const t = T * 0.06 + s;
  const x = SHEEP_SPOT.x + SHEEP_ROAM * Math.sin(t), z = SHEEP_SPOT.z + SHEEP_ROAM * 0.45 * Math.sin(t * 2);
  out.x = x; out.y = 0; out.z = z;
  const dx = SHEEP_ROAM * Math.cos(t), dz = SHEEP_ROAM * 0.9 * Math.cos(t * 2);
  out.yaw = k > 0 && cat ? yawTo(cat.x - x, cat.z - z) : yawTo(dx, dz);
  out.head = k > 0 ? 0.55 * k + 0.2 : Math.max(0, Math.sin(T * 0.5 + s)) * 0.15 - 0.45; // lifted when looking; down when grazing
  out.walking = k === 0;
  return out;
}

/** The existing sound each sound spot rings (audio.js's own calls: no new file), with its volume. The crossing bell rings only in the seconds the barriers would dip (the bell's window opens as the train runs out). */
export const SOUND_OF = Object.freeze(/** @type {Record<string, { call: string, volume: number, period: number }>} */ ({
  whistle: { call: 'peep', volume: 0.6, period: 12 },
  'hen-cluck': { call: 'cluck', volume: 0.7, period: 9 },
  'crossing-bell': { call: 'bell', volume: 0.6, period: 1.2 }, // rings fast, inside its window
  'box-bell': { call: 'bell', volume: 0.5, period: 14 },
}));
export const SOUND_NEAR = 7;

/** True while the crossing bell is allowed to ring: the bellDipS seconds from the train's start out (the barriers dip). */
export const bellWindow = (/** @type {number} */ T) => { const p = phaseOf(T); return p >= TIMING.dwellHaltS && p < TIMING.dwellHaltS + TIMING.bellDipS; };

/** The sound spots within SOUND_NEAR of the cat that may ring at clock T (indexes into the plan's SOUND_SPOTS). */
export function soundsDue(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
  if (!cat) return [];
  return SOUND_SPOTS.map((s, i) => (SOUND_OF[s.id] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_NEAR && (s.id !== 'crossing-bell' || bellWindow(T)) ? i : -1)).filter((i) => i >= 0);
}
