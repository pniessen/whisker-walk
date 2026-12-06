// The Long Dry, M6: the Moor chapter (src/placestory/longdry/moor.js): the race to the Pines border, the two lines of cats she
// talks down by meowing beside each leader, the slap on the water, and the beaver dam with its pond (a look only, until M7
// opens it). docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { TERRITORIES, trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { moorWords } from '../src/placestory/longdry/moorwords.js';
import { damStands } from '../src/placestory/longdry/dam.js';
import { raceSeconds } from '../src/placestory/longdry/moor.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas, anything } from './helpers/walkharness.js';
import * as THREE from 'three';
import { turnToward } from '../src/placestory/longdry/viewturn.js';
import { createDeepHelp } from '../src/placestory/longdry/deep.js';

// Long Dry, round 8: the view turns once to what she is to see (the waiting Moor cats; the gold arrow).
const facing = (deg, at = { x: 10, z: 0 }, target = { x: -20, z: -11 }) => {
  const a = Math.atan2(target.z - at.z, target.x - at.x) + (deg * Math.PI) / 180;
  return { position: new THREE.Vector3(at.x, 3, at.z), getWorldDirection: (v) => v.set(Math.cos(a), 0, Math.sin(a)) };
};
describe('turnToward', () => {
  it('turns the view to put the target ahead of her, only when it is off the picture', () => {
    const yaws = [];
    const walk = (deg) => ({ camera: facing(deg), player: { setViewYaw: (y) => yaws.push(y) } });
    expect(turnToward(walk(90), { x: 10, z: 0 }, { x: -20, z: -11 })).toBe(true);
    expect(yaws).toEqual([Math.atan2(10 + 20, 0 + 11)]);
    expect(turnToward(walk(10), { x: 10, z: 0 }, { x: -20, z: -11 })).toBe(false);
    expect(yaws).toHaveLength(1);
  });
});

describe('deep water: the view turns once to the gold arrow when she is told to look for it', () => {
  it('turns on the first "look" line, not the second, and not when the stones are in the picture', () => {
    const rig = (camera) => {
      const scene = new THREE.Scene();
      const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
      stones.name = 'steppingStones';
      stones.position.set(20.5, 0, -11.5);
      scene.add(stones);
      const said = [], yaws = [];
      const host = {
        scene, said, session: {}, ground: { y: () => 0 }, progression: { state: {} }, walk: { camera, player: { setViewYaw: (y) => yaws.push(y) } },
        areaData: { waters: [{ id: 'r', kind: 'rect', minX: -40, maxX: 120, minZ: -14, maxZ: -9, shallow: 1.2 }] },
        add: (o) => { scene.add(o); return o; }, say: (t) => said.push(t),
      };
      return { help: createDeepHelp(host), said, yaws };
    };
    const at = { x: 10, z: -10.2 };
    const off = rig(facing(80, { x: 10, z: 0 }, { x: 20.5, z: -11.5 }));
    off.help.update(0.1, at, true);
    off.help.update(20, at, true);
    expect(off.said).toHaveLength(2);
    expect(off.yaws).toHaveLength(1); // once, so the child's own dragging is never fought
    const on = rig(facing(10, { x: 10, z: 0 }, { x: 20.5, z: -11.5 }));
    on.help.update(0.1, at, true);
    expect(on.yaws).toEqual([]);
  });
});

describe('the chapter on a real Moor walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['moor']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'moor', record, on = true } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('moor', false);
    const yaws = [];
    const h = walkHarness({ player: anything({ viewYaw: () => 0, setViewYaw: (v) => yaws.push(v) }), save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('moor'); p.setArea('moor'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'moor' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    // walks her there at a cat's pace, a step each frame, never through anything solid
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 3000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    const said = () => h.toasts.join(' | ');
    const at = (name) => get(name).position;
    const meet = () => { const p = at('longdry:runner'); go(p.x, p.z + 1.2); while (prompt()) session.story.interact(); };
    const race = (speed) => { for (const [x, z] of WAY) go(x, z, speed); };
    const beside = (name) => { const p = at(name); go(p.x + (name.includes('gale') ? 1.2 : -1.2), p.z + 0.6); };
    const talk = (name) => { beside(name); session.story.meow(cat); };
    return { yaws, h, session, get, at, cat, go, wait, step, prompt, said, meet, race, beside, talk, record: () => h.progression.state.placeStories.longdry };
  };
  // up the sandy path, past the log bridge's north end and west along the narrow track
  it('on arrival the view turns once toward the waiting cats, and never again', async () => {
    const w = await walk({ record: { ...cleanRecord({}), step: 1, flags: trustBit('woods'), slot: [2] }, mine: 'river' });
    w.cat.set(-10, w.cat.y, -11);
    w.step();
    w.yaws.length = 0; // (a start near the cats is not an arrival)
    w.go(-30, -11); // (well short: the cats are not near)
    expect(w.yaws).toEqual([]);
    // facing north, as on arrival: the cats (west) are off the picture
    w.cat.set(-36, w.cat.y, -11);
    w.h.camera.position.set(-36, 3, -6);
    w.h.camera.lookAt(-36, 1, -40);
    w.h.camera.updateMatrixWorld(true);
    w.step();
    expect(w.yaws).toEqual([Math.atan2(-36 + 42, -11 + 11)]);
    w.go(-34, -10); w.go(-36, -12); w.wait(2);
    expect(w.yaws).toHaveLength(1); // once
  }, 120_000);
});
