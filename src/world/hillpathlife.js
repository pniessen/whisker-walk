// =============================================================================
// THE LONG HILL (slice 2: life). THE DRAWING of the hill's three animals: the tea-house cat (by the veranda and the yard), the old cat (waiting near the lookout) and the fox kit (padding the lower climb).
// ANIMALS ONLY: no people, no people kit (spec R5); the fox is an ordinary wild fox (R4). Where each one IS comes from hillpathlifemove.js alone, a pure function of the life's one clock T; under reduced
// motion T stays at STILL_T, so all three stand still. The sound spots play the game's own sounds (peep, step, creak, tick), quietly and only within earshot; none is new, none is music (R6).
// Nothing chases, flees or is solid. Part of the lazy stage (hillpathstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './hillpathlifeplan.js';
import * as M from './hillpathlifemove.js';
import { createWorldCat, coat } from './lively/cat.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => K.paint(K.place(new THREE.ConeGeometry(r, h, 4), x, y, z), hex, 0);

/** @typedef {{ coat: number, belly: number, tip: number, ear: number, size: number, snout: number, long: number }} Look */
/** The three animals' colours and sizes. The cats share a shape; the fox is longer in the snout and the tail. */
const LOOKS = Object.freeze({
  teahouseCat: /** @type {Look} */ ({ coat: 0xd9893f, belly: 0xf1e3c8, tip: 0xf1e3c8, ear: 0xc0722e, size: 1, snout: 0.1, long: 0.3 }),
  oldCat: /** @type {Look} */ ({ coat: 0x8b8f93, belly: 0xc9ccce, tip: 0x6b6f73, ear: 0x6b6f73, size: 1.1, snout: 0.1, long: 0.3 }),
  fox: /** @type {Look} */ ({ coat: 0xc2602b, belly: 0xf0e2c8, tip: 0xf6efe2, ear: 0x3a2a22, size: 0.8, snout: 0.2, long: 0.38 }),
});

/** The body (facing +z, standing, feet on y 0): a chest, a haunch, four legs. The head and the tail are their own pivots. */
function bodyGeo(/** @type {Look} */ l) {
  const parts = [ball(0.17, 0, 0.36, 0.08, l.coat, { sy: 0.95, sz: 1.2 }), ball(0.16, 0, 0.35, -0.16, l.coat, { sz: 1.1 }), ball(0.12, 0, 0.28, 0.14, l.belly, { sy: 0.8 })];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(K.paint(K.place(new THREE.CylinderGeometry(0.035, 0.03, 0.3, 5), sx * 0.09, 0.15, sz * 0.2), l.coat, 0));
    parts.push(ball(0.04, sx * 0.09, 0.02, sz * 0.2 + 0.02, l.belly, { sy: 0.6, sz: 1.3 }));
  }
  return merged(parts);
}
/** The head, pivoting at the neck: a face, a snout, a nose, two eyes, two upright ears. */
function headGeo(/** @type {Look} */ l) {
  return merged([
    ball(0.12, 0, 0, 0.08, l.coat, { sz: 1.05 }),
    K.paint(K.place(new THREE.ConeGeometry(0.07, l.snout + 0.05, 5), 0, -0.02, 0.17 + l.snout / 2, { pitch: Math.PI / 2 }), l.belly, 0),
    ball(0.025, 0, -0.01, 0.19 + l.snout, 0x1c1410),
    ball(0.02, -0.055, 0.04, 0.15, 0x1c1410), ball(0.02, 0.055, 0.04, 0.15, 0x1c1410),
    cone(0.055, 0.14, -0.07, 0.15, 0.04, l.ear), cone(0.055, 0.14, 0.07, 0.15, 0.04, l.ear),
  ]);
}
/** The tail, pivoting at its root: a long soft plume with a pale (or dark) tip. */
function tailGeo(/** @type {Look} */ l) {
  return merged([ball(0.06, 0, 0, -l.long * 0.5, l.coat, { sz: l.long * 8 }), ball(0.055, 0, 0, -l.long - 0.04, l.tip, { sz: 1.3 })]);
}

