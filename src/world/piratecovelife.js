// =============================================================================
// PIRATE COVE (slice 2: life). THE DRAWING of the cove's ambient life: the three gulls of the crew (white, a paper hat each, sitting at fixed posts and turning their heads to the cat), the nine
// crabs (they scuttle sideways along their short routes and slip into their holes when the cat comes near), the tide-pool props (a starfish, a snail, small fish), the ambient sound spots (existing
// sounds only) and the cosmetic tide. Where each one IS comes from piratecovelifepose.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T and the tide
// at rest, so everything holds still. Nothing here swoops, takes, chases or hurts. Part of the lazy stage (piratecovestageb.js); nothing runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { GULLS, CRABS, POOL_PROPS, SOUND_SPOTS } from './piratecovelifeplan.js';
import { PIRATECOVE_GROUND, WATERS, LOOK } from './piratecoveplan.js';
import * as Q from './piratecovelifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 7, 5), x, y, z, o), hex);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 6), x, y, z, o), hex);
const GULL_SCALE = 1.7, CRAB_SCALE = 1.4;

/** A gull's body, facing +z: white chest, grey wings folded, a dark-tipped tail and two yellow-orange feet. */
function gullBody() {
  return merged([
    ball(0.2, 0, 0.3, 0, 0xf4f1ea, { sy: 0.9, sz: 1.6 }), // the body
    ball(0.12, 0, 0.36, 0.22, 0xf4f1ea), // the breast
    paint(place(new THREE.BoxGeometry(0.34, 0.05, 0.4), 0, 0.42, -0.05, { pitch: -0.12 }), 0x9aa4ad), // the folded wings
    cone(0.08, 0.28, 0, 0.32, -0.42, 0xf4f1ea, { pitch: -Math.PI / 2 - 0.3 }), // the tail
    paint(place(new THREE.BoxGeometry(0.04, 0.12, 0.04), -0.07, 0.06, 0.02), 0xe69a3a), paint(place(new THREE.BoxGeometry(0.04, 0.12, 0.04), 0.07, 0.06, 0.02), 0xe69a3a),
  ]);
}
/** A gull's head, pivoting at its neck: round and white, a yellow beak, two dark eyes and a little paper hat (cream, folded like a boat). */
function gullHead() {
  return merged([
    ball(0.11, 0, 0, 0.02, 0xf4f1ea),
    cone(0.04, 0.2, 0, -0.01, 0.17, 0xf0b73a, { pitch: Math.PI / 2 }), // the beak
    ball(0.02, -0.065, 0.03, 0.08, 0x1c1c22), ball(0.02, 0.065, 0.03, 0.08, 0x1c1c22),
    paint(place(new THREE.BoxGeometry(0.22, 0.1, 0.07), 0, 0.12, 0, { yaw: 0 }), 0xeee3c4), // the hat's brim, side to side
    cone(0.1, 0.1, 0, 0.19, 0, 0xf4ead0, { sz: 0.45 }), // the hat's peak
  ]);
}
/** A crab, facing +z (its claws forward): a flat orange-red shell, two claws, two eye stalks and four stubby legs a side. */
function crabBody() {
  const parts = [ball(0.11, 0, 0.07, 0, 0xd8583a, { sy: 0.55, sz: 0.8, sx: 1.2 }), ball(0.05, -0.15, 0.09, 0.14, 0xe46a46), ball(0.05, 0.15, 0.09, 0.14, 0xe46a46), ball(0.018, -0.04, 0.17, 0.08, 0x1c1c22), ball(0.018, 0.04, 0.17, 0.08, 0x1c1c22)];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) parts.push(paint(place(new THREE.BoxGeometry(0.12, 0.025, 0.025), s * 0.17, 0.04, -0.06 + k * 0.06, { roll: s * 0.4 }), 0xc04a30));
  return merged(parts);
}
/** The tide-pool props, flat on the sand at their spots: a starfish, a snail on its shell, a small fish. */
function poolProps() {
  const [fish, snail, star] = [POOL_PROPS[2], POOL_PROPS[1], POOL_PROPS[0]], parts = [];
  for (let k = 0; k < 5; k++) { // the starfish: five arms round a centre
    const a = (k / 5) * Math.PI * 2;
    parts.push(paint(place(new THREE.ConeGeometry(0.06, 0.3, 4), star.x + Math.sin(a) * 0.12, 0.05, star.z + Math.cos(a) * 0.12, { pitch: Math.PI / 2, yaw: a }), 0xe89a4a));
  }
  parts.push(ball(0.08, star.x, 0.06, star.z, 0xf0aa5a, { sy: 0.5 }));
  parts.push(ball(0.09, snail.x, 0.1, snail.z, 0xb9895a, { sy: 1.0 }), paint(place(new THREE.TorusGeometry(0.06, 0.02, 5, 8), snail.x, 0.11, snail.z + 0.02), 0x8a6238), ball(0.06, snail.x, 0.04, snail.z + 0.12, 0xcfc3a2, { sy: 0.5, sz: 1.5 })); // the shell and its body
  parts.push(ball(0.09, fish.x, 0.06, fish.z, 0x7fb0c8, { sx: 0.6, sy: 0.6, sz: 1.5 }), cone(0.07, 0.12, fish.x, 0.06, fish.z - 0.17, 0x6a9ab4, { pitch: -Math.PI / 2 })); // a small fish stranded in the shallows' edge, looking at home
  return merged(parts);
}

