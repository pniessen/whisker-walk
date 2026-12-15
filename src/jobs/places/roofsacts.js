// =============================================================================
// PLACE JOBS, THE ROOFTOPS: ACTORS AND THE FINISH SCENE (lazy jobs chunk only). registerRoofsActs() is called once, from roofs.js.
// The two birds of the job: the white GUIDE pigeon (the one the child learns to look for: it leads the way from the alley, roof to roof, and flies on ahead on the way home)
// and the lost CHICK (a small round fluffy bird that cheeps on the belfry and then follows the cat). They are one actor type, 'roofs-pigeon', that flies on its own:
//   - a ROUTE ('shed', 'home'): it waits until the cat is near, hops to the next perch, waits for her to come near again, and so on, calling now and then;
//   - a PATH (the follow mover drives it): it flies wherever the mover says, its height read off the path's own perches;
//   - neither (the chick led by the cat): it hops after the mover, its height easing to the roof it is over.
// No text anywhere: every effect is a picture or a sound. The finish: the chick joins the guide on the loft and the pigeons coo.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { GUIDE_LOFT, CHICK_HOME, LOFT_Y } from './roofsdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the models face -z
const smooth = (/** @type {number} */ u) => u * u * (3 - 2 * u);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k?.groundY ? k.groundY(x, z) : 0);

const SNAP = 30, START = 14, PUSH = 7.5, START_DELAY = 0.4, REST = 1.0, CALL_EVERY = 3.4, FLY = 3.8, TURN = 8;

// A unit ball (8 round, 5 rings: about 70 triangles) and a unit cone (5 sided, point at +y), flat shaded. (The jobs chunk has no SphereGeometry or ConeGeometry.)
function ballGeo(seg = 8, rings = 5) {
  const pos = [0, 1, 0, 0, -1, 0], idx = [];
  for (let r = 1; r < rings; r++) {
    const a = (r / rings) * Math.PI;
    for (let i = 0; i < seg; i++) { const b = (i / seg) * Math.PI * 2; pos.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); }
  }
  const at = (/** @type {number} */ r, /** @type {number} */ i) => 2 + (r - 1) * seg + (i % seg);
  for (let i = 0; i < seg; i++) {
    idx.push(0, at(1, i + 1), at(1, i));
    idx.push(1, at(rings - 1, i), at(rings - 1, i + 1));
    for (let r = 1; r < rings - 1; r++) idx.push(at(r, i), at(r, i + 1), at(r + 1, i), at(r, i + 1), at(r + 1, i + 1), at(r + 1, i));
  }
  return geometry(pos, idx);
}
function coneGeo(sides = 5) {
  const pos = [0, 1, 0, 0, -1, 0], idx = [];
  for (let i = 0; i < sides; i++) { const b = (i / sides) * Math.PI * 2; pos.push(Math.cos(b), -1, Math.sin(b)); }
  for (let i = 0; i < sides; i++) { const a = 2 + i, b = 2 + ((i + 1) % sides); idx.push(0, b, a, 1, a, b); }
  return geometry(pos, idx);
}

