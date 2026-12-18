// =============================================================================
// PLACE JOBS, THE JUNGLE LODGE: ACTORS, STEP EFFECT AND THE FINISH SCENE (lazy jobs chunk only). registerJungleActs() is called once, from jungle.js.
// THE PARROTS (type 'jungle-macaw'): two of the world's own macaws (world/junglecritters.js) are DRIVEN, not copied: the actor writes areaData.jobFlags.macaws[slot] = { on, x, y, z, yaw, flap } and the world's
// critter code draws that macaw where the job says (and leaves it alone otherwise). A rung of the jungle with too few macaws (the lower tiers keep one or two) gets a stand-in bird of the job's own, so
// nothing is ever missing and nothing is ever doubled. THE CHICK (type 'jungle-chick'): the baby parrot, the same little model she carries (itemmeshes.js parrotchick), HOPS (an arc for every half metre,
// never a glide) and sits still when it waits. THE NEST (type 'jungle-nest'): a bowl of twigs on the low branch. No text anywhere. Reduced motion: no flap, no arc, no orbit; the parrots hold a pose.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, buildCritter, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp } from './docksprops.js';
import { pillar } from '../../cuesigns.js';
import {
  CHICK_START, CHICK_END, CHICK_SCALE, HOP_LEN, NEST_AT, PERCH, PARROT_PERCH, SIBLING_AT, GUIDE_ROUTE, NEST_ROUTE, SWOOP_AT, CIRCLE_SECS, LEAD_FAR, LEAD_NEAR, GUIDE_SPEED, SWOOP_SPEED, MUM_HIGH, MUM_NEAR, MUM_COMES, LISTEN_WHERE, FOLLOW_WHERE, CHICK_PATH, BRANCH_Y,
} from './jungledata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const flagsOf = (/** @type {JobKit} */ k) => k?.session?.areaData?.jobFlags?.macaws ?? null;
const STAND_IN_SCALE = 3;
const DRIVEN_SCALE = 2.4; // a macaw is 0.3 m long: bigger, so the child spots the parrot that is calling

