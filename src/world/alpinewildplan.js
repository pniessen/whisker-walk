// ALPINE VILLAGE: WILD GROUND ANIMALS, THE PLAN. Pure numbers (no THREE, no clock, no Math.random): where the two marmot burrows and the two mountain hares' forms are, who lives there, and how each one moves at time T.
// Why these: alpine marmots dig burrows in high meadow slopes and sit up to watch; mountain hares live in the same open pasture and rough ground above the villages, in a brown-grey summer coat. Both are shy by nature and both
// are shown calm: they look at the cat, sit tall and let her pass, and nothing chases, flees or is hurt. Seeded: the places come from a seeded stream searched around fixed anchors, clear of paths, solids, story points and the village core.
import { mulberry32 } from '../rng.js';
import { ALPINEVILLAGE_BOUNDS as B, VILLAGE, PASTURE, HAY_HUTS, WEST_MEADOW, MID_MEADOW, EAST_MEADOW, VALLEY_STATION, TOP_STATION, ALPINEVILLAGE_SPAWN, ALPINEVILLAGE_POIS, pathGap, alpineVillageColliders } from './alpinevillageplan.js';
import { ANIMALS, BELL_POST, CHEESE } from '../placestory/alpine/spots.js';
import { MARMOT } from './alpinevillagelifeplan.js';

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ kind: 'marmot' | 'hare', x: number, z: number, yaw: number, size: number, phase: number, home: XZ }} Wild */

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
export const NOTICE_WILD = 7; // metres: how near the cat must be before one looks at her
/** Where each home is wanted: a burrow beside the mid path's rocky slope and one by the west path, a hare's form by the east loop and one up near the hay hut. */
export const ANCHORS = freeze([
  freeze({ kind: 'marmot', x: 3, z: 3, count: 2 }), // burrow 1: a pair (an adult and a pup) on the open slope east of the mid path
  freeze({ kind: 'marmot', x: -33, z: 16, count: 1 }), // burrow 2: one adult on the west path's slope
  freeze({ kind: 'hare', x: 20, z: 8, count: 1 }), // a hare by the east loop
  freeze({ kind: 'hare', x: -5.5, z: -12, count: 1 }), // a hare on the open slope west of the mid path
]);

/** True where a home may be: inside the walk's rim, off every path by 2.5 m, clear of every solid, of the story points, the pois, the village core, the meadows' centres and the old marmot. */
export function roomForWild(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < B.minX + 5 || x > B.maxX - 5 || z < B.minZ + 8 || z > B.maxZ - 6) return false;
  if (pathGap(x, z) < 2.2) return false;
  if (x > VILLAGE.minX - 3 && x < VILLAGE.maxX + 3 && z > VILLAGE.minZ - 3 && z < VILLAGE.maxZ + 3) return false;
  if (x > PASTURE.minX - 3 && x < PASTURE.maxX + 3 && z > PASTURE.minZ - 3 && z < PASTURE.maxZ + 3) return false;
  if (HAY_HUTS.some((h) => Math.hypot(x - h.x, z - h.z) < 5)) return false;
  if ([WEST_MEADOW, MID_MEADOW, EAST_MEADOW].some((m) => Math.hypot(x - m.x, z - m.z) < 10)) return false;
  if (Math.hypot(x - VALLEY_STATION.x, z - VALLEY_STATION.z) < 6 || Math.hypot(x - TOP_STATION.x, z - TOP_STATION.z) < 7) return false;
  if (Math.hypot(x - ALPINEVILLAGE_SPAWN.x, z - ALPINEVILLAGE_SPAWN.z) < 6) return false;
  if (ALPINEVILLAGE_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 4)) return false;
  if ([...ANIMALS.map((a) => a.at), BELL_POST, CHEESE, MARMOT].some((p) => Math.hypot(x - p.x, z - p.z) < 5)) return false;
  return alpineVillageColliders().every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 2.2);
}

/** The homes, found by a seeded search round each anchor (the first point that has room). */
export function wildHomes() {
  const rnd = mulberry32(0x3a11);
  return ANCHORS.map((a) => {
    for (let i = 0; i < 400; i++) {
      const r = 0.5 + i * 0.12, ang = rnd() * Math.PI * 2;
      const x = round2(a.x + Math.cos(ang) * r), z = round2(a.z + Math.sin(ang) * r);
      if (roomForWild(x, z) && roomForWild(x + 1.2, z + 0.5) && (a.kind !== 'marmot' || roomForWild(x, z - 2.4))) return freeze({ kind: a.kind, x, z, count: a.count, yaw: round2(rnd() * 1.4 - 0.7) });
    }
    return freeze({ kind: a.kind, x: a.x, z: a.z, count: 0, yaw: 0 }); // never reached: a home with no animals is simply not drawn
  });
}

