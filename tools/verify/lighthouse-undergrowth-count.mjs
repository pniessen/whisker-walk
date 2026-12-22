#!/usr/bin/env node
// Lighthouse undergrowth pass: how many tufts and holly cushions each drift holds, and the triangles at each tier. npx vite-node tools/verify/lighthouse-undergrowth-count.mjs
import * as P from '../../src/world/lighthouseplan.js';
import { createLighthouseUndergrowth, grassSpots, hollySpots, DRIFTS, undergrowthOk } from '../../src/world/lighthouseundergrowth.js';
import * as THREE from 'three';

const ground = P.lighthouseGround();
const tufts = grassSpots(ground);
console.log('tufts', tufts.length, 'holly', hollySpots(ground).length);
DRIFTS.forEach((d, i) => {
  let ok = 0;
  const box = d.kind === 'band' ? { x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1 } : { x0: d.x - d.r1, x1: d.x + d.r1, z0: d.z - d.r1, z1: d.z + d.r1 };
  for (let x = box.x0; x <= box.x1; x += 0.25) for (let z = box.z0; z <= box.z1; z += 0.25) if (undergrowthOk(ground, x, z)) ok++;
  const inside = tufts.filter((t) => (d.kind === 'band' ? t.x >= d.x0 && t.x <= d.x1 && t.z >= d.z0 && t.z <= d.z1 : Math.hypot(t.x - d.x, t.z - d.z) >= d.r0 && Math.hypot(t.x - d.x, t.z - d.z) <= d.r1)).length;
  console.log('drift', i, d.kind, 'ok area m2', (ok * 0.0625).toFixed(1), 'tufts', inside);
});
for (const tier of ['high', 'low', 'lite']) {
  const scene = new THREE.Scene();
  const u = createLighthouseUndergrowth({ scene, ground, tier });
  let tris = 0;
  scene.traverse((o) => { const m = /** @type {any} */ (o); if (m.isInstancedMesh) tris += (m.geometry.attributes.position.count / 3) * m.count; });
  console.log(tier, JSON.stringify(u.stats), 'triangles', Math.round(tris));
}
