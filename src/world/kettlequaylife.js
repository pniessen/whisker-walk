// =============================================================================
// KETTLE QUAY (slice 2: life). THE DRAWING of the harbour's ambient animals: ten gentle, well-fed strays (a pair on the tea garden's walls, one at the fish corner, one under a bench, two on the
// terraces, a kitten by its sleeping mother, a very old cat by the lane's sunny wall, one on the ferry's deck: they sit, loaf and doze, a few stroll a short way and rest, and each turns its head
// to the cat when she is near; none flees, fights or begs), the gulls on the quay and the pigeons on the terraces (they bob and turn their heads), three swifts high at dusk, and two small boats and
// a far ferry drifting slowly on the strait (scenery: no ride). Where each one IS comes from kettlequaylifepose.js (from istanbulcatslifeplan.js) as a pure function of the life's one clock T; under
// reduced motion T stays at STILL_T and everything holds still. THE SIX SHOPKEEPERS AND THE ROUND OF DOORS are kettlequayfolk.js (the native reader has confirmed the names and lines; this file only hands them the walk's people kit and lets the gull and the garden's strays answer a plate).
// The sound spots ring EXISTING sounds only. Part of the lazy stage (kettlequaystageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './kettlequayplan.js';
import * as L from './istanbulcatslifeplan.js';
import * as Q from './kettlequaylifepose.js';
import { createKettlequayFolk } from './kettlequayfolk.js'; import { tickCrowns } from './kettlequaytrees.js'; // (the plane trees' sway: the walk's clock)
import { createKettlequayWild } from './kettlequaywild.js';
import { createKettlequayUndergrowth } from './kettlequayundergrowth.js';
import { createKettlequayRock } from './kettlequayrock.js'; // the rock-and-bark beauty pass (null on a LITE tier)

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @typedef {{ root: THREE.Group, head: THREE.Object3D, tail?: THREE.Object3D }} Figure */

