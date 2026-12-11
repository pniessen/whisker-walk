// A PLAN'S OPT-IN ROWS for the house engine (houseplan.js): stacked floors, the height band each collider holds her on,
// a wall run's window-per-section cut, and the type of a plan's own look. Pure numbers and no imports: houseplan.js
// passes in what it owns (a plan's level heights, its stair rectangles, its section cut), so nothing here imports it back.
// None of it is ever reached for the Old House, which sets none of these options.
// ---- stacked floors (plan.stack: { climb, slab, gap }; ground.js `stack`) ----
// A plan may stand rooms over one another in plan. The cat's floor is then not her x, z alone: ground.js reads the floor
// she stands on from a cell the player writes each frame (the plan's cell, one per plan). Everything below is only
// ever reached for a plan with `stack`.
const stackCells = new WeakMap();
/** @type {(plan: object) => { y: number, x: number, z: number, under: boolean }} */
export const stackCell = (plan) => {
  let c = stackCells.get(plan);
  if (!c) stackCells.set(plan, (c = { y: Infinity, x: 0, z: 0 }));
  return c;
};
/** @type {(plan: { stack?: object }) => void} */
export const resetStackCell = (plan) => { if (plan.stack) { const c = stackCell(plan); c.y = Infinity; c.x = 0; c.z = 0; } };
export const STACK_SLAB = 0.02; // m: a ceiling's face under the floor above it
export const STACK_GAP = 1.2; // m: the least between two floors over one another, a cat's headroom and the climb
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} PlanRect */
/** @type {(a: PlanRect, b: PlanRect) => boolean} */
const rectsOverlap = (a, b) => a.minX < b.maxX - 1e-9 && b.minX < a.maxX - 1e-9 && a.minZ < b.maxZ - 1e-9 && b.minZ < a.maxZ - 1e-9;
// The underside of every room, and of every stretch of a stair, that stands over a lower room, as the ceilings of the
// rooms under it (ground.js ceil: the camera under a floor stays under it; the cave view under it too).
/** @typedef {{ id: string, x0: number, z0: number, x1: number, z1: number, from: string, to: string, width: number }} PlanStair */
/** @typedef {{ stack: { gap?: number, climb?: number }, rooms: (PlanRect & { level: string })[], stairs: PlanStair[], maxGrade?: number }} StackPlan */
/** @param {StackPlan} plan @param {(level: string) => number} levelY @param {(st: PlanStair) => PlanRect} stairRect */
export function stackCeilings(plan, levelY, stairRect) {
  const gap = plan.stack.gap ?? STACK_GAP;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y: number }[]} */
  const out = [];
  const add = (/** @type {PlanRect} */ r, /** @type {number} */ y) => out.push({ x0: (r.minX + r.maxX) / 2, z0: r.minZ, x1: (r.minX + r.maxX) / 2, z1: r.maxZ, width: r.maxX - r.minX, y });
  for (const up of plan.rooms) {
    for (const lo of plan.rooms) {
      if (levelY(up.level) - levelY(lo.level) < gap || !rectsOverlap(up, lo)) continue;
      add({ minX: Math.max(up.minX, lo.minX), maxX: Math.min(up.maxX, lo.maxX), minZ: Math.max(up.minZ, lo.minZ), maxZ: Math.min(up.maxZ, lo.maxZ) }, levelY(up.level) - STACK_SLAB);
    }
  }
  // a flight over a lower room: half-metre pieces of its underside, where it is a metre over the floor under it
  for (const st of plan.stairs) {
    const len = Math.hypot(st.x1 - st.x0, st.z1 - st.z0);
    const n = Math.max(1, Math.ceil(len / 0.5 - 1e-9));
    const ya = levelY(st.from);
    const yb = levelY(st.to);
    for (let k = 0; k < n; k++) {
      const t0 = k / n;
      const t1 = (k + 1) / n;
      const yLow = Math.min(ya + (yb - ya) * t0, ya + (yb - ya) * t1);
      const piece = stairRect({ ...st, x0: st.x0 + (st.x1 - st.x0) * t0, z0: st.z0 + (st.z1 - st.z0) * t0, x1: st.x0 + (st.x1 - st.x0) * t1, z1: st.z0 + (st.z1 - st.z0) * t1 });
      for (const lo of plan.rooms) {
        if (yLow - levelY(lo.level) < gap || !rectsOverlap(piece, lo)) continue;
        add({ minX: Math.max(piece.minX, lo.minX), maxX: Math.min(piece.maxX, lo.maxX), minZ: Math.max(piece.minZ, lo.minZ), maxZ: Math.min(piece.maxZ, lo.maxZ) }, yLow - STACK_SLAB);
      }
    }
  }
  return out;
}

