// =============================================================================
// CANAL LOCK (slice 2: life). THE DRAWING of the canal's ambient life: six ducks on the towpath's bank, the fishing heron, Tansy the cottage cat and the lock-keeper at the cottage door.
// Where each one IS comes from canallocklifepose.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everyone holds still. Nothing is solid, nothing chases,
// nobody is frightened: the ducks turn their heads, the heron freezes, Tansy lifts her tail, the keeper lifts a hand. Part of the lazy stage (canallockstageb.js); nothing here runs at start-up.
// Draws no random number and reads no clock. The ambient sound is the existing wind and water layers (audioambient.js, 'canallock'); soundMix() says how near each spot is.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './canallocklifeplan.js';
import * as Q from './canallocklifepose.js';
import { CANALLOCK_GROUND } from './canallockground.js';
import { createGateLeaks } from './canallockleaks.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 7, 5), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.ConeGeometry(r, h, 6), x, y, z, o), hex, 0);
const post = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => K.paint(K.place(new THREE.CylinderGeometry(r, r, h, 6), x, y, z), hex, 0);

/** A duck (facing +z): a cream-brown body, a green head, an orange bill. */
const duckBody = () => merged([ball(0.17, 0, 0.2, 0, 0x9a7b55, { sz: 1.4, sy: 0.85 }), ball(0.1, 0, 0.4, 0.2, 0x3f7a4a), cone(0.04, 0.12, 0, 0.38, 0.33, 0xe8a030, { pitch: Math.PI / 2 }), cone(0.07, 0.16, 0, 0.26, -0.28, 0x7a5f40, { pitch: -Math.PI / 2 })]);
/** The heron: tall grey legs, a slim body, a long neck (the head is its own piece, so she can lower it), facing +z. */
const heronBody = () => merged([post(0.02, 0.8, -0.05, 0.4, 0, 0x8a7a50), post(0.02, 0.8, 0.05, 0.4, 0, 0x8a7a50), ball(0.16, 0, 0.95, 0, 0x9aa5ad, { sz: 1.9, sy: 1.1 }), post(0.03, 0.55, 0, 1.2, 0.2, 0xb6bec4), cone(0.05, 0.25, 0, 0.9, -0.38, 0x7c878f, { pitch: -Math.PI / 2 })]);
const heronHead = () => merged([ball(0.06, 0, 0, 0, 0xdfe5e8), cone(0.025, 0.28, 0, -0.01, 0.2, 0xe0b040, { pitch: Math.PI / 2 })]);
/** Tansy: a ginger cat, sitting or walking, facing +z; head and tail are their own pieces. */
const tansyBody = () => merged([ball(0.14, 0, 0.22, 0, 0xd68a3c, { sz: 1.7, sy: 0.9 }), ...[-1, 1].flatMap((s) => [post(0.04, 0.22, s * 0.07, 0.11, 0.17, 0xc67a30), post(0.04, 0.22, s * 0.07, 0.11, -0.17, 0xc67a30)])]);
const tansyHead = () => merged([ball(0.1, 0, 0, 0, 0xdc9444), cone(0.04, 0.09, -0.06, 0.1, 0, 0xc67a30), cone(0.04, 0.09, 0.06, 0.1, 0, 0xc67a30), ball(0.015, -0.035, 0.02, 0.09, 0x1c1410), ball(0.015, 0.035, 0.02, 0.09, 0x1c1410)]);
const tansyTail = () => K.paint(K.place(new THREE.CylinderGeometry(0.025, 0.04, 0.4, 5), 0, 0.2, 0), 0xc67a30, 0);
/** The keeper: a person in a blue coat and a brown hat; one arm is its own piece (she lifts it to wave). Facing +z. */
const keeperBody = () => merged([post(0.07, 0.8, -0.1, 0.4, 0, 0x4a4036), post(0.07, 0.8, 0.1, 0.4, 0, 0x4a4036), K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 7), 0, 1.15, 0), 0x3f6a8c, 0), post(0.05, 0.6, -0.27, 1.15, 0, 0x3f6a8c), ball(0.13, 0, 1.7, 0, 0xd9a98a), K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 8), 0, 1.82, 0), 0x7a5430, 0), K.paint(K.place(new THREE.CylinderGeometry(0.12, 0.13, 0.14, 8), 0, 1.9, 0), 0x7a5430, 0)]);
const keeperArm = () => K.paint(K.place(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 5), 0, -0.3, 0), 0x3f6a8c, 0);

export function createCanalLockLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'canallock:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const part = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Object3D} */ parent) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); parent.add(m); return m; };
  const figure = (/** @type {string} */ name) => { const g = mark(new THREE.Group()); g.name = name; group.add(g); return g; };

  const ducks = L.DUCKS.map((_, i) => { const g = figure(`canallock:duck:${i}`); part(duckBody(), g); return g; });
  const heron = figure('canallock:heron'); part(heronBody(), heron);
  const heronNeck = mark(new THREE.Group()); heronNeck.position.set(0, 1.5, 0.22); heron.add(heronNeck); part(heronHead(), heronNeck);
  const tansy = figure('canallock:tansy'); part(tansyBody(), tansy);
  const tHead = mark(new THREE.Group()); tHead.position.set(0, 0.34, 0.27); tansy.add(tHead); part(tansyHead(), tHead);
  const tTail = mark(new THREE.Group()); tTail.position.set(0, 0.24, -0.3); tansy.add(tTail); part(tansyTail(), tTail);
  const keeper = figure('canallock:keeper'); part(keeperBody(), keeper);
  const arm = mark(new THREE.Group()); arm.position.set(0.27, 1.45, 0); keeper.add(arm); part(keeperArm(), arm);

  const leaks = createGateLeaks({ scene: group, reducedMotion: still, tier: ctx.tier }); // the old lower gate's trickles: one pooled Points inside the life's group (none on the lite and bare rungs)
  const dp = { x: 0, z: 0, yaw: 0, moving: false, near: false, d: Infinity };
  const hp = { ...dp, sway: 0, freeze: 0 }, tp = { ...dp, tail: 0 }, kp = { ...dp, wave: 0 };
  let T = Q.STILL_T, drawn = 0, disposed = false;
  const put = (/** @type {THREE.Object3D} */ o, /** @type {{ x: number, z: number, yaw: number }} */ p, y = 0) => { o.position.set(p.x, CANALLOCK_GROUND.y(p.x, p.z) + y, p.z); o.rotation.y = p.yaw; };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    ducks.forEach((g, i) => { Q.duckPose(i, T, cat, dp); put(g, dp, still ? 0 : dp.moving ? Math.abs(Math.sin(T * 5 + i)) * 0.015 : 0); });
    Q.heronPose(T, cat, hp); put(heron, hp);
    heron.rotation.z = still ? 0 : hp.sway;
    heronNeck.rotation.x = hp.freeze * 0.9; // head lowered as she freezes
    Q.tansyPose(T, cat, tp); put(tansy, tp);
    tTail.rotation.x = -0.3 - tp.tail * 1.1; // tail up when near
    tHead.rotation.y = 0;
    Q.keeperPose(T, cat, kp); put(keeper, kp);
    arm.rotation.z = still ? 0 : -kp.wave * 2.4; // a hand lifted out to the side
    leaks?.update(dt);
    drawn++;
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, ducks: ducks.map((g) => ({ x: g.position.x, z: g.position.z })), heron: { x: hp.x, z: hp.z, freeze: hp.freeze }, tansy: { x: tp.x, z: tp.z, tail: tp.tail }, keeper: { x: kp.x, z: kp.z, wave: kp.wave }, T }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      leaks?.dispose();
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
