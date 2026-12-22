// =============================================================================
// RED ROCK DESERT (slice 2: life). THE DRAWING of the desert's ambient animals: Mosey the tortoise by her juniper, Skitter the roadrunner on the road, three jackrabbits on the flats, two ravens, a
// collared lizard by the potholes and a canyon wren among the fins. ANIMALS ONLY: no people, no coyote, no owl, no rock art. Where each one IS comes from redrockdesertlifemove.js alone (a pure function of
// the life's one clock T, from the plan data redrockdesertlifeplan.js); under reduced motion T stays at STILL_T, so all of it holds still. They only turn their heads to the cat within a few metres;
// nothing chases, flees, is fed, scared or solid. The sound spots play the game's own sounds (peep, creak), quietly and only within earshot; none is new. Rusk, the far bighorn, the kit fox and the far
// horses have no spot in the plan yet: they come with the next slice. Part of the lazy stage (redrockdesertstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as M from './redrockdesertlifemove.js';
import { LIFE_COUNTS } from './redrockdesertlifeplan.js';
import { createRedrockdesertWild } from './redrockdesertwild.js'; // the nature kit's lizard and cottontails (stage c)

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
/** An ellipsoid: radii rx, ry, rz at (x, y, z). */
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => K.paint(K.place(new THREE.SphereGeometry(1, 8, 6), x, y, z, { sx: rx, sy: ry, sz: rz }), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ pitch = 0) => K.paint(K.place(new THREE.ConeGeometry(r, h, 4), x, y, z, { pitch }), hex, 0);
const leg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ hex) => K.paint(K.place(new THREE.CylinderGeometry(r, r * 0.8, h, 4), x, h / 2, z), hex, 0);

