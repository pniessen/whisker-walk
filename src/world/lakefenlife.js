// =============================================================================
// LAKE AND FEN AT DUSK (slice 2: life). What moves: a drift of fireflies (one pooled Points draw), Glim by the dark lantern (a small dim firefly who blinks an icon bubble when the cat is near;
// the lantern stays unlit), the frogs on the fen's lily pads (a tiny hop and ripple when she walks close) and Marn at the camp fire (breathing, turning her head to the cat). Every place and
// phase comes from lakefenlifeplan.js as a pure function of the life's own clock T, which starts at STILL_T and runs with the walk's frames; under reduced motion it never runs, so everything holds
// a seeded still frame. Nothing chases, startles or blocks (no colliders, nothing the cat can bump). Part of the lazy stage (lakefenstageb.js); draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './lakefenkit.js';
import * as L from './lakefenlifeplan.js';
import { createLakefenBirds } from './lakefenbirds.js';

/** A soft round dot for the fireflies' points (a data texture: no canvas). */
function dotTexture() {
  const n = 16, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - 7.5, y - 7.5) / 8, a = Math.max(0, 1 - r) ** 1.6, i = (y * n + x) * 4;
      d[i] = 255; d[i + 1] = 245; d[i + 2] = 190; d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

const part = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {object} */ o = {}) => K.paint(K.place(g, x, y, z, o), hex);

/** Marn's body (sits, grey, in a cardigan scarf) and her head (it turns), both drawn about the seat's own origin, facing +z. */
function marnGeometry() {
  const GREY = 0x8d8c96, DARK = 0x6a6874, SCARF = 0xc0675a, PALE = 0xc9c6cf;
  const body = mergeGeometries([
    part(new THREE.SphereGeometry(0.34, 12, 9), GREY, 0, 0.36, -0.04, { sy: 1.25, sz: 1.05 }),
    part(new THREE.SphereGeometry(0.3, 10, 8), GREY, 0, 0.18, -0.12, { sx: 1.15, sy: 0.7 }), // the haunch, spread on the log
    part(new THREE.CylinderGeometry(0.07, 0.06, 0.4, 6), DARK, -0.17, 0.22, 0.26, { pitch: 0.2 }),
    part(new THREE.CylinderGeometry(0.07, 0.06, 0.4, 6), DARK, 0.17, 0.22, 0.26, { pitch: 0.2 }),
    part(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 6), GREY, 0, 0.1, -0.5, { pitch: -1.2 }), // the tail, curled out behind
    part(new THREE.TorusGeometry(0.25, 0.07, 6, 14), SCARF, 0, 0.66, 0.02, { pitch: Math.PI / 2 }),
    part(new THREE.CylinderGeometry(0.06, 0.04, 0.34, 5), SCARF, 0.14, 0.5, 0.2, { pitch: 0.1 }), // one end of the scarf hanging
  ]);
  const head = mergeGeometries([
    part(new THREE.SphereGeometry(0.22, 12, 9), GREY, 0, 0, 0, { sy: 0.9 }),
    part(new THREE.ConeGeometry(0.075, 0.17, 4), GREY, -0.13, 0.19, 0, { roll: 0.25 }),
    part(new THREE.ConeGeometry(0.075, 0.17, 4), GREY, 0.13, 0.19, 0, { roll: -0.25 }),
    part(new THREE.SphereGeometry(0.1, 8, 6), PALE, 0, -0.06, 0.15, { sy: 0.7 }),
    part(new THREE.SphereGeometry(0.035, 6, 5), 0x2a2630, -0.08, 0.04, 0.19),
    part(new THREE.SphereGeometry(0.035, 6, 5), 0x2a2630, 0.08, 0.04, 0.19),
    part(new THREE.SphereGeometry(0.03, 6, 5), 0xd89aa0, 0, -0.01, 0.235),
  ]);
  return { body, head };
}

/** A frog: a green body, two eye bumps, resting on a pad (drawn at the origin, facing +z). */
function frogGeometry() {
  return mergeGeometries([
    part(new THREE.SphereGeometry(0.1, 8, 6), 0x5f9a4a, 0, 0.06, 0, { sy: 0.7, sz: 1.2 }),
    part(new THREE.SphereGeometry(0.035, 6, 5), 0xe6e0a0, -0.05, 0.13, 0.07),
    part(new THREE.SphereGeometry(0.035, 6, 5), 0xe6e0a0, 0.05, 0.13, 0.07),
    part(new THREE.SphereGeometry(0.06, 6, 5), 0x4a7e3c, -0.09, 0.03, -0.08, { sy: 0.6 }),
    part(new THREE.SphereGeometry(0.06, 6, 5), 0x4a7e3c, 0.09, 0.03, -0.08, { sy: 0.6 }),
  ]);
}

