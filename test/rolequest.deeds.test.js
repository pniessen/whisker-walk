// The medicine cat's deeds as machines (src/rolequest/deeds.js), and the two writes that record them (src/catrolewrites.js), with a
// stand-in host: nothing can fail her, a wrong touch only starts the glow again, and a deed is recorded once and never undone.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const D = await import('../src/rolequest/deeds.js');
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const { startQuest, setDeed, earnRole } = await import('../src/catrolewrites.js');
const { rolesOf, ceremonyWaits } = await import('../src/catroles.js');
const { CLAN_TERRITORIES } = await import('../src/rolequestflag.js');
const { RANK_KEYS } = await import('../src/wordset.js');

const MED = RANK_KEYS.medicine;
/** a stand-in host and tools: flat ground, an open area, and a log of what the deed made a noise about */
function stage() {
  const scene = new THREE.Scene();
  const noise = { chime: 0, sparkle: 0, mouth: /** @type {boolean[]} */ ([]) };
  const host = /** @type {never} */ ({ add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; }, ground: { y: () => 0 }, areaData: { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], perches: [] } });
  const tools = { chime: () => { noise.chime++; }, sparkle: () => { noise.sparkle++; }, mouth: (/** @type {boolean} */ on) => { noise.mouth.push(on); }, reach: () => 20 };
  return { scene, noise, host, tools };
}
const run = (/** @type {import('../src/rolequest/deeds.js').Deed} */ deed, /** @type {{x:number,z:number}} */ at, secs = 0.1) => { let r = null; for (let t = 0; t < secs; t += 0.05) r = deed.update(0.05, at) ?? r; return r; };

describe('the plants deed', () => {
  it('picks three plants by walking over them, then ends at the den, with the plant in her mouth between', () => {
    const { host, tools, noise, scene } = stage();
    for (const place of A.CLAN_PLACES) {
      const d = D.plantsDeed(host, place, tools);
      const spots = A.herbSpots(place, 0);
      for (const s of spots) expect(run(d, s)).toBeNull();
      expect(noise.mouth.at(-1)).toBe(true);
      expect(d.target()).toEqual(A.campSpots(place).den);
      expect(run(d, A.campSpots(place).door)).toBe('done');
      expect(noise.mouth.at(-1)).toBe(false);
      d.dispose();
    }
    expect(noise.chime).toBe(15);
    expect(scene.children.length).toBe(0);
  });
  it('a plant out of reach is not picked and the den does nothing before all three', () => {
    const { host, tools } = stage();
    const d = D.plantsDeed(host, 'woods', tools);
    expect(run(d, A.campSpots('woods').door)).toBeNull();
    expect(run(d, { x: 900, z: 900 })).toBeNull();
    d.dispose();
  });
});

describe('the sorting deed', () => {
  it('a wrong touch starts the glow again, the right order finishes it', () => {
    const { host, tools } = stage();
    for (const place of A.CLAN_PLACES) {
      const d = D.sortDeed(host, place, tools);
      const spots = A.storeSpots(place);
      const order = A.pileOrder(place);
      expect(d.target()).toEqual(spots[order[0]]);
      run(d, spots[order[0]], 0.7); // the first, right
      expect(d.target()).toEqual(spots[order[1]]);
      run(d, { x: 900, z: 900 }); // (she steps off)
      run(d, spots[order[0]], 1.5); // the first again: the wrong one now, the order starts over
      expect(d.target()).toEqual(spots[order[0]]);
      run(d, { x: 900, z: 900 });
      let r = null;
      for (const i of order) { r = run(d, spots[i], 0.9) ?? r; run(d, { x: 900, z: 900 }); }
      expect(r).toBe('done');
      d.dispose();
    }
  });
});

describe('the writes of a quest', () => {
  const state = () => /** @type {never} */ ({ catRoles: {}, customCats: [] });
  it('starts a quest once, records each deed once, never undoes one, and the ceremony waits at three', () => {
    const s = state();
    expect(startQuest(s, 'c1', MED)).toBe(true);
    expect(startQuest(s, 'c1', MED)).toBe(false);
    expect(startQuest(s, 'c1', 'nonsense')).toBe(false);
    expect(setDeed(s, 'c1', MED, 1)).toBe(true);
    expect(setDeed(s, 'c1', MED, 1)).toBe(false);
    expect(setDeed(s, 'c1', MED, 3)).toBe(false);
    expect(ceremonyWaits(s, 'c1')).toBe(false);
    setDeed(s, 'c1', MED, 0); setDeed(s, 'c1', MED, 2);
    expect(rolesOf(s, 'c1').deeds[MED]).toBe(7);
    expect(ceremonyWaits(s, 'c1')).toBe(true);
  });
  it('the role is hers from the ceremony: held, worn, the quest and its deeds closed', () => {
    const s = state();
    startQuest(s, 'c1', MED); for (const b of [0, 1, 2]) setDeed(s, 'c1', MED, b);
    expect(earnRole(s, 'c1', MED)).toBe(true);
    expect(rolesOf(s, 'c1')).toEqual({ held: [MED], on: MED, quest: null, deeds: {} });
    expect(setDeed(s, 'c1', MED, 0)).toBe(false);
    expect(startQuest(s, 'c1', MED)).toBe(false);
  });
});

describe('where the role quests run', () => {
  it('the start-up list of territories is the quest file\'s list', () => {
    expect([...CLAN_TERRITORIES]).toEqual([...A.CLAN_PLACES]);
    expect(A.isClanPlace('neighborhood')).toBe(false);
  });
});
