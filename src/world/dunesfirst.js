// =============================================================================
// DUNE OASIS, BEAUTY PASS (first view): what a child sees in the first ten seconds, from the arrival court to the first bend of the two tracks. Three small things, no collider, no light, no random number
// (every place is a pure function of the plan, hash01 of its own coordinates):
//   1. desert tussock grass (the nature kit's grass clump, dry and straw-gold, about knee high): six clumps beside the two tracks that leave the court, each blade fan from ONE root. Panicum turgidum and
//      its cousins really do grow in the sand of a desert's flat ground and the edges of its wadis and tracks, in clumps, never in the middle of a trodden line. One instanced draw (the kit's).
//   2. a kerb of sandstone: half-sunk stones and pebbles (the kit's ground dressing, merged into the painted ground's own draw: no draw more) in pairs along the first stretch of the tracks, so the way in
//      reads at a glance; the dune's own warm stones, never on a track.
//   3. the string between the two waymark cairns: the pennants hung in mid-air with nothing holding them. A rope now carries them (a flat ribbon in the stage's soft bucket, so it leans in the same wind
//      as the flags; the life trims it on LITE).
// Reduced motion: the grass holds the kit's still frame; the dressing and the rope are static. LOW: the kit draws about half of the grass and of the dressing; LITE draws none of the additions.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import { TRACKS, trackDist } from './dunesground.js';
import { makeGrassClump } from './natureplantflora.js'; // the grass module itself, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';

/** The straw-gold of dry tussock: pale at the tip, a little greener at the root (the kit darkens the root). */
export const TUSSOCK = Object.freeze([0xb9aa62, 0xc7b878, 0xa89c58]);
/** The two tracks that leave the court, and how far along each the first view reaches (metres from the court). */
export const FIRST_REACH = 17;
const LEGS = Object.freeze([0, 1].map((i) => TRACKS[i]));
/** Two clumps either side of the court, behind and beside the cat's start, which frame the lower corners of the first picture: x, z, scale, yaw. */
const FLANK = Object.freeze([[-4.1, 36.6, 1.4, 1.1], [4.4, 34.2, 1.3, 4.0]]);
const SOLID = P.dunesColliders();

/** The point `s` metres along a track polyline and its unit direction. @param {number[][]} line @param {number} s */
function along(line, s) {
  let left = s;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]; const [bx, bz] = line[i + 1]; const len = Math.hypot(bx - ax, bz - az);
    if (left <= len || i === line.length - 2) { const t = Math.min(1, left / len); return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / len, dz: (bz - az) / len }; }
    left -= len;
  }
  return { x: line[0][0], z: line[0][1], dx: 0, dz: -1 };
}

/** Is (x, z) free for a soft low plant or a stone: off every track, the pool, the colliders, the spawn and the places of interest, inside the walk? @param {number} x @param {number} z @param {number} r */
export function freeAt(x, z, r) {
  const B = P.DUNES_BOUNDS;
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && trackDist(x, z) > 0.75 + r && !P.inPool(x, z, 1)
    && Math.hypot(x - P.DUNES_SPAWN.x, z - P.DUNES_SPAWN.z) > 2.6 && !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.5) && P.DUNES_POIS.every((q) => Math.hypot(x - q.x, z - q.z) > 2 + r);
}

/** The tussock clumps: { x, z, scale, yaw }. Two along each track, alternating sides, one root each, and two flanking the court so the bottom corners of the first view are framed. Pure. */
export function grassPlan() {
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  LEGS.forEach((line, k) => {
    for (let i = 0; i < 2; i++) {
      const s = 4.2 + i * 6.3 + hash01(k, i, 3) * 1.6; // from the court's edge outward
      const p = along(line, s);
      for (const side of (i + k) % 2 ? [1, -1] : [-1, 1]) { // (the other side if the first is taken by a cairn or a palm)
        const off = 1.9 + hash01(i, k, 5) * 1.5;
        const x = p.x - p.dz * off * side; const z = p.z + p.dx * off * side;
        if (!freeAt(x, z, 0.5)) continue;
        out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round((1.0 + hash01(x, z, 7) * 0.5) * 100) / 100, yaw: Math.round(hash01(z, x, 9) * 628) / 100 });
        break;
      }
    }
  });
  for (const [x, z, scale, yaw] of FLANK) if (freeAt(x, z, 0.5)) out.push({ x, z, scale, yaw });
  return out;
}

