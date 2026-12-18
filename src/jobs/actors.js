// Job actors (THREE): characters and creatures that act out a job's story, on
// the game's existing models. createCatActor (buildCat + animateCat + aimHead),
// createPersonActor (the people factory's jointed figure) and createCritterActor
// (the critter mesh builder behind createCritters). Lazy jobs chunk only.
//
// ctx = { scene?, people?, reducedMotion?, groundY?(x, z) }. `people` is the people factory
// (createPeopleKit's result), or a function that makes one; the actor never
// disposes a factory it was handed. Every actor:
//   { group, voice, lookAt(p), faceTo(p), walkTo(p, speed), sit(), call(), act(name), update(dt), dispose() }
// No actor casts a shadow; every group is userData.noMerge. dispose() removes the
// group from its parent and frees only the geometry and materials the actor made.
import { THREE } from './tools.js';
import { buildCat, animateCat, aimHead, buildCritter } from './tools.js';
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */

/** @typedef {{ dest: { x: number, y?: number, z: number } | null, speed: number, moved: number, speedNow: number, yawGoal: number | null, step: (dt: number) => void, faceTo: (x: number, z: number) => void }} Motion */
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the model faces -z
const TURN_RATE = 6; // rad/s
const dest = (/** @type {JobPoint} */ p) => (Number.isFinite(p.y) ? { x: p.x, y: p.y, z: p.z } : { x: p.x, z: p.z });

function prepare(/** @type {import('three').Object3D} */ group) {
  group.userData.noMerge = true;
  group.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
}

// Free every geometry and material under root (an actor's own, never shared).
function freeTree(/** @type {import('three').Object3D} */ root) {
  const seen = new Set();
  const once = (/** @type {{ dispose?: () => void } | null | undefined} */ x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose?.(); } };
  root.traverse((/** @type {JobNode} */ o) => {
    once(o.geometry);
    for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { once(m.map); once(m); }
  });
}

/** @param {number} [y0] */
function groundAt(/** @type {JobActorCtx} */ ctx, /** @type {number} */ x, /** @type {number} */ z, y0) {
  return ctx?.groundY ? ctx.groundY(x, z) : (y0 ?? 0);
}