// ---- the bird's body ---------------------------------------------------------------------------------------------
// One ball shared by the parts, scaled into a body, a head, wings, feet. Faces -z, stands on y = 0. Returns { root, wings: [left, right] pivots }.
function buildBird(/** @type {string | undefined} */ look) {
  const chick = look === 'chick';
  const c = chick ? { body: 0xf3dc8c, head: 0xf7e5a6, wing: 0xe3c466, beak: 0xef9a3a }
    : look === 'flock' ? { body: 0x9aa4b4, head: 0x7d8796, wing: 0x6f7888, beak: 0xe89a50 } // an ordinary grey pigeon (the chimney game)
      : { body: 0xf6f3ec, head: 0xfbf9f3, wing: 0xdcd8cc, beak: 0xe89a50 };
  const ball = ballGeo();
  const cone = coneGeo();
  const root = new THREE.Group();
  const part = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, into = root) => {
    const m = new THREE.Mesh(geo, litMaterial(color));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = false; m.userData.noCast = true;
    into.add(m);
    return m;
  };
  const r = chick ? 0.125 : 0.1;
  part(ball, c.body, 0, chick ? 0.13 : 0.15, 0, r, chick ? 0.115 : 0.095, chick ? 0.125 : 0.17);
  part(ball, c.head, 0, chick ? 0.235 : 0.245, chick ? -0.07 : -0.13, chick ? 0.075 : 0.058, chick ? 0.07 : 0.058, chick ? 0.075 : 0.058);
  const beak = part(cone, c.beak, 0, chick ? 0.225 : 0.24, chick ? -0.15 : -0.2, 0.02, 0.05, 0.02);
  beak.rotation.x = -Math.PI / 2; // the cone's point goes -z
  for (const s of [-1, 1]) part(ball, 0x2a2420, s * (chick ? 0.04 : 0.036), chick ? 0.245 : 0.255, chick ? -0.125 : -0.165, 0.012, 0.012, 0.012);
  if (!chick) part(ball, c.wing, 0, 0.17, 0.2, 0.05, 0.012, 0.1); // the tail
  else for (const s of [-1, 1]) part(cone, c.beak, s * 0.04, 0.02, -0.02, 0.012, 0.04, 0.012); // little feet
  const wings = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * (chick ? 0.1 : 0.085), chick ? 0.17 : 0.2, -0.02);
    const k = chick ? 0.7 : 1;
    part(ball, c.wing, s * 0.1 * k, 0, 0.05 * k, 0.11 * k, 0.014, 0.14 * k, pivot);
    root.add(pivot);
    return pivot;
  });
  return { root, wings };
}
const FOLD = 1.25; // a folded wing hangs this far (rad) down from the horizontal

function freeTree(/** @type {import('three').Object3D} */ group) {
  const seen = new Set();
  group.traverse((/** @type {JobNode} */ o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    if (o.material && !seen.has(o.material)) { seen.add(o.material); o.material.dispose(); }
  });
}

