// =============================================================================
// SUNSET SAVANNA (slice 2a: life). THE HERDS ON THE PLAIN, in three levels of detail (design 5a): near (under 25 m) a flat-shaded 3-D body, an InstancedMesh per species and no more than 12 in
// all; mid (25 to 70 m) a flat 8-triangle cut-out turned to the camera, an InstancedMesh per species; far (over 70 m) one pooled Points draw of dots. An animal crosses a border by distance
// with a short cross-fade (it grows in and shrinks out, as the trees do). Where an animal IS comes from savannaherd.js poseAt(i, T) alone, so the level changes the picture and never a position.
// T is the herd's own clock: it starts at STILL_T and runs with the walk's frames, but under reduced motion it stays at STILL_T, so the herds hold still (a seeded still frame).
// Also here: the three butterflies over the tall grass (one instanced draw) and the photo subjects (the herd's near animals, read by photo mode as areaLife.spottable).
// Part of the lazy stage (savannastageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as H from './savannaherd.js';
import * as A from './savannaanimals.js';
import { TALL_GRASS_PATCH } from './savannaplan.js';
import { createSavannaWings } from './savannawings.js';

const NAMES = H.SPECIES_NAMES;
const FLAP = 11; // butterfly wing beats a second
/** The labels photo mode and the album show for each species. */
const LABELS = Object.freeze(['a wildebeest', 'a zebra', 'a gazelle']);

/** @typedef {{ near: number, mid: number, far: number }} Counts */