export function createKettlequayLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, people?: unknown, lodNear?: () => number }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const ground = P.createKettlequayGround();
  const group = new THREE.Group();
  group.name = 'kettlequay:life';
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

  /** A stray: body, head on its own pivot (two ears, two eyes, a pale muzzle), a tail on its own pivot. `pose` sets how it sits. Faces +z; scaled by `k`. */
  function cat(/** @type {typeof Q.CATS[number]} */ c) {
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
    const [fur, pale] = c.coat;
    body.scale.setScalar(c.k); root.add(body);
    const lie = c.pose === 'lie', loaf = c.pose === 'loaf';
    const h = lie ? 0.12 : loaf ? 0.2 : 0.3; // the body's height
    part(body, ball(0.24), fur, 0, h, -0.05, lie ? [1, 0.5, 1.5] : loaf ? [1, 0.8, 1.35] : [0.9, 1.1, 1.15]);
    if (!lie && !loaf) part(body, ball(0.1), pale, 0, 0.3, 0.16, [1, 1.3, 0.6]); // the sitting cat's pale chest
    head.position.set(0, lie ? 0.16 : loaf ? 0.34 : 0.62, lie ? 0.34 : 0.2); body.add(head);
    part(head, ball(0.14), fur, 0, 0, 0, [1, 0.9, 0.95]);
    part(head, ball(0.06), pale, 0, -0.04, 0.1, [1.2, 0.8, 0.8]);
    part(head, ball(0.02), 0x2a1c14, 0, -0.01, 0.15);
    for (const sx of [-1, 1]) { part(head, new THREE.ConeGeometry(0.05, 0.1, 4), fur, sx * 0.09, 0.14, -0.01); part(head, ball(0.018), lie ? fur : 0x1c1410, sx * 0.06, 0.03, 0.12); }
    tail.position.set(0, 0.1, -0.28); body.add(tail);
    part(tail, new THREE.CylinderGeometry(0.035, 0.045, 0.4, 5), fur, 0, 0.02, -0.14).rotation.x = Math.PI / 2 - 0.5;
    return /** @type {Figure} */ ({ root, head, tail });
  }
  /** A gull (white with grey wings and a yellow bill) or a pigeon (blue-grey with a paler neck); faces +z. */
  function bird(/** @type {'gull' | 'pigeon'} */ kind) {
    const root = new THREE.Group(), head = new THREE.Group(), g = kind === 'gull', k = g ? 1.35 : 1;
    root.scale.setScalar(k);
    part(root, ball(0.1), g ? 0xf4f2ee : 0x8c93a0, 0, 0.16, 0, [0.85, 0.85, 1.5]);
    part(root, ball(0.08), g ? 0x9aa2ac : 0x70788a, 0, 0.18, -0.06, [1.25, 0.5, 1.4]); // the folded wings
    part(root, new THREE.ConeGeometry(0.04, 0.16, 4), g ? 0xf4f2ee : 0x70788a, 0, 0.15, -0.2).rotation.x = -Math.PI / 2;
    head.position.set(0, 0.26, 0.1); root.add(head);
    part(head, ball(0.055), g ? 0xf8f6f2 : 0x9aa6bc, 0, 0, 0.02);
    part(head, new THREE.ConeGeometry(0.018, 0.08, 4), g ? 0xe8b830 : 0xd8c8b0, 0, -0.005, 0.1).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) part(head, ball(0.011), 0x1c1410, sx * 0.035, 0.015, 0.06);
    part(root, new THREE.CylinderGeometry(0.01, 0.01, 0.1, 4), g ? 0xe89a50 : 0xc8788a, 0, 0.05, 0.02);
    return /** @type {Figure} */ ({ root, head });
  }
  /** A small boat (a low hull and a little cabin) or the far ferry (long, white, a red band); faces +z, turned by the pose. */
  function boat(/** @type {typeof Q.BOATS[number]} */ b) {
    const root = new THREE.Group(), ferry = b.kind === 'ferry', len = b.len, wide = ferry ? 4.4 : 1.8;
    part(root, new THREE.BoxGeometry(wide, ferry ? 1.6 : 0.7, len), ferry ? 0xf1eee8 : 0x6a7a96, 0, 0.3, 0);
    part(root, new THREE.BoxGeometry(wide + 0.04, 0.3, len + 0.04), ferry ? 0xb8402c : 0xe8e0d0, 0, ferry ? 0.4 : 0.15, 0); // the band
    part(root, new THREE.BoxGeometry(wide * 0.7, ferry ? 1.3 : 0.6, len * (ferry ? 0.6 : 0.3)), ferry ? 0xe8e4de : 0xe8e0d0, 0, ferry ? 1.6 : 0.8, ferry ? -len * 0.05 : -len * 0.1); // the cabin
    return root;
  }
  /** A swift: a small dark body and two long narrow wings. */
  function swift() {
    const root = new THREE.Group(), wings = new THREE.Group();
    part(root, ball(0.1), 0x2a2830, 0, 0, 0, [0.7, 0.6, 1.8]);
    root.add(wings);
    for (const sx of [-1, 1]) part(wings, new THREE.BoxGeometry(0.4, 0.015, 0.1), 0x24222c, sx * 0.24, 0, 0);
    root.scale.setScalar(1.5);
    return root;
  }

  // ---- the cast: the plan's spots; the strays stand on the ground's own height, the boats and swifts are far and high ----------------------------------------------------------------
  const cats = Q.CATS.map((c) => { const f = cat(c); f.root.name = 'kettlequay:cat:' + c.name; group.add(f.root); return { c, f }; });
  const birds = Q.BIRDS.map((b) => { const f = bird(b.kind); f.root.name = 'kettlequay:' + b.name; group.add(f.root); return { b, f }; });
  const boats = bare ? [] : Q.BOATS.map((b) => { const r = boat(b); r.name = 'kettlequay:' + b.name; group.add(r); return r; });
  const swifts = bare ? [] : Array.from({ length: Q.SWIFTS }, (_, i) => { const r = swift(); r.name = 'kettlequay:swift' + i; group.add(r); return r; });

  // the six shopkeepers and the round of doors (kettlequayfolk.js): the people only when the walk hands the people kit
  const rock = createKettlequayRock(ctx);
  const folk = createKettlequayFolk({ scene, people: ctx.people, lodNear: ctx.lodNear, reducedMotion: still, audio, ground });
  const wild = createKettlequayWild({ ground: ground.y, reducedMotion: still, tier: ctx.tier }); // the hedgehogs and the lizard (the nature kit; kettlequaywild.js)
  group.add(wild.object);
  const under = createKettlequayUndergrowth({ scene, tier: ctx.tier, reducedMotion: still }); // the weeds at the railing's foot, the garden entry and the plane trees, the pots' flowers (kettlequayundergrowth.js)
  const pose = { x: 0, z: 0, yaw: 0, go: false }, bp = { x: 0, z: 0, yaw: 0 }, sp = { x: 0, y: 0, z: 0, yaw: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  /** @type {Record<string, number>} */ const noticed = {};
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ catAt) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++; tickCrowns(T, catAt);
    cats.forEach(({ c, f }, i) => {
      if (c.route) Q.routePose(c.route, 0.35, T, i, pose); else { pose.x = c.spot.x; pose.z = c.spot.z; pose.yaw = 0.4 + i; pose.go = false; }
      const w = noticed[c.name] = Math.max(Q.notice(pose.x, pose.z, catAt, Q.NOTICE.cat), c.name.startsWith('garden') ? folk.fx.heads() : 0); // (the tea keeper's plate: the wall's strays turn to her)
      // they turn to look at her, gently; none moves toward or away because of her (nothing here follows, flees or begs)
      const want = catAt && w > 0 && !pose.go ? Q.turnToward(pose.yaw, Math.atan2(catAt.x - pose.x, catAt.z - pose.z), w) : pose.yaw;
      f.root.position.set(pose.x, ground.y(pose.x, pose.z) + (still ? 0 : pose.go ? Math.abs(Math.sin(T * 5 + i)) * 0.015 : 0), pose.z);
      f.root.rotation.y = want;
      const breathe = still ? 0 : Math.sin(T * 1.3 + i) * 0.015;
      f.head.rotation.x = c.pose === 'lie' ? 0.2 : -0.1 * w + breathe;
      if (f.tail) f.tail.rotation.set(0, still ? 0 : Math.sin(T * 1.1 + i * 1.9) * 0.4 * (1 + w), 0);
    });
    birds.forEach(({ b, f }, i) => {
      const w = noticed[b.name] = Q.notice(b.spot.x, b.spot.z, catAt, Q.NOTICE[b.kind]);
      const hd = Q.birdHead(i, T);
      const pl = i === 0 ? folk.plateAt('d3') : null, pull = pl ? folk.fx.gull() : 0; // (the fishmonger's plate: the first gull steps over for a bite and back)
      const gx = pl ? b.spot.x + (pl.x - 1.2 - b.spot.x) * pull : b.spot.x, gz = pl ? b.spot.z + (pl.z - 0.4 - b.spot.z) * pull : b.spot.z;
      f.root.position.set(gx, ground.y(gx, gz) - (still ? 0 : hd.bob), gz);
      const yaw = (b.kind === 'gull' ? 0.5 : 2.2) + i;
      f.root.rotation.y = catAt && w > 0 ? Q.turnToward(yaw, Math.atan2(catAt.x - b.spot.x, catAt.z - b.spot.z), w * 0.8) : yaw;
      f.head.rotation.y = still || w > 0 ? 0 : hd.yaw;
    });
    boats.forEach((r, i) => { Q.boatPose(i, T, bp); r.position.set(bp.x, 0.04, bp.z); r.rotation.y = bp.yaw; });
    swifts.forEach((r, i) => {
      Q.swiftPose(i, T, sp);
      r.position.set(sp.x, sp.y, sp.z);
      r.rotation.y = sp.yaw;
      const flap = still ? 0.05 : Math.sin(T * 14 + i) * 0.4;
      (r.children[1]?.children ?? []).forEach((w, k) => { w.rotation.z = flap * (k ? -1 : 1); });
    });
    folk.update(dt, _t, catAt); under.update(_t, catAt);
    wild.update(still ? 0 : S, catAt ?? null);
    const near = new Set(Q.soundsNear(catAt));
    L.SOUND_SPOTS.forEach((_s, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[i];
      if (pick && near.has(i)) audio?.[pick[0]]?.(pick[1]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The round of doors: E at a lit plate (the eat pose is the walk's: interact answers 'eat'); cat two is lent the same pair of calls, and second() tells the plates it is in the walk. */
    promptAt: folk.promptAt, interact: folk.interact, second: folk.second, folk,
    /** What the last frame shows (a test and the picture sheet read it): each stray's place, how much each noticed the cat, the counts and the frame count. */
    state: () => ({
      frames, noticed: { ...noticed }, cats: cats.map(({ c, f }) => ({ name: c.name, x: f.root.position.x, y: f.root.position.y, z: f.root.position.z, yaw: f.root.rotation.y })),
      wild: wild.animals.map((/** @type {{ x: number, z: number, yaw: number }} */ a) => ({ x: a.x, z: a.z, yaw: a.yaw })), wildInfo: wild.info, birds: birds.length, boats: boats.length, swifts: swifts.length,
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      folk.dispose(); under.dispose();
      wild.dispose();
      rock?.dispose();
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
}
