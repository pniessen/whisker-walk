// =============================================================================
// PLACE JOBS, SNOWVILLE: ACTORS, STEP EFFECT AND THE FINISH SCENE (lazy jobs chunk only). registerSnowvilleActs() is called once, from snowville.js.
// THE BAKER (type 'snow-baker', a person: the job's recipe says NEEDS_PEOPLE): a baker of the job's own stands by the arch with an empty tray in his hands, looks down at it, looks along the lamps, waves.
// THE ROBIN (type 'snow-robin'): the world's OWN robin (world/snowvillecritters.js) is DRIVEN, not copied: the actor writes areaData.jobFlags.robin = { on, x, y, z, yaw, flying, scale } and the world draws that
// robin where the job says (a bare scene gets a stand-in bird of the job's own). THE FOX (types 'snow-fox' and 'snow-ward'): the world's own fox asleep in the brazier's glow is driven the same way
// (jobFlags.fox = { on, look 0..1, yaw }): the watcher aims it; its head lifts for the tell, turns to the cone and settles again. No second robin, no second fox. No text anywhere.
// Reduced motion: no arc, no bob, no tray tilt; the robin and the fox hold their poses.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp } from './docksprops.js';
import { SPAWN, BAKER_AT, BAKER_SCALE, TRAY_AT, LAMP_TOP, ROBIN_PERCH, LAMP_POSTS, ROBIN_SCALE, ROBIN_START, ROBIN_END, ROBIN_WATCH, FLY_LIFT, FOX_AT, GINGER_AT, CRUMB_END } from './snowvilledata.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const flagsOf = (/** @type {JobKit} */ k, /** @type {string} */ name) => k?.session?.areaData?.jobFlags?.[name] ?? null;
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
const COURT_YAW = Math.atan2(SPAWN.x - FOX_AT.x, SPAWN.z - FOX_AT.z); // from her to the gate court, where the cat comes from
const SNOW_PERCH = 0.15; // m over the snow: a robin that waits away from a lamp sits down
const lampDist = (/** @type {number} */ x, /** @type {number} */ z) => LAMP_POSTS.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), 99);

// ---- the baker -------------------------------------------------------------------------------------------------------------------------------------------
// opts: a person actor's (kind, at, yaw, scale, dress). Adds the empty tray: one baked mesh, a round tin plate with a crumb on it, held at his waist.
const solid = (/** @type {import('../../types/jobs.js').MeshPart[]} */ parts, /** @type {string} */ name) => {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.name = name; mesh.castShadow = false; mesh.receiveShadow = false; mesh.userData.noCast = true; mesh.userData.noMerge = true;
  return mesh;
};
function makeBaker(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const a = createPersonActor(actorCtx, { kind: 'adult', scale: BAKER_SCALE, ...opts });
  const tray = solid([
    { tris: prismTris(12, 0.3, 0.035, 0.27), color: 0xcfd3d8 }, // the plate
    { tris: boxTris(0.05, 0.02, 0.04), color: 0xb8763a, at: [0.08, 0.03, 0.04] }, // the one crumb left on it
  ], 'snow-tray');
  tray.position.set(0, TRAY_AT.y, TRAY_AT.z);
  tray.rotation.x = 0.12;
  a.group.add(tray);
  const dispose = a.dispose;
  a.dispose = () => { tray.parent?.remove(tray); tray.geometry.dispose(); tray.material.dispose(); dispose(); };
  return a;
}

