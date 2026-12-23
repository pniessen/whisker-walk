// =============================================================================
// THE ZINC QUAYS (slice 2: life). THE DRAWING of the quays' animals: Zinc the booksellers' cat (blue-grey, a paler chest, a dark-green neckerchief with a postcard in it), the baker's cat on the bakery step,
// three pigeons and two sparrows. Where each one is comes from parislifemove.js alone, a pure function of the life's one clock T and the cat's spot; under reduced motion each holds still at its
// spot. They look at the cat, gently, and never flee or chase; nothing is solid. The ambient sound spots play the game's existing sounds through ctx.audio (nothing new; silent when muted).
// Animals only, no people, no words. Part of the lazy stage (parisstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './parisplan.js';
import * as L from './parislifeplan.js';
import * as M from './parislifemove.js';
import { createWorldCat, coat } from './lively/cat.js'; // the shared proper cat (Zinc and the baker's cat), the same two names as before

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

// (Zinc's colours are the story Zinc's, src/placestory/paris/zinccat.js ZINC_COAT: copied here so the life stage does not load the story chunk; a test keeps them equal.)
const COATS = Object.freeze({
  zinc: { fur: 0x6f7f92, dark: 0x5c6c80, bib: 0x9aa8b8, nose: 0x4a5058, eyes: 0xc47a2c, scarf: 0x3f6636, card: 0xf3ead4 },
  baker: { fur: 0xc79a62, dark: 0xa87c48, bib: 0xf0e2c8, nose: 0x8a5a52, eyes: 0xb8863a, scarf: 0, card: 0 },
});

/** A cat's body (facing +z): a sturdy trunk and haunch, four pale paws and a tail with dark rings curled along the ground; Zinc's also wears a pale chest and a dark-green neckerchief with a small cream postcard in it. */
export function catBody(/** @type {'zinc' | 'baker'} */ coat) {
  const C = COATS[coat];
  const parts = [ball(0.18, 0, 0.22, 0, C.fur, { sy: 0.97, sz: 1.7 }), ball(0.17, 0, 0.2, -0.17, C.fur, { sz: 1.2 })];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.053, sx * 0.09, 0.04, sz * 0.2, C.bib, { sy: 0.8, sz: 1.3 }));
  parts.push(ball(0.047, 0.07, 0.08, -0.4, C.fur, { sz: 3.2 }), ball(0.043, 0.1, 0.08, -0.55, C.dark, { sz: 1.1 }), ball(0.042, 0.12, 0.08, -0.66, C.fur, { sz: 1.1 }), ball(0.04, 0.13, 0.08, -0.76, C.dark, { sz: 1.3 }));
  parts.push(ball(0.1, 0, 0.2, 0.2, C.bib, { sz: 0.7 }));
  if (coat === 'zinc') {
    parts.push(K.paint(K.place(new THREE.TorusGeometry(0.1, 0.02, 4, 10), 0, 0.3, 0.27, { yaw: 0 }), C.scarf, 0));
    parts.push(K.paint(K.place(new THREE.BoxGeometry(0.05, 0.036, 0.006), 0.04, 0.27, 0.35), C.card, 0));
  }
  return merged(parts);
}
/** A cat's head: face, two ears, two eyes (copper for Zinc) and a pale muzzle with a nose; its own pivot is the neck. */
export function catHead(/** @type {'zinc' | 'baker'} */ coat) {
  const C = COATS[coat];
  return merged([
    ball(0.125, 0, 0, 0.04, C.fur, { sz: 1.05 }), ball(0.05, 0, -0.03, 0.15, C.bib, { sz: 0.8 }),
    cone(0.04, 0.09, -0.07, 0.13, 0, C.dark), cone(0.04, 0.09, 0.07, 0.13, 0, C.dark),
    ball(0.017, -0.045, 0.02, 0.13, C.eyes), ball(0.017, 0.045, 0.02, 0.13, C.eyes), ball(0.014, 0, -0.01, 0.19, C.nose),
  ]);
}
/** A bird's body (facing +z): a plump round body, a short tail and two thin legs. `s` scales it (a sparrow is small). */
function birdBody(/** @type {number} */ fur, /** @type {number} */ wing, /** @type {number} */ s) {
  return merged([
    ball(0.13 * s, 0, 0.17 * s + 0.03, 0, fur, { sy: 0.9, sz: 1.35 }), ball(0.11 * s, 0, 0.19 * s + 0.03, -0.04 * s, wing, { sy: 0.7, sz: 1.5 }),
    cone(0.04 * s, 0.14 * s, 0, 0.2 * s + 0.03, -0.24 * s, wing, { pitch: -Math.PI / 2 }),
    ...[-1, 1].map((sx) => K.paint(K.place(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 3), sx * 0.04 * s, 0.035, 0.01), 0xb08060, 0)),
  ]);
}
/** A bird's head: round, with a short beak and two dark eyes; its own pivot is the neck. */
function birdHead(/** @type {number} */ fur, /** @type {number} */ beak, /** @type {number} */ s) {
  return merged([
    ball(0.065 * s, 0, 0, 0, fur), cone(0.02 * s, 0.07 * s, 0, -0.005, 0.08 * s, beak, { pitch: Math.PI / 2 }),
    ball(0.012 * s, -0.04 * s, 0.015 * s, 0.03 * s, 0x1c1410), ball(0.012 * s, 0.04 * s, 0.015 * s, 0.03 * s, 0x1c1410),
  ]);
}

