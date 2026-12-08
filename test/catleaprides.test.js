import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// The leap onto every place's own ride (src/game/rideleap.js; playtester, 2026-12-07: "the cat teleports into the ride").
// One test per ride kind: the press does not seat her, she goes over in small steps never below the ground, the ride does not
// move until she has landed, she ends seated, and getting off is a jump down the same way.

stubCanvasDocument();

const { createRideLeap } = await import('../src/game/rideleap.js');
const { LEAP_MAX, SLIDE_TIME } = await import('../src/game/leap.js');
const { arcKind } = await import('../src/cat/jumppose.js');
const { climbArc } = await import('../src/climbarc.js');
const { createSledLive } = await import('../src/world/snowvillesledlive.js');
const { createSkisLive } = await import('../src/world/snowvilleskislive.js');
const { createMobileLive } = await import('../src/world/snowvillemobilelive.js');
const { createSledLive: createMoonSled } = await import('../src/world/moonsledlive.js');
const { createCartLive } = await import('../src/world/crystalcartlive.js');
const { createRiverLive } = await import('../src/world/crystalriverlive.js');
const { createRoverLive } = await import('../src/world/moonroverlive.js');
const { createRideLive } = await import('../src/world/reefridelive.js');
const { createSealRide } = await import('../src/world/reefsealride.js');
const { createRide: createPunt } = await import('../src/placestory/docks/punt.js');
const { loadSeat } = await import('../src/coop/seats.js');
await import('../src/world/moonwords.js'); // Dot's prompt lines
const SledPlan = await import('../src/world/snowvillesledplan.js');
const SkiPlan = await import('../src/world/snowvilleskisplan.js');
const MobilePlan = await import('../src/world/snowvillemobileplan.js');
const MoonSledPlan = await import('../src/world/moonsledplan.js');
const CartPlan = await import('../src/world/crystalcartplan.js');
const MoonPlan = await import('../src/world/moonplan.js');
const ReefRidePlan = await import('../src/world/reefrideplan.js');
const { MOORINGS } = await import('../src/placestory/docks/layout.js');

const DT = 1 / 60;
const flat = () => 0;
const ground = { y: flat, flat: false };
const fakePlayer = () => ({ inputActive: false, perchY: 0, floatY: 0, halt() {}, clearFloat() {}, forward: () => ({ x: 0, z: 1 }), inputDirection: () => ({ x: 0, y: 0, z: 0 }) });
const walker = (fair = null) => {
  const cat = new THREE.Group();
  const player = fakePlayer();
  const session = { cat, perched: null, perchHold: null, idleTime: 0, climbT: 0, fair, ground };
  return { cat, player, session };
};

/** Frames until the leap is over, checking the path; answers how many seconds it took. */
function fly(w, frame, where, floor = flat) {
  let n = 0;
  let last = w.cat.position.clone();
  while (w.session.leaping && n++ < 80) {
    frame();
    expect(w.cat.position.y, 'never below the ground').toBeGreaterThanOrEqual(floor(w.cat.position.x, w.cat.position.z) - 1e-9);
    expect(w.cat.position.distanceTo(last), 'no frame is a teleport').toBeLessThan(1.5);
    if (w.session.leaping) { expect(w.session.perched, `${where}: on nothing in the air`).toBeNull(); expect(w.player.perchY).toBeGreaterThanOrEqual(0); }
    last = w.cat.position.clone();
  }
  expect(w.session.leaping, where).toBe(false);
  expect(w.session.leapArc, where).toBeNull();
  expect(n * DT, `${where}: quick`).toBeLessThanOrEqual(LEAP_MAX + 2 * DT);
  return n * DT;
}