// ---- the robin -------------------------------------------------------------------------------------------------------------------------------------------
// opts: { at {x, z}, yaw }. API: walkTo(p, speed) hops lamp to lamp (flies a little arc between two), call() chirps (a bob), placeAt(p), lookAt(p).
function makeRobin(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const flag = flagsOf(k, 'robin');
  const own = !flag;
  const group = new THREE.Group();
  group.name = own ? 'snow-robin' : 'snow-robin-driver';
  group.userData.noMerge = true;
  if (own) { // a bare scene (no world behind it): a bird of the job's own, in the robin's colours
    group.add(solid([{ tris: boxTris(0.12, 0.12, 0.2), color: 0x7d6a58 }, { tris: boxTris(0.1, 0.09, 0.08), color: 0xe2603a, at: [0, -0.01, -0.07] }], 'snow-robin-body'));
    group.scale.setScalar(ROBIN_SCALE);
    actorCtx?.scene?.add(group);
  }
  const at = opts.at ?? ROBIN_START;
  const p = group.position;
  p.set(at.x, gy(actorCtx, at.x, at.z), at.z);
  const reduced = !!actorCtx?.reducedMotion;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.9, heading = opts.yaw ?? 0.6, t = 0, callT = 0, moving = false, disposed = false;
  const perchK = () => 1 - Math.min(1, lampDist(p.x, p.z) / 1.5); // 1 on a lamp, 0 once she is 1.5 m away
  let low = 0; // 0 up at the lamp's height, 1 down on the snow: she waits on the snow, never hanging in the air between two lamps
  const wantLow = () => (!moving && lampDist(p.x, p.z) > 1.5 ? 1 : 0);
  const yAt = () => { const hi = gy(actorCtx, p.x, p.z) + LAMP_TOP + (reduced ? 0 : FLY_LIFT * Math.min(1, lampDist(p.x, p.z) / 3)) + ROBIN_PERCH.dy * perchK(); return hi + (gy(actorCtx, p.x, p.z) + SNOW_PERCH - hi) * low; };
  const write = () => {
    const bob = !reduced && callT > 0 ? 0.12 * Math.sin((1 - callT / 0.7) * Math.PI) : 0;
    const y = yAt() + bob;
    if (flag) { flag.on = true; flag.x = p.x + ROBIN_PERCH.dx * perchK(); flag.y = y; flag.z = p.z; flag.yaw = heading; flag.flying = moving && !reduced; flag.scale = ROBIN_SCALE; return; }
    group.position.y = y;
    group.rotation.y = heading + Math.PI; // the stand-in's front is -z like every actor's
    group.rotation.x = moving ? -0.3 : 0;
  };
  const actor = {
    group, voice: 'call', type: 'robin',
    get moving() { return moving; },
    lookAt(/** @type {JobPoint} */ q) { if (q && !dest) heading = Math.atan2(q.x - p.x, q.z - p.z); },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, s = 1.9) { dest = { x: q.x, z: q.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.7; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; dest = null; moving = false; low = wantLow(); write(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      moving = false;
      if (dest) {
        const dx = dest.x - p.x, dz = dest.z - p.z, d = Math.hypot(dx, dz), most = (reduced ? speed * 2 : speed * 1.4) * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else { p.x += (dx / d) * most; p.z += (dz / d) * most; moving = true; heading = Math.atan2(dx, dz); }
      }
      const goal = wantLow();
      low = reduced ? goal : low + (goal - low) * Math.min(1, 3.5 * dt); // (eased down and back up: no pop)
      write();
    },
    dispose() { if (disposed) return; disposed = true; if (flag) flag.on = false; if (own) freeProp(group); }, // the world's robin is hers again (it was never hidden, only drawn by the job)
  };
  write();
  return actor;
}

// ---- the fox ---------------------------------------------------------------------------------------------------------------------------------------------
// Only a driver: the watcher aims it (lookAt a point along its yaw, the height rising with the tell) and it eases the world fox's `look`: 0 asleep, 0.5 the chin lifted (the tell), 1 head up and turned
// to where the cone looks, an eye open. The marker group sits at her place so everything that reads the actor's position finds her there.
function makeFox(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  let own = /** @type {{ on: boolean, look: number, yaw: number } | null} */ (null);
  const flagsNow = () => flagsOf(k, 'fox') ?? (own ??= { on: false, look: 0, yaw: FOX_AT.yaw });
  const root = new THREE.Group();
  root.name = 'snow-fox-driver';
  root.position.set(FOX_AT.x, gy(actorCtx, FOX_AT.x, FOX_AT.z), FOX_AT.z);
  root.userData.noMerge = true;
  const reduced = !!actorCtx?.reducedMotion;
  let target = /** @type {{ x: number, y?: number, z: number } | null} */ (null), startle = 0, disposed = false;
  const actor = {
    group: root, voice: 'squeak',
    lookAt(/** @type {JobPoint} */ p) { target = p ? { x: p.x, y: p.y, z: p.z } : null; },
    faceTo() {}, sit() {}, walkTo() {}, call() { startle = 0.8; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') startle = 0.8; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      const f = flagsNow();
      if (!f.on) { f.on = true; f.look = 0; f.yaw = FOX_AT.yaw; }
      startle = Math.max(0, startle - dt);
      let goal = 0;
      if (target) {
        const tell = Math.max(0, Math.min(1, ((target.y ?? 1) - 1) / 1.2));
        goal = tell > 0.4 ? 0.5 : Math.abs(wrap(Math.atan2(target.x - root.position.x, target.z - root.position.z) - COURT_YAW)) < 1 ? 1 : 0.2; // the chin lifts, then she looks to the court with an eye open; looking away she is mostly asleep
        f.yaw += wrap(Math.atan2(target.x - root.position.x, target.z - root.position.z) - f.yaw) * (reduced ? 1 : Math.min(1, 5 * dt));
      } else if (startle > 0) goal = 0.6;
      f.look += (goal - f.look) * (reduced ? 1 : Math.min(1, 8 * dt));
    },
    dispose() { if (disposed) return; disposed = true; const f = flagsNow(); f.on = false; f.look = 0; root.parent?.remove(root); },
  };
  return actor;
}
// The sneak step's watcher is a step actor and step actors are freed with the step; the fox lives in the cast. So the watcher gets a stand-in that hands everything to the cast's fox.
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = castOf(k, /** @type {string} */ (opts.of));
  if (!base) return null;
  return { group: base.group, voice: 'squeak', lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a), update() {}, dispose() { base.lookAt?.(null); } }; // (the step is over: she goes back to sleep)
}

