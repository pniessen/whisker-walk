// =============================================================================
// PLACE JOBS, THE NEIGHBOURHOOD: ACTORS, A STEP EFFECT AND THE FINISH SCENE. Lazy jobs chunk only. registerNeighborhoodActs() is called once, from neighborhood.js.
// The bird feeder (a small post with two hungry birds, empty at first) and the squirrel with the seed bag are the job's two cast members, built before the glimpse and alive
// to the ending. No text anywhere: the birds cheep and hop, the squirrel looks back, scolds from the top of the billboard and tosses the bag down.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createCritterActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildShaft } from '../fx.js';
import { THREE, buildCritter, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp, glowMesh } from './docksprops.js';
import { FEEDER, FEEDER_COLLIDER, SQUIRREL_START, DOG_AT, DOG_LOOKS, GLASSES_AT, FLAP, KEY_AT, BOY } from './neighborhooddata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const yawTo = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const BIRD_SCALE = 2.7; // a garden bird is a hand span: this one is about 50 cm so it reads from the spawn
const SQUIRREL_SCALE = 4;
const TRAY_Y = 1.48;
const FLOOR = 0; // the feeder group's own ground level (the group is placed on the ground)
const BAG_LIFT = 0.115; // the bag in the squirrel's arms, in the squirrel group's own frame

function solid(/** @type {import('../../types/jobs.js').MeshPart[]} */ parts, /** @type {string} */ name) {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  const g = new THREE.Group();
  g.name = name;
  g.userData.noMerge = true;
  g.add(mesh);
  return g;
}
// The feeder: a post, a tray, a red hopper with a slate roof (about 1.5 + 0.5 m tall).
export function buildFeeder() {
  return solid([
    { tris: prismTris(6, 0.05, 1.5), color: 0x7a5230, at: [0, 0.75, 0] },
    { tris: boxTris(0.64, 0.05, 0.64), color: 0xa5804e, at: [0, TRAY_Y - 0.025, 0] },
    { tris: boxTris(0.34, 0.34, 0.34), color: 0xb8433a, at: [0, TRAY_Y + 0.2, 0] },
    { tris: prismTris(4, 0.32, 0.2, 0.03), color: 0x5d6b7c, at: [0, TRAY_Y + 0.47, 0], rot: [0, Math.PI / 4, 0] },
  ], 'hood-feeder');
}
const buildSeeds = () => solid([{ tris: prismTris(7, 0.22, 0.06, 0.1), color: 0xf2d15a, at: [0, TRAY_Y + 0.03, 0] }, { tris: prismTris(5, 0.1, 0.1, 0.03), color: 0xe0b840, at: [0.1, TRAY_Y + 0.08, 0.08] }], 'hood-seeds');

const mkBird = () => {
  const g = buildCritter('bird', { x: 0, z: 0 });
  g.scale.setScalar(BIRD_SCALE);
  g.userData.noMerge = true;
  g.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  return g;
};

