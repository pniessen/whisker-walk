// What the landscape map (?landscape=1) shows for one save: today's places (worldMapModel's rows, their states and gates unchanged)
// moved to their spots in src/mapregions.js, the roads of ROADS between them, and the places whose world is not on yet as sites
// (no plaza, no name, no gate, not a stop) with a dashed "road later". A secret place not found has nothing at all. The World
// Tour's stops leave the land: the balloon is their way (spec section 7). Pure: no DOM, no THREE, nothing written to the save.
import { worldMapModel } from '../../worldmap.js';
import { PLACES, ROADS, SECRET_IDS, TOUR_IDS, regionOf } from '../../mapregions.js';
import { SKY_H } from '../../flagplaces.js';
import { isOpen, LANDS } from '../model.js';
import { MOON_H, buildGraph, drape } from '../graph.js';
import { foundPairs, addTunnelEdges } from '../tunnels.js';
import { lineDist, CAMP_R } from '../geography.js';
import { S, SEA_Y, groundH, riverDist, lakeIn, coastDist } from './land.js';

const STEP_LEN = 1.5;
/** Kinds of ROADS as the walk knows them: a path is walked like a road; a boat crosses the water; a beam rises to the sky. */
/** @type {Record<string, string>} */
const KIND = { road: 'road', path: 'road', boat: 'boat', secret: 'secret', beam: 'beam' };

/** Where a place stands in the land, scene units (null: no row). @param {string} id */
export function spotOf(id) {
  const p = Object.hasOwn(PLACES, id) ? PLACES[id] : null;
  return p ? { x: p[1] * S, z: p[2] * S } : null;
}
/** How high a place stands: the sky's float, the Reef at sea, the rest on the land. @param {string} id @param {number} x @param {number} z */
export function heightOf(id, x, z) {
  if (id === 'moon') return MOON_H;
  if (regionOf(id) === 'sky') return SKY_H;
  return id === 'reef' ? 0 : groundH(x, z);
}

/** A boat's lane: every STEP_LEN, on the water (or the land at its two ends). @param {number[][]} pts */
function lane(pts) {
  /** @type {number[][]} */ const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_LEN));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * (k / n), z = a[1] + (b[1] - a[1]) * (k / n); out.push([x, z, Math.max(groundH(x, z), SEA_Y + 0.12)]); }
  }
  return out;
}

/** @typedef {{ id: string, x: number, z: number, h: number, afar?: boolean }} Spot */
/** @typedef {{ a: string, b: string, kind: string, pts: number[][] }} Link */

/** The ways between these stops: the rows of ROADS (a secret one only once both ends are shown), then the shortest joins for anything still apart. @param {Spot[]} stops */
export function landscapeLinks(stops) {
  const by = new Map(stops.map((s) => [s.id, s]));
  /** @type {Link[]} */ const links = [];
  const comp = new Map(stops.map((s) => [s.id, s.id]));
  const root = (/** @type {string} */ id) => { while (comp.get(id) !== id) id = /** @type {string} */ (comp.get(id)); return id; };
  const add = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ kind, /** @type {number[][]} */ pts) => { links.push({ a, b, kind, pts }); comp.set(root(a), root(b)); };
  for (const r of ROADS) {
    const A = by.get(r.from), B = by.get(r.to);
    if (!A || !B) continue;
    const kind = KIND[r.kind], mid = (r.via ?? []).map((p) => [p[0] * S, p[1] * S, 0]);
    const pts = [[A.x, A.z, A.h], ...mid, [B.x, B.z, B.h]];
    if (kind === 'beam') add(r.from, r.to, kind, drape([[A.x, A.z, A.h], [A.x + (B.x - A.x) * 0.15, A.z + (B.z - A.z) * 0.15, A.h + 5], [B.x, B.z, B.h]], 'beam'));
    else add(r.from, r.to, kind, kind === 'boat' ? lane(pts) : drape(pts, 'road'));
  }
  for (;;) { // whatever is still apart (a place with no row yet, a secret one whose host is off): the shortest straight join, never to a place afar
    /** @type {{ a: Spot, b: Spot, len: number } | null} */ let best = null;
    for (const s of stops) for (const t of stops) {
      if (s.id >= t.id || root(s.id) === root(t.id)) continue;
      const len = Math.hypot(s.x - t.x, s.z - t.z) + (s.afar && t.afar ? 0 : s.afar || t.afar ? 1000 : 0);
      if (!best || len < best.len) best = { a: s, b: t, len };
    }
    if (!best) break;
    const { a, b } = best, pts = [[a.x, a.z, a.h], [b.x, b.z, b.h]], road = drape(pts, 'road');
    if (SECRET_IDS.includes(a.id) || SECRET_IDS.includes(b.id)) add(a.id, b.id, 'secret', road); // (a dotted path to the nearest place: spec section 5, rule 3)
    else if (road.some((p) => p[2] < SEA_Y + 0.35)) add(a.id, b.id, 'boat', lane(pts));
    else add(a.id, b.id, 'road', road);
  }
  return links;
}

