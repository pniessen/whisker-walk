// =============================================================================
// LAVENDER VALLEY: THE PLAN. The numbers of the walkable place are lavendervalleyplan.js (written by the local Codex model; this file re-exports all of it); this file only adds what BUILDING
// it needs: the ground the cat walks on (createGround) and the light. Pure data and pure functions (no THREE, no clock, no Math.random).
// lavender.js and the stage draw from these; test/lavender.contract.test.js reads them. North is -z, east is +x, heights are metres.
//   * Three terraces (y 0, 1.3, 2.6), each a flat sheet; the risers between them are 1.3 m walls (a rim, so never ground to walk) except where a CROSSING's ramp lies against the wall (1 in 3.8).
//   * The dry stream is a trench x -2..2 in every terrace, its bed 0.8 m below the terrace; the bed climbs the two walls in a cascade (1 in 3.8) so it is walkable end to end; the stone bridge is a deck
//     over it at the middle terrace's level (the bed under it is decor, a rim on both sides). Four bank ramps (BANK_RAMPS) lead from a bank down into the bed (1 in 3).
//   * Nothing is steeper than 1 in 3, so no leap is ever needed and nothing can drop her: every level change she can make is a ramp, and every wall is a rim of 0.3 m or more.
// Design: docs/superpowers/specs/2026-12-10-lavender-valley-design.md.
// =============================================================================

import { createGround } from '../ground.js';
import * as R from './lavendervalleyplan.js';

export * from './lavendervalleyplan.js';
export const LAVENDER_NAME = R.LAVENDERVALLEY_NAME;
export const LAVENDER_BOUNDS = R.LAVENDERVALLEY_BOUNDS;
export const LAVENDER_SPAWN = R.LAVENDERVALLEY_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const LAVENDER_POIS = R.LAVENDERVALLEY_POIS;

export const WALL_BASE = -4; // the ground outside every strip: a rim of 4 m, a wall in both directions
export const BED_HW = R.STREAM.w / 2; // the dry stream's half width
export const BED_DEPTH = -R.STREAM.bedY; // 0.8 m under its terrace
export const RAMP_RUN = 5; // a riser ramp: 1.3 m over 5 m (1 in 3.8)
export const RAMP_W = 2.5; // the cart track's width
export const BANK_RUN = 2.4; // a bank ramp: 0.8 m over 2.4 m (1 in 3)
export const BANK_W = 2.5;
export const BRIDGE_DECK = Object.freeze({ minX: R.BRIDGE.x - R.BRIDGE.span / 2, maxX: R.BRIDGE.x + R.BRIDGE.span / 2, minZ: R.BRIDGE.z - 1.5, maxZ: R.BRIDGE.z + 1.5, y: R.TERRACES[1].y }); // over the bed at the middle terrace's level
export const ROW_PITCH = 1.2; // the lavender's rows (the plan: one every 1.2 m)

/** Where a bank leads down into the dry bed: terrace id, side (-1 west, +1 east), z. The lane crosses the stream at z 42 by the two on the valley floor. */
export const BANK_RAMPS = Object.freeze([
  { t: 'T1', side: -1, z: 42 }, { t: 'T1', side: 1, z: 42 },
  { t: 'T2', side: 1, z: 3 },
  { t: 'T3', side: 1, z: -27 },
].map((r) => Object.freeze(r)));

/** The riser wall between two terraces: its z, and the two terraces' ids. */
export const RISERS = Object.freeze([
  Object.freeze({ z: R.TERRACES[0].minZ, lo: 'T1', hi: 'T2' }),
  Object.freeze({ z: R.TERRACES[1].minZ, lo: 'T2', hi: 'T3' }),
]);

/** A terrace's bed floor height. */
export const bedY = (/** @type {{ y: number }} */ t) => t.y - BED_DEPTH;

/** The flat rectangles of each terrace on each side of the stream, with the bank ramps cut out of them: { x0, x1, z0, z1, y }. The ground and the drawing both read them. */
export function terraceRects() {
  /** @type {{ x0: number, x1: number, z0: number, z1: number, y: number, t: string, side: number }[]} */
  const out = [];
  const B = R.LAVENDERVALLEY_BOUNDS;
  for (const t of R.TERRACES) for (const side of [-1, 1]) {
    const e0 = side * BED_HW, e1 = side * B.maxX; // the bank edge and the box's edge
    const cuts = BANK_RAMPS.filter((r) => r.t === t.id && r.side === side).map((r) => r.z).sort((a, b) => a - b);
    let z = t.minZ;
    for (const c of cuts) {
      out.push({ x0: Math.min(e0, e1), x1: Math.max(e0, e1), z0: z, z1: c - BANK_W / 2, y: t.y, t: t.id, side });
      const f = e0 + side * BANK_RUN; // the cut: the bank is set back by the ramp's run
      out.push({ x0: Math.min(f, e1), x1: Math.max(f, e1), z0: c - BANK_W / 2, z1: c + BANK_W / 2, y: t.y, t: t.id, side });
      z = c + BANK_W / 2;
    }
    out.push({ x0: Math.min(e0, e1), x1: Math.max(e0, e1), z0: z, z1: t.maxZ, y: t.y, t: t.id, side });
  }
  return out;
}

