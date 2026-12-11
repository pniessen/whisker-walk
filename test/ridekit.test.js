// The ride kit (src/world/ridekit.js) on a made-up straight path: the offer, the leap on, the seat, the hop off, the clean-up and the two camera framings.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readSource } from './helpers/readsrc.js';
import { createPathRide, SPECS } from '../src/world/pathride.js';
import { createPathRider, createRideCamera } from '../src/world/ridekit.js';

const PATH = [{ x: 0, z: 0 }, { x: 0, z: 20 }];
const SPEC = { ...SPECS.boat, loop: false };
const END = 20;

function rig(extra = {}) {
  const rider = createPathRider({ ground: () => 0 }, {
    seatId: 'made-up', path: PATH, spec: SPEC, start: createPathRide(PATH, SPEC, 0),
    frame: { camOut: 0.4, camUp: 0.45, camEase: 2.4, lead: 1, floor: 0.7 },
    seat: (r) => ({ x: r.x, z: r.z, y: 0.5, yaw: r.heading + Math.PI, pose: 'requestPet' }),
    canBoard: (r, c) => r.s === 0 && Math.hypot(c.x - r.x, c.z - r.z) < 3,
    idle: (r) => r,
    arrived: (r) => r.s >= END - 1e-6,
    spots: { hop: [{ x: 2, z: 5 }], end: [{ x: 2, z: 20 }] },
    lines: { board: () => 'on', off: () => 'off' },
    ...extra,
  });
  const cat = new THREE.Object3D();
  cat.position.set(1, 0, 0);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, -3);
  const player = { perchY: 0, inputActive: false, inputDirection: () => ({ x: 0, z: 0 }), halt() {} };
  const orig = { jump: () => 'orig', riding: null };
  const session = { perched: null, perchHold: null, leaping: false, fair: orig };
  const tick = () => { const dt = 1 / 30; rider.frame(dt, camera, session); session.fair.update(dt, 0, { cat, player, session }); };
  const press = () => { const line = rider.promptAt(cat.position); rider.interact(); for (let i = 0; i < 60; i++) { tick(); if (!session.leaping) break; } return line; };
  return { rider, cat, camera, player, session, orig, tick, press };
}

describe('the ride kit', () => {
  it('offers, boards, carries her to the end and sets her down there', () => {
    const r = rig();
    r.tick();
    expect(r.press()).toBe('on');
    expect(r.rider.riding).toBe(true);
    expect(r.session.fair.riding).toEqual({ id: 'made-up' });
    expect(r.session.fair.jump()).toBe(false);
    for (let i = 0; i < 900 && r.rider.riding; i++) r.tick();
    for (let i = 0; i < 40 && r.session.leaping; i++) r.tick();
    expect(r.rider.riding).toBe(false);
    expect([r.cat.position.x, r.cat.position.y, r.cat.position.z]).toEqual([2, 0, 20]);
    expect(r.session.perched).toBeNull();
    expect(r.session.fair.setDown()).toEqual({ x: 2, z: 20 });
  });
  it('hops off onto the nearest spot, waiting while the ride says so (the press is kept)', () => {
    let hold = true;
    const said = [];
    const r = rig({ hopWait: () => (hold ? 'wait' : null), say: (l) => said.push(l) });
    r.tick(); r.press();
    for (let i = 0; i < 30; i++) r.tick();
    expect(r.rider.promptAt(r.cat.position)).toBe('wait');
    r.rider.interact();
    expect(said).toEqual(['wait']);
    r.tick();
    expect(r.rider.riding).toBe(true);
    hold = false;
    for (let i = 0; i < 40; i++) r.tick();
    expect(r.rider.riding).toBe(false);
    expect(r.cat.position.x).toBe(2);
  });
  it('a walk that ends mid-ride sets her down at an end spot and puts the fair back', () => {
    const r = rig();
    r.tick(); r.press();
    for (let i = 0; i < 20; i++) r.tick();
    expect(r.session.fair.groundSpot()).toEqual({ x: 2, z: 20 });
    r.rider.dispose();
    expect(r.session.fair).toBe(r.orig);
    expect(r.session.perched).toBeNull();
    expect(r.session.leaping).toBe(false);
    expect([r.cat.position.x, r.cat.position.z]).toEqual([2, 20]);
  });
  it('the camera pulls out from the walk\'s own framing (or takes the ride\'s view) and gives it back', () => {
    for (const view of [null, (eye, look) => { eye.x = 5; eye.y = 1.2; eye.z = -4; look.x = 0; look.y = 0.6; look.z = 4; }]) {
      const cam = createRideCamera({ camOut: 0.5, camUp: 0.5, camEase: 2.4, view }, () => 0);
      const camera = new THREE.PerspectiveCamera();
      const cat = { x: 0, y: 0.5, z: 0 };
      for (let i = 0; i < 200; i++) { camera.position.set(0, 2, -3); cam.follow(1 / 30, camera, cat, cat, 0, 1); }
      expect(cam.w).toBeGreaterThan(0.99);
      if (view) expect(camera.position.distanceTo(new THREE.Vector3(5, 1.2, -4))).toBeLessThan(0.1);
      else expect(camera.position.z).toBeLessThan(-4);
      for (let i = 0; i < 200; i++) { camera.position.set(0, 2, -3); cam.release(1 / 30, camera, cat); }
      expect(cam.w).toBe(0);
    }
  });
  it('draws no random number and reads no clock', () => {
    for (const f of ['ridekit', 'venicegondola', 'venicegondolaplan', 'venicegondolaparts']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});
