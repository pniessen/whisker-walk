// THE WAY ROUND (play-tests 9, 12, 13, 14: in ten stories and more the careful newcomer was lost because the pin pointed straight at the goal, across a
// river, through torii pillars, a wall, a rail). One shared helper for every story's cue marks (placestory/cuestory.js): from the world's own walking
// limits (isWadeableAt: the bounds, the colliders, the deep water; fords and bridges are walkable there) and its ground's rims (ground.canStep: stairs and
// ramps she can climb, ledges she cannot), a coarse grid made once a visit in small slices, then a field of walking distances ROOTED AT THE GOAL, so any
// cat (both players) reads her own way by walking down it. What the marks show is the NEXT TURN on that way she can see from where she stands; the goal
// itself once the line to it is clear or the walk to it is short. Lazy: it comes with the story chunk, never in the start-up. ?cueroute=0 turns it off.
//   createCueRoute({ area, ground }) -> { work(ms), aim(slot, cat, goal, now), ready, stats }
//     work(ms)      does about `ms` milliseconds of building, counted in work done (not timed, so every machine makes the same pins) (the grid, then the field for the goal asked last): call it every frame
//     aim(...)      the point to show for this cat (slot 0 or 1), or the goal itself (straight, as without the helper: no way known, a goal on a
//                   roof, the field still being made). Steady: a turn she can still see and has not reached stays the turn.
// A shut door is a collider and a tide is deep water, so neither is walkable; when the colliders or the waters change (a door opens) the grid is made
// again. When the goal walks more than REPLAN metres a new field is made in slices while the old one still leads.
import { isWadeableAt, CAT_RADIUS } from './player.js';

const MAX_CELLS = 240; // cells along the longer side at most
const MIN_CELL = 0.7, MAX_CELL = 2.5; // metres
const NEAR_WALK = 8; // metres of walking to the goal under which the goal itself is shown
const OPEN_NEAR = 12, OPEN_STOP = 1.5; // within this walk, where the straight line is open ground up to this far short of the goal (round no wall), the goal itself
const REPLAN = 3; // metres a goal may move before its field is made again
const SEED_R = 3, SEED_FAR = 6; // metres round the goal whose open cells root the field (a goal often stands in a collider: a character, a post)
const STALE = 12; // metres a goal may stand from the field's root and still be led by it while the new one is made (a guide walking on)
const REACHED = 2; // metres: a turn she comes this near is passed
const AHEAD = 2; // metres further along the way a new turn must be before it replaces one she can still see
const LOOK_EVERY = 0.2; // seconds between looks along the way for each cat
const LOOK_NODES = 160; // the most cells of the way looked along each time
const LEVEL_OFF = 0.6; // metres above her ground a goal may stand and still be routed (a roof is not)
// what one piece of building costs, about a microsecond of a tablet each (counted, not timed: a slice is the same work on every machine)
const COST = { dry: 0.08, ask: 3, perWater: 0.6, cell: 0.2, pop: 0.5, step: 3 };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** @type {boolean | null} */ let forced = null;
export const setCueRouteForced = (/** @type {boolean | null | undefined} */ v) => { forced = v === null || v === undefined ? null : !!v; };
/** On by default; ?cueroute=0 turns the way round off (the marks point straight at the goal, as before). Read at call time. */
export function cueRouteOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('cueroute') !== '0'; } catch { return true; }
}

/** @typedef {{ x: number, z: number, level?: number }} RoutePt */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} RouteBounds */
/** @typedef {{ x: number, z: number, r: number }} RouteCollider */
/** @typedef {{ bounds?: RouteBounds | null, colliders?: readonly RouteCollider[] | null, waters?: readonly unknown[] | null }} RouteArea */
/** @typedef {{ flat?: boolean, y(x: number, z: number): number, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean }} RouteGround */
/** @typedef {{ gx: number, gz: number, root: RoutePt, dist: Float32Array, parent: Int32Array, heap: Int32Array, keys: Float32Array, size: number, done: boolean }} Field */
/** @typedef {{ x: number, z: number, d: number } | null} Turn */

