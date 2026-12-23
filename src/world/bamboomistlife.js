// =============================================================================
// BAMBOO MIST (slice 2: life). THE DRAWING of the quiet place's ambient life: the heron on its post, two frogs that hop to a lily pad when she comes near, the tabby asleep in her basket on the
// hut's veranda (a basket, a loaf, a twitching ear and tail; she never wakes), and a few mist wisps that drift. Where each one IS comes from bamboomistlifemove.js alone, a pure function of the
// life's one clock T; under reduced motion T stays at STILL_T, so everything holds still. The two sound calls are the game's own (peep, creak). No people; nothing chases or is solid.
// Part of the lazy stage (bamboostageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './bamboomistlifeplan.js';
import * as M from './bamboomistlifemove.js';
import { BOARD_Y, HERON_POST } from './bamboomistplan.js';
import * as LV from './bamboomistleaves.js';
import * as GR from './bamboomistground.js';
import { createBambooBirds } from './bamboobirds.js';
import { createBambooUndergrowth } from './bamboounderstory.js'; // the undergrowth beauty pass: a meadow of woodland grass and ferns (the nature kit)
import { createBambooCorners } from './bamboocorners.js'; // the nature-corners beauty pass (a log, old cut culms, a nest)

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** A soft round dot (white, alpha falling to 0 at the rim) for the wisps. */
const puff = () => { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) + 0.5 - n / 2, Math.floor(i / n) + 0.5 - n / 2) / (n / 2); d.set([255, 255, 255, r >= 1 ? 0 : Math.round(255 * (1 - r) ** 2)], i * 4); } const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.needsUpdate = true; return t; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);

/** The heron's body (grey, standing, facing +z): the breast, a back, two long legs. The neck and head are their own pivot. */
function heronBody() {
  return merged([
    ball(0.2, 0, 0.78, 0, 0x8d98a0, { sy: 1.1, sz: 1.5 }), ball(0.12, 0, 0.84, -0.3, 0x6f7b84, { sz: 1.6 }),
    K.paint(K.place(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 5), -0.07, 0.35, 0.02), 0x5b5648, 0), K.paint(K.place(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 5), 0.07, 0.35, 0.02), 0x5b5648, 0),
    ball(0.045, -0.07, 0.01, 0.04, 0x5b5648, { sy: 0.4, sz: 1.8 }), ball(0.045, 0.07, 0.01, 0.04, 0x5b5648, { sy: 0.4, sz: 1.8 }),
  ]);
}
/** The neck and head: a pale neck rising from the breast (the pivot), a face, a yellow bill and two eyes. */
function heronHead() {
  return merged([
    K.paint(K.place(new THREE.CylinderGeometry(0.035, 0.06, 0.5, 6), 0, 0.25, 0.05), 0xb9c1c7, 0),
    ball(0.075, 0, 0.55, 0.1, 0xe8ecee, { sz: 1.2 }), K.paint(K.place(new THREE.ConeGeometry(0.03, 0.3, 5), 0, 0.54, 0.34, { pitch: Math.PI / 2 }), 0xd9b04a, 0),
    ball(0.016, -0.05, 0.58, 0.14, 0x1c1410), ball(0.016, 0.05, 0.58, 0.14, 0x1c1410),
  ]);
}
/** A frog sitting (facing +z): body, two eyes, back legs. */
function frogBody() {
  return merged([ball(0.1, 0, 0.08, 0, 0x6f9a48, { sy: 0.8, sz: 1.2 }), ball(0.03, -0.05, 0.16, 0.07, 0xe6dfa8), ball(0.03, 0.05, 0.16, 0.07, 0xe6dfa8), ball(0.04, -0.09, 0.04, -0.07, 0x5d8a3c, { sz: 1.6 }), ball(0.04, 0.09, 0.04, -0.07, 0x5d8a3c, { sz: 1.6 })]);
}
/** The tabby, curled asleep (facing +z): a loaf of a body, a tucked head, a nose, an ear, stripes on the back. The swivelling ear and the twitching tail tip are their own pieces. */
function tabbyBody() {
  const fur = 0xb98a54, dark = 0x7a5530;
  return merged([
    ball(0.3, 0, 0.2, 0, fur, { sy: 0.7, sz: 1.15 }), ball(0.17, 0, 0.18, 0.3, fur), ball(0.05, 0, 0.14, 0.45, 0xe6c9c0),
    K.paint(K.place(new THREE.ConeGeometry(0.05, 0.1, 4), -0.09, 0.34, 0.27), fur, 0),
    ball(0.04, 0, 0.38, -0.02, dark, { sx: 3, sy: 0.4, sz: 0.5 }), ball(0.04, 0, 0.36, -0.12, dark, { sx: 2.6, sy: 0.4, sz: 0.5 }), ball(0.04, 0, 0.35, 0.1, dark, { sx: 2.4, sy: 0.4, sz: 0.5 }),
    ball(0.075, 0.26, 0.1, 0.24, fur, { sx: 3, sy: 0.9 }),
  ]);
}
const tabbyEar = () => K.paint(K.place(new THREE.ConeGeometry(0.05, 0.1, 4), 0, 0.05, 0), 0xb98a54, 0);
const tabbyTail = () => ball(0.05, 0, 0, 0, 0x7a5530, { sz: 1.6 });
/** The basket: a woven ring, a rim and a bed in it. */
function basketBody() {
  return merged([K.paint(K.place(new THREE.CylinderGeometry(0.5, 0.42, 0.22, 12, 1, true), 0, 0.11, 0), 0xa9824a, 0), K.paint(K.place(new THREE.TorusGeometry(0.5, 0.04, 5, 14), 0, 0.22, 0, { pitch: Math.PI / 2 }), 0x8a6a38, 0), K.paint(K.place(new THREE.CircleGeometry(0.44, 12), 0, 0.07, 0, { pitch: -Math.PI / 2 }), 0xd9c9a4, 0)]);
}