// ---- the choreography, step by step (the step effect 'snow-moves') ------------------------------------------------------------------------------------------
// 0: the baker looks down at his empty tray, then along the lamps to the robin on the first one, and back; the robin chirps; the gingerbread's plate of crumbs lies by the fox, a few steps from the court.
// 1: the robin leads (the follow mover drives it); the baker watches it go.  2: the robin chirps on the court's lamp, facing the fox; the gingerbread lies by her paws.  3: she is by it (the grab).  4: the baker waves her in.
// A resumed walk starts at any step: everyone is put where that step needs them.
/** @template {string} K */
const every = (/** @type {Partial<Record<K, number>>} */ f, /** @type {K} */ key, /** @type {number} */ dt, /** @type {number} */ gap, first = 0.6) => { f[key] = (f[key] ?? first) - dt; if (/** @type {number} */ (f[key]) > 0) return false; f[key] = gap; return true; };
function enterMoves(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
  const f = { k, h, baker: castOf(k, 'baker'), robin: castOf(k, 'robin'), fox: castOf(k, 'fox'), prop: /** @type {import('three').Object3D | null} */ (null), t: 0, down: false };
  const i = h.i;
  if (f.robin) {
    if (i === 0) f.robin.placeAt(ROBIN_START);
    const near = (/** @type {JobPoint} */ q) => Math.hypot(/** @type {NonNullable<typeof f.robin>} */ (f.robin).group.position.x - q.x, /** @type {NonNullable<typeof f.robin>} */ (f.robin).group.position.z - q.z) < 1;
    if (i === 2 && !near(ROBIN_END) && !near(ROBIN_WATCH)) f.robin.placeAt(ROBIN_END); // (a resumed walk starts her at the lamp: the fox step brings her down from there)
    if (i >= 3 && !near(ROBIN_WATCH)) f.robin.placeAt(ROBIN_WATCH); // (the later steps find her where the fox step left her)
    if (i === 2 && !near(ROBIN_WATCH)) f.robin.walkTo(ROBIN_WATCH, 4); // the fox step: the robin leaves her lamp and comes down by the brazier (the follow's end may have started it already)
  }
  if (i >= 2) f.down = true; // the brazier stays bright from the follow's end on
  if (i <= 2) { // the gingerbread cat lies on the snow by her paws until the step that picks it up draws its own
    const m = buildItemMesh('gingerbread');
    if (m) {
      m.name = 'snow-ginger-prop';
      m.userData.noMerge = true;
      m.position.set(GINGER_AT.x, gy(k.actorCtx, GINGER_AT.x, GINGER_AT.z) + 0.12, GINGER_AT.z);
      m.rotation.set(-Math.PI / 2 + 0.2, 0, 0.5);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
      k.scene?.add(m);
      f.prop = m;
    }
  }
  return f;
}
/** @typedef {ReturnType<typeof enterMoves> & { rc?: number; bw?: number; [key: string]: unknown }} MovesState */
function updateMoves(/** @type {MovesState} */ f, /** @type {number} */ dt, /** @type {import('../../types/jobs.js').JobPoint} */ catPos) {
  const { h, baker, robin } = f;
  const i = h.i;
  f.t += dt;
  const here = baker?.group?.position;
  if (baker && here) {
    if (i === 0) { // down at the tray for a moment, then along the lamps to the robin, then at the cat
      const ph = f.t % 7;
      if (ph < 2.4) baker.lookAt({ x: here.x, y: 0.85, z: here.z + 0.5 });
      else if (ph < 5) baker.lookAt({ x: ROBIN_START.x, y: LAMP_TOP + 0.6, z: ROBIN_START.z });
      else baker.lookAt(catPos ? { x: catPos.x, y: 1.2, z: catPos.z } : null);
    } else if (i === 1 && robin?.group?.position) baker.lookAt({ x: robin.group.position.x, y: LAMP_TOP, z: robin.group.position.z });
    else if (i === 2) baker.lookAt({ x: FOX_AT.x, y: 0.6, z: FOX_AT.z });
  }
  if (i === 1 && robin && !f.down && !robin.moving && Math.hypot(robin.group.position.x - ROBIN_END.x, robin.group.position.z - ROBIN_END.z) < 0.3) { // the follow's end: she chirps, flies down toward the brazier and its glow brightens
    f.down = true; robin.call(); robin.walkTo(ROBIN_WATCH, 4);
  }
  if (f.down) {
    const fl = /** @type {{ glow?: number } | null | undefined} */ (/** @type {unknown} */ (f.k?.session?.areaData?.jobFlags));
    if (fl) { const reduced = !!f.k.actorCtx?.reducedMotion; fl.glow = reduced ? 1 : Math.min(1, (fl.glow ?? 0) + dt / 1.5); }
  }
  if (robin) {
    if (i === 0 && every(f, 'rc', dt, 2.6)) robin.call();
    if (i === 2 || i === 3 || (i === 1 && f.down)) robin.lookAt({ x: FOX_AT.x, z: FOX_AT.z }); // by the brazier she looks at the fox, and says nothing: the only sound is the fox's breath
  }
  if (i === 4 && baker && every(f, 'bw', dt, 3.4, 1.2)) baker.call();
  if (f.prop && i >= 3) f.prop.visible = false;
}
function exitMoves(/** @type {MovesState} */ f) {
  if (f?.prop) { f.prop.parent?.remove(f.prop); f.prop.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); f.prop = null; }
  f?.baker?.lookAt?.(null);
}