// =============================================================================================================
// the feeder with its birds. Hungry: one bird pecks the empty tray, one hops about on the grass at the foot of the post; call() makes them hop and cheep.
// fill() puts the seed in the tray (the third bird, hidden until now, lands on it) and flock(cat) sends the other two down to peck around the cat.
// =============================================================================
function makeFeeder(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? FEEDER;
  const reduced = !!k?.reduced;
  const group = new THREE.Group();
  group.name = 'hood-feeder-actor';
  group.userData.noMerge = true;
  group.position.set(at.x, actorCtx.groundY ? actorCtx.groundY(at.x, at.z) : 0, at.z);
  const body = buildFeeder();
  const seeds = buildSeeds();
  seeds.visible = false;
  group.add(body, seeds);
  const birds = [mkBird(), mkBird(), mkBird()];
  // 0 pecks the tray, 1 hops on the grass, 2 (the late one) is hidden until the seed is there
  birds[0].position.set(0.24, TRAY_Y, 0.06);
  birds[1].position.set(0.9, FLOOR, 0.55);
  birds[2].visible = false;
  birds[0].rotation.y = 1.3;
  birds[1].rotation.y = 2.4;
  for (const b of birds) group.add(b);
  actorCtx.scene?.add(group);
  const list = k?.session?.areaData?.colliders;
  const collider = Array.isArray(list) ? { ...FEEDER_COLLIDER, x: at.x, z: at.z } : null;
  if (collider) /** @type {NonNullable<typeof list>} */ (list).push(collider);
  const st = birds.map((b, i) => ({ b, hop: 0, dur: 0.3, hopFrom: /** @type {{ x: number, z: number } | null} */ (null), hopTo: /** @type {{ x: number, z: number } | null} */ (null), wait: 0.5 + i * 0.6, spot: /** @type {{ x: number, z: number } | null} */ (null), landed: false, flight: /** @type {{ t: number, from: { x: number, y: number, z: number }, to: { x: number, y: number, z: number } } | null} */ (null) }));
  let time = 0, flockOn = false, gone = false;
  const cheep = () => k?.cues?.play?.('squeak', { x: at.x, y: 1.5, z: at.z }, { loop: false, volume: 0.8 });
  const hopTo = (/** @type {(typeof st)[number]} */ s, /** @type {JobPoint} */ to, dur = 0.32) => { s.hopFrom = { x: s.b.position.x, z: s.b.position.z }; s.hopTo = to; s.hop = dur; s.dur = dur; };
  const api = {
    group, voice: 'squeak', birds,
    call() { cheep(); st.forEach((s, i) => { if (s.b.visible && !flockOn) s.wait = i * 0.15; }); },
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'call') api.call(); },
    lookAt() {}, faceTo() {}, walkTo() {}, sit() {},
    fill() { seeds.visible = true; st[2].b.visible = true; st[2].b.position.set(5, TRAY_Y + 3.2, 3.5); st[2].flight = { t: 0, from: { x: 5, y: TRAY_Y + 3.2, z: 3.5 }, to: { x: -0.2, y: TRAY_Y, z: -0.1 } }; if (reduced) { st[2].b.position.set(-0.2, TRAY_Y, -0.1); st[2].flight = null; } },
    // the two hungry birds hop down to a ring round the cat and peck; `cat` = her position
    flock(/** @type {JobPoint} */ cat) {
      flockOn = true;
      const spots = [{ x: cat.x - at.x + 0.9, z: cat.z - at.z - 0.5 }, { x: cat.x - at.x - 0.8, z: cat.z - at.z + 0.7 }];
      for (const [i, sp] of spots.entries()) {
        const s = st[i];
        s.spot = sp; s.landed = true; s.wait = 0.5 + 0.3 * i;
        if (reduced) { s.b.position.set(sp.x, FLOOR, sp.z); s.hop = 0; } else hopTo(s, sp, 0.7);
      }
    },
    update(/** @type {number} */ dt) {
      if (gone) return;
      time += dt;
      for (const [i, s] of st.entries()) {
        const b = s.b;
        if (!b.visible) continue;
        if (s.flight) { // the late bird glides in and lands on the tray
          const f = s.flight;
          f.t = Math.min(1, f.t + dt / 0.9);
          b.position.set(f.from.x + (f.to.x - f.from.x) * f.t, f.from.y + (f.to.y - f.from.y) * f.t + Math.sin(f.t * Math.PI) * 0.5, f.from.z + (f.to.z - f.from.z) * f.t);
          b.rotation.y = yawTo(f.from, f.to);
          if (f.t >= 1) s.flight = null;
          continue;
        }
        const y0 = i === 1 || s.landed ? 0 : TRAY_Y;
        if (s.hop > 0) { // a hop: a small arc to the spot
          s.hop = Math.max(0, s.hop - dt);
          const u = 1 - s.hop / s.dur;
          b.position.x = /** @type {NonNullable<typeof s.hopFrom>} */ (s.hopFrom).x + (/** @type {NonNullable<typeof s.hopTo>} */ (s.hopTo).x - /** @type {NonNullable<typeof s.hopFrom>} */ (s.hopFrom).x) * u;
          b.position.z = /** @type {NonNullable<typeof s.hopFrom>} */ (s.hopFrom).z + (/** @type {NonNullable<typeof s.hopTo>} */ (s.hopTo).z - /** @type {NonNullable<typeof s.hopFrom>} */ (s.hopFrom).z) * u;
          b.position.y = y0 + (reduced ? 0 : (i === 0 && !s.landed ? 0.1 : 0.22) * Math.sin(u * Math.PI));
          b.rotation.y = yawTo(/** @type {import('../../types/jobs.js').XZ} */ (s.hopFrom), /** @type {import('../../types/jobs.js').XZ} */ (s.hopTo));
          continue;
        }
        // pecking: the small body tips head first, now and then a hop to a new spot
        b.rotation.x = reduced ? 0.25 : 0.32 * Math.max(0, Math.sin(time * 7 + i * 2));
        s.wait -= dt;
        if (s.wait > 0 || reduced || i === 2) continue;
        s.wait = 1.2 + 0.5 * i + 0.4 * Math.abs(Math.sin(time * 1.7 + i));
        const a = time * 2.1 + i * 3;
        if (s.landed) hopTo(s, { x: /** @type {NonNullable<typeof s.spot>} */ (s.spot).x + 0.3 * Math.cos(a), z: /** @type {NonNullable<typeof s.spot>} */ (s.spot).z + 0.3 * Math.sin(a) }, 0.3);
        else if (i === 1) hopTo(s, { x: 0.9 + 0.55 * Math.cos(a), z: 0.55 + 0.45 * Math.sin(a) }, 0.3);
        else hopTo(s, { x: 0.24 + 0.12 * Math.sin(a), z: 0.06 + 0.1 * Math.cos(a) }, 0.22);
      }
    },
    dispose() {
      if (gone) return;
      gone = true;
      if (collider && list) { const i = list.indexOf(collider); if (i >= 0) list.splice(i, 1); }
      freeProp(group);
    },
  };
  return api;
}

