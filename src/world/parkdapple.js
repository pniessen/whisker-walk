import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';
import { PARK_BENCHES, PARK_LAMPS, nearWalk, nearHoliday } from './parkbeauty.js';

// City Park beauty round (docs/beauty-backlog.md, PRK-2): dappled sun-through-leaves on the ground in the shadow of the
// ten biggest crowns, the oak with the golden mouse's limb among them. ONE merged mesh (parkDapple) of many small soft
// round spots, varied in size: each a fan of eight, bright at its centre and black at its rim, added over the
// lawn so the edge melts into the grass (the lamp pools' own trick, render/dusk.js). They lie where the crown's shadow
// lies, not under the crown: the sun is fixed and low (render/rig.js SUN_POSITION), so the shadow runs away from it,
// south-east, from the trunk's foot, and the scatter fills that footprint's ellipse. Faint: a spot only lifts the shade a
// little, never up to the sunlit grass. Flat on the ground and noCast: nothing to stand on, no collider, no path changed.
// The scatter is a fixed hash01 draw per tree (no Math.random, no walk stream), so every walk and both co-walkers see the
// same dapples. It is still, so reduced motion changes nothing. It is a day look: render/dusk.js hides anything flagged
// dayOnly, and the low tier builds none.

export const DAPPLE = Object.freeze({ trees: 10, perTree: 20, y: 0.035, strength: 0.12, warm: Object.freeze([1.0, 0.9, 0.66]) });
/** Which way the ground shadow runs per metre of height: away from render/rig.js SUN_POSITION (-36, 15, -24); a test pins it. */
export const DAPPLE_SHADOW = Object.freeze({ x: 36 / 15, z: 24 / 15 });
export const DAPPLE_SIZE = Object.freeze({ min: 0.18, max: 0.5 }); // a spot's rim radius, metres
const RINGS = Object.freeze([[0, 1], [1, 0]]); // radius fraction -> brightness fraction: centre, rim (a middle ring would round the profile, at 16 more triangles a spot)
export const DAPPLE_SEG = 8;
const PER = 1 + DAPPLE_SEG * (RINGS.length - 1); // vertices of one spot: the centre and a ring of eight per further ring
export const DAPPLE_TRIS = DAPPLE_SEG * (1 + 2 * (RINGS.length - 2)); // the centre fan, then two triangles per segment per band
const OAK = Object.freeze({ x: 4.5, z: 27.3 });
// Ground the dapples keep clear of, [x, z, radius]: the fountain and its beds, the pond and its shore, the seat wall and
// the drey, the sign, the boxes, the puddles, and the place job's spots (bench, child, limb, the squirrel's bolt-holes).
export const DAPPLE_KEEP = Object.freeze([
  [0, 20, 6.4], [-14, 2, 8.6], [4.7, 25, 1.2], [6.4, 26, 1.2], [6.5, 27.9, 1.2], [9.65, 27.9, 1.2], [6, 38, 2.6],
  [5, 33, 1.2], [-12, -14, 1.2], [2, 32, 1.5], [-10, -8, 1.4],
  [3, 26, 0.7], [1.5, 27.9, 0.9], [4.8, 27.56, 0.9], [9.5, 33.5, 0.9], [11.5, 21.5, 0.9], [-6.5, 28.5, 0.9], [-1, 34, 0.9], [5.2, 30.2, 0.9],
]);
export const DAPPLE_WALK_CLEAR = 1.9; // from a gravel walk's centre line, past its half-width and the spot's own reach
export const DAPPLE_BENCH_CLEAR = 1.5;
const LAMP_CLEAR = 0.9;

const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) => !(nearWalk(x, z, DAPPLE_WALK_CLEAR + reach) || nearHoliday(x, z)
  || PARK_BENCHES.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < DAPPLE_BENCH_CLEAR + reach)
  || PARK_LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < LAMP_CLEAR + reach)
  || DAPPLE_KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + reach));

// The ten widest crowns (crown radius times the tree's scale) among the scene's trees, the oak always one of them;
// trees under a holiday prop are left out so that decor sits clean. h is the crown centre's height above the ground.
export function dappleTrees(/** @type {THREE.Scene} */ scene) {
  const crowns = (scene.children ?? [])
    .filter((o) => o.userData?.canopy && !nearHoliday(o.position.x, o.position.z))
    .map((o) => ({ x: o.position.x, z: o.position.z, R: o.userData.canopy.r * o.scale.x, s: o.scale.x, h: o.userData.canopy.y * o.scale.x }));
  crowns.sort((a, b) => b.R - a.R || a.x - b.x || a.z - b.z);
  const top = crowns.slice(0, DAPPLE.trees);
  const oak = crowns.find((c) => c.x === OAK.x && c.z === OAK.z);
  if (oak && !top.includes(oak)) top[top.length - 1] = oak;
  return top;
}

