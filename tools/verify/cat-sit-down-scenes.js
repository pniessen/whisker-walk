// The sheets' scenes, shared by cat-sit-down.html (a browser) and cat-sit-down-render.mjs (no browser): the real
// buildCat() rig posed by the real animateCat() at 60 fps through one change of pose, frames sampled across it.
// "before" is the game's head and tail life without sitdown.js (today's switch); "after" is as the game draws it.
import { buildCat } from '../../src/cat/model.js';
import { animateCat, setBodyLook } from '../../src/cat/animator.js';
import { installIdleLife } from '../../src/cat/idlelife.js';
import { bodyLook } from '../../src/cat/catlife.js';
import { headLife } from '../../src/cat/headlife.js';
import { tailLife } from '../../src/cat/taillife.js';

installIdleLife();
const before = (cat, state, t, speed, rm) => { headLife(cat, state, t, speed, rm); tailLife(cat, state, t, speed, rm); };

// what the cat does s seconds after the change of pose (at 0), and how long is sampled
export const SCENES = {
  down: { title: 'sitting down', to: 0.62, at: (s) => ({ state: s < 0 ? 'follow' : 'requestPet', speed: 0 }) },
  up: { title: 'getting up and walking off', to: 0.48, at: (s) => ({ state: s < -0.9 || s >= 0 ? 'follow' : 'requestPet', speed: s < 0 ? 0 : 1.4 }) },
  groom: { title: 'sitting down from grooming', to: 0.62, at: (s) => ({ state: s < 0 ? 'groom' : 'requestPet', speed: 0 }) },
  soft: { title: 'sitting down, reduced motion', to: 0.2, rm: true, at: (s) => ({ state: s < 0 ? 'follow' : 'requestPet', speed: 0 }) },
  turnback: { title: 'she moves half way down', to: 0.66, at: (s) => ({ state: s < 0 || s >= 0.24 ? 'follow' : 'requestPet', speed: s >= 0.24 ? 1.4 : 0 }) },
};
export const DIRS = { side: [1, 0.1, 0], three: [0.65, 0.3, -0.75], left: [-0.75, 0.4, -0.6], rear: [0, 0.47, 1] };
export const TARGET = [0, 0.4, 0.1];
export const FOV = 28;
export const distanceFor = (breed) => (breed === 'digit' || breed === 'd2' ? 3.5 : 3.1);
const DT = 1 / 60;

/** Plays one row; shot(column, cat, seconds) at each sample. Column 0 is the frame before the change. */
export function play({ scen, breed, after, frames, wear = {}, add = (_c) => {}, remove = (_c) => {} }, shot) {
  const scene = SCENES[scen] ?? SCENES.down;
  const cat = buildCat(breed, Object.keys(wear).length ? { ...wear } : undefined);
  cat.userData.idleSeed = 7;
  add(cat);
  setBodyLook(after ? bodyLook : before);
  const marks = Array.from({ length: frames }, (_, k) => (k === 0 ? -1 : Math.max(0, Math.round((scene.to * k) / (frames - 1) / DT) - 1)));
  let k = 0;
  for (let i = -150; i <= marks[marks.length - 1]; i++) {
    const a = scene.at(i < 0 ? i * DT : i * DT + 1e-6);
    animateCat(cat, a.state, 20 + i * DT, a.speed, !!scene.rm);
    while (k < frames && marks[k] === i) { shot(k, cat, (i + 1) * DT); k++; }
  }
  remove(cat);
  setBodyLook(null);
}
