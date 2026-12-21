// The walkable world map's path graph (docs/research/walkable-world-map-2026-12.md, option B). Pure: no DOM, no THREE.
//
// Stops are the places of the world map (src/worldmap.js), one each, in scene units (map units / 10). Links are the roads
// between them: draft 2's GATEWAYS first, then the roads of the unlock order (a place's `requires`), then the shortest
// links that join whatever is still apart, so every place is reachable from every other. A link is a polyline
// ([x, z, h] points, h the height of the way: the ground's (terrain.js groundH) on a road, the deck's on the pier, the beam's
// up to the Moon, which is up in the sky). Every link is cut into short steps (STEP_LEN) so it follows the hills.
//
// A place she cannot enter yet is `blocked`: its own node is shut, and a gate stands on its road, GATE_D from its
// centre. The cat can walk to the gate, never past it. When the place unlocks the model is rebuilt and the gate is gone.

import { GATEWAYS, MOON_BEAM } from '../worldmap.js';
import { SKY_BEAM, SKY_BEAM_FROM } from '../flagplaces.js';
import { groundH } from './terrain.js';

export const SCALE = 0.1; // scene units per map unit
export const MOON_H = 7; // how high the Moon's rock floats
export const PLAZA_R = 5; // a stop's plaza
export const GATE_D = 8; // from a blocked stop's centre to its gate, along its road
export const TAP_SNAP = 14; // a tap this near a road (scene units) walks to it
export const STEP_LEN = 1.5; // a link's points are at most this far apart, each at the ground's height

/** @type {(a: number[], b: number[]) => number} */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** @type {(a: number[], b: number[], t: number) => number[]} */
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t];

function cubic(/** @type {number[][]} */ p, /** @type {number} */ t) {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((k) => w[0] * p[0][k] + w[1] * p[1][k] + w[2] * p[2][k] + w[3] * p[3][k]);
}

/** Length along a polyline, and the running length at each point. */
export function measure(/** @type {number[][]} */ pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return { cum, len: cum[cum.length - 1] };
}

/** The point at distance d along a polyline (clamped), with the unit direction there. */
export function pointAt(/** @type {number[][]} */ pts, /** @type {number[]} */ cum, /** @type {number} */ d) {
  const len = cum[cum.length - 1];
  const s = Math.min(Math.max(d, 0), len);
  let i = 1;
  while (i < pts.length - 1 && cum[i] < s) i++;
  const span = cum[i] - cum[i - 1] || 1;
  const p = lerp(pts[i - 1], pts[i], (s - cum[i - 1]) / span);
  const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
  const n = Math.hypot(dx, dz) || 1;
  return { x: p[0], z: p[1], h: p[2], dx: dx / n, dz: dz / n };
}

/** The points of a polyline between distances d0 and d1 (d0 > d1 walks it backwards). */
export function slice(/** @type {number[][]} */ pts, /** @type {number[]} */ cum, /** @type {number} */ d0, /** @type {number} */ d1) {
  const out = [];
  const a = pointAt(pts, cum, d0);
  out.push([a.x, a.z, a.h]);
  if (d1 >= d0) { for (let i = 0; i < pts.length; i++) if (cum[i] > d0 + 1e-9 && cum[i] < d1 - 1e-9) out.push(pts[i]); }
  else { for (let i = pts.length - 1; i >= 0; i--) if (cum[i] < d0 - 1e-9 && cum[i] > d1 + 1e-9) out.push(pts[i]); }
  const b = pointAt(pts, cum, d1);
  out.push([b.x, b.z, b.h]);
  return out;
}

// Where a point lands nearest a polyline: { d (along it), dist }.
function project(/** @type {number[][]} */ pts, /** @type {number[]} */ cum, /** @type {number} */ x, /** @type {number} */ z) {
  let best = { d: 0, dist: Infinity };
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const vx = bx - ax, vz = bz - az;
    const l2 = vx * vx + vz * vz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / l2));
    const dd = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
    if (dd < best.dist) best = { d: cum[i - 1] + t * Math.sqrt(l2), dist: dd };
  }
  return best;
}

// A road's shape: from a's centre, through the gateway's own bends, to b's centre.
function gatewayPts(/** @type {{ road: number[][] }} */ g, /** @type {{ x: number, z: number, h?: number }} */ A, /** @type {{ x: number, z: number, h?: number }} */ B) {
  const road = g.road.map((/** @type {number[]} */ p) => [p[0], p[1]]);
  const mid = [];
  for (let i = 1; i < 16; i++) { const [x, y] = cubic(road, i / 16); mid.push([x * SCALE, y * SCALE, 0]); }
  return [[A.x, A.z, 0], ...mid, [B.x, B.z, 0]];
}