/** The bed of the stream as { z0, z1, y0, y1 } pieces from the south to the north: flat on each terrace, a cascade up each wall. */
export function bedPieces() {
  const [t1, t2, t3] = R.TERRACES;
  const h = RAMP_RUN / 2;
  const w1 = RISERS[0].z, w2 = RISERS[1].z;
  return [
    { z0: R.STREAM.maxZ, z1: w1 + h, y0: bedY(t1), y1: bedY(t1) },
    { z0: w1 + h, z1: w1 - h, y0: bedY(t1), y1: bedY(t2) },
    { z0: w1 - h, z1: w2 + h, y0: bedY(t2), y1: bedY(t2) },
    { z0: w2 + h, z1: w2 - h, y0: bedY(t2), y1: bedY(t3) },
    { z0: w2 - h, z1: R.STREAM.minZ, y0: bedY(t3), y1: bedY(t3) },
  ];
}

export function lavenderGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [];
  for (const r of terraceRects()) strips.push({ x0: (r.x0 + r.x1) / 2, z0: r.z0, x1: (r.x0 + r.x1) / 2, z1: r.z1, width: r.x1 - r.x0, y: r.y });
  for (const p of bedPieces()) strips.push({ x0: R.STREAM.x, z0: p.z0, x1: R.STREAM.x, z1: p.z1, width: R.STREAM.w, y0: p.y0, y1: p.y1 });
  for (const c of R.CROSSINGS) strips.push({ x0: c.x, z0: c.z + RAMP_RUN, x1: c.x, z1: c.z, width: RAMP_W, y0: c.y0, y1: c.y1 }); // a ramp lies on the lower terrace's (south) side of its wall and rises to the wall's top
  for (const r of BANK_RAMPS) { // from the bed's edge up to the bank
    const t = R.TERRACES.find((q) => q.id === r.t);
    if (!t) continue;
    strips.push({ x0: r.side * BED_HW, z0: r.z, x1: r.side * (BED_HW + BANK_RUN), z1: r.z, width: BANK_W, y0: bedY(t), y1: t.y });
  }
  strips.push({ x0: BRIDGE_DECK.minX, z0: R.BRIDGE.z, x1: BRIDGE_DECK.maxX, z1: R.BRIDGE.z, width: BRIDGE_DECK.maxZ - BRIDGE_DECK.minZ, y: BRIDGE_DECK.y });
  return { base: WALL_BASE, strips };
}
export const createLavenderGround = () => createGround(lavenderGroundSpec());

/** The hedge's and the wall's rings, one every 1.2 m along each, none where the lane passes through them: { x, z, r, kind }. The drawing and the colliders both read it, so what she cannot walk through is what is drawn. */
export function hedgeRun() {
  const h = R.rosemaryHedge(), w = R.lowWall();
  /** @type {{ x: number, z: number, r: number, kind: 'hedge' | 'wall' }[]} */
  const out = [];
  for (const [s, r, kind] of /** @type {[{ x: number, z: number, len: number }, number, 'hedge' | 'wall'][]} */ ([[h, 0.6, 'hedge'], [w, 0.45, 'wall']])) for (let z = s.z - s.len / 2; z <= s.z + s.len / 2 + 1e-6; z += 1.2) if (R.pathGap(s.x, z) >= 1.2 + r) out.push({ x: s.x, z, r, kind });
  return out;
}

/** Everything solid: the plan's (the farmhouse, the barn, the hive's olive, the plane tree, the hedge's face, the low wall, the cypresses) and, so nothing is walked through, the olive terraces' trunks and a ring each along the hedge and the wall (the plan's list had neither). */
export function lavenderColliders() {
  const out = R.lavenderValleyColliders();
  for (const o of R.oliveTerraces()) out.push({ x: o.x, z: o.z, r: Math.round(0.24 * o.s * 100) / 100 }); // an olive's trunk
  for (const c of hedgeRun()) out.push({ x: c.x, z: c.z, r: c.r });
  return out;
}

// ---- the light: a still late-summer afternoon, low gold sun -------------------------------------------------------------------------------------------------------------------------------
export const LIGHT = Object.freeze({ sunColor: 0xffd49a, sunIntensity: 1.0, hemiSky: 0xe6e8ee, hemiIntensity: 0.72, envScale: 0.6, fogNear: 45, fogFar: 150, grass: 0x86a652, dryGrass: 0xa3ad62 });