/** The whole boarding and getting off of one ride. */
function check({ name, w, frame, press, riding, at, floor = flat }) {
  const from = w.cat.position.clone();
  press('on');
  frame();
  expect(w.session.leaping, `${name}: the press starts a leap`).toBe(true);
  expect(riding(), `${name}: not riding yet`).toBe(false);
  expect(w.session.climbT, `${name}: drawn as a jump`).toBeGreaterThan(0);
  expect(w.cat.position.distanceTo(from), `${name}: not put in the seat by the press`).toBeLessThan(0.7);
  const parked = at();
  let moved = 0;
  fly(w, () => { frame(); if (w.session.leaping) { const p = at(); moved = Math.max(moved, Math.hypot(p.x - parked.x, p.z - parked.z)); } }, name, floor);
  expect(moved, `${name}: the ride waits for the landing`).toBeLessThan(1e-9);
  expect(riding(), `${name}: riding once landed`).toBe(true);
  expect(w.session.perched, `${name}: seated`).toBeTruthy();
  expect(Math.hypot(w.cat.position.x - w.session.perched.x, w.cat.position.z - w.session.perched.z), name).toBeLessThan(0.7);
  for (let i = 0; i < 60; i++) frame();
  expect(riding(), name).toBe(true);
  press('off');
  frame();
  expect(riding(), `${name}: off`).toBe(false);
  expect(w.session.leaping, `${name}: and she jumps down`).toBe(true);
  fly(w, frame, `${name} down`, floor);
  expect(w.session.perched).toBeNull();
  expect(w.player.perchY, `${name}: feet on the ground`).toBe(0);
  expect(w.cat.position.y).toBeCloseTo(floor(w.cat.position.x, w.cat.position.z), 1);
}

const press = (live) => () => { live.promptAt(live.__cat.position); live.interact(); };

