// The small switches the Fairground story turns in the Fair's own modules, each off unless a story turns it on: a horse
// jump means get off; the bell pad is borrowed; a led visitor is left to the story; a person is held far; the stray is away.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { build } = await import('../src/world/fair.js');
const { createFairSim } = await import('../src/fairsim.js');
const { createFairGames } = await import('../src/fairgames.js');
const { createFairVisitors } = await import('../src/fairvisitors.js');
const { createFairPals } = await import('../src/fairpals.js');
const { createPeopleKit } = await import('../src/people/index.js');

const scene = new THREE.Scene();
const area = build(scene);

describe('jump on a horse means get off', () => {
  it('only while asked, and only from a horse', () => {
    const sim = createFairSim(area);
    sim.setTime(100);
    const horse = sim.mgr.horses[0];
    const deck = sim.mgr.deck[0];
    const at = (s) => ({ x: s.x, y: s.y, z: s.z });
    expect(sim.jumpTarget(at(horse), horse).type).toBe('hop'); // as ever: on to the next horse
    sim.mgr.offOnly = true;
    expect(sim.jumpTarget(at(horse), horse).type).toBe('off');
    expect(sim.jumpTarget(at(deck), deck).type).toBe('hop'); // from the platform she still gets onto a horse
    sim.mgr.offOnly = false;
    expect(sim.jumpTarget(at(horse), horse).type).toBe('hop');
  });
});

describe('the bell pad, borrowed', () => {
  const cat = (over = {}) => ({ x: area.anchors.bellPad.x, z: area.anchors.bellPad.z, y: 0, perched: false, perch: null, inWater: false, speed: 0, pouncing: false, fx: 1, fz: 0, mouthFull: false, ...over });
  it('is not the stall game’s while it is lent: no go, no third-try ring, no offer; the run-up is still counted', () => {
    const games = createFairGames(area, { seed: 'lent' });
    games.bell.lent = true;
    for (let i = 0; i < 4; i++) {
      games.step(0.1, cat({ speed: 3 }));
      games.step(0.1, cat({ speed: 3 }));
      games.step(0.1, cat({ pouncing: true }));
      expect(games.bell.primed).toBeGreaterThan(0.5);
      games.step(0.1, cat());
    }
    expect(games.takeEvents().filter((e) => e.type === 'bell-hit' || e.type === 'game-start' || e.type === 'game-won')).toEqual([]);
    expect(games.state.bell).toBe('offer');
    expect(games.bell.hits).toBe(0);
    expect(games.actionFor(cat())).toBeNull();
    games.bell.lent = false;
    expect(games.actionFor(cat())).toMatchObject({ kind: 'play', game: 'bell' });
    games.step(0.1, cat({ pouncing: true }));
    expect(games.takeEvents().some((e) => e.type === 'bell-hit')).toBe(true);
  });
});

describe('a visitor led by the story', () => {
  it('is left where the story puts it, and walks on as before when let go', () => {
    const visitors = createFairVisitors(area, { count: 4, seed: 'led' });
    const v = visitors.list[0];
    v.led = true;
    v.x = 3; v.z = 14; v.moving = true;
    for (let i = 0; i < 60; i++) visitors.step(1 / 30, { x: 40, z: 40, y: 0 });
    expect([v.x, v.z, v.moving]).toEqual([3, 14, true]);
    v.led = false;
    const walked = v.walked;
    for (let i = 0; i < 90; i++) visitors.step(1 / 30, { x: 40, z: 40, y: 0 });
    expect(v.walked).toBeGreaterThan(walked);
  });
});

describe('a person held far', () => {
  it('stays the far figure however near she comes, until let go', () => {
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    const kit = createPeopleKit({ camera });
    const spot = kit.buildSpot({ x: 3, z: 4 });
    const p = spot.people[0];
    camera.position.set(0, 1, 2);
    p.holdFar = true;
    kit.update();
    expect(p.detail).toBe('far');
    p.holdFar = false;
    kit.update();
    expect(p.detail).toBe('near');
    p.holdFar = true;
    kit.update();
    expect(p.detail).toBe('far');
    kit.dispose();
  });
});

describe('the ginger stray, away', () => {
  it('is not drawn while the story’s rival has its place', () => {
    const into = new THREE.Scene();
    const points = (count) => { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3); const col = new Float32Array(count * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return { pts: new THREE.Points(geo, new THREE.PointsMaterial()), geo, pos, col, siz: new Float32Array(count) }; };
    const pals = createFairPals({ scene: into, makePoints: points });
    const stray = into.getObjectByName('fair:stray');
    const far = { x: 30, z: 30 };
    pals.update(1 / 30, 1, far);
    expect(stray.visible).toBe(true);
    stray.userData.away = true;
    pals.update(1 / 30, 2, far);
    expect(stray.visible).toBe(false);
    stray.userData.away = false;
    pals.update(1 / 30, 3, far);
    expect(stray.visible).toBe(true);
    pals.dispose();
  });
});