/** A crown's shadow on the ground: an ellipse `along` the shadow's run (unit vector ux, uz) and `across` it, centred (cx, cz). */
export function crownShadow(/** @type {ReturnType<typeof dappleTrees>[number]} */ t) {
  const run = Math.hypot(DAPPLE_SHADOW.x, DAPPLE_SHADOW.z); // about three: the sun is some 19 degrees up
  return { cx: t.x + DAPPLE_SHADOW.x * t.h, cz: t.z + DAPPLE_SHADOW.z * t.h, ux: DAPPLE_SHADOW.x / run, uz: DAPPLE_SHADOW.z / run, along: t.R * run, across: t.R };
}

/** The dapples as flat soft spots: centre, radii, yaw and a brightness factor. Same on every call for the same trees. */
export function dappleSpots(/** @type {ReturnType<typeof dappleTrees>} */ trees) {
  /** @type {{ x: number, z: number, hx: number, hz: number, yaw: number, k: number }[]} */ const out = [];
  for (const t of trees) {
    const { cx, cz, ux, uz, along, across } = crownShadow(t);
    const foot = 0.9 + 0.55 * t.s; // just past the mulch ring round the trunk (parkbeauty.js treeFeet)
    for (let i = 0; i < DAPPLE.perTree; i++) {
      const h = (/** @type {number} */ salt) => hash01(t.x + i * 0.37, t.z - i * 0.61, 700 + salt);
      const a = h(1) * Math.PI * 2, d = 0.8 * Math.sqrt(h(2)); // the inner four fifths of the ellipse, so no spot straddles its edge
      const lu = Math.cos(a) * d * along, lv = Math.sin(a) * d * across;
      const x = cx + lu * ux - lv * uz, z = cz + lu * uz + lv * ux;
      const r = DAPPLE_SIZE.min + (DAPPLE_SIZE.max - DAPPLE_SIZE.min) * h(3) * h(3); // many small, a few larger
      if (Math.hypot(x - t.x, z - t.z) < foot + r || !clear(x, z, r)) continue;
      out.push({ x, z, hx: r, hz: r * (0.7 + 0.3 * h(4)), yaw: h(5) * Math.PI, k: 0.55 + 0.45 * h(6) });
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
  const pos = new Float32Array(spots.length * PER * 3), col = new Float32Array(spots.length * PER * 3);
  /** @type {number[]} */ const index = [];
  const [wr, wg, wb] = DAPPLE.warm;
  spots.forEach((s, n) => {
    const b = n * PER, c = Math.cos(s.yaw), si = Math.sin(s.yaw);
    const put = (/** @type {number} */ v, /** @type {number} */ lx, /** @type {number} */ lz, /** @type {number} */ f) => {
      const k = DAPPLE.strength * s.k * f;
      pos.set([s.x + lx * c - lz * si, DAPPLE.y, s.z + lx * si + lz * c], v * 3);
      col.set([wr * k, wg * k, wb * k], v * 3);
    };
    const at = (/** @type {number} */ g, /** @type {number} */ j) => b + 1 + (g - 1) * DAPPLE_SEG + (j % DAPPLE_SEG);
    put(b, 0, 0, RINGS[0][1]);
    for (let g = 1; g < RINGS.length; g++) {
      for (let j = 0; j < DAPPLE_SEG; j++) {
        const an = (j / DAPPLE_SEG) * Math.PI * 2;
        put(at(g, j), Math.cos(an) * s.hx * RINGS[g][0], Math.sin(an) * s.hz * RINGS[g][0], RINGS[g][1]);
      }
    }
    for (let j = 0; j < DAPPLE_SEG; j++) index.push(b, at(1, j + 1), at(1, j));
    for (let g = 1; g < RINGS.length - 1; g++) {
      for (let j = 0; j < DAPPLE_SEG; j++) index.push(at(g, j), at(g, j + 1), at(g + 1, j), at(g, j + 1), at(g + 1, j + 1), at(g + 1, j));
    }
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
