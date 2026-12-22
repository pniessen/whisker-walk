// =============================================================================
// RAILWAY HALT (slice 2: life). THE DRAWING of the halt's ambient life: the stationmaster with her flag (green while the train is in, red otherwise), the hen in her basket, the sheep at the lane fence,
// the three tagged cases, a hat box and a trolley. Where each one IS comes from railwayhaltlifepose.js and railwayhaltlifeplan.js alone, a pure function of the life's one clock T; under reduced motion T
// stays at STILL_T, so everything holds still. Nothing is solid, nothing chases, nothing frightens. Sound spots use the walk's existing audio (peep, cluck, bell) only. No names, no words.
// Part of the lazy stage (railwayhaltstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { SOUND_SPOTS, HEN_BASKET } from './railwayhaltlifeplan.js';
import * as L from './railwayhaltlifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const bar = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, 0);
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.CylinderGeometry(r0, r1, h, 8), x, y, z, o), hex, 0);

const NAVY = 0x2f4a78, SKIN = 0xe3b88f, DARK = 0x2a1c14;
/** The stationmaster's body, facing +z: legs, a navy coat, a belt, a round head with two eyes and a cap with its brim. The flag arm is its own piece (it lifts at the shoulder). */
const stationmasterBody = () => merged([
  cyl(0.09, 0.09, 0.62, -0.1, 0.31, 0, 0x30343c), cyl(0.09, 0.09, 0.62, 0.1, 0.31, 0, 0x30343c),
  cyl(0.24, 0.2, 0.75, 0, 0.98, 0, NAVY), cyl(0.245, 0.245, 0.06, 0, 0.84, 0, 0x5a3a22), bar(0.05, 0.05, 0.02, 0, 0.84, 0.245, 0xe6c03a),
  cyl(0.06, 0.07, 0.1, 0, 1.4, 0, SKIN), ball(0.17, 0, 1.58, 0, SKIN), ball(0.022, -0.06, 1.6, 0.15, DARK), ball(0.022, 0.06, 1.6, 0.15, DARK), ball(0.025, 0, 1.54, 0.17, 0xd9917a),
  cyl(0.19, 0.19, 0.12, 0, 1.73, 0, NAVY), bar(0.3, 0.025, 0.14, 0, 1.69, 0.17, 0x1f2f50), ball(0.04, -0.2, 1.66, 0, 0x6a4a3a), // the cap and its brim
  paint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), -0.28, 0.98, 0, {}), NAVY, 0), // her other arm, hanging
]);
/** The flag arm: pivots at the shoulder, runs out along +x when the arm is up; a hand, a stick and (separately) a flag. */
const armGeo = () => merged([cyl(0.06, 0.06, 0.5, 0.25, 0, 0, NAVY, { roll: Math.PI / 2 }), ball(0.06, 0.52, 0, 0, SKIN), cyl(0.012, 0.012, 0.5, 0.52, 0.22, 0, 0x6b4a2e)]);
const flagGeo = (/** @type {number} */ hex) => bar(0.3, 0.2, 0.012, 0.67, 0.4, 0, hex);

/** The hen's basket (woven, open) with straw. */
const basketGeo = () => merged([cyl(0.3, 0.24, 0.26, 0, 0.13, 0, 0x9a6a3a), cyl(0.31, 0.31, 0.04, 0, 0.27, 0, 0x7a5430), cyl(0.26, 0.26, 0.02, 0, 0.26, 0, 0xe0c57a)]);
/** The hen's body (facing +z): a round white-cream body, a tail, a wing each side. The head pivots on its own. */
const henBody = () => merged([ball(0.2, 0, 0.45, 0, 0xf4ead4, { sz: 1.15, sy: 0.9 }), paint(place(new THREE.ConeGeometry(0.1, 0.22, 5), 0, 0.55, -0.24, { pitch: -0.9 }), 0xe6dcc0, 0), ball(0.09, -0.17, 0.45, -0.02, 0xe6dcc0, { sz: 1.5 }), ball(0.09, 0.17, 0.45, -0.02, 0xe6dcc0, { sz: 1.5 })]);
const henHead = () => merged([ball(0.1, 0, 0, 0, 0xf4ead4), paint(place(new THREE.ConeGeometry(0.035, 0.1, 4), 0, -0.01, 0.13, { pitch: Math.PI / 2 }), 0xe8a030, 0), ball(0.02, -0.06, 0.02, 0.07, DARK), ball(0.02, 0.06, 0.02, 0.07, DARK), ball(0.04, 0, 0.11, -0.01, 0xd8402c, { sx: 0.5, sy: 1.2 })]);

