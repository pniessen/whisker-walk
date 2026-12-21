// =============================================================================
// FJORD HARBOUR (slice 2: life). THE DRAWING of the harbour's ambient life: three gulls on the drying racks, two strolling the east shore, the dipper by Thread Fall's pool and the otter at the
// boathouse door. Where each one IS comes from fjordlifepose.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everyone holds still. Nothing is solid,
// nothing chases, nobody is frightened: the gulls look round and ruffle, the dipper bobs, the otter lifts a paw. Part of the lazy stage (fjordstageb.js); nothing here runs at start-up.
// Draws no random number and reads no clock. The ambient sound is the existing wind, lap and gull layers (audioambient.js, 'fjord'); soundMix() says how near each spot is.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './fjordlifeplan.js';
import * as Q from './fjordlifepose.js';
import { FJORDHARBOUR_GROUND } from './fjordharbourplan.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 7, 5), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.ConeGeometry(r, h, 6), x, y, z, o), hex, 0);

/** A gull (facing +z): a white body, a grey back, a pale tail, a yellow bill; the head and the wings are their own pieces. Metres, about 0.5 long. */
const gullBody = () => merged([ball(0.13, 0, 0.16, 0, 0xf2f2ee, { sz: 1.6, sy: 0.85 }), cone(0.06, 0.2, 0, 0.17, -0.3, 0xe6e6e0, { pitch: -Math.PI / 2 }), K.paint(K.place(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 4), -0.04, 0.05, 0.02), 0xd89a40, 0), K.paint(K.place(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 4), 0.04, 0.05, 0.02), 0xd89a40, 0)]);
const gullHead = () => merged([ball(0.075, 0, 0, 0, 0xf6f6f2), cone(0.025, 0.12, 0, -0.01, 0.1, 0xe8b030, { pitch: Math.PI / 2 }), ball(0.012, -0.04, 0.02, 0.05, 0x1c1410), ball(0.012, 0.04, 0.02, 0.05, 0x1c1410)]);
const gullWing = (/** @type {number} */ s) => K.paint(K.place(new THREE.SphereGeometry(0.1, 6, 4), s * 0.11, 0, -0.02, { sx: 0.35, sy: 0.6, sz: 1.5 }), 0x9aa6b0, 0);
/** The dipper: a small dark-brown round bird with a white bib, a short tail up (facing +z). */
const dipperBody = () => merged([ball(0.07, 0, 0.1, 0, 0x4a3a30, { sz: 1.3 }), ball(0.05, 0, 0.17, 0.08, 0x54443a), ball(0.04, 0, 0.13, 0.12, 0xf0ece4), cone(0.012, 0.05, 0, 0.17, 0.14, 0x2a2420, { pitch: Math.PI / 2 }), cone(0.03, 0.09, 0, 0.14, -0.1, 0x3a2e26, { pitch: -0.9 })]);
/** The otter (facing +z): a long brown body, short legs, a thick tail, a pale chest, a red neckerchief; head and one paw are their own pieces. */
const otterBody = () => merged([ball(0.17, 0, 0.3, 0, 0x6a4a30, { sz: 2.1, sy: 0.9 }), ball(0.14, 0, 0.3, 0.12, 0xb89a74, { sz: 1.2, sy: 0.8 }), cone(0.07, 0.5, 0, 0.18, -0.55, 0x5a3e28, { pitch: -Math.PI / 2 }), ...[-1, 1].flatMap((s) => [K.paint(K.place(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 5), s * 0.1, 0.1, 0.22), 0x5a3e28, 0), K.paint(K.place(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 5), s * 0.1, 0.1, -0.22), 0x5a3e28, 0)]), K.paint(K.place(new THREE.TorusGeometry(0.1, 0.03, 5, 10), 0, 0.38, 0.3, { yaw: Math.PI / 2 }), 0xc43a32, 0)]);
const otterHead = () => merged([ball(0.1, 0, 0, 0, 0x6e4e34, { sz: 1.15 }), ball(0.06, 0, -0.03, 0.09, 0xd2b890), ball(0.025, 0, 0.0, 0.16, 0x1c1410), ball(0.015, -0.05, 0.05, 0.07, 0x1c1410), ball(0.015, 0.05, 0.05, 0.07, 0x1c1410), ball(0.03, -0.07, 0.09, -0.02, 0x5a3e28), ball(0.03, 0.07, 0.09, -0.02, 0x5a3e28)]);
const otterPaw = () => K.paint(K.place(new THREE.CylinderGeometry(0.04, 0.045, 0.22, 5), 0, -0.11, 0), 0x5a3e28, 0);

