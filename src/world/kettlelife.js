// =============================================================================
// GEYSER BASIN (slice 2: life). THE DRAWING of the basin's ambient life: two basin cats (the walk's cat shape in a pale dust coat) strolling a few steps along the boards and turning to look at the cat,
// two rangers at their work (one at the hut waves, one on the deck cheers when the cat comes near), two ravens on the deck rail (they lift a little and settle when she hops close), two small birds
// hopping along the loop's north rail and two ground birds pecking facing the mud pots. Where each one IS comes from kettlelifepose.js (from geyserbasinlifeplan.js) as a pure function of the
// life's one clock T; under reduced motion T stays at STILL_T and everything holds still. Nothing chases, hunts, blocks or needs the cat; no words, no names. The sound spots ring EXISTING sounds only
// (the mud pots' soft tick, the geyser's low trill). Part of the lazy stage (kettlestageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as L from './geyserbasinlifeplan.js';
import * as Q from './kettlelifepose.js';
import { createPlume } from './kettleplume.js';
import { makeMist } from './naturedriftmist.js'; // the nature kit's single module (never a barrel in a lazy stage)
import { makeMeadow } from './natureplantmeadow.js'; // the kit's single module, as above
import { POOLS, MUD_POTS, KETTLE_BOUNDS } from './kettleplan.js';
import { rimGrassOk } from './kettleland.js';

/** Where the low steam lies: over each pool (the rainbow pool's is the widest) and the mud pots. */
const MIST_PATCHES = [...POOLS.map((p) => ({ x: p.x, z: p.z, r: p.w ? 5.5 : p.r + 1 })), { x: MUD_POTS.x, z: MUD_POTS.z, r: 3 }];
const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @typedef {{ root: THREE.Group, head: THREE.Object3D, extra?: THREE.Object3D, arms?: THREE.Object3D[] }} Figure */

