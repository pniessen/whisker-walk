// Wattle Creek (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot and route comes from
// australialifeplan.js; this file adds only how they move: Dusty's short graze route there and back, the mob's seeded loop across the red plain (a slow walk with a long graze at each stop),
// the kookaburra changing perch now and then, the koalas asleep in their forks, the cows standing. Under reduced motion T stays at STILL_T, so everything holds still. Animals only: nothing
// chases, flees, is hurt or is ridden, and the cat changes where nobody stands (the animals only look at her). Sound spots map to EXISTING sounds only (src/audiosounds.js).
import * as L from './australialifeplan.js';
import { hash01 } from './hashmath.js';
import { groveGums, GROVE, australiaColliders, inWater } from './australiaplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind takes notice. The plan gives the spots, not the radii; these are this slice's (all gentle: a look, never a flight). */
export const NOTICE = Object.freeze({ dusty: 9, roo: 8, cow: 6, kookaburra: 8, koala: 0 });
export const SPEED = Object.freeze({ dusty: 0.5, roo: 0.55 });
export const GRAZE = 7; // seconds a walker stands grazing at each stop
export const SOUND_REACH = 9;
export const SOUND_PERIOD = 14; // seconds between one spot's sounds while the cat is near it
export const PERCH_SECONDS = 45; // the kookaburra moves to the next perch this often
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume, pitch]. The two laughs are the existing trill, low and soft (never the famous tune); the windmill creaks; the wind is the area's ambience (null). */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number, number?] | null)[]} */ ([['trill', 0.35, 0.8], ['trill', 0.2, 0.7], ['creak', 0.5], null]));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`; 0 for no cat or no reach). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat && reach > 0 ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean, led?: boolean }} Pose */
/**
 * Along a path of stops at `speed`, standing GRAZE seconds at each; `loop` closes it into a ring, otherwise it goes there and back. `phase` (seconds) offsets the start so a group is not in step.
 * Fills `out`.
 */
export function routePose(/** @type {readonly { x: number, z: number }[]} */ stops, /** @type {number} */ speed, /** @type {boolean} */ loop, /** @type {number} */ T, /** @type {number} */ phase, /** @type {Pose} */ out) {
  const path = loop ? [...stops, stops[0]] : [...stops, ...stops.slice(0, -1).reverse()];
  const legs = [];
  for (let i = 1; i < path.length; i++) legs.push(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) / speed);
  const cycle = legs.reduce((a, b) => a + b + GRAZE, 0);
  let t = (((T + phase) % cycle) + cycle) % cycle, i = 0;
  while (i < legs.length - 1 && t >= legs[i] + GRAZE) { t -= legs[i] + GRAZE; i++; }
  const a = path[i], b = path[i + 1], k = t >= legs[i] ? 1 : smooth(t / legs[i]);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  out.go = t > 0.01 && t < legs[i] - 0.01;
  return out;
}
/** Dusty: her spot first, then her short graze route (there and back); she starts at her spot. */
export const DUSTY_STOPS = Object.freeze([L.DUSTY.spot, ...L.DUSTY.route]);
/** True when a roo with offset (dx, dz) keeps clear (by the cat's width and a body) of every collider and the water along the whole loop. */
function loopClear(/** @type {number} */ dx, /** @type {number} */ dz, /** @type {{ x: number, z: number, r: number }[]} */ cols) {
  const path = [...L.MOB_ROUTE, L.MOB_ROUTE[0]];
  for (let i = 1; i < path.length; i++) {
    const n = Math.ceil(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    for (let k = 0; k <= n; k++) {
      const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / n + dx, z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / n + dz;
      if (inWater(x, z) || cols.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.1)) return false;
    }
  }
  return true;
}
/** The six roos: a seeded little offset each from the route (so the mob is a loose group, not a line), picked from seeded tries so the whole loop is clear of every solid thing, and a seeded start. Never random at run time. */
export const MOB = Object.freeze(Array.from({ length: L.LIFE_COUNTS.roos }, (_, i) => {
  const cols = australiaColliders();
  let dx = 0, dz = 0;
  for (let t = 0; t < 60; t++) { dx = (hash01(i, 1 + t * 2, 7101) - 0.5) * 2.4; dz = (hash01(i, 2 + t * 2, 7101) - 0.5) * 2.4; if (loopClear(dx, dz, cols)) break; if (t === 59) { dx = 0; dz = 0; } }
  return Object.freeze({ i, dx, dz, phase: i * 9.5 + hash01(i, 3, 7101) * 4 });
}));
/** A roo's place at T (the mob's loop plus its own offset). Fills `out`. */
export function rooPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {Pose} */ out) {
  const m = MOB[i];
  routePose(L.MOB_ROUTE, SPEED.roo, true, T, m.phase, out);
  out.x += m.dx; out.z += m.dz;
  return out;
}
/** The perch the kookaburra is on at T (an index into the plan's KOOKABURRA). */
export const perchAt = (/** @type {number} */ T) => Math.floor(Math.max(0, T) / PERCH_SECONDS) % L.KOOKABURRA.length;
/** The four koalas' forks: on the first four grove gums, a half-trunk toward the grove's middle, 1.8 to 2.4 m up (always in a tree, never reachable: they are above the cat). Fills { x, y, z, yaw }. */
export function koalaFork(/** @type {number} */ i) {
  const g = groveGums()[i % Math.max(1, groveGums().length)] ?? { x: 0, z: 0, s: 2 };
  const a = Math.atan2(g.z - GROVE.z, g.x - GROVE.x) + Math.PI; // toward the grove's middle
  const r = 0.55 * g.s;
  return { x: g.x + Math.cos(a) * r, y: 1.8 + hash01(i, 4, 7102) * 0.6, z: g.z + Math.sin(a) * r, yaw: a + Math.PI / 2 };
}
/** The sound spots within SOUND_REACH of the cat that ring a sound (indexes into the plan's SOUND_SPOTS). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (SOUND_OF[i] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}

export const FOLLOW_SPEED = 3; // metres a second a roo walks to the place the story gives it (a hurry-up walk, never a flight)
/** Eases a held spot `cur` ({ x, z }, NaN at first: it starts where the pose is) toward `want` by up to FOLLOW_SPEED * dt (dt 0: arrives at once), then writes it to `out`; the roo faces the way it walks. */
export function easeTo(/** @type {{ x: number, z: number }} */ cur, /** @type {{ x: number, z: number }} */ want, /** @type {number} */ dt, /** @type {Pose} */ out) {
  if (Number.isNaN(cur.x)) { cur.x = out.x; cur.z = out.z; }
  const d = Math.hypot(want.x - cur.x, want.z - cur.z), step = dt > 0 ? Math.min(d, FOLLOW_SPEED * dt) : d;
  if (d > 0.001 && step > 0) { out.yaw = Math.atan2(want.x - cur.x, want.z - cur.z); cur.x += ((want.x - cur.x) / d) * step; cur.z += ((want.z - cur.z) / d) * step; }
  out.x = cur.x; out.z = cur.z; out.go = d > 0.05 && dt > 0; out.led = true;
  return out;
}
