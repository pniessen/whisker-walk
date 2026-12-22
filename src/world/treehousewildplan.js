// =============================================================================
// THE TREEHOUSE VILLAGE: THE WILD ANIMALS' PLAN (beauty pass, wild animals). Pure data and pure functions (no THREE, no clock, no unseeded random): where three small forest-floor animals live.
// Two kinds that truly live on an oak woodland's floor: HEDGEHOGS (they snuffle through the leaf litter and fallen acorns under oaks, and curl up when something big comes) and a wild RABBIT
// (it lives in the woodland's glades and edges and sits up to look). Each stands 2 to 4 m to the side of the worn track the walk starts on, so the walk camera shows them on the way north,
// on bare-ish forest floor, clear of every collider, deck, bridge, job spot, find and story point. The bodies and the moving are the shared animals kit (natureanimals.js); this file only says where.
// =============================================================================
import * as P from './treehouseplan.js';
import { TRACK } from './treehousebeauty.js';
import { ALL_SPOTS } from './treehousejob.js';
import { TREEHOUSE_FIND_ZONES } from './treehousefindsplan.js';

const J = (/** @type {number} */ n, /** @type {number} */ s) => { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x7f4a7c15, 0x85ebca6b)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

/** @typedef {{ kind: string, x: number, z: number, yaw: number, scale: number, look?: Record<string, unknown> }} WildPlace */
export const WILD_SEED = 0x7769;
/** Where each lives (the middle of its home, before the seeded nudge) and how big it is drawn: a child must see it from the walk camera, so the kit's bodies are drawn 1.5 to 2.3 times their real size, never changed in shape. */
export const WILD_HOMES = Object.freeze([
  Object.freeze({ kind: 'hedgehog', x: -3.2, z: 20.6, scale: 2.3 }),
  Object.freeze({ kind: 'rabbit', x: 0.5, z: 15.4, scale: 1.55 }),
  Object.freeze({ kind: 'hedgehog', x: 0.9, z: 12.0, scale: 2.3 }),
]);
export const WILD_LOOKS = Object.freeze({ hedgehog: Object.freeze({ colours: [0x8a6a48, 0xeedcb4] }), rabbit: Object.freeze({}) });
export const NUDGE = 0.35; // metres the seeded nudge moves a home
export const WILD_ROAM = 3.2; // metres from its home an animal may step
export const TRACK_NEAR = 1.0; // never on the worn track

const distToTrack = (/** @type {number} */ x, /** @type {number} */ z) => {
  let best = Infinity;
  for (let i = 0; i + 1 < TRACK.length; i++) {
    const [ax, az] = TRACK[i]; const [bx, bz] = TRACK[i + 1];
    const dx = bx - ax; const dz = bz - az; const L = dx * dx + dz * dz;
    const u = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
  }
  return best;
};
export const trackGap = distToTrack;

/** Everything an animal keeps clear of: colliders (and a margin), the decks' and bridges' shade (raised ground), job spots, finds, anchors. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z, m = 0.6) {
  if (Math.abs(x) > 27 || Math.abs(z) > 27.5) return false;
  if (P.TREEHOUSE_GROUND.y(x, z) > 0.02) return false;
  if (P.treehouseColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m + 0.4)) return false;
  if (P.DECKS.some((k) => Math.abs(x - k.x) < k.w / 2 + 1 && Math.abs(z - k.z) < k.d / 2 + 1)) return false; // not under a deck: it would be hidden
  if (P.BRIDGE_LINES.some((l) => l.some((p) => Math.hypot(x - p.x, z - p.z) < 1.6))) return false;
  if (ALL_SPOTS.some((s) => s.y < 0.5 && Math.hypot(x - s.x, z - s.z) < ((/** @type {{ reach?: number }} */ (s)).reach ?? 1.8) + 1.2)) return false;
  for (const zs of Object.values(TREEHOUSE_FIND_ZONES)) if (zs.some((f) => (f.y ?? 0) < 0.5 && Math.hypot(x - f.x, z - f.z) < 2.2)) return false;
  return distToTrack(x, z) > TRACK_NEAR;
}

/** The animals, nudged by the seed (in winter every hedgehog's home holds a rabbit instead): [{ kind, x, z, yaw, scale, look? }]. Same seed, same answer. */
export function wildPlan(seed = WILD_SEED, winter = false) {
  return /** @type {WildPlace[]} */ (WILD_HOMES.map((home, i) => {
    const h = winter && home.kind === 'hedgehog' ? { ...home, kind: 'rabbit', scale: 1.55 } : home; // hedgehogs sleep the winter through: the rabbits stay out in the snow
    const a = J(i, seed) * Math.PI * 2; const r = J(i, seed + 1) * NUDGE;
    const look = /** @type {Record<string, unknown> | undefined} */ (/** @type {Record<string, Record<string, unknown>>} */ (WILD_LOOKS)[h.kind]);
    return { kind: h.kind, x: h.x + Math.cos(a) * r, z: h.z + Math.sin(a) * r, yaw: J(i, seed + 2) * Math.PI * 2, scale: h.scale, ...(look && Object.keys(look).length ? { look } : {}) };
  }));
}
/** Where an animal may step: free ground, and not far from one of its homes. */
export const wildOk = (/** @type {number} */ x, /** @type {number} */ z) => wildFree(x, z) && WILD_HOMES.some((h) => Math.hypot(x - h.x, z - h.z) < WILD_ROAM);
