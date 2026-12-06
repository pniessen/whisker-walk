// The Long Dry, a tenth playthrough: the wall-hugging stretch NORTH of the lip strip (z 8 to -50, x 1 to 3, on the floor) keeps the low view, not top-down.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { gorgeRig } = await import('./helpers/gorgecam.js');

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
