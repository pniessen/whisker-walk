// The skateboard on a walk (src/skate/boardlive.js) over the real built Neighborhood, with a stand-in session, cat, player and camera: the prompts, getting on and off,
// everything that sets her down, and "she can always get off" over every reachable cell of the rideable ground. The switch (src/skateflag.js) is checked here too.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';
import { canvasStub } from './helpers/growriver.js';
import { floodFrom } from './helpers/flood.js';

vi.stubGlobal('document', canvasStub);
const { build } = await import('../src/world/neighborhood.js');
const { isWalkableAt } = await import('../src/player.js');
const { createBoardLive } = await import('../src/skate/boardlive.js');
const { DECK_TOP } = await import('../src/skate/boardmesh.js');
const { SKATE_LINES } = await import('../src/skate/words.js');
const { setSkate, skateOn, withSkate } = await import('../src/skateflag.js');
const { bus } = await import('../src/events.js');
const { walkFacts } = await import('../src/game/tips.js');
const { avatarSlopeTilt } = await import('../src/game/avatar.js');

const scene = new THREE.Scene();
const area = build(scene);
const walkable = (x, z) => isWalkableAt(area, x, z);
const spawnFlood = floodFrom(area, area.spawn, walkable);
const onFoot = (p) => walkable(p.x, p.z) && spawnFlood.reachesWithin(p.x, p.z, 0.8);
let live = null;

function rig({ people = [] } = {}) {
  const cat = new THREE.Object3D();
  const camera = new THREE.PerspectiveCamera();
  const player = { perchY: 0, pace: 3.5, inputActive: false, dir: { x: 0, z: 0 }, inputDirection() { return this.dir; }, halt() {} };
  const orig = { update() {}, jump: () => 'origjump', pawKind: () => 'origpaw', canBoard: () => true, groundSpot: () => ({ x: 1, z: 2 }), riding: null };
  const session = { cat, perched: null, perchHold: null, idleTime: 5, fair: orig, critters: { bumps: people } };
  live = createBoardLive(session, { scene, areaData: area, areaId: 'neighborhood', player, reducedMotion: false });
  live.install();
  live.setCamera(camera);
  const tick = (dt = 1 / 30) => { camera.position.set(cat.position.x, cat.position.y + 2, cat.position.z - 4); session.fair.update(dt, 0, { cat, player, session }); };
  const settle = () => { for (let i = 0; i < 90 && session.leaping; i++) tick(); expect(!!session.leaping).toBe(false); };
  const spot = live.boards[0];
  cat.position.set(spot.x, 0, spot.z - 1);
  cat.rotation.y = Math.PI; // facing +z
  const hopOn = () => { expect(live.promptAt(cat.position)).toBe(SKATE_LINES['skate.on']); live.interact(); settle(); expect(live.riding).toBe(true); };
  const push = (x, z) => { player.inputActive = true; player.dir = { x, z }; };
  return { cat, camera, player, session, orig, tick, settle, hopOn, push, spot };
}
const offAndFree = (r) => {
  expect(live.riding).toBe(false);
  expect(r.session.perched).toBe(null);
  expect(r.session.fair.riding).toBeFalsy();
  expect(r.session.fair.hopOff).toBeFalsy();
  expect(r.player.perchY).toBe(0);
  expect(onFoot(r.cat.position), JSON.stringify(r.cat.position)).toBe(true);
};

beforeEach(() => { live?.dispose(); live = null; });