/** The animals on show. 'lite': none; 'low': one marmot and one hare (the first of each); 'high': all (three marmots, two hares). */
export function wildPlan(/** @type {'high' | 'low' | 'lite'} */ level = 'high') {
  if (level === 'lite') return [];
  const rnd = mulberry32(0x51de);
  /** @type {Wild[]} */ const out = [];
  for (const h of wildHomes()) {
    for (let k = 0; k < h.count; k++) {
      const pup = h.kind === 'marmot' && k === 1;
      const dx = k === 0 ? 0 : 1.15, dz = k === 0 ? 0 : 0.45; // the second one sits a step east of the first, in front of the burrow
      out.push({ kind: h.kind, x: round2(h.x + dx), z: round2(h.z + dz), yaw: round2(h.yaw + (rnd() - 0.5) * 1.6), size: pup ? 0.85 : h.kind === 'marmot' ? 1.4 + rnd() * 0.1 : 1.35, phase: round2(rnd() * 40), home: { x: h.x, z: h.z } });
    }
  }
  if (level === 'low') {
    const m = out.findIndex((w) => w.kind === 'marmot'), h = out.findIndex((w) => w.kind === 'hare');
    return [out[m], out[h]].filter(Boolean);
  }
  return out;
}

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

/** @typedef {{ x: number, z: number, yaw: number, lift: number, lean: number, tall: number, look: number }} WildPose */
export const newWildPose = () => /** @type {WildPose} */ ({ x: 0, z: 0, yaw: 0, lift: 0, lean: 0, tall: 1, look: 0 });

/**
 * One animal at clock T (seconds; 0 and no cat under reduced motion = the held still frame: sitting tall, facing out over the meadow).
 * Marmot: sits tall, now and then leans down to nibble (a slow nod) and breathes; near the cat it sits tall and turns to look. Hare: sits, ears up; every so often one small hop to a new spot a body-length away and back; near the cat it
 * sits tall and watches. `lean` is a forward pitch (radians), `lift` a hop's height (m), `tall` a stretch of the body's height.
 */
export function wildPose(/** @type {Wild} */ w, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {WildPose} */ out) {
  const d = cat ? Math.hypot(cat.x - w.x, cat.z - w.z) : Infinity;
  out.look = 1 - ease(NOTICE_WILD - 1.5, NOTICE_WILD + 1.5, d);
  out.x = w.x; out.z = w.z; out.lift = 0; out.lean = 0; out.tall = 1;
  const t = T + w.phase;
  if (T === 0 && !cat) { out.yaw = w.yaw; return out; }
  const calm = 1 - out.look; // near her it holds still and sits tall
  if (w.kind === 'marmot') {
    const cycle = (t % 22) / 22, nibble = ease(0.45, 0.55, cycle) * (1 - ease(0.8, 0.9, cycle)); // about a third of the time bent to a nibble
    out.lean = nibble * 0.62 * calm + Math.sin(t * 2.1) * 0.015 * nibble;
    out.tall = 1 + Math.sin(t * 1.7) * 0.012 + ease(0.1, 0.16, cycle) * (1 - ease(0.2, 0.26, cycle)) * 0.06 * calm; // breathing, and an upward stretch once a round
  } else {
    const cycle = (t % 15) / 15, hop = clamp01((cycle - 0.62) / 0.12), back = clamp01((cycle - 0.88) / 0.12);
    const h = (Math.sin(Math.min(hop, 1) * Math.PI) + Math.sin(back * Math.PI)) * calm; // two small arcs: out, then back
    const away = (ease(0, 1, hop) - ease(0, 1, back)) * 0.7 * calm; // 0.7 m along its heading
    out.x = w.x + Math.sin(w.yaw) * away; out.z = w.z + Math.cos(w.yaw) * away;
    out.lift = h * 0.16; out.lean = h * 0.35; out.tall = 1 + Math.sin(t * 1.9) * 0.01 + out.look * 0.06;
  }
  out.yaw = cat ? turn(w.yaw, Math.atan2(cat.x - w.x, cat.z - w.z), out.look) : w.yaw;
  return out;
}
