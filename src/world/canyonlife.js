// =============================================================================
// ROCK CANYON (slice 2: life). THE DRAWING of the canyon's animals: the fox kit (the lead), the camel calf resting by its trough and the two far camels, animals only (the spec's D5: no person,
// no ride, no load, no caravan). Where each one IS comes from canyonlifepose.js alone, a pure function of the life's one clock T and the cat's spot; under reduced motion T stays at STILL_T, so
// they hold still at the plan's spots. Within a few metres an animal turns its head toward her (the kit wags too), and a quiet sound from the game's own voices answers when she comes near the
// kit's paws or the calf's breath (the game's own cat voice, the router in catvoice.js, soft and at level 0.2 at most, one per 20 s; the trickle and the lamp's flame have no existing sound, so they stay silent). Nothing is solid,
// nothing chases, nothing is fed. Part of the lazy stage (canyonstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { canyonY } from './canyonplan.js';
import { CAMEL_CALF, FAR_CAMELS } from './rockcanyonlifeplan.js';
import * as Z from './canyonlifepose.js';
import { callVoice } from '../catvoice.js';
import { createSpringRipples } from './canyonspring.js';
import { createGroundStones } from './canyonstones.js';
import { createBigPlants } from './canyonplants.js'; import { createUndergrowth } from './canyonundergrowth.js';
import { createRockDetail } from './canyonrock.js';
import { createLandmarkDetail } from './canyonlandmark.js';
import { createCanyonBirds } from './canyonbirds.js'; import { createLight } from './canyonlight.js';
import { createCanyonWind } from './canyonwind.js';
import { createCanyonGreen } from './canyongreen.js';

/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const limb = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => K.paint(K.place(new THREE.CylinderGeometry(r, r * 0.8, h, 5), x, y, z), hex, 0);

const FOX = 0xc9733a, FOX_PALE = 0xf0dcc0, FOX_DARK = 0x3a2a20, CAMEL = 0xc9a574, CAMEL_DARK = 0x8c6a44;

/** The kit's body (facing +z): a slim body, four thin legs, a long brush of a tail; the head is its own piece (it turns). */
function kitBody() {
  return merged([
    ball(0.17, 0, 0.3, 0, FOX, { sz: 1.7, sy: 0.85 }),
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => limb(0.03, 0.22, sx * 0.09, 0.11, sz * 0.2, FOX_DARK)),
    ball(0.1, 0, 0.3, 0.12, FOX_PALE, { sz: 1.4, sy: 0.7 }), // the pale chest
  ]);
}
function kitHead() {
  return merged([
    ball(0.1, 0, 0, 0.05, FOX), K.paint(K.place(new THREE.ConeGeometry(0.06, 0.16, 6), 0, -0.02, 0.17, { pitch: Math.PI / 2 }), 0xe8c8a0, 0), ball(0.02, 0, -0.02, 0.26, FOX_DARK),
    ball(0.016, -0.05, 0.03, 0.12, FOX_DARK), ball(0.016, 0.05, 0.03, 0.12, FOX_DARK),
    K.paint(K.place(new THREE.ConeGeometry(0.045, 0.14, 4), -0.06, 0.14, 0), FOX, 0), K.paint(K.place(new THREE.ConeGeometry(0.045, 0.14, 4), 0.06, 0.14, 0), FOX, 0), // the big ears
  ]);
}
function kitTail() { return merged([ball(0.07, 0, 0, -0.16, FOX, { sz: 2.6 }), ball(0.05, 0, 0, -0.34, FOX_PALE, { sz: 1.4 })]); }

