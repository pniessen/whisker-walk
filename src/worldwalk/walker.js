// The cat on the world map's roads: where she stands, the walk she is on, and when she arrives. Pure (no DOM, no THREE), so a
// test can drive it a frame at a time. Time is the caller's: tick(dt) in seconds.
import { atNode, nearest, pointAt, measure, walkSeconds, stepEdge, headingCos } from './graph.js';

export const DRIVE_SPEED = 34; // scene units a second at a full push of the stick or a held arrow key
const LEAVING = 5; // this near the place she just left (its plaza), a new push may still turn her onto another of its roads
const BETTER = 0.15; // how much better (in cosine) that road has to match

/**
 * Just after leaving a place: which way along this road the push means. sign: +1 toward edge.b, -1 toward edge.a, 0 neither;
 * back: it means another road of that place, so she walks back to it and on. null once she is well on her way.
 * @param {import('./graph.js').Graph} g @param {{ node: string, edge: number } | null} left @param {number} edge @param {number} d
 */
function leaving(g, left, edge, d, /** @type {number} */ dx, /** @type {number} */ dz) {
  if (!left || left.edge !== edge) return null;
  const e = g.edges[edge], fwd = left.node === e.a, away = fwd ? 1 : -1;
  if ((fwd ? d : e.len - d) >= Math.min(LEAVING, e.len / 2)) return null;
  const here = headingCos(e, fwd, dx, dz);
  const other = stepEdge(g, left.node, dx, dz);
  if (other && other.edge !== e && other.c > here + BETTER) return { back: true, sign: -away };
  return { back: false, sign: Math.abs(here) < 0.15 ? 0 : here > 0 ? away : -away };
}

const ease = (/** @type {number} */ t) => t * t * (3 - 2 * t);

/**
 * @param {{ model: ReturnType<typeof import('./model.js').walkMapModel>, reduced?: boolean, onArrive?: (node: string | null) => void }} o
 */
