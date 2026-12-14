// =============================================================================
// PLACE JOBS, THE RIVER: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerRiverActs() is called once, from river.js.
// THE MOTHER (type 'river-duck'): the pond's own duck (world critters, adopted: hidden entry, userData.jobHeld, and put back on dispose), a good deal bigger so she reads from across the
// marsh; she quacks, waddles up the pond path toward the cat, turns and leads her back to the pond, and swims out to call from the water. THE DUCKLING (type 'river-duckling'): the job's
// own fluffy duckling (itemmeshes.js), out of sight until the reed it hides in is found, then it paddles (a bob and a tilt) after the cat; it never glides. THE REEDS (fx 'river-reeds'):
// three clumps sway beside the pond, one harder, and the duckling peeps from it. No text anywhere. Reduced motion: no bob, tilt or sway (the real clump leans, the duckling holds still).
// =============================================================================
import { registerActor, registerStepFx, REPEAT } from '../kindslive.js';
import { birdVariant } from '../props.js';
import { buildRings } from '../fx.js';
import { boxTris, fanTris, glowMesh, freeProp, prismTris } from './docksprops.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { buildItemMesh, geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { SPOTS, PADDLE_TO, wetAt, WATER_Y, BANK_GAZE, duckAt, FISHER_PERCH, DIVE, WARM_ROCK, FLY_STONES } from './riverdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the duck models face -z
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);
// A flier's position `p` goes `most` metres toward `q`: -> q, or null once there.
function toward(/** @type {JobPoint} */ p, /** @type {JobPoint} */ q, /** @type {number} */ most) {
  const d = dist2(p, q);
  if (d <= most) { p.x = q.x; p.z = q.z; return null; }
  p.x += ((q.x - p.x) / d) * most; p.z += ((q.z - p.z) / d) * most;
  return q;
}
const MOTHER_SCALE = 3.6; // on top of itemmeshes' own size: a big brown mallard with a green head, so the child spots the one that is calling
const MOTHER_LIFT = 0.17, DUCKLING_LIFT = 0.1; // the body rides this high over the water or the ground
const DUCKLING_SCALE = 1.7; // on top of itemmeshes' own size
const LEAD_START = 9, LEAD_FAR = 9, LEAD_SPEED = 3, CALL_EVERY = 3, TURN = 6, SWIM_BOOST = 1.6;
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(/** @type {import('three').Object3D} */ root) {
  root.parent?.remove(root);
  const seen = new Set();
  root.traverse((/** @type {JobNode} */ o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose?.(); }
    for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) if (!seen.has(m)) { seen.add(m); m.dispose?.(); }
  });
}

// The shared walking of both ducks: toward `dest` at `speed`, the body turns to face the way it goes, and rides the water (WATER_Y) or the ground. Position and yaw only.
/** @typedef {{ dest: { x: number, z: number } | null, speed: number, yawGoal: number | null, moving: boolean, settle(): void, step(dt: number): void, faceTo(q: import('../../types/jobs.js').JobPoint): void }} Swim */
function mover(/** @type {import('three').Object3D} */ group, /** @type {JobKit} */ k) {
  const m = /** @type {Swim} */ (/** @type {unknown} */ ({ dest: /** @type {{ x: number, z: number } | null} */ (null), speed: 1.5, yawGoal: /** @type {number | null} */ (null), moving: false }));
  const p = group.position;
  m.settle = () => { p.y = wetAt(p.x, p.z) ? WATER_Y : gy(k, p.x, p.z); };
  m.step = (/** @type {number} */ dt) => {
    m.moving = false;
    if (m.dest) {
      const d = dist2(p, m.dest), most = m.speed * dt;
      if (d <= most || d < 1e-6) { p.x = m.dest.x; p.z = m.dest.z; m.dest = null; } else { p.x += ((m.dest.x - p.x) / d) * most; p.z += ((m.dest.z - p.z) / d) * most; m.moving = true; m.yawGoal = yawTo(p.x, p.z, m.dest.x, m.dest.z); }
    }
    if (m.yawGoal !== null) { const dy = wrap(m.yawGoal - group.rotation.y), most = TURN * dt; group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; if (Math.abs(dy) <= most) m.yawGoal = null; }
    m.settle();
  };
  m.faceTo = (/** @type {JobPoint} */ q) => { m.yawGoal = yawTo(p.x, p.z, q.x, q.z); if (k.reduced) { group.rotation.y = m.yawGoal; m.yawGoal = null; } };
  return m;
}