// =============================================================================================================
// the squirrel with the bag: a critter three times life size (it reads from the spawn), the seed bag in its arms. walkTo({ ..., via: [points with y], vanish }) runs it along a route
// up or down the crates; call() makes it chatter and hop for a few seconds; toss(to, done) throws the bag to the ground.
// =============================================================================
function makeSquirrel(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCritterActor(actorCtx, { type: 'squirrel', at: opts.at ?? SQUIRREL_START, yaw: opts.yaw ?? 0 });
  const group = base.group;
  group.scale.setScalar(SQUIRREL_SCALE);
  const reduced = !!k?.reduced;
  let bag = opts.bag === false ? null : buildItemMesh('seedbag');
  if (bag) { bag.scale.setScalar(0.75); bag.position.set(0, BAG_LIFT, -0.12); group.add(bag); }
  let route = /** @type {{ x: number, y?: number, z: number }[] | null} */ (null), leg = 0, vanish = false, watching = false, chatter = 0, nextHop = 0, flight = /** @type {{ m: import('three').Object3D, t: number, from: { x: number, y: number, z: number }, to: { x: number, y: number, z: number }, done: (() => void) | undefined } | null} */ (null);
  const speed = opts.run ?? 2.6;
  const rawWalk = base.walkTo;
  const cat = () => k?.session?.cat?.position ?? null;
  base.walkTo = (p, sp) => {
    if (p && (p.via || p.vanish)) {
      route = [...(p.via ?? []), p].map((q) => ({ ...q }));
      vanish = !!p.vanish;
      leg = 0;
      watching = false;
      if (dist2(group.position, route[0]) > 9) group.position.set(route[0].x, route[0].y ?? group.position.y, route[0].z); // a resumed walk: it is already there
      rawWalk(route[0], speed);
      return;
    }
    rawWalk(p, sp);
  };
  const rawCall = base.call;
  base.call = () => { rawCall(); chatter = 2.6; nextHop = 0; k?.cues?.play?.('squeak', { x: group.position.x, y: group.position.y + 0.5, z: group.position.z }, { loop: false, volume: 0.8 }); };
  const rawAct = base.act;
  base.act = (a) => { if (a === 'call') base.call(); else rawAct(a); };
  /** @type {Pick<import('../../types/jobs.js').PlacedActor, 'toss'>} */ (/** @type {unknown} */ (base)).toss = (/** @type {JobPoint} */ to, /** @type {(() => void) | undefined} */ done) => {
    if (!bag) { done?.(); return; }
    const gp = group.position;
    const tossed = bag;
    bag = null;
    group.remove(tossed);
    tossed.scale.setScalar(1);
    tossed.position.set(gp.x, gp.y + 0.5, gp.z);
    actorCtx.scene?.add(tossed);
    flight = { m: tossed, t: 0, from: { x: gp.x, y: gp.y + 0.5, z: gp.z }, to: { x: to.x, y: (actorCtx.groundY ? actorCtx.groundY(to.x, to.z) : 0) + 0.08, z: to.z }, done };
    if (reduced || dist2(gp, to) > 9) { flight.t = 1; }
  };
  const update = base.update;
  base.update = (dt) => {
    update(dt);
    if (route) {
      if (dist2(group.position, route[leg]) < 0.2) {
        leg += 1;
        if (leg < route.length) rawWalk(route[leg], speed);
        else { route = null; if (vanish) group.visible = false; else watching = true; }
      }
    }
    if (watching && cat()) base.faceTo(cat());
    if (chatter > 0) {
      chatter -= dt;
      nextHop -= dt;
      if (nextHop <= 0 && !reduced) { nextHop = 0.45; rawAct('hop'); }
    }
    if (flight) {
      const f = flight;
      f.t = Math.min(1, f.t + dt / 0.9);
      const u = f.t;
      f.m.position.set(f.from.x + (f.to.x - f.from.x) * u, f.from.y + (f.to.y - f.from.y) * u + Math.sin(u * Math.PI) * 1.4, f.from.z + (f.to.z - f.from.z) * u);
      f.m.rotation.y += dt * 5;
      if (u >= 1) { freeProp(f.m); flight = null; f.done?.(); }
    }
  };
  const dispose = base.dispose;
  base.dispose = () => { if (flight) { freeProp(flight.m); const d = flight.done; flight = null; d?.(); } dispose(); };
  return base;
}

