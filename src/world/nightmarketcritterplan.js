// =============================================================================
// THE NIGHT MARKET'S WILD ANIMALS: THE PLAN. Three small animals that really live in a warm, wet East Asian market lane after dark, and nothing else: the Asian common toad (it sits in the wet gutters at the
// lane edges, where the lamps draw the moths), the house gecko (it clings to the lit window panes of the tenement walls, hunting the same moths) and the garden snail (it creeps the damp stone at the lane's edge).
// Pure data and pure functions (no THREE, no clock, no Math.random: the seeded stream and a hash of the spot). Placement is checked here, off every path, collider, story point and other creature, so a test can read it.
// A toad hops one short hop every so often and back; a gecko scuttles half a metre along its pane and back; a snail goes round a slow loop. Each one turns to look at the cat inside its radius: nothing runs,
// nothing startles, nothing is solid, nobody is ever in danger. North is -z; a ground creature faces +z at yaw 0; a gecko lies flat on its wall (its back toward the lane).
// =============================================================================
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './nightmarketplan.js';
import * as L from './nightmarketlifeplan.js';
import { CRATE, GRATE, BASKET, BELL_HID } from '../placestory/nightmarket/beats.js';

/** The walk second the wild animals hold under reduced motion (a quiet frame: nobody mid-hop, nobody mid-scuttle). */
export const CRITTER_STILL_T = 3.6;
export const TOAD_N = 3, GECKO_N = 3, SNAIL_N = 3;
/** How near the cat must be (metres) before an animal turns to look at her. */
export const NOTICE = Object.freeze({ toad: 2.6, gecko: 3.4, snail: 2.2 });
const HOP = 0.32, SCUTTLE = 0.4, LOOP = 0.34, HOP_S = 0.9, SCUTTLE_S = 1.1;

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const smooth = (/** @type {number} */ v) => { const t = v < 0 ? 0 : v > 1 ? 1 : v; return t * t * (3 - 2 * t); };

/** @typedef {{ x: number, z: number, yaw: number, phase: number, period: number, dx: number, dz: number }} Toad */
/** @typedef {{ x: number, y: number, z: number, nx: number, nz: number, roll: number, phase: number, period: number }} Gecko */
/** @typedef {{ x: number, z: number, yaw: number, phase: number }} Snail */

const AVOID = [...P.NIGHTMARKET_POIS, P.NIGHTMARKET_SPAWN, { x: P.LANTERN_TREE.x, z: P.LANTERN_TREE.z }, CRATE, GRATE, BASKET, BELL_HID, ...L.lifePoints()];
const COLLIDERS = P.nightMarketColliders();
/** Is (x, z) a place a ground animal may be: flat ground off every path, clear of colliders and every spot the game uses, inside the bounds. */
function groundOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ margin = 0.6) {
  const B = P.NIGHTMARKET_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.NIGHTMARKET_GROUND.y(x, z) !== 0 || P.pathGap(x, z) < 0.2 || P.pathGap(x, z) > 1.7) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + margin)) return false;
  return !AVOID.some((a) => Math.hypot(x - a.x, z - a.z) < 2.2);
}
/** A point on path group `g`'s segment `s` at `t` (0..1), `off` metres beyond its edge on side `side` (+1 or -1). */
function besidePath(/** @type {number} */ g, /** @type {number} */ s, /** @type {number} */ t, /** @type {number} */ off, /** @type {number} */ side) {
  const grp = P.PATHS[g], [ax, az, bx, bz] = grp.segs[s], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, d = grp.w / 2 + off;
  return { x: ax + (bx - ax) * t - dz * d * side, z: az + (bz - az) * t + dx * d * side };
}
/** @type {Toad[] | null} */ let toadsMemo = null;
/** @type {Snail[] | null} */ let snailsMemo = null;
/** @type {Gecko[] | null} */ let geckosMemo = null;
const apart = (/** @type {{ x: number, z: number }[]} */ list, /** @type {number} */ x, /** @type {number} */ z, d = 6) => list.every((o) => Math.hypot(o.x - x, o.z - z) >= d);

// Where each kind may live: [path group, segment, the stretch t0..t1 along it]. The toads take the gutters of the gate lane, the main lane's stall strip and the steam lane; the snails the main lane's far west,
// the tea alley and the square's edge.
const TOAD_HOMES = [[1, 0, 0.55, 0.75], [1, 0, 0.1, 0.25], [2, 0, 0.2, 0.7]];
const SNAIL_HOMES = [[1, 0, 0.4, 0.5], [1, 0, 0.7, 0.95], [1, 0, 0.3, 0.42]];

