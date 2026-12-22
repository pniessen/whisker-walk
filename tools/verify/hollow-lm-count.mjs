// Counts the triangles of the landmark-and-walls mesh by tier (a dev helper).
import * as THREE from 'three';
import * as LM from '../../src/world/hollowlandmark.js';
for (const [label, tier] of [['full', undefined], ['low', { name: 'low', rung: 3 }], ['lite', { bare: true }]]) {
  const scene = new THREE.Scene();
  LM.draw(scene);
  LM.thin(scene, tier);
  for (const m of scene.children) { const g = /** @type {THREE.Mesh} */ (m).geometry; console.log(label, m.name, (g.index ? g.index.count : g.attributes.position.count) / 3); }
}
