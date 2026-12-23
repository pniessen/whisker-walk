// =============================================================================
// MANGROVE BOARDWALK (slice 2: life). THE DRAWING of the place's ambient animals: the grey heron at the Heron Bend s post (it stands, turns to look at the cat and steps to a second mark about 2 m off, then
// back), the crabs at their burrows on the mud flat (scenery that scuttles a little way aside, never a target) and four mudskippers that hop beside the burrows. Where each one IS comes from
// mangroveboardwalklifepose.js (from mangroveboardwalklifeplan.js) as a pure function of the life s one clock T; under reduced motion T stays at STILL_T and everything holds still. Animals only: nothing
// chases, hunts, catches, frightens or is hurt, and no prey is registered. The sound spots ring EXISTING sounds only. The keeper cat, the fireflies and the people are the story s (a later slice).
// Part of the lazy stage (mangroveboardwalkstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as L from './mangroveboardwalklifeplan.js';
import * as Q from './mangroveboardwalklifepose.js';
import { heronFigure } from './mangroveboardwalkheron.js';
import { setWaterClock } from './mangroveboardwalkwaterlook.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @typedef {{ root: THREE.Group, head: THREE.Object3D }} Figure */

export function createMangroveBoardwalkLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'mangroveboardwalk:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {Map<number, THREE.Material>} */ const mats = new Map();
  const matOf = (/** @type {number} */ hex) => { let m = mats.get(hex); if (!m) { m = litMaterial(hex, { roughness: 0.9 }); mats.set(hex, m); } return m; };
  const part = (/** @type {THREE.Object3D} */ into, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s = [1, 1, 1]) => {
    geos.push(g);
    const m = mark(new THREE.Mesh(g, matOf(hex)));
    m.position.set(x, y, z); m.scale.set(...s);
    into.add(m);
    return m;
  };
  const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 6);

  /** A grey heron standing on its post-side mark: one joined body with an S-shaped neck and long grey wings, and a head with a yellow dagger bill on its own pivot (mangroveboardwalkheron.js). Faces +z. */
  function heron() {
    const h = heronFigure();
    geos.push(...h.geos);
    h.meshes.forEach(mark);
    mats.set(-1, h.material);
    return /** @type {Figure} */ ({ root: h.root, head: h.head });
  }
  function crab() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.09), 0xd98a62, 0, 0.06, 0, [1.3, 0.55, 1]);
    for (const sz of [-1, 1]) part(root, ball(0.04), 0xe49a70, sz * 0.13, 0.08, 0.07); // two claws, one each side
    for (const sx of [-1, 1]) part(root, ball(0.012), 0x1c1410, sx * 0.04, 0.1, 0.07); // two eyes
    root.add(head);
    root.scale.setScalar(1.6);
    return /** @type {Figure} */ ({ root, head });
  }
  function mudskipper() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.06), 0x8a8a5c, 0, 0.05, 0, [0.7, 0.6, 2]);
    part(root, new THREE.ConeGeometry(0.025, 0.14, 5), 0x7a7a50, 0, 0.05, -0.14).rotation.x = -Math.PI / 2; // the tail
    head.position.set(0, 0.08, 0.1); root.add(head);
    for (const sx of [-1, 1]) part(head, ball(0.02), 0xb8b878, sx * 0.03, 0.03, 0.02); // the raised eyes on top
    root.scale.setScalar(1.7);
    return /** @type {Figure} */ ({ root, head });
  }

  const heronFig = heron();
  heronFig.root.name = 'mangroveboardwalk:heron';
  group.add(heronFig.root);
  const crabs = L.BURROW_ROWS.map((_, i) => { const f = crab(); f.root.name = 'mangroveboardwalk:crab' + i; group.add(f.root); return f; });
  const skippers = Array.from({ length: L.LIFE_COUNTS.mudskippers }, (_, i) => { const f = mudskipper(); f.root.name = 'mangroveboardwalk:mudskipper' + i; group.add(f.root); return f; });

  const pose = { x: 0, z: 0, yaw: 0 }, sk = { x: 0, y: 0, z: 0, yaw: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false, heronNoticed = 0;
  /** @type {number[]} */ const crabNoticed = crabs.map(() => 0);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    setWaterClock(scene, T); // the ripples, the drifting leaves and the fish rings, on the same clock (held still under reduced motion)
    // the heron: a standing bird that turns its head to the cat and steps to its second mark when she is about 2 m off
    const hw = still ? 0 : Q.notice(L.HERON_SPOT.x, L.HERON_SPOT.z, cat, Q.NOTICE.heron);
    heronNoticed = hw;
    Q.heronPose(T, hw, pose);
    heronFig.root.position.set(pose.x, Q.HERON_Y, pose.z);
    heronFig.root.rotation.y = cat && hw > 0 ? Q.turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), hw * 0.8) : pose.yaw;
    heronFig.head.rotation.x = still ? 0 : Math.sin(T * 0.5) * 0.05 - 0.12 * hw;
    crabs.forEach((f, i) => {
      Q.crabPose(i, T, still ? undefined : cat, pose);
      crabNoticed[i] = still ? 0 : Q.notice(L.BURROW_ROWS[i].x, L.BURROW_ROWS[i].z, cat, Q.NOTICE.crab);
      f.root.position.set(pose.x, Q.FLAT_Y, pose.z);
      f.root.rotation.y = pose.yaw;
    });
    skippers.forEach((f, i) => {
      Q.mudskipperPose(i, T, sk);
      f.root.position.set(sk.x, Q.FLAT_Y + sk.y, sk.z);
      f.root.rotation.y = sk.yaw;
    });
    if (!still) { // sound spots: one soft, existing sound every so often while the cat is within earshot (reduced motion keeps the place quiet too)
      const near = new Set(Q.soundsNear(cat));
      L.SOUND_SPOTS.forEach((_s, i) => {
        const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
        if (k === beat[i]) return;
        beat[i] = k;
        const pick = Q.SOUND_OF[i];
        if (pick && near.has(i)) audio?.[pick[0]]?.(pick[1], pick[2]);
      });
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, heron: { x: heronFig.root.position.x, z: heronFig.root.position.z, noticed: heronNoticed }, crabs: crabs.map((f, i) => ({ x: f.root.position.x, z: f.root.position.z, noticed: crabNoticed[i] })), mudskippers: skippers.map((f) => ({ x: f.root.position.x, y: f.root.position.y, z: f.root.position.z })) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
}
