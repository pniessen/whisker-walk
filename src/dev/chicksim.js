// TRIAL ONLY (docs/trials/chick-hop.md): the pure rules of a chick that comes when called and hops up small things.
// No THREE and no DOM. src/dev/chicktry.js draws it; test/chicktry.test.js holds it. Not part of the game.

/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ kind: string, to: Point, y: number, on: string | null, face: number, dur: number, round: boolean }} Move */
/** @typedef {Move & { t: number, from: { x: number, z: number, y: number } }} Doing */

export const RULES = Object.freeze({
  CALL_R: 4.5,   // farther than this it cannot tell where she is
  RISE: 0.3,     // the most it can hop up at once
  GAP: 0.5,      // the widest gap between two tops it will cross
  FOOT: 0.3,     // a step's radius on the ground, as the chick walks round it
  SIT: 0.22,     // where it sits on a top: this far from the middle (the cat is on the middle)
  STOP: 0.6,     // on the ground it stops this far short of her
  WALK: 1.1,
});

// The hop yard: a chain A-D (each 0.25 higher), and a second start E-F whose next thing (G) is too tall.
const step = (id, kind, x, z, h) => Object.freeze({ id, kind, x, z, h });
export const STEPS = Object.freeze([
  step('A', 'bucket', -7.0, 1.0, 0.25), step('B', 'box', -7.9, 0.7, 0.5), step('C', 'bench', -8.8, 0.95, 0.75), step('D', 'bale', -9.7, 0.65, 1.0),
  step('E', 'bucket', -7.0, -1.3, 0.25), step('F', 'box', -7.9, -1.5, 0.5), step('G', 'bale', -8.8, -1.7, 1.0),
]);
export const HURDLES = Object.freeze([Object.freeze({ a: [-13.6, 3.7], b: [-10.9, 3.7] })]);
export const PUDDLES = Object.freeze([Object.freeze({ x: -9.9, z: 3.8, r: 0.9 })]);
export const START = Object.freeze(/** @type {Point} */ ({ x: -10.2, z: 6.2 }));

/** @returns {Move} */
const move = (/** @type {Partial<Move> & { kind: string }} */ m) => ({ to: { x: 0, z: 0 }, y: 0, on: null, face: 0, dur: 0, round: false, ...m });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const toward = (a, b, d) => { const l = dist(a, b) || 1; return { x: a.x + ((b.x - a.x) / l) * d, z: a.z + ((b.z - a.z) / l) * d }; };