export function createHillpathLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null, audio?: Record<string, ((v?: number) => void) | undefined> | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'hillpath:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const make = (/** @type {keyof typeof LOOKS} */ id) => {
    const l = LOOKS[id], root = mark(new THREE.Group()), g = [bodyGeo(l), headGeo(l), tailGeo(l)];
    geos.push(...g);
    root.name = `hillpath:${id}`;
    root.rotation.order = 'YXZ'; // turn first, then lean (the fox sits back on its haunches)
    root.add(mark(new THREE.Mesh(g[0], mat)));
    const head = mark(new THREE.Mesh(g[1], mat)); head.position.set(0, 0.5, 0.26); root.add(head);
    const tail = mark(new THREE.Mesh(g[2], mat)); tail.position.set(0, 0.4, -0.26); root.add(tail);
    group.add(root);
    return { root, head, tail, pose: /** @type {M.Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false, watching: false, step: 0 }), size: l.size };
  };
  const cats = { teahouseCat: createWorldCat({ name: 'hillpath:teahouseCat', coat: coat('tabby', 0xd9893f, 0xf1e3c8, 0xc0722e, { stripes: true }), seed: 1, reducedMotion: still }), oldCat: createWorldCat({ name: 'hillpath:oldCat', coat: coat('tabby', 0x8b8f93, 0xc9ccce, 0x6b6f73, { scale: 1.1 }), seed: 2, reducedMotion: still }) };
  const catPose = { teahouseCat: /** @type {M.Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false, watching: false, step: 0 }), oldCat: /** @type {M.Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false, watching: false, step: 0 }) };
  for (const c of Object.values(cats)) group.add(c.root);
  const cast = { teahouseCat: { pose: catPose.teahouseCat }, oldCat: { pose: catPose.oldCat }, fox: make('fox') };

  let T = M.STILL_T, drawn = 0, disposed = false;
  const lastCall = L.SOUND_SPOTS.map((_, i) => M.callIndex(i, T));
  const played = { creak: 0, step: 0, peep: 0, tick: 0 };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    drawn++;
    for (const [id, a] of Object.entries(cast)) {
      if (id === 'fox') M.foxPose(T, cat, a.pose); else M.poseAt(M.LOOPS[/** @type {'teahouseCat' | 'oldCat'} */ (id)], T, cat, a.pose);
      const p = a.pose, sit = p.watching;
      if (id !== 'fox') { cats[/** @type {'teahouseCat' | 'oldCat'} */ (id)].pose(T, p, p.walking ? 'walk' : sit ? 'sit' : 'loaf', 0.6, cat); continue; }
      if (!('root' in a)) continue;
      a.root.position.set(p.x, p.y + (p.walking ? Math.abs(Math.sin(p.step)) * 0.015 : 0), p.z);
      a.root.rotation.set(sit ? -0.35 : 0, p.yaw, 0);
      a.root.scale.set(a.size, a.size * (sit ? 0.82 : 1), a.size);
      a.head.rotation.set(sit ? 0.1 : 0, p.head, 0);
      a.tail.rotation.set(sit ? 0.4 : p.walking ? 0.15 : 0.3, still ? 0 : Math.sin(T * (p.walking ? 2.6 : 0.9) + a.size * 7) * (p.walking ? 0.25 : 0.12), 0);
    }
    if (!still) { // the sound spots: the game's own calls, quiet, and only when she is within earshot
      for (let i = 0; i < lastCall.length; i++) {
        const c = M.callIndex(i, T);
        if (c === lastCall[i]) continue;
        lastCall[i] = c;
        if (!M.inEarshot(i, cat)) continue;
        const name = /** @type {'creak' | 'step' | 'peep' | 'tick'} */ (M.SPOT_SOUNDS[i]);
        ctx.audio?.[name]?.(M.SPOT_VOLUME[i]);
        played[name]++;
      }
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, T, sounds: { ...played }, animals: Object.fromEntries(Object.entries(cast).map(([id, a]) => [id, { x: a.pose.x, y: a.pose.y, z: a.pose.z, yaw: a.pose.yaw, head: a.pose.head, walking: a.pose.walking, watching: a.pose.watching }])) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const c of Object.values(cats)) c.dispose();
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
