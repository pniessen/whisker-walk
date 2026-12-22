// What the walkable world map shows for one save: the stops (one per place of the world map), the roads between them, which
// places are behind a gate, and where the cat starts. Pure: no DOM, no THREE, nothing written to the save.
import { worldMapModel } from '../worldmap.js';
import { LAND } from '../territories.js';
import { STREET_LAND, GATE_LAND, TOWN_LAND } from '../worldmap.js';
import { SCALE, MOON_H, buildLinks, buildGraph, atNode, nearest, route, reachable } from './graph.js';
import { foundPairs, addTunnelEdges } from './tunnels.js';
import { groundH } from './terrain.js';
import { campSites } from './geography.js';
import { FLAG_LAND, SKY_H } from '../flagplaces.js';
import { seam } from './lsseam.js';

/** @type {Record<string, string>} */
export const LANDS = { ...LAND, ...STREET_LAND, ...GATE_LAND, ...TOWN_LAND, ...FLAG_LAND };

// Can she walk to this place now? A place she owns, today's place, or a free one that is open. Everything else (a gate
// still shut, one that costs paws, one not built yet) stands behind a gate on its road.
export const isOpen = (/** @type {{ status?: string, locked?: boolean, owned?: boolean, selected?: boolean, price?: number }} */ r) => r.status === 'built' && !r.locked && (r.owned || r.selected || r.price === 0);

const bits = (/** @type {unknown} */ n) => { let c = 0; for (let v = Number(n) | 0; v; v &= v - 1) c++; return c; };

/** The three progress marks of a place for this save: its story, its jobs, its finds (null: the place has none to count). */
/** @typedef {ReturnType<typeof walkMapModel>} WalkModel */
/** @typedef {WalkModel['stops'][number]} WalkStop */
/** @typedef {import('./graph.js').Pos} Pos */

export function progressMarks(/** @type {import('../types/save.js').State | null | undefined} */ state, /** @type {string} */ areaId, story = /** @type {{ finished?: boolean } | null} */ (null)) {
  const done = state?.jobs?.done && typeof state.jobs.done === 'object' ? Object.keys(state.jobs.done).filter((k) => k.startsWith(`${areaId}-`)) : [];
  const album = /** @type {Record<string, { album?: unknown } | undefined> | null | undefined} */ (state)?.[areaId]?.album ?? state?.jobs?.album?.[areaId];
  return {
    story: story ? (story.finished ? 'done' : 'begun') : null,
    jobs: done.length,
    finds: Number.isFinite(Number(album)) && album !== undefined ? bits(album) : null,
    walks: Math.max(0, Math.floor(Number(state?.walks?.[areaId]) || 0)),
  };
}

/**
 * The save and the catalog are worldMapModel's.
 * @returns the stops, links and graph; `start` is the id of the stop the cat stands at (today's place)
 */
export function walkMapModel(/** @type {import('../types/save.js').State | null | undefined} */ state, /** @type {typeof import('../progression.js').CATALOG} */ catalog, { touch = false } = /** @type {{ touch?: boolean }} */ ({})) {
  return seam.parts ? /** @type {ReturnType<typeof todayModel>} */ (seam.parts.walkMapModel(state, catalog, { touch })) : todayModel(state, catalog, touch); // (the landscape map, ?landscape=1)
}
function todayModel(/** @type {import('../types/save.js').State | null | undefined} */ state, /** @type {typeof import('../progression.js').CATALOG} */ catalog, /** @type {boolean} */ touch) {
  const wm = worldMapModel(state, catalog, { touch });
  const stops = wm.regions.map((r) => ({
    id: r.areaId, regionId: r.id, name: r.name, kind: r.kind,
    x: r.x * SCALE, z: r.y * SCALE, h: r.id === 'moon' ? MOON_H : r.id === 'skyreach' ? SKY_H : r.afar ? 0 : groundH(r.x * SCALE, r.y * SCALE), // (on its terrace)
    afar: !!r.afar, owned: !!r.owned, selected: !!r.selected, locked: !!r.locked, canOpen: !!r.canOpen, price: r.price, status: r.status,
    line: r.line, mapLine: r.mapLine, next: !!r.next, upNext: !!r.next, // markNext marks the region itself (wm.next is that region, not an id), so read the mark
    color: LANDS[r.id] ?? '#b9dc8f',
    open: isOpen(r),
  }));
  /** @type {Record<string, string>} */
  const requires = {};
  for (const s of stops) { const q = /** @type {Record<string, { requires?: { area?: string } } | undefined>} */ (catalog?.areas)?.[s.id]?.requires; if (q?.area) requires[s.id] = q.area; }
  const blocked = stops.filter((s) => !s.open).map((s) => s.id);
  const links = buildLinks(stops, requires);
  const graph = buildGraph(stops, links, blocked);
  const tunnels = foundPairs(state); // a found secret tunnel is also a road between its two places (?tunnels=1)
  if (tunnels.length) addTunnelEdges(graph, stops, tunnels);
  const at = stops.find((s) => s.selected) ?? stops.find((s) => s.id === 'neighborhood') ?? stops[0];
  return { wm, stops, links, graph, blocked, start: at.id, requires, tunnels, camps: campSites(wm, links) };
}

/** The node a trip to this place ends at: the place itself, or its gate while it is shut. */
export const targetNode = (/** @type {WalkModel} */ m, /** @type {string} */ id) => (m.blocked.includes(id) ? `${id}#gate` : id);

/**
 * A walk to a place from a position: { pts, len, to } for the place (or its gate; or, when the gate cannot be reached
 * either, the reachable spot nearest it), null when she is already there or there is no way.
 */
export function tripTo(/** @type {WalkModel} */ m, /** @type {Pos} */ from, /** @type {string} */ id) {
  const g = m.graph;
  let to = targetNode(m, id);
  if (!g.nodes.has(to)) return null;
  if (from.node && from.node === to) return null;
  let r = route(g, from, atNode(g, to));
  if (!r) {
    // behind another closed place: walk as near as the roads go
    const stop = /** @type {NonNullable<typeof m.stops[number]>} */ (m.stops.find((s) => s.id === id));
    const ok = reachable(g, from.node ?? g.edges[/** @type {number} */ (from.edge)].a);
    /** @type {{ n: string, d: number } | null} */ let near = null;
    for (const n of ok) { const nd = g.nodes.get(n); if (nd) { const d = Math.hypot(nd.x - stop.x, nd.z - stop.z); if (!near || d < near.d) near = { n, d }; } }
    if (!near || near.n === from.node) return null;
    to = near.n;
    r = route(g, from, atNode(g, to));
  }
  return r ? { ...r, to } : null;
}

/** A tap on the ground at (x, z): a walk to the road nearest it (or to the stop it landed on). null when it is far from any road. */
export function tripToPoint(/** @type {WalkModel} */ m, /** @type {Pos} */ from, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ snap) {
  const hit = m.stops.find((s) => Math.hypot(s.x - x, s.z - z) < 6.5);
  if (hit) return tripTo(m, from, hit.id);
  const n = nearest(m.graph, x, z);
  if (!n || n.dist > snap) return null;
  const r = route(m.graph, from, n.pos);
  return r ? { ...r, to: n.pos.node } : null;
}