describe('every ride is leapt onto', () => {
  const pathRide = (name, make, start, plan = {}) => it(name, () => {
    const scene = new THREE.Scene();
    const w = walker();
    const live = make(scene, w);
    w.cat.position.set(start.x + 1.2, 0, start.z);
    live.__cat = w.cat;
    let t = 0;
    const frame = () => {
      t += DT;
      (live.frame ?? live.update).call(live, DT, t, w.cat.position, null, w.session);
      w.session.fair.update(DT, t, { cat: w.cat, player: w.player, session: w.session });
      w.session.fair.late(DT, t, { cat: w.cat, player: w.player, session: w.session });
    };
    frame();
    check({ name, w, frame, press: press(live), riding: () => live.riding, at: () => ({ x: live.ride?.x ?? live.sim.x, z: live.ride?.z ?? live.sim.z }), ...plan });
    live.dispose();
  });
  const stay = { y: flat, flat: false };
  pathRide('the Snowville sled', (scene, w) => { w.session.ground = stay; return createSledLive({ scene }); }, SledPlan.runPos(0));
  pathRide('the skis', (scene) => createSkisLive({ scene }), SkiPlan.START);
  pathRide('the snowmobile', (scene) => createMobileLive({ scene }), MobilePlan.START);
  pathRide('the Moon sled', (scene) => createMoonSled({ scene, colliders: [], spot: [], clear: () => 0 }), MoonSledPlan.RACK);
  pathRide('the Crystal cart', (scene, w) => createCartLive({ scene, ground, player: w.player }), CartPlan.PLATFORM_SPOTS[0]);
  pathRide('Dot the rover', (scene) => createRoverLive({ scene, ground, colliders: [], tier: { name: 'low' } }), MoonPlan.DOT_PARK);

  it('the Crystal river boat', () => {
    const scene = new THREE.Scene();
    const w = walker();
    const live = createRiverLive({ scene, ground, colliders: [], player: w.player });
    live.install(w.session);
    let t = 0;
    const frame = () => { t += DT; live.update(DT, t, w.cat.position, null, w.session); live.hooks.update(DT, t, { cat: w.cat, player: w.player, session: w.session }); };
    frame();
    w.cat.position.set(live.ride.x + 1.2, 0, live.ride.z);
    for (let i = 0; i < 20000 && !live.promptAt(w.cat.position); i++) { frame(); w.cat.position.set(live.ride.x + 1.2, 0, live.ride.z); }
    live.__cat = w.cat;
    check({ name: 'the river boat', w, frame, press: press(live), riding: () => live.riding, at: () => ({ x: live.ride.x, z: live.ride.z }) });
    live.dispose();
  });

  it("the Reef's mounts", () => {
    const scene = new THREE.Scene();
    const w = walker();
    const live = createRideLive({ THREE, scene, reefY: flat, ground, colliders: [], player: w.player, bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 } });
    live.install(w.session);
    const id = ReefRidePlan.RACK_IDS[0];
    w.cat.position.set(live.sims[id].x + 1.2, 0, live.sims[id].z);
    live.__cat = w.cat;
    let t = 0;
    const frame = () => { t += DT; live.update(DT, t, w.cat.position, null, w.session); w.session.fair.update(DT, t, { cat: w.cat, player: w.player, session: w.session }); };
    check({ name: 'the sea scooter', w, frame, press: press(live), riding: () => live.riding, at: () => ({ x: live.sims[id].x, z: live.sims[id].z }) });
    live.dispose();
  });

  it('the Reef seal: she lands on its back where it has swum to, and the ride clock starts then', () => {
    const seal = { x: 0, y: 2, z: 0, yaw: 0, size: 1 };
    let held = null;
    const ride = { count: 1, near: () => 0, hold: (i, who) => { if (held) return false; held = who; return true; }, release: () => { held = null; return true; }, pose: () => seal, steer() {} };
    const w = walker();
    const live = createSealRide({ ride, reefY: flat, player: w.player });
    live.install(w.session);
    w.cat.position.set(1.5, 0, 0);
    const frame = () => { seal.x += 0.6 * DT; w.session.fair.update(DT, 0, { cat: w.cat, player: w.player, session: w.session }); };
    live.promptAt(w.cat.position); live.interact(); frame();
    expect(live.riding).toBe(false);
    expect(held).toBe('me'); // the seal is hers from the take-off
    fly(w, () => { frame(); if (w.session.leaping) expect(live.state.ridden).toBe(0); }, 'seal');
    expect(live.riding).toBe(true);
    expect(w.cat.position.x).toBeCloseTo(seal.x, 6);
    expect(w.cat.position.y).toBeCloseTo(seal.y + 0.3, 6);
    live.promptAt(w.cat.position); live.interact(); frame();
    expect(w.session.leaping).toBe(true);
    expect(w.cat.position.y).toBeGreaterThan(1); // not dropped to the seabed in one frame
    fly(w, frame, 'seal down');
    expect(w.cat.position.y).toBeCloseTo(0.05, 6);
    expect(held).toBeNull();
    live.dispose();
  });

  it('the punt: nothing to push off until she has landed in it, and a jump back to the steps', () => {
    const w = walker();
    const sounds = [];
    const punt = createPunt({ session: w.session, player: w.player, camera: null, boat: new THREE.Object3D(), ground, hers: () => true, aim: () => null, find() {}, sound: (s) => sounds.push(s) });
    const m = MOORINGS.north;
    w.cat.position.set(m.land.x, 0, m.land.z);
    const frame = () => punt.step(DT);
    punt.action(w.cat.position).run();
    expect(punt.aboard).toBe(false);
    expect(punt.action(w.cat.position)).toBeNull();
    expect(punt.jump()).toBe(true); // a press in the air is swallowed
    fly(w, frame, 'punt');
    expect(punt.aboard).toBe(true);
    expect(w.session.perched).toBeTruthy();
    expect(sounds).toEqual(['creak']);
    punt.jump(); // the paw: hop ashore
    expect(w.session.leaping).toBe(true);
    fly(w, frame, 'punt ashore');
    expect(Math.hypot(w.cat.position.x - m.land.x, w.cat.position.z - m.land.z)).toBeLessThan(1e-6);
    expect(w.player.perchY).toBe(0);
    punt.dispose();
  });

  it("cat two on the back of cat one's ride leaps on and off too", async () => {
    const cat = new THREE.Group(); cat.position.set(0, 0.6, 0);
    const rec = { x: 0, z: 0, y: 0.6 };
    const session = { cat, perched: rec, fair: { riding: { id: 'snow-sled' } }, ground };
    const seat = await loadSeat('snowville', { life: { promptAt: () => null, interact: () => null }, session: () => session });
    const body = new THREE.Group(); body.position.set(2, 0, 0);
    const player = fakePlayer();
    seat.promptAt(body.position); seat.interact();
    expect(seat.carry(DT, body, player)).toBe(true);
    expect(seat.leaping).toBe(true);
    expect(body.position.x).toBeGreaterThan(1.5);
    let n = 0;
    while (seat.leaping && n++ < 60) { seat.carry(DT, body, player); expect(body.position.y).toBeGreaterThanOrEqual(0); }
    expect(body.position.y).toBeCloseTo(0.6, 6);
    seat.promptAt(body.position); seat.interact(); seat.carry(DT, body, player);
    expect(seat.leaping).toBe(true);
    seat.release(body, player); // the walk ends in mid-air
    expect(seat.leaping).toBe(false);
    expect(player.perchY).toBe(0);
  });
});

