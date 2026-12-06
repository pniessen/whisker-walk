// Long Dry, round 6: the stepping stones are only "in sight" when truly on a phone's screen; the dam's last line names the
// camp; a withdrawn story prompt is cleared.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createDeepHelp } from '../src/placestory/longdry/deep.js';
import { damWords } from '../src/placestory/longdry/damwords.js';
import { clanName } from '../src/clanhomes.js';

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
