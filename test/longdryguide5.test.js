// The Long Dry, a fifth playthrough (as the Forest Crew). Behind ?longdry=1.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createDeepHelp } from '../src/placestory/longdry/deep.js';
import { damWords } from '../src/placestory/longdry/damwords.js';
import { clanName } from '../src/clanhomes.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { gorgeRig } = await import('./helpers/gorgecam.js');
const { createPlaceStory } = await import('../src/placestory/host.js');

describe('the host holds the walk’s toasts while a Long Dry part is played', () => {
  it('holds while busy, lets the story’s own lines through, and lets go when the part ends or the story is disposed', () => {
    const holds = [], said = [];
    let busy = true;
    const hud = { toast: (...a) => said.push(a), setToastHold: (on) => holds.push(on) };
    const progression = { state: { placeStory: {} }, savePlaceStory: () => true };
    const host = createPlaceStory({ start: (h) => ({ busy: () => busy, update() { h.say('hello'); } }) }, {
      place: 'river', session: { cat: {} }, resumed: false, note: () => {}, walk: { progression, scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud, log: {} },
    });
    host.update(0.016, 0, { x: 0, y: 0, z: 0 });
    busy = false;
    host.update(0.016, 0, { x: 0, y: 0, z: 0 });
    busy = true;
    host.update(0.016, 0, { x: 0, y: 0, z: 0 });
    host.dispose();
    expect(holds).toEqual([true, false, true, false]);
    expect(said[0]).toEqual(['hello', 0, { story: true, onShown: expect.any(Function) }]);
  });
});

describe('Gorge: no wall fills the picture, on the climb or north of the ledge', () => {
  let r;
  beforeAll(async () => { r = await gorgeRig(); }, 120_000);

  // walking north up the climb, over the ledge and along its north and east edges, standing still every 1.5 m
  const path = () => {
    const p = [];
    for (let z = 20; z > -7.6; z -= 0.1) p.push([3.9, z]);
    for (let x = 3.9; x < 8.5; x += 0.1) p.push([x, -7.6]);
    for (let z = -7.6; z < -2; z += 0.1) p.push([8.5, z]);
    for (let x = 8.5; x > 2.8; x -= 0.1) p.push([x, -2.2]);
    return p;
  };

  it('on every heading, walking and then standing still: rock never between, never nearer than 3 m, a wall under half the picture', async () => {
    const g = r.area.ground;
    const bad = [];
    let n = 0, worstWall = 0, nearest = 99;
    for (let h = 0; h < 12; h++) {
      const yaw = (h / 12) * Math.PI * 2;
      r.start(3.9, g.y(3.9, 20), 20, yaw, 1);
      for (let i = 0; i < 60; i++) r.frame();
      path().forEach(([x, z], i) => {
        r.cat.position.set(x, g.y(x, z), z);
        r.frame();
        if (i % 15) return;
        for (let k = 0; k < 120; k++) r.frame();
        const m = r.measure();
        n++;
        worstWall = Math.max(worstWall, m.wall);
        nearest = Math.min(nearest, m.d);
        if (m.d < 3 || m.blocked || m.wall > 0.5) bad.push(`${(yaw * 57.3) | 0}° (${x.toFixed(1)},${z.toFixed(1)}) d${m.d.toFixed(1)} wall ${(m.wall * 100) | 0}%${m.blocked ? ' rock' : ''}`);
      });
    }
    expect(n).toBeGreaterThan(300);
    expect(bad).toEqual([]);
    if (process.env.G5_NUMBERS) (await import('node:fs')).writeFileSync(process.env.G5_NUMBERS, JSON.stringify({ n, worstWall, nearest }));
  }, 600_000);
});

describe('deep water: the stepping stones are only said to be in sight when they are', () => {
  const rig = async (camera) => {
    const scene = new THREE.Scene();
    const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
    stones.name = 'steppingStones';
    stones.position.set(20.5, 0, -11.5);
    scene.add(stones);
    const said = [];
    const host = {
      scene, said, session: {}, ground: { y: () => 0 }, progression: { state: {} }, walk: { camera },
      areaData: { waters: [{ id: 'r', kind: 'rect', minX: -40, maxX: 120, minZ: -14, maxZ: -9, shallow: 1.2 }] },
      add: (o) => { scene.add(o); return o; }, say: (t) => said.push(t),
    };
    return { help: createDeepHelp(host), said, THREE };
  };
  const facing = (THREE, x, z) => ({ position: new THREE.Vector3(10, 3, 0), getWorldDirection: (v) => v.set(x, 0, z) });

  it('in the picture: told to cross on them; out of it: told to look for the gold arrow, and the arrow is up and big', async () => {
    const west = await rig(facing((await import('three')), 1, -0.9)); // toward them
    west.help.update(0.1, { x: 10, z: -10.2 }, true);
    expect(west.said).toEqual([expect.stringMatching(/cross on the stepping stones/i)]);
    const away = await rig(facing((await import('three')), -1, 0));
    away.help.update(0.1, { x: 10, z: -10.2 }, true);
    expect(away.said).toEqual([expect.stringMatching(/look for the gold arrow/i)]);
    expect(away.said[0]).not.toMatch(/cross on/i);
    expect(away.said[0].length).toBeLessThanOrEqual(90);
  });
});

// Round 6: the stepping stones are only "in sight" when truly on a phone's screen; the dam's last line names the camp.
describe('deep water: stones about 39 degrees off to the side are not "in sight"', () => {
  const rig = (camera) => {
    const scene = new THREE.Scene();
    const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
    stones.name = 'steppingStones';
    stones.position.set(20.5, 0, -11.5);
    scene.add(stones);
    const said = [];
    const host = {
      scene, said, session: {}, ground: { y: () => 0 }, progression: { state: {} }, walk: { camera },
      areaData: { waters: [{ id: 'r', kind: 'rect', minX: -40, maxX: 120, minZ: -14, maxZ: -9, shallow: 1.2 }] },
      add: (o) => { scene.add(o); return o; }, say: (t) => said.push(t),
    };
    return { help: createDeepHelp(host), said };
  };
  const facing = (deg) => {
    // the stones lie at atan2(-11.5, 10.5) from the camera at (10, 0): turn by deg from that
    const a = Math.atan2(-11.5, 10.5) + (deg * Math.PI) / 180;
    return { position: new THREE.Vector3(10, 3, 0), getWorldDirection: (v) => v.set(Math.cos(a), 0, Math.sin(a)) };
  };
  it('39 degrees off: look for the gold arrow; 10 degrees off: cross on them', () => {
    const off = rig(facing(39));
    off.help.update(0.1, { x: 10, z: -10.2 }, true);
    expect(off.said).toEqual([expect.stringMatching(/look for the gold arrow/i)]);
    const on = rig(facing(10));
    on.help.update(0.1, { x: 10, z: -10.2 }, true);
    expect(on.said).toEqual([expect.stringMatching(/cross on the stepping stones/i)]);
  });
});

describe('the dam’s last line names the camp', () => {
  it('with her group chosen it says that group’s camp; without, still a place', () => {
    expect(damWords().home('woods')).toContain(clanName('woods'));
    expect(damWords().home('woods')).toMatch(/waiting at \S+/);
    expect(damWords().home()).toMatch(/waiting at \w+/);
  });
});