// The Moon's road is not on the ground: the beam, up through the gap between the Fairground and the Farm.
function beamPts(/** @type {{ x: number, z: number, h?: number }} */ A, /** @type {{ x: number, z: number, h?: number }} */ B, /** @type {number[][]} */ beam = MOON_BEAM) {
  const hs = [0, 0, 1.5, 5];
  const mid = beam.slice(0, 4).map((/** @type {number[]} */ p, /** @type {number} */ i) => [p[0] * SCALE, p[1] * SCALE, hs[i]]);
  return [[A.x, A.z, A.h ?? 0], ...mid, [B.x, B.z, B.h ?? 0]];
}

/**
 * A link's points every STEP_LEN or less, each at the height of its way: the ground on a road; on the pier the deck, which runs
 * straight between its two ends and never under the land; on the beam its own rise, always clear of the hills.
 * @param {number[][]} pts
 */
export function drape(pts, kind = 'road') {
  /** @type {number[][]} */
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a, b) / STEP_LEN));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push(lerp(a, b, k / n));
  }
  let run = 0;
  out.forEach((p, i) => {
    const g = groundH(p[0], p[1]);
    if (i) run += dist(out[i - 1], p);
    p[2] = kind === 'road' ? g : kind === 'pier' ? Math.max(p[2], g) : Math.max(p[2], g + Math.min(0.8, run * 0.15));
  });
  if (kind !== 'road') return out;
  // where a ridge of the land bulges over the straight between two points, a point between them, so the road goes over it
  const fine = [out[0]];
  /** @type {(a: number[], b: number[], depth: number) => void} */
  const split = (a, b, depth) => {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0];
    m[2] = groundH(m[0], m[1]);
    if (depth < 4 && m[2] - (a[2] + b[2]) / 2 > 0.03) { split(a, m, depth + 1); fine.push(m); split(m, b, depth + 1); }
  };
  for (let i = 1; i < out.length; i++) { split(out[i - 1], out[i], 0); fine.push(out[i]); }
  return fine;
}

/**
 * The links between these stops. stops: { id, x, z, h }[] (area ids). requires: { [id]: parent id }, from the catalog.
 * @returns {{ a: string, b: string, kind: string, pts: number[][] }[]}
 */
export function buildLinks(/** @type {WalkStop[]} */ stops, /** @type {Record<string, string>} */ requires = {}) {
  /** @type {Map<string, WalkStop>} */
  const by = new Map(stops.map((s) => [s.id, s]));
  const stopOf = (/** @type {string} */ id) => /** @type {WalkStop} */ (by.get(id));
  /** @type {{ a: string, b: string, kind: string, pts: number[][] }[]} */
  const links = [];
  const has = (/** @type {string} */ a, /** @type {string} */ b) => links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const comp = new Map(stops.map((s) => [s.id, s.id]));
  const root = (/** @type {string} */ id) => { while (comp.get(id) !== id) id = /** @type {string} */ (comp.get(id)); return id; };
  const xz = (/** @type {string} */ id) => [stopOf(id).x, stopOf(id).z];
  const add = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ kind, /** @type {number[][] | undefined} */ pts = undefined) => {
    if (a === b || has(a, b)) return false;
    links.push({ a, b, kind, pts: pts ?? [[...xz(a), stopOf(a).h ?? 0], [...xz(b), stopOf(b).h ?? 0]] });
    comp.set(root(a), root(b));
    return true;
  };
  for (const g of GATEWAYS) if (by.has(g.from) && by.has(g.to)) add(g.from, g.to, 'road', gatewayPts(g, stopOf(g.from), stopOf(g.to)));
  if (by.has('park') && by.has('moon')) add('park', 'moon', 'beam', beamPts(stopOf('park'), stopOf('moon')));
  if (by.has(SKY_BEAM_FROM) && by.has('skyreach')) add(SKY_BEAM_FROM, 'skyreach', 'beam', beamPts(stopOf(SKY_BEAM_FROM), stopOf('skyreach'), SKY_BEAM));
  if (by.has('seaside') && by.has('reef')) add('seaside', 'reef', 'pier');
  // a straight road that would run through a third place is not wanted
  const nearAnother = (/** @type {string} */ a, /** @type {string} */ b) => {
    const pts = [xz(a), xz(b)];
    const m = measure(pts);
    return stops.some((s) => s.id !== a && s.id !== b && project(pts, m.cum, s.x, s.z).dist < 9);
  };
  const parents = Object.entries(requires)
    .filter(([c, p]) => by.has(c) && by.has(p))
    .map(([c, p]) => ({ a: p, b: c, len: dist(xz(p), xz(c)) }))
    .sort((x, y) => x.len - y.len);
  for (const r of parents) {
    if (has(r.a, r.b) || nearAnother(r.a, r.b)) continue;
    if (root(r.a) !== root(r.b) || r.len <= 30) add(r.a, r.b, 'road');
  }
  // whatever is still apart: the shortest links between the pieces, until there is one piece
  for (;;) {
    /** @type {{ a: string, b: string, len: number } | null} */
    let best = null;
    for (const s of stops) for (const t of stops) {
      if (s.id >= t.id || root(s.id) === root(t.id)) continue;
      const len = dist(xz(s.id), xz(t.id)) + (nearAnother(s.id, t.id) ? 1000 : 0);
      if (!best || len < best.len) best = { a: s.id, b: t.id, len };
    }
    if (!best) break;
    add(best.a, best.b, 'road');
  }
  // the ferry (M3) comes last, an extra link: added before the roads, it joined the Docks and the Savanna early and a road was left out
  if (by.has('docks') && by.has('savanna')) add('docks', 'savanna', 'ferry');
  for (const l of links) l.pts = drape(l.pts, l.kind);
  return links;
}