// 'hood-mark' (step 2): a slim column rides on the squirrel as it runs, so she can see it wherever it goes.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; s: ReturnType<typeof buildShaft>; }} HoodMarkState */
/** @type {import('../../types/jobs.js').StepFx<HoodMarkState>} */
const hoodMark = {
  enter(/** @type {JobKit} */ k, /** @type {import('../../types/jobs.js').JobStep} */ step, /** @type {import('../../types/jobs.js').StepHandle} */ h) {
    const s = buildShaft({ x: 0, y: 0, z: 0 }, { reduced: k.reduced, scale: 0.2, boost: 2.5, height: 2.2, cued: k.cue });
    k.scene.add(s.group);
    return { k, h, s };
  },
  update(f, /** @type {number} */ dt, c) {
    const sq = f.h.actors.get('squirrel');
    if (!sq?.group) { f.s.group.visible = false; return; }
    const sqPos = sq.group.position;
    f.s.group.position.set(sqPos.x, (f.k.groundY ? f.k.groundY(sqPos.x, sqPos.z) : 0) + 0.3, sqPos.z);
    f.s.update(0, sqPos);
  },
  exit(f) { f.s.dispose(); },
};

// 'hood-toss' (step 4): the squirrel throws the bag down to where it lies; the real item stays out of sight until the thrown one lands.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; started: boolean; }} TossState */
/** @type {import('../../types/jobs.js').StepFx<TossState>} */
const toss = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, step, h, started: false }; },
  update(f) {
    if (f.started) return;
    f.started = true;
    const sq = f.h.actors.get('squirrel');
    const it = f.k.session?.carry?.items?.list?.find?.((/** @type {import('../../types/jobs.js').JobItem} */ i) => i.id === f.step.item);
    if (!sq?.toss) return;
    if (it?.mesh) it.mesh.visible = false;
    sq.toss(f.step.itemAt, () => { if (it?.mesh && (it.onGround || it.holder)) it.mesh.visible = true; });
  },
  exit() {},
};

// 'hood-eat' (step 4): when the cat carries the bag to the feeder, the birds land and peck at the seed.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; active: boolean; wasVisible: boolean; }} HoodEatState */
/** @type {import('../../types/jobs.js').StepFx<HoodEatState>} */
const hoodEat = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    return { k, h, active: false, wasVisible: false };
  },
  update(f, /** @type {number} */ dt, c) {
    if (f.active) return;
    const feeder = f.h.actors.get('feeder');
    const bag = f.k.session?.carry?.items?.list?.find?.((/** @type {import('../../types/jobs.js').JobItem} */ i) => i.id === 'hood-seedbag');
    const isVisible = bag?.mesh?.visible ?? false;
    if (isVisible && !f.wasVisible) { // the bag just became visible (landed)
      f.active = true;
      feeder?.fill?.();
      feeder?.flock?.(c);
    }
    f.wasVisible = isVisible;
  },
  exit() {},
};

// =============================================================================================================
// the finish: the seed is in the feeder, the third bird lands on it, the other two hop down and peck round the cat
// =============================================================================
function seedEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const feeder = ctx.cast?.adopt?.('feeder') ?? makeFeeder(ctx.actorCtx, /** @type {import('../../types/jobs.js').PlaceActorOpts} */ (/** @type {unknown} */ ({})), /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ ({ reduced, session, cues })));
  const cat = session.cat.position;
  session.carry?.items?.take?.('hood-seedbag'); // the bag was emptied into the feeder
  feeder.fill();
  feeder.flock(cat);
  const at = { x: FEEDER.x, y: 1.5, z: FEEDER.z };
  let t = 0, sang = 0;
  cues?.play?.('chime', at, { loop: false, volume: 0.7 });
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      feeder.update(dt);
      if (!reduced && t > 0.5 * (sang + 1) && sang < 3) { sang += 1; cues?.play?.('squeak', at, { loop: false, volume: 0.8 }); }
      return t >= 2.4;
    },
    stay: stayWith(ctx, { at: FEEDER, actors: [feeder], voice: 'squeak', every: 4, lift: 1.6, dist: 3.6, height: 1.8 }),
    dispose() { feeder.dispose(); },
  };
}