// ---- the parrots ---------------------------------------------------------------------------------------------------------------
// opts: { at {x, y, z}, slot (which of the world's macaws), yaw }. API: flyTo(p, speed) (p.y too), orbit(cx, cy, cz, r, rate) / unorbit(), call(), placeAt(p), lookAt(p).
function makeMacaw(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const flag = flagsOf(k)?.[opts.slot ?? 0] ?? null;
  const own = !flag?.have; // a rung with no such macaw, or a bare scene: a bird of the job's own stands in
  const group = own ? buildCritter('bird', { x: 0, z: 0 }) : new THREE.Group();
  group.name = own ? 'critter-bird' : 'job-macaw';
  group.userData.noMerge = true;
  if (own) { group.scale.setScalar(STAND_IN_SCALE); actorCtx?.scene?.add(group); }
  const at = opts.at ?? { x: 0, y: 4, z: 0 };
  const p = group.position;
  p.set(at.x, at.y ?? 4, at.z);
  const reduced = !!actorCtx?.reducedMotion;
  let dest = /** @type {{ x: number, y: number, z: number } | null} */ (null), speed = GUIDE_SPEED, heading = opts.yaw ?? 0, orb = /** @type {{ cx: number, cy: number, cz: number, r: number, rate: number, a: number } | null} */ (null), t = 0, callT = 0, moving = false, disposed = false;
  const write = () => {
    const bob = !reduced && callT > 0 ? 0.18 * Math.sin((1 - callT / 0.8) * Math.PI) : 0;
    const flap = reduced ? 0 : moving ? 0.55 * Math.sin(t * 15) : callT > 0 ? 0.35 * Math.sin(t * 22) : 0.06 * Math.sin(t * 3);
    if (flag && !own) { flag.on = true; flag.x = p.x; flag.y = p.y + bob; flag.z = p.z; flag.yaw = heading; flag.flap = flap; flag.scale = DRIVEN_SCALE; }
    else { group.rotation.y = heading + Math.PI; group.position.y = p.y + bob; }
  };
  const actor = {
    group, voice: 'call', type: 'macaw',
    get moving() { return moving; },
    get orbiting() { return !!orb; },
    get flying() { return !!dest; },
    lookAt(/** @type {JobPoint} */ q) { if (q && !dest && !orb) heading = Math.atan2(q.x - p.x, q.z - p.z); },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    flyTo(/** @type {JobPoint} */ q, s = GUIDE_SPEED) { orb = null; dest = { x: q.x, y: q.y ?? p.y, z: q.z }; speed = s; },
    walkTo(/** @type {WalkTarget} */ q, s = GUIDE_SPEED) { actor.flyTo(q, s); },
    orbit(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ r, rate = 1.5) { orb = { cx, cy, cz, r, rate, a: Math.atan2(p.z - cz, p.x - cx) }; dest = null; },
    unorbit() { orb = null; },
    sit() { dest = null; orb = null; },
    call() { callT = 0.8; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.set(q.x, q.y ?? p.y, q.z); dest = null; orb = null; write(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      moving = false;
      if (orb) {
        if (!reduced) orb.a += orb.rate * dt;
        const gx = orb.cx + Math.cos(orb.a) * orb.r, gz = orb.cz + Math.sin(orb.a) * orb.r, gy = orb.cy + (reduced ? 0 : 0.2 * Math.sin(t * 2.1));
        const k2 = reduced ? 1 : Math.min(1, 6 * dt);
        const dx = gx - p.x, dz = gz - p.z;
        p.x += dx * k2; p.y += (gy - p.y) * k2; p.z += dz * k2;
        moving = !reduced;
        if (Math.hypot(dx, dz) > 0.05) heading = Math.atan2(-Math.sin(orb.a) * orb.rate, Math.cos(orb.a) * orb.rate); // along the circle
      } else if (dest) {
        const dx = dest.x - p.x, dy = dest.y - p.y, dz = dest.z - p.z, d = Math.hypot(dx, dy, dz), most = (reduced ? speed * 2 : speed) * dt;
        if (d <= most || d < 1e-6) { p.set(dest.x, dest.y, dest.z); dest = null; } else { p.x += (dx / d) * most; p.y += (dy / d) * most; p.z += (dz / d) * most; moving = true; heading = Math.atan2(dx, dz); }
      }
      write();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (flag && !own) flag.on = false; // the world's macaw is hers again (it was never hidden, only drawn by the job)
      if (own) freeProp(group);
    },
  };
  write();
  return actor;
}

// ---- the chick -----------------------------------------------------------------------------------------------------------------
// opts: { at }. walkTo(p, speed) hops toward p (an arc for every HOP_LEN of ground); sit() rests; call() is a peep (a quick hop on the spot); lookAt(p).
function makeChick(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const body = /** @type {import('three').Group} */ (buildItemMesh('parrotchick'));
  const group = new THREE.Group();
  group.name = opts.name ?? 'jungle-chick';
  group.userData.noMerge = true;
  body.rotation.y = Math.PI / 2; // the item mesh faces +x; the group faces -z like every actor
  body.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  group.add(body);
  group.scale.setScalar(CHICK_SCALE);
  const at = opts.at ?? CHICK_START;
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (actorCtx?.groundY ? actorCtx.groundY(x, z) : 0);
  const LIFT = 0.126 * CHICK_SCALE; // the model's belly is 0.126 m under its middle at the item's size
  group.position.set(at.x, gy(at.x, at.z) + LIFT, at.z);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let fixedY = /** @type {number | null} */ (null), dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.9, yawGoal = /** @type {number | null} */ (null), phase = 0, callT = 0, t = 0, moving = false, disposed = false;
  const actor = {
    group, voice: 'squeak', type: 'chick',
    get moving() { return moving; },
    lookAt(/** @type {JobPoint} */ q) { if (q) yawGoal = Math.atan2(q.x - p.x, q.z - p.z) + Math.PI; },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, s = 1.9) { dest = { x: q.x, z: q.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.45; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.set(q.x, gy(q.x, q.z) + LIFT, q.z); dest = null; moving = false; fixedY = null; },
    setHeight(/** @type {number} */ y) { fixedY = y; }, // a perch (the nest): the chick stands at this height instead of on the ground
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; moving = true; phase += most / HOP_LEN; yawGoal = Math.atan2(dest.x - p.x, dest.z - p.z) + Math.PI; }
      }
      if (yawGoal !== null) { const dy = wrap(yawGoal - group.rotation.y), most = 9 * dt; group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; if (Math.abs(dy) <= most) yawGoal = null; }
      // a hop is an arc on the ground it stands on: up and down once for every HOP_LEN walked; a peep is one small hop on the spot. Still: flat on the ground (never a glide above it)
      const arc = reduced ? 0 : moving ? 0.2 * Math.abs(Math.sin(Math.PI * phase)) : callT > 0 ? 0.12 * Math.sin((1 - callT / 0.45) * Math.PI) : 0;
      p.y = (fixedY ?? gy(p.x, p.z) + LIFT) + arc;
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}