/**
 * The graph. blocked: ids of the stops whose node is shut. Every blocked stop gets a gate node on its road to its
 * nearest open neighbour (else its shortest road); its other roads are closed.
 * @param {{ id: string, x: number, z: number, h?: number }[]} stops
 * @param {{ a: string, b: string, kind: string, pts: number[][] }[]} links
 */
export function buildGraph(stops, links, blocked = /** @type {string[]} */ ([])) {
  const shut = new Set(blocked);
  /** @type {Map<string, { id: string, x: number, z: number, h: number, shut: boolean, gate: string | null, dx?: number, dz?: number }>} */
  const nodes = new Map(stops.map((s) => [s.id, { id: s.id, x: s.x, z: s.z, h: s.h ?? 0, shut: shut.has(s.id), gate: null }]));
  /** @type {{ id: number, a: string, b: string, pts: number[][], cum: number[], len: number, open: boolean, kind: string }[]} */
  const edges = [];
  /** @type {Map<{ a: string, b: string }, string[]>} */
  const gateLink = new Map(); // a road -> the shut places that have their gate on it (one at each end at most)
  for (const id of shut) {
    const mine = links.filter((l) => l.a === id || l.b === id);
    const other = (/** @type {{ a: string, b: string }} */ l) => (l.a === id ? l.b : l.a);
    const pool = mine.filter((l) => !shut.has(other(l)));
    const pick = (pool.length ? pool : mine).map((l) => ({ l, len: measure(l.pts).len })).sort((x, y) => x.len - y.len)[0];
    if (pick) gateLink.set(pick.l, [...(gateLink.get(pick.l) ?? []), id]);
  }
  const gateNode = (/** @type {string} */ gid, /** @type {{ x: number, z: number, h: number, dx: number, dz: number }} */ at) => {
    const n = { id: `${gid}#gate`, x: at.x, z: at.z, h: at.h, shut: false, gate: gid, dx: at.dx, dz: at.dz };
    nodes.set(n.id, n);
    return n;
  };
  const push = (/** @type {string} */ a, /** @type {string} */ b, /** @type {number[][]} */ pts, /** @type {boolean} */ open, /** @type {string} */ kind) => { const m = measure(pts); edges.push({ id: edges.length, a, b, pts, cum: m.cum, len: m.len, open, kind }); };
  for (const l of links) {
    const gates = gateLink.get(l);
    if (!gates) { push(l.a, l.b, l.pts, !shut.has(l.a) && !shut.has(l.b), l.kind); continue; }
    // split the road at each gate: [shut place .. gate] is shut, the road beyond it is open unless the far end is shut too
    const m = measure(l.pts);
    const gd = Math.min(GATE_D, m.len * (gates.length === 2 ? 0.3 : 0.45));
    const cuts = [{ id: l.a, d: 0, node: l.a }];
    if (gates.includes(l.a)) cuts.push({ id: l.a, d: gd, node: gateNode(l.a, pointAt(l.pts, m.cum, gd)).id });
    if (gates.includes(l.b)) cuts.push({ id: l.b, d: m.len - gd, node: gateNode(l.b, pointAt(l.pts, m.cum, m.len - gd)).id });
    cuts.push({ id: l.b, d: m.len, node: l.b });
    for (let i = 1; i < cuts.length; i++) {
      const from = cuts[i - 1], to = cuts[i];
      const intoShut = (from.node === l.a && shut.has(l.a)) || (to.node === l.b && shut.has(l.b)); // the piece that ends at a shut place's own node
      const between = gates.length === 2 && i === 2; // the stretch between two gates
      push(from.node, to.node, slice(l.pts, m.cum, from.d, to.d), !intoShut && !between, l.kind);
    }
  }
  /** @type {Map<string, typeof edges>} */
  const adj = new Map([...nodes.keys()].map((k) => [k, []]));
  for (const e of edges) { adj.get(e.a)?.push(e); adj.get(e.b)?.push(e); }
  return { nodes, edges, adj };
}