// =============================================================================================================
// JOB SET B2, BATCH A: THE DOG YARD AND THE GATE. The yard's dog is the world's own (walk.js made it; session.dog): for the glasses job it is DRIVEN, not replaced, and its chase sits
// out (its update is swapped for nothing and put back when the job lets go): he never wakes up to chase. Zs rise while he sleeps. The glasses lie on the lawn, a glow marks the flap.
// =============================================================================
const wrapPi = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const ZED = 0xf4efe0;
const WATCH_YAW = DOG_LOOKS[0]; // awake: he looks down the lawn to where she comes from
const buildZed = () => solid([
  { tris: boxTris(0.16, 0.025, 0.02), color: ZED, at: [0, 0.08, 0] },
  { tris: boxTris(0.2, 0.025, 0.02), color: ZED, at: [0, 0, 0], rot: [0, 0, 0.9] },
  { tris: boxTris(0.16, 0.025, 0.02), color: ZED, at: [0, -0.08, 0] },
], 'hood-zed');

function makeDog(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  /** @typedef {{ group: import('three').Group, update: () => void }} WorldDog */
  /** @type {WorldDog | null} */ let world = null;
  /** @type {import('three').Group | null} */ let dog = null;
  /** @type {Record<string, import('three').Object3D> | null} */ let parts = null;
  /** @type {{ update: () => void, yaw: number, headY: number, headX: number } | null} */ let was = null;
  // The world's dog stays where he lies: no bark, no chase (he takes nothing and chases nobody on this walk). A walk picked up again builds its job before the walk makes
  // the dog (game/walk.js), so it is looked for again each frame until it is there.
  const hold = () => {
    if (world || !k?.session?.dog?.group || typeof k.session.dog.update !== 'function') return;
    const w = /** @type {WorldDog} */ (k.session.dog);
    world = w;
    dog = w.group;
    parts = dog.userData?.parts ?? null;
    was = { update: w.update, yaw: dog.rotation.y, headY: parts?.head?.position.y ?? 0, headX: parts?.head?.rotation.x ?? 0 };
    w.update = () => {};
  };
  hold();
  const reduced = !!actorCtx?.reducedMotion;
  const root = new THREE.Group();
  root.name = 'hood-dog';
  root.userData.noMerge = true;
  const at = opts.at ?? DOG_AT;
  root.position.set(at.x, actorCtx?.groundY ? actorCtx.groundY(at.x, at.z) : 0, at.z);
  const zeds = [0, 1, 2].map(() => { const z = buildZed(); z.visible = false; root.add(z); return z; });
  actorCtx?.scene?.add(root);
  let yaw = DOG_LOOKS[1], yawGoal = yaw, awake = 0, awakeGoal = 0, startle = 0, t = 0, disposed = false, tellK = 0;
  const apply = () => {
    if (!dog) return;
    dog.rotation.y = yaw;
    if (parts?.head) { parts.head.position.y = 0.12 + 0.1 * Math.max(awake, tellK * 0.55); parts.head.rotation.x = 0.55 * (1 - Math.max(awake, tellK * 0.55)); } // asleep: the head down on the paws; awake: up
  };
  apply();
  const actor = {
    group: root, voice: 'snore',
    lookAt(/** @type {JobPoint} */ p) {
      if (!p) { yawGoal = DOG_LOOKS[1]; awakeGoal = 0; tellK = 0; return; }
      yawGoal = Math.atan2(p.x - at.x, p.z - at.z);
      tellK = clamp01(((p.y ?? 1) - 1) / 1.2);
      awakeGoal = Math.abs(wrapPi(yawGoal - WATCH_YAW)) < 0.6 ? 1 : 0;
    },
    faceTo() {}, walkTo() {}, sit() {}, call() { startle = 0.8; },
    act(/** @type {string} */ a) { if (a === 'shoo' || a === 'call' || a === 'hop') startle = 0.8; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      hold();
      t += dt;
      startle = Math.max(0, startle - dt);
      const ease = reduced ? 1 : Math.min(1, 5 * dt);
      yaw += wrapPi(yawGoal - yaw) * ease;
      awake += ((startle > 0 ? 1 : awakeGoal) - awake) * ease;
      apply();
      zeds.forEach((z, i) => {
        const u = reduced ? 0.25 + i * 0.3 : (t * 0.3 + i / 3) % 1;
        z.visible = awake < 0.3;
        z.position.set(0.15 + 0.12 * u, 0.5 + 0.7 * u, 0.1);
        z.scale.setScalar(0.5 + Math.sin(Math.PI * u) * 0.8);
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (world && was) { world.update = was.update; world.group.rotation.y = was.yaw; if (parts?.head) { parts.head.position.y = was.headY; parts.head.rotation.x = was.headX; } }
      freeProp(root);
    },
  };
  return actor;
}
// The sneak step's watcher is a step actor, freed with the step; the dog lives in the cast. So the watcher gets a stand-in that hands everything to the cast's dog (the House's way).
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  let next = 0;
  return {
    group: base.group, voice: 'snore',
    lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a),
    update(/** @type {number} */ dt) { next -= dt; if (next <= 0) { next = 1.6; k?.cues?.play('snore', { x: DOG_AT.x, z: DOG_AT.z }, { loop: false, volume: 0.35 }); } },
    dispose() { base.lookAt?.(null); }, // the step is over: he goes back to sleep
  };
}

