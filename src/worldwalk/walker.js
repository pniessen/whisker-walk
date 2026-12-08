// The cat on the world map's roads: where she stands, the walk she is on, and when she arrives. Pure (no DOM, no THREE), so a
// test can drive it a frame at a time. Time is the caller's: tick(dt) in seconds.
import { atNode, nearest, pointAt, measure, walkSeconds, stepEdge } from './graph.js';

export const DRIVE_SPEED = 34; // scene units a second at a full push of the stick or a held arrow key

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
      if (mag <= 0 || (!dx && !dz)) { latch = false; return false; }
      if (latch) return false;
      if (trip) trip = null;
      const g = m.graph;
      let budget = DRIVE_SPEED * Math.min(1, Math.max(0.35, mag)) * dt;
      let edge = pos.node ? null : /** @type {number} */ (pos.edge);
      let d = pos.d;
      let sign = 1;
      for (let guard = 0; guard < 6 && budget > 1e-6; guard++) {
        if (edge === null) {
          const pick = stepEdge(g, /** @type {string} */ (pos.node), dx, dz);
          if (!pick) break;
          edge = pick.edge.id; d = pick.fwd ? 0 : pick.edge.len; sign = pick.fwd ? 1 : -1;
        } else {
          const e = g.edges[edge];
          const t = pointAt(e.pts, e.cum, d);
          const c = t.dx * dx + t.dz * dz;
          if (Math.abs(c) < 0.15 * Math.hypot(dx, dz)) break;
          sign = c > 0 ? 1 : -1;
        }
        const e = g.edges[edge];
        const room = sign > 0 ? e.len - d : d;
        if (budget < room) { d += sign * budget; budget = 0; break; }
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
      pos = was.node && m.graph.nodes.has(was.node) ? atNode(m.graph, was.node) : settle(x, z);
      x = pos.x; z = pos.z; h = pos.h;
    },
  };
}

