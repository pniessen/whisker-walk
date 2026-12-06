// The Long Dry, a ninth playthrough: walking north along the Gorge's rock lip must keep the cat in sight, not top-down.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { gorgeRig } = await import('./helpers/gorgecam.js');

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
