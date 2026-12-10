// The goat with the farmer's hat (job 3 of farmjobs.js): its route, its script and the call that
// brings it down to the gate. Pure numbers, like farmjobs.js.
import { polyline, pushOut, inRect, segClear, GOAT, CAT_WALK } from './farmsim.js';
import { JOB } from './farmjobids.js';
import { dist, pt, inWater } from './farmjobutil.js';

/** @typedef {{ x: number, z: number, y?: number, stop?: boolean }} GoatPt */
/** @typedef {Omit<ReturnType<typeof import('./farmsim.js').createFarmSim>['goats'][number], 'carry' | 'script'> & { carry: string | null, script: ((g: GoatAnimal, dt: number, cat: GoatCat) => void) | null }} GoatAnimal */
/** @typedef {{ x: number, z: number, perched?: unknown, inWater?: boolean }} GoatCat */
/** @typedef {ReturnType<typeof import('./farmsim.js').createFarmSim>} FarmSim */

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));

// The goat's route with the hat: out of the paddock's gate, down to the barn,
// along its front, over a hay bale, across the yard to the well and back to
// the nook between the bales and the barn. `stop` marks where it waits for
// the cat; `y` is a point up on something (it hops there).
/** @param {{ goatGate: { x: number, z: number }, baleRoute: readonly { x: number, z: number, y: number }[] }} A */
export function goatRoute(A) {
  const bale = A.baleRoute[0];
  return Object.freeze([
    pt(A.goatGate.x - 2.6, A.goatGate.z),                 // 0: just inside the gate, where it comes to when the job is taken on
    pt(A.goatGate.x + 2.4, A.goatGate.z + 0.4),
    pt(-9.6, -7.9, { stop: true }),                       // the barn's corner
    pt(1.8, -8.0, { stop: true }),                        // in front of the barn doors
    pt(bale.x, bale.z, { y: bale.y }),                    // up onto the bale
    pt(7.6, -8.3),                                        // and down the far side
    pt(9.4, -2.6, { stop: true }),                        // the yard, by the tractor shed
    pt(-4.2, 4.2, { stop: true }),                        // the well
    pt(6.4, -3.6),
    pt(7.7, -8.6, { stop: true }),                        // the nook behind the bales: cornered
  ]);
}

// A route with heights: like farmsim's polyline, and `y` along a hop.
/** @param {readonly GoatPt[]} points */
function hopLine(points) {
  const line = polyline(points);
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + dist(points[i], points[i - 1]));
  return {
    ...line,
    cum,
    yAt(/** @type {number} */ s) {
      const t = clamp(s, 0, line.length);
      let i = 1;
      while (i < points.length - 1 && cum[i] < t) i++;
      const y0 = points[i - 1].y ?? 0;
      const y1 = points[i].y ?? 0;
      if (y0 === 0 && y1 === 0) return 0;
      const k = (t - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return y0 + (y1 - y0) * k + 4 * JOB.GOAT_HOP * k * (1 - k);
    },
  };
}

/** @param {number} yaw @param {number} want @param {number} maxStep */
function turn(yaw, want, maxStep) {
  const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  return Math.abs(d) <= maxStep ? want : yaw + Math.sign(d) * maxStep;
}


