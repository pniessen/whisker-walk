// Job actors (THREE): characters and creatures that act out a job's story, on
// the game's existing models. createCatActor (buildCat + animateCat + aimHead),
// createPersonActor (the people factory's jointed figure) and createCritterActor
// (the critter mesh builder behind createCritters). Lazy jobs chunk only.
//
// ctx = { scene?, people?, reducedMotion?, groundY?(x, z) }. `people` is the people factory
// (createPeopleKit's result), or a function that makes one; the actor never
// disposes a factory it was handed. Every actor:
//   { group, voice, lookAt(p), faceTo(p), walkTo(/** @type {WalkPt} */ p, speed), sit(), call(), act(name), update(dt), dispose() }
// No actor casts a shadow; every group is userData.noMerge. dispose() removes the
// group from its parent and frees only the geometry and materials the actor made.
import { THREE } from './tools.js';
/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {Pt & { route?: string, via?: Pt[], look?: undefined, vanish?: boolean }} WalkPt */
/** @typedef {{ dest: Pt | null, speed: number, moved: number, speedNow: number, yawGoal: number | null, step: (dt: number) => void, faceTo: (x: number, z: number) => void }} Motion */
/** @typedef {{ scene?: unknown, people?: Crowd | (() => Crowd), reducedMotion?: boolean, groundY?: (x: number, z: number) => number }} ActorCtx */
/** @typedef {{ buildSpot: (def: object) => { people: Array<{ figure: InstanceType<typeof THREE.Object3D>, look: { height: number, seed: number }, dispose: () => void }> }, people: unknown[], createGaze: (look: { seed: number }) => unknown, pose: (p: unknown, spec: unknown) => void, applyPose: (p: unknown, dt: number) => void, stepGaze: (p: unknown, g: unknown, dt: number, t: number, o: unknown) => void }} Crowd */
/** @typedef {InstanceType<typeof THREE.Object3D>} Obj */
/** @typedef {Obj & { isMesh?: boolean, geometry?: { dispose?: () => void }, material?: { map?: { dispose?: () => void }, dispose?: () => void } | Array<{ map?: { dispose?: () => void }, dispose?: () => void }> }} Node */
/** @typedef {{ dispose?: () => void } | null | undefined} Disposable */
/** @typedef {{ find?: (k: unknown) => Obj | null, hold?: (on: boolean) => void }} AdoptOpts */
import { buildCat, animateCat, aimHead, buildCritter } from './tools.js';

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the model faces -z
const TURN_RATE = 6; // rad/s
const dest = (/** @type {Pt} */ p) => (Number.isFinite(p.y) ? { x: p.x, y: p.y, z: p.z } : { x: p.x, z: p.z });

