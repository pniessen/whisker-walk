// Counts the Tulip Polder's whole scene (draws and triangles, shadow stand-ins apart) with the cat at a few spots. node tools/verify/polder-tris-probe.mjs
import * as THREE from 'three';
import { loadPolderStages } from '../../src/world/polderstages.js';
import { build } from '../../src/world/polder.js';

await loadPolderStages();
for (const q of ['high', { name: 'low', rung: 3 }]) {
  const s = new THREE.Scene(), a = build(s, { water: { quality: q } }), life = a.life({ reducedMotion: false, tier: q });
  for (const [x, z] of [[50, 44], [0, 40], [-30, 42]]) {
    life.update(0.1, 1, { x, z });
    let draws = 0, tris = 0, shade = 0;
    s.traverse((o) => {
      const m = /** @type {THREE.InstancedMesh} */ (o);
      if (!m.isMesh || !m.visible) return;
      const g = m.geometry, t = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);
      if (/shadow$/.test(m.name)) { shade += t; return; }
      draws++; tris += t;
    });
    console.log(typeof q === 'string' ? q : 'low', x, z, 'draws', draws, 'tris', Math.round(tris), 'shade', Math.round(shade));
  }
}
process.exit(0);
