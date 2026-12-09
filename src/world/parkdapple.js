import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';
import { PARK_BENCHES, PARK_LAMPS, nearWalk, nearHoliday } from './parkbeauty.js';

// City Park beauty round (docs/beauty-backlog.md, PRK-2): dappled leaf-light on the ground under the ten biggest
// crowns, the oak with the golden mouse's limb among them. ONE merged mesh (parkDapple) of soft warm quads: each a
// four-triangle fan, bright at its centre and black at its rim, added over the lawn, so the edge melts into the grass
// (the lamp pools' own trick, render/dusk.js). Flat on the ground and noCast: nothing to stand on, no collider, no
// path changed. The scatter is a fixed hash01 draw per tree (no Math.random, no walk stream), so every walk and both
// co-walkers see the same dapples. It is still, so reduced motion changes nothing. It is a day look: render/dusk.js
// hides anything flagged dayOnly, and the low tier builds none.

export const DAPPLE = Object.freeze({ trees: 10, perTree: 14, y: 0.035, strength: 0.24, warm: Object.freeze([1.0, 0.88, 0.6]) });
const OAK = Object.freeze({ x: 4.5, z: 27.3 });
// Ground the dapples keep clear of, [x, z, radius]: the fountain and its beds, the pond and its shore, the seat wall and
// the drey, the sign, the boxes, the puddles, and the place job's spots (bench, child, limb, the squirrel's bolt-holes).
export const DAPPLE_KEEP = Object.freeze([
  [0, 20, 6.4], [-14, 2, 8.6], [4.7, 25, 1.2], [6.4, 26, 1.2], [6.5, 27.9, 1.2], [9.65, 27.9, 1.2], [6, 38, 2.6],
  [5, 33, 1.2], [-12, -14, 1.2], [2, 32, 1.5], [-10, -8, 1.4],
  [3, 26, 0.7], [1.5, 27.9, 0.9], [4.8, 27.56, 0.9], [9.5, 33.5, 0.9], [11.5, 21.5, 0.9], [-6.5, 28.5, 0.9], [-1, 34, 0.9], [5.2, 30.2, 0.9],
]);
export const DAPPLE_WALK_CLEAR = 1.9; // from a gravel walk's centre line, past its half-width and the quad's own reach
export const DAPPLE_BENCH_CLEAR = 1.5;
const LAMP_CLEAR = 0.9;

const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) => !(nearWalk(x, z, DAPPLE_WALK_CLEAR + reach) || nearHoliday(x, z)
  || PARK_BENCHES.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < DAPPLE_BENCH_CLEAR + reach)
  || PARK_LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < LAMP_CLEAR + reach)
  || DAPPLE_KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + reach));

// The ten widest crowns (crown radius times the tree's scale) among the scene's trees, the oak always one of them;
// trees under a holiday prop are left out so that decor sits clean.
export function dappleTrees(/** @type {THREE.Scene} */ scene) {
  const crowns = (scene.children ?? [])
    .filter((o) => o.userData?.canopy && !nearHoliday(o.position.x, o.position.z))
    .map((o) => ({ x: o.position.x, z: o.position.z, R: o.userData.canopy.r * o.scale.x, s: o.scale.x }));
  crowns.sort((a, b) => b.R - a.R || a.x - b.x || a.z - b.z);
  const top = crowns.slice(0, DAPPLE.trees);
  const oak = crowns.find((c) => c.x === OAK.x && c.z === OAK.z);
  if (oak && !top.includes(oak)) top[top.length - 1] = oak;
  return top;
}

/** The dapples as flat quads: centre, half-extents and yaw. Same on every call for the same trees. */
export function dappleSpots(/** @type {ReturnType<typeof dappleTrees>} */ trees) {
  /** @type {{ x: number, z: number, hx: number, hz: number, yaw: number, k: number }[]} */ const out = [];
  for (const t of trees) {
    for (let i = 0; i < DAPPLE.perTree; i++) {
      const h = (/** @type {number} */ salt) => hash01(t.x + i * 0.37, t.z - i * 0.61, 700 + salt);
      const a = h(1) * Math.PI * 2;
      const foot = 0.9 + 0.55 * t.s; // just past the mulch ring round the trunk (parkbeauty.js treeFeet)
      const d = foot + Math.sqrt(h(2)) * Math.max(0.5, t.R - foot); // out to the crown's edge
      const hx = 0.36 + 0.4 * h(3), hz = hx * (0.55 + 0.3 * h(4));
      const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!clear(x, z, hx)) continue;
      out.push({ x, z, hx, hz, yaw: h(5) * Math.PI, k: 0.7 + 0.45 * h(6) });
    }
  }
  return out;
}

// Called once from build(), after the trees are planted. `tier` is the walk's quality record (undefined in a bare
// build, which gets the high-tier look); null (nothing added) on the low tier or when there is no tree to shade.
export function addParkDapple(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string } | undefined} */ tier) {
  if (tier?.name === 'low') return null;
  const spots = dappleSpots(dappleTrees(scene));
  if (!spots.length) return null;
  const pos = new Float32Array(spots.length * 15), col = new Float32Array(spots.length * 15);
  /** @type {number[]} */ const index = [];
  const [wr, wg, wb] = DAPPLE.warm;
  spots.forEach((s, n) => {
    const b = n * 5, c = Math.cos(s.yaw), si = Math.sin(s.yaw);
    pos.set([s.x, DAPPLE.y, s.z], b * 3);
    col.set([wr * DAPPLE.strength * s.k, wg * DAPPLE.strength * s.k, wb * DAPPLE.strength * s.k], b * 3);
    // the rim, in increasing angle: +x, +z, -x, -z of the quad's own frame, turned by its yaw
    [[s.hx, 0], [0, s.hz], [-s.hx, 0], [0, -s.hz]].forEach(([lx, lz], j) => pos.set([s.x + lx * c - lz * si, DAPPLE.y, s.z + lx * si + lz * c], (b + 1 + j) * 3));
    for (let j = 0; j < 4; j++) index.push(b, b + 1 + ((j + 1) % 4), b + 1 + j);
  });
  return withLocalUuids('park-dapple', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'parkDapple';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData = { noCast: true, noMerge: true, dressing: true, dayOnly: true };
    scene.add(mesh);
    return mesh;
  });
}