// ---- the finish scene -----------------------------------------------------------------------------------------------------------------------------------
// The baker waves with both hands (the wave pose), three bells ring, a warm sparkle rises where he holds out the crumb, and the robin hops down onto the nearest lamp to sing. Reduced motion: a still pose, the sparkle only.
function crumbEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, cues, cast, sparkle } = ctx;
  const baker = cast?.adopt?.('baker') ?? null, robin = cast?.adopt?.('robin') ?? null;
  const crumb = { x: CRUMB_END.x, y: 1.1, z: CRUMB_END.z };
  baker?.lookAt?.(null);
  let t = 0, notes = 0;
  sparkle?.show?.('snow-end', crumb);
  if (!reduced) robin?.walkTo?.(LAMP_POSTS[2], 3);
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (notes < 3 && t > 0.4 + notes * 0.6) { notes++; cues?.play('chime', crumb, { loop: false, volume: 0.7 }); if (notes === 1) baker?.call?.(); if (notes === 3) robin?.call?.(); }
      baker?.update?.(dt); robin?.update?.(dt);
      return t >= (reduced ? 1.4 : 3.4);
    },
    stay: stayWith(ctx, { at: CRUMB_END, actors: [baker, robin], lift: 1.7, dist: 3.4, height: 1.5 }),
    dispose() { sparkle?.hide?.('snow-end'); baker?.dispose?.(); robin?.dispose?.(); },
  };
}

let registered = false;
export function registerSnowvilleActs() {
  if (registered) return;
  registered = true;
  registerActor('snow-baker', makeBaker);
  registerActor('snow-robin', makeRobin);
  registerActor('snow-fox', makeFox);
  registerActor('snow-ward', makeWard);
  registerStepFx('snow-moves', { enter: enterMoves, update: updateMoves, exit: exitMoves });
  registerEnding('snow-crumb', crumbEnding);
}