/** The toads: a home, a short hop direction (both ends checked), a yaw and a rhythm. */
export function toads() {
  if (toadsMemo) return toadsMemo;
  const rnd = mulberry32(0x70ad), out = /** @type {Toad[]} */ ([]);
  for (const [g, s, t0, t1] of TOAD_HOMES) {
    for (let tries = 0; tries < 400; tries++) {
      const side = rnd() < 0.5 ? -1 : 1, p = besidePath(g, s, t0 + rnd() * (t1 - t0), 0.25 + rnd() * 0.5, side), a = rnd() * Math.PI * 2, dx = Math.sin(a) * HOP, dz = Math.cos(a) * HOP;
      const ends = [[p.x, p.z], [p.x + dx, p.z + dz], [p.x + dx / 2, p.z + dz / 2]];
      if (!ends.every(([x, z]) => groundOk(x, z, 0.5)) || !apart(out, p.x, p.z)) continue;
      out.push(freeze({ x: round2(p.x), z: round2(p.z), yaw: round2(a), phase: round2(rnd() * 9), period: round2(9 + rnd() * 5), dx: round2(dx), dz: round2(dz) }));
      break;
    }
  }
  return (toadsMemo = out);
}

/** The snails: a home and a loop's phase; each goes slowly round a small loop (every point of it checked). */
export function snails() {
  if (snailsMemo) return snailsMemo;
  const rnd = mulberry32(0x5a11), out = /** @type {Snail[]} */ ([]);
  for (const [g, s, t0, t1] of SNAIL_HOMES) {
    for (let tries = 0; tries < 400; tries++) {
      const side = rnd() < 0.5 ? -1 : 1, p = besidePath(g, s, t0 + rnd() * (t1 - t0), 0.4 + rnd() * 0.25, side);
      let ok = apart([...out, ...toads()], p.x, p.z, 5);
      for (let k = 0; ok && k < 8; k++) ok = groundOk(p.x + Math.cos((k / 8) * Math.PI * 2) * LOOP, p.z + Math.sin((k / 8) * Math.PI * 2) * LOOP, 0.4);
      if (!ok) continue;
      out.push(freeze({ x: round2(p.x), z: round2(p.z), yaw: 0, phase: round2(rnd() * Math.PI * 2) }));
      break;
    }
  }
  return (snailsMemo = out);
}

/** The lit window panes of the tenement walls (the stage draws one on every wall face the same way: two metres and a bit apart, a hash decides which are dark), as { x, z, nx, nz } with the wall's outward way. */
function panes() {
  const B = P.NIGHTMARKET_BOUNDS, out = /** @type {{ x: number, z: number, nx: number, nz: number }[]} */ ([]);
  const row = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ nx, /** @type {number} */ nz) => {
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 2.4);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (hash01(x, z, 7) > 0.18) out.push({ x, z, nx, nz }); }
  };
  for (const bl of P.BLOCKS) {
    const w = bl.x1 - bl.x0, d = bl.z1 - bl.z0, h = bl.h ?? 4.2;
    if (h < 2) continue;
    if (bl.z0 > B.minZ + 0.1 && w > 3) row(bl.x0 + 0.5, bl.z0, bl.x1 - 0.5, bl.z0, 0, -1);
    if (bl.z1 < B.maxZ - 0.1 && w > 3) row(bl.x0 + 0.5, bl.z1, bl.x1 - 0.5, bl.z1, 0, 1);
    if (bl.x0 > B.minX + 0.1 && d > 3) row(bl.x0, bl.z0 + 0.5, bl.x0, bl.z1 - 0.5, -1, 0);
    if (bl.x1 < B.maxX - 0.1 && d > 3) row(bl.x1, bl.z0 + 0.5, bl.x1, bl.z1 - 0.5, 1, 0);
  }
  return out;
}

/** The geckos: each on a lit pane that looks onto a lane, away from every stall's awning, far from each other. The pane's glow is behind it. */
export function geckos() {
  if (geckosMemo) return geckosMemo;
  const rnd = mulberry32(0x6e55), out = /** @type {Gecko[]} */ ([]);
  const cand = panes().filter((p) => {
    const gap = P.pathGap(p.x + p.nx * 1.2, p.z + p.nz * 1.2);
    return gap > -0.5 && gap < 1.0 && P.STALLS.every((s) => Math.hypot(p.x - s.x, p.z - s.z) > 2.6) && !AVOID.some((a) => Math.hypot(p.x + p.nx * 1.5 - a.x, p.z + p.nz * 1.5 - a.z) < 1.6)
      && Math.abs(p.x - P.NIGHTMARKET_SPAWN.x) + Math.abs(p.z - P.NIGHTMARKET_SPAWN.z) > 5 && P.NIGHTMARKET_GROUND.y(p.x + p.nx * 1.2, p.z + p.nz * 1.2) === 0;
  });
  const want = [(/** @type {{ x: number, z: number }} */ p) => p.x > -6 && p.x < 6 && p.z > 8, (/** @type {{ x: number, z: number }} */ p) => p.z > 0 && p.z < 10 && p.x > 8, (/** @type {{ x: number, z: number }} */ p) => p.x < -8 && p.z > -12 && p.z < 8];
  const rolls = [0.35, Math.PI - 0.4, -0.5, Math.PI + 0.5];
  for (const ok of want) {
    const here = cand.filter((p) => ok(p) && apart(out, p.x, p.z, 8));
    if (!here.length) continue;
    const p = here[Math.floor(rnd() * here.length)], roll = rolls[Math.floor(rnd() * rolls.length)];
    out.push(freeze({ x: round2(p.x + p.nx * 0.1), y: round2(2.3 + (rnd() - 0.5) * 0.3), z: round2(p.z + p.nz * 0.1), nx: p.nx, nz: p.nz, roll, phase: round2(rnd() * 9), period: round2(10 + rnd() * 5) }));
  }
  return (geckosMemo = out);
}