export function createWalker({ model, reduced = false, onArrive = () => {} }) {
  let m = model;
  /** @type {import('./graph.js').Pos} */
  let pos = atNode(m.graph, m.start);
  /** @type {{ pts: number[][], cum: number[], len: number, dur: number, t: number, to: string | null } | null} */
  let trip = null;
  let yaw = 0;
  let x = pos.x, z = pos.z, h = pos.h;
  let driven = false; // she was walked by the stick or the keys this frame
  let latch = false; // she stopped at a place: the push that brought her there must let go before she walks on
  /** @type {{ node: string, edge: number } | null} */
  let left = null; // the place she walked off by hand, and the road she took
  /** @type {{ edge: number, sign: number, dx: number, dz: number } | null} */
  let way = null; // which way she goes along her road, and the push that chose it

  const settle = (/** @type {number} */ px, /** @type {number} */ pz) => {
    const n = nearest(m.graph, px, pz);
    return n ? n.pos : atNode(m.graph, m.start);
  };
  function arrive() {
    if (!trip) return;
    const to = trip.to;
    const last = trip.pts[trip.pts.length - 1];
    trip = null;
    pos = to && m.graph.nodes.has(to) ? atNode(m.graph, to) : settle(last[0], last[1]);
    x = pos.x; z = pos.z; h = pos.h;
    onArrive(pos.node);
  }

  return {
    get pos() { return pos; },
    get moving() { return trip !== null || driven; },
    get x() { return x; }, get z() { return z; }, get h() { return h; }, get yaw() { return yaw; },
    get seconds() { return trip ? trip.dur : 0; },
    /** Start a walk ({ pts, len, to } from model.tripTo); under reduced motion she is simply there. */
    walk(/** @type {{ pts: number[][], len: number, to: string | null } | null} */ t) {
      if (!t || t.pts.length < 2) return false;
      const { cum, len } = measure(t.pts);
      const dur = walkSeconds(len, reduced);
      trip = { pts: t.pts, cum, len, dur, t: 0, to: t.to };
      left = way = null;
      if (dur === 0) { const a = t.pts[t.pts.length - 1]; const b = t.pts[t.pts.length - 2]; yaw = Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])); arrive(); }
      return true;
    },
    /**
     * Walk her by hand: a push of the stick or a held key (dx east, dz south, mag 0..1), for dt seconds. Smooth along the road
     * she stands on (either way along it), onto the road that lies the way she pushes at a crossing; she stops at a place and
     * the card shows (onArrive), then waits for a new push. Closed roads and gates stop her. mag 0 is a let-go. Call every frame.
     */
    drive(/** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ mag, /** @type {number} */ dt) {
      driven = false;
      if (mag <= 0 || (!dx && !dz)) { latch = false; way = null; return false; }
      if (latch) return false;
      if (trip) trip = null;
      const g = m.graph;
      let budget = DRIVE_SPEED * Math.min(1, Math.max(0.35, mag)) * dt;
      let edge = pos.node ? null : /** @type {number} */ (pos.edge);
      let d = pos.d;
      let sign = 1;
      for (let guard = 0; guard < 6 && budget > 1e-6; guard++) {
        const turn = edge === null ? null : leaving(g, left, edge, d, dx, dz);
        // the same push still held: she keeps her way, round any bend of the road
        const kept = way !== null && way.edge === edge && way.dx * dx + way.dz * dz > 0.97 * Math.hypot(way.dx, way.dz) * Math.hypot(dx, dz);
        if (edge === null) {
          const pick = stepEdge(g, /** @type {string} */ (pos.node), dx, dz);
          if (!pick) break;
          edge = pick.edge.id; d = pick.fwd ? 0 : pick.edge.len; sign = pick.fwd ? 1 : -1;
          left = { node: /** @type {string} */ (pos.node), edge };
        } else if (turn) {
          if (!turn.sign) break;
          sign = turn.sign;
        } else if (kept) {
          sign = /** @type {{ sign: number }} */ (way).sign;
        } else {
          const e = g.edges[edge];
          const t = pointAt(e.pts, e.cum, d);
          const c = t.dx * dx + t.dz * dz;
          if (Math.abs(c) < 0.15 * Math.hypot(dx, dz)) break;
          sign = c > 0 ? 1 : -1;
        }
        if (!kept) way = { edge, sign, dx, dz };
        const e = g.edges[edge];
        const room = sign > 0 ? e.len - d : d;
        if (budget < room) { d += sign * budget; budget = 0; break; }
        // back at the place she just left, for another of its roads: on she goes, no stop
        if (turn?.back) { pos = atNode(g, /** @type {{ node: string }} */ (left).node); edge = null; left = null; budget = Math.max(budget - room, 0.01); continue; }
        left = null;
        // the end of the road: she stands at the place (or the gate) and waits for a new push
        budget = 0;
        const end = pointAt(e.pts, e.cum, sign > 0 ? e.len : 0);
        yaw = Math.atan2(-sign * end.dx, -sign * end.dz);
        pos = atNode(g, sign > 0 ? e.b : e.a);
        x = pos.x; z = pos.z; h = pos.h;
        driven = true; latch = true;
        onArrive(pos.node);
        return true;
      }
      if (edge === null) return false; // nothing lies that way
      const e = g.edges[edge];
      const p = pointAt(e.pts, e.cum, d);
      pos = { node: null, x: p.x, z: p.z, h: p.h, edge, d };
      x = p.x; z = p.z; h = p.h;
      yaw = Math.atan2(-sign * p.dx, -sign * p.dz);
      driven = true;
      return true;
    },
    /** Any input: stop where she is (on the road). */
    cancel() {
      if (!trip) return false;
      const s = trip.len * ease(Math.min(1, trip.t / trip.dur));
      const p = pointAt(trip.pts, trip.cum, s);
      trip = null;
      left = way = null;
      pos = settle(p.x, p.z);
      x = pos.x; z = pos.z; h = pos.h;
      return true;
    },
    tick(/** @type {number} */ dt) {
      if (!trip) return;
      trip.t += dt;
      const f = Math.min(1, trip.t / trip.dur);
      const p = pointAt(trip.pts, trip.cum, trip.len * ease(f));
      x = p.x; z = p.z; h = p.h;
      if (p.dx || p.dz) yaw = Math.atan2(-p.dx, -p.dz);
      if (f >= 1) arrive();
    },
    /** The save changed (a gate opened): keep her where she is. */
    setModel(/** @type {typeof model} */ next) {
      const was = pos;
      m = next;
      if (trip) { trip = null; }
      left = way = null; // (the roads are new ones)
      pos = was.node && m.graph.nodes.has(was.node) ? atNode(m.graph, was.node) : settle(x, z);
      x = pos.x; z = pos.z; h = pos.h;
    },
  };
}

