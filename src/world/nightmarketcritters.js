// =============================================================================
// THE NIGHT MARKET'S WILD ANIMALS: THE DRAWING. Three Asian common toads in the wet gutters, three house geckos on the lit window panes and three garden snails on the damp stone: THREE instanced draws, one per kind
// (about 2,300 triangles all told). Each is a believable little body built of rounded parts, painted by vertex colour: the toad squat and warty with gold eyes, a pale throat and folded hind legs; the gecko flat on
// its wall with a tapering tail, splayed feet, a pale belly and dark saddle bands; the snail with its coiled amber shell, a pale foot and two eye stalks. The gecko's tail and the snail's stalks sway in the vertex
// shader (`aSway`, no new draw). Where each one is comes from nightmarketcritterplan.js alone (a pure function of the life's one clock). Each turns to look at the cat inside its radius, never runs, never
// blocks, casts no shadow, holds no light and no collider. The stage adds the group; the life drives it (`userData.critters`): LOW draws half of each kind, LITE none, reduced motion one quiet frame.
// Part of the lazy stage (nightmarketstageb.js). Draws no random number and reads no clock.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as C from './nightmarketcritterplan.js';
import * as P from './nightmarketplan.js';

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => (v < a ? a : v > b ? b : v);
/** A part: a unit sphere of w x h segments scaled to radii (rx, ry, rz) at (x, y, z), painted `hex`; `sway(x, y, z)` is its weight 0..1 in the shader's sway. */
const blob = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(1, w, h), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), hex, 0);
/** Merges the parts and gives every vertex its `aSway` (the weight function of its position). */
function build(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {(x: number, y: number, z: number) => number} */ sway = () => 0) {
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  const pos = g.attributes.position, w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) w[i] = sway(pos.getX(i), pos.getY(i), pos.getZ(i));
  g.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  return g;
}
/** A tapered tube along an axis ('x' or 'y' or 'z'), `len` long from radius r0 (at 0) to r1, open ended, from (x, y, z) in direction (dx, dy, dz). */
function tube(/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ len, /** @type {number} */ sides, /** @type {number} */ rows, /** @type {number[]} */ from, /** @type {number[]} */ dir, /** @type {number} */ hex) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, rows, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()));
  g.translate(from[0], from[1], from[2]);
  return K.paint(g, hex, 0);
}

// ---- the toad: squat, warty, olive-brown, gold eyes with a dark bar, a pale throat, folded hind legs. Faces +z, sits on y 0. ~350 triangles. -------------------------------------------------
const TOAD = { back: 0x948058, head: 0x9a8660, wart: 0xb2a070, gland: 0x6a5840, saddle: 0x6c5a38, eye: 0xe0aa30, bar: 0x181410, thigh: 0x86724c, foot: 0x6a5a40, throat: 0xc8b88c };
function toadGeo() {
  /** @type {THREE.BufferGeometry[]} */
  const p = [
    blob(8, 5, 0.15, 0.1, 0.19, 0, 0.1, -0.02, TOAD.back), // the squat body
    blob(6, 3, 0.1, 0.05, 0.13, 0, 0.05, 0.1, TOAD.throat), // the pale throat and belly, low and forward
    blob(6, 4, 0.11, 0.075, 0.09, 0, 0.15, 0.16, TOAD.head), // the broad head
    blob(5, 3, 0.04, 0.045, 0.04, -0.07, 0.215, 0.17, TOAD.eye), blob(5, 3, 0.04, 0.045, 0.04, 0.07, 0.215, 0.17, TOAD.eye), // the bulging gold eyes
    K.paint(K.place(new THREE.BoxGeometry(0.05, 0.012, 0.012), -0.07, 0.218, 0.205), TOAD.bar, 0), K.paint(K.place(new THREE.BoxGeometry(0.05, 0.012, 0.012), 0.07, 0.218, 0.205), TOAD.bar, 0), // the dark bar of each eye
    blob(5, 3, 0.04, 0.025, 0.065, -0.085, 0.2, 0.06, TOAD.gland), blob(5, 3, 0.04, 0.025, 0.065, 0.085, 0.2, 0.06, TOAD.gland), // the glands behind the eyes
    blob(4, 3, 0.025, 0.02, 0.025, 0.05, 0.195, -0.03, TOAD.wart), blob(4, 3, 0.025, 0.02, 0.025, -0.07, 0.185, -0.1, TOAD.wart), blob(4, 3, 0.025, 0.02, 0.025, 0.04, 0.17, -0.14, TOAD.wart), // warts on the back
    blob(6, 3, 0.11, 0.045, 0.14, 0, 0.17, -0.04, TOAD.saddle), // the dark saddle down the back
    blob(6, 3, 0.07, 0.07, 0.1, -0.15, 0.09, -0.11, TOAD.thigh), blob(6, 3, 0.07, 0.07, 0.1, 0.15, 0.09, -0.11, TOAD.thigh), // the folded hind legs
    blob(4, 3, 0.045, 0.02, 0.07, -0.17, 0.02, -0.01, TOAD.foot), blob(4, 3, 0.045, 0.02, 0.07, 0.17, 0.02, -0.01, TOAD.foot), // the hind feet
    tube(0.026, 0.042, 0.1, 4, 1, [-0.09, 0.1, 0.12], [-0.1, -1, 0.15], TOAD.foot), tube(0.026, 0.042, 0.1, 4, 1, [0.09, 0.1, 0.12], [0.1, -1, 0.15], TOAD.foot), // the front legs
  ];
  return build(p);
}

