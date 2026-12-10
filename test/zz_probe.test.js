import { it } from 'vitest';
import * as THREE from 'three';
import { AREA_PACKS, loadArea, areaIds } from '../src/world/areas.js';
import * as A from '../src/world/areas.js';
import { groundOf } from '../src/ground.js';

import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
it('probe', async () => {
  const ids = Object.keys(A.AREA_ENTRY_MODULES);
  const out = [];
  for (const id of ids) {
    let area; const scene = new THREE.Scene();
    try {
      const mod = await import(/* @vite-ignore */ `../src/world/${id}.js`);
      area = mod.build(scene, { placed: [] });
    } catch (e) { out.push(`${id} FAIL ${e.message}`); continue; }
    const g = groundOf(area);
    scene.updateMatrixWorld(true);
    const named = [], meshes = [];
    scene.traverse((o) => { if (/bridge|stone|plank|board|jetty|pier|deck|log/i.test(o.name)) named.push(o.name); });
    scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !/^water|grass|horizon|marsh|dragon/i.test(o.name) && !o.material?.transparent) meshes.push(o); });
    out.push(`== ${id} flat=${g.flat} named=${[...new Set(named)].join(',')}`);
    const ray = new THREE.Raycaster();
    for (const w of area.waters ?? []) for (const d of w.decks ?? []) {
      const rect = d.x1 === undefined;
      const cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2;
      const alongX = rect && d.maxX - d.minX > d.maxZ - d.minZ;
      const row = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        const x = rect ? (alongX ? d.minX - 1 + (d.maxX - d.minX + 2) * t : cx) : d.x1 + (d.x2 - d.x1) * t;
        const z = rect ? (alongX ? cz : d.minZ - 1 + (d.maxZ - d.minZ + 2) * t) : d.z1 + (d.z2 - d.z1) * t;
        const gy = g.y(x, z);
        ray.set(new THREE.Vector3(x, gy + 0.7, z), new THREE.Vector3(0, -1, 0));
        const hit = ray.intersectObjects(meshes, false)[0];
        row.push(hit ? (hit.point.y - gy).toFixed(2) : '-');
      }
      out.push(`  ${w.id} ${JSON.stringify(d)}\n    ${row.join(' ')}`);
    }
  }
  console.log(out.join('\n'));
}, 240000);
