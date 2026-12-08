import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// The leap (src/game/leap.js) and the Fairground's boarding that uses it (playtester, 2026-12-07: "the cat teleports into the
// ride"). The helper: its arc, a moving target, the ground, the duration, reduced motion. The rides: every one takes her in
// along an arc, lands her in the seat (a coaster car sends the train off only then), and gets her off to a clear spot.

stubCanvasDocument();

const { createLeap, leapDuration, LEAP_MIN, LEAP_MAX, SLIDE_TIME } = await import('../src/game/leap.js');
const { build, BOAT_AT } = await import('../src/world/fair.js');
const { createFairLive } = await import('../src/fairlive.js');
const { propsFor, frameColliders } = await import('../src/propsets.js');
const { isWalkableAt, CAT_RADIUS } = await import('../src/player.js');
const { stickTakesOff } = await import('../src/climbing.js');
const { NO_TRAVERSAL } = await import('../src/traversallive.js');
const { RIDE } = await import('../src/fairsim.js');

const DT = 1 / 60;
const flat0 = () => 0;
const run = (L, dt, to, floor = flat0) => { const out = { x: 0, y: 0, z: 0 }; const pts = []; let n = 0; let done = false; while (!done && n++ < 200) { done = L.step(dt, to(n * dt), floor, out); pts.push({ ...out }); } return pts; };