// ---- the gecko: flat on the wall (z 0 is the wall, +z outward, head toward +x), pale pink-grey with dark saddle bands, big dark eyes, a tapering tail, splayed feet. ~250 triangles. ----------
const GECKO = { back: 0xcbb69c, band: 0x7a6650, belly: 0xe2d2c0, eye: 0x1a1410, leg: 0xb8a288 };
const geckoTail = (/** @type {number} */ x) => clamp((-x - 0.08) / 0.3, 0, 1); // the tail sways from where it leaves the body
function geckoGeo() {
  /** @type {THREE.BufferGeometry[]} */
  const p = [
    blob(8, 5, 0.12, 0.052, 0.034, 0, 0, 0.04, GECKO.back), // the body
    blob(7, 4, 0.075, 0.046, 0.03, 0.15, 0, 0.04, GECKO.back), // the wedge of the head
    blob(5, 3, 0.017, 0.017, 0.017, 0.165, -0.03, 0.07, GECKO.eye), blob(5, 3, 0.017, 0.017, 0.017, 0.165, 0.03, 0.07, GECKO.eye), // the big dark eyes
    blob(4, 3, 0.022, 0.05, 0.012, -0.04, 0, 0.073, GECKO.band), blob(4, 3, 0.022, 0.05, 0.012, 0.03, 0, 0.073, GECKO.band), // the dark saddle bands
    tube(0.03, 0.004, 0.3, 5, 3, [-0.1, 0, 0.035], [-1, 0, 0], GECKO.back), // the tail, tapering to a point
    tube(0.016, 0.034, 0.075, 4, 1, [0.09, 0.04, 0.03], [0.4, 1, 0], GECKO.leg), tube(0.016, 0.034, 0.075, 4, 1, [0.09, -0.04, 0.03], [0.4, -1, 0], GECKO.leg), // the front legs, splayed
    tube(0.016, 0.036, 0.085, 4, 1, [-0.07, 0.04, 0.03], [-0.5, 1, 0], GECKO.leg), tube(0.016, 0.036, 0.085, 4, 1, [-0.07, -0.04, 0.03], [-0.5, -1, 0], GECKO.leg), // the hind legs
  ];
  return build(p, (x) => geckoTail(x));
}

