// Race (job sets B3.1; spec 4.1): the flag, touching it, the hoops, the pay, walking off, and the repeat.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ measureText: 10 });

const { createRaceErrand, TOUCH_R, LEASH, REST_S } = await import('../src/errands/race.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { memStorage } = await import('./helpers/walkharness.js');

const COURSE = [{ x: 10, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 10 }, { x: 10, z: 10 }, { x: 0, z: 10 }];
const SPOT = { x: 0, z: 0 };

function rig(extra = {}) {
  const scene = new THREE.Scene();
  let abandoned = 0;
  const race = createRaceErrand({ scene, spot: SPOT, course: COURSE, ground: FLAT_GROUND, onAbandon: () => { abandoned++; }, ...extra });
  const cat = { x: 30, z: 30 };
  const step = (x, z, dt = 0.1) => { cat.x = x; cat.z = z; race.update(dt, cat); };
  const hoops = () => race.group.children.filter((c) => c.userData.raceRing);
  const run = () => { step(0, 0); for (const p of COURSE) step(p.x, p.z, 1); };
  return { scene, race, step, hoops, run, abandoned: () => abandoned };
}

describe('the flag', () => {
  it('stands on the pad at the spot with no hoops out and no prompt', () => {
    const r = rig();
    expect(r.race.pad.x).toBeCloseTo(0);
    expect(r.race.pad.z).toBeCloseTo(0);
    expect(r.hoops().every((h) => !h.visible)).toBe(true);
    const flag = r.race.group.getObjectByName('racePennant');
    expect(flag.visible).toBe(true);
    expect(Math.hypot(flag.position.x, flag.position.z)).toBeLessThan(0.01);
    expect(flag.position.y).toBe(0);
    expect(r.race.promptAt(SPOT)).toBeNull();
  });
  it('does not start by itself; touching it starts the race', () => {
    const r = rig();
    r.step(TOUCH_R + 0.5, 0);
    expect(r.race.state).toBe('idle');
    r.step(TOUCH_R - 0.3, 0);
    expect(r.race.state).toBe('running');
    expect(r.hoops().every((h) => h.visible)).toBe(true);
  });
  it('does not start while a place job runs', () => {
    const r = rig({ blocked: () => true });
    r.step(0, 0);
    expect(r.race.state).toBe('idle');
  });
  it('the clock waits while she is held (a job\'s glimpse)', () => {
    let held = false;
    const r = rig({ held: () => held });
    r.step(0, 0);
    held = true;
    r.step(1, 0, 3);
    expect(r.race.timeMs).toBe(0);
  });
});

describe('running it', () => {
  it('hoops hidden by a job step put the race down, and it does not start while they are hidden', () => {
    const r = rig();
    r.step(0, 0);
    r.race.group.visible = false;
    r.step(2, 0);
    expect(r.race.state).toBe('idle');
    expect(r.abandoned()).toBe(1);
    r.step(5, 0);
    r.step(0, 0);
    expect(r.race.state).toBe('idle');
    r.race.group.visible = true;
    r.step(0, 0);
    expect(r.race.state).toBe('running');
  });
  it('through the five hoops in order: done, then the flag is back and can be touched again once she has left it', () => {
    const r = rig();
    r.run();
    expect(r.race.state).toBe('done');
    expect(r.race.timeMs).toBeGreaterThan(0);
    r.step(0, 10, REST_S + 0.1);
    expect(r.race.state).toBe('idle');
    expect(r.hoops().every((h) => !h.visible)).toBe(true);
    r.step(0, 10);
    r.step(0, 0);
    expect(r.race.state).toBe('running');
    expect(r.race.currentRing).toBe(1);
    expect(r.race.timeMs).toBe(0);
  });
  it('walking off ends it with nothing lost, and it is not restarted under her feet', () => {
    const r = rig();
    r.step(0, 0);
    r.step(2, 0);
    r.step(10 - (10 + LEASH + 2), 0);
    expect(r.race.state).toBe('idle');
    expect(r.abandoned()).toBe(1);
    expect(r.hoops().every((h) => !h.visible)).toBe(true);
  });
  it('wandering a little is not walking off', () => {
    const r = rig();
    r.step(0, 0);
    r.step(-10, 5);
    expect(r.race.state).toBe('running');
  });
  it('pays 15 once and tells the caller to count the feat once a walk; a repeat pays 3 and counts nothing', () => {
    const progression = createProgression(memStorage());
    const log = createDiscoveryLog(progression);
    const r = rig();
    expect(r.race.pay(log)).toBe(15);
    expect(progression.state.points).toBe(15);
    expect(r.race.pay(log)).toBe(0);
    expect(progression.state.points).toBe(18);
  });
  it('main.js pays through it, keeps the best time, and counts feats.race only when it paid', () => {
    const src = readSource('src/boot/walkframe.js'); // the frame moved out of init() in main.js (review F)
    expect(src).toContain("const racePaid = session.race.pay?.(log) ?? log.awardOnce('goal', 'race-done', session.race.finishLabel);");
    expect(src).toContain('progression.recordRace(session.raceDate, session.areaId, session.race.timeMs)');
    expect(src).toContain("if (racePaid > 0) progression.recordFeat?.('race')");
  });
});