export function createKettleLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'kettle:life';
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

  /** A basin cat: the cat shape (body, four legs, head with ears, a tail) in a pale dust coat, a darker saddle. Faces +z. */
  function basinCat() {
    const root = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
    part(root, ball(0.2), 0xd8c3a0, 0, 0.3, 0, [0.8, 0.85, 1.6]);
    part(root, ball(0.12), 0xb89c78, 0, 0.4, 0.02, [1, 0.5, 1.4]); // the saddle
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(root, new THREE.CylinderGeometry(0.035, 0.04, 0.24, 5), 0xc9b08a, sx * 0.09, 0.12, sz * 0.2);
    head.position.set(0, 0.46, 0.3); root.add(head);
    part(head, ball(0.11), 0xd8c3a0, 0, 0, 0.04);
    for (const sx of [-1, 1]) { part(head, new THREE.ConeGeometry(0.04, 0.09, 4), 0xc9b08a, sx * 0.07, 0.11, 0.02); part(head, ball(0.018), 0x2a2018, sx * 0.05, 0.02, 0.135); }
    tail.position.set(0, 0.4, -0.3); root.add(tail);
    part(tail, new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5), 0xc9b08a, 0, 0.14, -0.04).rotation.x = -0.4;
    return /** @type {Figure} */ ({ root, head, extra: tail });
  }
  /** A ranger: a cat-sized, friendly figure (round head, hat, two arms that wave); one body, the coat colour is the only change. Faces +z. */
  function ranger(/** @type {number} */ coat, /** @type {number} */ hat) {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, new THREE.CylinderGeometry(0.2, 0.24, 0.62, 8), coat, 0, 0.5, 0);
    for (const sx of [-1, 1]) part(root, new THREE.CylinderGeometry(0.07, 0.07, 0.2, 6), 0x4a3a2c, sx * 0.1, 0.1, 0); // boots
    head.position.set(0, 0.93, 0); root.add(head);
    part(head, ball(0.16), 0xe8c8a0, 0, 0, 0);
    part(head, new THREE.CylinderGeometry(0.25, 0.25, 0.03, 10), hat, 0, 0.1, 0); // the hat brim
    part(head, new THREE.CylinderGeometry(0.13, 0.15, 0.13, 10), hat, 0, 0.17, 0);
    for (const sx of [-1, 1]) part(head, ball(0.02), 0x2a1c14, sx * 0.06, 0.02, 0.145);
    /** @type {THREE.Object3D[]} */ const arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.25, 0.75, 0); root.add(arm);
      part(arm, new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), coat, 0, -0.18, 0);
      part(arm, ball(0.06), 0xe8c8a0, 0, -0.4, 0);
      arm.userData.side = sx; arms.push(arm);
    }
    return /** @type {Figure} */ ({ root, head, arms });
  }
  function raven() {
    const root = new THREE.Group(), wings = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.12), 0x1c1a22, 0, 0.1, 0, [0.8, 0.8, 1.7]);
    head.position.set(0, 0.2, 0.18); root.add(head);
    part(head, ball(0.07), 0x1c1a22, 0, 0, 0);
    part(head, new THREE.ConeGeometry(0.03, 0.12, 4), 0x2a2830, 0, -0.01, 0.1).rotation.x = Math.PI / 2;
    root.add(wings);
    for (const sx of [-1, 1]) { const w = part(wings, new THREE.BoxGeometry(0.03, 0.12, 0.3), 0x24222c, sx * 0.1, 0.12, -0.04); w.userData.side = sx; }
    root.scale.setScalar(1.5);
    return /** @type {Figure} */ ({ root, head, extra: wings });
  }
  /** A small bird (darker look: slate grey and a pale breast) hopping; faces +z. */
  function smallBird(/** @type {number} */ body, /** @type {number} */ breast) {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.055), body, 0, 0.07, 0, [0.9, 0.9, 1.3]);
    part(root, ball(0.04), breast, 0, 0.055, 0.03);
    part(root, new THREE.ConeGeometry(0.025, 0.1, 4), body, 0, 0.09, -0.09).rotation.x = -2.0;
    head.position.set(0, 0.12, 0.05); root.add(head);
    part(head, ball(0.035), body, 0, 0, 0.01);
    part(head, new THREE.ConeGeometry(0.01, 0.05, 4), 0xd8a050, 0, -0.005, 0.06).rotation.x = Math.PI / 2;
    root.scale.setScalar(1.7);
    return /** @type {Figure} */ ({ root, head });
  }

  const plume = createPlume(group, { still, tier: ctx.tier });
  const mist = makeMist({ patches: MIST_PATCHES, y: 0.1, height: 0.9, color: 0xf4f2ea, alpha: 0.3, seed: 7, tier: ctx.tier, reducedMotion: still }); // steam drifting low over the pools and the mud pots (at most six patches, one draw, none at LITE)
  mist.object.name = 'kettle:poolsteam';
  group.add(mist.object);
  const meadow = makeMeadow({ area: KETTLE_BOUNDS, ok: rimGrassOk, count: 850, edge: 1.0, flowers: 0.12, colours: [0xf2d23c, 0xf4f1e6], grass: 0x7a9c4e, height: 1.15, seed: 31, tier: ctx.tier, reducedMotion: still }); // the grass at the rims, soft (the cat walks through it)
  meadow.object.name = 'kettle:meadow';
  group.add(meadow.object);
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const nSmall = bare ? 1 : L.SMALL_BIRDS.length;
  const cats = L.BASIN_CATS.map((_, i) => ({ fig: basinCat(), name: 'kettle:cat' + i, i }));
  const rangers = [{ fig: ranger(0x5c7a4a, 0x7a5c34), spot: L.RANGER_HUT_SPOT, name: 'kettle:ranger-hut', cheer: false }, { fig: ranger(0x4a6a8a, 0x7a5c34), spot: L.RANGER_DECK_SPOT, name: 'kettle:ranger-deck', cheer: true }];
  const ravens = L.RAVENS.map(() => raven());
  const smalls = L.SMALL_BIRDS.slice(0, nSmall).map((_, i) => smallBird(i ? 0x4a4e5c : 0x3c4050, i ? 0xcfc8b8 : 0xe2d8c4));
  const grounds = L.GROUND_BIRDS.map((_, i) => smallBird(i ? 0x6e6256 : 0x5c5248, 0xd8ccb6));
  for (const c of cats) { c.fig.root.name = c.name; group.add(c.fig.root); }
  for (const r of rangers) { r.fig.root.name = r.name; r.fig.root.position.set(r.spot.x, 0, r.spot.z); group.add(r.fig.root); }
  ravens.forEach((f, i) => { f.root.name = 'kettle:raven' + i; group.add(f.root); });
  smalls.forEach((f, i) => { f.root.name = 'kettle:small' + i; group.add(f.root); });
  grounds.forEach((f, i) => { f.root.name = 'kettle:ground' + i; group.add(f.root); });

  const pose = { x: 0, z: 0, yaw: 0, go: false }, bp = { x: 0, y: 0, z: 0, yaw: 0 }, rv = { y: 0, lift: 0, yaw: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  /** @type {Record<string, number>} */ const noticed = {};
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    plume.update(dt);
    mist.update(T, cat);
    meadow.update(T, cat);
    if (!still) T += step;
    frames++;
    for (const c of cats) {
      Q.routePose(Q.catRoute(c.i), Q.SPEED.cat, T, c.i, pose);
      const w = noticed[c.name] = Q.notice(pose.x, pose.z, cat, Q.NOTICE.cat);
      const f = c.fig;
      f.root.position.set(pose.x, still ? 0 : (pose.go ? Math.abs(Math.sin(T * 5 + c.i)) * 0.015 : 0), pose.z);
      f.root.rotation.y = cat && w > 0 ? Q.turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), w) : pose.yaw; // she turns to look; she never comes closer than her route
      f.head.rotation.x = still ? 0 : Math.sin(T * 0.7 + c.i) * 0.05 - 0.1 * w;
      /** @type {THREE.Object3D} */ (f.extra).rotation.z = still ? 0.2 : Math.sin(T * 1.3 + c.i * 2) * (0.25 + 0.3 * w);
    }
    for (const r of rangers) {
      const w = noticed[r.name] = Q.notice(r.spot.x, r.spot.z, cat, Q.NOTICE.ranger);
      const f = r.fig;
      f.root.rotation.y = cat && w > 0 ? Q.turnToward(0, Math.atan2(cat.x - r.spot.x, cat.z - r.spot.z), w) : 0;
      const bounce = !still && r.cheer ? Math.abs(Math.sin(T * 5)) * 0.06 * w : 0;
      f.root.position.y = bounce;
      f.head.rotation.x = still ? -0.1 * w : Math.sin(T * 0.6) * 0.04 - 0.1 * w;
      for (const arm of /** @type {THREE.Object3D[]} */ (f.arms)) {
        const side = /** @type {number} */ (arm.userData.side);
        if (r.cheer) arm.rotation.z = side * (0.3 + (still ? 2.2 : 2.2 + Math.sin(T * 5 + side) * 0.25) * w); // both arms up in a cheer
        else arm.rotation.z = side > 0 ? 0.2 + (still ? 2.4 : 2.4 + Math.sin(T * 6) * 0.3) * w : 0.1; // the right arm waves hello
      }
    }
    ravens.forEach((f, i) => {
      const s = L.RAVENS[i], w = noticed['kettle:raven' + i] = Q.notice(s.x, s.z, cat, Q.NOTICE.raven);
      Q.ravenPose(i, T, still ? 0 : w, rv);
      f.root.position.set(s.x, rv.y, s.z);
      f.root.rotation.y = cat && w > 0 ? Q.turnToward(rv.yaw, Math.atan2(cat.x - s.x, cat.z - s.z), w * 0.5) : rv.yaw;
      f.head.rotation.x = still ? 0 : Math.sin(T * 0.9 + i * 2) * 0.12; // a little preening
      for (const wg of /** @type {THREE.Object3D} */ (f.extra).children) wg.rotation.z = (still ? 0.05 : 0.05 + rv.lift * 1.1) * /** @type {number} */ (wg.userData.side);
    });
    smalls.forEach((f, i) => {
      if (still) { bp.x = L.SMALL_BIRDS[i].x; bp.z = L.SMALL_BIRDS[i].z; bp.y = 0; bp.yaw = Math.PI / 2; } else Q.smallBirdPose(i, T, bp);
      f.root.position.set(bp.x, bp.y, bp.z);
      f.root.rotation.y = bp.yaw;
      f.head.rotation.x = still ? 0 : Math.sin(T * 1.1 + i) * 0.15;
    });
    grounds.forEach((f, i) => {
      const s = L.GROUND_BIRDS[i], w = noticed['kettle:ground' + i] = Q.notice(s.x, s.z, cat, Q.NOTICE.ground);
      f.root.position.set(s.x, 0, s.z);
      f.root.rotation.y = Math.PI + (cat && w > 0 ? Q.turnToward(0, Math.atan2(cat.x - s.x, cat.z - s.z) - Math.PI, w * 0.4) : 0); // facing the mud pots (north)
      f.head.rotation.x = still ? 0.2 : Q.peck(i, T, w);
    });
    const near = new Set(Q.soundsNear(cat));
    L.SOUND_SPOTS.forEach((_s, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[i];
      if (pick && near.has(i)) audio?.[pick[0]]?.(pick[1], pick[2]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): each creature's place and how much it noticed the cat, and the frame count. */
    state: () => ({
      frames, noticed: { ...noticed },
      cats: cats.map((c) => ({ x: c.fig.root.position.x, z: c.fig.root.position.z, yaw: c.fig.root.rotation.y })),
      rangers: rangers.map((r) => ({ x: r.fig.root.position.x, z: r.fig.root.position.z, yaw: r.fig.root.rotation.y })),
      ravens: ravens.map((f) => ({ x: f.root.position.x, y: f.root.position.y, z: f.root.position.z })),
      smallBirds: smalls.map((f) => ({ x: f.root.position.x, z: f.root.position.z })),
      groundBirds: grounds.map((f) => ({ x: f.root.position.x, z: f.root.position.z })),
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      plume.dispose();
      mist.dispose();
      meadow.dispose();
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
}
