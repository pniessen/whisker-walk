// =============================================================================
// HARVEST HOLLOW (slice 2: life). THE DRAWING of the hollow's ambient life: the falling leaves (one pooled Points draw), Burdock the hedgehog under the great oak (humming, looking up at the
// tree, then at the cat within 10 m, with the apple in a bubble over her) and the squirrel on its orchard branch (watching the cat, flicking its tail, never coming down). Where each one IS
// comes from hollowlifeplan.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everything holds still. Nothing is solid, nothing chases.
// Part of the lazy stage (hollowstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './hollowlifeplan.js';
import { createHollowFauna } from './hollowfauna.js'; import { createHollowWeather } from './hollowweather.js'; // the kit's birds and insects; the kit's leaves and mist

const BUBBLE_ICON = Object.freeze({ apple: '\u{1F34E}', acorn: '\u{1F330}', leaf: '\u{1F342}' });
const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);

/** Burdock's round body: a dark brown ball of spines (a few dozen cones out of it), four stubby feet. Facing +z; the head is its own geometry (it looks up and round). */
function burdockBody() {
  const R = L.BURDOCK.radius, parts = [ball(R, 0, R * 1.0, -0.04, 0x6b4a2e, { sy: 0.92, sz: 1.12 })];
  for (let i = 0; i < 30; i++) { // spines: seeded round the back and sides (never the face side)
    const a = (i / 30) * Math.PI * 2 * 1.618 % (Math.PI * 2), e = 0.15 + ((i * 0.37) % 1) * 1.1;
    const c = K.paint(new THREE.ConeGeometry(0.06, 0.2, 4), i % 3 ? 0x4a321e : 0x8a6238, 0);
    c.translate(0, R * 1.02, 0); c.rotateZ(Math.sin(a) * e); c.rotateX(Math.cos(a) * e * 0.9 - 0.2); c.translate(0, R * 0.95, -0.05);
    parts.push(c);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.07, sx * R * 0.55, 0.06, sz * R * 0.6, 0xd9c2a0, { sy: 0.9 }));
  return merged(parts);
}
/** The head: a cream snout in a brown face, a black nose, two eyes and two small ears; its own pivot is the neck, at the front of the body. */
function burdockHead() {
  return merged([
    ball(0.17, 0, 0, 0.1, 0xc9a77c, { sz: 1.15 }), // the face
    K.paint(K.place(new THREE.ConeGeometry(0.12, 0.26, 7), 0, -0.02, 0.34, { pitch: Math.PI / 2 }), 0xe2cba6, 0), // the snout
    ball(0.04, 0, 0.0, 0.48, 0x1c1410), // the nose
    ball(0.032, -0.08, 0.07, 0.24, 0x1c1410), ball(0.032, 0.08, 0.07, 0.24, 0x1c1410),
    ball(0.05, -0.12, 0.14, 0.0, 0x8a6238), ball(0.05, 0.12, 0.14, 0.0, 0x8a6238),
  ]);
}
/** The squirrel's body (sitting up on its haunches, facing +z): chest, haunch, head, ears, eyes, nose and forepaws; the tail is its own piece. */
function squirrelBody() {
  return merged([
    ball(0.16, 0, 0.18, -0.04, 0xb0643a, { sy: 1.2, sz: 0.95 }), // the chest
    ball(0.15, 0, 0.1, -0.14, 0x9a5430), // the haunch
    ball(0.12, 0, 0.44, 0.06, 0xb86e42), // the head
    ball(0.04, 0, 0.42, 0.17, 0x2a1c14), ball(0.026, -0.06, 0.48, 0.13, 0x1c1410), ball(0.026, 0.06, 0.48, 0.13, 0x1c1410),
    K.paint(K.place(new THREE.ConeGeometry(0.035, 0.1, 4), -0.07, 0.58, 0.05), 0x9a5430, 0), K.paint(K.place(new THREE.ConeGeometry(0.035, 0.1, 4), 0.07, 0.58, 0.05), 0x9a5430, 0),
    ball(0.05, -0.06, 0.2, 0.12, 0xe6cf8a), ball(0.05, 0.06, 0.2, 0.12, 0xe6cf8a), // a pale chest and paws
  ]);
}
/** The tail: a big plume, pivoting at its root (the origin), rising and curling over. */
function squirrelTail() {
  return merged([ball(0.1, 0, 0.18, -0.02, 0xc4783f, { sy: 2.2, sz: 0.8 }), ball(0.09, 0, 0.42, 0.05, 0xd48a50, { sy: 1.5 })]);
}