// ---- the snail: a pale foot, a raised head with two eye stalks, an amber coiled shell. Faces +z, sits on y 0. ~190 triangles. ---------------------------------------------------------------
const SNAIL = { foot: 0xcdbb9c, shell: 0xa8743c, coil: 0x6e4626, eye: 0x1a1410 };
function snailGeo() {
  /** @type {THREE.BufferGeometry[]} */
  const p = [
    blob(7, 4, 0.05, 0.028, 0.14, 0, 0.028, 0, SNAIL.foot), // the long foot
    blob(5, 3, 0.04, 0.045, 0.045, 0, 0.06, 0.12, SNAIL.foot), // the raised head
    tube(0.008, 0.005, 0.08, 4, 1, [-0.02, 0.085, 0.14], [-0.25, 1, 0.3], SNAIL.foot), tube(0.008, 0.005, 0.08, 4, 1, [0.02, 0.085, 0.14], [0.25, 1, 0.3], SNAIL.foot), // the eye stalks
    blob(4, 3, 0.012, 0.012, 0.012, -0.045, 0.16, 0.168, SNAIL.eye), blob(4, 3, 0.012, 0.012, 0.012, 0.045, 0.16, 0.168, SNAIL.eye), // their dark tips
    blob(7, 5, 0.08, 0.085, 0.1, 0, 0.11, -0.03, SNAIL.shell), // the shell
    blob(5, 3, 0.055, 0.055, 0.07, 0, 0.155, -0.05, SNAIL.coil), // the coil on top
  ];
  return build(p, (_x, y, z) => (y > 0.1 && z > 0.12 ? clamp((y - 0.1) / 0.08, 0, 1) : 0));
}