function prepare(/** @type {Obj} */ group) {
  group.userData.noMerge = true;
  group.traverse((/** @type {Node} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
}

// Free every geometry and material under root (an actor's own, never shared).
function freeTree(/** @type {Obj} */ root) {
  const seen = new Set();
  const once = (/** @type {Disposable} */ x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose?.(); } };
  root.traverse((/** @type {Node} */ o) => {
    once(o.geometry);
    for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { once(m.map); once(m); }
  });
}

/** @param {number} [y0] */
function groundAt(/** @type {ActorCtx | null | undefined} */ ctx, /** @type {number} */ x, /** @type {number} */ z, y0) {
  return ctx?.groundY ? ctx.groundY(x, z) : (y0 ?? 0);
}

// The shared walking and turning of all three actors (position and yaw only).
// walkTo(p) honours p.y when given (the actor climbs or sinks to it along the way, no ground snap); without it the actor follows the ground.
// An actor placed at `at.y` stays at that height until it walks. `keep`: the group is somebody else's and is not moved to `at` on entry.
function makeMotion(/** @type {ActorCtx | null | undefined} */ ctx, /** @type {Obj} */ group, /** @type {{ x?: number, y?: number, z?: number } | null | undefined} */ at, keep = false) {
  const m = /** @type {Motion} */ ({ dest: /** @type {{ x: number, y?: number, z: number } | null} */ (null), speed: 1.5, moved: 0, speedNow: 0, yawGoal: /** @type {number | null} */ (null) });
  if (!keep) group.position.set(at?.x ?? 0, at?.y ?? groundAt(ctx, at?.x ?? 0, at?.z ?? 0), at?.z ?? 0);
  m.step = (/** @type {number} */ dt) => {
    m.speedNow = 0;
    const p = group.position;
    if (m.dest) {
      const d = Math.hypot(m.dest.x - p.x, m.dest.z - p.z);
      const most = m.speed * dt;
      const goalY = m.dest.y;
      if (d <= most || d < 1e-6) { p.x = m.dest.x; p.z = m.dest.z; if (goalY !== undefined) p.y = goalY; m.dest = null; }
      else {
        if (goalY !== undefined) p.y += (goalY - p.y) * (most / d);
        p.x += ((m.dest.x - p.x) / d) * most; p.z += ((m.dest.z - p.z) / d) * most;
        m.speedNow = m.speed; m.moved += most;
        m.yawGoal = yawTo(p.x, p.z, m.dest.x, m.dest.z);
      }
      if (goalY === undefined) p.y = groundAt(ctx, p.x, p.z, p.y);
    }
    if (m.yawGoal !== null) {
      const dy = wrap(m.yawGoal - group.rotation.y), most = TURN_RATE * dt;
      group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
      if (Math.abs(dy) <= most) m.yawGoal = null;
    }
  };
  // turn the whole body to face (x, z): eased by step(); snapped under reduced motion
  m.faceTo = (/** @type {number} */ x, /** @type {number} */ z) => {
    m.yawGoal = yawTo(group.position.x, group.position.z, x, z);
    if (ctx?.reducedMotion) { group.rotation.y = m.yawGoal; m.yawGoal = null; }
  };
  return m;
}

function attach(/** @type {ActorCtx | null | undefined} */ ctx, /** @type {Obj} */ group) {
  if (ctx?.scene) /** @type {{ add(o: unknown): void }} */ (ctx.scene).add(group);
}

// ---- the cat ----------------------------------------------------------------------
export function createCatActor(/** @type {ActorCtx} */ ctx, /** @type {{ breed?: string, coat?: object, scale?: number, at?: { x?: number, y?: number, z?: number }, yaw?: number, name?: string, scars?: unknown }} */ { breed = 'tabby', coat, scale = 1, at, yaw = 0, name, scars } = {}) {
  const opts = /** @type {Record<string, unknown>} */ ({ simple: true });
  if (coat && typeof coat === 'object') opts.style = coat;
  if (Array.isArray(scars) && scars.length) opts.scars = scars; // scars.js render entries ({ site, stage, side }): a nicked ear, a scratched brow
  const group = buildCat(breed, undefined, opts);
  group.scale.multiplyScalar(scale);
  group.rotation.y = yaw;
  group.name = name ?? 'cat-actor';
  prepare(group);
  const m = makeMotion(ctx, group, at);
  attach(ctx, group);
  let sitting = false, callT = 0, shooT = 0, t = 0, look = /** @type {{ x: number, y?: number, z: number } | null} */ (null), disposed = false;
  const SHOO = 0.7, CALL = 1.6, SHOO_STEP = 0.3;
  const reduced = !!ctx?.reducedMotion;
  const actor = {
    group, name, voice: 'mew',
    lookAt(/** @type {Pt | null} */ p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.35, z: p.z } : null; },
    faceTo(/** @type {unknown} */ p) { if (p) m.faceTo(/** @type {Pt} */ (p).x, /** @type {Pt} */ (p).z); },
    walkTo(/** @type {WalkPt} */ p, speed = 1.5) { sitting = false; m.dest = dest(p); m.speed = speed; },
    sit() { sitting = true; m.dest = null; },
    call() { callT = CALL; },
    act(/** @type {string} */ a) {
      if (a === 'shoo') { shooT = SHOO; sitting = false; }
      else if (a === 'call') actor.call();
      else if (a === 'sit') actor.sit();
      else if (a === 'stand') sitting = false;
    },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      if (callT > 0) callT = Math.max(0, callT - dt);
      let poseName = sitting || callT > 0 ? 'requestPet' : 'follow';
      if (shooT > 0) {
        // gentle: the back arches and she steps forward a little; no sound
        shooT = Math.max(0, shooT - dt);
        poseName = 'arch';
        const f = reduced ? 0 : (SHOO_STEP / SHOO) * dt, y = group.rotation.y; // no lunge under reduced motion: the arch alone
        group.position.x -= Math.sin(y) * f; group.position.z -= Math.cos(y) * f;
      } else m.step(callT > 0 ? 0 : dt);
      const speed = shooT > 0 ? 0 : m.speedNow;
      animateCat(group, poseName, t, speed, reduced);
      aimHead(group, look, dt, poseName, speed);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.parent?.remove(group);
      freeTree(group);
    },
  };
  return actor;
}