// The first thing in the way on the ground from a to b: { why: 'water' | 'wood', at } or null.
export function blocker(a, b, { hurdles = HURDLES, puddles = PUDDLES, solids = /** @type {{ x: number, z: number, r: number }[]} */ ([]) } = {}) {
  const n = Math.max(1, Math.ceil(dist(a, b) / 0.06));
  for (let i = 1; i <= n; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    const at = { x: a.x + ((b.x - a.x) * (i - 1)) / n, z: a.z + ((b.z - a.z) * (i - 1)) / n };
    if (puddles.some((w) => dist(p, w) < w.r)) return { why: 'water', at };
    if (solids.some((c) => dist(p, c) < c.r)) return { why: 'wood', at };
    for (const h of hurdles) {
      const [x1, z1] = h.a, [x2, z2] = h.b;
      const k = Math.max(0, Math.min(1, ((p.x - x1) * (x2 - x1) + (p.z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
      if (Math.hypot(p.x - x1 - (x2 - x1) * k, p.z - z1 - (z2 - z1) * k) < 0.1) return { why: 'wood', at };
    }
  }
  return null;
}

export function createChickSim({ steps = STEPS, hurdles = HURDLES, puddles = PUDDLES, solids = /** @type {{ x: number, z: number, r: number }[]} */ ([]), start = START } = {}) {
  const world = { hurdles, puddles, solids };
  const byId = new Map(steps.map((s) => [s.id, s]));
  const chick = { x: start.x, z: start.z, y: 0, yaw: Math.PI, on: /** @type {string | null} */ (null) };
  /** @type {Move[]} */
  let queue = [];
  let act = /** @type {Doing | null} */ (null);
  let repeats = 0, lastWhy = '';

  const walk = (to, round) => move({ kind: 'walk', to, round });
  const hop = (to, y, on, kind = 'hop') => move({ kind, to, y, on, dur: kind === 'flap' ? 0.9 : 0.45 });
  const show = (why, face) => {
    repeats = why === lastWhy ? repeats + 1 : 0;
    lastWhy = why;
    return move({ kind: why, face, dur: 1.8 + Math.min(2, repeats) * 0.6 }); // asked again, it shows it longer
  };
  const seat = (s, from) => toward(s, from, RULES.SIT);
  const foot = (s, from) => toward(s, from, RULES.FOOT + 0.12);

  // Plans the answer to one call. cat: { x, z, on: step id | null }.
  function plan(cat) {
    const here = chick.on ? byId.get(chick.on) : null;
    const there = cat.on ? byId.get(cat.on) : null;
    if (dist(chick, cat) > RULES.CALL_R) return { out: 'lost', q: [show('lost', bearing(chick, cat))] };
    const face = bearing(chick, cat);
    if (here && there) {
      if (here === there) return { out: 'come', q: [walk(seat(there, cat))] };
      if (dist(here, there) - 2 * 0.25 > RULES.GAP) return { out: 'gap', q: [show('gap', bearing(chick, there))] };
      const to = seat(there, chick);
      if (there.h - here.h > RULES.RISE) {
        const down = foot(there, chick);
        return { out: 'flap', q: [hop(down, 0, null, 'flap')] };
      }
      return { out: there.h < here.h ? 'down' : 'hop', q: [hop(to, there.h, there.id)] };
    }
    const q = [];
    let from = { x: chick.x, z: chick.z };
    if (here) { from = foot(here, cat); }
    const goal = there ? foot(there, from) : toward(cat, from, Math.min(RULES.STOP, dist(cat, from)));
    const stop = blocker(from, goal, world);
    if (stop) {
      if (here) return { out: stop.why, q: [show(stop.why, face)] }; // it does not climb down toward something it cannot pass
      const near = toward(stop.at, from, Math.min(0.12, dist(stop.at, from)));
      return { out: stop.why, q: [walk(near, true), show(stop.why, bearing(near, cat))] };
    }
    if (here) q.push(hop(from, 0, null));
    q.push(walk(goal, true));
    if (!there) return { out: here ? 'down' : 'come', q };
    if (there.h > RULES.RISE) { q.push(hop(goal, 0, null, 'flap')); return { out: 'flap', q }; }
    q.push(hop(seat(there, goal), there.h, there.id));
    return { out: 'hop', q };
  }

  function stepWalk(a, dt) {
    const d = dist(chick, a.to);
    const s = RULES.WALK * dt;
    if (d <= s) { chick.x = a.to.x; chick.z = a.to.z; return true; }
    let p = toward(chick, a.to, s);
    // round the foot of a step in the way: slide along its edge
    for (const o of steps) {
      const r = dist(p, o);
      if (r >= RULES.FOOT || r < 1e-6) continue;
      const side = (o.x - chick.x) * (a.to.z - chick.z) - (o.z - chick.z) * (a.to.x - chick.x) > 0 ? -1 : 1;
      const ang = Math.atan2(chick.z - o.z, chick.x - o.x) + side * (s / RULES.FOOT);
      p = { x: o.x + Math.cos(ang) * RULES.FOOT, z: o.z + Math.sin(ang) * RULES.FOOT };
    }
    chick.yaw = bearing(chick, p);
    chick.x = p.x; chick.z = p.z;
    a.t += dt;
    return a.t > 8; // a walk that never arrives gives up where it is
  }

  return {
    chick, steps,
    get busy() { return !!act || queue.length > 0; },
    get act() { return act; },
    call(cat) {
      if (act || queue.length) return 'busy';
      const p = plan(cat);
      queue = p.q;
      if (!['lost', 'gap', 'water', 'wood'].includes(p.out)) { lastWhy = ''; repeats = 0; }
      return p.out;
    },
    step(dt) {
      if (!act) {
        const next = queue.shift();
        if (!next) return;
        act = { ...next, t: 0, from: { x: chick.x, z: chick.z, y: chick.y } };
        if (act.kind === 'hop' || act.kind === 'flap') { chick.on = null; if (dist(chick, act.to) > 0.05) chick.yaw = bearing(chick, act.to); }
      }
      if (act.kind === 'walk') { if (stepWalk(act, dt)) act = null; return; }
      act.t += dt;
      const u = Math.min(1, act.t / act.dur);
      if (act.kind === 'hop' || act.kind === 'flap') {
        const f = act.from;
        // a flap: up toward the top it cannot reach (halfway in), then fluttering back down where it began
        const k = act.kind === 'flap' ? 0 : u;
        chick.x = f.x + (act.to.x - f.x) * k;
        chick.z = f.z + (act.to.z - f.z) * k;
        chick.y = act.kind === 'flap' ? f.y * (1 - u) + 0.34 * Math.sin(Math.PI * u) : f.y + (act.y - f.y) * u + 4 * 0.14 * u * (1 - u);
        if (u >= 1) {
          if (act.kind === 'flap') { chick.x = act.to.x; chick.z = act.to.z; }
          chick.y = act.kind === 'flap' ? 0 : act.y;
          chick.on = act.kind === 'flap' ? null : act.on;
          act = null;
        }
        return;
      }
      if (u >= 1) act = null; // a gesture: it moves nothing
    },
  };
}