// ---- the pigeon actor ----------------------------------------------------------------------------------------------
// opts: { look: 'guide' | 'chick' | 'flock', at: { x, z, y? }, yaw, scale, path?: [{ x, y, z }], routes?: { name: [{ x, y, z }] }, gaze?: { x, z } }
export function makePigeon(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const chick = opts.look === 'chick';
  const { root, wings } = buildBird(opts.look);
  const group = new THREE.Group();
  group.name = chick ? 'critter-roofs-chick' : 'critter-roofs-guide';
  group.userData.noMerge = true;
  group.scale.setScalar(opts.scale ?? (chick ? 1.8 : opts.look === 'flock' ? 3.5 : 3));
  group.add(root);
  const at = opts.at ?? { x: 0, z: 0 };
  const pos = group.position;
  pos.set(at.x, Number.isFinite(at.y) ? /** @type {number} */ (at.y) : gy(actorCtx, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const path = Array.isArray(opts.path) ? opts.path : null;
  const catAt = () => k?.session?.cat?.position ?? null;
  const far = (/** @type {import('../../types/jobs.js').XZ | null | undefined} */ c, /** @type {number} */ lim) => !c || Math.hypot(c.x - pos.x, c.z - pos.z) > lim;

  let dest = /** @type {{ x: number, z: number, y?: number } | null} */ (null), flight = /** @type {{ y0: number, len: number, h: number } | null} */ (null), speed = FLY, look = /** @type {{ x: number, z: number } | null} */ (null), route = /** @type {{ list: { x: number, y: number, z: number }[], leg: number, rest: number } | null} */ (null), yawGoal = /** @type {number | null} */ (null);
  let t = 0, callT = 0, hopT = 0, idleCall = 0, moving = false, air = false, dead = false;

  // the height at (x, z) along the path: the nearest leg's perches, with the leg's own arc over it
  const pathY = (/** @type {number} */ x, /** @type {number} */ z) => {
    let best = Infinity, y = pos.y;
    for (let i = 1; i < /** @type {NonNullable<typeof path>} */ (path).length; i++) {
      const a = /** @type {NonNullable<typeof path>} */ (path)[i - 1], b = /** @type {NonNullable<typeof path>} */ (path)[i], dx = b.x - a.x, dz = b.z - a.z, n = dx * dx + dz * dz || 1e-9;
      const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / n));
      const e = Math.hypot(x - a.x - dx * u, z - a.z - dz * u);
      if (e < best) { best = e; y = /** @type {NonNullable<typeof a.y>} */ (a.y) + (/** @type {NonNullable<typeof b.y>} */ (b.y) - /** @type {NonNullable<typeof a.y>} */ (a.y)) * smooth(u) + Math.min(1.2, 0.35 + 0.07 * Math.sqrt(n)) * 4 * u * (1 - u); }
    }
    return y;
  };

  function go(/** @type {JobPoint} */ p, /** @type {number} */ spd) {
    if (Number.isFinite(spd)) speed = spd;
    // a job step credited from a partner (or skipped) can leave the bird a long way off: it is simply there, not a 20-second flight across the town
    if (Number.isFinite(/** @type {number} */ (p.y)) && Math.hypot(p.x - pos.x, p.z - pos.z) > SNAP) { pos.set(p.x, /** @type {number} */ (p.y), p.z); dest = null; flight = null; return; }
    if (dest && dest.x === p.x && dest.z === p.z && dest.y === p.y) return;
    dest = { x: p.x, z: p.z, y: Number.isFinite(p.y) ? p.y : undefined };
    if (dest.y === undefined) { flight = null; return; }
    const len = Math.hypot(p.x - pos.x, p.z - pos.z) || 1e-3;
    flight = { y0: pos.y, len, h: Math.min(1.2, 0.35 + 0.07 * len) };
  }

  // the route: waits for the cat (START m for the first hop, PUSH m after that), then hops to the next perch
  function routeStep(/** @type {number} */ dt, /** @type {import('../../types/jobs.js').XZ | null | undefined} */ c) {
    if (!route) return;
    if (dest) { route.rest = 0; return; }
    route.rest += dt;
    if (route.leg >= route.list.length) {
      idleCall += dt;
      if (opts.gaze) look = opts.gaze;
      if (idleCall > CALL_EVERY) { idleCall = 0; callT = 0.8; }
      return;
    }
    const first = route.leg === 0;
    if (route.rest < (first ? START_DELAY : REST) || far(c, first ? START : PUSH)) {
      if (c) look = c;
      idleCall += dt;
      if (idleCall > CALL_EVERY) { idleCall = 0; callT = 0.8; }
      return;
    }
    look = null;
    go(route.list[route.leg++], FLY);
  }

  const actor = {
    group, type: 'bird', voice: chick ? 'squeak' : 'call',
    lookAt(/** @type {JobPoint} */ p) { look = p ? { x: p.x, z: p.z } : null; },
    faceTo(/** @type {JobPoint} */ p) { if (p) yawGoal = yawTo(pos.x, pos.z, p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, /** @type {number} */ spd) {
      const list = /** @type {{ x: number, y: number, z: number }[] | null | undefined} */ (p?.route ? opts.routes?.[p.route] : null);
      if (list) {
        route = { list, leg: 0, rest: 0 }; idleCall = 0;
        if (Math.hypot(list[0].x - pos.x, list[0].z - pos.z) > SNAP) { pos.set(list[0].x, list[0].y, list[0].z); route.leg = 1; dest = null; flight = null; } // steps credited from a partner: it is already at the route's first perch
        return;
      }
      route = null;
      go(p, spd);
    },
    sit() { dest = null; flight = null; route = null; },
    call() { callT = 0.8; if (chick) hopT = 0.4; }, // (a chick hops as it cheeps)
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'shoo') hopT = 0.4; else if (a === 'call') { callT = 0.8; if (chick) hopT = 0.4; } },
    update(/** @type {number} */ dt) {
      if (dead) return;
      t += dt;
      callT = Math.max(0, callT - dt); hopT = Math.max(0, hopT - dt);
      routeStep(dt, catAt());
      moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - pos.x, dest.z - pos.z), most = speed * dt;
        if (d <= most || d < 1e-6) { pos.x = dest.x; pos.z = dest.z; if (dest.y !== undefined) pos.y = dest.y; dest = null; flight = null; }
        else {
          pos.x += ((dest.x - pos.x) / d) * most; pos.z += ((dest.z - pos.z) / d) * most;
          moving = true;
          yawGoal = yawTo(pos.x, pos.z, dest.x, dest.z);
          if (flight) { const u = Math.min(1, 1 - (d - most) / flight.len); pos.y = flight.y0 + (/** @type {number} */ (dest.y) - flight.y0) * smooth(u) + flight.h * 4 * u * (1 - u); }
        }
      }
      if (!flight && path && moving) pos.y = pathY(pos.x, pos.z);
      else if (!flight && !path) { const g = gy(k, pos.x, pos.z), dy = g - pos.y, most = 5 * dt; pos.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; } // the chick: up and down onto whatever roof it is over
      const ground = !flight && !path ? gy(k, pos.x, pos.z) : pos.y;
      air = moving && (!!flight || (!!path) || Math.abs(pos.y - ground) > 0.12);
      // facing: where it goes; else the cat or what it was told to look at
      if (!moving && look) yawGoal = yawTo(pos.x, pos.z, look.x, look.z);
      if (yawGoal !== null) {
        const dy = wrap(yawGoal - group.rotation.y), most = TURN * dt;
        group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
      }
      // the wings beat in the air (folded when not), the body hops when the chick runs, bobs when it calls
      const beat = air && !reduced ? 0.15 + 0.85 * Math.abs(Math.sin(t * 22)) : 0;
      wings.forEach((w, i) => { const s = i === 0 ? -1 : 1; w.rotation.z = -s * (FOLD - (FOLD + 0.5) * beat); });
      const hop = reduced ? 0 : (moving && !air && chick ? 0.07 * Math.abs(Math.sin(t * 10)) : 0) + (hopT > 0 ? 0.12 * Math.sin((1 - hopT / 0.4) * Math.PI) : 0) + (callT > 0 ? 0.03 * Math.abs(Math.sin(t * 16)) : 0);
      root.position.y = hop;
      root.rotation.x = air && !reduced ? 0.25 : callT > 0 && !reduced ? -0.2 : 0;
    },
    dispose() {
      if (dead) return;
      dead = true;
      group.parent?.remove(group);
      freeTree(group);
    },
  };
  return actor;
}