// A mallard: the fluffy duckling model (itemmeshes.js) in a mother's colours, a brown body and wings and a green head (its parts are told apart by where they sit).
function mallardMesh() {
  const g = /** @type {import('three').Group} */ (buildItemMesh('duckling'));
  g.traverse((o) => {
    if (!o.isMesh) return;
    const hex = o.material.color.getHex();
    if (hex === 0xffd83a) o.material.color.setHex(o.position.y > 0.04 ? 0x2f7d4a : 0x8b6a44); // head, body
    else if (hex === 0xf2c52e) o.material.color.setHex(0x6a4f32); // wings
  });
  return g;
}

// ---- the mother ---------------------------------------------------------------------------------------------------------
// opts: { at, yaw, routes, gaze, adopt (false: build her own duck instead of taking the pond's nearest) }. walkTo(p, speed): a point that names a route ({ ..., route }) walks the whole
// route (`turn` on a route point is where she turns round: she waits there, calling, until the cat is within LEAD_START, then she goes back and stops and calls whenever the cat is
// LEAD_FAR behind); a plain point is a swim or a waddle. At the end of a route she faces `gaze` and calls now and then.
function makeMother(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const list = opts.adopt === false ? null : k?.session?.critters?.list;
  const free = Array.isArray(list) ? list.filter((e) => e?.type === 'duck' && e.group && !e.hidden && !e.group.userData?.jobHeld).sort((a, b) => dist2(/** @type {NonNullable<typeof a.group>} */ (a.group).position, at) - dist2(/** @type {NonNullable<typeof b.group>} */ (b.group).position, at)) : [];
  const entry = free[0] ?? null;
  let was = /** @type {{ visible: boolean, held: unknown } | null} */ (null);
  if (entry) { // the pond's own duck steps aside for her: the world's critter code leaves it alone (critters.js: `if (c.hidden) continue`) and it is not drawn while she is
    was = { visible: /** @type {NonNullable<typeof entry.group>} */ (entry.group).visible, held: /** @type {NonNullable<typeof entry.group>} */ (entry.group).userData.jobHeld };
    entry.hidden = true;
    /** @type {NonNullable<typeof entry.group>} */ (entry.group).userData.jobHeld = true;
    /** @type {NonNullable<typeof entry.group>} */ (entry.group).visible = false;
  }
  const group = new THREE.Group();
  group.name = 'river-mother';
  group.userData.noMerge = true;
  const body = /** @type {import('three').Group} */ (mallardMesh());
  body.rotation.y = Math.PI / 2;
  body.scale.multiplyScalar(opts.scale ?? MOTHER_SCALE);
  body.position.y = MOTHER_LIFT;
  unlit(body);
  group.add(body);
  actorCtx?.scene?.add(group);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  const m = mover(group, k);
  m.settle();
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  const catAt = () => k?.session?.cat?.position ?? null;
  const far = (/** @type {import('../../types/jobs.js').XZ | null | undefined} */ c, /** @type {number} */ lim) => !!c && dist2(c, p) > lim;
  let route = /** @type {{ x: number, z: number, turn?: boolean }[] | null} */ (null), leg = 0, going = false, paused = false, ended = false, turned = false, atTurn = false, t = 0, lastCall = 0, callT = 0, gaze = /** @type {import('../../types/jobs.js').JobPoint | null} */ (null), disposed = false;
  const go = (/** @type {JobPoint} */ q, /** @type {number} */ s) => { m.dest = { x: q.x, z: q.z }; m.speed = s; };
  const speak = () => { callT = 0.8; lastCall = t; k?.cues?.play('call', { x: p.x, z: p.z }, { loop: false, volume: 0.9 }); };
  const actor = {
    group, voice: 'call', type: 'duck', adopted: !!entry,
    get moving() { return m.moving; },
    lookAt(/** @type {JobPoint} */ q) { if (q) m.faceTo(q); },
    faceTo(/** @type {JobPoint} */ q) { if (q) m.faceTo(q); },
    walkTo(/** @type {WalkTarget} */ q, speed = 1.4) {
      const r = q?.route ? opts.routes?.[q.route] : null;
      if (r) { route = r; leg = 0; going = true; paused = false; ended = false; turned = false; atTurn = false; gaze = opts.gaze ?? null; go(r[0], LEAD_SPEED); return; }
      route = null; going = false; ended = false;
      go(q, speed * (wetAt(q.x, q.z) ? SWIM_BOOST : 1));
    },
    sit() { m.dest = null; },
    call() { speak(); },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') speak(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; m.dest = null; m.settle(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      const c = catAt();
      if (route && !ended) {
        if (atTurn) { // at the turn she waits, calling, until the cat is near
          if (!far(c, LEAD_START)) { atTurn = false; go(route[leg], LEAD_SPEED); } else { if (c) m.faceTo(c); if (t - lastCall > CALL_EVERY) speak(); }
        } else if (turned && going && !paused && far(c, LEAD_FAR)) { paused = true; m.dest = null; m.faceTo(c); speak(); }
        else if (paused) { if (!far(c, LEAD_FAR - 2)) { paused = false; go(route[leg], LEAD_SPEED); } else if (t - lastCall > CALL_EVERY) speak(); }
        if (going && !paused && !atTurn && dist2(p, route[leg]) < 0.15) {
          if (route[leg].turn && !turned) { turned = true; atTurn = true; leg += 1; speak(); if (c) m.faceTo(c); }
          else if (leg + 1 < route.length) { leg += 1; go(route[leg], LEAD_SPEED); }
          else { ended = true; if (gaze) m.faceTo(gaze); speak(); }
        }
      } else if (ended && t - lastCall > CALL_EVERY) speak();
      m.step(dt);
      if (!reduced) {
        const swimming = wetAt(p.x, p.z);
        const bob = m.moving ? (swimming ? 0.025 * Math.sin(t * 6) : 0.04 * Math.abs(Math.sin(t * 10))) : (swimming ? 0.012 * Math.sin(t * 2) : 0);
        const call = callT > 0 ? 0.06 * Math.sin((1 - callT / 0.8) * Math.PI) : 0;
        p.y += bob + call;
        body.rotation.z = m.moving && !swimming ? 0.12 * Math.sin(t * 10) : 0; // the waddle
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (entry) {
        /** @type {NonNullable<typeof entry.group>} */ (entry.group).visible = /** @type {NonNullable<typeof was>} */ (was).visible;
        if (/** @type {NonNullable<typeof was>} */ (was).held === undefined) delete /** @type {NonNullable<typeof entry.group>} */ (entry.group).userData.jobHeld; else /** @type {NonNullable<typeof entry.group>} */ (entry.group).userData.jobHeld = /** @type {NonNullable<typeof was>} */ (was).held;
        entry.hidden = false;
      }
      freeTree(group);
    },
  };
  return actor;
}