/** The clans' camps: each by its own place, turned round it until it is off the roads, the river and the water. */
function camps(/** @type {{ id: string, areaId: string, camp?: { color: string, mine: boolean, ally: boolean } | null }[]} */ rows, /** @type {Spot[]} */ stops, /** @type {Link[]} */ links) {
  /** @type {import('../geography.js').Camp[]} */ const out = [];
  for (const r of rows) {
    const s = stops.find((q) => q.id === r.areaId);
    if (!r.camp || !s) continue;
    search: for (let turn = 0; turn < 12; turn++) for (const d of [11, 13]) {
      const a = 2.2 + turn * 0.52, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (coastDist(x, z) < 4 + CAMP_R || riverDist(x, z) < 2 + CAMP_R || lakeIn(x, z) > -0.4) continue;
      if (links.some((l) => lineDist(l.pts, x, z) < 3.4 + CAMP_R) || stops.some((q) => Math.hypot(q.x - x, q.z - z) < 7.6 + CAMP_R)) continue;
      if (out.some((c) => Math.hypot(c.x - x, c.z - z) < 2 * CAMP_R + 1)) continue;
      out.push({ id: r.id, x, z, color: r.camp.color, mine: r.camp.mine, ally: r.camp.ally });
      break search;
    }
  }
  return out;
}

/**
 * The walk-around map's model on the landscape (model.js walkMapModel hands over to this while the landscape is installed): the
 * same shape as today's, plus `sites` (places being built) and `later` (their dashed roads).
 * @param {import('../../types/save.js').State | null | undefined} state @param {typeof import('../../progression.js').CATALOG} catalog
 */
export function landscapeModel(state, catalog, { touch = false } = /** @type {{ touch?: boolean }} */ ({})) {
  const wm = worldMapModel(state, catalog, { touch });
  const rows = wm.regions.filter((r) => !TOUR_IDS.includes(r.areaId));
  const stops = rows.map((r) => {
    const at = spotOf(r.areaId) ?? { x: r.x * S, z: r.y * S }, afar = r.areaId === 'reef' || regionOf(r.areaId) === 'sky';
    return {
      id: r.areaId, regionId: r.id, name: r.name, kind: r.kind, x: at.x, z: at.z, h: heightOf(r.areaId, at.x, at.z),
      afar, owned: !!r.owned, selected: !!r.selected, locked: !!r.locked, canOpen: !!r.canOpen, price: r.price, status: r.status,
      line: r.line, mapLine: r.mapLine, next: !!r.next, upNext: !!r.next, color: LANDS[r.id] ?? '#b9dc8f', open: isOpen(r),
    };
  });
  /** @type {Record<string, string>} */ const requires = {};
  for (const s of stops) { const q = /** @type {Record<string, { requires?: { area?: string } } | undefined>} */ (catalog?.areas)?.[s.id]?.requires; if (q?.area) requires[s.id] = q.area; }
  const blocked = stops.filter((s) => !s.open).map((s) => s.id);
  const links = landscapeLinks(stops);
  const graph = buildGraph(stops, links, blocked);
  const tunnels = foundPairs(state);
  if (tunnels.length) addTunnelEdges(graph, stops, tunnels);
  const at = stops.find((s) => s.selected) ?? stops.find((s) => s.id === 'neighborhood') ?? stops[0];
  const shown = new Set(stops.map((s) => s.id));
  const sites = Object.keys(PLACES).filter((id) => !shown.has(id) && !SECRET_IDS.includes(id)).map((id) => {
    const p = /** @type {{ x: number, z: number }} */ (spotOf(id));
    return { id, region: /** @type {string} */ (regionOf(id)), x: p.x, z: p.z, h: heightOf(id, p.x, p.z) };
  });
  const siteIds = new Set(sites.map((s) => s.id));
  const later = ROADS.filter((r) => (r.kind === 'road' || r.kind === 'boat') && (siteIds.has(r.from) || siteIds.has(r.to)) && (shown.has(r.from) || siteIds.has(r.from)) && (shown.has(r.to) || siteIds.has(r.to)))
    .map((r) => { const A = /** @type {{ x: number, z: number }} */ (spotOf(r.from)), B = /** @type {{ x: number, z: number }} */ (spotOf(r.to)); return { a: r.from, b: r.to, kind: r.kind, pts: [[A.x, A.z], ...(r.via ?? []).map((p) => [p[0] * S, p[1] * S]), [B.x, B.z]] }; });
  return { wm, stops, links, graph, blocked, start: at.id, requires, tunnels, camps: camps(rows, stops, links), sites, later, landscape: true };
}

/** A model with every place of the land shown and open (the most the map can draw: the ceiling test's). */
export function everyPlaceModel() {
  const stops = Object.keys(PLACES).map((id) => {
    const p = /** @type {{ x: number, z: number }} */ (spotOf(id));
    return { id, regionId: id, name: id, kind: 'street', x: p.x, z: p.z, h: heightOf(id, p.x, p.z), afar: id === 'reef' || regionOf(id) === 'sky', owned: true, selected: id === 'neighborhood', locked: false, canOpen: false, price: 0, status: 'built', line: '', mapLine: '', next: false, upNext: false, color: LANDS[id] ?? '#b9dc8f', open: true };
  });
  const links = landscapeLinks(stops);
  return { wm: /** @type {ReturnType<typeof worldMapModel> | null} */ (null), stops, links, graph: buildGraph(stops, links, []), blocked: [], start: 'neighborhood', requires: {}, tunnels: [], camps: [], sites: [], later: [], landscape: true };
}