export function createFjordLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'fjord:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const part = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Object3D} */ parent) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); parent.add(m); return m; };
  const figure = (/** @type {string} */ name) => { const g = mark(new THREE.Group()); g.name = name; group.add(g); return g; };
  const pivot = (/** @type {THREE.Object3D} */ parent, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const g = mark(new THREE.Group()); g.position.set(x, y, z); parent.add(g); return g; };
  const gull = (/** @type {string} */ name) => {
    const g = figure(name); part(gullBody(), g);
    const head = pivot(g, 0, 0.27, 0.2); part(gullHead(), head);
    const wings = [-1, 1].map((s) => { const w = pivot(g, 0, 0.2, 0); part(gullWing(s), w); return w; });
    return { g, head, wings };
  };

  const rack = L.RACK_GULLS.map((_, i) => gull(`fjord:gull:rack:${i}`));
  const shore = L.SHORE_GULLS.map((_, i) => gull(`fjord:gull:shore:${i}`));
  const dipper = figure('fjord:dipper'); part(dipperBody(), dipper);
  dipper.scale.setScalar(1.7);
  const otter = figure('fjord:otter'); part(otterBody(), otter);
  const oHead = pivot(otter, 0, 0.5, 0.36); part(otterHead(), oHead);
  const oPaw = pivot(otter, 0.12, 0.3, 0.3); part(otterPaw(), oPaw);
  otter.scale.setScalar(1.25);

  const base = { x: 0, z: 0, yaw: 0, moving: false, near: false, d: Infinity };
  const rp = { ...base, y: 0, ruffle: 0 }, sp = { ...base }, dp = { ...base, bob: 0 }, op = { ...base, paw: 0 };
  let T = Q.STILL_T, drawn = 0, disposed = false;
  const put = (/** @type {THREE.Object3D} */ o, /** @type {{ x: number, z: number, yaw: number }} */ p, y = 0) => { o.position.set(p.x, FJORDHARBOUR_GROUND.y(p.x, p.z) + y, p.z); o.rotation.y = p.yaw; };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    rack.forEach((f, i) => {
      Q.rackGullPose(i, T, cat, rp); put(f.g, rp, rp.y);
      f.wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * rp.ruffle * 0.5; });
    });
    shore.forEach((f, i) => { Q.shoreGullPose(i, T, cat, sp); put(f.g, sp, still ? 0 : sp.moving ? Math.abs(Math.sin(T * 4 + i)) * 0.012 : 0); f.head.rotation.x = sp.moving ? 0.1 : 0; });
    Q.dipperPose(T, cat, dp); put(dipper, dp, still ? 0 : dp.bob * 0.04);
    dipper.rotation.x = still ? 0 : dp.bob * 0.25;
    Q.otterPose(T, cat, op); put(otter, op);
    oPaw.rotation.x = still ? 0 : -op.paw * 1.3; // a paw lifted in front
    oHead.rotation.x = op.near ? -0.2 : 0.1;
    drawn++;
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, rackGulls: rack.map((f) => ({ x: f.g.position.x, y: f.g.position.y, z: f.g.position.z })), shoreGulls: shore.map((f) => ({ x: f.g.position.x, z: f.g.position.z })), dipper: { x: dipper.position.x, z: dipper.position.z, bob: dp.bob }, otter: { x: op.x, z: op.z, paw: op.paw }, T }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