/** Each animal is three pieces (facing +z, feet on y 0): the body, the head (pivot at the neck) and the tail (pivot at its root), plus where those pivots sit and a size. */
const SPECIES = {
  tortoise: () => ({ // a domed, olive-and-tan shell, a small head on a short neck, four stubby feet
    body: merged([ell(0.34, 0.2, 0.42, 0, 0.24, 0, 0x7d6a3e), ell(0.24, 0.1, 0.3, 0, 0.38, 0, 0x93804c), ell(0.3, 0.07, 0.38, 0, 0.1, 0, 0xc9b27c), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => leg(sx * 0.24, sz * 0.26, 0.14, 0.07, 0xb09a68)))]),
    head: merged([ell(0.09, 0.08, 0.12, 0, 0, 0.08, 0xb09a68), ell(0.02, 0.02, 0.02, -0.05, 0.03, 0.18, 0x1c1410), ell(0.02, 0.02, 0.02, 0.05, 0.03, 0.18, 0x1c1410)]),
    tail: merged([cone(0.04, 0.12, 0, 0, -0.04, 0xb09a68, -Math.PI / 2)]), neck: [0, 0.2, 0.4], root: [0, 0.18, -0.4], size: 1.5,
  }),
  roadrunner: () => ({ // a long, streaky body, a shaggy crest, a long beak, long legs and a long tail held low and wagging
    body: merged([ell(0.12, 0.13, 0.3, 0, 0.5, 0, 0x7a6248), ell(0.09, 0.08, 0.22, 0, 0.45, 0.05, 0xe6dcc4), leg(-0.05, 0.02, 0.4, 0.018, 0xb09870), leg(0.05, 0.02, 0.4, 0.018, 0xb09870)]),
    head: merged([ell(0.08, 0.08, 0.1, 0, 0, 0.05, 0x6a5238), cone(0.03, 0.2, 0, -0.01, 0.24, 0xc9a95a, Math.PI / 2), cone(0.05, 0.16, 0, 0.1, -0.04, 0x4a3a2a, -0.5), ell(0.015, 0.015, 0.015, -0.045, 0.02, 0.1, 0x1c1410), ell(0.015, 0.015, 0.015, 0.045, 0.02, 0.1, 0x1c1410)]),
    tail: merged([ell(0.05, 0.02, 0.32, 0, 0, -0.3, 0x5a4630)]), neck: [0, 0.62, 0.24], root: [0, 0.52, -0.26], size: 1.6,
  }),
  jackrabbit: () => ({ // a tall, lean hare: a rounded back, a big haunch, very long ears, a small dark-topped tail
    body: merged([ell(0.12, 0.13, 0.26, 0, 0.26, 0, 0xb59a74), ell(0.12, 0.14, 0.14, 0, 0.26, -0.14, 0xa38862), ell(0.08, 0.08, 0.16, 0, 0.2, 0.08, 0xe4d6b8), leg(-0.07, 0.14, 0.2, 0.025, 0xa38862), leg(0.07, 0.14, 0.2, 0.025, 0xa38862), leg(-0.09, -0.16, 0.14, 0.04, 0xa38862), leg(0.09, -0.16, 0.14, 0.04, 0xa38862)]),
    head: merged([ell(0.08, 0.08, 0.12, 0, 0, 0.06, 0xb59a74), cone(0.035, 0.34, -0.04, 0.2, 0, 0xb59a74, -0.15), cone(0.035, 0.34, 0.04, 0.2, 0, 0xb59a74, -0.15), ell(0.015, 0.015, 0.015, -0.05, 0.03, 0.13, 0x1c1410), ell(0.015, 0.015, 0.015, 0.05, 0.03, 0.13, 0x1c1410), ell(0.02, 0.02, 0.02, 0, -0.01, 0.17, 0x2a1c14)]),
    tail: merged([ell(0.04, 0.04, 0.05, 0, 0, -0.04, 0x4a3a2c)]), neck: [0, 0.36, 0.2], root: [0, 0.32, -0.28], size: 1.5,
  }),
  raven: () => ({ // a big black bird, blue-dark in the light, a thick beak, a wedge tail
    body: merged([ell(0.14, 0.16, 0.28, 0, 0.34, 0, 0x23252e), ell(0.16, 0.14, 0.2, 0, 0.36, -0.04, 0x2b2e38), leg(-0.05, 0.02, 0.22, 0.016, 0x1a1a1e), leg(0.05, 0.02, 0.22, 0.016, 0x1a1a1e)]),
    head: merged([ell(0.09, 0.09, 0.11, 0, 0, 0.05, 0x23252e), cone(0.045, 0.2, 0, -0.01, 0.2, 0x15151a, Math.PI / 2), ell(0.014, 0.014, 0.014, -0.05, 0.03, 0.1, 0xf0e8d8), ell(0.014, 0.014, 0.014, 0.05, 0.03, 0.1, 0xf0e8d8)]),
    tail: merged([ell(0.08, 0.02, 0.22, 0, 0, -0.2, 0x1c1d24)]), neck: [0, 0.5, 0.2], root: [0, 0.34, -0.26], size: 1.5,
  }),
  lizard: () => ({ // a small, flat, green-grey lizard with a dark collar band, basking with its head up
    body: merged([ell(0.06, 0.035, 0.14, 0, 0.05, 0, 0x7e9a58), ell(0.062, 0.036, 0.03, 0, 0.052, 0.1, 0x1c1c20), leg(-0.07, 0.07, 0.05, 0.015, 0x6d8a4c), leg(0.07, 0.07, 0.05, 0.015, 0x6d8a4c), leg(-0.07, -0.07, 0.05, 0.015, 0x6d8a4c), leg(0.07, -0.07, 0.05, 0.015, 0x6d8a4c)]),
    head: merged([ell(0.05, 0.035, 0.07, 0, 0, 0.04, 0x8fae60), ell(0.01, 0.01, 0.01, -0.03, 0.025, 0.08, 0x1c1410), ell(0.01, 0.01, 0.01, 0.03, 0.025, 0.08, 0x1c1410)]),
    tail: merged([ell(0.025, 0.02, 0.2, 0, 0, -0.18, 0x6d8a4c)]), neck: [0, 0.07, 0.16], root: [0, 0.05, -0.12], size: 2.2,
  }),
  wren: () => ({ // a tiny rusty bird with a white throat and a tail held up
    body: merged([ell(0.06, 0.07, 0.1, 0, 0.14, 0, 0x9a5a34), ell(0.045, 0.05, 0.06, 0, 0.12, 0.04, 0xf2e8d4), leg(-0.02, 0, 0.1, 0.008, 0x4a3a2a), leg(0.02, 0, 0.1, 0.008, 0x4a3a2a)]),
    head: merged([ell(0.045, 0.045, 0.05, 0, 0, 0.02, 0x8a4e2c), cone(0.014, 0.08, 0, -0.005, 0.1, 0x3a2a1c, Math.PI / 2), ell(0.01, 0.01, 0.01, -0.025, 0.012, 0.05, 0x1c1410), ell(0.01, 0.01, 0.01, 0.025, 0.012, 0.05, 0x1c1410)]),
    tail: merged([ell(0.02, 0.07, 0.015, 0, 0.05, -0.02, 0x8a4e2c)]), neck: [0, 0.2, 0.07], root: [0, 0.16, -0.1], size: 2.4,
  }),
};

