// The Long Dry, a fifth playthrough (as the Forest Crew). Behind ?longdry=1.
import { describe, it, expect, beforeAll } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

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
    expect(said[0]).toEqual(['hello', 0, { story: true }]);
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