export function createPiratecoveLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'piratecove:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  // ---- the gull crew ----
  const bodyGeo = gullBody(), headGeo = gullHead();
  const gulls = GULLS.map((g, i) => {
    const y = PIRATECOVE_GROUND.y(g.x, g.z), root = mark(new THREE.Group());
    root.name = `piratecove:gull-${i}`;
    root.position.set(g.x, y, g.z); root.scale.setScalar(GULL_SCALE);
    root.add(mark(new THREE.Mesh(bodyGeo, mat)));
    const head = mark(new THREE.Mesh(headGeo, mat));
    head.position.set(0, 0.52, 0.2);
    root.add(head);
    group.add(root);
    return { root, head, yaw: Math.PI };
  });

  // ---- the crabs and their holes ----
  const nCrab = bare ? CRABS.length - 3 : CRABS.length;
  const crabGeo = crabBody();
  const crabs = new THREE.InstancedMesh(crabGeo, mat, nCrab);
  crabs.name = 'piratecove:crabs'; crabs.frustumCulled = false; mark(crabs);
  group.add(crabs);
  const holes = mark(new THREE.Mesh(merged(CRABS.slice(0, nCrab).map((c) => paint(place(new THREE.CircleGeometry(0.17, 8), c.spot.x, PIRATECOVE_GROUND.y(c.spot.x, c.spot.z) + 0.03, c.spot.z, { pitch: -Math.PI / 2 }), 0x4a3a2a))), mat));
  holes.name = 'piratecove:crab-holes';
  group.add(holes);

  // ---- the tide-pool props ----
  const propGeo = poolProps();
  const props = mark(new THREE.Mesh(propGeo, mat));
  props.name = 'piratecove:pool-props';
  group.add(props);

  // ---- the tide: a pale shallow edge on the beach side of the waterline, moving 0.2 m ----
  const W = WATERS[0], tideGeo = new THREE.PlaneGeometry(400, 1.1), tideMat = new THREE.MeshBasicMaterial({ color: LOOK.sea, transparent: true, opacity: 0.5, depthWrite: false });
  const tide = mark(new THREE.Mesh(tideGeo, tideMat));
  tide.name = 'piratecove:tide'; tide.rotation.x = -Math.PI / 2; tide.frustumCulled = false;
  group.add(tide);

  // ---- per frame ----
  const gp = { x: 0, z: 0, yaw: 0, look: 0, glance: 0 }, cp = { x: 0, z: 0, yaw: 0, out: 1 }, dummy = new THREE.Object3D(), beat = SOUND_SPOTS.map(() => -1);
  /** @type {{ x: number, z: number }[]} */ const crabAt = CRABS.map(() => ({ x: 0, z: 0 }));
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false, seen = 0;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { const step = Math.min(dt, 0.1); T += step; S += step; }
    frames++;
    let look = 0;
    gulls.forEach((g, i) => {
      Q.gullPose(i, T, cat, gp);
      const turn = Math.atan2(Math.sin(gp.yaw - g.yaw), Math.cos(gp.yaw - g.yaw));
      g.yaw = still ? gp.yaw : g.yaw + Math.sign(turn) * Math.min(Math.abs(turn), dt * 2.5); // a gentle turn, never a snap
      g.root.rotation.y = g.yaw;
      g.head.rotation.set(still ? 0 : Math.sin(T * 1.3 + i) * 0.06 - gp.look * 0.12, 0, 0);
      look = Math.max(look, gp.look);
    });
    seen = look;
    for (let i = 0; i < nCrab; i++) {
      Q.crabPose(i, T, cat, cp);
      crabAt[i].x = cp.x; crabAt[i].z = cp.z;
      const s = Math.max(0.001, cp.out) * CRAB_SCALE;
      dummy.position.set(cp.x, PIRATECOVE_GROUND.y(cp.x, cp.z) - (1 - cp.out) * 0.08, cp.z);
      dummy.rotation.set(0, cp.yaw, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      crabs.setMatrixAt(i, dummy.matrix);
    }
    crabs.instanceMatrix.needsUpdate = true;
    tide.position.set(0, 0.046, W.maxZ + 0.55 + (still ? 0 : Q.tideOffset(T)));
    // the sound spots: while the cat stands near one, its own small sound every SOUND_PERIOD seconds (existing sounds only)
    SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const c = Q.SOUND_CALLS[i];
      if (cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < Q.SOUND_NEAR) audio?.[c.call]?.(c.volume);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update, group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, gulls: gulls.length, crabs: nCrab, seen, tideZ: tide.position.z, crab: crabAt.map((c) => ({ ...c })), gullYaw: gulls.map((g) => g.yaw) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of [bodyGeo, headGeo, crabGeo, holes.geometry, propGeo, tideGeo]) g.dispose();
      for (const m of [mat, tideMat]) m.dispose();
      crabs.dispose();
    },
  };
}