describe('the leap helper', () => {
  it('starts where she stands, ends exactly on the target, and goes over the straight line between', () => {
    const L = createLeap();
    const j = L.start({ x: 0, y: 0, z: 0 }, { x: 1.2, y: 0.6, z: 0.5 });
    expect(j.dy).toBeCloseTo(0.6, 9);
    const pts = run(L, DT, () => ({ x: 1.2, y: 0.6, z: 0.5 }));
    const last = pts.at(-1);
    expect(last).toEqual({ x: 1.2, y: 0.6, z: 0.5 });
    expect(L.state.on).toBe(false);
    // an arc: above the straight line in the middle, and no pre-crouch (never below the start on the way up)
    const mid = pts[Math.floor(pts.length / 2)];
    const k = pts.length / 2 / pts.length;
    expect(mid.y).toBeGreaterThan(0.6 * k + 0.05);
    for (const p of pts) expect(p.y).toBeGreaterThanOrEqual(-1e-9);
    // it rises toward the target and does not go back
    for (let i = 1; i < pts.length; i++) expect(Math.hypot(pts[i].x, pts[i].z)).toBeGreaterThanOrEqual(Math.hypot(pts[i - 1].x, pts[i - 1].z) - 1e-9);
  });

  it('lands on a MOVING target, wherever it has got to', () => {
    const L = createLeap();
    const at = (t) => ({ x: 2 + 1.5 * t, y: 1 + Math.sin(t * 5) * 0.4, z: -1 + 0.6 * t }); // a gondola on the rim
    L.start({ x: 0, y: 0, z: 0 }, at(0));
    const dur = L.state.dur;
    const pts = run(L, DT, at);
    const T = pts.length * DT;
    expect(T).toBeGreaterThanOrEqual(dur - 1e-9);
    expect(T).toBeLessThanOrEqual(dur + DT + 1e-9);
    const end = at(T);
    expect(pts.at(-1)).toEqual({ x: end.x, y: end.y, z: end.z });
  });

  it('never goes below the ground, even toward a target that sits on it', () => {
    const slope = (x) => 0.3 * x; // a hill
    const L = createLeap();
    L.start({ x: 0, y: 0, z: 0 }, { x: 4, y: slope(4), z: 0 });
    const out = { x: 0, y: 0, z: 0 };
    let n = 0;
    while (L.state.on && n++ < 200) { L.step(DT, { x: 4, y: slope(4), z: 0 }, slope, out); expect(out.y).toBeGreaterThanOrEqual(slope(out.x) - 1e-9); }
    // and down off a seat to the ground beside it
    L.start({ x: 0, y: 2, z: 0 }, { x: 1.5, y: 0, z: 0 });
    n = 0;
    while (L.state.on && n++ < 200) { L.step(DT, { x: 1.5, y: 0, z: 0 }, flat0, out); expect(out.y).toBeGreaterThanOrEqual(0); }
  });

  it('takes 0.3 to 0.5 s, a little longer for a longer or higher leap', () => {
    for (const [reach, rise] of [[0, 0], [0.4, 0.2], [1, 0.5], [2, 1], [5, 3], [9, -4]]) {
      const d = leapDuration(reach, rise);
      expect(d).toBeGreaterThanOrEqual(LEAP_MIN);
      expect(d).toBeLessThanOrEqual(LEAP_MAX);
    }
    expect(leapDuration(2, 1)).toBeGreaterThan(leapDuration(0.4, 0.2));
  });

  it('is a quick slide under reduced motion: no arc, no lift, 0.15 s', () => {
    const L = createLeap();
    L.start({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, true);
    expect(L.state.dur).toBe(SLIDE_TIME);
    const pts = run(L, DT, () => ({ x: 1, y: 1, z: 0 }));
    for (const p of pts) expect(p.y).toBeLessThanOrEqual(1 + 1e-9); // never over the target
    for (const p of pts) expect(p.y).toBeCloseTo(p.x, 6); // along the straight line
  });
});

describe('the Fairground: every ride is leapt onto and off', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  for (const f of propsFor('fair').flaps) for (const c of frameColliders(f)) area.colliders.push({ ...c });
  scene.updateMatrixWorld(true);
  const clock = { T: 0 };
  const live = createFairLive(scene, area, { now: () => clock.T });
  const sim = live.sim;
  const walkAt = (at, T, reduced = false) => {
    live.dispose();
    clock.T = T;
    const cat = new THREE.Group();
    cat.position.set(at.x, at.y ?? 0, at.z);
    const push = new THREE.Vector3();
    const player = { perchY: at.y ?? 0, inputActive: false, halt() {}, setViewYaw() {}, inputDirection() { return push.clone(); } };
    const session = { perched: at.perch ?? null, cat, areaData: area, ground: area.ground, traversal: NO_TRAVERSAL, fair: live, reducedMotion: reduced, climbT: 0 };
    const ctx = { cat, player, session };
    const trail = [];
    const frame = () => {
      clock.T += DT;
      live.update(DT, clock.T, ctx);
      if (stickTakesOff(session, player.inputActive)) { session.perched = null; player.perchY = 0; }
      live.late(DT, clock.T, ctx);
      trail.push({ x: cat.position.x, y: cat.position.y, z: cat.position.z, perched: !!session.perched, leaping: live.leaping });
    };
    return { cat, player, session, ctx, frame, trail, push };
  };
  const ground = (x, z) => ({ x, y: 0, z });
  const ring = (cx, cz, r, a) => ground(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
  const plat = sim.coaster.platform;
  // where each ride is boarded from: the ground by the platform and the cups, the wheel's deck, the coaster's platform, the boat's gate, the gallery
  const rides = [
    ['merry-go-round', { ...ring(sim.mgr.cx, sim.mgr.cz, sim.mgr.baseR + CAT_RADIUS + 0.3, 0.7) }, 'deck'],
    ['teacups', { ...ring(sim.cups.cx, sim.cups.cz, sim.cups.baseR + CAT_RADIUS + 0.3, 1.1) }, null],
    ['big wheel', { ...sim.wheel.step, perch: sim.wheel.step }, 'gondola'],
    ['coaster', { ...plat, perch: plat }, 'car'],
    ['boat', { x: BOAT_AT.x - 3.4, y: 0, z: BOAT_AT.z }, null],
  ];

  for (const [name, at, kind] of rides) {
    it(`${name}: she leaps in (in the air, over the ground), lands in the seat, and the whole press is under half a second`, () => {
      let boarded = 0;
      for (const T of [4000.3, 4011.9, 4037.1, 4090.2, RIDE.COASTER_LAP * 330 + 0.5]) {
        const w = walkAt(at, T);
        w.frame();
        if (!live.jump(w.ctx)) continue;
        if (!live.leaping) continue; // a press that only waits (the train is away)
        boarded++;
        expect(w.session.perched).toBeNull(); // not on anything yet
        expect(live.riding).toBeNull();
        const t0 = w.trail.length;
        while (live.leaping && w.trail.length - t0 < 60) w.frame();
        const secs = (w.trail.length - t0) * DT;
        expect(secs, 'leap length').toBeLessThanOrEqual(LEAP_MAX + DT);
        expect(live.leaping).toBe(false);
        expect(live.riding).not.toBeNull();
        expect(w.session.perched).toBe(live.riding);
        if (kind) expect(live.riding.seatKind).toBe(kind);
        // she did not appear in the seat: every frame on the way was a small step, and none below the ground
        const path = w.trail.slice(t0 - 1);
        for (const p of path) expect(p.y).toBeGreaterThanOrEqual(-1e-9);
        const first = path[0], mid = path[Math.floor(path.length / 2)];
        expect(Math.hypot(mid.x - first.x, mid.z - first.z) + Math.abs(mid.y - first.y)).toBeGreaterThan(0);
        for (let i = 1; i < path.length; i++) expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) + Math.abs(path[i].y - path[i - 1].y)).toBeLessThan(1.5);
        // the seat's own place, exactly
        expect(w.cat.position.x).toBeCloseTo(live.riding.x, 6);
        expect(w.cat.position.z).toBeCloseTo(live.riding.z, 6);
        expect(w.cat.position.y).toBeCloseTo(live.riding.y, 6);
        // and she is carried from here
        for (let i = 0; i < 30; i++) w.frame();
        expect(w.session.perched).toBe(live.riding);
        expect(w.cat.position.x).toBeCloseTo(live.riding.x, 6);
      }
      expect(boarded).toBeGreaterThan(0);
    });
  }

  it('the coaster train leaves only after she has landed in the car', () => {
    const w = walkAt({ ...plat, perch: plat }, RIDE.COASTER_LAP * 330 + 0.5);
    w.frame();
    expect(live.jump(w.ctx)).toBe(true);
    expect(live.leaping).toBe(true);
    const before = sim.coaster.speed;
    let n = 0;
    while (live.leaping && n++ < 60) w.frame();
    expect(live.riding.seatKind).toBe('car');
    for (let i = 0; i < 30 * 3; i++) w.frame();
    expect(sim.coaster.speed).toBeGreaterThan(before); // it went, with her in it
  });

  it('the helter-skelter: a leap from the gallery onto the chute, then the slide starts', () => {
    const top = sim.slide.top;
    const w = walkAt({ ...top, perch: top }, 12000);
    w.frame();
    expect(live.jump(w.ctx)).toBe(true);
    expect(live.leaping).toBe(true);
    expect(sim.slide.t0).toBeNull(); // not yet
    let n = 0;
    while (live.leaping && n++ < 60) w.frame();
    expect(sim.slide.t0).not.toBeNull();
    expect(live.riding).toBe(sim.slide.chute);
  });

  it('getting off: a hop down to clear, walkable ground, drawn as a jump (the pose window is given), never below the ground', () => {
    const at = ring(sim.mgr.cx, sim.mgr.cz, sim.mgr.baseR + CAT_RADIUS + 0.3, 0.7);
    const w = walkAt(at, 4000.3);
    w.frame();
    expect(live.jump(w.ctx)).toBe(true);
    while (live.leaping) w.frame();
    expect(live.riding).not.toBeNull();
    w.push.set(Math.cos(0.7), 0, Math.sin(0.7)); w.player.inputActive = true; // the push that takes her off
    w.session.perchHold = null;
    w.frame(); w.frame();
    expect(live.hopping).toBe(true);
    expect(w.session.climbT).toBeGreaterThan(0);
    expect(w.session.leapArc).not.toBeNull();
    w.player.inputActive = false;
    let n = 0;
    while (live.hopping && n++ < 80) { w.frame(); expect(w.cat.position.y).toBeGreaterThanOrEqual(-1e-9); }
    expect(live.hopping).toBe(false);
    expect(isWalkableAt(area, w.cat.position.x, w.cat.position.z)).toBe(true);
  });

  it('reduced motion: a quick slide into the seat, no pose window, no lift over the line', () => {
    const rl = createFairLive(scene, area, { now: () => clock.T, reducedMotion: true });
    const at = ring(rl.sim.mgr.cx, rl.sim.mgr.cz, rl.sim.mgr.baseR + CAT_RADIUS + 0.3, 0.7);
    const cat = new THREE.Group();
    cat.position.set(at.x, 0, at.z);
    const player = { perchY: 0, inputActive: false, halt() {}, setViewYaw() {}, inputDirection() { return new THREE.Vector3(); } };
    const session = { perched: null, cat, areaData: area, ground: area.ground, traversal: NO_TRAVERSAL, fair: rl, reducedMotion: true, climbT: 0 };
    const ctx = { cat, player, session };
    clock.T = 4000.3;
    rl.update(DT, clock.T, ctx);
    expect(rl.jump(ctx)).toBe(true);
    expect(rl.leaping).toBe(true);
    expect(session.climbT).toBe(0); // no jump poses
    let n = 0;
    while (rl.leaping && n++ < 60) { clock.T += DT; rl.update(DT, clock.T, ctx); rl.late(DT, clock.T, ctx); }
    expect(n * DT).toBeLessThanOrEqual(SLIDE_TIME + 2 * DT);
    expect(session.perched).toBe(rl.riding);
    rl.dispose();
  });
});
