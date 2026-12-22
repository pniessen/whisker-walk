// =============================================================================
// LAVENDER VALLEY (slice 2: life). THE DRAWING of the valley's ambient life: the apprentice (one unnamed drawn figure: no face detail, no speech; she lifts a hand when the cat comes near), the 80 bees
// (one instanced draw: three swarms, the follow-the-bees leaders, the marked row's settlers and the hive-side cloud; they never sting, chase or come at her), 12 butterflies (one instanced draw),
// the one lizard basking on the stream's bank (it lifts its head to look, it never runs), and four swallows over the rows (one instanced draw). Where each one IS comes from lavenderlifemove.js (from
// lavendervalleylifeplan.js) as a pure function of the life's one clock T; under reduced motion T stays at STILL_T and everything holds still. The sound spots ring EXISTING sounds only. The farmer is never shown.
// Part of the lazy stage (lavenderstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as L from './lavendervalleylifeplan.js';
import * as Q from './lavenderlifemove.js';
import { createLavenderGround } from './lavenderplan.js'; import { tickCrowns } from './lavendertrees.js'; import { tickWind } from './lavenderwind.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const FLAP = 9; // butterfly wing beats a second

export function createLavenderLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'lavender:life';
  scene.add(group);
  const ground = createLavenderGround();
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  const vcMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  /** A small shape in one colour, placed in its parent's frame. */
  const bit = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s = [1, 1, 1], rx = 0) => {
    const out = g.index ? g.toNonIndexed() : g.clone(), c = new THREE.Color(hex), n = out.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    out.setAttribute('color', new THREE.BufferAttribute(a, 3));
    out.deleteAttribute('uv');
    out.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(...s)));
    g.dispose();
    return out;
  };
  const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 6);
  const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); geos.push(g); return g; };
  const meshOf = (/** @type {THREE.BufferGeometry[]} */ parts) => mark(new THREE.Mesh(merged(parts), vcMat));

  // ---- the apprentice: a drawn figure in a straw hat, a blue smock and a linen skirt; no face detail, no name ---------------------------------------------------------------------------
  const apprentice = new THREE.Group(), body = new THREE.Group(), arm = new THREE.Group(), bunch = new THREE.Group();
  apprentice.name = 'lavender:picker';
  body.add(meshOf([
    bit(new THREE.CylinderGeometry(0.2, 0.3, 0.8, 8), 0xe8dfc8, 0, 0.5, 0), // the linen skirt
    bit(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 8), 0x5a7ab0, 0, 1.2, 0), // the blue smock
    bit(ball(0.17), 0xd9a878, 0, 1.65, 0.02), // the head
    bit(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 10), 0xe0c070, 0, 1.78, 0), // the hat's brim
    bit(new THREE.CylinderGeometry(0.17, 0.2, 0.18, 8), 0xe0c070, 0, 1.87, 0), // the hat's crown
    bit(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 8), 0xb04a5a, 0, 1.82, 0), // a ribbon
    bit(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), 0x5a7ab0, -0.24, 1.2, 0), // the other arm, at her side
  ]));
  arm.position.set(0.24, 1.42, 0);
  arm.add(meshOf([bit(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), 0x5a7ab0, 0, -0.22, 0), bit(ball(0.05), 0xd9a878, 0, -0.5, 0)]));
  bunch.position.set(0.14, 0.95, 0.28);
  bunch.add(meshOf([bit(new THREE.CylinderGeometry(0.05, 0.1, 0.5, 6), 0x8a62b8, 0, 0.2, 0), bit(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4), 0x6a8a52, 0, -0.1, 0)]));
  apprentice.add(body, arm, bunch);
  group.add(apprentice);

  // ---- the bees: one instanced draw of tiny striped bodies ---------------------------------------------------------------------------------------------------------------------------
  const nBees = bare ? Q.BEE_TOTAL >> 1 : Q.BEE_TOTAL;
  const beeGeo = merged([bit(ball(0.05), 0xe8b830, 0, 0, 0, [1, 0.9, 1.4]), bit(ball(0.04), 0x2a2218, 0, 0, -0.06, [1, 0.9, 0.8]), bit(new THREE.PlaneGeometry(0.1, 0.05), 0xf4f4f0, 0, 0.05, 0, [1, 1, 1], -Math.PI / 2)]);
  const bees = /** @type {THREE.InstancedMesh} */ (mark(new THREE.InstancedMesh(beeGeo, flat, nBees)));
  bees.name = 'lavender:bees'; bees.frustumCulled = false;
  group.add(bees);

  // ---- butterflies: one instanced pair of wings ---------------------------------------------------------------------------------------------------------------------------------------
  const nButterflies = bare ? L.LIFE_COUNTS.butterflies >> 1 : L.LIFE_COUNTS.butterflies;
  const wingGeo = merged([bit(new THREE.PlaneGeometry(0.2, 0.14), 0xf2e6a0, 0.1, 0, 0), bit(new THREE.PlaneGeometry(0.2, 0.14), 0xf2e6a0, -0.1, 0, 0)]);
  const butterflies = /** @type {THREE.InstancedMesh} */ (mark(new THREE.InstancedMesh(wingGeo, flat, nButterflies)));
  butterflies.name = 'lavender:butterflies'; butterflies.frustumCulled = false;
  group.add(butterflies);

  // ---- the lizard: a small green-grey lizard on the stream's sunny bank, its head on its own pivot --------------------------------------------------------------------------------
  const lizard = new THREE.Group(), lizHead = new THREE.Group();
  lizard.name = 'lavender:lizard';
  lizard.add(meshOf([bit(ball(0.1), 0x7a8a58, 0, 0.07, 0, [1, 0.6, 2]), bit(new THREE.ConeGeometry(0.05, 0.4, 5), 0x6a7a4a, 0, 0.05, -0.34, [1, 1, 1], -Math.PI / 2), bit(ball(0.03), 0x5a6a3a, -0.11, 0.03, 0.1), bit(ball(0.03), 0x5a6a3a, 0.11, 0.03, 0.1)]));
  lizHead.position.set(0, 0.08, 0.18);
  lizHead.add(meshOf([bit(ball(0.06), 0x8a9a62, 0, 0, 0.04, [1, 0.8, 1.3]), bit(ball(0.012), 0x1c1410, -0.04, 0.03, 0.08), bit(ball(0.012), 0x1c1410, 0.04, 0.03, 0.08)]));
  lizard.add(lizHead);
  lizard.position.set(L.LIZARD.x, ground.y(L.LIZARD.x, L.LIZARD.z), L.LIZARD.z);
  group.add(lizard);

  // ---- swallows: one instanced draw of dark little birds with a pale belly ------------------------------------------------------------------------------------------------------
  const swallowGeo = merged([bit(ball(0.1), 0x2c3a5c, 0, 0, 0, [0.8, 0.7, 2]), bit(ball(0.07), 0xf0e6d0, 0, -0.05, 0.05, [0.8, 0.6, 1.4]), bit(new THREE.PlaneGeometry(0.7, 0.16), 0x2c3a5c, 0, 0.02, 0, [1, 1, 1], -Math.PI / 2), bit(new THREE.ConeGeometry(0.04, 0.3, 4), 0x2c3a5c, 0, 0, -0.3, [1, 1, 1], -Math.PI / 2)]);
  const swallows = /** @type {THREE.InstancedMesh} */ (mark(new THREE.InstancedMesh(swallowGeo, flat, L.LIFE_COUNTS.swallows)));
  swallows.name = 'lavender:swallows'; swallows.frustumCulled = false;
  group.add(swallows);

  // ---- per frame ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const ap = /** @type {Q.Pose} */ ({ x: 0, z: 0, yaw: 0, go: false, leg: 0 });
  const bp = { x: 0, y: 0, z: 0 }, fp = { x: 0, y: 0, z: 0, yaw: 0 }, dummy = new THREE.Object3D();
  /** @type {Record<string, number>} */ const noticed = {};
  const beat = Q.SOUND_KEYS.map(() => NaN);
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { T += Math.min(dt, 0.1); S += Math.min(dt, 0.1); }
    frames++; tickCrowns(T, cat); tickWind(T);
    // the apprentice: the round of the cut bunches; she turns to the cat and lifts a hand (a wave, no words) when she is near
    Q.roundPose(T, ap);
    const an = noticed.apprentice = Q.notice(ap.x, ap.z, cat, Q.NOTICE.apprentice);
    apprentice.position.set(ap.x, ground.y(ap.x, ap.z) + (still || !ap.go ? 0 : Math.abs(Math.sin(T * 4)) * 0.03), ap.z);
    apprentice.rotation.y = cat && an > 0 ? Q.turnToward(ap.yaw, Math.atan2(cat.x - ap.x, cat.z - ap.z), an * 0.8) : ap.yaw;
    body.rotation.x = still || ap.go || an > 0.3 ? 0 : 0.16 + Math.sin(T * 1.2) * 0.03; // tending the rows: bent over them while she is at a stop
    arm.rotation.z = an > 0.3 ? -2.4 + (still ? 0 : Math.sin(T * 5) * 0.25) : 0;
    bunch.visible = Q.carrying(ap);
    // the bees
    for (let i = 0; i < nBees; i++) {
      Q.beePose(i, T, cat, bp);
      dummy.position.set(bp.x, ground.y(bp.x, bp.z) + bp.y, bp.z);
      dummy.rotation.set(0, i * 0.7 + (still ? 0 : T * 0.9), 0);
      dummy.updateMatrix();
      bees.setMatrixAt(i, dummy.matrix);
    }
    bees.instanceMatrix.needsUpdate = true;
    // the butterflies
    for (let i = 0; i < nButterflies; i++) {
      Q.butterflyPose(i, T, fp);
      dummy.position.set(fp.x, ground.y(fp.x, fp.z) + fp.y, fp.z);
      dummy.rotation.set(0, fp.yaw, still ? 0.5 : Math.sin(T * FLAP + i * 1.7) * 0.9);
      dummy.updateMatrix();
      butterflies.setMatrixAt(i, dummy.matrix);
    }
    butterflies.instanceMatrix.needsUpdate = true;
    // the lizard: basks; lifts its head to look when she comes near (never runs)
    const ln = noticed.lizard = Q.notice(L.LIZARD.x, L.LIZARD.z, cat, Q.NOTICE.lizard);
    lizard.rotation.y = cat && ln > 0 ? Q.turnToward(0.5, Math.atan2(cat.x - L.LIZARD.x, cat.z - L.LIZARD.z), ln * 0.7) : 0.5;
    lizHead.rotation.x = -0.35 * ln + (still ? 0 : Math.sin(T * 0.7) * 0.03);
    // the swallows
    for (let i = 0; i < L.LIFE_COUNTS.swallows; i++) {
      Q.swallowPose(i, T, fp);
      dummy.position.set(fp.x, ground.y(fp.x, fp.z) + fp.y, fp.z);
      dummy.rotation.set(0, fp.yaw, still ? 0 : Math.sin(T * 0.9 + i) * 0.35);
      dummy.updateMatrix();
      swallows.setMatrixAt(i, dummy.matrix);
    }
    swallows.instanceMatrix.needsUpdate = true;
    // the sound spots
    const near = new Set(Q.soundsNear(cat));
    Q.SOUND_KEYS.forEach((k, i) => {
      const n = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (n === beat[i]) return;
      beat[i] = n;
      const pick = Q.SOUND_OF[k];
      if (pick && near.has(k)) try { audio?.[pick[0]]?.(pick[1], pick[2]); } catch { /* the walk's audio is optional */ }
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, noticed: { ...noticed }, apprentice: { x: apprentice.position.x, z: apprentice.position.z, carrying: bunch.visible, hand: arm.rotation.z }, bees: nBees, butterflies: nButterflies, lizard: { x: lizard.position.x, z: lizard.position.z }, swallows: L.LIFE_COUNTS.swallows }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      vcMat.dispose();
      flat.dispose();
    },
  };
}
