import { it } from 'vitest';
import * as THREE from 'three';
import * as B from '../src/world/terracesbirds.js';
it('p', () => {
  const s = new THREE.Scene(); const w = B.createTerracesBirds({ scene: s, tier: null, reducedMotion: false });
  const out = [];
  for (let t = 0; t < 60; t += 1 / 30) { w.update(1 / 30, 0, { x: 0, z: 26 }); if (Math.abs(t * 0.5 - Math.round(t * 0.5)) < 0.02 && Math.round(t) % 3 === 0) { const b = w.condor.birds[0]; out.push(`${t.toFixed(0)}: ${b.x.toFixed(1)},${b.y.toFixed(1)},${b.z.toFixed(1)}`); } }
  throw new Error(out.join(' | '));
});
