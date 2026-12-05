// TRIAL ONLY (docs/trials/chick-hop.md): the pure rules of a chick that comes when called and hops up small things.
// No THREE and no DOM. src/dev/chicktry.js draws it; test/chicktry.test.js holds it. Not part of the game.

/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ kind: string, to: Point, y: number, on: string | null, face: number, dur: number, round: boolean }} Move */
/** @typedef {Move & { t: number, from: { x: number, z: number, y: number } }} Doing */

export const RULES = Object.freeze({
  CALL_R: 4.5,   // farther than this it cannot tell where she is
  RISE: 0.3,     // the most it can hop up at once
  GAP: 0.5,      // the widest gap between two tops it will cross
  HALF: 0.45,    // half a step's width: steps are 0.9 m, so there is room beside her
  FOOT: 0.65,    // a step's radius on the ground, as the chick walks round it
  SIT: 0.36,     // where it sits on a top: this far from the middle (the cat is on the middle)
  STOP: 0.7,     // on the ground it stops this far from her
  ASIDE: 1.2,    // and at least this far (radians) round from straight behind her, as the camera sees it
  EDGE: 0.3,     // it stops this far short of water or wood
  WALK: 2.5,
  ANSWER: 0.7,   // the "I heard you" double bounce
});

// The gestures, and how long each one's big movement takes. A new call cuts a gesture short unless it would only start
// the same one again before its big movement is over (a child who calls and calls still gets to see it).
export const GESTURES = Object.freeze({ gap: 2.0, water: 2.0, wood: 2.0, lost: 2.4, here: 1.3 });

