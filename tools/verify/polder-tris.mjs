// Counts the Polder life's draws and triangles the way test/polder.contract.test.js does. node tools/verify/polder-tris.mjs
import * as THREE from 'three';
import { loadPolderStages } from '../../src/world/polderstages.js';
import { build } from '../../src/world/polder.js';

await loadPolderStages();
const s = new THREE.Scene(), a = build(s), life = a.life({ reducedMotion: false });
let draws = 0, tris = 0;
life.group.traverse((o) => {
  const m = /** @type {THREE.InstancedMesh} */ (o);
  if (!m.isMesh) return;
  const g = m.geometry, t = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);
  draws++; tris += t;
  console.log(m.name || '(unnamed)', Math.round(t));
});
console.log('draws', draws, 'tris', Math.round(tris));
process.exit(0);