// ---- the person ---------------------------------------------------------------------
let _look = /** @type {InstanceType<typeof THREE.Vector3> | null} */ (null); // made on first use: THREE is injected after this module loads (a top-level `new THREE.Vector3()` throws when the walk imports the chunk)
export function createPersonActor(/** @type {ActorCtx} */ ctx, /** @type {{ kind?: string, at?: { x?: number, y?: number, z?: number }, yaw?: number, scale?: number, dress?: object }} */ { kind = 'adult', at, yaw = 0, scale = 1, dress } = {}) {
  const crowd = typeof ctx?.people === 'function' ? (ctx.people = ctx.people()) : ctx?.people;
  if (!crowd?.buildSpot) throw new Error('createPersonActor needs ctx.people (the people factory)');
  const x = at?.x ?? 0, z = at?.z ?? 0;
  const spot = crowd.buildSpot({ ...dress, x, z, kind }); // `dress`: a hand-dressed look (sex, height, top, bottom, hat), as the people kit takes it
  // a child's spot is a pair: keep the child, let the grown-up go
  const person = kind === 'child' && spot.people[1] ? spot.people[1] : spot.people[0];
  for (const p of spot.people) {
    if (p === person) continue;
    const i = crowd.people.indexOf(p);
    if (i >= 0) crowd.people.splice(i, 1);
    p.dispose();
  }
  const group = new THREE.Group();
  group.name = 'person-actor';
  group.add(person.figure);
  group.rotation.y = yaw;
  group.scale.multiplyScalar(scale);
  prepare(group);
  const m = makeMotion(ctx, group, at);
  attach(ctx, group);
  const gaze = crowd.createGaze(person.look);
  const spec = { mode: 'stand', t: 0, walked: 0, reducedMotion: !!ctx?.reducedMotion };
  const gazeOpts = { target: /** @type {InstanceType<typeof THREE.Vector3> | null} */ (null), near: null, turnBody: false, reducedMotion: !!ctx?.reducedMotion };
  let t = 0, kneel = false, juggling = false, callT = 0, shooT = 0, look = /** @type {{ x: number, y?: number, z: number } | null} */ (null), disposed = false;
  const actor = {
    group, voice: 'call', person,
    lookAt(/** @type {Pt | null} */ p) { look = p ? { x: p.x, y: p.y, z: p.z } : null; },
    faceTo(/** @type {unknown} */ p) { if (p) m.faceTo(/** @type {Pt} */ (p).x, /** @type {Pt} */ (p).z); },
    walkTo(/** @type {WalkPt} */ p, speed = 1.2) { kneel = false; m.dest = dest(p); m.speed = speed; },
    sit() { kneel = true; m.dest = null; },
    call() { callT = 1.8; },
    act(/** @type {string} */ a) {
      if (a === 'shoo') shooT = 1.4;
      else if (a === 'call') actor.call();
      else if (a === 'sit') actor.sit();
      else if (a === 'juggle') { juggling = true; kneel = false; }
      else if (a === 'stand') { kneel = false; juggling = false; }
    },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      shooT = Math.max(0, shooT - dt);
      m.step(shooT > 0 || callT > 0 ? 0 : dt);
      const walking = m.speedNow > 0;
      spec.mode = shooT > 0 || callT > 0 ? 'wave' : walking ? 'walk' : kneel ? 'kneel' : juggling ? 'juggle' : 'stand';
      spec.t = t; spec.walked = m.moved;
      crowd.pose(person, spec);
      crowd.applyPose(person, dt);
      // the stamp of a shoo: the figure drops a little, three times a second
      person.figure.position.y = shooT > 0 && !spec.reducedMotion ? -0.03 * Math.max(0, Math.sin(shooT * Math.PI * 6)) : 0;
      gazeOpts.target = look ? (_look ??= new THREE.Vector3()).set(look.x, look.y ?? group.position.y + person.look.height * 0.9, look.z) : null;
      crowd.stepGaze(person, gaze, dt, t, gazeOpts);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.parent?.remove(group);
      const i = crowd.people.indexOf(person);
      if (i >= 0) crowd.people.splice(i, 1);
      person.dispose(); // its geometries and skeleton; the factory's shared material stays
    },
  };
  return actor;
}

