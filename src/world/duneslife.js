// =============================================================================
// DUNE OASIS: THE LIFE OF THE PLACE (slice 3, without Sahar). Behind ?dunes=1, in the lazy stage. What is alive when nobody is doing anything: the camels (one rig, three at most: dunescamel.js
// for their ways, dunescamelparts.js for the drawing; the camp's one drinks at the trough, and all go to their shade when she walks near), the palms' fronds, the tufts, the reeds, the fire's flames
// and the pennants leaning in the wind (dunessway.js: in the vertex shader, no draw), the sun glinting on the pool, and sand blowing off the dune tops towards the lee. Decoration that moves: nothing here
// is solid, a rule, a find or a danger; nothing comes at her. No press and no words (there is nothing to press: the shade task is the camel's own).
// LOWER RUNGS: 2 camels on the low rung and 1 on the lite one; fewer glints; no blowing sand on the lite rung. REDUCED MOTION: nothing is stepped: the camels stand at home facing the
// trough, the plants hold still, the glints hold at half strength and the blowing sand is not shown. One InstancedMesh (glints and sand together) and five meshes a camel; the camels' geometry is shared.
// No random number, no clock (the walk's second and its own dt).
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import { CAMEL, CAMELS, CAMEL_COUNTS, camelState, camelAt, stepCamel, camelPose } from './dunescamel.js';
import { camelGeometries, buildCamel, RIG } from './dunescamelparts.js';
import { windAt } from './dunessway.js';
import { createDrift } from './dunesdrift.js'; // a few palm leaflets lifting off the crowns and settling downwind (the wind-and-motion pass)
import { createDunesBeasts } from './dunesbeasts.js'; // two agamas and a hare (the animals kit)
import { createDunesFauna } from './dunesfauna.js'; // the egret, the sparrows and the dragonflies (the nature kit, dunesfauna.js)

/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number } | null }} LifeCtx */
const TAU = Math.PI * 2;