// ---- the nest ------------------------------------------------------------------------------------------------------------------
// One merged mesh (a bowl of twigs round a soft green lining), about 1 m across, on the low branch. A static prop of the job: no collider, no shadow.
function makeNest(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const parts = /** @type {import('../../types/jobs.js').MeshPart[]} */ ([{ tris: prismTris(12, 0.3, 0.1, 0.48), color: 0x7a5a36, at: [0, 0.05, 0] }, { tris: prismTris(12, 0.36, 0.02), color: 0x6fae4a, at: [0, 0.1, 0] }]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    parts.push({ tris: boxTris(0.5, 0.05, 0.06), color: i % 2 ? 0x8a6a40 : 0x6a4c2c, at: [Math.cos(a) * 0.46, 0.13 + 0.03 * (i % 3), Math.sin(a) * 0.46], rot: [0, -a + Math.PI / 2 * 0, 0.25 * (i % 2 ? 1 : -1)] });
  }
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  mesh.castShadow = false; mesh.userData.noCast = true;
  const group = new THREE.Group();
  group.name = 'jungle-nest';
  group.userData.noMerge = true;
  group.add(mesh);
  const at = opts.at ?? NEST_AT;
  group.position.set(at.x, at.y ?? 0, at.z);
  actorCtx?.scene?.add(group);
  let disposed = false;
  return { group, voice: 'call', type: 'nest', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {}, update() {}, dispose() { if (disposed) return; disposed = true; freeProp(group); } };
}

