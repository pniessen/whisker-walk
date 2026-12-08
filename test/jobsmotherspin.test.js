import './helpers/jobtools.js';
// The Docks mother cat waits for her kitten without spinning (playtest 2026-12-07: she turned in place "like a turntable").
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { createPeopleKit } from '../src/people/index.js';

const { RECIPES } = await import('../src/jobs/places/docks.js');
const { createAdoptActor } = await import('../src/jobs/actors.js');
const D = await import('../src/jobs/places/docksdata.js');
const { startJob } = await import('../src/jobs/live.js');
const recipe = RECIPES.find((r) => r.id === 'docks-kitten');

let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// run to the last step (the mother at the bridge end, waiting); -> { r, mother }
function waiting() {
  const r = makeRig(startJob, { dom, recipe, scene, people: createPeopleKit, ground: { y: () => 0 } });
  const mother = scene.children.find((o) => o.userData?.breed);
  r.session.carry.items.list = [{ id: 'docks-kitten', mesh: new THREE.Group() }];
  r.frames(2);
  for (let i = 0; i < 3; i++) { r.job.credit({ job: recipe.id, step: i }); r.frames(2); }
  r.frames(100); // she has run to the bridge end
  return { r, mother };
}
// the total turning (sum of |change| of her heading) over `secs` of 20 fps frames, with the cat moved by `move(i)` each frame
function turned(r, mother, secs, move) {
  let prev = mother.rotation.y, total = 0;
  for (let i = 0; i < secs * 20; i++) { move?.(i); r.frame(0.05); total += Math.abs(wrap(mother.rotation.y - prev)); prev = mother.rotation.y; }
  return total;
}

describe('the Docks mother cat while she waits', () => {
  it('stands still: her heading settles and stays when the player stands still', () => {
    const { r, mother } = waiting();
    r.at(D.MOTHER_END.x + 4, 0, D.MOTHER_END.z + 3);
    r.frames(40);
    expect(Math.hypot(mother.position.x - D.MOTHER_END.x, mother.position.z - D.MOTHER_END.z)).toBeLessThan(0.3);
    expect(turned(r, mother, 10)).toBeLessThan(0.05);
    r.job.dispose();
  });
  it('stays turned only a little while the player circles her', () => {
    const { r, mother } = waiting();
    const c = (i) => { const a = i * 0.05; r.at(D.MOTHER_END.x + Math.cos(a) * 3, 0, D.MOTHER_END.z + Math.sin(a) * 3); };
    r.frames(10);
    expect(turned(r, mother, 20, c)).toBeLessThan(0.5); // a full lap round her is 6 rad: she must not follow it
    r.job.dispose();
  });
});

describe('an adopted cat that is told to look at the player', () => {
  const make = () => {
    const obj = new THREE.Group();
    const a = createAdoptActor({ groundY: () => 0 }, { find: () => obj }, {});
    return { obj, a };
  };
  it('does not follow her round: the body stays put while she circles inside the head\'s reach, and settles when she is behind', () => {
    const { obj, a } = make();
    let prev = obj.rotation.y, total = 0;
    for (let i = 0; i < 1200; i++) {
      const ang = Math.sin(i / 60) * 0.7; // swings 0.7 rad either side of straight ahead (-z)
      a.lookAt({ x: Math.sin(ang) * 4, z: -Math.cos(ang) * 4 });
      a.update(1 / 60);
      total += Math.abs(obj.rotation.y - prev); prev = obj.rotation.y;
    }
    expect(total).toBeLessThan(0.05);
  });
  it('turns to her once when she is well behind, then stays', () => {
    const { obj, a } = make();
    const behind = { x: 0, z: 4 };
    for (let i = 0; i < 300; i++) { a.lookAt(behind); a.update(1 / 60); }
    expect(Math.abs(Math.abs(obj.rotation.y) - Math.PI)).toBeLessThan(0.05); // facing +z
    const y = obj.rotation.y;
    for (let i = 0; i < 300; i++) { a.lookAt({ x: 0.3, z: 4 }); a.update(1 / 60); }
    expect(Math.abs(obj.rotation.y - y)).toBeLessThan(0.05);
  });
});