// ---- the finish scene ---------------------------------------------------------------------------------------------------
// The guide is on the loft already (the route's end); the chick hops across to it, and the two sit side by side and coo, a few times. Reduced motion: already side by side.
// The Rooftops' flock guide, which sat out the job, comes back as the scene ends (areaData.jobFlags.guideAway = false).
const STAND = Object.freeze({ x: GUIDE_LOFT.x + 1.0, y: LOFT_Y, z: GUIDE_LOFT.z - 0.7 });
function cooEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const flags = session.areaData?.jobFlags;
  const own = (/** @type {string} */ who, /** @type {string} */ look, /** @type {JobPoint} */ at, /** @type {number} */ yaw) => ctx.cast?.adopt?.(who) ?? makePigeon(ctx.actorCtx, { look, at, yaw }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (ctx)));
  const guide = own('guide', 'guide', GUIDE_LOFT, 0);
  const chick = own('chick', 'chick', { x: CHICK_HOME.x, y: LOFT_Y, z: CHICK_HOME.z }, 0);
  guide.group.position.set(GUIDE_LOFT.x, LOFT_Y, GUIDE_LOFT.z);
  guide.sit(); // (its route is over: it stays)
  if (reduced) { chick.group.position.set(STAND.x, LOFT_Y, STAND.z); chick.faceTo(guide.group.position); guide.faceTo(chick.group.position); }
  else chick.walkTo({ x: STAND.x, y: LOFT_Y, z: STAND.z }, 2.2);
  let t = 0, coos = 0;
  return {
    // the two sit on side by side and coo; the world's guide stays away while this one is here
    stay: stayWith(ctx, { at: STAND, actors: [guide, chick], hold: () => { if (flags) /** @type {Record<string, unknown>} */ (flags).guideAway = true; }, voice: 'call', every: 5, lift: 0.8, dist: 2.8, height: 1.1 }),
    update(/** @type {number} */ dt) {
      t += dt;
      guide.update(dt); chick.update(dt);
      const settled = reduced || (Math.hypot(chick.group.position.x - STAND.x, chick.group.position.z - STAND.z) < 0.05);
      if (settled && t > 0.8 && coos < 2 && t > 0.8 + coos * 0.9) { coos += 1; guide.call(); chick.call(); cues?.play('call', GUIDE_LOFT, { loop: false, volume: 0.6 }); }
      if (settled) { chick.faceTo(guide.group.position); guide.faceTo(chick.group.position); }
      return settled && t >= 2.4;
    },
    dispose() { guide.dispose(); chick.dispose(); if (flags) /** @type {Record<string, unknown>} */ (flags).guideAway = false; },
  };
}

let registered = false;
export function registerRoofsActs() {
  if (registered) return;
  registered = true;
  registerActor('roofs-pigeon', makePigeon);
  registerEnding('roofs-coo', cooEnding);
}
