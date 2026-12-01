// =============================================================================
// PLACE JOBS, THE NEIGHBOURHOOD: ACTORS, A STEP EFFECT AND THE FINISH SCENE. Lazy jobs chunk only. registerNeighborhoodActs() is called once, from neighborhood.js.
// The bird feeder (a small post with two hungry birds, empty at first) and the squirrel with the seed bag are the job's two cast members, built before the glimpse and alive
// to the ending. No text anywhere: the birds cheep and hop, the squirrel looks back, scolds from the top of the billboard and tosses the bag down.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createCritterActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, buildCritter, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp } from './docksprops.js';
import { FEEDER, FEEDER_COLLIDER, SQUIRREL_START } from './neighborhooddata.js';

const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const BIRD_SCALE = 2.7; // a garden bird is a hand span: this one is about 50 cm so it reads from the spawn
const SQUIRREL_SCALE = 4;
const TRAY_Y = 1.48;
const FLOOR = 0; // the feeder group's own ground level (the group is placed on the ground)
const BAG_LIFT = 0.17; // the bag in the squirrel's arms, in the squirrel group's own frame

function solid(parts, name) {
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
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  return g;
};

// =============================================================================================================
// the feeder with its birds. Hungry: one bird pecks the empty tray, one hops about on the grass at the foot of the post; call() makes them hop and cheep.
// fill() puts the seed in the tray (the third bird, hidden until now, lands on it) and flock(cat) sends the other two down to peck around the cat.
// =============================================================================
function makeFeeder(actorCtx, opts, k) {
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
  if (collider) list.push(collider);
  const st = birds.map((b, i) => ({ b, hop: 0, dur: 0.3, hopFrom: /** @type {{ x: number, z: number } | null} */ (null), hopTo: /** @type {{ x: number, z: number } | null} */ (null), wait: 0.5 + i * 0.6, spot: /** @type {{ x: number, z: number } | null} */ (null), landed: false, flight: /** @type {{ t: number, from: { x: number, y: number, z: number }, to: { x: number, y: number, z: number } } | null} */ (null) }));
  let time = 0, flockOn = false, gone = false;
  const cheep = () => k?.cues?.play?.('squeak', { x: at.x, y: 1.5, z: at.z }, { loop: false, volume: 0.8 });
  const hopTo = (s, to, dur = 0.32) => { s.hopFrom = { x: s.b.position.x, z: s.b.position.z }; s.hopTo = to; s.hop = dur; s.dur = dur; };
  const api = {
    group, voice: 'squeak', birds,
    call() { cheep(); st.forEach((s, i) => { if (s.b.visible && !flockOn) s.wait = i * 0.15; }); },
    act(a) { if (a === 'hop' || a === 'call') api.call(); },
    lookAt() {}, faceTo() {}, walkTo() {}, sit() {},
    fill() { seeds.visible = true; st[2].b.visible = true; st[2].b.position.set(5, TRAY_Y + 3.2, 3.5); st[2].flight = { t: 0, from: { x: 5, y: TRAY_Y + 3.2, z: 3.5 }, to: { x: -0.2, y: TRAY_Y, z: -0.1 } }; if (reduced) { st[2].b.position.set(-0.2, TRAY_Y, -0.1); st[2].flight = null; } },
    // the two hungry birds hop down to a ring round the cat and peck; `cat` = her position
    flock(cat) {
      flockOn = true;
      const spots = [{ x: cat.x - at.x + 0.9, z: cat.z - at.z - 0.5 }, { x: cat.x - at.x - 0.8, z: cat.z - at.z + 0.7 }];
      for (const [i, sp] of spots.entries()) {
        const s = st[i];
        s.spot = sp; s.landed = true; s.wait = 0.5 + 0.3 * i;
        if (reduced) { s.b.position.set(sp.x, FLOOR, sp.z); s.hop = 0; } else hopTo(s, sp, 0.7);
      }
    },
    update(dt) {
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
          b.rotation.y = yawTo(s.hopFrom, s.hopTo);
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
function makeSquirrel(actorCtx, opts, k) {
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
  base.toss = (to, done) => {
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

// 'hood-toss' (step 4): the squirrel throws the bag down to where it lies; the real item stays out of sight until the thrown one lands.
const toss = {
  enter(k, step, h) { return { k, step, h, started: false }; },
  update(f) {
    if (f.started) return;
    f.started = true;
    const sq = f.h.actors.get('squirrel');
    const it = f.k.session?.carry?.items?.list?.find?.((i) => i.id === f.step.item);
    if (!sq?.toss) return;
    if (it?.mesh) it.mesh.visible = false;
    sq.toss(f.step.itemAt, () => { if (it?.mesh && (it.onGround || it.holder)) it.mesh.visible = true; });
  },
  exit() {},
};

// =============================================================================================================
// the finish: the seed is in the feeder, the third bird lands on it, the other two hop down and peck round the cat
// =============================================================================
function seedEnding(ctx) {
  const { reduced, session, cues } = ctx;
  const feeder = ctx.cast?.adopt?.('feeder') ?? makeFeeder(ctx.actorCtx, {}, { reduced, session, cues });
  const cat = session.cat.position;
  session.carry?.items?.take?.('hood-seedbag'); // the bag was emptied into the feeder
  feeder.fill();
  feeder.flock(cat);
  const at = { x: FEEDER.x, y: 1.5, z: FEEDER.z };
  let t = 0, sang = 0;
  cues?.play?.('chime', at, { loop: false, volume: 0.7 });
  return {
    update(dt) {
      t += dt;
      feeder.update(dt);
      if (!reduced && t > 0.5 * (sang + 1) && sang < 3) { sang += 1; cues?.play?.('squeak', at, { loop: false, volume: 0.8 }); }
      return t >= 2.4;
    },
    dispose() { feeder.dispose(); },
  };
}

export function registerNeighborhoodActs() {
  registerActor('hood-feeder', makeFeeder);
  registerActor('hood-squirrel', makeSquirrel);
  registerStepFx('hood-toss', toss);
  registerEnding('hood-seed', seedEnding);
}