// The glasses on the lawn (steps 1 and 2): they lie there glinting from the start; the carry's own copy takes over where they lie when step 3 begins.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; m: import('three').Object3D; }} HoodGlassesState */
/** @type {import('../../types/jobs.js').StepFx<HoodGlassesState>} */
const hoodGlasses = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const m = /** @type {import('three').Object3D} */ (buildItemMesh('glasses'));
    m.scale.multiplyScalar(1.5);
    m.rotation.y = 0.6;
    m.position.set(GLASSES_AT.x, (k.groundY ? k.groundY(GLASSES_AT.x, GLASSES_AT.z) : 0) + 0.04, GLASSES_AT.z);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
    k.scene.add(m);
    if (step?.beacon?.glint !== false) k.sparkle.show('hood-glint', atGround(k, GLASSES_AT, 0.3)); // (step 1: Grandpa is the thing to look at)
    return { k, m };
  },
  exit(f) { f.k.sparkle.hide?.('hood-glint'); freeProp(f.m); },
};
// A soft glow round the cat flap (step 2 of the gate): a pale disc standing in the opening, breathing slowly.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; m: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; t: number; }} HoodFlapState */
/** @type {import('../../types/jobs.js').StepFx<HoodFlapState>} */
const hoodFlap = {
  enter(/** @type {JobKit} */ k) {
    const m = glowMesh(prismTris(14, 0.46, 0.02), 0xffe08a, 0.35);
    m.rotation.z = Math.PI / 2; // a disc standing upright, facing east and west (the way through)
    m.position.set(FLAP.x, (k.groundY ? k.groundY(FLAP.x, FLAP.z) : 0) + 0.5, FLAP.z);
    k.scene.add(m);
    return { k, m, t: 0 };
  },
  update(f, /** @type {number} */ dt) { f.t += dt; if (!f.k.reduced) f.m.material.opacity = 0.3 + 0.12 * Math.sin(f.t * 2.4); },
  exit(f) { freeProp(f.m); },
};
// The key in the yard (step 3 of the gate) gives a faint jingle when she is near.
// In step 2 (no item yet) the key lies there bigger, with a twinkle, so it is seen from the flap.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; every: number; m: import('three').Object3D | null; }} HoodKeyState */
/** @type {import('../../types/jobs.js').StepFx<HoodKeyState>} */
const hoodKey = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    let m = /** @type {import('three').Object3D | null} */ (null);
    if (!step?.item) {
      m = /** @type {import('three').Object3D} */ (buildItemMesh('key'));
      m.scale.multiplyScalar(2.4);
      m.position.set(KEY_AT.x, (k.groundY ? k.groundY(KEY_AT.x, KEY_AT.z) : 0) + 0.08, KEY_AT.z);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
      k.scene.add(m);
    }
    k.sparkle.show('hood-keyglint', atGround(k, KEY_AT, 0.3));
    return { k, every: 0, m };
  },
  update(f, /** @type {number} */ dt, c) {
    f.every -= dt;
    if (f.every <= 0 && Math.hypot(c.x - KEY_AT.x, c.z - KEY_AT.z) < 7) { f.every = 2.4; f.k.cues?.play?.('rattle', { x: KEY_AT.x, y: 0.2, z: KEY_AT.z }, { loop: false, volume: 0.35 }); }
  },
  exit(f) { f.k.sparkle.hide?.('hood-keyglint'); if (f.m) freeProp(f.m); },
};
// Step 4 of the gate: the key in her mouth cannot be seen from behind, so a slim column rides on her; and a short look at the boy waving by the gate, from the street side, then back to her own view.
const BOY_VIEW = [{ x: BOY.x + 2.6, y: 1.5, z: BOY.z + 2.4, lookX: BOY.x - 0.6, lookY: 0.9, lookZ: BOY.z }];
/** @typedef {{ k: import('../../types/jobs.js').JobKit; s: ReturnType<typeof buildShaft>; t: number; }} HoodHandState */
/** @type {import('../../types/jobs.js').StepFx<HoodHandState>} */
const hoodHand = {
  enter(/** @type {JobKit} */ k) {
    const s = buildShaft({ x: 0, y: 0, z: 0 }, { reduced: k.reduced, scale: 0.28, boost: 3, height: 2.4, cued: k.cue });
    k.scene.add(s.group);
    k.glance?.(BOY_VIEW);
    return { k, s, t: 0 };
  },
  update(f, /** @type {number} */ dt, c) {
    f.t += dt;
    f.s.group.position.set(c.x, c.y ?? (f.k.groundY ? f.k.groundY(c.x, c.z) : 0), c.z);
    f.s.update(f.t, c);
  },
  exit(f) { f.s.dispose(); },
};
// 'hood-glasses-mark' (step 2): a slim column rides on the glasses on the grass, so she can see them while she sneaks.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; s: ReturnType<typeof buildShaft>; }} HoodGlassesMarkState */
/** @type {import('../../types/jobs.js').StepFx<HoodGlassesMarkState>} */
const hoodGlassesMark = {
  enter(/** @type {JobKit} */ k) {
    const s = buildShaft({ x: 0, y: 0, z: 0 }, { reduced: k.reduced, scale: 0.15, boost: 2.2, height: 1.4, cued: k.cue });
    k.scene.add(s.group);
    return { k, s };
  },
  update(f) {
    f.s.group.position.set(GLASSES_AT.x, (f.k.groundY ? f.k.groundY(GLASSES_AT.x, GLASSES_AT.z) : 0) + 0.2, GLASSES_AT.z);
    f.s.update(0, GLASSES_AT);
  },
  exit(f) { f.s.dispose(); },
};