/** The sheep's body (facing +z): a lumpy cream wool ball and four dark legs; the head pivots at the neck. */
const sheepBody = () => merged([
  ball(0.42, 0, 0.62, 0, 0xf1ead8, { sz: 1.3 }), ball(0.26, -0.22, 0.78, -0.12, 0xeae2cc), ball(0.26, 0.22, 0.78, -0.12, 0xf5efe0), ball(0.24, 0, 0.82, 0.2, 0xeae2cc),
  ...[[-0.2, 0.34], [0.2, 0.34], [-0.2, -0.34], [0.2, -0.34]].map(([x, z]) => cyl(0.045, 0.04, 0.4, x, 0.2, z, 0x3a2e2a)),
]);
const sheepHead = () => merged([ball(0.15, 0, 0, 0.1, 0x4a3c36, { sz: 1.3 }), ball(0.2, 0, 0.07, -0.02, 0xf1ead8), ball(0.025, -0.07, 0.04, 0.22, 0xf0f0f0), ball(0.025, 0.07, 0.04, 0.22, 0xf0f0f0), ball(0.06, -0.16, 0.02, 0.0, 0x4a3c36, { sy: 0.5, sz: 1.5 }), ball(0.06, 0.16, 0.02, 0.0, 0x4a3c36, { sy: 0.5, sz: 1.5 })]);

/** The luggage that stands still: three tagged cases, a trolley and a hat box. One merged mesh. */
function luggageGeo() {
  const parts = [];
  for (const c of L.CASES) {
    parts.push(bar(c.w, c.h, 0.26, c.x, c.h / 2, c.z, c.body, { yaw: c.yaw }), bar(c.w + 0.02, 0.04, 0.28, c.x, c.h * 0.55, c.z, 0x4a3224, { yaw: c.yaw }), paint(place(new THREE.TorusGeometry(0.07, 0.015, 5, 8, Math.PI), c.x, c.h + 0.02, c.z, { yaw: c.yaw }), 0x2a1c14, 0), bar(0.1, 0.14, 0.02, c.x + 0.12, c.h * 0.6, c.z + 0.14, c.tag, { yaw: c.yaw }));
  }
  const T = L.TROLLEY;
  const at = (/** @type {THREE.BufferGeometry} */ g) => { g.rotateY(T.yaw); g.translate(T.x, 0, T.z); return g; };
  parts.push(at(bar(1.1, 0.06, 0.55, 0, 0.3, 0, 0x6b4a2e)), at(bar(0.05, 0.5, 0.5, -0.55, 0.55, 0, 0x6b4a2e)), at(cyl(0.14, 0.14, 0.04, -0.4, 0.14, 0.3, 0x2a2a2e, { pitch: Math.PI / 2 })), at(cyl(0.14, 0.14, 0.04, -0.4, 0.14, -0.3, 0x2a2a2e, { pitch: Math.PI / 2 })), at(cyl(0.14, 0.14, 0.04, 0.4, 0.14, 0.3, 0x2a2a2e, { pitch: Math.PI / 2 })), at(cyl(0.14, 0.14, 0.04, 0.4, 0.14, -0.3, 0x2a2a2e, { pitch: Math.PI / 2 })));
  const H = L.HAT_BOX;
  parts.push(cyl(0.22, 0.22, 0.26, H.x, H.y + 0.13, H.z, 0xe8a0b4), cyl(0.24, 0.24, 0.07, H.x, H.y + 0.29, H.z, 0xd8809a));
  return merged(parts);
}

