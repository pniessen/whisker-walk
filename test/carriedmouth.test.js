// The story things carried without the walk's mouth sit at her mouth, in front of her, whichever way she faces (they were drawn behind her).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createMossy } from '../src/world/junglelife.js';
import { createLumi } from '../src/world/crystallife.js';
import { createTilly } from '../src/world/snowvillelife.js';
import { createNutmeg } from '../src/world/treehouselife.js';
import '../src/world/jungle.js'; // (each place registers its words)
import '../src/world/crystal.js';
import '../src/world/snowville.js';
import '../src/world/treehouse.js';
import * as J from '../src/world/junglestory.js';
import * as C from '../src/world/crystalstory.js';
import * as V from '../src/world/snowvillestory.js';
import * as T from '../src/world/treehousestory.js';
import { createProgression } from '../src/progression.js';
import { buildCat } from '../src/cat/model.js';
import { MOUTH } from '../src/carryables.js';
import { memoryStorage } from './helpers/storage.js';

const PLACES = [
  ['jungle', createMossy, J.FRUITS[0], 'jungle:mango'],
  ['crystal', createLumi, C.STONES[0], 'crystal:stone:rose'],
  ['snowville', createTilly, V.CANDLES[0], 'snowville:candle'],
  ['treehouse', createNutmeg, T.LETTERS[0], 'treehouse:letter'],
];

// the place's life with its first thing picked up, and where that thing is drawn
function carrying([key, create, thing, name], session) {
  const progression = createProgression(memoryStorage());
  progression.state[key] = { ...progression.state[key], step: 1 };
  progression.addPoints(0);
  const scene = new THREE.Scene();
  const life = create({ scene, progression, reducedMotion: true });
  const cat = { x: thing.x + 0.8, y: 0, z: thing.z };
  session.cat.position?.copy(cat);
  life.update(0.05, 0, cat, null, session);
  expect(life.promptAt(cat)).toBeTruthy();
  expect(life.interact()).toBe('pick');
  return { life, cat, mesh: scene.getObjectByName(name), tick: () => life.update(0.05, 0.1, cat, null, session) };
}

describe('a carried story thing is at her mouth', () => {
  it.each(PLACES)('%s: in front of her at every heading', (...row) => {
    const session = { cat: { rotation: { y: 0 } } };
    const c = carrying(row, session);
    for (const yaw of [0, Math.PI / 2, Math.PI, -2.2]) {
      session.cat.rotation.y = yaw;
      c.tick();
      const p = c.mesh.position;
      const ahead = (p.x - c.cat.x) * -Math.sin(yaw) + (p.z - c.cat.z) * -Math.cos(yaw); // (a cat looks down -sin/-cos of its yaw)
      expect(ahead, `yaw ${yaw}`).toBeCloseTo(0.5, 5);
    }
    c.life.dispose();
  });

  it.each(PLACES)('%s: with a real cat, at the mouth the walk’s own carried things use', (...row) => {
    const cat = buildCat('calico');
    new THREE.Scene().add(cat);
    const c = carrying(row, { cat });
    cat.rotation.y = 1.1;
    c.tick();
    const mouth = cat.userData.parts.head.localToWorld(MOUTH.clone());
    const p = c.mesh.position;
    expect(Math.hypot(p.x - mouth.x, p.z - mouth.z)).toBeLessThan(0.01);
    expect(Math.abs(p.y - mouth.y)).toBeLessThan(0.12); // (the candle hangs by its middle)
    c.life.dispose();
  });
});