// 'hood-glasses-carry' (step 3): slim column rides on the cat with the glasses in her mouth.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; s: ReturnType<typeof buildShaft>; t: number; }} HoodGlassesCarryState */
/** @type {import('../../types/jobs.js').StepFx<HoodGlassesCarryState>} */
const hoodGlassesCarry = {
  enter(/** @type {JobKit} */ k) {
    const s = buildShaft({ x: 0, y: 0, z: 0 }, { reduced: k.reduced, scale: 0.12, boost: 2.5, height: 1.8, cued: k.cue });
    k.scene.add(s.group);
    return { k, s, t: 0 };
  },
  update(f, /** @type {number} */ dt, c) {
    f.t += dt;
    f.s.group.position.set(c.x, c.y ?? (f.k.groundY ? f.k.groundY(c.x, c.z) : 0), c.z);
    f.s.update(f.t, c);
  },
  exit(f) { f.s.dispose(); },
};

// The gate's leaf: a wooden panel over the flap's board that swings open toward the boy when he takes the key, on a dark opening. Reduced motion: it stands open, still.
function makeLeaf(/** @type {import('../../types/jobs.js').EndingCtx} */ c) {
  const y = (c.groundY ? c.groundY(FLAP.x, FLAP.z) : 0) + 0.08, x = FLAP.x + 0.07;
  const root = new THREE.Group();
  root.name = 'hood-gate-leaf';
  const hole = glowMesh(boxTris(0.03, 0.8, 0.96), 0x2b2118, 0.95);
  hole.position.set(x, y + 0.4, FLAP.z);
  const pivot = new THREE.Group();
  pivot.position.set(x + 0.03, y, FLAP.z - 0.48);
  const leaf = glowMesh(boxTris(0.05, 0.8, 0.94), 0xb88c52, 1);
  leaf.position.set(0, 0.8 / 2, 0.94 / 2); // (the panel's own middle, hung from the pivot at its foot and its hinge edge)
  pivot.add(leaf);
  root.add(hole, pivot);
  c.scene.add(root);
  const set = (/** @type {number} */ u) => { pivot.rotation.y = u * 1.45; hole.visible = u > 0.02; };
  set(c.reduced ? 1 : 0);
  return { root, set };
}
const LEAF_SWING = 1.1;