/** The ambient life of the halt. `ctx.audio` is the walk's audio (its existing sounds); `ctx.reducedMotion` holds everything still. */
export function createRailwayhaltLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'railwayhalt:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mesh = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return mark(new THREE.Mesh(g, mat)); };

  group.add(mesh(luggageGeo()));

  const sm = mark(new THREE.Group());
  sm.name = 'railwayhalt:stationmaster';
  sm.add(mesh(stationmasterBody()));
  const arm = mark(new THREE.Group());
  arm.position.set(0.27, 1.2, 0);
  arm.add(mesh(armGeo()));
  const green = mesh(flagGeo(0x3a9a4a)), red = mesh(flagGeo(0xd04030));
  arm.add(green, red);
  sm.add(arm);
  group.add(sm);

  const hen = mark(new THREE.Group());
  hen.name = 'railwayhalt:hen';
  hen.position.set(HEN_BASKET.x, L.PLATFORM_Y, HEN_BASKET.z);
  hen.add(mesh(basketGeo()));
  const henBodyM = mesh(henBody());
  henBodyM.position.y = 0.1;
  const henHeadM = mesh(henHead());
  henHeadM.position.set(0, 0.78, 0.18);
  group.add(hen);
  const henTurn = mark(new THREE.Group());
  henTurn.add(henBodyM, henHeadM);
  hen.add(henTurn);

  const sheep = mark(new THREE.Group());
  sheep.name = 'railwayhalt:sheep';
  sheep.add(mesh(sheepBody()));
  const sheepHeadM = mesh(sheepHead());
  sheepHeadM.position.set(0, 0.85, 0.5);
  sheep.add(sheepHeadM);
  group.add(sheep);

  const mp = { x: 0, y: 0, z: 0, yaw: 0, arm: 0, wave: 0, walking: false }, hp = { x: 0, y: 0, z: 0, peck: 0, yaw: 0, puff: 1 }, sp = { x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false };
  const beat = SOUND_SPOTS.map(() => -1);
  let T = L.STILL_T, S = 0, frames = 0, flag = 'green', disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { const step = Math.min(dt, 0.1); T += step; S += step; }
    frames++;
    L.stationmasterPose(T, cat, mp);
    sm.position.set(mp.x, mp.y + (still || !mp.walking ? 0 : Math.abs(Math.sin(T * 3)) * 0.02), mp.z);
    sm.rotation.y = mp.yaw;
    arm.rotation.z = mp.arm;
    arm.rotation.x = still ? 0 : mp.wave;
    flag = L.flagAt(T);
    green.visible = flag === 'green'; red.visible = flag === 'red';
    L.henPose(T, cat, hp);
    henTurn.rotation.y = still ? 0 : hp.yaw * 0.6;
    henHeadM.rotation.x = still ? 0 : hp.peck;
    henHeadM.position.set(0, 0.78 - hp.peck * 0.18, 0.18);
    henBodyM.scale.setScalar(still ? 1 : hp.puff);
    L.sheepPose(T, cat, sp);
    sheep.position.set(sp.x, sp.y + (still || !sp.walking ? 0 : Math.abs(Math.sin(T * 2)) * 0.015), sp.z);
    sheep.rotation.y = sp.yaw;
    sheepHeadM.rotation.x = -sp.head * 0.6 + 0.15; // down to graze, lifted to look
    sheepHeadM.position.y = 0.85 + sp.head * 0.15;
    // ---- the sound spots: while she stands near one, its own small sound on its own beat (existing sounds only) ----
    SOUND_SPOTS.forEach((spot, i) => {
      const of = L.SOUND_OF[spot.id];
      if (!of) return;
      const k = Math.floor(S / of.period + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      if (L.soundsDue(T, cat).includes(i)) audio?.[of.call]?.(of.volume);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, flag, stationmaster: { x: mp.x, z: mp.z, yaw: mp.yaw }, hen: { x: hp.x, z: hp.z }, sheep: { x: sp.x, z: sp.z, head: sp.head } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
