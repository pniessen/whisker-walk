// =============================================================================
// ROCK CANYON (a beauty pass): THE WILD ANIMALS. A small colony of rock hyraxes sitting in the sun beside the boulders (stout, tailless, furred in grey-brown with a pale belly, a dark patch on the back,
// a blunt face, small round ears: the rabbit-sized cousins of elephants that really live in dry rocky gorges) and three agama lizards basking on the warm floor (a grey-brown body, a bright blue head,
// a long tail, splayed legs). Three InstancedMeshes in all (hyrax bodies, hyrax heads, lizards): 3 draw calls, no light, no collider, no shadow casting, no depth-write layer. Where each stands is
// canyonwildplan.js's (seeded, off the walk and every collider); how it idles is a pure function of the life's one clock T: the hyrax breathes, sniffs with a swinging head, chews now and then, and
// sits taller and turns its head to her when she comes near; the agama does a few push-ups (and more of them when she is near). Nothing flees, nothing chases. Under reduced motion one pleasant still
// frame holds; a LOW tier gets one of each, a LITE tier none. Part of the lazy stage (canyonlife.js owns it); draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { canyonY } from './canyonplan.js';
import * as W from './canyonwildplan.js';

export const WILD_STILL_T = 2.5;
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, w = 8, h = 6) => K.paint(K.place(new THREE.SphereGeometry(r, w, h), x, y, z, o), hex, 0);
const tube = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ len, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, sides = 5, open = false) =>
  K.paint(K.place(new THREE.CylinderGeometry(r0, r1, len, sides, 1, open), x, y, z, o), hex, 0);

const FUR = 0x947b5a, FUR_DARK = 0x836a4b, BELLY = 0xcdb48c, PAW = 0x3c2e22, BACK_SPOT = 0x5c4a38;
const SKIN = 0x8c7d68, SKIN_PALE = 0xb8a27c, HEAD_BLUE = 0x3b7fb0, THROAT = 0xd88a3c, EYE = 0x16120e;

/** The hyrax's body (facing +z, about 0.5 m long and 0.3 m tall): a stout torso with a heavy rump, a pale belly, a dark patch on the back and four short legs with dark feet. */
function hyraxBody() {
  return merged([
    ball(0.16, 0, 0.2, 0.02, FUR, { sy: 0.92, sz: 1.5 }, 9, 6), // the barrel of the torso
    ball(0.15, 0, 0.19, -0.2, FUR_DARK, { sy: 0.95, sz: 1.05 }, 8, 5), // the heavy rump
    ball(0.12, 0, 0.1, 0.02, BELLY, { sy: 0.55, sz: 1.8 }, 7, 4), // the pale belly, seen low on the sides
    ball(0.05, 0, 0.318, -0.06, BACK_SPOT, { sy: 0.28, sz: 1.9 }, 6, 3), // the dark dorsal patch
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz]) => [tube(0.045, 0.04, 0.14, sx * 0.1, 0.09, sz * 0.14 - (sz < 0 ? 0.06 : 0), FUR_DARK, {}, 5), ball(0.032, sx * 0.1, 0.02, sz * 0.14 - (sz < 0 ? 0.06 : 0) + 0.02, PAW, { sy: 0.6, sz: 1.4 }, 5, 3)]), // four legs, each with a dark foot
  ]);
}
/** The hyrax's head (its own piece: it turns): a rounded skull, a blunt pale muzzle, a dark nose, two eyes, two small round ears, a pale throat. Centre of the skull at the origin, facing +z. */
function hyraxHead() {
  return merged([
    ball(0.1, 0, 0, 0, FUR, { sz: 1.1 }, 8, 5),
    ball(0.062, 0, -0.028, 0.095, 0xa58c69, { sz: 1.2, sy: 0.9 }, 6, 4), // the blunt muzzle
    ball(0.02, 0, -0.012, 0.17, EYE, { sy: 0.8 }, 4, 3), // the nose
    ball(0.017, -0.062, 0.03, 0.055, EYE, {}, 4, 3), ball(0.017, 0.062, 0.03, 0.055, EYE, {}, 4, 3), // the eyes
    ball(0.034, -0.074, 0.072, -0.03, FUR_DARK, { sy: 0.9, sx: 0.6 }, 5, 3), ball(0.034, 0.074, 0.072, -0.03, FUR_DARK, { sy: 0.9, sx: 0.6 }, 5, 3), // the small round ears
    ball(0.06, 0, -0.07, 0.03, BELLY, { sy: 0.7 }, 5, 3), // the pale throat
  ]);
}
/** The agama (facing +z, about 0.3 m with its tail): a flat grey-brown body with a pale back stripe, a bright blue head with an orange throat, splayed legs and a long tail that narrows to a tip. */
function agamaBody() {
  const leg = (/** @type {number} */ sx, /** @type {number} */ z) => tube(0.014, 0.011, 0.07, sx * 0.07, 0.03, z, SKIN, { roll: sx * 1.1, yaw: sx * 0.2 }, 4, true);
  return merged([
    ball(0.05, 0, 0.045, 0, SKIN, { sx: 1.1, sy: 0.55, sz: 2.2 }, 8, 5),
    ball(0.024, 0, 0.066, -0.01, SKIN_PALE, { sy: 0.4, sz: 3.2 }, 5, 3), // the pale stripe along the back
    ball(0.034, 0, 0.062, 0.115, HEAD_BLUE, { sy: 0.8, sz: 1.4 }, 6, 4), // the bright head
    ball(0.02, 0, 0.042, 0.115, THROAT, { sy: 0.6, sz: 1.5 }, 4, 3), // the orange throat
    ball(0.009, -0.026, 0.075, 0.125, EYE, {}, 4, 3), ball(0.009, 0.026, 0.075, 0.125, EYE, {}, 4, 3),
    leg(-1, 0.07), leg(1, 0.07), leg(-1, -0.06), leg(1, -0.06),
    tube(0.028, 0.02, 0.13, 0, 0.042, -0.18, SKIN, { pitch: Math.PI / 2 }, 5, true), tube(0.02, 0.012, 0.13, 0, 0.038, -0.3, SKIN_PALE, { pitch: Math.PI / 2 }, 5, true), tube(0.012, 0.004, 0.13, 0, 0.035, -0.42, SKIN, { pitch: Math.PI / 2 }, 4, true),
  ]);
}