/** @typedef {{ x: number, z: number, lift: number, yaw: number, hop: number, breath: number }} ToadPose */
/** The toad's place at T: sitting, breathing, and one short hop each cycle, out along its direction and back the next. `hop` is 0 on the ground and 1 at the top of a hop (the look turns away while it is up). */
export function toadPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {ToadPose} */ out) {
  const t = toads()[i], c = Math.floor((T + t.phase) / t.period), u = T + t.phase - c * t.period, s = smooth(u / HOP_S), odd = c % 2 === 1, f = u < HOP_S ? (odd ? 1 - s : s) : odd ? 0 : 1;
  out.x = t.x + t.dx * f; out.z = t.z + t.dz * f;
  out.hop = u < HOP_S ? Math.sin(Math.PI * (u / HOP_S)) : 0;
  out.lift = out.hop * 0.11;
  out.yaw = t.yaw + (odd ? Math.PI : 0);
  out.breath = 0.5 + 0.5 * Math.sin(T * 2.4 + t.phase);
  return out;
}

/** @typedef {{ x: number, y: number, z: number, roll: number, wiggle: number, bob: number, yaw: number }} GeckoPose */
/** The gecko's place at T: still on its pane, then half a metre's scuttle along its own heading and back, tiny push-up bobs in between. */
export function geckoPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {GeckoPose} */ out) {
  const g = geckos()[i], c = Math.floor((T + g.phase) / g.period), u = T + g.phase - c * g.period, s = smooth(u / SCUTTLE_S), odd = c % 2 === 1, f = u < SCUTTLE_S ? (odd ? 1 - s : s) : odd ? 0 : 1;
  const d = f * SCUTTLE, tx = g.nz, tz = -g.nx;
  out.x = g.x + tx * Math.cos(g.roll) * d; out.z = g.z + tz * Math.cos(g.roll) * d; out.y = g.y + Math.sin(g.roll) * d;
  out.roll = g.roll;
  out.wiggle = u < SCUTTLE_S ? Math.sin(u * 24) * 0.12 * Math.sin(Math.PI * (u / SCUTTLE_S)) : 0;
  out.bob = u > SCUTTLE_S + 2 && u < SCUTTLE_S + 3.4 ? Math.sin((u - SCUTTLE_S - 2) * Math.PI * 4) * 0.5 + 0.5 : 0;
  out.yaw = Math.atan2(g.nx, g.nz);
  return out;
}

/** The snail's place at T: round a slow loop (about 4 cm a second), head first. */
export function snailPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const s = snails()[i], a = s.phase + (T / 55) * Math.PI * 2;
  out.x = s.x + Math.cos(a) * LOOP; out.z = s.z + Math.sin(a) * LOOP;
  out.yaw = Math.atan2(-Math.sin(a), Math.cos(a)); // the loop's tangent (it goes round the way the angle grows)
  return out;
}
/** Every spot an animal ever is (a test checks them all against the rules above). */
export function critterSpots() {
  /** @type {{ id: string, x: number, z: number, wall?: boolean }[]} */
  const out = [];
  const tp = { x: 0, z: 0, lift: 0, yaw: 0, hop: 0, breath: 0 }, gp = { x: 0, y: 0, z: 0, roll: 0, wiggle: 0, bob: 0, yaw: 0 }, sp = { x: 0, z: 0, yaw: 0 };
  for (let k = 0; k < 80; k++) {
    const T = k * 1.3;
    toads().forEach((_t, i) => { toadPose(i, T, tp); out.push({ id: `toad${i}`, x: tp.x, z: tp.z }); });
    snails().forEach((_t, i) => { snailPose(i, T * 4, sp); out.push({ id: `snail${i}`, x: sp.x, z: sp.z }); });
    geckos().forEach((_t, i) => { geckoPose(i, T, gp); out.push({ id: `gecko${i}`, x: gp.x, z: gp.z, wall: true }); });
  }
  return out;
}
