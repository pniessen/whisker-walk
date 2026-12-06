// The Long Dry, an eleventh playthrough: after the Gorge's view-turns, stick UP goes where she must go. On the lip, heading north by
// mistake, the view turns to the waiting guide (south): up is back to the guide. At the foot of the climb, the view turns north.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { createPlayer } = await import('../src/player.js');
const { turnToward } = await import('../src/placestory/longdry/viewturn.js');
const { WAIT, FOOT, ROUND, besideLip } = await import('../src/placestory/longdry/gorgeway.js');

const rig = (x, z, yaw) => {
  const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
  const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
  const cat = new THREE.Group();
  cat.position.set(x, 0, z);
  player.setAvatar(cat, 3.5);
  player.setViewYaw(yaw);
  camera.position.set(x + Math.sin(yaw) * 4, 3, z + Math.cos(yaw) * 4); // behind her
  camera.lookAt(x, 1, z);
  camera.updateMatrixWorld(true);
  return { camera, player };
};
const upward = (player, from, to) => { // cosine between the stick-up direction and the way to `to`
  const f = player.forward(), dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz);
  return (f.x * dx + f.z * dz) / d;
};

describe('Gorge: the view turns leave stick-up pointing at the goal', () => {
  it('on the lip, heading north by mistake: after the turn the guide is straight ahead (stick up goes to it)', () => {
    const out = [];
    for (const x of [-4, 0, 1.2, 1.8, 2.2]) for (let z = 33; z >= 9; z -= 2) {
      const cat = { x, z };
      if (!besideLip(cat) || Math.hypot(x - ROUND.x, z - ROUND.z) <= 7) continue;
      const yaw = Math.atan2(x - WAIT.x, z - WAIT.z); // what gorge.js sets
      const { player } = rig(x, z, yaw);
      out.push(upward(player, cat, WAIT));
    }
    expect(out.length).toBeGreaterThan(20);
    expect(Math.min(...out)).toBeGreaterThan(0.999);
  });

  it('measured: at (1.8, 29) the turn ends facing south (yaw about pi), the guide at z 36.4 is south, so stick up = south = to the guide', () => {
    const yaw = Math.atan2(1.8 - WAIT.x, 29 - WAIT.z);
    expect(Math.abs(Math.abs(yaw) - Math.PI)).toBeLessThan(0.1);
    const { player } = rig(1.8, 29, yaw);
    expect(player.forward().z).toBeGreaterThan(0.95); // +z is south
  });

  it('at the foot of the climb, facing the guide (south) she is turned north, up the climb, once; already facing it, not turned', () => {
    const up = { x: 3.9, z: 32 };
    const south = rig(FOOT.x, FOOT.z, Math.PI);
    const turned = turnToward({ camera: south.camera, player: south.player }, { x: FOOT.x, z: FOOT.z }, up);
    expect(turned).toBe(true);
    expect(upward(south.player, FOOT, up)).toBeGreaterThan(0.999);
    const north = rig(FOOT.x, FOOT.z, 0);
    expect(turnToward({ camera: north.camera, player: north.player }, FOOT, up)).toBe(false);
  });

  it('the story does both turns, each once', () => {
    const src = readSource('src/placestory/longdry/gorge.js');
    expect(src).toMatch(/!turned &&/);
    expect(src).toMatch(/!turnedUp && dist\(cat, FOOT\) < 2\.5\) turnedUp = turnToward\(/);
  });
});