/** A stable per-animal tone, 0.9 to 1.1, so no two look alike. */
const tone = (/** @type {number} */ i, /** @type {number} */ salt) => 0.9 + 0.2 * (Math.abs(Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453) % 1);

export function createCanyonWild(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const n = W.wildCounts(ctx.tier), still = !!ctx.reducedMotion;
  if (n.hyrax + n.agama === 0) return null;
  const hy = W.hyraxSpots().slice(0, n.hyrax), ag = W.agamaSpots().slice(0, n.agama);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const geos = [hyraxBody(), hyraxHead(), agamaBody()];
  const mk = (/** @type {THREE.BufferGeometry} */ g, /** @type {string} */ name, /** @type {number} */ count) => {
    const m = new THREE.InstancedMesh(g, mat, Math.max(1, count));
    m.name = name; m.count = count; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    return m;
  };
  const bodies = mk(geos[0], 'canyon:hyrax-bodies', hy.length), heads = mk(geos[1], 'canyon:hyrax-heads', hy.length), lizards = mk(geos[2], 'canyon:agamas', ag.length);
  const tint = new THREE.Color();
  hy.forEach((_, i) => { bodies.setColorAt(i, tint.setScalar(tone(i, 1))); heads.setColorAt(i, tint.setScalar(tone(i, 1))); });
  ag.forEach((_, i) => lizards.setColorAt(i, tint.setScalar(tone(i, 2))));
  const root = new THREE.Object3D(), head = new THREE.Object3D();
  root.rotation.order = 'YXZ'; head.rotation.order = 'YXZ';
  root.add(head);
  const seen = /** @type {{ kind: string, x: number, z: number, turn: number }[]} */ ([]);

  function set(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
    seen.length = 0;
    hy.forEach((sp, i) => {
      const p = W.hyraxPose(sp, T, cat), k = sp.s * W.WILD.hyraxScale;
      root.position.set(sp.x, canyonY(sp.x, sp.z) - 0.01, sp.z);
      root.rotation.set(0, sp.yaw, 0);
      root.scale.set(k, k * p.breath, k);
      head.position.set(0, 0.27 + p.lift * 0.9, 0.25);
      head.rotation.set(-p.lift * 1.5 + p.chew * 0.05, p.turn, 0);
      root.updateMatrixWorld(true);
      heads.setMatrixAt(i, head.matrixWorld);
      head.position.set(0, 0, 0); head.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
      bodies.setMatrixAt(i, root.matrixWorld);
      seen.push({ kind: 'hyrax', x: sp.x, z: sp.z, turn: p.turn });
    });
    ag.forEach((sp, i) => {
      const p = W.agamaPose(sp, T, cat), k = sp.s * W.WILD.agamaScale;
      root.position.set(sp.x, canyonY(sp.x, sp.z) + p.lift, sp.z);
      root.rotation.set(p.pitch, sp.yaw + p.turn, 0);
      root.scale.setScalar(k);
      root.updateMatrixWorld(true);
      lizards.setMatrixAt(i, root.matrixWorld);
      seen.push({ kind: 'agama', x: sp.x, z: sp.z, turn: p.turn });
    });
    for (const m of [bodies, heads, lizards]) m.instanceMatrix.needsUpdate = true;
  }
  set(WILD_STILL_T, undefined);
  const group = new THREE.Group();
  group.name = 'canyon:wild';
  for (const m of [bodies, heads, lizards]) if (m.count > 0) group.add(m);
  ctx.scene.add(group);
  let disposed = false;
  return {
    group,
    meshes: [bodies, heads, lizards],
    /** The life's clock: the animals idle with it and hold one still frame under reduced motion. `cat` is her spot. */
    update(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) { if (!disposed && !still) set(T, cat); },
    state: () => seen.map((s) => ({ ...s })),
    spots: { hyrax: hy, agama: ag },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(group); for (const g of geos) g.dispose(); mat.dispose(); for (const m of [bodies, heads, lizards]) m.dispose(); },
  };
}