// ---- the choreography, step by step (the step effect 'jungle-moves') -----------------------------------------------------------
// 0: the guide parrot dives low to the cat, circles her once and leads west round the lodge to the grove, waiting when she falls behind; the chick peeps in the grove; the parent calls over the nest tree.
// 1: the guide circles above the hopping chick.   2: the chick is in her mouth's reach (the item lies where it stopped, the actor is hidden); the guide circles over it.
// 3: the guide leads over the log bridge and up the hill to the nest, waiting; the parent comes down to the nest when she is near. A resumed walk starts at any step: everyone is put where that step needs them.
const CALL_EVERY = 3.1;
const above = (/** @type {JobPoint} */ p, /** @type {number} */ y) => ({ x: p.x, y, z: p.z });
function enterMoves(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
  const g = castOf(k, 'guide'), m = castOf(k, 'mum'), c = castOf(k, 'chick'), sib = castOf(k, 'sibling');
  const f = { k, h, g, m, c, sib, phase: 'idle', leg: 0, wait: false, circleT: 0, call: 0, mumCall: 1.2, chickCall: 0.8, nearListen: false, marks: /** @type {ReturnType<typeof pillar>[]} */ ([]) };
  const i = h.i;
  const settle = (/** @type {import('../../types/jobs.js').PlacedActor | null} */ a, /** @type {JobPoint} */ q) => { if (a && dist2(a.group.position, q) > 4) a.placeAt(q); };
  if (sib) { sib.setHeight(SIBLING_AT.y); sib.group.visible = h.i >= 3; sib.lookAt(k.session.cat.position); } // the nest's own chick is in the twigs, seen and heard only once the last step starts
  if (m) m.orbit(MUM_HIGH.x, MUM_HIGH.y, MUM_HIGH.z, MUM_HIGH.r, 1.1);
  if (i === 0) { f.phase = 'swoop'; if (c) c.group.visible = true; }
  if (i === 1) { if (c) c.group.visible = true; settle(g, above(CHICK_START, 3.2)); f.phase = 'over'; if (k.cue && CHICK_PATH[1]) { const mark = pillar({ x: CHICK_PATH[1].x, z: CHICK_PATH[1].z }, { tag: { cls: 2, next: true } }); k.scene?.add?.(mark.obj); f.marks.push(mark); } }
  if (i === 2) { if (c) c.group.visible = false; settle(g, above(CHICK_END, 3.2)); f.phase = 'over'; g?.orbit(CHICK_END.x, 3.2, CHICK_END.z, 1.3, 1.5); }
  if (i === 3) { if (c) c.group.visible = false; settle(g, above(CHICK_END, 3.2)); f.phase = 'lead'; f.leg = 0; /** @type {{ route?: unknown }} */ (/** @type {unknown} */ (f)).route = NEST_ROUTE; /** @type {{ sibCall?: number }} */ (/** @type {unknown} */ (f)).sibCall = 0.5; if (k.cue) { const mark = pillar({ x: NEST_AT.x, y: BRANCH_Y + 0.8, z: NEST_AT.z }, { tag: { cls: 2, next: true } }); k.scene?.add?.(mark.obj); f.marks.push(mark); } }
  return f;
}
/** @typedef {ReturnType<typeof enterMoves> & { route?: readonly import('../../types/jobs.js').JobPoint[]; sibCall?: number; mumDown?: boolean }} MovesState */
function lead(/** @type {MovesState} */ f, /** @type {number} */ dt, /** @type {JobPoint} */ cat, /** @type {readonly import('../../types/jobs.js').JobPoint[]} */ route, /** @type {{ x?: number, y?: number, z?: number, r?: number, perch?: import('../../types/jobs.js').JobPoint }} */ end) {
  const g = f.g;
  if (!g || !cat) return;
  const d = dist2(g.group.position, cat);
  if (f.wait) { if (d < LEAD_NEAR) f.wait = false; else return; }
  else if (d > LEAD_FAR) { f.wait = true; g.orbit(g.group.position.x, g.group.position.y, g.group.position.z, 1.2, 1.8); return; }
  if (f.leg >= route.length) { if (end?.perch) g.flyTo(end.perch, GUIDE_SPEED); else if (end) g.orbit(/** @type {number} */ (end.x), /** @type {number} */ (end.y), /** @type {number} */ (end.z), /** @type {number} */ (end.r), 1.5); f.phase = 'there'; return; } // (the last end is a perch beside the nest: it lands there)
  const to = route[f.leg];
  if (!g.flying) g.flyTo(to, GUIDE_SPEED);
  if (dist2(g.group.position, to) < 0.7) f.leg++;
}
function updateMoves(/** @type {MovesState} */ f, /** @type {number} */ dt) {
  const { k, h, g, m, c } = f;
  const cat = k.session.cat.position;
  f.call -= dt; f.mumCall -= dt; f.chickCall -= dt;
  if (f.mumCall <= 0 && m) { m.call(); f.mumCall = CALL_EVERY + 0.6; }
  if (h.i <= 1 && f.chickCall <= 0 && c) { c.call(); f.chickCall = 2.2; }
  if (h.i === 0 && c && !c.moving) c.lookAt(cat);
  if (h.i === 0 && dist2(cat, LISTEN_WHERE) < LISTEN_WHERE.r && !f.nearListen && c) { f.nearListen = true; c.call(); }
  if (h.i === 0 && g) {
    if (f.phase === 'swoop') {
      const yaw = k.session.cat.rotation?.y ?? 0, c = { x: cat.x - Math.sin(yaw) * SWOOP_AT, y: cat.y + 2.2, z: cat.z - Math.cos(yaw) * SWOOP_AT }; // in front of her (the cat model faces -z), low
      g.flyTo(c, SWOOP_SPEED);
      if (dist2(g.group.position, c) < 1.5) { f.phase = 'circle'; f.circleT = 0; g.orbit(c.x, c.y, c.z, 1.8, 2.2); g.call(); }
    } else if (f.phase === 'circle') {
      f.circleT += dt;
      if (f.call <= 0) { g.call(); f.call = 1.1; }
      if (f.circleT > CIRCLE_SECS) { f.phase = 'lead'; f.leg = 0; f.route = GUIDE_ROUTE; g.unorbit(); }
    } else if (f.phase === 'lead') lead(f, dt, cat, GUIDE_ROUTE, { x: CHICK_START.x, y: 3.4, z: CHICK_START.z, r: 1.3 });
    else if (g.orbiting === false) g.orbit(CHICK_START.x, 3.4, CHICK_START.z, 1.3, 1.5);
  }
  if (h.i === 1 && g && c) g.orbit(c.group.position.x, c.group.position.y + 2.8, c.group.position.z, 1.1, 1.6);
  if (h.i === 2 && g && f.call <= 0) { g.call(); f.call = CALL_EVERY; }
  if (h.i === 3 && g) {
    if (f.phase === 'lead') lead(f, dt, cat, NEST_ROUTE, { perch: PARROT_PERCH });
    if (f.phase === 'there' && !g.flying) g.lookAt(cat); // perched beside the nest, it watches her come
    if (f.call <= 0) { g.call(); f.call = CALL_EVERY; }
  }
  if (h.i === 3 && f.sib) { f.sibCall = (f.sibCall ?? 0.5) - dt; if (f.sibCall <= 0) { f.sib.lookAt(cat); f.sib.call(); f.sibCall = 2.2; } }
  if (h.i === 3 && m && dist2(cat, NEST_AT) < MUM_COMES && !f.mumDown) { f.mumDown = true; m.orbit(MUM_NEAR.x, MUM_NEAR.y, MUM_NEAR.z, MUM_NEAR.r, 1.6); }
  for (const mark of f.marks) mark.update?.(dt, cat);
}