/** @typedef {ReturnType<typeof buildGraph>} Graph */
/** @typedef {{ id: string, x: number, z: number, h: number }} WalkStop */
/** @typedef {{ node: string | null, x: number, z: number, h: number, edge: number | null, d: number }} Pos */

/** A position at a node. @param {Graph} g @param {string} id @returns {Pos} */
export const atNode = (g, id) => { const n = /** @type {NonNullable<ReturnType<Graph['nodes']['get']>>} */ (g.nodes.get(id)); return { node: id, x: n.x, z: n.z, h: n.h, edge: null, d: 0 }; };

/** A position on an edge, d along it from edge.a (it snaps to a node at either end). @param {Graph} g @returns {Pos} */
export function onEdge(g, /** @type {number} */ edge, /** @type {number} */ d) {
  const e = g.edges[edge];
  if (d <= 0.05) return atNode(g, e.a);
  if (d >= e.len - 0.05) return atNode(g, e.b);
  const p = pointAt(e.pts, e.cum, d);
  return { node: null, x: p.x, z: p.z, h: p.h, edge, d };
}

/** The nearest point on an open road to (x, z), as a position, with how far away it was. null when there is none. @param {Graph} g */
export function nearest(g, /** @type {number} */ x, /** @type {number} */ z) {
  /** @type {{ edge: number, d: number, dist: number } | null} */
  let best = null;
  for (const e of g.edges) {
    if (!e.open || e.kind === 'tunnel') continue; // (a tap or a stop mid-way never lands underground)
    const p = project(e.pts, e.cum, x, z);
    if (!best || p.dist < best.dist) best = { edge: e.id, d: p.d, dist: p.dist };
  }
  if (!best) return null;
  return { pos: onEdge(g, best.edge, best.d), dist: best.dist };
}

/** Every node the cat can walk to from here over open roads. @param {Graph} g */
export function reachable(g, /** @type {string} */ from) {
  const seen = new Set([from]);
  const q = [from];
  while (q.length) {
    const id = /** @type {string} */ (q.shift());
    for (const e of g.adj.get(id) ?? []) {
      if (!e.open) continue;
      const o = e.a === id ? e.b : e.a;
      if (!seen.has(o)) { seen.add(o); q.push(o); }
    }
  }
  return seen;
}

/**
 * The walk from one position to another over open roads: { pts, len } (a polyline of [x, z, h]), or null when there is no way.
 * @param {Graph} g @param {Pos} from @param {Pos} to
 */