export function createSavannaLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'savanna:herds';
  scene.add(group);

  // ---- the three drawings ---------------------------------------------------------------------------------------------------------
  const nearMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const midMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0xffeedd });
  const nearGeo = NAMES.map((n) => A.nearGeometry(n)), midGeo = NAMES.map((n) => A.midGeometry(n));
  const counts = NAMES.map((n) => H.SPECIES[n].n);
  const mk = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ cap, /** @type {string} */ name) => {
    const im = new THREE.InstancedMesh(g, m, cap);
    im.name = name; im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false;
    im.userData.noMerge = true; im.userData.noCast = true; im.userData.noContactShadow = true;
    group.add(im);
    return im;
  };
  const nearMesh = nearGeo.map((g, i) => mk(g, nearMat, H.LOD.nearCap, `savanna:near-${NAMES[i]}`));
  const midMesh = midGeo.map((g, i) => mk(g, midMat, counts[i], `savanna:mid-${NAMES[i]}`));
  const farPos = new Float32Array(H.HERD_TOTAL * 3), farCol = new Float32Array(H.HERD_TOTAL * 3);
  const farGeo = new THREE.BufferGeometry();
  farGeo.setAttribute('position', new THREE.BufferAttribute(farPos, 3));
  farGeo.setAttribute('color', new THREE.BufferAttribute(farCol, 3));
  const farMat = new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: true, vertexColors: true, fog: true });
  const far = new THREE.Points(farGeo, farMat);
  far.name = 'savanna:far'; far.frustumCulled = false; far.userData.noMerge = true;
  group.add(far);
  const farColor = NAMES.map((n) => new THREE.Color(A.LOOKS[n].coat).multiplyScalar(0.55)); // the far dot's colour, one per species, made once here

  // ---- the butterflies over the tall grass (one instanced pair of wings) --------------------------------------------------------------
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.16, 0, 0.1, 0.16, 0, -0.1, 0, 0, 0, -0.16, 0, -0.1, -0.16, 0, 0.1]), 3));
  wing.computeVertexNormals();
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xf2a23a, side: THREE.DoubleSide });
  const butterflies = mk(wing, wingMat, 3, 'savanna:butterflies');
  butterflies.count = 3;
  const T0 = TALL_GRASS_PATCH;

  const wings = createSavannaWings({ scene, reducedMotion: still, tier: ctx.tier }); // the egret, the guineafowl, the bee and the butterfly (savannawings.js; in the scene, beside the group)

  // ---- photo subjects: every animal, its position kept live; photo mode only reads those within its range of the cat ----------------
  /** @type {{ type: string, label: string, pos: THREE.Vector3 }[]} */ const spottable = H.ANIMALS.map((a) => ({ type: `savanna-${NAMES[a.species]}`, label: LABELS[a.species], pos: new THREE.Vector3() }));

  // ---- per frame ------------------------------------------------------------------------------------------------------------------------
  const o = { x: 0, z: 0, yaw: 0 }, w = { near: 0, mid: 0, far: 0 }, dummy = new THREE.Object3D();
  const nearOf = new Int32Array(3), midOf = new Int32Array(3); // this frame's count per species, reset each frame (no new arrays per frame)
  const dist = new Float32Array(H.ANIMALS.length);
  const rank = /** @type {number[]} */ ([]); // the animals under the near border, nearest first, at most nearCap
  const lastCounts = /** @type {Counts} */ ({ near: 0, mid: 0, far: 0 });
  let T = H.STILL_T, lastCamYaw = 0;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
    if (!still) T += Math.min(dt, 0.1);
    const cx = cat?.x ?? 0, cz = cat?.z ?? 0, camX = camera?.position?.x ?? cx, camZ = camera?.position?.z ?? cz + 1;
    rank.length = 0;
    for (let i = 0; i < H.ANIMALS.length; i++) {
      H.poseAt(i, T, o);
      spottable[i].pos.set(o.x, 0, o.z);
      const d = dist[i] = Math.hypot(o.x - cx, o.z - cz);
      if (d < H.LOD.nearMax) { // the nearest few get the 3-D body: an insertion into a short sorted list
        let k = rank.length;
        while (k > 0 && dist[rank[k - 1]] > d) k--;
        if (k < H.LOD.nearCap) { // shift the tail up one place (a full list drops its last); splice would make a new array each time
          const top = rank.length < H.LOD.nearCap ? rank.length + 1 : rank.length;
          for (let m = top - 1; m > k; m--) rank[m] = rank[m - 1];
          rank[k] = i; rank.length = top;
        }
      }
    }
    nearOf.fill(0); midOf.fill(0);
    let farN = 0;
    lastCamYaw = Math.atan2(camX - cx, camZ - cz);
    for (let i = 0; i < H.ANIMALS.length; i++) {
      const a = H.ANIMALS[i], sp = a.species;
      H.poseAt(i, T, o);
      H.lodWeights(dist[i], w);
      const isNear = rank.includes(i);
      if (!isNear && w.near > 0) { w.near = 0; w.mid = dist[i] < H.LOD.far - H.LOD.band ? 1 : w.mid; } // more than the cap close by: this one stays a cut-out
      const bob = a.kind === 'drinker' ? 0 : Math.abs(Math.sin(T * H.SPECIES[NAMES[sp]].pace * 2.4 + a.phase)) * 0.03;
      if (w.near > 0.02 && nearOf[sp] < H.LOD.nearCap) {
        const dip = a.kind === 'drinker' ? 0.32 + Math.sin(T * 0.5 + a.phase) * 0.05 : 0;
        dummy.position.set(o.x, bob, o.z); dummy.rotation.set(dip, o.yaw, 0, 'YXZ'); dummy.scale.setScalar(w.near);
        dummy.updateMatrix();
        nearMesh[sp].setMatrixAt(nearOf[sp]++, dummy.matrix);
      }
      const half = bare && (i & 1) === 1; // the bare rung draws every other cut-out
      if (w.mid > 0.02 && !half) {
        const face = Math.atan2(camX - o.x, camZ - o.z), hx = Math.sin(o.yaw), hz = Math.cos(o.yaw);
        const side = hx * Math.cos(face) - hz * Math.sin(face) >= 0 ? 1 : -1; // the view's right against the way it heads: which way the profile points
        dummy.position.set(o.x, bob * 0.5, o.z); dummy.rotation.set(0, face, 0); dummy.scale.set(w.mid * side, w.mid, w.mid);
        dummy.updateMatrix();
        midMesh[sp].setMatrixAt(midOf[sp]++, dummy.matrix);
      }
      if (w.far > 0.5) { const k = farN * 3, c = farColor[sp]; farPos[k] = o.x; farPos[k + 1] = 0.9; farPos[k + 2] = o.z; farCol[k] = c.r; farCol[k + 1] = c.g; farCol[k + 2] = c.b; farN++; }
    }
    for (let s = 0; s < 3; s++) {
      nearMesh[s].count = nearOf[s]; nearMesh[s].instanceMatrix.needsUpdate = true;
      midMesh[s].count = midOf[s]; midMesh[s].instanceMatrix.needsUpdate = true;
    }
    farGeo.setDrawRange(0, farN);
    farGeo.attributes.position.needsUpdate = true; farGeo.attributes.color.needsUpdate = true;
    lastCounts.near = nearOf[0] + nearOf[1] + nearOf[2]; lastCounts.mid = midOf[0] + midOf[1] + midOf[2]; lastCounts.far = farN;
    // the butterflies: three little loops over the tall grass; the wings beat while they fly (still, half open, under reduced motion)
    for (let b = 0; b < 3; b++) {
      const ph = b * 2.1, u = still ? ph : T * 0.5 + ph;
      dummy.position.set((T0.minX + T0.maxX) / 2 + Math.sin(u) * 5 + (b - 1) * 2, 0.9 + Math.sin(u * 2.3) * 0.25, (T0.minZ + T0.maxZ) / 2 + Math.cos(u * 0.8) * 2.6);
      dummy.rotation.set(0, u, 0);
      dummy.scale.set(still ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(T * FLAP + ph)), 1, 1);
      dummy.updateMatrix();
      butterflies.setMatrixAt(b, dummy.matrix);
    }
    butterflies.instanceMatrix.needsUpdate = true;
    wings.update(T, cat);
  }
  update(0, 0, undefined, undefined); // the first frame is already drawn

  return {
    update,
    spottable,
    /** Where the leader of species `sp` (0 wildebeest, 1 zebra, 2 gazelle) stands now: the count job's twinkles read it. */
    leader(/** @type {number} */ sp) { H.poseAt(H.LEADERS[sp], T, o); return { x: o.x, z: o.z }; },
    /** What the last frame drew at each level (a test and the picture sheet read it). */
    counts: lastCounts,
    /** Triangles the herds cost this frame: the near bodies, the mid cut-outs (the far dots are none). */
    triangles: () => nearMesh.reduce((n, m, s) => n + m.count * (nearGeo[s].attributes.position.count / 3), 0) + midMesh.reduce((n, m, s) => n + m.count * (midGeo[s].attributes.position.count / 3), 0) + 2 * butterflies.count,
    /** The camera yaw the last frame faced the cut-outs toward (test hook). */
    facing: () => lastCamYaw,
    group, wings,
    dispose() {
      wings.dispose();
      scene.remove(group);
      for (const g of [...nearGeo, ...midGeo, farGeo, wing]) g.dispose();
      for (const m of [nearMat, midMat, farMat, wingMat]) m.dispose();
      for (const m of [...nearMesh, ...midMesh, butterflies]) m.dispose();
    },
  };
}
