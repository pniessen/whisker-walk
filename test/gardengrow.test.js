import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createGrowLife } from '../src/world/gardengrow.js';
import { emptyGarden, dayAdd, GROW_DAYS } from '../src/gardenseeds.js';

const BEDS = [{ x: -4, z: -3 }, { x: -4, z: 3 }, { x: 4, z: -3 }, { x: 4, z: 3 }];
const D0 = '2026-12-06';
// A bare-bones progression: the real one's gardenAct is tested in gardenseeds.test.js; here it records what the life asked for.
function rig(day = D0) {
  const state = { garden: emptyGarden() };
  const calls = [];
  const progression = { state, gardenAct: (act, i, today) => { calls.push([act, i, today]); return true; } };
  let now = day;
  const scene = new THREE.Scene();
  const life = createGrowLife({ scene, progression, beds: BEDS, bowl: { x: 0, y: 1.4, z: 0 }, reducedMotion: true, today: () => now });
  return { state, calls, life, scene, setDay: (d) => { now = d; } };
}
const AT0 = { x: -5.2, z: -3.3 }; // by bed 0, on the side away from where the rabbit sits
const visible = (scene, name) => { let n = 0; scene.traverse((o) => { if (o.name === name && o.visible) n++; }); return n; };

describe('the garden beds, the prompts and the visitors', () => {
  it('an empty bed with no seed says nothing; with a seed it offers to plant, and E asks for it', () => {
    const r = rig();
    expect(r.life.promptAt(AT0)).toBeNull();
    r.state.garden.seeds.rose = 1;
    expect(r.life.promptAt(AT0)).toMatch(/plant a rose seed/);
    r.life.interact();
    expect(r.calls).toEqual([['plant', 0, D0]]);
    expect(r.life.promptAt({ x: 0, z: 9 })).toBeNull(); // too far from every bed
  });
  it('a planted bed shows its stage, offers water when thirsty, and gathering when it blooms', () => {
    const r = rig();
    r.state.garden.beds[0] = { kind: 'sunflower', planted: D0, watered: D0 };
    r.life.update(0.016, 0, AT0);
    expect(r.life.stages()[0]).toBe('sunflower|0');
    expect(r.life.promptAt(AT0)).toBeNull(); // watered today: nothing to do
    r.setDay(dayAdd(D0, 1));
    r.life.update(0.016, 1, AT0);
    expect(r.life.promptAt(AT0)).toMatch(/water the sunflower/);
    r.life.interact();
    expect(r.calls.at(-1)).toEqual(['water', 0, dayAdd(D0, 1)]);
    r.state.garden.beds[0] = { kind: 'sunflower', planted: D0, watered: dayAdd(D0, GROW_DAYS.sunflower) };
    r.setDay(dayAdd(D0, GROW_DAYS.sunflower));
    r.life.update(0.016, 2, AT0);
    expect(r.life.stages()[0]).toBe('sunflower|3');
    expect(r.life.promptAt(AT0)).toMatch(/gather the sunflower seeds/);
  });
  it('butterflies, bees and a bird arrive as more blooms open', () => {
    const r = rig();
    const bloomed = (i) => { r.state.garden.beds[i] = { kind: 'rose', planted: D0, watered: dayAdd(D0, 20) }; };
    r.setDay(dayAdd(D0, 20));
    const count = () => { r.life.update(0.016, 1, { x: 0, z: 9 }); let n = 0; r.scene.traverse((o) => { if (o.visible && o.isMesh && o.userData.noCast && o.parent?.name === 'gardenGrowth') n++; }); return n; };
    const none = count();
    bloomed(0); const one = count();
    bloomed(1); const two = count();
    bloomed(2); const three = count();
    expect(one).toBeGreaterThan(none);
    expect(two).toBeGreaterThan(one);
    expect(three).toBeGreaterThan(two);
  });
  it('the rabbit nibbles on some days only at a growing bed, can be shooed once, and never harms a bed', () => {
    let rabbitDay = null; const r = rig();
    for (let n = 0; n < 12 && !rabbitDay; n++) {
      const d = dayAdd(D0, n);
      r.setDay(d); r.state.garden.beds[1] = { kind: 'foxglove', planted: d, watered: d };
      r.life.update(0.016, 0, { x: 0, z: 9 });
      if (r.life.promptAt({ x: -3.3, z: 3.2 }) === 'E — shoo the rabbit 🐇') rabbitDay = d;
    }
    expect(rabbitDay).not.toBeNull();
    const before = JSON.stringify(r.state.garden);
    r.life.promptAt({ x: -3.3, z: 3.2 });
    r.life.interact();
    for (let i = 0; i < 60; i++) r.life.update(0.05, i * 0.05, { x: 0, z: 9 });
    expect(r.life.promptAt({ x: -3.3, z: 3.2 })).not.toBe('E — shoo the rabbit 🐇');
    expect(JSON.stringify(r.state.garden)).toBe(before); // nothing about the rabbit is saved or harmed
    expect(r.calls).toEqual([]);
  });
  it('dispose removes what it built', () => {
    const r = rig();
    r.life.dispose();
    expect(r.scene.children.length).toBe(0);
  });
});