/** A camel, facing +z (about 1.6 m at the hump for the adult; the calf is a scaled copy): body, hump, four legs, neck and a short tail; the head is its own piece. */
function camelBody() {
  return merged([
    ball(0.5, 0, 1.2, 0, CAMEL, { sz: 1.6, sy: 0.85 }), ball(0.3, 0, 1.78, -0.1, CAMEL_DARK, { sy: 1.1 }), // body and hump
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => limb(0.09, 1.0, sx * 0.28, 0.5, sz * 0.62, CAMEL_DARK)),
    K.paint(K.place(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 6), 0, 1.65, 0.78, { pitch: 0.55 }), CAMEL, 0), // the neck, leaning forward
    ball(0.05, 0, 1.15, -0.92, CAMEL_DARK, { sy: 2 }), // the tail
  ]);
}
function camelHead() {
  return merged([ball(0.15, 0, 0, 0, CAMEL, { sz: 1.5 }), ball(0.09, 0, -0.04, 0.22, 0xd8bc90), ball(0.02, -0.1, 0.05, 0.06, FOX_DARK), ball(0.02, 0.1, 0.05, 0.06, FOX_DARK), ball(0.04, -0.08, 0.14, -0.08, CAMEL_DARK), ball(0.04, 0.08, 0.14, -0.08, CAMEL_DARK)]);
}
const HEAD_AT = Object.freeze({ camel: { y: 2.0, z: 1.05 }, kit: { y: 0.42, z: 0.28 } });

/** A little water trough beside the calf (a working-community object): a low wooden box, open at the top. */
function troughGeo() {
  return merged([K.paint(K.place(new THREE.BoxGeometry(1.1, 0.12, 0.5), 0, 0.3, 0), 0x6b4a2e, 0), K.paint(K.place(new THREE.BoxGeometry(1.1, 0.3, 0.06), 0, 0.15, 0.22), 0x7a5430, 0), K.paint(K.place(new THREE.BoxGeometry(1.1, 0.3, 0.06), 0, 0.15, -0.22), 0x7a5430, 0), K.paint(K.place(new THREE.BoxGeometry(0.06, 0.3, 0.5), 0.52, 0.15, 0), 0x6b4a2e, 0), K.paint(K.place(new THREE.BoxGeometry(0.06, 0.3, 0.5), -0.52, 0.15, 0), 0x6b4a2e, 0)]);
}

/** @typedef {Parameters<typeof callVoice>[0] | null | undefined} AudioLike */