// createFarmGoat(ctx) -> the goat's state and its step. ctx: { A, area, sim, state, events, advance }.
/** @param {{ A: Parameters<typeof goatRoute>[0] & { goatPaddock: { minX: number, maxX: number, minZ: number, maxZ: number } }, area: { colliders?: Parameters<typeof pushOut>[1], bounds: Parameters<typeof inRect>[0], waters?: Parameters<typeof inWater>[0] }, sim: FarmSim, state: { goat: string }, events: object[], advance: (job: string, step: string) => void }} ctx */
export function createFarmGoat({ A, area, sim, state, events, advance }) {
  const colliders = area.colliders ?? [];
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  const hatGoat = /** @type {GoatAnimal} */ (/** @type {unknown} */ (sim.goats[0]));
  const routePoints = goatRoute(A);
  const route = hopLine(routePoints);
  const stops = routePoints.map((p, i) => (p.stop ? route.cum[i] : null)).filter((s) => s !== null);
  const goat = {
    s: 0,          // how far along the route it is
    leg: 0,        // how many legs it has run (its next stop is stops[leg])
    // 'play'    an ordinary paddock goat, the hat in its mouth (the job not yet taken on)
    // 'call'    asked for: finishing its hop or its head-butt
    // 'gather'  trotting to the gate
    // 'wait'    at a stop, until the cat is near
    // 'run'     along a leg
    // 'home'    the hat dropped: walking back
    // 'free'    an ordinary goat again
    mode: 'play',
    skip: 0,       // 0..1: a happy skip on the spot
    from: 0,       // where on the route this leg began
    gap: false,    // whether the cat has fallen behind on this leg
    gather: /** @type {{ line: ReturnType<typeof polyline>, s: number } | null} */ (null),  // { line, s }: its way to the gate
  };
  // where the farmer's hat is: 'goat' | 'ground' | 'cat' | 'door'
  const hat = { at: 'goat', x: 0, z: 0 };
  const putGoat = (/** @type {GoatAnimal} */ g) => {
    const p = route.at(goat.s);
    g.walked += Math.hypot(p.x - g.x, p.z - g.z);
    g.x = p.x; g.z = p.z; g.y = route.yAt(goat.s);
    return p;
  };
  function goatScript(/** @type {GoatAnimal} */ g, /** @type {number} */ dt, /** @type {GoatCat} */ cat) {
    g.moving = false;
    g.head = 0;
    const d = dist(cat, g);
    const face = (/** @type {number} */ x, /** @type {number} */ z) => { if (Math.hypot(x - g.x, z - g.z) > 0.3) g.yaw = turn(g.yaw, Math.atan2(x - g.x, z - g.z), 6 * dt); };
    if (goat.skip > 0) {
      // a happy skip on the spot: up and down once
      goat.skip = Math.max(0, goat.skip - dt / GOAT.HOP_TIME);
      g.y = route.yAt(goat.s) + 4 * 0.3 * goat.skip * (1 - goat.skip);
    }
    if (goat.mode === 'home') {
      goat.s = Math.max(0, goat.s - GOAT.TROT * dt);
      const p = putGoat(g);
      g.yaw = turn(g.yaw, p.yaw + Math.PI, 6 * dt);
      g.moving = true;
      if (goat.s <= 0) {
        // back in the paddock: an ordinary goat again
        goat.mode = 'free';
        g.script = null; g.y = 0; g.mode = 'idle'; g.timer = 2; g.plan = []; g.spot = null; g.goal = null; g.hop = null;
      }
      return;
    }
    if (goat.mode === 'gather') {
      const w = /** @type {NonNullable<typeof goat.gather>} */ (goat.gather);
      w.s = Math.min(w.line.length, w.s + GOAT.TROT * dt);
      const p = w.line.at(w.s);
      g.walked += Math.hypot(p.x - g.x, p.z - g.z);
      g.x = p.x; g.z = p.z; g.y = 0;
      g.yaw = turn(g.yaw, p.yaw, 8 * dt);
      g.moving = true;
      if (w.s >= w.line.length) { goat.mode = 'wait'; goat.gather = null; goat.s = 0; }
      return;
    }
    // caught: touched on the ground (never in the air over the bale)
    const touch = () => {
      if (d > JOB.GOAT_TOUCH || route.yAt(goat.s) > 0.2 || cat.perched || cat.inWater) return false;
      const cornered = goat.mode === 'wait' && goat.leg >= stops.length;
      const slowLeg = JOB.GOAT_SPEEDS[Math.min(goat.leg, JOB.GOAT_SPEEDS.length - 1)] < CAT_WALK;
      const chased = goat.mode === 'run' && (goat.gap || (slowLeg && goat.s - goat.from >= JOB.GOAT_GRACE));
      if (!cornered && !chased) return false;
      // the hat falls in front of its nose: the side away from the cat, in plain sight
      const spot = pushOut({ x: g.x + Math.sin(g.yaw) * JOB.GOAT_DROP, z: g.z + Math.cos(g.yaw) * JOB.GOAT_DROP }, colliders, 0.5);
      if (!inRect(bounds, spot.x, spot.z, 1) || inWater(waters, spot.x, spot.z, 0.5)) { spot.x = g.x; spot.z = g.z; }
      hat.at = 'ground'; hat.x = spot.x; hat.z = spot.z;
      g.carry = null;
      goat.mode = 'home';
      goat.skip = 1;
      advance('goat', 'hat');
      events.push({ type: 'goat-drop', x: spot.x, z: spot.z });
      return true;
    };
    if (touch()) return;
    if (goat.mode === 'wait') {
      face(cat.x, cat.z);
      // the last stop is the corner: it stays, and lets itself be caught
      if (goat.leg < stops.length && d < JOB.GOAT_TEASE && !cat.perched) {
        goat.mode = 'run';
        goat.from = goat.s;
        goat.gap = false;
        events.push({ type: 'goat-skip', leg: goat.leg });
      }
      return;
    }
    if (d > JOB.GOAT_GAP) goat.gap = true;
    // 'run': along the leg while she is near, a little slower each leg; in the
    // air over the bale it always finishes the hop
    const target = stops[goat.leg];
    if (d > JOB.GOAT_KEEP && route.yAt(goat.s) <= 0.01) { face(cat.x, cat.z); return; }
    goat.s = Math.min(target, goat.s + JOB.GOAT_SPEEDS[Math.min(goat.leg, JOB.GOAT_SPEEDS.length - 1)] * dt);
    const p = putGoat(g);
    g.yaw = turn(g.yaw, p.yaw, 8 * dt);
    g.moving = true;
    if (goat.s >= target) { goat.leg += 1; goat.mode = 'wait'; goat.skip = 1; }
  }
  // Until the job is taken on it is an ordinary goat (farmsim.js), playing
  // with the hat in its mouth. Taken on: it is called down to the grass, trots
  // to the gate, and the route begins.
  hatGoat.carry = 'hat';
  function stepGoatCall() {
    if (state.goat !== 'active' || goat.mode !== 'call') return;
    const start = routePoints[0];
    if (!sim.callGoat(hatGoat, start)) return;
    const from = { x: hatGoat.x, z: hatGoat.z };
    const pad = A.goatPaddock;
    const clear = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => segClear(colliders, a.x, a.z, b.x, b.z, 0.45);
    const way = [from];
    if (!clear(from, start)) {
      const via = [{ x: start.x, z: from.z }, { x: from.x, z: start.z }, { x: from.x, z: pad.maxZ - 1 }, { x: pad.maxX - 1, z: from.z }, { x: from.x, z: pad.minZ + 1 }]
        .filter((v) => inRect(pad, v.x, v.z)).find((v) => clear(from, v) && clear(v, start));
      if (via) way.push(via);
    }
    way.push(start);
    goat.gather = { line: polyline(way), s: 0 };
    goat.mode = 'gather';
    hatGoat.script = goatScript;
  }
  return { goat, hat, hatGoat, route, routePoints, stops, stepGoatCall };
}