// ---- the duckling -------------------------------------------------------------------------------------------------------
// opts: { at, yaw, hidden (out of sight until it is shown: show / call / walkTo) }. It paddles when it moves (a quick bob and a tilt side to side) and bobs gently when it stops.
function makeDuckling(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'river-duckling';
  group.userData.noMerge = true;
  const body = /** @type {import('three').Group} */ (buildItemMesh('duckling')); // faces +x: turned to face -z like every actor
  body.rotation.y = Math.PI / 2;
  body.scale.multiplyScalar(opts.scale ?? DUCKLING_SCALE);
  body.position.y = DUCKLING_LIFT;
  unlit(body);
  group.add(body);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const m = mover(group, k);
  m.settle();
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let shown = !opts.hidden, t = 0, callT = 0, disposed = false;
  group.visible = shown;
  const show = () => { shown = true; group.visible = true; };
  const actor = {
    group, voice: 'squeak', type: 'duckling',
    get moving() { return m.moving; },
    get shown() { return shown; },
    show,
    lookAt(/** @type {JobPoint} */ q) { if (q) m.faceTo(q); },
    faceTo(/** @type {JobPoint} */ q) { if (q) m.faceTo(q); },
    walkTo(/** @type {WalkTarget} */ q, speed = 1.4) { show(); m.dest = { x: q.x, z: q.z }; m.speed = speed; },
    sit() { m.dest = null; },
    call() { show(); callT = 0.6; k?.cues?.play('squeak', { x: p.x, z: p.z }, { loop: false, volume: 0.8 }); },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; m.dest = null; m.settle(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      m.step(dt);
      if (reduced) { body.position.y = DUCKLING_LIFT; body.rotation.z = 0; return; }
      const swimming = wetAt(p.x, p.z);
      const hop = callT > 0 ? 0.1 * Math.sin((1 - callT / 0.6) * Math.PI) : 0;
      body.position.y = DUCKLING_LIFT + (m.moving ? 0.03 * Math.abs(Math.sin(t * 12)) : 0.01 * Math.sin(t * 2.4)) + hop; // paddling: a quick bob, never a glide
      body.rotation.z = m.moving ? 0.18 * Math.sin(t * (swimming ? 8 : 12)) : 0;
    },
    dispose() { if (disposed) return; disposed = true; freeTree(group); },
  };
  return actor;
}