export function createBambooLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null, audio?: { peep?: (v?: number) => void, creak?: (v?: number) => void } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'bamboo:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {string} */ name) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); m.name = name; return m; };

  // ---- the heron: on the post (the post's top is the plan's height) ----
  const heron = mark(new THREE.Group());
  heron.name = 'bamboo:heron';
  heron.add(mesh(heronBody(), 'bamboo:heron:body'));
  const neck = mark(new THREE.Group());
  neck.position.set(0, 0.88, 0.18);
  neck.add(mesh(heronHead(), 'bamboo:heron:neck'));
  heron.add(neck);
  heron.scale.setScalar(1.25);
  group.add(heron);

  // ---- the frogs ----
  const frogGeo = frogBody();
  const frogs = L.FROGS.map((home, i) => {
    const m = mark(new THREE.Mesh(frogGeo, mat));
    m.name = `bamboo:frog:${i}`;
    m.position.set(home.x, 0, home.z);
    m.rotation.y = Math.atan2(M.FROG_PADS[i].x - home.x, M.FROG_PADS[i].z - home.z);
    group.add(m);
    return { m, home, pad: M.FROG_PADS[i], onPad: false, hopT0: -1, from: { x: home.x, z: home.z }, to: { x: home.x, z: home.z }, pose: { x: home.x, y: 0, z: home.z, yaw: m.rotation.y } };
  });

  // ---- the basket and the tabby ----
  const basket = mesh(basketBody(), 'bamboo:basket');
  basket.position.set(L.BASKET.x, BOARD_Y, L.BASKET.z);
  group.add(basket);
  const tabby = mark(new THREE.Group());
  tabby.name = 'bamboo:tabby';
  tabby.position.set(L.TABBY.x, BOARD_Y + 0.06, L.TABBY.z);
  tabby.rotation.y = -0.6;
  tabby.add(mesh(tabbyBody(), 'bamboo:tabby:body'));
  const ear = mesh(tabbyEar(), 'bamboo:tabby:ear'); ear.position.set(0.09, 0.34, 0.27);
  const tail = mesh(tabbyTail(), 'bamboo:tabby:tail'); tail.position.set(0.3, 0.1, 0.3);
  tabby.add(ear, tail);
  group.add(tabby);

  // ---- the mist wisps: one Points draw of pale puffs ----
  const nW = bare ? 10 : 24, wPos = new Float32Array(nW * 3);
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
  const wispMat = new THREE.PointsMaterial({ map: puff(), size: 2.4, sizeAttenuation: true, color: 0xdfe8e4, transparent: true, opacity: 0.3, depthWrite: false, fog: true }); // a soft round puff: with no map each point drew as a hard grey 2.4 m square (world score 2026-12-22)
  const wisps = mark(new THREE.Points(wispGeo, wispMat));
  wisps.name = 'bamboo:wisps'; wisps.frustumCulled = false;
  group.add(wisps);

  const nLeaves = LV.leafCount(ctx.tier), leaves = nLeaves ? LV.createLeaves(nLeaves, still) : null; // falling bamboo leaves (bamboomistleaves.js): one merged mesh, none on the bare rung
  if (leaves) group.add(leaves.mesh);
  const ground = GR.createGroundDetail(GR.groundKind(ctx.tier)); // the ground's litter, moss, mud and stones (bamboomistground.js): two still meshes, none on the bare rung
  for (const m of ground.meshes) scene.add(m);
  const wild = createBambooBirds({ reducedMotion: still, tier: ctx.tier }); scene.add(wild.birds.object, wild.insects.object); const under = createBambooUndergrowth({ reducedMotion: still, tier: ctx.tier }); scene.add(...under.object); // the undergrowth (bamboounderstory.js), then the egret, the grebe and the dragonflies (bamboobirds.js): in the scene beside the life's group
  const corners = createBambooCorners({ reducedMotion: still, tier: ctx.tier }); scene.add(corners.object); // the four nature corners (bamboocorners.js)
  // ---- per frame ----
  const hp = { x: 0, y: 0, z: 0, yaw: 0, neck: 0, head: 0, near: false }, tp = { breathe: 0, ear: 0, tail: 0, near: false }, wp = { x: 0, y: 0, z: 0 };
  // the story's hooks (src/placestory/bamboo/): where it has put the heron and the tabby (null: their own spots), and the tabby's stretch 0..1
  /** @type {{ x: number, y: number, z: number, yaw: number } | null} */ let heronAt = null;
  /** @type {{ x: number, z: number, yaw: number } | null} */ let tabbyAt = null;
  let stretch = 0;
  let T = M.STILL_T, drawn = 0, disposed = false, lastCroak = M.croakIndex(T), lastPeep = M.peepIndex(T), peeps = 0, croaks = 0;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    drawn++;
    M.heronPose(T, cat, hp);
    heron.position.set(heronAt ? heronAt.x : hp.x, heronAt ? heronAt.y : HERON_POST.h, heronAt ? heronAt.z : hp.z);
    heron.rotation.y = heronAt ? heronAt.yaw : hp.yaw;
    neck.scale.y = 0.55 + 0.45 * hp.neck; neck.rotation.y = hp.head; neck.rotation.x = 0.08 - 0.12 * hp.neck;
    for (const f of frogs) {
      if (!still && f.hopT0 < 0 && M.frogWants(f.onPad, f.home, cat) !== f.onPad) { // she came near (hop out to the pad) or went well away (hop home)
        f.hopT0 = T; f.onPad = !f.onPad;
        f.from = f.onPad ? { x: f.home.x, z: f.home.z } : { x: f.pad.x, z: f.pad.z }; f.to = f.onPad ? { x: f.pad.x, z: f.pad.z } : { x: f.home.x, z: f.home.z };
      }
      if (f.hopT0 >= 0) {
        const u = (T - f.hopT0) / M.LIVE.hopSeconds;
        M.hopPose(f.from, f.to, u, f.pose);
        if (u >= 1) f.hopT0 = -1;
      } else { const at = f.onPad ? f.pad : f.home; f.pose.x = at.x; f.pose.z = at.z; f.pose.y = f.onPad ? 0.06 : 0; }
      f.m.position.set(f.pose.x, f.pose.y, f.pose.z);
      f.m.rotation.y = f.pose.yaw;
    }
    M.tabbyPose(T, cat, tp);
    tabby.scale.set(1, 1 + tp.breathe + stretch * 0.25, 1 + tp.breathe * 0.6 + stretch * 0.35);
    tabby.position.set(tabbyAt ? tabbyAt.x : L.TABBY.x, BOARD_Y + 0.06, tabbyAt ? tabbyAt.z : L.TABBY.z);
    tabby.rotation.y = tabbyAt ? tabbyAt.yaw : -0.6;
    ear.rotation.z = -tp.ear; ear.rotation.y = tp.near ? 0.5 : 0;
    tail.position.z = 0.3 + tp.tail;
    for (let i = 0; i < nW; i++) { M.wispPose(i, T, wp); wPos[i * 3] = wp.x; wPos[i * 3 + 1] = wp.y; wPos[i * 3 + 2] = wp.z; }
    wispGeo.attributes.position.needsUpdate = true; leaves?.update(T);
    if (!still) { wild.birds.update(T, cat); wild.insects.update(T, cat); under.update(T, cat); corners.update(T, cat); }
    if (!still) { // the sound spots: the game's own calls, quiet, and only when she is within earshot
      const c = M.croakIndex(T), p = M.peepIndex(T);
      if (c !== lastCroak) { lastCroak = c; if (c >= 0 && M.croakOk(cat)) { ctx.audio?.creak?.(0.8); croaks++; } }
      if (p !== lastPeep) { lastPeep = p; if (M.peepOk(cat)) { ctx.audio?.peep?.(0.5); peeps++; } }
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The story's hooks: put the heron or the tabby somewhere (null: back to their own spots); the tabby's stretch 0..1. */
    story: {
      heron(/** @type {{ x: number, y: number, z: number, yaw: number } | null} */ at) { heronAt = at; },
      tabby(/** @type {{ x: number, z: number, yaw: number } | null} */ at, /** @type {number} */ k = 0) { tabbyAt = at; stretch = k; },
    },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, heron: { yaw: hp.yaw, neck: hp.neck }, frogs: frogs.map((f) => ({ x: f.pose.x, y: f.pose.y, z: f.pose.z, onPad: f.onPad, hopping: f.hopT0 >= 0 })), tabby: { near: tp.near, ear: tp.ear }, wisps: nW, sounds: { peeps, croaks } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of [...geos, frogGeo, wispGeo]) g.dispose();
      wispMat.map?.dispose(); for (const m of [mat, wispMat]) m.dispose(); leaves?.dispose(); wild.birds.dispose(); wild.insects.dispose(); scene.remove(corners.object); corners.dispose(); for (const m of ground.meshes) scene.remove(m); ground.dispose(); for (const o of under.object) scene.remove(o); under.dispose();
    },
  };
}
