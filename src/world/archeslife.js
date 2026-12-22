// =============================================================================
// ARCHES (slice 2: life). THE DRAWING of the desert's ambient animals: Rusk the bighorn lamb at the first fin's ramp (she walks a short lead route and turns to look at the cat), three bighorn waiting
// on the open slickrock west of the maze (heads up and turned toward the cat when it is near, grazing the rest of the time), a collared lizard doing push-ups on the warm rock, a kit fox who stays
// far and shy up the west slope (she watches and never comes closer), two ravens playing in the wind by the north wall and a canyon wren singing at the fin ends. Where each one IS comes from
// archeslifepose.js (from archeslifeplan.js) as a pure function of the life's one clock T; under reduced motion T stays at STILL_T and everything holds still. Animals only; nothing chases, hunts,
// frightens or is hurt; no rock art, no people. The sound spots ring EXISTING sounds only. Part of the lazy stage (archesstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as L from './archeslifeplan.js';
import * as Q from './archeslifepose.js';
import { applyGroundTier } from './archesground.js'; // the walk's tier trims the ground's beauty pass

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @typedef {{ root: THREE.Group, head: THREE.Object3D, extra?: THREE.Object3D }} Figure */

export function createArchesLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  applyGroundTier(scene, ctx.tier);
  const group = new THREE.Group();
  group.name = 'arches:life';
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

  /** A bighorn (the lamb is smaller, with horn nubs and a pale rump): body, four legs, a head on its own pivot. Faces +z. */
  function sheep(/** @type {boolean} */ lamb) {
    const root = new THREE.Group(), fur = lamb ? 0xc9a679 : 0xa98355, pale = 0xefe3cf, k = lamb ? 0.62 : 1;
    const body = new THREE.Group(); body.scale.setScalar(k); root.add(body);
    part(body, ball(0.5), fur, 0, 0.95, 0, [0.62, 0.62, 1.05]);
    part(body, ball(0.28), pale, 0, 1.0, -0.62, [1, 0.95, 0.8]); // the pale rump
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(body, new THREE.CylinderGeometry(0.06, 0.08, 0.7, 6), 0x7a5c3a, sx * 0.22, 0.35, sz * 0.4);
    const head = new THREE.Group(); head.position.set(0, 1.2, 0.62); body.add(head);
    part(head, ball(0.2), fur, 0, 0.05, 0.12, [0.85, 0.9, 1.2]);
    part(head, ball(0.07), 0x2a1c14, 0, 0.02, 0.38); // the nose
    for (const sx of [-1, 1]) part(head, ball(0.025), 0x1c1410, sx * 0.11, 0.1, 0.26);
    for (const sx of [-1, 1]) {
      if (lamb) part(head, ball(0.06), 0xd9c9a9, sx * 0.1, 0.22, 0.04); // small round horn nubs
      else { const h = part(head, new THREE.TorusGeometry(0.2, 0.05, 6, 10, Math.PI * 1.5), 0xd2c3a2, sx * 0.17, 0.12, 0.0); h.rotation.set(0, sx * Math.PI / 2, sx * 0.4); } // a curled horn
    }
    return /** @type {Figure} */ ({ root, head });
  }
  function lizard() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.1), 0x8a9a52, 0, 0.1, 0, [0.8, 0.6, 1.9]);
    part(root, new THREE.ConeGeometry(0.04, 0.4, 5), 0x8a9a52, 0, 0.08, -0.38).rotation.x = -Math.PI / 2;
    head.position.set(0, 0.13, 0.2); root.add(head);
    part(head, ball(0.07), 0xe0b030, 0, 0.0, 0.05); // a yellow head
    for (const sx of [-1, 1]) part(root, ball(0.035), 0x6a7a3c, sx * 0.09, 0.03, sx * 0.0 + 0.1, [1, 0.5, 1.4]);
    root.scale.setScalar(1.6);
    return /** @type {Figure} */ ({ root, head });
  }
  function fox() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.2), 0xc8a67a, 0, 0.3, 0, [0.7, 0.7, 1.5]);
    part(root, ball(0.14), 0xc8a67a, 0, 0.3, -0.38, [0.8, 0.8, 2.2]); // the tail
    part(root, ball(0.07), 0xf2ead8, 0, 0.3, -0.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(root, new THREE.CylinderGeometry(0.03, 0.04, 0.26, 5), 0x6a4c34, sx * 0.1, 0.13, sz * 0.2);
    head.position.set(0, 0.42, 0.28); root.add(head);
    part(head, ball(0.1), 0xd4b48a, 0, 0, 0.05, [1, 0.9, 1.2]);
    part(head, ball(0.025), 0x1c1410, 0, -0.01, 0.2);
    for (const sx of [-1, 1]) part(head, new THREE.ConeGeometry(0.06, 0.2, 4), 0xd4b48a, sx * 0.07, 0.14, 0); // the big ears
    return /** @type {Figure} */ ({ root, head });
  }
  function raven() {
    const root = new THREE.Group(), wings = new THREE.Group();
    part(root, ball(0.12), 0x1c1a22, 0, 0, 0, [0.8, 0.7, 1.9]);
    part(root, ball(0.07), 0x1c1a22, 0, 0.05, 0.22);
    part(root, new THREE.ConeGeometry(0.03, 0.12, 4), 0x2a2830, 0, 0.04, 0.34).rotation.x = Math.PI / 2;
    root.add(wings);
    for (const sx of [-1, 1]) { const w = part(wings, new THREE.BoxGeometry(0.5, 0.02, 0.22), 0x24222c, sx * 0.3, 0.03, 0); w.userData.side = sx; }
    root.scale.setScalar(1.6);
    return /** @type {Figure} */ ({ root, head: root, extra: wings });
  }
  function wren() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.06), 0x8a5a3a, 0, 0.1, 0, [0.9, 0.9, 1.3]);
    part(root, new THREE.ConeGeometry(0.03, 0.12, 4), 0x6a4430, 0, 0.14, -0.1).rotation.x = -2.0; // the cocked tail
    head.position.set(0, 0.15, 0.06); root.add(head);
    part(head, ball(0.04), 0xe8dcc4, 0, 0, 0.02); // the pale throat and face
    part(head, new THREE.ConeGeometry(0.012, 0.06, 4), 0x4a3424, 0, 0, 0.08).rotation.x = Math.PI / 2;
    root.scale.setScalar(1.8);
    return /** @type {Figure} */ ({ root, head });
  }

  // ---- the cast: the plan's counts, each at the plan's spot ----------------------------------------------------------------------------------------------------
  const cast = [
    { name: 'rusk', kind: 'rusk', fig: sheep(true), route: Q.RUSK_ROUTE, speed: Q.SPEED.rusk, reach: Q.NOTICE.rusk, which: 0 },
    ...L.HERD.map((s, i) => ({ name: 'bighorn' + i, kind: 'bighorn', fig: sheep(false), route: [s], speed: 1, reach: Q.NOTICE.bighorn, which: i })),
    ...L.LIZARDS.map((s, i) => ({ name: 'lizard' + i, kind: 'lizard', fig: lizard(), route: [s], speed: 1, reach: Q.NOTICE.lizard, which: i })),
    { name: 'fox', kind: 'fox', fig: fox(), route: Q.FOX_ROUTE, speed: Q.SPEED.fox, reach: Q.NOTICE.fox, which: 0 },
  ];
  for (const c of cast) { c.fig.root.name = 'arches:' + c.name; group.add(c.fig.root); }
  const ravens = L.RAVENS.map((_, i) => { const f = raven(); f.root.name = 'arches:raven' + i; group.add(f.root); return f; });
  const wrenFig = wren();
  wrenFig.root.name = 'arches:wren';
  group.add(wrenFig.root);

  const pose = { x: 0, z: 0, yaw: 0, go: false }, rp = { x: 0, y: 0, z: 0, yaw: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;
  /** @type {Record<string, number>} */ const noticed = {};
  /** @type {Record<string, { x: number, z: number, yaw: number, go?: boolean }>} */ const placed = {}; // the story's hand (placestory/arches): where it has sent Rusk or one of the herd, by name

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    for (const c of cast) {
      const hand = placed[c.name];
      if (hand) { pose.x = hand.x; pose.z = hand.z; pose.yaw = hand.yaw; pose.go = !!hand.go; } else Q.routePose(c.route, c.speed, T, c.which, pose);
      const w = noticed[c.name] = Q.notice(pose.x, pose.z, cat, c.reach);
      const f = c.fig;
      // the fox is shy: she keeps to her own short route up the slope and only turns to watch; she never comes closer (nothing here chases or frightens)
      const yaw = cat && w > 0 && c.kind !== 'lizard' ? Q.turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), w) : pose.yaw;
      const bob = still ? 0 : (pose.go ? Math.abs(Math.sin(T * 6 + c.which)) * 0.03 : 0);
      f.root.position.set(pose.x, bob, pose.z);
      f.root.rotation.y = yaw;
      // heads: up when the cat is near, grazing (down) the rest of the time; the lizard's push-ups lift its front
      if (c.kind === 'bighorn') f.head.rotation.x = still ? 0.35 * (1 - w) : (0.35 + 0.1 * Math.sin(T * 0.9 + c.which * 2)) * (1 - w);
      else if (c.kind === 'lizard') f.root.rotation.x = still ? 0 : -Math.max(0, Math.sin(T * 2.4)) * 0.35 * (Math.sin(T * 0.25) > -0.3 ? 1 : 0);
      else f.head.rotation.x = still ? 0 : -0.2 * w + Math.sin(T * 0.8 + c.which) * 0.05;
    }
    ravens.forEach((f, i) => {
      Q.ravenPose(i, T, rp);
      f.root.position.set(rp.x, rp.y, rp.z);
      f.root.rotation.y = rp.yaw;
      const flap = still ? 0.1 : Math.sin(T * 5 + i) * 0.35 * (Math.sin(T * 0.6 + i * 1.7) > 0.2 ? 1 : 0.2); // a few flaps, then a long glide
      for (const w of /** @type {THREE.Object3D} */ (f.extra).children) w.rotation.z = flap * /** @type {number} */ (w.userData.side);
    });
    const ws = Q.wrenSpot(T);
    wrenFig.root.position.set(ws.x, 0.05, ws.z);
    const wn = noticed.wren = Q.notice(ws.x, ws.z, cat, Q.NOTICE.wren);
    wrenFig.root.rotation.y = cat && wn > 0 ? Q.turnToward(0.8, Math.atan2(cat.x - ws.x, cat.z - ws.z), wn) : 0.8;
    wrenFig.head.rotation.x = still ? -0.3 : -0.3 + Math.sin(T * 6) * 0.08 * (wn > 0 ? 1 : 0.4); // head back, singing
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
    /** The story's hand (docs/story-host.md): `place(name, at)` sends 'rusk' or 'bighorn0'..'bighorn2' to a spot (yaw in radians, go: walking); `place(name, null)` gives them back to their own route. */
    story: { place(/** @type {string} */ name, /** @type {{ x: number, z: number, yaw: number, go?: boolean } | null} */ at) { if (at) placed[name] = at; else delete placed[name]; } },
    /** What the last frame shows (a test and the picture sheet read it): each walker's place and how much it noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, animals: cast.map((c) => ({ name: c.name, x: c.fig.root.position.x, z: c.fig.root.position.z, yaw: c.fig.root.rotation.y })), ravens: ravens.map((f) => ({ x: f.root.position.x, y: f.root.position.y, z: f.root.position.z })), wren: { x: wrenFig.root.position.x, z: wrenFig.root.position.z } }),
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