/** The rung the life draws for: 'high', 'low' (the lower rungs) or 'lite' (no shadows). */
export function lifeRung(/** @type {LifeCtx['tier']} */ tier) {
  if (!tier) return 'high';
  if (tier.shadows === false || tier.name === 'lite') return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const GLINTS = Object.freeze({ high: 18, low: 10, lite: 5 });
export const WISPS = Object.freeze({ high: 3, low: 2, lite: 0 }); // streams of blown sand
export const GRAINS_PER_WISP = 8;
const WIND_DIR = Object.freeze({ x: Math.cos(0.12), z: Math.sin(0.12) }); // towards the lee (east), as the dunes' own long backs run
const WISP_STARTS = Object.freeze([[-44, -22], [-30, -35], [-8, -14]].map(([x, z]) => Object.freeze({ x, z })));
const WISP_RUN = 22; const WISP_SECS = 9;

/** Glint i of n on the pool at walk second t: where (a hashed spot in the water's ellipse) and how big (a slow twinkle). Pure. `still` holds it at half strength. */
export function glintAt(/** @type {number} */ i, /** @type {number} */ t, still = false) {
  const a = hash01(i, 3, 5) * TAU; const r = 0.12 + 0.8 * Math.sqrt(hash01(i, 7, 9));
  const c = Math.cos(P.POOL.yaw); const s = Math.sin(P.POOL.yaw);
  const u = Math.cos(a) * r * P.POOL.rx; const v = Math.sin(a) * r * P.POOL.rz;
  const tw = still ? 0.5 : Math.max(0, Math.sin(t * (1.1 + 0.9 * hash01(i, 1, 2)) + hash01(i, 5, 7) * TAU)) ** 3;
  return { x: P.POOL.x + u * c - v * s, z: P.POOL.z + u * s + v * c, size: 0.08 + 0.42 * tw };
}
/** Grain k of wisp w at walk second t: a streak of sand lifting off a dune top and drifting to the lee, fading in and out. Pure. */
export function grainAt(/** @type {number} */ w, /** @type {number} */ k, /** @type {number} */ t) {
  const st = WISP_STARTS[w % WISP_STARTS.length];
  const u = (((t + w * 3.1) / WISP_SECS - k * 0.018) % 1 + 1) % 1;
  const x = st.x + WIND_DIR.x * WISP_RUN * u + Math.sin(k * 2.1 + w) * 0.5;
  const z = st.z + WIND_DIR.z * WISP_RUN * u + (k - GRAINS_PER_WISP / 2) * 0.22;
  return { x, z, y: P.duneY(x, z) + 0.14 + 0.12 * Math.sin(u * Math.PI * 3 + k), size: 0.2 * Math.sin(Math.PI * u) * (0.6 + 0.4 * hash01(w, k, 4)) };
}

export function createDunesLife(/** @type {LifeCtx} */ ctx) {
  const { scene } = ctx; const still = !!ctx.reducedMotion;
  const rung = lifeRung(ctx.tier);
  const group = new THREE.Group();
  group.name = 'dunes:life';
  scene.add(group);

  // ---- the camels: shared geometry and paint, a blanket each -------------------------------------------------------------------------
  const geos = camelGeometries();
  const paint = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const camels = CAMELS.slice(0, CAMEL_COUNTS[rung]).map((def, k) => {
    const rig = buildCamel(geos, paint, def.tint);
    const here = camelAt(def, 0);
    rig.group.position.set(here.x, P.duneY(here.x, here.z), here.z);
    rig.group.rotation.y = def.yaw;
    group.add(rig.group);
    return { def, k, rig, state: camelState(def), pos: { x: here.x, z: here.z }, led: /** @type {{ x: number, z: number, yaw: number, walking: boolean } | null} */ (null) };
  });
  /** Puts a camel's rig where its state says (or where the story leads it: slice 4's dawn). */
  const place = (/** @type {typeof camels[number]} */ c, /** @type {number} */ t) => {
    const pose = camelPose(c.def, c.state, t, c.k, still);
    if (c.led) { c.pos.x = c.led.x; c.pos.z = c.led.z; c.state.yaw = c.led.yaw; } else camelAt(c.def, c.state.u, c.pos);
    const g = c.rig.group;
    g.position.set(c.pos.x, P.duneY(c.pos.x, c.pos.z), c.pos.z);
    g.rotation.y = c.state.yaw;
    c.rig.rig.position.y = -RIG.lieDrop * pose.lie + pose.bob + pose.breath;
    const legY = 1 - (1 - RIG.lieLegScale) * pose.lie;
    c.rig.legsL.scale.y = c.rig.legsR.scale.y = legY;
    c.rig.legsL.rotation.x = pose.swing; c.rig.legsR.rotation.x = -pose.swing;
    c.rig.neck.rotation.x = pose.neck;
  };
  for (const c of camels) place(c, 0);

  // ---- the glints on the pool and the blown sand: one instanced mesh of unit boxes, rewritten each frame ------------------------------------
  const nG = GLINTS[rung]; const nW = WISPS[rung];
  const total = nG + nW * GRAINS_PER_WISP;
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), total);
  motes.name = 'dunes:motes';
  motes.frustumCulled = false; motes.castShadow = false; motes.receiveShadow = false;
  Object.assign(motes.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const tint = new THREE.Color();
  for (let i = 0; i < total; i++) motes.setColorAt(i, tint.setHex(i < nG ? 0xfffbe8 : 0xfbeccb));
  group.add(motes);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3(); const ps = new THREE.Vector3();
  /** Writes the glints and the sand for walk second t. */
  const paintMotes = (/** @type {number} */ t) => {
    for (let i = 0; i < nG; i++) {
      const g = glintAt(i, t, still);
      motes.setMatrixAt(i, m4.compose(ps.set(g.x, 0.085, g.z), q.identity(), sc.set(g.size, 0.01, g.size)));
    }
    for (let w = 0; w < nW; w++) {
      for (let k = 0; k < GRAINS_PER_WISP; k++) {
        const g = still ? { x: 0, y: -50, z: 0, size: 0 } : grainAt(w, k, t); // (held still the sand is not shown)
        motes.setMatrixAt(nG + w * GRAINS_PER_WISP + k, m4.compose(ps.set(g.x, g.y, g.z), q.identity(), sc.set(g.size, g.size, g.size)));
      }
    }
    motes.instanceMatrix.needsUpdate = true;
  };
  paintMotes(0);

  // ---- the birds and insects: two draws, none on the lite rung, one held frame under reduced motion ------------------------------------------
  const fauna = createDunesFauna({ quality: rung, reducedMotion: still });
  const faunaGroup = new THREE.Group(); // (beside the life's group, not in it: the life's own triangle ceiling is the camels' and the glints')
  faunaGroup.name = 'dunes:fauna';
  const beasts = createDunesBeasts({ quality: rung, reducedMotion: still });
  for (const o of [...fauna.objects, beasts.object]) faunaGroup.add(o);
  scene.add(faunaGroup);

  const drift = createDrift({ quality: rung, reducedMotion: still }); if (drift.object) scene.add(drift.object); // (own scene child, like the fauna: none on the lite rung or held still)

  // ---- the wind in the plants (the stage gave the soft bucket its sway: dunessway.js) -------------------------------------------------------
  const wind = /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } } | undefined} */ (scene.getObjectByName('dunes:soft')?.userData.wind);

  return {
    camels, motes, group, still, rung, fauna, beasts, faunaGroup, drift,
    /** The story's hand on camel `k` (slice 4's dawn): `led` is where it stands and faces now, or null to give it back to its own ways; `hidden` puts it away (it has walked over the horizon). */
    lead(/** @type {number} */ k, /** @type {{ x: number, z: number, yaw: number, walking: boolean, hidden?: boolean } | null} */ led) {
      const c = camels[k];
      if (!c) return false;
      c.led = led;
      c.rig.group.visible = !led?.hidden;
      if (led) place(c, 0);
      return true;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ catPos) {
      if (still) return; // held still: nothing is stepped
      const step = Math.min(dt, 0.1);
      for (const c of camels) {
        if (c.led) { c.state.moving = c.led.walking; c.state.lie = 0; c.state.amp += ((c.led.walking ? 1 : 0) - c.state.amp) * Math.min(1, step * 5); if (c.led.walking) c.state.gait += CAMEL.speed * step * CAMEL.gait; } else stepCamel(c.def, c.state, step, catPos);
        place(c, t);
      }
      paintMotes(t);
      fauna.update(t, catPos); beasts.update(t, catPos); drift.update(t);
      if (wind) { wind.uWindT.value = t; wind.uWindAmp.value = 0.3 + 0.5 * windAt(t); }
    },
    dispose() {
      scene.remove(group);
      scene.remove(faunaGroup);
      fauna.dispose(); beasts.dispose();
      if (drift.object) scene.remove(drift.object);
      drift.dispose();
      for (const g of Object.values(geos)) g.dispose();
      paint.dispose();
      for (const c of camels) /** @type {THREE.Material} */ (c.rig.cloth.material).dispose();
      motes.geometry.dispose(); /** @type {THREE.Material} */ (motes.material).dispose(); motes.dispose();
      if (wind) { wind.uWindAmp.value = 0; wind.uWindT.value = 0; }
    },
  };
}