/** Gives a mesh's material its own copy, patched so `aSway` moves a vertex along `axis` ('y' for a gecko's tail, 'x' for a snail's stalks) by `uAmp` x a slow wave of `uT`, with its own phase from the instance's place. */
function sway(/** @type {THREE.InstancedMesh} */ mesh, /** @type {string} */ key, /** @type {string} */ axis, /** @type {number} */ speed, /** @type {number} */ scale) {
  const uniforms = { uCritT: { value: C.CRITTER_STILL_T }, uCritAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uCritT;\nuniform float uCritAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed.${axis} += sin(uCritT * ${speed.toFixed(2)} + instanceMatrix[3][0] * 2.3 + instanceMatrix[3][2] * 1.7 - transformed.x * 9.0) * aSway * uCritAmp * ${scale.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => key;
  mesh.material = mat;
  return uniforms;
}

/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const wrap = (/** @type {number} */ a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

/** Builds the three draws as one group (the stage adds it; `userData.critters` is what the life drives). */
export function createNightmarketCritters() {
  const group = new THREE.Group();
  group.name = 'nightmarket:critters';
  const base = litMaterial(0xffffff, { vertexColors: true, roughness: 0.78, emissive: 0x3a2a30 });
  const toadsP = C.toads(), geckosP = C.geckos(), snailsP = C.snails();
  const toadGeometry = toadGeo(), geckoGeometry = geckoGeo(), snailGeometry = snailGeo();
  const toads = mark(new THREE.InstancedMesh(toadGeometry, base, toadsP.length)), geckos = mark(new THREE.InstancedMesh(geckoGeometry, base, geckosP.length)), snails = mark(new THREE.InstancedMesh(snailGeometry, base, snailsP.length));
  toads.name = 'nightmarket:toads'; geckos.name = 'nightmarket:geckos'; snails.name = 'nightmarket:snails';
  const tailU = sway(geckos, 'nightmarket-gecko-tail', 'y', 5.2, 0.05), stalkU = sway(snails, 'nightmarket-snail-stalks', 'x', 1.7, 0.02);
  for (const m of [toads, geckos, snails]) { m.frustumCulled = false; group.add(m); }
  const full = { toads: toadsP.length, geckos: geckosP.length, snails: snailsP.length };
  const ground = P.NIGHTMARKET_GROUND;
  const react = { toads: toadsP.map(() => 0), geckos: geckosP.map(() => 0), snails: snailsP.map(() => 0) };
  const tp = { x: 0, z: 0, lift: 0, yaw: 0, hop: 0, breath: 0 }, gp = { x: 0, y: 0, z: 0, roll: 0, wiggle: 0, bob: 0, yaw: 0 }, sp = { x: 0, z: 0, yaw: 0 };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  const shown = { toads: 0, geckos: 0, snails: 0 };
  let frames = 0;

  /** The eased 0..1 notice of the cat for animal `i` of a kind (0 when she is away, or under reduced motion). */
  const notice = (/** @type {number[]} */ r, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ radius, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {number} */ dt, /** @type {boolean} */ still) => {
    const want = !still && cat && Math.hypot(cat.x - x, cat.z - z) < radius ? 1 : 0;
    r[i] += (want - r[i]) * Math.min(1, dt * 2.2);
    return r[i];
  };

  /** One frame: `T` the life's clock, `strength` 1 (full), 0.5 (LOW: half of each kind) or 0 (LITE: none). */
  function update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {boolean} */ still, /** @type {number} */ strength) {
    const t = still ? C.CRITTER_STILL_T : T;
    group.visible = strength > 0;
    shown.toads = Math.floor(full.toads * strength + 1e-6); shown.geckos = Math.floor(full.geckos * strength + 1e-6); shown.snails = Math.floor(full.snails * strength + 1e-6);
    toads.count = shown.toads; geckos.count = shown.geckos; snails.count = shown.snails;
    tailU.uCritT.value = stalkU.uCritT.value = t;
    tailU.uCritAmp.value = stalkU.uCritAmp.value = strength > 0 ? 1 : 0;
    for (let i = 0; i < full.toads; i++) {
      C.toadPose(i, t, tp);
      const k = notice(react.toads, i, tp.x, tp.z, C.NOTICE.toad, cat, dt, still), look = cat ? Math.atan2(cat.x - tp.x, cat.z - tp.z) : tp.yaw;
      const yaw = tp.yaw + wrap(look - tp.yaw) * k * (1 - tp.hop), breath = 1 + (tp.breath * 0.05 + k * 0.05 * (0.5 + 0.5 * Math.sin(t * 5 + i))) * (1 - tp.hop);
      e.set(-tp.hop * 0.35, yaw, 0, 'YXZ'); q.setFromEuler(e); pos.set(tp.x, ground.y(tp.x, tp.z) + tp.lift, tp.z); sc.set(1.3, 1.3 * (breath - k * 0.04), 1.3);
      toads.setMatrixAt(i, m4.compose(pos, q, sc));
    }
    for (let i = 0; i < full.geckos; i++) {
      C.geckoPose(i, t, gp);
      const g = geckosP[i], k = notice(react.geckos, i, gp.x, gp.z, C.NOTICE.gecko, cat, dt, still), push = gp.bob * (0.5 + k) * 0.12;
      e.set(0, gp.yaw, gp.roll + gp.wiggle, 'YXZ'); q.setFromEuler(e); pos.set(gp.x + g.nx * push * 0.2, gp.y, gp.z + g.nz * push * 0.2); sc.set(1.5, 1.5, 1.5 + push * 3);
      geckos.setMatrixAt(i, m4.compose(pos, q, sc));
    }
    for (let i = 0; i < full.snails; i++) {
      C.snailPose(i, t * 4, sp);
      const k = notice(react.snails, i, sp.x, sp.z, C.NOTICE.snail, cat, dt, still), look = cat ? Math.atan2(cat.x - sp.x, cat.z - sp.z) : sp.yaw;
      e.set(-k * 0.2, sp.yaw + wrap(look - sp.yaw) * k * 0.6, 0, 'YXZ'); q.setFromEuler(e); pos.set(sp.x, ground.y(sp.x, sp.z), sp.z); sc.set(1.8, 1.8, 1.8);
      snails.setMatrixAt(i, m4.compose(pos, q, sc));
    }
    for (const m of [toads, geckos, snails]) m.instanceMatrix.needsUpdate = true;
    frames++;
  }
  update(0, C.CRITTER_STILL_T, undefined, true, 1); // the first frame is already drawn

  const api = {
    group,
    update,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, toads: shown.toads, geckos: shown.geckos, snails: shown.snails, visible: group.visible }),
    /** Triangles drawn by the three meshes at full strength (the budget test reads it). */
    triangles: () => [[toadGeometry, full.toads], [geckoGeometry, full.geckos], [snailGeometry, full.snails]].reduce((n, [g, c]) => n + /** @type {THREE.BufferGeometry} */ (g).attributes.position.count / 3 * /** @type {number} */ (c), 0),
    dispose() {
      for (const g of [toadGeometry, geckoGeometry, snailGeometry]) g.dispose();
      for (const m of [toads, geckos, snails]) { m.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
      base.dispose();
    },
  };
  group.userData.critters = api;
  return api;
}