export function createCanyonLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: AudioLike, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'canyon:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Group} */ into) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); into.add(m); return m; };
  const kit = mark(new THREE.Group());
  kit.name = 'canyon:fox-cub';
  mesh(kitBody(), kit);
  const kitHeadM = mesh(kitHead(), kit);
  kitHeadM.position.set(0, HEAD_AT.kit.y, HEAD_AT.kit.z);
  const kitTailM = mesh(kitTail(), kit);
  kitTailM.position.set(0, 0.3, -0.12);
  group.add(kit);
  const trough = mark(new THREE.Group());
  trough.name = 'canyon:trough';
  mesh(troughGeo(), trough);
  trough.position.set(CAMEL_CALF.trough.x, canyonY(CAMEL_CALF.trough.x, CAMEL_CALF.trough.z), CAMEL_CALF.trough.z);
  group.add(trough);
  /** @type {{ who: { route: readonly (readonly Z.Pt[])[] }, g: THREE.Group, head: THREE.Mesh, scale: number, phase: number, pose: Z.Pose }[]} */
  const camels = [];
  const addCamel = (/** @type {{ route: readonly (readonly Z.Pt[])[] }} */ who, /** @type {string} */ name, /** @type {number} */ scale, /** @type {number} */ phase) => {
    const g = mark(new THREE.Group());
    g.name = name;
    mesh(camelBody(), g);
    const head = mesh(camelHead(), g);
    head.position.set(0, HEAD_AT.camel.y, HEAD_AT.camel.z);
    g.scale.setScalar(scale);
    group.add(g);
    camels.push({ who, g, head, scale, phase, pose: { x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 } });
  };
  addCamel(CAMEL_CALF, 'canyon:camel-calf', 0.55, 0);
  if (!bare) FAR_CAMELS.forEach((c, i) => addCamel(c, `canyon:far-camel-${i}`, 1, 20 * (i + 1)));

  const rings = createSpringRipples({ scene: group, reducedMotion: still, tier: ctx.tier }); // the spring's rings (null on a LITE tier)
  const stones = createGroundStones({ scene: group, tier: ctx.tier }); // the loose stones, scree and moss on the ground (canyonstones.js; null on a LITE tier)
  const plants = createBigPlants({ scene: group, reducedMotion: still, tier: ctx.tier }); // the thickets and the trees (canyonplants.js; null on a LITE tier)
  const rock = createRockDetail({ scene: group, tier: ctx.tier }); // the walls' ledges, streaks, cracks, lichen and fallen stone (null on a LITE tier; canyonrock.js)
  const landmark = createLandmarkDetail({ scene: group, tier: ctx.tier }); // the facades' capitals, doorways and pediments, the hall's front, the walls' ribs (null on LITE; canyonlandmark.js)
  const birds = createCanyonBirds({ scene: group, tier: ctx.tier, reducedMotion: still }), light = createLight({ scene: group, tier: ctx.tier }); // the birds and insects (canyonbirds.js) and the light and shade (canyonlight.js); each null on a LITE tier
  const wind = createCanyonWind({ plants, tier: ctx.tier, reducedMotion: still }); // stronger gusts in the crowns (canyonwind.js; null on LITE)
  const green = createCanyonGreen({ scene: group, tier: ctx.tier, reducedMotion: still }); // the oleanders' leaves and flowers, reed at the spring, wormwood on the verges, both swaying (canyongreen.js; null on a LITE tier)
  const under = createUndergrowth({ scene: group, tier: ctx.tier, reducedMotion: still }); // dry-grass drifts, wildflowers, ferns (canyonundergrowth.js; null on LITE)
  const kp = /** @type {Z.Pose} */ ({ x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 });
  let T = Z.STILL_T, drawn = 0, disposed = false, sounds = 0;
  const heard = /** @type {Record<string, number>} */ ({});
  /** A quiet sound from the game's own voices when she comes near a wired spot (once per SOUND_GAP seconds each). */
  function listen(/** @type {number} */ t, /** @type {Z.Pt | undefined} */ cat) {
    if (!cat || !audio) return;
    for (const s of Z.WIRED_SPOTS) {
      const at = s.kind === 'paws' ? kp : camels[0]?.pose;
      if (!at || Math.hypot(cat.x - at.x, cat.z - at.z) > Z.SOUND_NEAR || t < (heard[s.kind] ?? -Infinity) + Z.SOUND_GAP) continue;
      heard[s.kind] = t; sounds++;
      const w = Z.SOUND_WIRING[/** @type {'paws' | 'breath'} */ (s.kind)];
      try { callVoice(audio, 'tabby', { volume: Z.SOUND_LEVEL, pitch: w.pitch }); } catch { /* the walk's audio is optional */ }
    }
  }

  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Z.Pt | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    drawn++; rings?.update(T); plants?.update(T, cat); birds?.update(T, cat); wind?.update(); green?.update(T); under?.update(T, cat);
    Z.kitPose(T, cat, kp);
    const bob = still || !kp.moving ? 0 : Math.abs(Math.sin(T * 9)) * 0.03;
    kit.position.set(kp.x, canyonY(kp.x, kp.z) + bob, kp.z);
    kit.rotation.y = kp.yaw;
    kitHeadM.rotation.y = kp.look * 0.9;
    kitTailM.rotation.y = still ? 0 : kp.wag * Math.sin(T * 10) * 0.5;
    for (const c of camels) {
      Z.camelPose(c.who, T, cat, c.pose, c.phase);
      c.g.position.set(c.pose.x, canyonY(c.pose.x, c.pose.z) + (still || !c.pose.moving ? 0 : Math.abs(Math.sin(T * 2)) * 0.02), c.pose.z);
      c.g.rotation.y = c.pose.yaw;
      c.head.rotation.y = c.pose.look * 0.8;
    }
    listen(t, cat);
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    rings, stones, rock, landmark, birds, plants, light, wind, green, under,
    state: () => ({ frames: drawn, sounds, kit: { x: kp.x, z: kp.z, yaw: kp.yaw, look: kp.look }, camels: camels.map((c) => ({ name: c.g.name, x: c.pose.x, z: c.pose.z, look: c.pose.look })) }),
    dispose() {
      if (disposed) return;
      disposed = true; rings?.dispose(); stones?.dispose(); rock?.dispose(); landmark?.dispose(); plants?.dispose(); birds?.dispose(); light?.dispose(); wind?.dispose(); green?.dispose(); under?.dispose();
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
