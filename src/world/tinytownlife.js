// =============================================================================
// TINY TOWN (slice 2: life). THE DRAWING of what moves on the toy table when nothing is happening: Clack the wind-up engine by the Depot (he rocks on his wheels and turns to look at the cat), three peg
// passengers waiting on the platforms (they wobble and turn to the cat), the wind-up mouse scuttling its little felt loop (it stops and watches the cat, never bolts), two crossing barriers that dip on
// a slow beat, the pond boat bobbing on its sine, and a bell at each station stop. Where each one IS comes from tinytownlifeplan.js and tinytownlifepose.js, a pure function of the life's one clock T;
// under reduced motion T stays at STILL_T and everything holds still. Toys only: nothing chases, frightens or is hurt; no people, no writing. The sound spots ring EXISTING sounds only.
// Part of the lazy stage (tinytownstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as L from './tinytownlifeplan.js';
import * as Q from './tinytownlifepose.js';
import { POND } from './tinytownplan.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const PEG_PAINT = Object.freeze([0xc8503c, 0x7fa8c8, 0xe4b23c]);

export function createTinytownLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'tinytown:life';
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
  const named = (/** @type {THREE.Object3D} */ o, /** @type {string} */ name) => { o.name = 'tinytown:' + name; group.add(o); return o; };

  // Clack: a red boiler on four wheels with a chimney, a gold dome, a cab and a wind-up key at his back. Faces +z.
  const clack = mark(new THREE.Group());
  part(clack, new THREE.CylinderGeometry(0.4, 0.4, 1.1, 10), 0xc8503c, 0, 0.7, 0.15, [1, 1, 1]).rotation.x = Math.PI / 2;
  part(clack, new THREE.BoxGeometry(0.8, 0.9, 0.55), 0xf2ead6, 0, 0.85, -0.55);
  part(clack, new THREE.CylinderGeometry(0.12, 0.17, 0.35, 8), 0x2a1c14, 0, 1.2, 0.55);
  part(clack, new THREE.SphereGeometry(0.2, 8, 6), 0xe4b23c, 0, 1.15, 0.05);
  for (const sx of [-1, 1]) for (const sz of [-0.35, 0.5]) part(clack, new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10), 0x7a5430, sx * 0.45, 0.22, sz).rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) part(clack, new THREE.SphereGeometry(0.06, 6, 4), 0x2a1c14, sx * 0.14, 0.82, 0.72);
  const key = part(clack, new THREE.BoxGeometry(0.5, 0.1, 0.06), 0xe4b23c, 0, 1.1, -0.88);
  clack.position.set(L.CLACK_SPOT.x, 0, L.CLACK_SPOT.z);
  clack.rotation.y = Math.PI / 2;
  named(clack, 'clack');

  // Three peg passengers: a cone body and a ball head, each in its own paint.
  const pegs = L.TOY_PASSENGERS.map((p, i) => {
    const g = mark(new THREE.Group());
    part(g, new THREE.ConeGeometry(0.28, 0.8, 9), PEG_PAINT[i % 3], 0, 0.4, 0);
    const head = part(g, new THREE.SphereGeometry(0.19, 8, 6), 0xf0d9b5, 0, 0.98, 0);
    part(g, new THREE.SphereGeometry(0.03, 5, 4), 0x1c1410, -0.07, 1.02, 0.17);
    part(g, new THREE.SphereGeometry(0.03, 5, 4), 0x1c1410, 0.07, 1.02, 0.17);
    g.position.set(p.x, 0, p.z);
    named(g, 'passenger' + i);
    return { g, head, face: Math.PI / 2 * (i === 0 ? 1 : 0) + (i === 1 ? Math.PI : 0) };
  });

  // The wind-up mouse: a grey body, pink ears, a curly tail and a small key. Faces +z.
  const mouse = mark(new THREE.Group());
  part(mouse, new THREE.SphereGeometry(0.2, 8, 6), 0xb9b4aa, 0, 0.2, 0, [0.8, 0.7, 1.4]);
  for (const sx of [-1, 1]) part(mouse, new THREE.SphereGeometry(0.08, 6, 4), 0xe9a3a3, sx * 0.1, 0.34, 0.18, [1, 1, 0.4]);
  part(mouse, new THREE.SphereGeometry(0.03, 5, 4), 0x2a1c14, 0, 0.22, 0.4);
  part(mouse, new THREE.CylinderGeometry(0.012, 0.012, 0.4, 4), 0xe9a3a3, 0, 0.14, -0.4).rotation.x = Math.PI / 2;
  const mkey = part(mouse, new THREE.BoxGeometry(0.2, 0.03, 0.03), 0xe4b23c, 0, 0.36, -0.1);
  mouse.scale.setScalar(1.5); // a toy mouse is small, but the cat must see it
  named(mouse, 'mouse');

  // The two crossing barriers: a post and a striped arm hinged at it.
  const arms = L.BARRIER_SPOTS.map((p, i) => {
    const g = mark(new THREE.Group());
    part(g, new THREE.BoxGeometry(0.18, 0.7, 0.18), 0xf2ead6, 0, 0.35, 0);
    const hinge = mark(new THREE.Group());
    hinge.position.set(0, 0.62, 0);
    part(hinge, new THREE.BoxGeometry(1.6, 0.07, 0.07), 0xc8503c, 0.8, 0, 0);
    part(hinge, new THREE.BoxGeometry(0.3, 0.075, 0.075), 0xf2ead6, 1.1, 0, 0);
    g.add(hinge);
    g.position.set(p.x, 0, p.z + 0.9); // beside the felt spine, clear of the path
    named(g, 'barrier' + i);
    return hinge;
  });

  // The pond boat: a cream hull, a red sail. It floats at the east end of the pond (the bridge is at the west).
  const boat = mark(new THREE.Group());
  part(boat, new THREE.BoxGeometry(0.5, 0.18, 1.1), 0xf2ead6, 0, 0.1, 0);
  part(boat, new THREE.CylinderGeometry(0.02, 0.02, 1, 5), 0x7a5430, 0, 0.65, 0.05);
  part(boat, new THREE.ConeGeometry(0.34, 0.8, 3), 0xc8503c, 0, 0.62, -0.2).rotation.y = Math.PI / 2;
  boat.position.set(POND.maxX - 3, 0.06, (POND.minZ + POND.maxZ) / 2);
  named(boat, 'boat');

  const pose = { x: 0, z: 0, yaw: 0, go: false }, bob = { y: 0, roll: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  /** @type {Record<string, number>} */ const noticed = {};
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;
  /** @type {{ x: number, z: number, yaw: number, rock: number } | null} */ let driven = null; // where Clack's story puts him (null: his own spot and his look at the cat)

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    const cw = noticed.clack = driven ? 0 : Q.notice(L.CLACK_SPOT.x, L.CLACK_SPOT.z, cat, Q.NOTICE.clack);
    if (driven) { clack.position.set(driven.x, 0, driven.z); clack.rotation.y = driven.yaw; } // (the story drives him: Clack's story)
    else clack.rotation.y = cat && cw > 0 ? Q.turnToward(Math.PI / 2, Math.atan2(cat.x - L.CLACK_SPOT.x, cat.z - L.CLACK_SPOT.z), cw * 0.8) : Math.PI / 2;
    clack.rotation.z = still ? 0 : Q.clackRock(T) * (driven?.rock ?? 1);
    key.rotation.y = still ? 0 : T * (1 - cw * 0.7) * 1.5; // the wind-up key turns, slower when he looks at the cat
    pegs.forEach((p, i) => {
      const s = L.TOY_PASSENGERS[i], w = noticed['passenger' + i] = Q.notice(s.x, s.z, cat, Q.NOTICE.passenger);
      p.g.rotation.y = cat && w > 0 ? Q.turnToward(p.face, Math.atan2(cat.x - s.x, cat.z - s.z), w) : p.face;
      p.g.rotation.z = still ? 0 : Q.wobble(i, T) * (1 - w * 0.6);
    });
    Q.mousePose(T, pose);
    const mw = noticed.mouse = Q.notice(pose.x, pose.z, cat, Q.NOTICE.mouse);
    mouse.position.set(pose.x, still ? 0 : (pose.go ? Math.abs(Math.sin(T * 9)) * 0.02 : 0), pose.z);
    mouse.rotation.y = cat && mw > 0 && !pose.go ? Q.turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), mw) : pose.yaw;
    mkey.rotation.y = still || !pose.go ? 0 : T * 6;
    arms.forEach((h, i) => { h.rotation.z = 1.1 * (1 - (still ? 0 : Q.barrierDip(i, T))); }); // raised at rest, laid flat as it dips
    if (!still) { const b = Q.boatBob(T); boat.position.y = 0.06 + b.y; boat.rotation.z = b.roll; }
    Q.soundsNear(cat).forEach((i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[i];
      if (pick) audio?.[pick[0]]?.(pick[1]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** Clack's story (src/placestory/tinytown/): `clack(pose)` drives him (rock 0 still .. 1 his own sway), `clack(null)` gives him back to the life. */
    story: {
      clack(/** @type {{ x: number, z: number, yaw: number, rock?: number } | null} */ p) {
        driven = p ? { x: p.x, z: p.z, yaw: p.yaw, rock: p.rock ?? 1 } : null;
        if (!p) { clack.position.set(L.CLACK_SPOT.x, 0, L.CLACK_SPOT.z); clack.rotation.y = Math.PI / 2; }
      },
    },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, mouse: { x: pose.x, z: pose.z, yaw: pose.yaw }, noticed: { ...noticed } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      for (const m of mats.values()) m.dispose();
    },
  };
}
