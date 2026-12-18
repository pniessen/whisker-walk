// The Long Dry, the Gorge view, rounds 9, 10 and 11: the lip strip keeps the cat in sight (9); north of the lip the view stays low (10);
// after the view-turns, stick up goes where she must go (11).
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { gorgeRig } = await import('./helpers/gorgecam.js');
const { createPlayer } = await import('../src/player.js');
const { turnToward } = await import('../src/placestory/longdry/viewturn.js');
const { WAIT, FOOT, ROUND, besideLip } = await import('../src/placestory/longdry/gorgeway.js');

// Round 9
describe('Gorge: the lip strip keeps the cat in view', () => {
  let r;
  beforeAll(async () => { r = await gorgeRig(); }, 120_000);

  it('at every sample on the lip, any heading: rock never between, pitch below the limit, cat in the lower part of the picture', () => {
    const g = r.area.ground;
    const bad = [];
    let worstPitch = 0, n = 0;
    for (const [yaw, xs] of [[0, [1.5, 1.8, 1.95, 2.5, 3]], [-Math.PI / 4, [1.5, 1.8, 1.95]], [-Math.PI / 2, [1.5, 1.8, 1.95]], [Math.PI, [1.5, 1.8, 2.5, 3]]]) {
      for (const x of xs) {
        r.start(x, g.y(x, 33), 33, yaw, 1);
        for (let i = 0; i < 30; i++) r.frame();
        for (let z = 33; z >= 11; z -= 0.1) {
          r.cat.position.set(x, g.y(x, z), z);
          r.frame();
          if (Math.round((33 - z) * 10) % 20) continue;
          for (let k = 0; k < 90; k++) r.frame();
          const m = r.measure();
          // she stands against rock (her centre may graze its bumps): some of her (a flank 0.15 m either side, at two heights) must be seen
          m.blocked = [-0.15, 0.15].flatMap((dx) => [0.25, 0.55].map((dy) => [dx, dy])).every(([dx, dy]) => {
            const flank = r.cat.position.clone().add(new THREE.Vector3(dx, dy, 0));
            const dir = flank.clone().sub(r.camera.position);
            return new THREE.Raycaster(r.camera.position.clone(), dir.clone().normalize(), 0, dir.length() - 0.05).intersectObjects(r.rock, false).length > 0;
          });
          const c = r.camera.position;
          const pitch = Math.atan2(c.y - (r.cat.position.y + 0.6), Math.hypot(c.x - x, c.z - z));
          worstPitch = Math.max(worstPitch, pitch);
          n++;
          if (m.blocked || pitch > 0.8 || m.d < 3) bad.push(`yaw${(yaw * 57.3) | 0} (${x},${z.toFixed(0)}) pitch ${(pitch * 57.3) | 0}° d${m.d.toFixed(1)}${m.blocked ? ' rock' : ''}`);
        }
      }
    }
    expect(worstPitch).toBeLessThan(0.8);
    expect(bad).toEqual([]);
  }, 600_000);
});

// Round 10
describe('Gorge: north of the lip the view stays low', () => {
  let r;
  beforeAll(async () => { r = await gorgeRig(); }, 120_000);

  it('along the wall from z 8 to -50, on the floor, any heading: pitch under the limit, she is seen, the camera is not pressed on her', () => {
    const g = r.area.ground;
    const bad = [];
    let n = 0, worst = 0;
    for (const yaw of [0, Math.PI, -Math.PI / 2]) {
      for (const x of [1.2, 1.5, 1.8, 2.2, 2.6, 3]) {
        for (const z of [8, 4, 0, -3, -6, -10, -16, -25, -35, -45, -49]) {
          const y = g.y(x, z);
          if (y > 0.3 || g.y(x, z + 2) > 3 && g.y(x, z - 2) > 3) continue; // only the floor (leg A's ramp above it is the climb route proper, rounds 4 and 5), and not the walled slot at z -44..-45 (a nook)
          r.start(x, y, z + 3, yaw, 1);
          for (let i = 0; i < 30; i++) r.frame();
          r.cat.position.set(x, y, z);
          for (let i = 0; i < 120; i++) r.frame();
          const m = r.measure();
          const sees = [-0.15, 0.15].some((dx) => [0.25, 0.55].some((dy) => {
            const flank = r.cat.position.clone().add(new THREE.Vector3(dx, dy, 0));
            const dir = flank.clone().sub(r.camera.position);
            return new THREE.Raycaster(r.camera.position.clone(), dir.clone().normalize(), 0, dir.length() - 0.05).intersectObjects(r.rock, false).length === 0;
          }));
          const c = r.camera.position;
          const pitch = Math.atan2(c.y - (y + 0.6), Math.hypot(c.x - x, c.z - z));
          worst = Math.max(worst, pitch);
          n++;
          if (!sees || pitch > 0.8 || m.d < 3) bad.push(`yaw${(yaw * 57.3) | 0} (${x},${z}) pitch ${(pitch * 57.3) | 0}° d${m.d.toFixed(1)}${sees ? '' : ' rock'}`);
        }
      }
    }
    expect(n).toBeGreaterThan(40);
    expect(bad).toEqual([]);
    expect(worst).toBeLessThan(0.8);
  }, 600_000);
});

// Round 11
const rig11 = (x, z, yaw) => {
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
      const { player } = rig11(x, z, yaw);
      out.push(upward(player, cat, WAIT));
    }
    expect(out.length).toBeGreaterThan(20);
    expect(Math.min(...out)).toBeGreaterThan(0.999);
  });

  it('measured: at (1.8, 29) the turn ends facing south (yaw about pi), the guide at z 36.4 is south, so stick up = south = to the guide', () => {
    const yaw = Math.atan2(1.8 - WAIT.x, 29 - WAIT.z);
    expect(Math.abs(Math.abs(yaw) - Math.PI)).toBeLessThan(0.1);
    const { player } = rig11(1.8, 29, yaw);
    expect(player.forward().z).toBeGreaterThan(0.95); // +z is south
  });

  it('at the foot of the climb, facing the guide (south) she is turned north, up the climb, once; already facing it, not turned', () => {
    const up = { x: 3.9, z: 32 };
    const south = rig11(FOOT.x, FOOT.z, Math.PI);
    const turned = turnToward({ camera: south.camera, player: south.player }, { x: FOOT.x, z: FOOT.z }, up);
    expect(turned).toBe(true);
    expect(upward(south.player, FOOT, up)).toBeGreaterThan(0.999);
    const north = rig11(FOOT.x, FOOT.z, 0);
    expect(turnToward({ camera: north.camera, player: north.player }, FOOT, up)).toBe(false);
  });

  it('the story does both turns, each once', () => {
    const src = readSource('src/placestory/longdry/gorge.js');
    expect(src).toMatch(/!turned &&/);
    expect(src).toMatch(/!turnedUp && dist\(cat, FOOT\) < 2\.5\) turnedUp = turnToward\(/);
  });
});
