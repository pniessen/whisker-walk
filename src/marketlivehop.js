// The Market Square's life: the shoo's short hop back (one isFree-checked step a frame).
// Split out of marketlive.js's createMarketLive (engineering review F); the behaviour is the same.
import { MARKET } from './marketrules.js';

const LAND_S = 0.12;     // s, the landing squash after the hop (session.landTime)
const HOP_LIFT = 0.2;    // m, how high she rises at the hop's middle (session.hopLift, game/avatar.js)
const HOP_TURNS = Object.freeze([0, Math.PI / 6, Math.PI / 3]); // a refused hop step is tried turned this far off the face, either way

export function createHop(E) {
  const { isFree, seen } = E;
  // ---- The hop: HOP_DIST along the stall's face over HOP_S, one isFree-checked
  // step a frame, added to her own movement (the stick is never taken). It
  // begins with a first small step (HOP_FIRST) taken at once, so a hop that
  // begins has moved her: one refused at that first step (her back to a crate)
  // is no hop at all, and the shoo says hopped: false (no landing thump). ------
  const HOP_FIRST = 0.05;
  const hop = { active: false, t: 0, moved: 0, fx: 0, fz: 0, side: 1, session: /** @type {import('./types/walkdeps.js').LiveSession | null} */ (null) };
  // One step of `len` along the stall's face, or, refused (her flank against
  // the treat's stand: the walk leaves her touching it), turned HOP_TURNS off
  // it, the side that worked last first. False when every way is refused.
  function hopStep(cat, len) {
    for (let j = 0; j < HOP_TURNS.length; j++) {
      const a = HOP_TURNS[j];
      for (let k = 0; k < (a === 0 ? 1 : 2); k++) {
        const sg = k === 0 ? hop.side : -hop.side;
        const c = Math.cos(a), sn = sg * Math.sin(a);
        const nx = cat.position.x + (hop.fx * c - hop.fz * sn) * len;
        const nz = cat.position.z + (hop.fx * sn + hop.fz * c) * len;
        if (!isFree(nx, nz)) continue;
        cat.position.x = nx;
        cat.position.z = nz;
        if (a !== 0) hop.side = sg;
        return true;
      }
    }
    return false;
  }
  function startHop(plan) {
    const cat = seen.cat;
    if (hop.active || !cat) return false;
    hop.fx = plan.face.x;
    hop.fz = plan.face.z;
    hop.side = 1;
    if (!hopStep(cat, HOP_FIRST)) return false;
    hop.active = true;
    hop.t = 0;
    hop.moved = HOP_FIRST;
    hop.session = seen.session;
    return true;
  }
  function endHop() {
    hop.active = false;
    if (hop.session) hop.session.hopLift = 0;
    hop.session = null;
  }
  function stepHop(dt) {
    if (!hop.active) return;
    const cat = seen.cat;
    if (!cat) { endHop(); return; }
    const step = Math.min(MARKET.HOP_DIST - hop.moved, (MARKET.HOP_DIST / MARKET.HOP_S) * dt);
    hop.t += dt;
    let done = false;
    if (step > 0) {
      if (hopStep(cat, step)) hop.moved += step;
      else done = true; // something solid every way: she stops short of it
    }
    if (hop.moved >= MARKET.HOP_DIST - 1e-9 || hop.t >= 2 * MARKET.HOP_S) done = true;
    if (done) {
      endHop();
      if (seen.session) seen.session.landTime = LAND_S;
    } else if (hop.session) {
      hop.session.hopLift = HOP_LIFT * Math.sin(Math.PI * Math.min(1, hop.t / MARKET.HOP_S));
    }
  }
  return { hop, startHop, endHop, stepHop };
}