// The shared walking and turning of all three actors (position and yaw only).
// walkTo(p) honours p.y when given (the actor climbs or sinks to it along the way, no ground snap); without it the actor follows the ground.
// An actor placed at `at.y` stays at that height until it walks. `keep`: the group is somebody else's and is not moved to `at` on entry.
function makeMotion(/** @type {JobActorCtx} */ ctx, /** @type {import('three').Object3D} */ group, /** @type {{ x?: number, y?: number, z?: number } | null | undefined} */ at, keep = false) {
  const m = /** @type {Motion} */ ({ dest: null, speed: 1.5, moved: 0, speedNow: 0, yawGoal: null });
  let arrived = /** @type {(() => void) | null} */ (null);
  if (!keep) group.position.set(at?.x ?? 0, at?.y ?? groundAt(ctx, at?.x ?? 0, at?.z ?? 0), at?.z ?? 0);
  m.step = (/** @type {number} */ dt) => {
    m.speedNow = 0;
    const p = group.position;
    if (m.dest) {
      const d = Math.hypot(m.dest.x - p.x, m.dest.z - p.z);
      const most = m.speed * dt;
      const goalY = m.dest.y;
      if (d <= most || d < 1e-6) {
        p.x = m.dest.x; p.z = m.dest.z; if (goalY !== undefined) p.y = goalY;
        const cb = arrived; m.dest = null; arrived = null;
        cb?.();
      }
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
  // onArrive: a callback when the actor reaches its destination
  Object.defineProperty(m, 'onArrive', {
    set(/** @type {(() => void) | null} */ fn) { arrived = fn; },
    get() { return arrived; },
  });
  return m;
}

function attach(/** @type {JobActorCtx} */ ctx, /** @type {import('three').Object3D} */ group) {
  if (ctx?.scene) ctx.scene.add(group);
}

// ---- the cat ----------------------------------------------------------------------
export function createCatActor(/** @type {JobActorCtx} */ ctx, /** @type {{ breed?: string, coat?: object, scale?: number, at?: { x?: number, y?: number, z?: number }, yaw?: number, name?: string, scars?: unknown }} */ { breed = 'tabby', coat, scale = 1, at, yaw = 0, name, scars } = {}) {
  const opts = /** @type {{ simple: boolean, style?: object, scars?: unknown[] }} */ ({ simple: true });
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
    lookAt(/** @type {JobPoint | null} */ p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.35, z: p.z } : null; },
    faceTo(/** @type {JobPoint} */ p) { if (p) m.faceTo(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, speed = 1.5) { sitting = false; m.dest = dest(p); m.speed = speed; },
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
let _idleTarget = /** @type {InstanceType<typeof THREE.Vector3> | null} */ (null); // scratch for idle gaze targets
// derive a phase for idle animation from position (so different actors have different timing)
function idlePhaseFor(/** @type {number} */ x, /** @type {number} */ z) {
  const h = Math.imul(Math.round(x * 100) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(z * 100) | 0, 0x165667b1) ^ 0x9e3779b1;
  const h2 = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return (h2 >>> 0) / 4294967296;
}
export function createPersonActor(/** @type {JobActorCtx} */ ctx, /** @type {{ kind?: string, at?: { x?: number, y?: number, z?: number }, yaw?: number, scale?: number, dress?: object }} */ { kind = 'adult', at, yaw = 0, scale = 1, dress } = {}) {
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
  const gazeOpts = { target: /** @type {InstanceType<typeof THREE.Vector3> | null} */ (null), near: /** @type {boolean | null} */ (null), turnBody: false, reducedMotion: !!ctx?.reducedMotion };
  let t = 0, kneel = false, juggling = false, callT = 0, shooT = 0, look = /** @type {{ x: number, y?: number, z: number } | null} */ (null), disposed = false;
  // idle gaze: look around when standing with no target, using position-derived phase for deterministic per-actor timing
  const idlePhase = idlePhaseFor(x, z);
  const IDLE_HOLD = 2; // seconds to hold each idle direction (long enough for gaze to ease toward it)
  const IDLE_DIRECTIONS = 4; // number of directions to cycle through
  const CYCLE_PERIOD = IDLE_HOLD * IDLE_DIRECTIONS; // total cycle length
  const updateIdleGaze = (/** @type {number} */ dt) => {
    if (spec.reducedMotion || look) return; // no idle gaze under reduced motion or with explicit target
    const cyclePeriod = CYCLE_PERIOD;
    // phase based on time and seed, so different positions have different timing
    const phase = (t + idlePhase * 1000) % cyclePeriod;
    const dirIndex = Math.floor(phase / IDLE_HOLD) % IDLE_DIRECTIONS;
    // four directions: ahead, left, right, center (angles within GAZE.BEHIND limit of 110°/1.92 rad)
    const angles = [0, 1.0, -1.0, 0];
    const lookAngle = angles[dirIndex];
    // set target within gaze NEAR range (4m) to trigger head turning
    const dist = 3; // look distance
    const height = person.look.height * 0.85; // slightly below natural eye height
    (_idleTarget ??= new THREE.Vector3()).set(
      group.position.x + Math.sin(lookAngle) * dist,
      group.position.y + height,
      group.position.z - Math.cos(lookAngle) * dist
    );
    gazeOpts.target = _idleTarget;
    gazeOpts.near = true; // force gaze to look at idle targets
  };
  const actor = {
    group, voice: 'call', person,
    lookAt(/** @type {JobPoint | null} */ p) { look = p ? { x: p.x, y: p.y, z: p.z } : null; },
    faceTo(/** @type {JobPoint} */ p) { if (p) m.faceTo(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, speed = 1.2) { kneel = false; m.dest = dest(p); m.speed = speed; },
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
      // set gaze target: explicit target if lookAt was called, else idle gaze
      gazeOpts.target = null;
      gazeOpts.near = null; // reset flags
      if (look) {
        gazeOpts.target = (_look ??= new THREE.Vector3()).set(look.x, look.y ?? group.position.y + person.look.height * 0.9, look.z);
      } else if (spec.mode === 'stand') {
        updateIdleGaze(dt);
      }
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
const CRITTER_VOICE = { seagull: 'gull', bird: 'gull', duck: 'quack', mouse: 'squeak', rat: 'squeak', squirrel: 'squeak', rabbit: 'squeak' };
export function createCritterActor(/** @type {JobActorCtx} */ ctx, /** @type {{ type?: string, at?: { x?: number, y?: number, z?: number }, yaw?: number, duck?: string }} */ { type = 'mouse', at, yaw = 0, duck } = {}) {
  const group = buildCritter(type, { x: at?.x ?? 0, z: at?.z ?? 0, duck, parts: true }); // (parts: a duck that can waddle and quack)
  group.rotation.y = yaw;
  group.name = `critter-${type}`;
  prepare(group);
  const m = makeMotion(ctx, group, at);
  attach(ctx, group);
  let t = 0, hopT = 0, callT = 0, look = /** @type {{ x: number, z: number } | null} */ (null), disposed = false;
  const reduced = !!ctx?.reducedMotion; // no bob, hop or call lift: the critter only walks and turns
  const actor = {
    group, type, voice: CRITTER_VOICE[/** @type {keyof typeof CRITTER_VOICE} */ (type)] ?? 'squeak',
    lookAt(/** @type {JobPoint | null} */ p) { look = p ? { x: p.x, z: p.z } : null; if (look) m.faceTo(look.x, look.z); },
    faceTo(/** @type {JobPoint} */ p) { if (p) m.faceTo(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, speed = 1.2) { m.dest = dest(p); m.speed = speed; },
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
      group.userData.pose?.(m.speedNow > 0, t); // a squirrel sits when it stops
      group.children.forEach((/** @type {import('three').Object3D} */ c) => { c.userData.baseY ??= c.position.y; c.position.y = c.userData.baseY + group.userData.lift; });
      group.position.y = gy;
      group.userData.duck?.(t, m.speedNow, callT, reduced); // a duck waddles as it walks and opens its bill to quack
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
/** @param {JobKit} [k] */
export function createAdoptActor(/** @type {JobActorCtx} */ ctx, /** @type {{ find?: (k: JobKit | undefined) => import('three').Object3D | null | undefined, hold?: (on: boolean) => void, who?: string }} */ opts = {}, k) {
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
    lookAt(/** @type {JobPoint | null} */ p) { if (p && m.yawGoal === null && Math.abs(wrap(yawTo(obj.position.x, obj.position.z, p.x, p.z) - obj.rotation.y)) > LOOK_TURN) m.faceTo(p.x, p.z); }, // a look turns the body only when she is well off the target, then settles (the 'look' act calls this every frame: it never tracks her round)
    faceTo(/** @type {JobPoint} */ p) { if (p) m.faceTo(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, speed = 1.2) { m.dest = dest(p); m.speed = speed; },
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