/** Burdock's picture over her head: an emoji in a round white bubble (the same drawing as the cave's Lumi; no canvas under test, so the bubble is then an empty sprite). */
function makeBubble() {
  const cv = globalThis.document?.createElement?.('canvas');
  const ok = !!cv?.getContext?.('2d');
  if (ok) cv.width = cv.height = 128;
  const tex = ok ? new THREE.CanvasTexture(cv) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const sprite = mark(new THREE.Sprite(mat));
  sprite.name = 'hollow:burdock:bubble';
  sprite.scale.set(0.8, 0.8, 1);
  sprite.visible = false;
  let shown = /** @type {string | null} */ (null);
  return {
    sprite,
    show(/** @type {keyof typeof BUBBLE_ICON} */ name) {
      if (shown === name) return;
      shown = name;
      if (!ok) return;
      const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      c.clearRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(255,255,255,.96)';
      c.beginPath(); c.arc(64, 60, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(44, 100); c.lineTo(64, 126); c.lineTo(80, 98); c.fill();
      c.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText(BUBBLE_ICON[name], 64, 64);
      /** @type {THREE.CanvasTexture} */ (tex).needsUpdate = true;
    },
    dispose() { tex?.dispose(); mat.dispose(); },
  };
}

export function createHollowLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'hollow:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  // ---- the falling leaves: one Points draw, every leaf's place from leafPose(i, T) -----------------------------------------------------
  const n = bare ? L.LEAVES.count >> 1 : L.LEAVES.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  L.LEAF_PLAN.slice(0, n).forEach((leaf, i) => { c.setHex(leaf.colour); col.set([c.r, c.g, c.b], i * 3); });
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  leafGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const leafMat = new THREE.PointsMaterial({ size: 0.2, sizeAttenuation: true, vertexColors: true, fog: true });
  const leaves = mark(new THREE.Points(leafGeo, leafMat));
  leaves.name = 'hollow:leaves-falling'; leaves.frustumCulled = false; leaves.userData.noMerge = true;
  group.add(leaves);

  // ---- Burdock ----------------------------------------------------------------------------------------------------------------------------
  const burdock = mark(new THREE.Group());
  burdock.name = 'hollow:burdock';
  const bodyGeo = burdockBody(), headGeo = burdockHead();
  burdock.add(mark(new THREE.Mesh(bodyGeo, mat)));
  const head = mark(new THREE.Mesh(headGeo, mat));
  head.position.set(0, L.BURDOCK.radius * 0.8, L.BURDOCK.radius * 0.95);
  burdock.add(head);
  burdock.position.set(L.BURDOCK.x, 0, L.BURDOCK.z);
  group.add(burdock);
  const bubble = makeBubble();
  group.add(bubble.sprite);

  // ---- the squirrel and its branch -------------------------------------------------------------------------------------------------------
  const S = L.SQUIRREL;
  const branchGeo = K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.12, S.branchLen, 6), 0, 0, 0, { roll: Math.PI / 2 }), 0x6b4a2e, 0);
  branchGeo.translate(S.branchLen / 2, 0, 0);
  const branch = mark(new THREE.Mesh(branchGeo, mat));
  branch.name = 'hollow:squirrel:branch';
  branch.position.set(S.tree.x, S.branchY, S.tree.z);
  branch.rotation.set(0, S.branchYaw - Math.PI / 2, 0.08); // along the way from the trunk toward the green, rising a little
  group.add(branch);
  const squirrel = mark(new THREE.Group());
  squirrel.name = 'hollow:squirrel';
  const sqGeo = squirrelBody(), tailGeo = squirrelTail();
  squirrel.add(mark(new THREE.Mesh(sqGeo, mat)));
  const tail = mark(new THREE.Mesh(tailGeo, mat));
  tail.position.set(0, 0.08, -0.2);
  squirrel.add(tail);
  squirrel.scale.setScalar(1.6);
  group.add(squirrel);
  const fauna = createHollowFauna({ reducedMotion: still, tier: ctx.tier }); // the robin, the crow, the admiral and the bee (hollowfauna.js: two kit draws)
  group.add(...fauna.objects); const weather = createHollowWeather({ reducedMotion: still, tier: ctx.tier }); group.add(...weather.objects); // the drifting leaves and the low mist (hollowweather.js: one kit draw)

  // ---- per frame ----------------------------------------------------------------------------------------------------------------------------
  const lp = { x: 0, y: 0, z: 0 }, bp = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, look: 0, near: false, bubble: /** @type {string | null} */ (null) };
  const sp = { x: 0, y: 0, z: 0, yaw: 0, flick: 0, lift: 0 };
  let T = L.STILL_T, fade = 0, drawn = 0, disposed = false;
  // what the story asks of the life (src/placestory/hollow/): where Burdock stands, her picture, the squirrel's errand; all empty when there is no story
  let stand = /** @type {Parameters<typeof L.burdockPose>[3] | undefined} */ (undefined), icon = /** @type {keyof typeof BUBBLE_ICON | null} */ (null), led = /** @type {Parameters<typeof L.squirrelPose>[3]} */ (null);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    for (let i = 0; i < n; i++) { L.leafPose(i, T, lp); pos[i * 3] = lp.x; pos[i * 3 + 1] = lp.y; pos[i * 3 + 2] = lp.z; }
    leafGeo.attributes.position.needsUpdate = true;
    drawn++;
    L.burdockPose(T, cat, bp, stand);
    if (bp.bubble && icon) bp.bubble = icon;
    burdock.position.set(bp.x, still ? 0 : bp.bob, bp.z); // (her own spot, or where the story has put her)
    burdock.rotation.y = bp.yaw;
    head.rotation.x = bp.pitch;
    if (bp.bubble) bubble.show(/** @type {keyof typeof BUBBLE_ICON} */ (bp.bubble));
    const want = bp.bubble ? 1 : 0;
    fade = still ? want : fade + Math.sign(want - fade) * Math.min(Math.abs(want - fade), dt * 3);
    bubble.sprite.visible = fade > 0.01;
    bubble.sprite.material.opacity = fade;
    bubble.sprite.position.set(bp.x, L.BURDOCK.radius * 2 + 0.75 + (still ? 0 : Math.sin(T * 3) * 0.03), bp.z);
    L.squirrelPose(T, cat, sp, led);
    if (still) { sp.flick = 0; sp.lift = 0.25; }
    squirrel.position.set(sp.x, sp.y, sp.z);
    squirrel.rotation.y = sp.yaw;
    tail.rotation.set(-sp.lift, sp.flick, 0);
    fauna.update(T, cat); weather.update(T, cat);
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update, group, fauna, weather,
    /** The story's hooks: Burdock's spot (or undefined: her own), her picture (or null), the squirrel's errand spot (or null: back on its branch). */
    story: {
      stand(/** @type {typeof stand} */ at) { stand = at; },
      icon(/** @type {typeof icon} */ name) { icon = name; },
      squirrel(/** @type {typeof led} */ at) { led = at; },
    },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ leaves: n, frames: drawn, burdockLook: bp.look, bubble: bp.bubble, burdock: { x: bp.x, z: bp.z, yaw: bp.yaw }, squirrel: { x: sp.x, y: sp.y, z: sp.z } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of [leafGeo, bodyGeo, headGeo, branchGeo, sqGeo, tailGeo]) g.dispose();
      for (const m of [mat, leafMat]) m.dispose();
      bubble.dispose(); fauna.dispose(); weather.dispose();
    },
  };
}