// The hop yard: a chain A-D (each 0.25 higher), and a second start E-F whose next thing (G) is too tall.
const step = (id, kind, x, z, h) => Object.freeze({ id, kind, x, z, h });
export const STEPS = Object.freeze([
  step('A', 'bucket', -7.0, 1.0, 0.25), step('B', 'box', -8.05, 0.8, 0.5), step('C', 'bench', -9.1, 1.0, 0.75), step('D', 'bale', -10.15, 0.8, 1.0),
  step('E', 'bucket', -7.0, -1.5, 0.25), step('F', 'box', -8.05, -1.65, 0.5), step('G', 'bale', -9.1, -1.8, 1.0),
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
  // only the solids the line's box touches (a farm has many, and the walk asks often)
  const near = solids.filter((c) => c.x > Math.min(a.x, b.x) - c.r && c.x < Math.max(a.x, b.x) + c.r && c.z > Math.min(a.z, b.z) - c.r && c.z < Math.max(a.z, b.z) + c.r);
  for (let i = 1; i <= n; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    const at = { x: a.x + ((b.x - a.x) * (i - 1)) / n, z: a.z + ((b.z - a.z) * (i - 1)) / n };
    if (puddles.some((w) => dist(p, w) < w.r)) return { why: 'water', at };
    if (near.some((c) => dist(p, c) < c.r)) return { why: 'wood', at };
    for (const h of hurdles) {
      const [x1, z1] = h.a, [x2, z2] = h.b;
      const k = Math.max(0, Math.min(1, ((p.x - x1) * (x2 - x1) + (p.z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
      if (Math.hypot(p.x - x1 - (x2 - x1) * k, p.z - z1 - (z2 - z1) * k) < 0.1) return { why: 'wood', at };
    }
  }
  return null;
}

// A call is always answered: two small bounces, over whatever else it is doing. u: seconds since the call.
export function answerPose(left) {
  if (left <= 0) return { lift: 0, puff: 1 };
  const s = Math.abs(Math.sin(((RULES.ANSWER - left) / RULES.ANSWER) * Math.PI * 2));
  return { lift: 0.2 * s, puff: 1 + 0.3 * s };
}

// How a gesture moves the whole bird (one mesh), k seconds in: fwd (metres toward what stops it), side (metres across),
// lift, lean (tips forward), tip (sideways), turn (added to its heading), puff (wider), tall (stretched up).
export function gesturePose(kind, k) {
  const p = { fwd: 0, side: 0, lift: 0, lean: 0, tip: 0, turn: 0, puff: 1, tall: 1 };
  const mix = (a, b, from, to) => a + (b - a) * Math.max(0, Math.min(1, (k - from) / (to - from)));
  const arc = (from, to, h) => (k > from && k < to ? h * Math.sin((Math.PI * (k - from)) / (to - from)) : 0);
  if (kind === 'gap') { // a run-up, a teeter on the very edge with wings out, a big hop back
    p.fwd = k < 0.35 ? mix(0, -0.15, 0, 0.35) : k < 0.6 ? mix(-0.15, 0.34, 0.35, 0.6) : k < 1.6 ? 0.34 : k < 2.0 ? mix(0.34, -0.12, 1.6, 2.0) : mix(-0.12, 0, 2.0, 2.4);
    if (k > 0.6 && k < 1.6) { p.lean = 0.35 + 0.55 * Math.sin((k - 0.6) * 13); p.puff = 1 + 0.6 * Math.abs(Math.sin(k * 30)); }
    p.lift = arc(1.6, 2.0, 0.28);
  }
  if (kind === 'water') { // darts down to it, leaps back high, shakes all over
    p.fwd = k < 0.45 ? mix(0, 0.16, 0, 0.25) : k < 0.95 ? mix(0.16, -0.4, 0.45, 0.95) : k < 2.0 ? -0.4 : mix(-0.4, 0, 2.0, 2.4);
    if (k < 0.45) p.lean = mix(0, 0.9, 0, 0.25);
    p.lift = arc(0.45, 0.95, 0.4);
    if (k > 0.45 && k < 0.95) p.lean = -0.5;
    if (k > 1.0 && k < 2.0) { p.tip = 0.7 * Math.sin((k - 1.0) * 28); p.puff = 1.25; }
  }
  if (kind === 'wood') { // a crouch, a leap right at it, BONK, thrown back onto its back, legs kicking, up again
    if (k < 0.2) { p.fwd = mix(0, -0.1, 0, 0.2); p.tall = mix(1, 0.65, 0, 0.2); p.puff = mix(1, 1.25, 0, 0.2); }
    else if (k < 0.5) { p.fwd = mix(-0.1, 0.18, 0.2, 0.5); p.lift = 0.65 * Math.sin(mix(0, Math.PI / 2, 0.2, 0.5)); p.lean = 0.5; }
    else if (k < 1.0) { p.fwd = mix(0.18, -0.65, 0.5, 1.0); p.lift = mix(0.65, 0.15, 0.5, 1.0) + arc(0.5, 1.0, 0.2); p.lean = mix(0.5, -1.5, 0.5, 0.85); p.puff = 1.3; }
    else if (k < 1.7) { p.fwd = -0.65; p.lift = 0.15; p.lean = -1.5; p.tip = 0.45 * Math.sin((k - 1.0) * 18); p.puff = 1.2; }
    else if (k < 2.0) { p.fwd = -0.65; p.lift = mix(0.15, 0, 1.7, 2.0) + arc(1.7, 2.0, 0.35); p.lean = mix(-1.5, 0, 1.7, 1.95); }
    else { p.fwd = mix(-0.65, 0, 2.0, 2.4); p.lift = arc(2.0, 2.2, 0.12) + arc(2.2, 2.4, 0.12); }
  }
  if (kind === 'lost') { // round in a ring on the spot, then stretched up tall, peering one way and the other
    if (k < 1.2) {
      const a = (k / 1.2) * Math.PI * 2;
      p.fwd = 0.35 * Math.sin(a); p.side = 0.35 * (1 - Math.cos(a)); p.turn = a;
      p.lift = 0.18 * Math.abs(Math.sin((k / 1.2) * Math.PI * 4));
    } else if (k < 2.4) {
      const a = ((k - 1.2) / 1.2) * Math.PI * 2;
      p.tall = 1 + 0.55 * Math.min(1, (k - 1.2) / 0.15, (2.4 - k) / 0.15); p.puff = 0.9;
      p.turn = 1.7 * Math.sin(a); p.side = 0.28 * Math.sin(a);
    }
  }
  if (kind === 'here') { // three big bounces up and down, facing her
    const up = arc(0, 0.4, 1) + arc(0.45, 0.85, 1) + arc(0.9, 1.3, 1);
    p.lift = 0.65 * up; p.puff = 1 + 0.4 * up;
    if (up === 0 && k < 1.35) { p.tall = 0.7; p.puff = 1.3; } // squashed flat between them
  }
  return p;
}

// Where on a top it sits: beside her as the camera sees it. cat.yaw is her model's turn, cat.eye the camera.
export function seatBy(s, cat, from) {
  const ex = (cat.eye?.x ?? cat.x) - cat.x, ez = (cat.eye?.z ?? cat.z + 3) - cat.z;
  const el = Math.hypot(ex, ez) || 1;
  const cam = { x: ex / el, z: ez / el };
  const body = { x: Math.sin(cat.yaw ?? 0), z: Math.cos(cat.yaw ?? 0) };
  let best = /** @type {Point | null} */ (null), top = -Infinity;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, d = { x: Math.sin(a), z: Math.cos(a) };
    const p = { x: s.x + d.x * RULES.SIT, z: s.z + d.z * RULES.SIT };
    const score = Math.abs(d.x * cam.z - d.z * cam.x) // to one side on screen
      + 0.4 * (d.x * cam.x + d.z * cam.z)              // on the camera's side of her
      - 0.35 * Math.abs(d.x * body.x + d.z * body.z)    // not at her head or tail
      - 0.05 * dist(p, from);                          // else the side it comes from
    if (score > top) { top = score; best = p; }
  }
  return /** @type {Point} */ (best);
}

const ring = (s, r, n) => Array.from({ length: n }, (_, i) => ({ x: s.x + Math.sin((i / n) * Math.PI * 2) * r, z: s.z + Math.cos((i / n) * Math.PI * 2) * r }));

// The walking graph of one yard, kept for the next sim of the same yard (the test makes thousands).
const graphs = new WeakMap();
function graphFor(steps, world) {
  const { puddles, solids } = world;
  const kept = graphs.get(solids);
  if (kept && kept.steps === steps && kept.puddles === puddles && kept.hurdles === world.hurdles) return kept;
  const clearOfSteps = (p) => steps.every((o) => dist(p, o) >= RULES.FOOT - 0.02);
  const free = (p) => clearOfSteps(p) && !puddles.some((w) => dist(p, w) < w.r) && !solids.some((c) => dist(p, c) < c.r);
  const nodes = steps.flatMap((s) => ring(s, RULES.FOOT + 0.1, 12).filter(free));
  const open = (a, b) => {
    const n = Math.max(1, Math.ceil(dist(a, b) / 0.08));
    for (let i = 1; i < n; i++) if (!clearOfSteps({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false;
    return !blocker(a, b, world);
  };
  const known = /** @type {number[][]} */ ([]);
  const links = (i) => (known[i] ??= nodes.map((b, j) => (j !== i && dist(nodes[i], b) < 1.4 && open(nodes[i], b) ? j : -1)).filter((j) => j >= 0));
  const g = { steps, puddles, hurdles: world.hurdles, free, open, nodes, links };
  graphs.set(solids, g);
  return g;
}

// Where on the ground it comes to: STOP from her, on the side it comes from, never in line behind her from the camera.
export function besideGround(cat, from) {
  const d = Math.min(RULES.STOP, dist(cat, from));
  const p = toward(cat, from, d);
  if (!cat.eye) return p;
  const behind = bearing(cat.eye, cat);
  const off = Math.atan2(Math.sin(bearing(cat, p) - behind), Math.cos(bearing(cat, p) - behind));
  if (Math.abs(off) >= RULES.ASIDE) return p;
  const a = behind + (off < 0 ? -1 : 1) * RULES.ASIDE;
  return { x: cat.x + Math.sin(a) * RULES.STOP, z: cat.z + Math.cos(a) * RULES.STOP };
}

export function createChickSim({ steps = STEPS, hurdles = HURDLES, puddles = PUDDLES, solids = /** @type {{ x: number, z: number, r: number }[]} */ ([]), start = START } = {}) {
  const world = { hurdles, puddles, solids };
  const byId = new Map(steps.map((s) => [s.id, s]));
  const chick = { x: start.x, z: start.z, y: 0, yaw: Math.PI, on: /** @type {string | null} */ (null) };
  /** @type {Move[]} */
  let queue = [];
  let act = /** @type {Doing | null} */ (null);
  let repeats = 0, lastWhy = '', answer = 0, gaveUp = 0;
  let pending = /** @type {Parameters<typeof seatBy>[1] & { on: string | null } | null} */ (null); // a call made while it was in the air: planned when it lands

  // The ground round the steps: ring points the walk can go by when a step is in the straight way.
  const { free, open, nodes, links } = graphFor(steps, world);
  // The corners of the shortest way from a to b (b last), or null.
  function route(a, b) {
    if (open(a, b)) return [b];
    const cost = nodes.map((n) => (dist(a, n) < 6 && open(a, n) ? dist(a, n) : Infinity));
    const prev = nodes.map(() => -1), done = new Set();
    let end = -1, endCost = Infinity;
    for (;;) {
      let i = -1;
      for (let j = 0; j < nodes.length; j++) if (!done.has(j) && cost[j] < (i < 0 ? endCost : cost[i])) i = j;
      if (i < 0) break;
      done.add(i);
      const home = cost[i] + dist(nodes[i], b);
      if (home < endCost && open(nodes[i], b)) { end = i; endCost = home; }
      for (const j of links(i)) {
        const c = cost[i] + dist(nodes[i], nodes[j]);
        if (c < cost[j]) { cost[j] = c; prev[j] = i; }
      }
    }
    if (end < 0) return null;
    const out = [b];
    for (let i = end; i >= 0; i = prev[i]) out.unshift(nodes[i]);
    return out;
  }

  const walk = (to) => move({ kind: 'walk', to });
  // the walk there as straight legs; null when there is no way
  const walks = (from, to) => route(from, to)?.map((p) => walk(p)) ?? null;
  const hop = (to, y, on, kind = 'hop') => move({ kind, to, y, on, dur: kind === 'flap' ? 0.9 : 0.45 });
  const show = (why, face) => {
    repeats = why === lastWhy ? repeats + 1 : 0;
    lastWhy = why;
    return move({ kind: why, face, dur: 2.4 + Math.min(2, repeats) * 0.6 }); // asked again, it shows it longer
  };
  // the spot on the ground beside a step, on the side nearest `from`
  const foot = (s, from) => {
    const at = ring(s, RULES.FOOT + 0.1, 24).filter(free);
    return at.reduce((a, b) => (dist(b, from) < dist(a, from) ? b : a), at[0]);
  };
  // a goal on the ground pushed out of any step it fell inside
  const outside = (p) => {
    const s = steps.find((o) => dist(p, o) < RULES.FOOT);
    return s ? foot(s, p) : p;
  };

  const hereIAm = (cat) => move({ kind: 'here', face: bearing(chick, cat), dur: GESTURES.here + 0.1 });

  // Plans the answer to one call. cat: { x, z, on: step id | null, yaw?, eye? }.
  function plan(cat) {
    const here = chick.on ? byId.get(chick.on) : null;
    const there = cat.on ? byId.get(cat.on) : null;
    if (dist(chick, cat) > RULES.CALL_R) return { out: 'lost', q: [show('lost', bearing(chick, cat))] };
    const face = bearing(chick, cat);
    if (here && there) {
      if (here === there) {
        const to = seatBy(there, cat, chick);
        return dist(chick, to) < 0.15 ? { out: 'here', q: [hereIAm(cat)] } : { out: 'come', q: [walk(to)] };
      }
      if (dist(here, there) - 2 * RULES.HALF > RULES.GAP) return { out: 'gap', q: [show('gap', bearing(chick, there))] };
      if (there.h - here.h > RULES.RISE) return { out: 'flap', q: [hop(foot(there, chick), 0, null, 'flap')] };
      return { out: there.h < here.h ? 'down' : 'hop', q: [hop(seatBy(there, cat, chick), there.h, there.id)] };
    }
    // already beside her (and not hidden behind her): nothing to walk, it just answers
    if (!here && !there && dist(chick, cat) <= RULES.STOP + 0.15 && dist(chick, besideGround(cat, chick)) < 0.25 && !blocker(chick, cat, world)) return { out: 'here', q: [hereIAm(cat)] };
    const q = [];
    const from = here ? foot(here, cat) : { x: chick.x, z: chick.z };
    let goal = there ? foot(there, from) : outside(toward(cat, from, Math.min(RULES.STOP, dist(cat, from))));
    if (!there) { const side = outside(besideGround(cat, from)); if (!blocker(from, side, world)) goal = side; }
    const stop = blocker(from, goal, world);
    if (stop) {
      if (here) return { out: stop.why, q: [show(stop.why, face)] }; // it does not climb down toward something it cannot pass
      const near = outside(toward(stop.at, from, Math.min(RULES.EDGE, dist(stop.at, from))));
      const legs = dist(from, near) > 0.02 ? walks(from, near) ?? [] : [];
      return { out: stop.why, q: [...legs, show(stop.why, bearing(near, cat))] };
    }
    const legs = walks(from, goal);
    if (!legs) return { out: 'wood', q: [show('wood', face)] };
    if (here) q.push(hop(from, 0, null));
    q.push(...legs);
    if (!there) return { out: here ? 'down' : 'come', q };
    if (there.h > RULES.RISE) { q.push(hop(goal, 0, null, 'flap')); return { out: 'flap', q }; }
    q.push(hop(seatBy(there, cat, goal), there.h, there.id));
    return { out: 'hop', q };
  }

  function stepWalk(a, dt) {
    const d = dist(chick, a.to);
    const s = RULES.WALK * dt;
    if (d <= s) { chick.x = a.to.x; chick.z = a.to.z; return true; }
    const p = toward(chick, a.to, s);
    chick.yaw = bearing(chick, p);
    chick.x = p.x; chick.z = p.z;
    a.t += dt;
    if (a.t > 8) gaveUp++;
    return a.t > 8; // a walk that never arrives gives up where it is
  }

  // A new plan, over whatever it was doing on its feet (a gesture or a walk).
  function begin(cat) {
    const p = plan(cat);
    const next = p.q[0];
    // the very gesture it is in the middle of: let its big movement finish
    if (act && p.q.length === 1 && next.kind === act.kind && act.t < GESTURES[act.kind] && Math.cos(next.face - act.face) > 0.8) return p.out;
    act = null;
    queue = p.q;
    if (p.out === 'here') chick.yaw = bearing(chick, cat);
    if (!['lost', 'gap', 'water', 'wood'].includes(p.out)) { lastWhy = ''; repeats = 0; }
    return p.out;
  }
  const airborne = () => act?.kind === 'hop' || act?.kind === 'flap';

  return {
    chick, steps,
    get next() { return act ?? queue[0] ?? null; },
    get busy() { return !!act || queue.length > 0; },
    get act() { return act; },
    get answer() { return answer; },
    get gaveUp() { return gaveUp; },
    call(cat) {
      answer = RULES.ANSWER; // every call, whatever else it is doing
      if (airborne()) { pending = cat; return 'wait'; }
      return begin(cat);
    },
    step(dt) {
      answer = Math.max(0, answer - dt);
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
          if (pending) { const cat = pending; pending = null; begin(cat); }
        }
        return;
      }
      if (u >= 1) act = null; // a gesture: it moves nothing
    },
  };
}