export function route(g, from, to) {
  const ends = (/** @type {Pos} */ p) => {
    if (p.node) return [{ node: p.node, cost: 0 }];
    const e = g.edges[/** @type {number} */ (p.edge)];
    return [{ node: e.a, cost: p.d }, { node: e.b, cost: e.len - p.d }];
  };
  if (!from.node && !to.node && from.edge === to.edge) {
    const e = g.edges[/** @type {number} */ (from.edge)];
    return { pts: slice(e.pts, e.cum, from.d, to.d), len: Math.abs(to.d - from.d) };
  }
  /** @type {Map<string, number>} */ const best = new Map();
  /** @type {Map<string, { from: string, edge: (typeof g.edges)[number] } | null>} */ const prev = new Map();
  const done = new Set();
  for (const s of ends(from)) if (!best.has(s.node) || s.cost < /** @type {number} */ (best.get(s.node))) { best.set(s.node, s.cost); prev.set(s.node, null); }
  for (;;) {
    /** @type {string | null} */ let u = null;
    for (const [k, v] of best) if (!done.has(k) && (u === null || v < /** @type {number} */ (best.get(u)))) u = k;
    if (u === null) break;
    done.add(u);
    for (const e of g.adj.get(u) ?? []) {
      if (!e.open) continue;
      const o = e.a === u ? e.b : e.a;
      const nd = /** @type {number} */ (best.get(u)) + e.len;
      if (!best.has(o) || nd < /** @type {number} */ (best.get(o))) { best.set(o, nd); prev.set(o, { from: u, edge: e }); }
    }
  }
  /** @type {{ node: string, total: number } | null} */ let goal = null;
  for (const t of ends(to)) {
    const c = best.get(t.node);
    if (c !== undefined && (!goal || c + t.cost < goal.total)) goal = { node: t.node, total: c + t.cost };
  }
  if (!goal) return null;
  const chain = [];
  for (let n = goal.node, p = prev.get(n); p; n = p.from, p = prev.get(n)) chain.unshift({ edge: p.edge, from: p.from });
  const startNode = chain.length ? chain[0].from : goal.node;
  /** @type {number[][]} */ let pts = [];
  const push = (/** @type {number[][]} */ arr) => { for (const p of arr) { const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) pts.push(p); } };
  if (!from.node) {
    const e = g.edges[/** @type {number} */ (from.edge)];
    push(slice(e.pts, e.cum, from.d, startNode === e.a ? 0 : e.len));
  } else push([[from.x, from.z, from.h]]);
  for (const c of chain) push(c.from === c.edge.a ? c.edge.pts : [...c.edge.pts].reverse());
  if (!to.node) {
    const e = g.edges[/** @type {number} */ (to.edge)];
    push(slice(e.pts, e.cum, goal.node === e.a ? 0 : e.len, to.d));
  }
  if (pts.length < 2) pts = [[from.x, from.z, from.h], [to.x, to.z, to.h]];
  return { pts, len: measure(pts).len };
}

const AHEAD = 10; // how far along a road its way is judged (its first short step alone can mislead where it bends)
const LEAST = 0.2; // a road this little the way of the push is taken when none is nearer it (over walker.js's 0.15 stop)

/** How well a push matches the way a road heads from its end (fwd: from a): the cosine, 1 straight on. */
export function headingCos(/** @type {Graph['edges'][number]} */ e, /** @type {boolean} */ fwd, /** @type {number} */ dx, /** @type {number} */ dz) {
  const far = Math.min(AHEAD, e.len);
  const here = pointAt(e.pts, e.cum, fwd ? 0 : e.len), out = pointAt(e.pts, e.cum, fwd ? far : e.len - far);
  const vx = out.x - here.x, vz = out.z - here.z;
  return (vx * dx + vz * dz) / ((Math.hypot(vx, vz) || 1) * (Math.hypot(dx, dz) || 1));
}

/**
 * The road out of a node that lies best the way the stick points (dx east, dz south, in scene axes): { edge, fwd, to, c } (fwd:
 * the walk goes from the edge's a to its b), or null when nothing lies that way.
 * @param {Graph} g
 */
export function stepEdge(g, /** @type {string} */ nodeId, /** @type {number} */ dx, /** @type {number} */ dz) {
  /** @type {{ c: number, edge: Graph['edges'][number], fwd: boolean, to: string } | null} */ let best = null;
  for (const e of g.adj.get(nodeId) ?? []) {
    if (!e.open) continue;
    const fwd = e.a === nodeId;
    const c = headingCos(e, fwd, dx, dz);
    if (c > LEAST && (!best || c > best.c)) best = { c, edge: e, fwd, to: fwd ? e.b : e.a };
  }
  return best;
}

/** A step with the stick: the neighbour node (over an open road) that lies that way, or null. @param {Graph} g */
export const stepFrom = (g, /** @type {string} */ nodeId, /** @type {number} */ dx, /** @type {number} */ dz) => stepEdge(g, nodeId, dx, dz)?.to ?? null;

/** How long a walk of this length takes: quick, and never more than MAX_S (the owner's limit is 3 s). 0 under reduced motion. */
export const BASE_SPEED = 48; // scene units a second on a short hop
export const MAX_S = 2.6;
export const walkSeconds = (/** @type {number} */ len, reduced = false) => (reduced ? 0 : Math.min(MAX_S, Math.max(0.3, len / BASE_SPEED)));