// The finishes. Glasses: Grandpa bends to take them and puts them on, the dog sleeps on. Gate: the boy takes the key, the gate clicks, he cheers.
function bendEnding(/** @type {{ who: string, item: string, kneel?: boolean }} */ taken, /** @type {import('../../types/jobs.js').JobPoint} */ chimeAt) {
  return (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx) => {
    const { reduced, session, cues } = ctx;
    const who = ctx.cast?.adopt?.(taken.who) ?? null;
    const cat = session.cat.position;
    who?.faceTo?.(cat);
    who?.lookAt?.({ x: cat.x, y: cat.y + 0.3, z: cat.z });
    if (taken.kneel) who?.sit?.();
    session.carry?.items?.take?.(taken.item);
    let t = 0, waved = false, chimed = false;
    return {
      update(/** @type {number} */ dt) {
        t += dt;
        if (!reduced && t > 0.7 && !waved) { waved = true; who?.call?.(); }
        if (t > 0.9 && !chimed) { chimed = true; cues?.play?.('chime', chimeAt, { loop: false, volume: 0.6 }); }
        who?.update?.(dt);
        return t >= (reduced ? 1.4 : 2.4);
      },
      stay: stayWith(ctx, { at: who?.group?.position ?? chimeAt, actors: [who], lift: 1.6, dist: 3.2, height: 1.5 }),
      dispose() { who?.dispose?.(); },
    };
  };
}
const glassesEnding = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx) => {
  const { reduced, session, cues } = ctx;
  const who = ctx.cast?.adopt?.('grandpa') ?? null;
  const cat = session.cat.position;
  who?.faceTo?.(cat);
  who?.lookAt?.({ x: cat.x, y: cat.y + 0.3, z: cat.z });
  who?.sit?.();
  session.carry?.items?.take?.('hood-glasses');
  if (who?.group?.userData?.dress) who.group.userData.dress.glasses = true;
  let t = 0, picked = false, chimed = false;
  cues?.play?.('chime', { x: 16, y: 0.5, z: -22 }, { loop: false, volume: 0.6 });
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced && t > 0.6 && !picked) { picked = true; who?.call?.(); }
      who?.update?.(dt);
      return t >= (reduced ? 1.4 : 2.4);
    },
    stay: stayWith(ctx, { at: who?.group?.position ?? { x: 16, z: -22 }, actors: [who], lift: 1.6, dist: 3.2, height: 1.5 }),
    dispose() { who?.dispose?.(); },
  };
};
const gateTake = bendEnding({ who: 'boy', item: 'hood-key', kneel: false }, { x: FLAP.x, y: 0.6, z: FLAP.z });
const gateEnding = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx) => {
  const inner = gateTake(ctx), leaf = makeLeaf(ctx);
  let t = 0;
  return {
    stay: inner.stay, // the boy stays by the open gate
    update(/** @type {number} */ dt) { t += dt; if (!ctx.reduced) leaf.set(Math.min(1, Math.max(0, (t - 0.8) / LEAF_SWING))); return inner.update?.(dt); },
    dispose() { inner.dispose?.(); freeProp(leaf.root); },
  };
};

export function registerNeighborhoodActs() {
  registerActor('hood-feeder', makeFeeder);
  registerActor('hood-squirrel', makeSquirrel);
  registerStepFx('hood-mark', hoodMark);
  registerStepFx('hood-toss', toss);
  registerStepFx('hood-eat', hoodEat);
  registerEnding('hood-seed', seedEnding);
  registerActor('hood-dog', makeDog);
  registerActor('hood-ward', makeWard);
  registerStepFx('hood-glasses', hoodGlasses);
  registerStepFx('hood-glasses-mark', hoodGlassesMark);
  registerStepFx('hood-glasses-carry', hoodGlassesCarry);
  registerStepFx('hood-flap', hoodFlap);
  registerStepFx('hood-key', hoodKey);
  registerStepFx('hood-hand', hoodHand);
  registerEnding('hood-glasses', glassesEnding);
  registerEnding('hood-gate', gateEnding);
}
