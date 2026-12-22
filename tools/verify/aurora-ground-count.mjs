// Prints how many of each ground piece Aurora Ice Bay's ground pass places, and its triangles (node tools/verify/aurora-ground-count.mjs [--where]).
import * as THREE from 'three';
import { groundSpots, bermStations, createGround } from '../../src/world/auroraground.js';

const S = groundSpots();
console.log({ ...Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.length])), bermStations: bermStations().filter((s) => s.ok && s.crest > 0).length });
if (process.argv.includes('--where')) for (const k of ['gravel', 'plates']) console.log(k, S[k].map((s) => `${s.x.toFixed(1)},${s.z.toFixed(1)}`).join('  '));
for (const tier of [null, { name: 'low' }]) {
  const g = createGround({ scene: new THREE.Scene(), tier });
  console.log(tier?.name ?? 'full', g?.triangles, g?.meshes.map((m) => m.geometry.attributes.position.count / 3));
}
