// The dry pool's floor of cracked mud (look round two): a field of uneven many-sided plates with dark cracks between them, paler at their curled rims, darker and damper towards the last puddle.
// One flat geometry with vertex colours, laid in the ground plane about the pool's middle (the caller places it). Pure and seeded: the same plates every time. Six triangles a plate.
import * as THREE from 'three';

/** A small seeded random stream, 0 .. 1. @param {number} seed */
function rand(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/**
 * The plates inside `radius`, leaving a hole of `holeR` round the puddle at (hx, hz). Local metres, y up, all at y 0 (the rims a hair higher).
 * @param {number} radius @param {number} hx @param {number} hz @param {number} holeR
 */
export function mudPlates(radius = 2.0, hx = -0.95, hz = 0.35, holeR = 0.8) {
  const r = rand(7), S = 0.52, pos = [], col = [], c = new THREE.Color(), dry = new THREE.Color(0xc08a6a), damp = new THREE.Color(0x8a5641);
  for (let j = -6; j <= 6; j++) {
    for (let i = -6; i <= 6; i++) {
      const x = (i + (j & 1) * 0.5) * S + (r() - 0.5) * S * 0.35, z = j * S * 0.87 + (r() - 0.5) * S * 0.35;
      const d = Math.hypot(x, z), toHole = Math.hypot(x - hx, z - hz);
      if (d > radius || toHole < holeR + 0.12) continue;
      const wet = Math.max(0, 1 - (toHole - holeR) / 1.1), size = S * 0.5 * (0.8 + r() * 0.14) * (1 - 0.18 * wet), turn = r() * 1.05;
      c.copy(dry).lerp(damp, wet * 0.8).offsetHSL(0, 0, (r() - 0.5) * 0.06);
      const rim = c.clone().offsetHSL(0, -0.04, 0.05), mid = c.clone().offsetHSL(0, 0, -0.03); // pale curled rims, a darker dished middle
      const ring = [];
      for (let k = 0; k < 6; k++) { const a = turn + k * Math.PI / 3 + (r() - 0.5) * 0.4, f = size * (0.82 + r() * 0.3); ring.push([x + Math.cos(a) * f, z + Math.sin(a) * f]); }
      for (let k = 0; k < 6; k++) {
        const p = ring[k], q = ring[(k + 1) % 6];
        pos.push(x, 0, z, q[0], 0.004, q[1], p[0], 0.004, p[1]);
        col.push(mid.r, mid.g, mid.b, rim.r, rim.g, rim.b, rim.r, rim.g, rim.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
