// The cat on the world map's roads: where she stands, the walk she is on, and when she arrives. Pure (no DOM, no THREE), so a
// test can drive it a frame at a time. Time is the caller's: tick(dt) in seconds.
import { atNode, nearest, pointAt, measure, walkSeconds } from './graph.js';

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
    get moving() { return trip !== null; },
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

