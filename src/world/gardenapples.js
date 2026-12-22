// The Secret Garden, big plants, round two: small apples on the three apple trees. Each apple hangs on the lower flank of a leaf cluster of the kit's broadleaf crown, its centre inside the cluster's skin (about
// three quarters of the cluster's radius from its middle), so it is half in the leaves and touches them all round, and a gust (the leaves lean up to a few centimetres) cannot pull it free.
// The kit builds each crown from a seeded stream (natureplantwoody.js), so the cluster places are found again here with the same stream and the same turn (natureplantbase.js: hash01 of the spot, seed + 0). One instanced draw
// of small low-poly apples (about 6 cm across the stalk end), HIGH and LOW (LOW's crown has three forks and one cluster each, so it gets fewer), none on LITE, no motion, no light, no collider.
import * as THREE from 'three';
import { stream } from './natureplantgeo.js';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const APPLE_RADIUS = 0.08;
const RED = [0xc4372b, 0xd9533a, 0xe0a23a, 0xb82f2c];

/**
 * Apple centres (world metres) for kit broadleaf trees at `spots` (x, z, y, scale), grown with the kit's `seed` on `tier` ('high' or 'low').
 * @param {{ x: number, z: number, y: number, scale: number }[]} spots @param {number} seed @param {'high' | 'low'} tier
 */
export function applePlaces(spots, seed, tier) {
  const hi = tier === 'high', forks = hi ? 4 : 3;
  /** @type {{ x: number, y: number, z: number, hue: number }[]} */ const out = [];
  for (const sp of spots) {
    const rnd = stream(seed * 23 + 13), yaw = hash01(sp.x, sp.z, seed) * TAU, c = Math.cos(yaw), n = Math.sin(yaw), a0 = rnd() * TAU;
    for (let i = 0; i < forks; i++) {
      const a = a0 + (i / forks) * TAU + (rnd() - 0.5) * 0.4, spread = 0.95 + rnd() * 0.4, h = 2.55 + rnd() * 0.4;
      const tx = Math.cos(a) * spread, tz = Math.sin(a) * spread;
      for (let k = 0; k < (hi ? 2 : 1); k++) {
        const r = 0.9 - k * 0.2 + rnd() * 0.1;
        if (k !== 0) continue; // the lower, larger cluster of each fork carries the apples
        const cx = tx + Math.cos(a) * 0.15, cy = h + 0.2, cz = tz + Math.sin(a) * 0.15;
        const angles = hi ? (i % 2 === 0 ? [a - 0.8, a + 0.8] : [a + 0.3]) : [a + 0.2];
        for (const phi of angles) {
          const lx = cx + Math.cos(phi) * r * 0.7, ly = cy - r * 0.52, lz = cz + Math.sin(phi) * r * 0.7;
          out.push({ x: sp.x + sp.scale * (lx * c + lz * n), y: sp.y + sp.scale * ly, z: sp.z + sp.scale * (-lx * n + lz * c), hue: hash01(lx, lz, seed + 3) });
        }
      }
    }
  }
  return out;
}

/**
 * The apples as one instanced mesh per group in `scene`. `groups` are the kit calls' own spots and seeds of the apple trees. Returns { dispose(), stats() }.
 * @param {{ scene: THREE.Scene, tier: string, groups: { spots: { x: number, z: number, y: number, scale: number }[], seed: number }[] }} o
 */
export function createApples({ scene, tier, groups }) {
  const t = tier === 'high' ? 'high' : tier === 'low' ? 'low' : null;
  if (!t) return { dispose() {}, stats: () => ({ triangles: 0, calls: 0 }) };
  const geo = new THREE.IcosahedronGeometry(APPLE_RADIUS, t === 'high' ? 1 : 0), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 });
  const m = new THREE.Matrix4(), col = new THREE.Color(), per = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
  let triangles = 0;
  // one draw per group (the west tree, the two east trees), so no one box reaches into the camera's volume behind the landing
  const meshes = groups.map((g) => {
    const all = applePlaces(g.spots, g.seed, t), mesh = new THREE.InstancedMesh(geo, mat, all.length);
    all.forEach((p, i) => {
      m.makeScale(1, 0.92, 1).setPosition(p.x, p.y, p.z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setHex(RED[Math.floor(p.hue * RED.length) % RED.length]));
    });
    mesh.name = 'garden:apples';
    scene.add(mesh);
    triangles += all.length * per;
    return mesh;
  });
  return { dispose() { for (const mesh of meshes) { scene.remove(mesh); mesh.dispose(); } geo.dispose(); mat.dispose(); }, stats: () => ({ triangles, calls: meshes.length }) };
}