describe('the adapter itself', () => {
  const begin = (opts, off = false, toAt = { x: 0, y: 1.5, z: 2 }, fromAt = { x: 0, y: 0, z: 0 }) => {
    const leap = createRideLeap({ floor: flat, ...opts });
    const w = walker();
    w.cat.position.set(fromAt.x, fromAt.y, fromAt.z);
    leap.begin(w, { to: () => toAt }, off);
    return { leap, w };
  };

  it('picks the same jump pose as a climb of the same shape, up and down, and faces where she is going (her nose is -z)', () => {
    for (const [a, b] of [[{ x: 0, y: 0, z: 0 }, { x: 0, y: 1.5, z: 0.4 }], [{ x: 0, y: 1.5, z: 0.4 }, { x: 0, y: 0, z: 0 }]]) {
      const { leap, w } = begin({}, false, b, a);
      expect(arcKind(w.session.leapArc)).toBe(arcKind(climbArc(a, b)));
      leap.finish();
    }
    expect(arcKind(climbArc({ x: 0, y: 0, z: 0 }, { x: 0, y: 1.5, z: 0.4 }))).not.toBe(arcKind(climbArc({ x: 0, y: 1.5, z: 0.4 }, { x: 0, y: 0, z: 0 })));
    const { leap, w } = begin({}, false, { x: 0, y: 0.5, z: 2 });
    leap.step(DT);
    const nose = new THREE.Vector3(0, 0, -1).applyEuler(w.cat.rotation);
    expect(nose.z).toBeGreaterThan(0.99);
  });

  it('reduced motion: a quick slide, no pose window', () => {
    const { leap, w } = begin({ reducedMotion: true });
    expect(w.session.climbT).toBe(0);
    let n = 0;
    while (leap.on && n++ < 60) leap.step(DT);
    expect(n * DT).toBeLessThanOrEqual(SLIDE_TIME + 2 * DT);
  });

  it('a walk that ends in mid-air: back where she stood on the way on, down where she was going on the way off', () => {
    const on = begin({});
    on.leap.step(0.1); on.leap.finish();
    expect(on.w.cat.position.toArray()).toEqual([0, 0, 0]);
    expect(on.w.session.leaping).toBe(false);
    const off = begin({}, true, { x: 3, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    off.leap.step(0.1); off.leap.finish();
    expect(off.w.cat.position.toArray()).toEqual([3, 0, 0]);
    expect(off.w.player.perchY).toBe(0);
  });

  it('something else seating her in mid-air wins: the leap lets go', () => {
    let landed = false, aborted = false;
    const leap = createRideLeap({ floor: flat });
    const w = walker();
    leap.begin(w, { to: () => ({ x: 1, y: 1, z: 0 }), land: () => { landed = true; }, abort: () => { aborted = true; } });
    leap.step(DT);
    w.session.perched = { other: true };
    leap.step(DT);
    expect([leap.on, landed, aborted]).toEqual([false, false, true]);
    expect(w.session.perched).toEqual({ other: true });
  });
});
