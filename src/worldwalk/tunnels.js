// The secret tunnels on the walkable world map (docs/superpowers/specs/2026-12-07-teleport-doors-design.md 3.7, owner decision
// D4: marks AND the shortcut). Only a FOUND tunnel shows: a burrow mark at each end and a dotted line along the way under the
// ground; unfound ones draw nothing, so the map gives none away. When both its places are open, the tunnel is also a road
// between them that the map cat takes when it is the shorter way: she dives into the burrow, is out of sight under the land, and
// climbs out at the other end, in the same tap and under the same 2.6 s cap as any walk. Behind ?tunnels=1. Pure (no THREE here:
// the picture is drawn by scene.js with `burrowMarks`).
import { TUNNEL_PAIRS } from '../tunnelpairs.js';
import { tunnelsOn } from '../tunnelflag.js';
import { measure } from './graph.js';
import { groundH } from './terrain.js';

export const BURROW_OFF = 3.6; // scene units from a stop's centre, towards the other end: the burrow mark's spot (on the plaza)
export const DIVE = 6; // how far under the land the cat goes at the middle of the way

/** The found tunnels of this save: the pairs whose journal page counts a trip. */
export function foundPairs(/** @type {{ journal?: unknown } | null | undefined} */ state) {
  if (!tunnelsOn()) return [];
  /** @type {Record<string, unknown>} */
  const j = state && typeof state.journal === 'object' && state.journal ? /** @type {Record<string, unknown>} */ (state.journal) : {};
  return TUNNEL_PAIRS.filter((p) => Number(j[p.id]) > 0);
}

/** A burrow's spot beside a stop, on the side of the other end. */
export function burrowAt(/** @type {{ x: number, z: number }} */ stop, /** @type {{ x: number, z: number }} */ other) {
  const dx = other.x - stop.x, dz = other.z - stop.z, n = Math.hypot(dx, dz) || 1;
  return { x: stop.x + (dx / n) * BURROW_OFF, z: stop.z + (dz / n) * BURROW_OFF };
}

/** The way under the land between two burrows, as a polyline of [x, z, h] (up at both ends, down in the middle). */
export function tunnelPts(/** @type {{ x: number, z: number, h: number }} */ sa, /** @type {{ x: number, z: number, h: number }} */ sb) {
  const A = burrowAt(sa, sb), B = burrowAt(sb, sa);
  const pts = [[sa.x, sa.z, sa.h], [A.x, A.z, sa.h]];
  const N = 16;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    const depth = Math.min(1, Math.sin(Math.PI * t) * 2.5) * DIVE;
    pts.push([A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t, sa.h + (sb.h - sa.h) * t - depth]);
  }
  pts.push([B.x, B.z, sb.h], [sb.x, sb.z, sb.h]);
  return pts;
}

/**
 * Adds a road of kind 'tunnel' for each found pair whose two stops both exist; it is open when both places are (the graph's own
 * rule for a place she can walk to). Marks the graph's pairs as `tunnels` for the picture. Mutates and returns the graph.
 * @param {import('./graph.js').Graph} graph
 * @param {{ id: string, x: number, z: number, h: number, open: boolean }[]} stops
 * @param {{ id: string, a: string, b: string }[]} found
 */
export function addTunnelEdges(graph, stops, found) {
  const by = new Map(stops.map((s) => [s.id, s]));
  for (const p of found) {
    const sa = by.get(p.a), sb = by.get(p.b);
    if (!sa || !sb) continue;
    const pts = tunnelPts(sa, sb);
    const m = measure(pts);
    const edge = { id: graph.edges.length, a: sa.id, b: sb.id, pts, cum: m.cum, len: m.len, open: !!(sa.open && sb.open), kind: 'tunnel' };
    graph.edges.push(edge);
    graph.adj.get(sa.id)?.push(edge);
    graph.adj.get(sb.id)?.push(edge);
  }
  return graph;
}

/** What the picture draws for the found tunnels: each burrow's spot, and the dots along the way. */
export function burrowMarks(/** @type {{ id: string, x: number, z: number, h: number }[]} */ stops, /** @type {{ a: string, b: string }[]} */ found) {
  const by = new Map(stops.map((s) => [s.id, s]));
  /** @type {{ x: number, z: number, h: number, yaw: number }[]} */ const holes = [];
  /** @type {{ x: number, z: number, h: number }[]} */ const dots = [];
  for (const p of found) {
    const sa = by.get(p.a), sb = by.get(p.b);
    if (!sa || !sb) continue;
    const A = burrowAt(sa, sb), B = burrowAt(sb, sa);
    holes.push({ ...A, h: sa.h, yaw: Math.atan2(sb.x - sa.x, sb.z - sa.z) }, { ...B, h: sb.h, yaw: Math.atan2(sa.x - sb.x, sa.z - sb.z) });
    const len = Math.hypot(B.x - A.x, B.z - A.z);
    const n = Math.max(0, Math.floor(len / 4) - 1);
    for (let i = 1; i <= n; i++) { const t = i / (n + 1), x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t; dots.push({ x, z, h: groundH(x, z) }); } // (on the land above the way)
  }
  return { holes, dots };
}