/** @typedef {keyof typeof SPECIES} Kind */

/** One animal's drawing (body, head, tail and where the head and tail pivot), for the place jobs' own actors (src/jobs/places/redrockdesertacts.js): the same shapes as the life's. */
export const drawCritter = (/** @type {Kind} */ kind) => SPECIES[kind]();
// The little shapes the place jobs (a lazy chunk with no three.js of its own) draw with: a lit clay material, a stacked-stone cylinder, a half ring, a flat dish.
export const jobShapes = {
  clay: (/** @type {number} */ c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }),
  stone: (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg) => new THREE.CylinderGeometry(rt, rb, h, seg),
  halfRing: (/** @type {number} */ r, /** @type {number} */ tube) => new THREE.TorusGeometry(r, tube, 6, 14, Math.PI),
  dish: (/** @type {number} */ r, /** @type {number} */ seg) => new THREE.CircleGeometry(r, seg),
};

export function createRedrockdesertLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null, audio?: Record<string, ((v?: number) => void) | undefined> | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'redrockdesert:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  /** @param {string} id @param {Kind} kind @param {(T: number, cat: M.XZ | undefined, o: M.Pose) => M.Pose} where */
  const make = (id, kind, where) => {
    const s = SPECIES[kind](), root = mark(new THREE.Group());
    geos.push(s.body, s.head, s.tail);
    root.name = `redrockdesert:${id}`;
    root.scale.setScalar(s.size); // drawn a little larger than life so a young reader can find them on a phone
    root.add(mark(new THREE.Mesh(s.body, mat)));
    const head = mark(new THREE.Mesh(s.head, mat)); head.position.fromArray(s.neck); root.add(head);
    const tail = mark(new THREE.Mesh(s.tail, mat)); tail.position.fromArray(s.root); root.add(tail);
    group.add(root);
    return { id, kind, root, head, tail, where, hold: /** @type {{ x: number, z: number, yaw: number, walking: boolean, step: number, head: number } | null} */ (null), pose: /** @type {M.Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false, watching: false, step: 0 }), phase: id.length * 1.7 + id.charCodeAt(id.length - 1) };
  };
  const wild = createRedrockdesertWild({ reducedMotion: still, tier: ctx.tier });
  scene.add(wild.object); // in the scene beside the life's group (the group's own children are the older cast)
  const cast = [
    make('mosey', 'tortoise', (T, cat, o) => M.poseAt(M.MOSEY_LOOP, T, cat, o)),
    make('skitter', 'roadrunner', (T, cat, o) => M.poseAt(M.SKITTER_LOOP, T, cat, o)),
    ...M.RABBIT_LOOPS.slice(0, bare ? 2 : 3).map((loop, i) => make(`jackrabbit${i + 1}`, 'jackrabbit', (T, cat, o) => M.poseAt(loop, T, cat, o))),
    make('raven-flats', 'raven', (T, cat, o) => M.stayPose(M.RAVEN_SPOTS[0], 2.2, 1, T, cat, o)),
    make('raven-windows', 'raven', (T, cat, o) => M.stayPose(M.RAVEN_SPOTS[1], -0.8, 4, T, cat, o)),
    make('lizard', 'lizard', (T, cat, o) => M.stayPose(M.LIZARD_SPOT, 0.9, 2, T, cat, o)),
    make('wren', 'wren', (T, cat, o) => M.stayPose(M.WREN_SPOT, 1.6, 3, T, cat, o)),
  ];

  let T = M.STILL_T, drawn = 0, disposed = false;
  const lastCall = M.SOUND_SPOTS.map((_, i) => M.callIndex(i, T));
  const played = { creak: 0, peep: 0 };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    drawn++;
    wild.update(still ? 0 : T, cat ?? null);
    for (const a of cast) {
      const p = a.hold ? Object.assign(a.pose, a.hold, { y: 0, watching: false }) : a.where(T, cat, a.pose); // (the story's hold, or its own way)
      const hop = a.kind === 'jackrabbit' ? (p.walking ? Math.abs(Math.sin(p.step * 1.1)) * 0.28 : 0) : p.walking ? Math.abs(Math.sin(p.step)) * 0.02 : 0;
      a.root.position.set(p.x, hop, p.z);
      a.root.rotation.set(a.kind === 'jackrabbit' && p.walking ? -0.25 * Math.cos(p.step * 1.1) : 0, p.yaw, 0);
      a.head.rotation.set(0, p.head, 0);
      const wag = still ? 0 : Math.sin(T * (p.walking ? 7 : 1.1) + a.phase) * (a.kind === 'roadrunner' ? 0.2 : 0.1);
      a.tail.rotation.set(a.kind === 'wren' ? -0.5 : a.kind === 'roadrunner' ? 0.1 : 0, wag, 0);
      if (a.kind === 'lizard' && !still) a.head.rotation.x = -0.12 - Math.max(0, Math.sin(T * 1.3 + a.phase)) * 0.18; // a slow push-up while it basks
      if (a.kind === 'wren' && !still) a.head.rotation.x = -0.25 + Math.max(0, Math.sin(T * 5)) * 0.1 * (Math.sin(T * 0.4) > 0.3 ? 1 : 0); // lifts its beak to sing in turns
    }
    if (!still) { // the sound spots: the game's own calls, quiet, and only when she is within earshot
      for (let i = 0; i < lastCall.length; i++) {
        const c = M.callIndex(i, T);
        if (c === lastCall[i]) continue;
        lastCall[i] = c;
        if (!M.inEarshot(i, cat)) continue;
        const spot = M.SOUND_SPOTS[i], name = /** @type {'creak' | 'peep'} */ (spot.sound);
        ctx.audio?.[name]?.(spot.volume);
        played[name]++;
      }
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  const byId = new Map(cast.map((a) => [a.id, a]));
  return {
    update,
    group,
    /** What the story asks of the life (src/placestory/redrockdesert/): stand(id, at) holds Mosey, Skitter or the wren where the story puts them (at null: back to their own way); where(id) says where one is now. */
    story: {
      stand(/** @type {string} */ id, /** @type {{ x: number, z: number, yaw?: number, walking?: boolean, step?: number, head?: number } | null} */ at) {
        const a = byId.get(id);
        if (a) a.hold = at ? { x: at.x, z: at.z, yaw: at.yaw ?? 0, walking: !!at.walking, step: at.step ?? 0, head: at.head ?? 0 } : null;
      },
      where(/** @type {string} */ id) { const a = byId.get(id); return a ? { x: a.pose.x, z: a.pose.z } : null; },
    },
    wild, // the kit's lizard and cottontails (a test and the picture page read them)
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, T, count: cast.length, counts: { ...LIFE_COUNTS }, sounds: { ...played }, animals: Object.fromEntries(cast.map((a) => [a.id, { x: a.pose.x, y: a.pose.y, z: a.pose.z, yaw: a.pose.yaw, head: a.pose.head, walking: a.pose.walking }])) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      scene.remove(wild.object); wild.dispose();
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