// Her first view looks at the pond, where the calling comes from (the walk starts looking along the path). Logic only; not on a walk picked up again.
function makeLook(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const c = k.session?.cat?.position;
  if (k.player?.setViewYaw && c && opts.at && !k.resumed) {
    const yaw = Math.atan2(-(opts.at.x - c.x), -(opts.at.z - c.z));
    if (Number.isFinite(yaw)) k.player.setViewYaw(yaw);
  }
  return { group: null, voice: 'call', update() {}, dispose() {} };
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand by the pond path (a checkpoint at the river's POIs): out of the way for the step.
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// One clump of reeds: a bunch of tall thin blades (little three-sided spikes leaning a little), one mesh, standing at (0, 0, 0).
function clumpGeometry(/** @type {number} */ seed) {
  const pos = [], idx = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, r = 0.05 + rnd() * 0.5, h = 1.5 + rnd() * 0.7, lean = (rnd() - 0.5) * 0.3;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, o = pos.length / 3;
    for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI * 2; pos.push(cx + Math.cos(b) * 0.06, 0, cz + Math.sin(b) * 0.06); }
    pos.push(cx + lean, h, cz + lean * 0.5);
    idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 2, o + 2, o + 3, o); // outward-facing, so one-sided is enough
  }
  return geometry(pos, idx);
}

// Three clumps of reeds sway by the bank, one much harder: the one the duckling is in (step.items[0]). It peeps now and then, and once she is within PEEK m the duckling peeks out of it.
// Still, with the real one leaning a little, under reduced motion.
const PEEK = 5, PEEP_EVERY = 2.6;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; list: { mesh: import('three').Mesh; real: boolean; phase: number; }[]; material: import('three').Material; real: import('../../types/jobs.js').JobPoint; duckling: import('../../types/jobs.js').PlacedActor | null; t: number; next: number; }} ReedsState */
/** @type {import('../../types/jobs.js').StepFx<ReedsState>} */
const reeds = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const real = step.items[0];
    const material = litMaterial(0x7d9a4c);
    const list = SPOTS.map((q, i) => {
      const mesh = new THREE.Mesh(clumpGeometry(23 + i * 5), material);
      mesh.position.set(q.x, gy(k, q.x, q.z), q.z);
      mesh.name = 'river-reeds';
      mesh.castShadow = false; mesh.userData.noCast = true; mesh.userData.noMerge = true;
      k.scene.add(mesh);
      return { mesh, real: dist2(q, real) < 0.5, phase: i * 2.1 };
    });
    const duckling = castOf(k, 'duckling');
    duckling?.placeAt?.(duckAt(real));
    return { k, list, material, real, duckling, t: 0, next: 1.2 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    for (const w of f.list) {
      const amp = w.real ? 0.2 : 0.07;
      w.mesh.rotation.z = f.k.reduced ? (w.real ? 0.1 : 0) : Math.sin(f.t * (w.real ? 3.2 : 1.7) + w.phase) * amp;
      w.mesh.rotation.x = f.k.reduced ? 0 : Math.cos(f.t * (w.real ? 2.6 : 1.3) + w.phase) * amp * 0.6;
    }
    if (f.t >= f.next) { f.next = f.t + PEEP_EVERY; if (f.duckling?.shown) f.duckling.call(); else f.k.cues?.play('squeak', f.real, { loop: false, volume: 0.7 }); } // a thin peep from the real clump
    if (f.duckling && cat && dist2(cat, f.real) <= PEEK) f.duckling.show();
  },
  exit(f) {
    for (const w of f.list) { w.mesh.parent?.remove(w.mesh); w.mesh.geometry.dispose(); }
    f.material.dispose?.();
  },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The mother and her duckling paddle out onto the pond side by side and she quacks once. Reduced motion: they are already out on the water.
function paddleEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, cues, actorCtx } = ctx;
  const k = { session: ctx.session, cues, groundY: ctx.groundY, reduced };
  const mum = ctx.cast?.adopt?.('mother') ?? makeMother(actorCtx, { at: ctx.session.cat.position, adopt: false }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  const duckling = ctx.cast?.adopt?.('duckling') ?? makeDuckling(actorCtx, { at: ctx.session.cat.position }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  duckling.show?.();
  if (reduced) { mum.placeAt(PADDLE_TO.mother); duckling.placeAt(PADDLE_TO.duckling); mum.faceTo(BANK_GAZE); duckling.faceTo(BANK_GAZE); } else { mum.walkTo(PADDLE_TO.mother, 1.4); duckling.walkTo(PADDLE_TO.duckling, 2.6); }
  let t = 0, quacked = false, leg = 0, wait = 3;
  // the two paddle round together for the rest of the walk
  const paddle = (/** @type {number} */ dt) => {
    wait -= dt;
    if (reduced || wait > 0) return;
    wait = 3.5; leg += 1;
    const a = leg * 1.7, x = Math.cos(a) * 0.7, z = Math.sin(a) * 0.5;
    mum.walkTo({ x: PADDLE_TO.mother.x + x, z: PADDLE_TO.mother.z + z }, 0.6); duckling.walkTo({ x: PADDLE_TO.duckling.x + x, z: PADDLE_TO.duckling.z + z }, 0.8);
  };
  return {
    stay: stayWith(ctx, { at: PADDLE_TO.mother, actors: [mum, duckling], tick: paddle, voice: 'call', every: 5, lift: 0.8, dist: 3.4, height: 1.4 }),
    update(/** @type {number} */ dt) {
      t += dt;
      mum.update(dt);
      duckling.update(dt);
      if (t > 1.4 && !quacked) { quacked = true; mum.call(); }
      return t >= 2.6;
    },
    dispose() { mum.dispose(); duckling.dispose(); },
  };
}

// ---- the kingfisher (river-kingfisher) -------------------------------------------------------------------------------------
// opts: { at, yaw }. A blue and orange bird a good deal bigger than life. It sits at PERCH_LIFT, flies low with a blue streak behind it, and walkTo may carry `lift` (how high it ends up:
// by the water when it plunges). showFish(on) puts a silver fish in its bill. Reduced motion: no bob or wing beat.
const WING_Y = 0.28; // the wings' hinge inside the bird's own group
const PERCH_LIFT = 1.1, FLY_LIFT = 0.8, FISHER_SCALE = 3.4;
const BLUE = 0x39b8ff, SILVER = 0xe8f4ff;
function makeFisher(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'river-kingfisher';
  group.userData.noMerge = true;
  group.userData.jobWho = 'fisher';
  const body = new THREE.Group();
  const bird = birdVariant({ body: 0x1f7fe0, belly: 0xe8832a, scale: FISHER_SCALE });
  const wings = [-1, 1].map((side) => {
    const w = glowMesh(boxTris(0.24, 0.02, 0.12), BLUE, 0.95);
    w.position.set(side * 0.24, WING_Y, 0.03);
    body.add(w);
    return { w, side };
  });
  const streak = glowMesh(fanTris([[-0.1, 0], [0.1, 0], [0, 1.2]]), BLUE, 0.5);
  streak.geometry.rotateX(Math.PI / 2); // lies flat, trailing behind (+z)
  streak.geometry.translate(0, 0.26, 0.25);
  streak.visible = false;
  const fish = glowMesh(boxTris(0.26, 0.07, 0.04), SILVER, 1);
  fish.geometry.translate(0, 0.34, -0.4);
  fish.visible = false;
  body.add(bird, streak, fish);
  group.add(body);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 2, restLift = PERCH_LIFT, lift = PERCH_LIFT, t = 0, callT = 0, disposed = false;
  body.position.y = lift;
  const face = (/** @type {JobPoint} */ q) => { if (q && dist2(p, q) > 0.01) group.rotation.y = yawTo(p.x, p.z, q.x, q.z); };
  const actor = {
    group, voice: 'chime', type: 'bird',
    lookAt(/** @type {JobPoint} */ q) { if (!dest) face(q); },
    faceTo(/** @type {JobPoint} */ q) { face(q); },
    walkTo(/** @type {WalkTarget} */ q, v = 2) { dest = { x: q.x, z: q.z }; speed = v; restLift = Number.isFinite(q.lift) ? /** @type {number} */ (q.lift) : PERCH_LIFT; },
    sit() { dest = null; },
    call() { callT = 0.8; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') actor.call(); },
    placeAt(/** @type {JobPoint} */ q, h = PERCH_LIFT) { p.x = q.x; p.z = q.z; dest = null; restLift = lift = h; body.position.y = h; },
    showFish(/** @type {boolean} */ on) { fish.visible = !!on; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      let moving = false;
      if (dest) {
        if (dist2(p, dest) > 0.01) { face(dest); moving = true; }
        dest = toward(p, dest, speed * dt);
      }
      p.y = gy(k, p.x, p.z);
      const goal = moving ? Math.min(FLY_LIFT, restLift) : restLift;
      lift += (goal - lift) * Math.min(1, dt * 4);
      body.position.y = lift + (reduced ? 0 : callT > 0 ? 0.12 * Math.sin((1 - callT / 0.8) * Math.PI * 2) : 0.02 * Math.sin(t * 3));
      streak.visible = moving;
      for (const w of wings) w.w.rotation.z = reduced ? 0 : w.side * (moving ? 0.8 * Math.sin(t * 22) : 0.05);
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}

// ---- the dragonflies (river-dragonfly) ------------------------------------------------------------------------------------
// A cloud of seven big dragonflies round a centre that walkTo moves. perch(i, point | null) pins fly i down on a stone; scatter() flings them all wide for a moment.
// (The marsh's own dragonflies are one shader mesh the world owns and hides at dusk and in rain: the job draws its own, so it shows on any walk.)
const FLY_HUES = [0x3de0d0, 0xffd23d, 0xff5fa8];
// One dragonfly, head toward -z: a round head and thorax, a long tapering tail, and two pairs of rounded see-through wings paler than the body.
function flyMesh(/** @type {number} */ hue) {
  const along = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ z0, /** @type {number} */ len) => prismTris(8, r0, len, r1).map((t) => t.map(([x, y, z]) => [x, -z, y + z0]));
  const mesh = glowMesh([...along(0.04, 0.065, -0.2, 0.09), ...along(0.075, 0.06, -0.11, 0.13), ...along(0.04, 0.014, 0.02, 0.38)], hue, 0.95);
  const wing = (/** @type {number} */ side, /** @type {number} */ z, /** @type {number} */ span) => fanTris(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, out = span * (0.55 + 0.45 * Math.cos(a)); // from the root at the thorax out to a rounded tip, swept a little back
    return [side * (0.04 + out), z + out * 0.22 + 0.07 * Math.sin(a)];
  })).map((t) => t.map(([x, y]) => [x, 0.03, y]));
  mesh.add(glowMesh([-1, 1].flatMap((side) => [...wing(side, -0.1, 0.46), ...wing(side, 0.01, 0.38)]), new THREE.Color(hue).lerp(new THREE.Color(0xffffff), 0.6).getHex(), 0.7));
  return mesh;
}
function makeFlies(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'river-flies';
  group.userData.noMerge = true;
  group.userData.jobWho = 'cloud';
  const flies = Array.from({ length: 7 }, (_, i) => {
    const mesh = flyMesh(FLY_HUES[i % 3]);
    mesh.position.set(Math.cos(i) * 0.7, 0.9, Math.sin(i) * 0.7);
    group.add(mesh);
    return { mesh, phase: i * 0.9, pin: /** @type {{ x: number, y: number, z: number } | null} */ (null) };
  });
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 3, lift = 0, liftGoal = 0, t = 0, wide = 0, swirl = 0, disposed = false;
  const actor = {
    group, voice: 'chime', type: 'dragonfly',
    lookAt() {}, faceTo() {},
    walkTo(/** @type {WalkTarget} */ q, v = 3) { dest = { x: q.x, z: q.z }; speed = Math.max(3, v); liftGoal = Number.isFinite(q.lift) ? /** @type {number} */ (q.lift) : 0; },
    sit() { dest = null; },
    call() { swirl = 1.2; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    perch(/** @type {number} */ i, /** @type {import('../../types/jobs.js').JobPoint | null} */ point) { const f = flies[i]; if (f) f.pin = point ? { x: point.x, y: point.y ?? 0.3, z: point.z } : null; },
    scatter() { wide = 0.8; for (const f of flies) f.pin = null; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      wide = Math.max(0, wide - dt);
      swirl = Math.max(0, swirl - dt);
      if (dest) dest = toward(p, dest, speed * dt);
      p.y = gy(k, p.x, p.z);
      lift += (liftGoal - lift) * Math.min(1, dt * 2);
      const r = wide > 0 ? 2.2 : 0.8, spin = reduced ? 0 : t * (swirl > 0 ? 4 : 1.4);
      for (const f of flies) {
        const a = f.phase + spin * (1 + (f.phase % 1) * 0.4);
        const to = f.pin ? { x: f.pin.x - p.x, y: f.pin.y, z: f.pin.z - p.z }
          : { x: Math.cos(a) * r, y: lift + 0.95 + (reduced ? 0 : 0.18 * Math.sin(t * 3 + f.phase)), z: Math.sin(a * 1.3) * r };
        const m = f.mesh.position, e = reduced ? 1 : Math.min(1, dt * 7);
        m.set(m.x + (to.x - m.x) * e, m.y + (to.y - m.y) * e, m.z + (to.z - m.z) * e);
        f.mesh.rotation.y = f.pin ? 0 : -a;
        f.mesh.rotation.z = reduced || f.pin ? 0 : 0.25 * Math.sin(t * 30 + f.phase);
      }
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}

// A flat ring of light lying on y = 0.
function ringTris(/** @type {number} */ r0, /** @type {number} */ r1, sides = 18) {
  const out = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    const at = (/** @type {number} */ rad, /** @type {number} */ q) => [Math.cos(q) * rad, 0, Math.sin(q) * rad];
    out.push([at(r0, a), at(r1, a), at(r1, b)], [at(r0, a), at(r1, b), at(r0, b)]);
  }
  return out;
}

// The order, shown by SIGHT: a dragonfly lands on each stone in turn inside a ring of light; the ones she got stay down; a wrong stone flings the cloud wide and it shows again.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; rings: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; cloud: import('../../types/jobs.js').PlacedActor | undefined; was: string; }} DanceState */
/** @type {import('../../types/jobs.js').StepFx<DanceState>} */
const dance = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const rings = /** @type {NonNullable<typeof step.points>} */ (step.points).map((/** @type {JobPoint} */ q, /** @type {number} */ i) => {
      const ring = glowMesh(ringTris(0.45, 0.75), FLY_HUES[i % 3], 0.85);
      ring.position.set(q.x, gy(k, q.x, q.z) + 0.22, q.z);
      ring.userData.jobStone = i;
      ring.visible = false;
      k.scene.add(ring);
      return ring;
    });
    return { k, step, h, rings, cloud: h.actors.get('cloud'), was: '' };
  },
  update(f) {
    const r = f.h.r;
    if (!r) return;
    const { order, points } = f.step;
    let lit = -1;
    if (r.phase === 'show') lit = r.j < order.length && r.t < REPEAT.LIT ? order[r.j] : -1;
    else if (r.phase === 'play' && r.pressLit > 0 && r.at > 0) lit = order[r.at - 1];
    if (r.phase === 'dim' && f.was !== 'dim') f.cloud?.scatter?.();
    f.was = r.phase;
    f.rings.forEach((ring, /** @type {number} */ i) => { ring.visible = i === lit; });
    if (r.phase === 'dim') return;
    /** @type {NonNullable<typeof points>} */ (points).forEach((/** @type {JobPoint} */ q, /** @type {number} */ i) => {
      const down = i === lit || (r.phase === 'play' && order.slice(0, r.at).includes(i));
      f.cloud?.perch?.(i, down ? { x: q.x, y: 0.3, z: q.z } : null);
    });
  },
  exit(f) {
    for (let i = 0; i < /** @type {NonNullable<typeof f.step.points>} */ (f.step.points).length; i++) f.cloud?.perch?.(i, null);
    for (const ring of f.rings) freeProp(ring);
  },
};

// Rings spreading on the water where the bird plunged, and a silver glint that bobs there.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; rings: { emit(): void; update(dt: number): void; dispose(): void; }; glint: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; t: number; }} SplashState */
/** @type {import('../../types/jobs.js').StepFx<SplashState>} */
const splash = {
  enter(/** @type {JobKit} */ k) {
    const rings = buildRings(k.scene, () => ({ x: DIVE.x, y: WATER_Y, z: DIVE.z }), { reduced: k.reduced, every: 1.2, lift: 0.08 });
    const glint = glowMesh([...fanTris([[-0.18, 0], [0, 0.07], [0.18, 0], [0, -0.07]]), ...fanTris([[0, -0.18], [0.07, 0], [0, 0.18], [-0.07, 0]])], SILVER, 0.9);
    glint.geometry.translate(0, 0.35, 0); // over the water
    glint.position.set(DIVE.x, WATER_Y, DIVE.z);
    k.scene.add(glint);
    return { k, rings, glint, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    f.rings.update(dt);
    if (!f.k.reduced) { f.glint.rotation.y = f.t * 2; f.glint.material.opacity = 0.55 + 0.4 * Math.sin(f.t * 5); }
  },
  exit(f) { f.rings.dispose(); freeProp(f.glint); },
};

// It comes up out of the water with a fish and sits on the bank, content.
function fisherEnding(/** @type {EndingCtx} */ ctx) {
  const k = { session: ctx.session, cues: ctx.cues, groundY: ctx.groundY, reduced: ctx.reduced };
  const bird = ctx.cast?.adopt?.('fisher') ?? makeFisher(ctx.actorCtx, { at: DIVE }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  bird.showFish(true);
  if (ctx.reduced) bird.placeAt(FISHER_PERCH); else { bird.placeAt(DIVE, 0.1); bird.walkTo(FISHER_PERCH, 2); }
  let t = 0, sung = false;
  return {
    // it keeps its fish and its perch, and sings
    stay: stayWith(ctx, { at: FISHER_PERCH, actors: [bird], voice: 'chime', every: 5, lift: 0.6, dist: 3, height: 0.8 }),
    update(/** @type {number} */ dt) {
      t += dt;
      bird.update(dt);
      if (t > 1.6 && !sung) { sung = true; bird.call(); ctx.cues?.play('chime', FISHER_PERCH, { loop: false, volume: 0.7 }); }
      return t >= 2.8;
    },
    dispose() { bird.dispose(); },
  };
}

// The cloud spirals up over the warm rock, and the rock glints.
function spiralEnding(/** @type {EndingCtx} */ ctx) {
  const k = { session: ctx.session, cues: ctx.cues, groundY: ctx.groundY, reduced: ctx.reduced };
  const cloud = ctx.cast?.adopt?.('cloud') ?? makeFlies(ctx.actorCtx, { at: WARM_ROCK }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  for (let i = 0; i < FLY_STONES.length; i++) cloud.perch(i, null);
  const glint = glowMesh(ringTris(0.5, 0.9), 0xffe08a, 0.8);
  glint.position.set(WARM_ROCK.x, WARM_ROCK.y + 0.04, WARM_ROCK.z);
  ctx.scene.add(glint);
  cloud.walkTo({ x: WARM_ROCK.x, z: WARM_ROCK.z, lift: ctx.reduced ? 2 : 4 });
  cloud.call();
  let t = 0;
  const shine = (/** @type {number} */ s) => { if (!ctx.reduced) glint.material.opacity = 0.45 + 0.4 * Math.sin(s * 5); };
  return {
    // the cloud goes on dancing over the warm rock
    stay: stayWith(ctx, { at: WARM_ROCK, actors: [cloud], tick: (_, s) => shine(s), voice: 'chime', every: 5, lift: 1.4, dist: 4, height: 1.6 }),
    update(/** @type {number} */ dt) {
      t += dt;
      cloud.update(dt);
      shine(t);
      return t >= 2.8;
    },
    dispose() { cloud.dispose(); freeProp(glint); },
  };
}

let registered = false;
export function registerRiverActs() {
  if (registered) return;
  registered = true;
  registerActor('river-duck', makeMother);
  registerActor('river-duckling', makeDuckling);
  registerActor('river-look', makeLook);
  registerStepFx('river-hush', hush);
  registerStepFx('river-reeds', reeds);
  registerEnding('river-paddle', paddleEnding);
  registerActor('river-kingfisher', makeFisher);
  registerActor('river-flies', makeFlies);
  registerStepFx('river-dance', dance);
  registerStepFx('river-splash', splash);
  registerEnding('river-fisher', fisherEnding);
  registerEnding('river-spiral', spiralEnding);
}