// The ground spec's opt-in rows (a plan's own stair cap; floors stacked over one another): ground.js `maxGrade` and `stack`.
/** @param {Omit<StackPlan, 'stack'> & { stack?: StackPlan['stack'] | null }} plan @param {{ base: number, strips: object[], camera: boolean, levelY: (level: string) => number, stairRect: (st: PlanStair) => PlanRect }} o */
export function optGroundSpec(plan, { base, strips, camera, levelY, stairRect }) {
  return {
    base, strips: /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y?: number, y0?: number, y1?: number }[]} */ (strips), discs: [], ceilings: plan.stack ? stackCeilings(/** @type {StackPlan} */ (plan), levelY, stairRect) : [],
    ...(plan.maxGrade !== undefined ? { maxGrade: plan.maxGrade } : null),
    ...(plan.stack ? { stack: { climb: plan.stack.climb, cell: stackCell(plan), camera } } : null),
  };
}

// Stacked plans: each collider row also says the heights of her floor it holds her from (housestack.js). A wall standing over a
// lower room starts at its own base (the lower room's own walls hold the lower cat); one with nothing under it stands on its
// skirt down to the lawn (from -Infinity: the lawn cat meets it). It ends 0.3 m under its top.
/** @param {StackPlan} plan @param {(level: string) => number} levelY */
export function stackSpan(plan, levelY) {
  return (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ base, /** @type {number} */ top) => {
    const under = plan.rooms.some((r) => levelY(r.level) <= base - STACK_GAP && x >= r.minX - 0.35 && x <= r.maxX + 0.35 && z >= r.minZ - 0.35 && z <= r.maxZ + 0.35);
    return { y0: under ? base - 0.3 : -Infinity, y1: Math.min(top - 0.3, flightCap(plan, levelY, x, z, top)) };
  };
}
// A row of a wall that a flight rises over (a lower room's wall under the flight's top step, its top at or under the flight's
// surface there) holds her only FLIGHT_CLEAR under that surface: else, a body's width short of the top, her floor is still
// under the wall's own cap and the wall she is climbing over stops her (the stacked house's flight up over a lower room's wall).
export const FLIGHT_CLEAR = 0.45; // m: more than a body's reach (0.54 m) times the steepest plan grade (0.7)
/** @param {StackPlan} plan @param {(level: string) => number} levelY @param {number} x @param {number} z @param {number} top */
function flightCap(plan, levelY, x, z, top) {
  let cap = Infinity;
  for (const s of plan.stairs ?? []) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz;
    if (!L2) continue;
    const t = ((x - s.x0) * dx + (z - s.z0) * dz) / L2;
    if (t < -0.05 || t > 1.05 || Math.hypot(x - (s.x0 + dx * t), z - (s.z0 + dz * t)) > s.width / 2 + 0.05) continue;
    const ya = levelY(s.from), y = ya + (levelY(s.to) - ya) * Math.min(1, Math.max(0, t));
    if (top <= y + 0.1) cap = Math.min(cap, y - FLIGHT_CLEAR);
  }
  return cap;
}

// A plan's `windowEach` (opt-in): every window of a run gets a section of its own (cut midway between windows), and the plain wall
// either side of a window is cut off into pieces no longer than `max` (a sliver under 0.3 m stays with the window).
/** @param {number} lo @param {number} hi @param {{ at: number, width: number }[]} wins @param {(a: number, b: number) => number[][]} pieces @param {number} max */
export function windowPieces(lo, hi, wins, pieces, max) {
  if (!wins.length) return pieces(lo, hi);
  const cuts = wins.slice(1).map((w, i) => (wins[i].at + wins[i].width / 2 + w.at - w.width / 2) / 2);
  return [lo, ...cuts].flatMap((a, i) => {
    const b = i < cuts.length ? cuts[i] : hi, w = wins[i];
    if (b - a <= max) return [[a, b]];
    const wa = w.at - w.width / 2 - a < 0.3 ? a : w.at - w.width / 2, wb = b - (w.at + w.width / 2) < 0.3 ? b : w.at + w.width / 2;
    return [...(wa > a ? pieces(a, wa) : []), [wa, wb], ...(wb < b ? pieces(wb, b) : [])];
  });
}

// A plan's own look (the old house has none; houseparts.js reads it through activePlan()).
/** @typedef {{ outside: number, pit: number, fascia?: number, outsideOf?: (room: string) => number | null, wall: (room: string, owner?: string) => number, stairWall: (owner: string) => number, floor: (room: string) => number, ceiling?: (room: string) => number, wain: (room: string) => number | null, stair: (id: string) => { tread: number, riser: number, side: number }, tile?: (cell: number) => readonly number[] | null, pane?: { color: number, emissive: number, roughness: number, metalness: number } }} PlanLook */