/** The kerb's stones and pebbles for the ground dressing: pairs beside the first stretch of the two tracks (kit placements: { kind, x, z, yaw, scale }). Pure. */
export function kerbPlan() {
  /** @type {{ kind: 'stone' | 'pebble', x: number, z: number, yaw: number, scale: number }[]} */ const out = [];
  LEGS.forEach((line, k) => {
    for (let i = 0; i < 3; i++) {
      const s = 2.2 + i * 4.6 + hash01(i, k, 11) * 1.2; const p = along(line, s);
      for (const side of [-1, 1]) {
        if (k === 1 && i === 2 && side > 0) continue; // (keeps one gap: a kerb of unequal pairs, never a fence)
        const off = 1.35 + hash01(i, side, 13 + k) * 0.7;
        const x = p.x - p.dz * off * side; const z = p.z + p.dx * off * side;
        if (!freeAt(x, z, 0.3)) continue;
        out.push({ kind: 'stone', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: Math.round(hash01(x, z, 15) * 628) / 100, scale: Math.round((1.0 + hash01(z, x, 17) * 0.7) * 100) / 100 });
        const a = hash01(x, z, 19) * 6.28; const px = x + Math.cos(a) * 0.45; const pz = z + Math.sin(a) * 0.45;
        if (freeAt(px, pz, 0.1)) out.push({ kind: 'pebble', x: Math.round(px * 100) / 100, z: Math.round(pz * 100) / 100, yaw: 0.5, scale: 0.8 });
      }
    }
  });
  return out;
}

/** The pennant string's rope: a flat ribbon between the cairns' pole tops, hanging the same curve the flags hang on (dunesparts.js drawRocks). Painted as it is: a one-colour, two-sided strip. */
export const ROPE = Object.freeze({ segs: 6, width: 0.035, colour: 0x6b4a2c });
export function ropeGeometry() {
  const [a, b] = P.CAIRNS; const y0 = P.duneY(a.x, a.z);
  const pos = /** @type {number[]} */ ([]);
  const pt = (/** @type {number} */ i) => { const t = i / ROPE.segs; return [a.x + (b.x - a.x) * t, y0 + 2.1 - 0.45 * (1 - (2 * t - 1) ** 2), a.z]; };
  for (let i = 0; i < ROPE.segs; i++) {
    const p = pt(i); const q = pt(i + 1);
    const lo = (/** @type {number[]} */ v) => [v[0], v[1] - ROPE.width, v[2]];
    pos.push(...p, ...lo(p), ...q, ...q, ...lo(p), ...lo(q)); // (front)
    pos.push(...p, ...q, ...lo(p), ...q, ...lo(q), ...lo(p)); // (back)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}
/** Triangles of the rope (both faces). */
export const ROPE_TRIS = ROPE.segs * 4;

/** Puts the rope at the END of the stage's soft bucket (so the life can trim it), in the kit's own paint. @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M */
export function drawArrival(kit, M) { kit.put('soft', M.paint, K.paint(ropeGeometry(), ROPE.colour), { noCast: true }); }

/** LITE draws no rope: the soft mesh's draw range stops short of its last pieces. Nothing to do when the stage has not drawn it. @param {THREE.Object3D} scene @param {'high' | 'low' | 'lite'} rung */
export function trimArrival(scene, rung) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('dunes:soft'));
  if (!m) return 0;
  const n = rung === 'lite' ? 0 : ROPE_TRIS;
  m.geometry.setDrawRange(0, m.geometry.attributes.position.count - (ROPE_TRIS - n) * 3);
  return n;
}

/** The tussock in one instanced draw: { object, update(t, cat), dispose(), plan }. @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o */
export function createFirstGrass(o = {}) {
  const plan = grassPlan();
  const g = makeGrassClump({
    placements: plan.map((s, i) => ({ x: s.x, z: s.z, y: P.duneY(s.x, s.z) - 0.04, yaw: s.yaw, scale: s.scale, colour: TUSSOCK[i % TUSSOCK.length] })),
    seed: 41, blade: 0x93a04e, dry: 0.7, tier: o.tier, reducedMotion: o.reducedMotion,
  });
  g.object.name = 'dunes:tussock';
  return { object: g.object, plan, tier: tierName(o.tier), stats: g.stats, update: g.update, dispose: g.dispose };
}