describe('on and off', () => {
  it('offers the board near it only, and "Hop off" while riding', () => {
    const r = rig();
    expect(live.promptAt({ x: 0, z: 45 })).toBe(null);
    r.hopOn();
    expect(r.session.fair.riding).toEqual({ id: 'skate' });
    expect(r.session.fair.hopOff.line).toBe('Hop off');
    expect(live.promptAt(r.cat.position)).toBe('Hop off');
    expect(r.session.perched.pose).toBe('follow');
    expect(typeof r.cat.userData.rideDo).toBe('function');
    expect(r.cat.position.y).toBeCloseTo(DECK_TOP, 5);
    expect(r.session.perched).toBeTruthy();
    expect(r.session.fair.jump()).toBe(true);
    expect(r.session.fair.pawKind()).toBe('none');
    // no "press Space again to hop down" (or "jump") hint while she skates
    const facts = walkFacts({ ...r.session, areaData: area }, { player: { ...r.player, forward: () => new THREE.Vector3(0, 0, 1) }, state: { clanPick: null } });
    expect([facts.perched, facts.canJump]).toEqual([false, false]);
  });
  it('rides faster than she runs, the camera goes along, and the action button gets her off beside the board, which stays there', () => {
    const r = rig();
    r.hopOn();
    r.push(0, 1);
    const z0 = r.cat.position.z;
    for (let i = 0; i < 60; i++) r.tick();
    expect(r.cat.position.z - z0).toBeGreaterThan(3.5 * 1.5);
    expect(live.state.v).toBeGreaterThan(5);
    expect(r.camera.position.z).toBeLessThan(r.cat.position.z - 4.5); // a little further back than the walk's
    expect(r.camera.position.z).toBeGreaterThan(r.cat.position.z - 6);
    r.player.inputActive = false;
    live.promptAt(r.cat.position);
    live.interact();
    const left = { x: r.spot.x, z: r.spot.z };
    r.settle();
    offAndFree(r);
    expect(Math.hypot(r.cat.position.x - left.x, r.cat.position.z - left.z)).toBeLessThan(1.5);
    expect(left.z).toBeGreaterThan(z0 + 3);
    expect(live.promptAt(r.cat.position)).toBe(SKATE_LINES['skate.on']); // it waits where she left it
  });
  it('she and the deck lean into a carve together, and the lean and the pose go when she gets off', () => {
    const r = rig();
    r.hopOn();
    r.push(0, 1);
    for (let i = 0; i < 20; i++) r.tick();
    r.push(0.35, 0.94);
    for (let i = 0; i < 6; i++) r.tick();
    const deck = scene.children.at(-2).children[0].rotation.z;
    expect(Math.abs(live.state.lean)).toBeGreaterThan(0.1);
    expect(r.session.rideTilt.roll).toBeCloseTo(-deck, 6);
    expect(avatarSlopeTilt(null, r.cat, r.player, r.session, 1 / 30)).toBe(r.session.rideTilt); // what the walk leans her by
    expect(r.cat.rotation.z).toBeCloseTo(0.14 * live.state.lean, 6);
    // the deck rolls about the ground under it: the point DECK_TOP up that axis is where she stands
    expect(Math.hypot(r.cat.position.x - live.state.x, r.cat.position.z - live.state.z)).toBeCloseTo(DECK_TOP * Math.sin(Math.abs(deck)), 6);
    live.promptAt(r.cat.position);
    live.interact();
    expect(r.cat.userData.rideDo).toBeUndefined();
    expect(r.session.rideTilt).toBe(null);
  });
  it('at the grass she steps off on the hard side, the board stays at the edge, and the line is said once', () => {
    const said = [];
    const off = bus.on('discovery', (e) => { if (e.key === 'skate-edge') said.push(e.label); });
    const r = rig();
    for (const way of [1, -1]) {
      r.cat.position.set(r.spot.x, 0, r.spot.z + 1);
      r.hopOn();
      r.push(way, 0);
      for (let i = 0; i < 200 && live.riding; i++) r.tick();
      r.player.inputActive = false;
      r.settle();
      offAndFree(r);
      expect(live.world.rideable(r.spot.x, r.spot.z)).toBe(true);
      expect(live.world.rideable(r.cat.position.x, r.cat.position.z)).toBe(true);
    }
    expect(said).toEqual([SKATE_LINES['skate.edge']]);
    off?.();
  });
  it('a person in the way at speed is a wobble and a soft step-off; she is not inside them', () => {
    const person = { x: 3, z: -2, r: 0.4 };
    const r = rig({ people: [person] });
    r.hopOn();
    r.push(0, 1);
    const modes = new Set();
    for (let i = 0; i < 200 && live.riding; i++) { r.tick(); if (live.state) modes.add(live.state.mode); }
    r.player.inputActive = false;
    r.settle();
    offAndFree(r);
    expect(modes.has('wobble')).toBe(true);
    expect(Math.hypot(r.cat.position.x - person.x, r.cat.position.z - person.z)).toBeGreaterThan(0.7);
  });
  it.each(['fight', 'chasing', 'walkingOn'])('%s sets her down at once on a free spot', (key) => {
    const r = rig();
    r.hopOn();
    r.session[key] = {};
    r.tick();
    expect(!!r.session.leaping).toBe(false);
    offAndFree(r);
  });
  it('a scare sets her down too', () => {
    const r = rig();
    r.hopOn();
    r.session.freezeTime = 1;
    r.tick();
    offAndFree(r);
  });
  it('something else moving her takes her off the board without dragging her back', () => {
    const r = rig();
    r.hopOn();
    r.cat.position.set(20, 0, 20);
    r.tick();
    expect(live.riding).toBe(false);
    expect(r.session.perched).toBe(null);
    expect(r.player.perchY).toBe(0);
    expect(r.cat.position.x).toBe(20);
  });
  it('a walk that ends mid-ride or mid-leap sets her down, gives the fair back and takes the boards away', () => {
    for (const when of ['riding', 'leaping on', 'leaping off']) {
      const r = rig();
      if (when === 'leaping on') { live.promptAt(r.cat.position); live.interact(); r.tick(); } else {
        r.hopOn();
        r.push(0, 1);
        for (let i = 0; i < 20; i++) r.tick();
        const save = r.session.fair.groundSpot();
        expect(onFoot(save)).toBe(true);
        if (when === 'leaping off') { live.promptAt(r.cat.position); live.interact(); r.tick(); }
      }
      const before = scene.children.length;
      live.dispose();
      live = null;
      expect(r.session.fair, when).toBe(r.orig);
      expect(r.session.perched).toBe(null);
      expect(!!r.session.leaping).toBe(false);
      expect(r.player.perchY).toBe(0);
      expect(onFoot(r.cat.position), when).toBe(true);
      expect(scene.children.length).toBe(before - 2);
    }
  });
  it('she can always get off: every reachable cell of the rideable ground has a free spot to stand on', () => {
    rig();
    const ride = floodFrom(area, { x: 0, z: 0 }, (x, z) => walkable(x, z) && live.world.rideable(x, z));
    let cells = 0;
    const bad = [];
    for (let x = -55; x <= 55; x += 0.5) {
      for (let z = -55; z <= 55; z += 0.5) {
        if (!ride.reaches(x, z)) continue;
        cells++;
        for (const heading of [0, Math.PI / 2]) {
          const p = live.offSpot({ x, z, heading });
          if (!walkable(p.x, p.z) || !spawnFlood.reachesWithin(p.x, p.z, 0.8) || Math.hypot(p.x - x, p.z - z) > 2) bad.push([x, z, p]);
        }
      }
    }
    expect(cells).toBeGreaterThan(2000);
    expect(bad).toEqual([]);
  });
  it('she can get off at any speed, anywhere along a wild ride', () => {
    for (let k = 1; k < 40; k += 3) {
      const r = rig();
      r.hopOn();
      for (let i = 0; i < k * 5 && live.riding; i++) { r.push(Math.sin(i / 11), Math.cos(i / 17)); r.tick(0.1); }
      r.player.inputActive = false;
      if (live.riding) { live.promptAt(r.cat.position); live.interact(); }
      r.settle();
      offAndFree(r);
      live.dispose();
      live = null;
    }
  });
});

describe('the switch', () => {
  const life = { update() {}, dispose() {} };
  it('off by default: the place\'s life is untouched', () => {
    setSkate(null);
    expect(skateOn()).toBe(false);
    expect(withSkate(life, { areaId: 'neighborhood', areaData: area, scene, player: {} })).toBe(life);
    expect(area.life({ scene: new THREE.Scene(), player: {} }).promptAt).toBeUndefined();
  });
  it('on: the Neighborhood\'s life offers the board once its lazy file has come, and takes it away at the end', async () => {
    setSkate(true);
    const cat = new THREE.Object3D();
    const player = { perchY: 0, pace: 3.5, inputActive: false, inputDirection: () => ({ x: 0, z: 0 }), halt() {} };
    const session = { cat, fair: {} };
    const place = area.life({ scene, player });
    await place.skateReady;
    const before = scene.children.length;
    place.update(0.016, 0, cat.position, new THREE.PerspectiveCamera(), session);
    expect(scene.children.length).toBeGreaterThanOrEqual(before + 2);
    cat.position.set(3, 0, -11);
    expect(place.promptAt(cat.position)).toBe('Hop on the skateboard');
    place.dispose();
    expect(session.fair).toEqual({});
    setSkate(null);
  });
});