/** The figure's two pieces (body, head) and where the head's pivot sits on the body. */
function figureFor(/** @type {M.Animal} */ a) {
  if (a.kind === 'cat') { const coat = /** @type {'zinc' | 'baker'} */ (a.coat); return { body: catBody(coat), head: catHead(coat), neck: [0, 0.33, 0.27], scale: 1.4 }; }
  if (a.kind === 'pigeon') return { body: birdBody(0x8c95a0, 0x6b7480, 1.6), head: birdHead(0x7b8a9a, 0xd8b0a0, 1.6), neck: [0, 0.34, 0.16], scale: 1 };
  return { body: birdBody(0x9a7550, 0x6a4a30, 1), head: birdHead(0xa88058, 0xc9a84a, 1), neck: [0, 0.2, 0.1], scale: 1 };
}

export function createParisLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null, onFrame?: (t: number, cat?: { x: number, z: number }) => void }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'paris:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const cast = M.ANIMALS.filter((a) => !bare || (a.id !== 'pigeon2' && a.kind !== 'sparrow')).map((a) => {
    if (a.kind === 'cat') { // the shared cat: Zinc blue-grey with copper eyes, the baker's cat ginger-cream
      const wc = createWorldCat({ name: `paris:${a.id}`, coat: a.coat === 'zinc' ? coat('tabby', 0x6f7f92, 0x9aa8b8, 0x5c6c80) : coat('tabby', 0xc79a62, 0xf0e2c8, 0xa87c48, { stripes: 0xa87c48 }), seed: a.coat === 'zinc' ? 1 : 2, reducedMotion: still, notice: a.near });
      group.add(wc.root);
      return { a, root: wc.root, head: null, geos: [], wc };
    }
    const f = figureFor(a), root = mark(new THREE.Group()), body = mark(new THREE.Mesh(f.body, mat)), head = mark(new THREE.Mesh(f.head, mat));
    root.name = `paris:${a.id}`;
    root.scale.setScalar(f.scale);
    head.position.set(f.neck[0], f.neck[1], f.neck[2]);
    root.add(body, head);
    group.add(root);
    return { a, root, head, geos: [f.body, f.head], wc: null };
  });

  const pose = { x: 0, z: 0, yaw: 0, walk: 0, look: 0, near: false };
  /** @type {Record<string, boolean>} */ const noticed = {};
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = M.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { T += Math.min(dt, 0.1); S += Math.min(dt, 0.1); }
    frames++; ctx.onFrame?.(T, cat);
    for (const c of cast) {
      M.animalPose(c.a, T, cat, pose, still);
      const hop = !still && pose.walk > 0 && c.a.kind === 'sparrow' ? Math.abs(Math.sin(T * 9 + c.a.offset)) * 0.07 : 0;
      if (c.wc) { c.wc.pose(T, { x: pose.x, y: P.PARIS_GROUND.y(pose.x, pose.z), z: pose.z, yaw: pose.yaw }, pose.walk > 0 ? 'walk' : 'sit', pose.walk > 0 ? c.a.speed : 0, cat); noticed[c.a.id] = pose.near; continue; }
      c.root.position.set(pose.x, P.PARIS_GROUND.y(pose.x, pose.z) + hop, pose.z);
      c.root.rotation.y = pose.yaw;
      if (c.head) c.head.rotation.x = still ? 0 : c.a.kind === 'cat' ? -0.25 * pose.look : Math.sin(T * 5 + c.a.offset) * 0.18 * pose.walk - 0.12 * pose.look; // the cat's chin lifts toward the cat; a bird nods as it walks
      noticed[c.a.id] = pose.near;
    }
    if (still) return;
    const near = new Set(M.soundsNear(cat));
    L.SOUND_SPOTS.forEach((spot, i) => {
      const pick = M.SOUND_OF[spot.kind];
      if (!pick) return;
      const k = Math.floor(S / (M.SOUND_PERIOD * pick[3]) + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      if (near.has(i)) audio?.[pick[0]]?.(pick[1], pick[2]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): each animal's place and whether the cat is within its radius, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, animals: cast.map((c) => ({ id: c.a.id, x: c.root.position.x, y: c.root.position.y, z: c.root.position.z, yaw: c.root.rotation.y })) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const c of cast) { c.wc?.dispose(); for (const g of c.geos) g.dispose(); }
      mat.dispose();
    },
  };
}