/** Glim: a small round body with two pale wings (drawn at the origin; her glow is a soft point of light over it). */
function glimGeometry() {
  return mergeGeometries([
    part(new THREE.SphereGeometry(0.07, 8, 6), 0x6b6350, 0, 0, 0, { sz: 1.5 }),
    part(new THREE.SphereGeometry(0.05, 8, 6), 0xffe9a0, 0, -0.01, -0.11),
    part(new THREE.SphereGeometry(0.06, 6, 4), 0xcfd2e6, -0.08, 0.06, 0, { sy: 0.2, sx: 1.2 }),
    part(new THREE.SphereGeometry(0.06, 6, 4), 0xcfd2e6, 0.08, 0.06, 0, { sy: 0.2, sx: 1.2 }),
  ]);
}

export function createLakefenLife(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'lakefen:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  const keep = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; };
  const mat = (/** @type {THREE.Material} */ m) => { mats.push(m); return m; };
  const paint = mat(litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  const glowMat = mat(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const add = (/** @type {THREE.Object3D} */ o, /** @type {string} */ name) => { o.name = name; o.userData.noMerge = true; o.userData.noCast = true; group.add(o); return o; };

  // ---- the fireflies: one Points draw; the glow is folded into each point's colour (the material adds, so a dim one is a dim one) ----------------------------------------
  const nFly = bare ? L.FIREFLY_COUNT >> 1 : L.FIREFLY_COUNT;
  const flyPos = new Float32Array(nFly * 3), flyCol = new Float32Array(nFly * 3);
  const flyGeo = keep(new THREE.BufferGeometry());
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('color', new THREE.BufferAttribute(flyCol, 3));
  const flyTex = dotTexture();
  const flyMat = mat(new THREE.PointsMaterial({ size: 0.46, sizeAttenuation: true, vertexColors: true, map: flyTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const flies = new THREE.Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  add(flies, 'lakefen:fireflies');

  // ---- Glim and her bubble ------------------------------------------------------------------------------------------------------------------------------------------
  const glim = new THREE.Mesh(keep(glimGeometry()), glowMat);
  glim.position.set(L.GLIM.x, L.GLIM.y, L.GLIM.z);
  glim.rotation.y = 2.4;
  glim.scale.setScalar(1.9); // small and dim, but readable from the boardwalk
  add(glim, 'lakefen:glim');
  const glimMat = /** @type {THREE.PointsMaterial} */ (mat(new THREE.PointsMaterial({ size: 0.8, sizeAttenuation: true, color: 0xffe9a0, map: flyTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  const glimPos = keep(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([L.GLIM.x, L.GLIM.y + 0.02, L.GLIM.z - 0.02]), 3)));
  add(new THREE.Points(glimPos, glimMat), 'lakefen:glim-glow');
  const bubble = new THREE.Group();
  bubble.scale.setScalar(1.7);
  bubble.position.set(L.GLIM.x, L.GLIM.y + 0.85, L.GLIM.z);
  const bubbleMat = mat(new THREE.MeshBasicMaterial({ color: 0xfff4d0 }));
  const backMat = mat(new THREE.MeshBasicMaterial({ color: 0x2a2a52, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  const back = new THREE.Mesh(keep(new THREE.CircleGeometry(0.34, 16)), backMat);
  back.position.z = -0.01;
  bubble.add(back);
  const dotGeo = keep(new THREE.SphereGeometry(0.06, 8, 6)), sparkGeo = keep(new THREE.OctahedronGeometry(0.16, 0));
  const dots = [-0.1, 0.1].map((x) => { const m = new THREE.Mesh(dotGeo, bubbleMat); m.position.x = x; bubble.add(m); return m; });
  const spark = new THREE.Mesh(sparkGeo, bubbleMat);
  spark.scale.set(0.7, 1, 0.5);
  bubble.add(spark);
  bubble.visible = false;
  add(bubble, 'lakefen:glim-bubble');

  // ---- the frogs, and a ripple ring under each ------------------------------------------------------------------------------------------------
  const frogGeo = keep(frogGeometry()), ringGeo = keep(new THREE.RingGeometry(0.86, 1, 20));
  const frogs = L.FROGS.map((f) => {
    const mesh = new THREE.Mesh(frogGeo, paint);
    mesh.position.set(f.x, 0.07, f.z);
    mesh.rotation.y = f.yaw;
    const ringMat = /** @type {THREE.MeshBasicMaterial} */ (mat(new THREE.MeshBasicMaterial({ color: 0xcfe4f0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(f.x, 0.045, f.z);
    ring.visible = false;
    mesh.userData.noMerge = ring.userData.noMerge = true;
    group.add(mesh, ring);
    return { mesh, ring, ringMat, hop: -1, since: L.FROG_COOLDOWN, ringAge: -1 };
  });

  // ---- Marn ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const mg = marnGeometry();
  keep(mg.body); keep(mg.head);
  const marn = new THREE.Group();
  marn.position.set(L.MARN.x, L.MARN.y, L.MARN.z);
  marn.rotation.y = L.MARN.seatYaw;
  const marnBody = new THREE.Mesh(mg.body, paint);
  const marnHead = new THREE.Mesh(mg.head, paint);
  marnHead.position.set(0, 0.86, 0.04);
  marn.add(marnBody, marnHead);
  add(marn, 'lakefen:marn');
  let headYaw = L.MARN.seatYaw;

  // ---- per frame ------------------------------------------------------------------------------------------------------------------------------------------------------
  const critters = createLakefenBirds({ scene, reducedMotion: still, tier: ctx.tier }); // the drake, the heron, two dragonflies (lakefenbirds.js)
  const o = { x: 0, y: 0, z: 0 };
  let T = L.STILL_T;
  const state = { bubble: 0, hopping: 0, ripples: 0, headYaw: L.MARN.seatYaw };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
    const step = still ? 0 : Math.min(dt, 0.1);
    T += step;
    const cx = cat?.x ?? 0, cz = cat?.z ?? 99;
    for (let i = 0; i < nFly; i++) {
      L.fireflyAt(i, T, o);
      flyPos[i * 3] = o.x; flyPos[i * 3 + 1] = o.y; flyPos[i * 3 + 2] = o.z;
      const g = L.fireflyGlow(i, T);
      flyCol[i * 3] = g; flyCol[i * 3 + 1] = g * 0.95; flyCol[i * 3 + 2] = g * 0.6;
    }
    flyGeo.attributes.position.needsUpdate = true; flyGeo.attributes.color.needsUpdate = true;
    // Glim: dim and breathing; her bubble shows only while the cat is within reach of her (a still frame holds two dots)
    const near = Math.hypot(cx - L.GLIM.x, cz - L.GLIM.z) <= L.GLIM.near;
    glimMat.opacity = Math.max(0.3, L.glimGlow(T));
    state.bubble = near ? (still ? 2 : L.bubbleAt(T)) : 0;
    bubble.visible = state.bubble > 0;
    dots[0].visible = state.bubble === 1 || state.bubble === 2;
    dots[1].visible = state.bubble === 2;
    dots[0].position.x = state.bubble === 1 ? 0 : -0.1;
    spark.visible = state.bubble === 3;
    if (bubble.visible) bubble.rotation.y = Math.atan2((camera?.position?.x ?? cx) - L.GLIM.x, (camera?.position?.z ?? cz) - L.GLIM.z);
    // the frogs: a hop in place when she comes close, then a ripple that fades; one hop at a time per frog, with a rest between (still: they sit)
    state.hopping = 0; state.ripples = 0;
    frogs.forEach((fr, i) => {
      const f = L.FROGS[i];
      if (still) return;
      fr.since += step;
      if (fr.hop < 0 && fr.since >= L.FROG_COOLDOWN && Math.hypot(cx - f.x, cz - f.z) <= L.FROG_NEAR) { fr.hop = 0; fr.since = 0; }
      if (fr.hop >= 0) {
        fr.hop += step;
        if (fr.hop >= L.HOP_TIME) { fr.mesh.position.y = 0.07; fr.hop = -1; fr.ringAge = 0; } else { fr.mesh.position.y = 0.07 + L.hopHeight(fr.hop); state.hopping++; }
      }
      if (fr.ringAge >= 0) {
        fr.ringAge += step;
        const r = L.rippleAt(fr.ringAge);
        fr.ring.visible = r.o > 0;
        fr.ring.scale.setScalar(Math.max(r.r, 0.01));
        fr.ringMat.opacity = r.o;
        if (r.o > 0) state.ripples++; else fr.ringAge = -1;
      }
    });
    // Marn breathes, and her head turns slowly toward the cat when it is near (it comes back to the fire when the cat leaves)
    if (!still) {
      const d = Math.atan2(Math.sin(L.marnWants(cx, cz) - headYaw), Math.cos(L.marnWants(cx, cz) - headYaw));
      headYaw += Math.max(-L.MARN.turnRate * step, Math.min(L.MARN.turnRate * step, d));
    }
    state.headYaw = headYaw;
    marnHead.rotation.y = headYaw - L.MARN.seatYaw;
    marnBody.scale.set(1, still ? 1 : L.breath(T), 1);
    critters.update(T, cat);
  }
  update(0, 0, undefined, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame showed (a test and the picture sheet read it). */
    state,
    /** The life's clock (a test hook). */
    time: () => T,
    dispose() {
      scene.remove(group);
      critters.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      flyTex.dispose();
    },
  };
}