// ---- the critter ----------------------------------------------------------------------
const CRITTER_VOICE = /** @type {Record<string, string>} */ ({ seagull: 'gull', bird: 'gull', duck: 'gull', mouse: 'squeak', rat: 'squeak', squirrel: 'squeak', rabbit: 'squeak' });
export function createCritterActor(/** @type {ActorCtx} */ ctx, /** @type {{ type?: string, at?: { x?: number, y?: number, z?: number }, yaw?: number }} */ { type = 'mouse', at, yaw = 0 } = {}) {
  const group = buildCritter(type, { x: at?.x ?? 0, z: at?.z ?? 0 });
  group.rotation.y = yaw;
  group.name = `critter-${type}`;
  prepare(group);
  const m = makeMotion(ctx, group, at);
  attach(ctx, group);
  let t = 0, hopT = 0, callT = 0, look = /** @type {{ x: number, z: number } | null} */ (null), disposed = false;
  const reduced = !!ctx?.reducedMotion; // no bob, hop or call lift: the critter only walks and turns
  const actor = {
    group, type, voice: CRITTER_VOICE[type] ?? 'squeak',
    lookAt(/** @type {Pt | null} */ p) { look = p ? { x: p.x, z: p.z } : null; if (look) m.faceTo(look.x, look.z); },
    faceTo(/** @type {unknown} */ p) { if (p) m.faceTo(/** @type {Pt} */ (p).x, /** @type {Pt} */ (p).z); },
    walkTo(/** @type {WalkPt} */ p, speed = 1.2) { m.dest = dest(p); m.speed = speed; },
    sit() { m.dest = null; },
    call() { callT = 0.8; },
    act(/** @type {string} */ a) { if (a === 'shoo' || a === 'hop') hopT = 0.35; else if (a === 'call') actor.call(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      hopT = Math.max(0, hopT - dt);
      m.step(dt);
      const gy = group.position.y;
      // a moving critter scurries (a quick low bob); a hop is a small arc
      const bob = !reduced && m.speedNow > 0 ? 0.015 * Math.abs(Math.sin(t * 18)) : 0;
      const hop = !reduced && hopT > 0 ? 0.12 * Math.sin((1 - hopT / 0.35) * Math.PI) : 0;
      const call = !reduced && callT > 0 ? 0.02 * Math.abs(Math.sin(t * 14)) : 0;
      group.userData.lift = bob + hop + call;
      group.children.forEach((/** @type {Obj} */ c) => { c.userData.baseY ??= c.position.y; c.position.y = c.userData.baseY + group.userData.lift; });
      group.position.y = gy;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.parent?.remove(group);
      freeTree(group);
    },
  };
  return actor;
}

// ---- an adopted object ------------------------------------------------------------------
// createAdoptActor(ctx, { find, hold, who }, k): wraps an object the place already owns (a Reef creature, a camp cat's group) with the
// actor API so a recipe can walk it, turn it and have it act. find(k) -> Object3D | null (null: no actor, the job goes on without it).
// WHAT THE OBJECT MUST EXPOSE: position, rotation (yaw is rotation.y, it faces -z), visible and userData (a plain Object3D), and sit in world space
// (its parent has no transform of its own: scene level, or a group at the origin), because walkTo points are world points.
// WHILE ADOPTED the wrapper owns the object's position and yaw. It sets userData.jobHeld = true (a system that moves the object each frame should
// skip it while that flag is set) and calls opts.hold(true) so an owner can pause itself; a system that cannot do either must be paused by the
// place writer (or run before the jobs update, which writes the final position each frame). The object is made visible.
// ON EXIT it is NEVER disposed or removed: its position, rotation, visibility and userData.jobHeld are put back as they were found, and
// opts.hold(false) is called.
const LOOK_TURN = 0.9; // rad (the head's own reach, cat/headaim.js): inside it the adopted body stays put
/** @param {ActorCtx | null} [ctx] @param {AdoptOpts} [opts] @param {unknown} [k] */
export function createAdoptActor(ctx, opts = {}, k) {
  const obj = typeof opts.find === 'function' ? opts.find(k) : null;
  if (!obj?.position || !obj.rotation) return null;
  const was = { x: obj.position.x, y: obj.position.y, z: obj.position.z, rx: obj.rotation.x, ry: obj.rotation.y, rz: obj.rotation.z, visible: obj.visible, held: obj.userData?.jobHeld };
  obj.userData ??= {};
  obj.userData.jobHeld = true;
  obj.visible = true;
  const m = makeMotion(ctx, obj, null, true);
  let hopT = 0, lift = 0, disposed = false;
  const reduced = !!ctx?.reducedMotion;
  const hold = (/** @type {boolean} */ on) => { try { opts.hold?.(on); } catch { /* the owner's hook is its own business */ } };
  hold(true);
  const actor = {
    group: obj, adopted: true, voice: 'call',
    lookAt(/** @type {Pt | null} */ p) { if (p && m.yawGoal === null && Math.abs(wrap(yawTo(obj.position.x, obj.position.z, p.x, p.z) - obj.rotation.y)) > LOOK_TURN) m.faceTo(p.x, p.z); }, // a look turns the body only when she is well off the target, then settles (the 'look' act calls this every frame: it never tracks her round)
    faceTo(/** @type {unknown} */ p) { if (p) m.faceTo(/** @type {Pt} */ (p).x, /** @type {Pt} */ (p).z); },
    walkTo(/** @type {WalkPt} */ p, speed = 1.2) { m.dest = dest(p); m.speed = speed; },
    sit() { m.dest = null; },
    call() { hopT = 0.35; },
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'call' || a === 'shoo') hopT = 0.35; else if (a === 'sit') actor.sit(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      obj.position.y -= lift;
      hopT = Math.max(0, hopT - dt);
      m.step(dt);
      obj.userData.jobSpeed = m.speedNow; // (a camp cat's own code reads it to walk or sit the cat it no longer places)
      lift = !reduced && hopT > 0 ? 0.12 * Math.sin((1 - hopT / 0.35) * Math.PI) : 0;
      obj.position.y += lift;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      obj.position.set(was.x, was.y, was.z);
      obj.rotation.set(was.rx, was.ry, was.rz);
      obj.visible = was.visible;
      if (was.held === undefined) delete obj.userData.jobHeld; else obj.userData.jobHeld = was.held;
      delete obj.userData.jobSpeed;
      hold(false);
    },
  };
  return actor;
}