const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** @param {{ area: RouteArea | null | undefined, ground?: RouteGround | null, now?: () => number }} o */
export function createCueRoute({ area, ground = null, now = clock }) {
  const b = area?.bounds ?? null;
  const span = b ? Math.max(b.maxX - b.minX, b.maxZ - b.minZ) : 0;
  const cell = Math.min(MAX_CELL, Math.max(MIN_CELL, span / MAX_CELLS));
  const W = b ? Math.max(1, Math.floor((b.maxX - b.minX) / cell) + 1) : 0;
  const H = b ? Math.max(1, Math.floor((b.maxZ - b.minZ) / cell) + 1) : 0;
  const N = W * H;
  const steps = !!ground && ground.flat !== true && typeof ground.canStep === 'function';
  const cx = (/** @type {number} */ i) => /** @type {RouteBounds} */ (b).minX + i * cell;
  const cz = (/** @type {number} */ j) => /** @type {RouteBounds} */ (b).minZ + j * cell;
  // the grid: 0 not asked yet, 1 open, 2 shut (a collider), 3 shut (bounds or deep water)
  const open = new Uint8Array(N);
  const edge = new Uint8Array(steps ? N * 8 : 0); // 0 not asked, 1 she can step, 2 a rim she cannot
  let gridAt = 0, gridDone = N === 0, rastered = false;
  const waterOnly = { bounds: b, colliders: /** @type {RouteCollider[]} */ ([]), waters: area?.waters ?? null };
  /** @type {Field | null} */ let field = null; // the field she is led by
  /** @type {Field | null} */ let next = null; // one being made (the goal moved, or the first)
  /** @type {RoutePt | null} */ let wanted = null; // the goal asked last
  let left = 0; const askCost = COST.ask + COST.perWater * (area?.waters?.length ?? 0); // (the work this slice may still do; one asking of the water)
  const stats = { gridMs: 0, fieldMs: 0, slices: 0, longest: 0, longestWork: 0, lastWork: 0, fields: 0 };
  /** @type {{ turn: Turn, at: number, f: Field | null, x: number, z: number }[]} */ const slots = [{ turn: null, at: -Infinity, f: null, x: NaN, z: NaN }, { turn: null, at: -Infinity, f: null, x: NaN, z: NaN }];

  // what the grid was made from: the colliders (how many, the last one and where), the waters (the list and how many); no string a frame
  const sigNow = { n: 0, last: /** @type {RouteCollider | null} */ (null), w: /** @type {unknown} */ (null), wn: 0 };
  const changed = () => {
    const c = area?.colliders ?? [], l = c.length ? c[c.length - 1] : null, w = area?.waters ?? null;
    if (c.length === sigNow.n && l === sigNow.last && w === sigNow.w && (w?.length ?? 0) === sigNow.wn) return false;
    sigNow.n = c.length; sigNow.last = l; sigNow.w = w; sigNow.wn = w?.length ?? 0;
    return true;
  };
  changed();
  const idx = (/** @type {number} */ x, /** @type {number} */ z) => {
    if (!b) return -1;
    const i = Math.round((x - b.minX) / cell), j = Math.round((z - b.minZ) / cell);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  const isOpen = (/** @type {number} */ k) => k >= 0 && open[k] === 1;

  // the colliders, drawn into the grid a few at a time (a cell is shut where isWadeableAt would say no for its centre)
  let rasterAt = 0;
  /** @type {Map<number, RouteCollider[]>} */ const near = new Map();
  /** @type {Map<number, Uint8Array>} */ const sub = new Map();
  const wetNear = new Uint8Array(N); // 1 where a water's box is within reach of the cell
  function raster() {
    const cs = area?.colliders ?? [];
    for (; rasterAt < cs.length; rasterAt++) {
      if (left <= 0) return;
      const c = cs[rasterAt], r = c.r + CAT_RADIUS;
      const i0 = Math.max(0, Math.ceil((c.x - r - cx(0)) / cell)), i1 = Math.min(W - 1, Math.floor((c.x + r - cx(0)) / cell));
      const j0 = Math.max(0, Math.ceil((c.z - r - cz(0)) / cell)), j1 = Math.min(H - 1, Math.floor((c.z + r - cz(0)) / cell));
      const rn = r + cell * 0.75; // (and the open cells it reaches into: a post thinner than a cell, asked exactly by a straight walk)
      const n0 = Math.max(0, Math.ceil((c.x - rn - cx(0)) / cell)), n1 = Math.min(W - 1, Math.floor((c.x + rn - cx(0)) / cell));
      const m0 = Math.max(0, Math.ceil((c.z - rn - cz(0)) / cell)), m1 = Math.min(H - 1, Math.floor((c.z + rn - cz(0)) / cell));
      left -= COST.ask * 0.2 + COST.cell * Math.max(0, n1 - n0 + 1) * Math.max(0, m1 - m0 + 1);
      for (let j = m0; j <= m1; j++) for (let i = n0; i <= n1; i++) {
        const d = Math.hypot(cx(i) - c.x, cz(j) - c.z), q = j * W + i;
        if (d < r && i >= i0 && i <= i1 && j >= j0 && j <= j1) open[q] = 2;
        else if (d < rn) { const l = near.get(q); if (l) l.push(c); else near.set(q, [c]); }
      }
    }
    // the cells near any water's box (beyond it by more than a cat, waterGap is above the margin and the shallows are not asked: isWadeableAt
    // says yes there for sure, so a dry cell is not asked at all). A water of another shape marks every cell, as if each were near
    for (const w of /** @type {{ kind?: string, x?: number, z?: number, r?: number, minX?: number, maxX?: number, minZ?: number, maxZ?: number }[]} */ (area?.waters ?? [])) {
      const box = w.kind === 'circle' ? [Number(w.x) - Number(w.r), Number(w.x) + Number(w.r), Number(w.z) - Number(w.r), Number(w.z) + Number(w.r)] : w.kind === 'rect' ? [Number(w.minX), Number(w.maxX), Number(w.minZ), Number(w.maxZ)] : [NaN];
      if (box.some((v) => !Number.isFinite(v))) { wetNear.fill(1); continue; }
      const pad = CAT_RADIUS + 0.25, i0 = Math.max(0, Math.ceil((box[0] - pad - cx(0)) / cell)), i1 = Math.min(W - 1, Math.floor((box[1] + pad - cx(0)) / cell));
      const j0 = Math.max(0, Math.ceil((box[2] - pad - cz(0)) / cell)), j1 = Math.min(H - 1, Math.floor((box[3] + pad - cz(0)) / cell));
      for (let j = j0; j <= j1; j++) wetNear.fill(1, j * W + i0, j * W + i1 + 1);
    }
    rastered = true;
  }
  function gridSlice() {
    if (!rastered) { raster(); if (!rastered) return; }
    // (every cell asked is counted, and one near much water costs more. The first in water builds the shore
    // pieces once, world/water.js, a cost the player's first wade pays anyway; afterwards every slice stays short)
    for (; gridAt < N; gridAt++) {
      if (open[gridAt] !== 0) continue;
      if (wetNear[gridAt] === 0) { open[gridAt] = 1; left -= COST.dry; continue; }
      open[gridAt] = isWadeableAt(/** @type {never} */ (waterOnly), cx(gridAt % W), cz(Math.floor(gridAt / W))) ? 1 : 3;
      if ((left -= askCost) <= 0) { gridAt++; break; }
    }
    gridDone = gridAt >= N;
  }
  // may she step from cell a into its neighbour in direction d (both open, no corner cut, no rim)?
  function canGo(/** @type {number} */ a, /** @type {number} */ d) {
    const ai = a % W, aj = (a - ai) / W, bi = ai + DIRS[d][0], bj = aj + DIRS[d][1];
    if (bi < 0 || bj < 0 || bi >= W || bj >= H) return false;
    const k = bj * W + bi;
    if (open[k] !== 1 || open[a] !== 1) return false;
    if (d >= 4 && (open[aj * W + bi] !== 1 || open[bj * W + ai] !== 1)) return false;
    if (!steps) return true;
    const e = a * 8 + d;
    if (edge[e] === 0) left -= COST.step, edge[e] =/** @type {RouteGround} */ (ground).canStep?.(cx(ai), cz(aj), cx(bi), cz(bj)) ? 1 : 2;
    return edge[e] === 1;
  }
  const BACK = [1, 0, 3, 2, 7, 6, 5, 4]; // the direction back along each of DIRS

  // a heap of cells by walking distance (stale entries are skipped when popped)
  function push(/** @type {Field} */ f, /** @type {number} */ k, /** @type {number} */ key) {
    if (f.size >= f.heap.length) { const h = new Int32Array(f.heap.length * 2), q = new Float32Array(f.heap.length * 2); h.set(f.heap); q.set(f.keys); f.heap = h; f.keys = q; }
    let i = f.size++;
    while (i > 0) { const p = (i - 1) >> 1; if (f.keys[p] <= key) break; f.heap[i] = f.heap[p]; f.keys[i] = f.keys[p]; i = p; }
    f.heap[i] = k; f.keys[i] = key;
  }
  function pop(/** @type {Field} */ f) {
    const top = f.heap[0], lastK = f.heap[--f.size], lastKey = f.keys[f.size];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= f.size) break;
      if (c + 1 < f.size && f.keys[c + 1] < f.keys[c]) c++;
      if (f.keys[c] >= lastKey) break;
      f.heap[i] = f.heap[c]; f.keys[i] = f.keys[c]; i = c;
    }
    f.heap[i] = lastK; f.keys[i] = lastKey;
    return top;
  }
  /** @returns {Field} */
  function newField(/** @type {RoutePt} */ goal) {
    const f = { gx: goal.x, gz: goal.z, root: { x: goal.x, z: goal.z }, dist: new Float32Array(N).fill(Infinity), parent: new Int32Array(N).fill(-1), heap: new Int32Array(1024), keys: new Float32Array(1024), size: 0, done: false };
    for (const r of [SEED_R, SEED_FAR]) {
      const i0 = Math.max(0, Math.floor((goal.x - r - cx(0)) / cell)), i1 = Math.min(W - 1, Math.ceil((goal.x + r - cx(0)) / cell));
      const j0 = Math.max(0, Math.floor((goal.z - r - cz(0)) / cell)), j1 = Math.min(H - 1, Math.ceil((goal.z + r - cz(0)) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * W + i, d = Math.hypot(cx(i) - goal.x, cz(j) - goal.z);
        if (open[k] === 1 && d <= r && d < f.dist[k]) { f.dist[k] = d; push(f, k, d); }
      }
      if (f.size > 0) break;
    }
    if (f.size === 0) f.done = true; // (nowhere open near the goal: no way, the straight line leads)
    return f;
  }
  function fieldSlice(/** @type {Field} */ f) {
    while (f.size > 0) {
      const ku = f.keys[0], u = pop(f), du = f.dist[u];
      if (ku > du) continue; // (a stale entry: u was reached shorter since)
      for (let d = 0; d < 8; d++) {
        const ui = u % W, uj = (u - ui) / W, vi = ui + DIRS[d][0], vj = uj + DIRS[d][1];
        if (vi < 0 || vj < 0 || vi >= W || vj >= H) continue;
        const v = vj * W + vi;
        if (open[v] !== 1) continue;
        const dv = Math.fround(du + (d >= 4 ? Math.SQRT2 : 1) * cell); // (rounded as stored, so one way is never found twice)
        if (dv >= f.dist[v] || !canGo(v, BACK[d])) continue; // (she walks from v towards the goal: the step is v -> u)
        f.dist[v] = dv; f.parent[v] = u; push(f, v, dv);
      }
      if ((left -= COST.pop) <= 0) return;
    }
    f.done = true;
  }

  /** Building, for at most about `ms` milliseconds: the grid first, then the field for the goal asked last. */
  function work(/** @type {number} */ ms) {
    if (!b) return;
    const t0 = now(); left = ms * 1000; // (counted in work, not read off the clock: the same visit leads the same way on any machine)
    if (gridDone && changed()) { // (a door opened, a collider came or went, the water changed): the grid again
      open.fill(0); edge.fill(0); wetNear.fill(0); near.clear(); sub.clear(); gridAt = 0; rasterAt = 0; gridDone = false; rastered = false; next = null; field = null;
    }
    if (!gridDone) { gridSlice(); stats.gridMs += now() - t0; }
    else {
      if (!next && wanted && (!field || Math.hypot(wanted.x - field.gx, wanted.z - field.gz) > REPLAN)) { next = newField(wanted); stats.fields++; }
      if (next) { const t1 = now(); fieldSlice(next); stats.fieldMs += now() - t1; if (next.done) { field = next; next = null; } }
    }
    stats.lastWork = ms * 1000 - left; stats.longestWork = Math.max(stats.longestWork, stats.lastWork); // (the work this slice did, in the same units as its budget: what the pins judge)
    const took = now() - t0;
    if (took > 0) { stats.slices++; stats.longest = Math.max(stats.longest, took); }
  }

  // a straight walk from a to b she can make: every cell on the line open, and no rim she cannot step
  function clearGrid(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / (cell * 0.5)));
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    for (let s = 1, last = -2; s <= n; s++) {
      const x = ax + (dx * s) / n, z = az + (dz * s) / n, k = idx(x, z);
      if (!isOpen(k)) return false;
      if (k !== last) { // (a cell beside a thin post or the shore: asked exactly, as the walk would)
        last = k;
        const cs = near.get(k);
        if (cs) for (const c of cs) {
          const u = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2));
          if (Math.hypot(ax + dx * u - c.x, az + dz * u - c.z) < c.r + CAT_RADIUS) return false;
        }
      }
      if (wetBeside(k) && !dryAt(k, x, z)) return false;
    }
    return true;
  }
  // a shore cell asked in quarters, each once (0 not asked, 1 she can stand there, 2 too deep)
  function dryAt(/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ z) {
    let m = sub.get(k);
    if (!m) { m = new Uint8Array(16); sub.set(k, m); }
    const i = k % W, j = (k - i) / W;
    const si = Math.min(3, Math.max(0, Math.floor(((x - cx(i)) / cell) * 4 + 2))), sj = Math.min(3, Math.max(0, Math.floor(((z - cz(j)) / cell) * 4 + 2))), q = sj * 4 + si;
    if (m[q] === 0) m[q] = isWadeableAt(/** @type {never} */ (waterOnly), cx(i) + ((si - 1.5) * cell) / 4, cz(j) + ((sj - 1.5) * cell) / 4) ? 1 : 2;
    return m[q] === 1;
  }
  const wetBeside = (/** @type {number} */ k) => { const i = k % W; return (i > 0 && open[k - 1] === 3) || (i < W - 1 && open[k + 1] === 3) || (k >= W && open[k - W] === 3) || (k + W < N && open[k + W] === 3); };
  const clearRim = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => !steps || !!(/** @type {RouteGround} */ (ground).canStep?.(ax, az, bx, bz));
  const clear = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => clearGrid(ax, az, bx, bz) && clearRim(ax, az, bx, bz);
  const look = new Int32Array(LOOK_NODES);
  // the reached cell nearest her (she may stand in a cell's shut corner, or just off the grid's open ground)
  function startCell(/** @type {Field} */ f, /** @type {RoutePt} */ p) {
    const k = idx(p.x, p.z);
    if (k >= 0 && f.dist[k] < Infinity) return k;
    if (!b) return -1;
    const i0 = Math.round((p.x - b.minX) / cell), j0 = Math.round((p.z - b.minZ) / cell);
    let best = -1, bd = Infinity;
    for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const q = j * W + i, d = Math.hypot(cx(i) - p.x, cz(j) - p.z);
      if (f.dist[q] < Infinity && d < bd && clear(p.x, p.z, cx(i), cz(j))) { bd = d; best = q; }
    }
    return best;
  }
  const distAt = (/** @type {Field} */ f, /** @type {number} */ x, /** @type {number} */ z) => { const k = idx(x, z); return k >= 0 ? f.dist[k] : Infinity; };

  /** The point to show this cat: the next turn of the way she can see, or the goal. */
  function aim(/** @type {number} */ slot, /** @type {RoutePt} */ cat, /** @type {RoutePt} */ goal, /** @type {number} */ t) {
    const me = slots[slot] ?? slots[0];
    wanted = goal;
    if (!b || (goal.level !== undefined && ground && goal.level - ground.y(goal.x, goal.z) > LEVEL_OFF)) { me.turn = null; return goal; }
    const f = field;
    if (!f || Math.hypot(goal.x - f.gx, goal.z - f.gz) > STALE) { me.turn = null; return goal; } // (a new step's goal: straight until its field is made)
    if (me.turn && Math.hypot(cat.x - me.turn.x, cat.z - me.turn.z) < REACHED && (cat.x !== me.x || cat.z !== me.z)) { me.turn = null; me.at = -Infinity; } // (passed; from the very spot of the last look the look would say the same)
    if (t - me.at < LOOK_EVERY && t >= me.at && f === me.f) return me.turn ?? goal; // (a look five times a second, the turn or the goal it showed)
    me.at = t; me.f = f; me.x = cat.x; me.z = cat.z;
    const k = startCell(f, cat);
    if (k < 0) { me.turn = null; return goal; } // (no way known from here: the straight line, as before)
    const walk = f.dist[k] + Math.hypot(goal.x - f.gx, goal.z - f.gz);
    const st = Math.hypot(goal.x - cat.x, goal.z - cat.z), u = Math.max(0, st - OPEN_STOP) / (st || 1); // (the line up to just short of the goal: a goal often stands in a collider)
    if (walk <= NEAR_WALK || (walk <= OPEN_NEAR && clear(cat.x, cat.z, cat.x + (goal.x - cat.x) * u, cat.z + (goal.z - cat.z) * u))) { me.turn = null; return goal; } // (the last metres of open ground: the pin on the goal itself)
    if (clear(cat.x, cat.z, goal.x, goal.z)) { me.turn = null; return goal; }
    // along the way from her cell: the cells she can see before the first two she cannot (the grid only, cheap); then, from the farthest back,
    // the first whose straight walk has no rim she cannot step (the ground asked a few times at most)
    let seen = 0, miss = 0;
    for (let q = f.parent[k], n = 0; q >= 0 && n < LOOK_NODES; q = f.parent[q], n++) {
      if (clearGrid(cat.x, cat.z, cx(q % W), cz(Math.floor(q / W)))) { look[seen++] = q; miss = 0; }
      else if (++miss >= 2) break;
    }
    let best = -1;
    for (let s = seen - 1, tries = 0; s >= 0 && tries < 6; s--, tries++) if (clearRim(cat.x, cat.z, cx(look[s] % W), cz(Math.floor(look[s] / W)))) { best = look[s]; break; }
    if (best >= 0 && f.parent[best] < 0) { me.turn = null; return goal; } // (the way's end, in sight: the goal leads)
    if (best < 0) best = f.parent[k] >= 0 ? f.parent[k] : k;
    const cand = { x: cx(best % W), z: cz(Math.floor(best / W)), d: f.dist[best] };
    const keep = me.turn;
    if (keep) {
      const dk = distAt(f, keep.x, keep.z);
      if (dk < f.dist[k] && clear(cat.x, cat.z, keep.x, keep.z) && !(cand.d < dk - AHEAD)) { keep.d = dk; return keep; } // (steady: no flicker between two ways)
    }
    me.turn = cand;
    return cand;
  }

  return {
    work,
    aim,
    /** forget a cat's turn (a new step) */
    reset(/** @type {number} */ slot) { const me = slots[slot]; if (me) { me.turn = null; me.at = -Infinity; } },
    /** the grid is made and a field leads */
    get ready() { return gridDone && !!field; },
    /** the field for this goal is made (none newer is being made) */
    leadsTo(/** @type {RoutePt} */ g) { return gridDone && !!field && !next && Math.hypot(g.x - field.gx, g.z - field.gz) <= REPLAN; },
    /** no way from here to the goal (the field is made, and her cell is not on it) */
    noWay(/** @type {RoutePt} */ cat) { return !!field && field.done && startCell(field, cat) < 0; },
    stats,
    cell,
  };
}
