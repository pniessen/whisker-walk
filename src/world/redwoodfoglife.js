// =============================================================================
// REDWOOD FOG (slice 2: life). THE DRAWING of what lives in the grove when nothing is happening: the Steller's jay (it hops on the cabin's porch rail, then flies up the trail at a slow pace,
// rests, and flies back; it turns its head to the cat within 9 m), the five banana slugs (yellow, soft, a very slow slide; they lift their eye stalks when the cat is near) and the fog's slow
// rise and fall (never dark, never under the plan's floors). Where each one IS comes from redwoodfoglifeplan.js and redwoodfoglifepose.js, a pure function of the life's one clock T; under
// reduced motion T stays at STILL_T and everything holds still. Nothing chases, frightens or is hurt; no people; no writing. The sound spots ring EXISTING sounds only. The shy deer and the
// creek salamander have no spot in the plan (a count only), so they are not drawn. Part of the lazy stage (redwoodfogstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './redwoodfoglifeplan.js';
import * as Q from './redwoodfoglifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);

/** The jay's body (faces +z): a blue chest and back, a dark crested head, a pale brow, a black beak, a long blue tail; the wings are their own pieces (they open in flight). */
function jayBody() {
  return merged([
    ball(0.13, 0, 0.16, 0, 0x3f6fa8, { sy: 0.95, sz: 1.35 }), // the body
    ball(0.095, 0, 0.3, 0.14, 0x22304a), // the head
    K.paint(K.place(new THREE.ConeGeometry(0.05, 0.16, 5), 0, 0.42, 0.08, { pitch: -0.5 }), 0x22304a, 0), // the crest
    K.paint(K.place(new THREE.ConeGeometry(0.03, 0.12, 5), 0, 0.3, 0.27, { pitch: Math.PI / 2 }), 0x15110e, 0), // the beak
    ball(0.02, -0.06, 0.33, 0.2, 0x0e0a08), ball(0.02, 0.06, 0.33, 0.2, 0x0e0a08), // the eyes
    ball(0.018, -0.05, 0.37, 0.18, 0xdfe8f0), ball(0.018, 0.05, 0.37, 0.18, 0xdfe8f0), // a pale brow
    K.paint(K.place(new THREE.BoxGeometry(0.09, 0.02, 0.3), 0, 0.14, -0.3, { pitch: 0.12 }), 0x2e5a94, 0), // the tail
  ]);
}
/** One wing, hinged at the shoulder (its origin), pointing out along +x (mirrored for the other side). */
function jayWing(/** @type {number} */ side) {
  return K.paint(K.place(new THREE.BoxGeometry(0.3, 0.02, 0.16), side * 0.15, 0, -0.02), 0x2e5a94, 0);
}
/** A banana slug (faces +z): a long soft yellow body with a few brown freckles and two little eye stalks. */
function slugBody() {
  return merged([
    ball(0.1, 0, 0.07, 0, 0xe6c93a, { sx: 0.75, sy: 0.65, sz: 2.4 }),
    ball(0.035, 0.03, 0.05, -0.12, 0x8a6a1e), ball(0.03, -0.04, 0.08, 0.05, 0x8a6a1e), ball(0.025, 0.02, 0.1, 0.16, 0x8a6a1e),
  ]);
}
const stalkGeo = () => merged([
  K.paint(K.place(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 4), -0.025, 0.05, 0), 0xcfae2c, 0), ball(0.014, -0.025, 0.1, 0, 0x2a1c14),
  K.paint(K.place(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 4), 0.025, 0.05, 0), 0xcfae2c, 0), ball(0.014, 0.025, 0.1, 0, 0x2a1c14),
]);

export function createRedwoodfogLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'redwoodfog:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return mark(new THREE.Mesh(g, mat)); };

  // the jay
  const jay = mark(new THREE.Group());
  jay.name = 'redwoodfog:jay';
  jay.add(mesh(jayBody()));
  const wings = [-1, 1].map((s) => { const w = mesh(jayWing(s)); w.position.set(s * 0.1, 0.24, 0); jay.add(w); return w; });
  jay.scale.setScalar(1.6); // a jay is small, but the cat must see it
  group.add(jay);

  // the slugs
  const slugs = L.SLUG_SPOTS.map((_s, i) => {
    const g = mark(new THREE.Group());
    g.name = 'redwoodfog:slug' + i;
    g.add(mesh(slugBody()));
    const stalks = mesh(stalkGeo());
    stalks.position.set(0, 0.04, 0.2);
    g.add(stalks);
    g.scale.setScalar(2); // slugs are small and slow; the trail's markers must be seen
    group.add(g);
    return { g, stalks };
  });

  const jp = { x: 0, y: 0, z: 0, yaw: 0, flying: false, hop: 0 }, sp = { x: 0, z: 0, yaw: 0 }, fog = { near: 0, far: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = Q.STILL_T, S = 0, frames = 0, jayNotice = 0, disposed = false;
  const base = scene.fog instanceof THREE.Fog ? { near: scene.fog.near, far: scene.fog.far } : null;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    Q.jayPose(T, jp);
    jayNotice = jp.flying ? 0 : Q.notice(jp.x, jp.z, cat, Q.NOTICE.jay);
    jay.position.set(jp.x, jp.y + jp.hop, jp.z);
    jay.rotation.y = jayNotice > 0 && cat ? Q.turnToward(jp.yaw, Math.atan2(cat.x - jp.x, cat.z - jp.z), jayNotice) : jp.yaw; // it turns its head to her
    const flap = jp.flying && !still ? Math.sin(T * 14) * 0.7 : 0.1 + jayNotice * 0.05; // wings open and beat in flight, folded at rest
    wings[0].rotation.z = flap; wings[1].rotation.z = -flap;
    slugs.forEach((s, i) => {
      Q.slugPose(i, T, sp);
      s.g.position.set(sp.x, 0, sp.z);
      s.g.rotation.y = sp.yaw;
      s.stalks.scale.y = 0.6 + 0.7 * Q.notice(sp.x, sp.z, cat, Q.NOTICE.slug); // eye stalks lift for the cat
    });
    if (base && scene.fog instanceof THREE.Fog) { Q.fogAt(T, fog, still); scene.fog.near = fog.near; scene.fog.far = fog.far; }
    Q.soundsNear(cat).forEach((i) => {
      const id = L.SOUND_SPOTS[i].id, k = Math.floor(S / (Q.SOUND_PERIOD[/** @type {keyof typeof Q.SOUND_PERIOD} */ (id)] ?? 10) + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[id];
      if (pick) audio?.[pick[0]]?.(pick[1]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, jay: { x: jp.x, y: jp.y, z: jp.z, flying: jp.flying, notice: jayNotice }, slugs: slugs.length, fog: { near: fog.near, far: fog.far } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      if (base && scene.fog instanceof THREE.Fog) { scene.fog.near = base.near; scene.fog.far = base.far; }
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