// ---- the finish scene ----------------------------------------------------------------------------------------------------------
// The chick she brought sits in the nest, peeping; both parrots circle it, calling (three calls and a chime: "a jungle song"), twinkles over the nest. Reduced motion: a still pose, no circling.
function nestEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const g = cast?.adopt?.('guide') ?? null, m = cast?.adopt?.('mum') ?? null, c = cast?.adopt?.('chick') ?? null, sib = cast?.adopt?.('sibling') ?? null;
  const nest = cast?.adopt?.('nest') ?? null;
  session.carry?.items?.take?.('jungle-chick'); // the chick she carried is in the nest now (the actor, not the item)
  const here = { x: NEST_AT.x, y: NEST_AT.y + 0.6, z: NEST_AT.z };
  if (sib) { sib.group.visible = true; sib.setHeight(SIBLING_AT.y); sib.lookAt({ x: session.cat.position.x, z: session.cat.position.z }); }
  if (c) { c.group.visible = true; c.placeAt({ x: NEST_AT.x + 0.2, z: NEST_AT.z - 0.1 }); c.setHeight(NEST_AT.y + 0.2); c.lookAt({ x: session.cat.position.x, z: session.cat.position.z }); }
  if (g) g.orbit(NEST_AT.x, NEST_AT.y + 1.5, NEST_AT.z, 1.2, 1.7);
  if (m) m.orbit(NEST_AT.x, NEST_AT.y + 2.3, NEST_AT.z, 1.6, -1.4);
  let t = 0, calls = 0, chimed = false;
  sparkle?.show?.('jungle-end', here);
  if (reduced) { g?.placeAt({ x: NEST_AT.x - 1, y: NEST_AT.y + 1.3, z: NEST_AT.z }); m?.placeAt({ x: NEST_AT.x + 1, y: NEST_AT.y + 1.3, z: NEST_AT.z }); g?.unorbit(); m?.unorbit(); }
  return {
    // the family stays at the nest: the parents wheel over the two young ones, calling
    stay: stayWith(ctx, { at: here, actors: [g, m, c, sib], settle: () => sparkle?.hide?.('jungle-end'), voice: 'call', every: 4, lift: 0.8, dist: 4.2, height: 0.8 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (calls < 3 && t > 0.3 + calls * 0.7) { calls++; (calls % 2 ? g : m)?.call(); c?.call(); sib?.call(); cues?.play('call', here, { loop: false, volume: 0.7 }); }
      if (!chimed && t > 0.5) { chimed = true; cues?.play('chime', here, { loop: false, volume: 0.6 }); }
      g?.update?.(dt); m?.update?.(dt); c?.update?.(dt); sib?.update?.(dt);
      return t >= (reduced ? 1.4 : 3);
    },
    dispose() {
      sparkle?.hide?.('jungle-end');
      g?.dispose?.(); m?.dispose?.(); c?.dispose?.(); sib?.dispose?.();
      nest?.dispose?.(); // (the nest goes with the job, as the Docks' props do)
    },
  };
}

let registered = false;
export function registerJungleActs() {
  if (registered) return;
  registered = true;
  registerActor('jungle-macaw', makeMacaw);
  registerActor('jungle-chick', makeChick);
  registerActor('jungle-nest', makeNest);
  registerStepFx('jungle-moves', { enter: enterMoves, update: updateMoves, exit(/** @type {MovesState} */ f) { for (const mark of f.marks) mark.dispose?.(); } });
  registerEnding('jungle-nest', nestEnding);
}
