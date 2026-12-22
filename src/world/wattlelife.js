// =============================================================================
// WATTLE CREEK (slice 2: life). THE DRAWING of the place's ambient animals: Dusty the young red kangaroo on the plain, the mob of six red kangaroos on their seeded loop (heads up and turned toward
// the cat when she is near, grazing the rest of the time, never fleeing and never in a leaping pose), four koalas asleep in the gum forks, the kookaburra on her perches and the two station cows
// standing in the yard. Where each one IS comes from wattlelifepose.js (from australialifeplan.js) as a pure function of the life's one clock T; under reduced motion T stays at STILL_T and
// everything holds still. Animals only: no people, no brands, nothing frightening or hurt. The sound spots ring EXISTING sounds only. Part of the lazy stage (wattlestageb.js); nothing here runs
// at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as L from './australialifeplan.js';
import * as Q from './wattlelifepose.js';
import { createWattleBirds } from './wattlebirds.js'; import { createWattleAnimals } from './wattleanimals.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @typedef {{ root: THREE.Group, head: THREE.Object3D }} Figure */

export function createWattleLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'wattle:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {Map<number, THREE.Material>} */ const mats = new Map();
  const matOf = (/** @type {number} */ hex) => { let m = mats.get(hex); if (!m) { m = litMaterial(hex, { roughness: 0.9 }); mats.set(hex, m); } return m; };
  const part = (/** @type {THREE.Object3D} */ into, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s = [1, 1, 1]) => {
    geos.push(g);
    const m = mark(new THREE.Mesh(g, matOf(hex)));
    m.position.set(x, y, z); m.scale.set(...s);
    into.add(m);
    return m;
  };
  const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 6);
  const leg = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h) => new THREE.CylinderGeometry(r0, r1, h, 6);

  /** A red kangaroo standing upright-ish (a walking grazer, not a leaping pose): pear body, long tail on the ground, two strong back legs, small arms, a head on its own pivot. Faces +z. */
  function roo(/** @type {number} */ k, /** @type {number} */ fur) {
    const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(k); root.add(body);
    part(body, ball(0.42), fur, 0, 0.78, -0.05, [0.75, 1.15, 0.9]);
    part(body, ball(0.3), 0xefd9b8, 0, 0.7, 0.2, [0.7, 1, 0.55]); // the pale belly
    const tail = part(body, new THREE.ConeGeometry(0.14, 1.1, 6), fur, 0, 0.3, -0.7); tail.rotation.x = -Math.PI / 2 - 0.35;
    for (const sx of [-1, 1]) {
      part(body, leg(0.1, 0.07, 0.7), 0xa0502e, sx * 0.2, 0.35, -0.12);
      part(body, ball(0.08), 0x6a3a22, sx * 0.2, 0.04, 0.1, [0.8, 0.5, 2]); // the long back foot
      part(body, leg(0.035, 0.03, 0.4), 0xa0502e, sx * 0.3, 0.78, 0.2).rotation.x = 0.5; // a small arm
    }
    const head = new THREE.Group(); head.position.set(0, 1.28, 0.12); body.add(head);
    part(head, ball(0.15), fur, 0, 0.03, 0.08, [0.8, 0.9, 1.3]);
    part(head, ball(0.04), 0x2a1c14, 0, 0.02, 0.33); // the nose
    for (const sx of [-1, 1]) { part(head, ball(0.025), 0x1c1410, sx * 0.08, 0.09, 0.2); part(head, new THREE.ConeGeometry(0.045, 0.2, 5), fur, sx * 0.07, 0.24, -0.02); }
    return /** @type {Figure} */ ({ root, head });
  }
  /** A koala asleep in a fork: a grey round body hugging the trunk, round ears, a dark nose. Faces +z. */
  function koala() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.26), 0x8a8a90, 0, 0, 0, [0.9, 1, 0.8]);
    head.position.set(0, 0.2, 0.1); root.add(head);
    part(head, ball(0.16), 0x9a9aa0, 0, 0, 0.04);
    part(head, ball(0.045), 0x26262a, 0, -0.02, 0.2, [1, 1.3, 0.8]);
    for (const sx of [-1, 1]) part(head, ball(0.08), 0xc8c8cc, sx * 0.14, 0.12, 0, [1, 1, 0.5]);
    return /** @type {Figure} */ ({ root, head });
  }
  /** The kookaburra: a stocky bird, brown back, cream front, a big head, a big bill, a long tail. Faces +z. */
  function kookaburra() {
    const root = new THREE.Group(), head = new THREE.Group();
    part(root, ball(0.14), 0x7a5a3c, 0, 0.2, 0, [0.9, 1.1, 1.4]);
    part(root, ball(0.1), 0xefe3c8, 0, 0.16, 0.08, [0.9, 1, 1.1]);
    part(root, new THREE.ConeGeometry(0.05, 0.3, 5), 0x6a4a30, 0, 0.12, -0.28).rotation.x = -Math.PI / 2;
    head.position.set(0, 0.36, 0.1); root.add(head);
    part(head, ball(0.1), 0xefe3c8, 0, 0, 0.02, [1, 1, 1.05]);
    part(head, ball(0.1), 0x7a5a3c, 0, 0.03, -0.01, [1.02, 0.5, 1.05]); // the brown cap
    part(head, new THREE.ConeGeometry(0.045, 0.2, 5), 0x4a3a2a, 0, -0.01, 0.18).rotation.x = Math.PI / 2; // the big bill
    part(head, ball(0.018), 0x1c1410, -0.07, 0.03, 0.08); part(head, ball(0.018), 0x1c1410, 0.07, 0.03, 0.08);
    root.scale.setScalar(1.5);
    return /** @type {Figure} */ ({ root, head });
  }
  /** A station cow: a plain cream-and-brown cow with no marks or tags: body, four legs, a head on its own pivot, short horns-less ears. Faces +z. */
  function cow(/** @type {number} */ tone) {
    const root = new THREE.Group(), head = new THREE.Group(), coat = tone ? 0xb8a58c : 0x8a6a4a;
    part(root, ball(0.5), coat, 0, 1.0, 0, [0.75, 0.7, 1.45]);
    part(root, ball(0.3), 0xe6dccb, 0, 0.8, 0.1, [1, 0.5, 1.4]); // a pale belly
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(root, leg(0.07, 0.06, 0.8), 0x5a4630, sx * 0.25, 0.4, sz * 0.5);
    part(root, new THREE.ConeGeometry(0.04, 0.6, 5), coat, 0, 0.9, -0.85).rotation.x = Math.PI + 0.2; // the tail
    head.position.set(0, 1.2, 0.8); root.add(head);
    part(head, ball(0.2), coat, 0, -0.02, 0.1, [0.85, 0.95, 1.25]);
    part(head, ball(0.1), 0xe6c8b8, 0, -0.1, 0.34, [1.1, 0.8, 0.8]);
    for (const sx of [-1, 1]) { part(head, ball(0.025), 0x1c1410, sx * 0.12, 0.06, 0.24); part(head, ball(0.06), coat, sx * 0.22, 0.08, 0.0, [1.6, 0.6, 0.8]); }
    return /** @type {Figure} */ ({ root, head });
  }
  const vcMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  /** Merges the loose parts of every group in a figure into one vertex-coloured mesh per group (a handful of draws for the whole cast, as the plan's budget wants). */
  function bake(/** @type {THREE.Object3D} */ node) {
    for (const c of [...node.children]) if (!/** @type {THREE.Mesh} */ (c).isMesh) bake(c);
    const meshes = /** @type {THREE.Mesh[]} */ (node.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh));
    if (!meshes.length) return;
    const parts = meshes.map((m) => {
      m.updateMatrix();
      const g = m.geometry.clone().applyMatrix4(m.matrix).toNonIndexed(), col = /** @type {THREE.MeshStandardMaterial} */ (m.material).color, n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      return g;
    });
    const merged = mergeGeometries(parts) ?? new THREE.BufferGeometry();
    for (const g of parts) g.dispose();
    for (const m of meshes) node.remove(m);
    geos.push(merged);
    node.add(mark(new THREE.Mesh(merged, vcMat)));
  }
  const put = (/** @type {Figure} */ f) => { bake(f.root); group.add(f.root); return f; };

  // ---- the cast ---------------------------------------------------------------------------------------------------------------------------
  const dusty = put(roo(0.8, 0xc4623a)), dustyPose = /** @type {Q.Pose} */ ({ x: 0, z: 0, yaw: 0, go: false });
  const mob = Q.MOB.map((m) => put(roo(0.95 + (m.i % 3) * 0.06, m.i % 2 ? 0xb85a36 : 0xc96a40)));
  const rooPose = /** @type {Q.Pose} */ ({ x: 0, z: 0, yaw: 0, go: false });
  /** The story's hand on the cast (placestory/wattle): Dusty's pose, and where each roo is to stand (they ease there). null: the animals keep their own routes. */
  const led = /** @type {{ dusty: { x: number, z: number, yaw: number, go: boolean } | null, mob: readonly { x: number, z: number }[] | null }} */ ({ dusty: null, mob: null });
  const held = mob.map(() => ({ x: NaN, z: NaN }));
  const koalas = Array.from({ length: L.LIFE_COUNTS.koalas }, (_v, i) => { const f = put(koala()), s = Q.koalaFork(i); f.root.position.set(s.x, s.y, s.z); f.root.rotation.y = s.yaw; return f; });
  const bird = put(kookaburra());
  const cows = L.COWS.map((s, i) => { const f = put(cow(i)); f.root.position.set(s.x, 0, s.z); f.root.rotation.y = i ? -2.2 : 0.9; return f; });
  const flock = createWattleBirds(ctx); const critters = createWattleAnimals(ctx); /* the wild-animals pass: lizards and tree frogs (the nature kit) */ // the beauty pass: a magpie and a galah on the plain, butterflies and a bee at the billabong shrubs (the nature kit)
  const cowYaw = L.COWS.map((_s, i) => (i ? -2.2 : 0.9));

  // ---- per frame ----------------------------------------------------------------------------------------------------------------------------
  /** @type {Record<string, number>} */ const noticed = {};
  const beat = L.SOUND_SPOTS.map(() => NaN);
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { T += Math.min(dt, 0.1); S += Math.min(dt, 0.1); }
    frames++;
    flock.update(T, cat); critters.update(T, cat);
    const bobOf = (/** @type {Q.Pose} */ p, /** @type {number} */ w) => (still || !p.go ? 0 : Math.abs(Math.sin(T * 3 + w)) * 0.05); // a soft walking bob, nothing like a leap
    const look = (/** @type {Figure} */ f, /** @type {Q.Pose} */ p, /** @type {number} */ reach, /** @type {number} */ w, /** @type {string} */ name) => {
      const n = noticed[name] = Q.notice(p.x, p.z, cat, reach);
      const yaw = cat && n > 0 && !p.led ? Q.turnToward(p.yaw, Math.atan2(cat.x - p.x, cat.z - p.z), n * 0.8) : p.yaw; // she turns to look, gently; nothing flees
      f.root.position.set(p.x, bobOf(p, w), p.z);
      f.root.rotation.y = yaw;
      f.head.rotation.x = still ? 0.45 * (1 - n) : (0.45 + 0.12 * Math.sin(T * 0.8 + w)) * (1 - n) * (p.go ? 0.3 : 1); // grazing (head down) until she is near, then head up
    };
    Q.routePose(Q.DUSTY_STOPS, Q.SPEED.dusty, false, T, 0, dustyPose);
    dustyPose.led = false;
    if (led.dusty) Object.assign(dustyPose, led.dusty, { led: true });
    look(dusty, dustyPose, Q.NOTICE.dusty, 0, 'dusty');
    mob.forEach((f, i) => { Q.rooPose(i, T, rooPose); rooPose.led = false; const w = led.mob?.[i]; if (w) Q.easeTo(held[i], w, still ? 0 : dt, rooPose); look(f, rooPose, Q.NOTICE.roo, i * 1.3, `roo${i}`); });
    koalas.forEach((f, i) => { f.head.rotation.x = still ? 0.5 : 0.5 + Math.sin(T * 0.6 + i * 1.9) * 0.03; f.root.scale.setScalar(still ? 1 : 1 + Math.sin(T * 0.9 + i) * 0.015); }); // asleep: head down, a slow breath; they do not wake
    const pk = L.KOOKABURRA[Q.perchAt(T)];
    bird.root.position.set(pk.x, 2.4, pk.z);
    const bn = noticed.kookaburra = Q.notice(pk.x, pk.z, cat, Q.NOTICE.kookaburra);
    bird.root.rotation.y = cat && bn > 0 ? Q.turnToward(0.6, Math.atan2(cat.x - pk.x, cat.z - pk.z), bn) : 0.6;
    bird.head.rotation.x = still ? 0 : -0.1 * bn + Math.sin(T * 5) * 0.05 * (bn > 0 ? 1 : 0.2);
    cows.forEach((f, i) => {
      const s = L.COWS[i], n = noticed[`cow${i}`] = Q.notice(s.x, s.z, cat, Q.NOTICE.cow);
      f.root.rotation.y = cat && n > 0 ? Q.turnToward(cowYaw[i], Math.atan2(cat.x - s.x, cat.z - s.z), n * 0.6) : cowYaw[i];
      f.head.rotation.x = still ? 0.5 * (1 - n) : (0.5 + 0.1 * Math.sin(T * 0.5 + i * 2)) * (1 - n); // drinking and grazing, a lifted head when she is near
    });
    const near = new Set(Q.soundsNear(cat));
    L.SOUND_SPOTS.forEach((_s, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[i];
      if (pick && near.has(i)) try { audio?.[pick[0]]?.(pick[1], pick[2]); } catch { /* the walk's audio is optional */ }
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The story's hooks: `lead(dusty, mob)` takes the cast by the hand, `lead(null, null)` gives it back. */
    story: { lead(/** @type {typeof led.dusty} */ dusty, /** @type {typeof led.mob} */ mob) { led.dusty = dusty; led.mob = mob; if (!mob) for (const h of held) { h.x = NaN; h.z = NaN; } } },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, critters: critters.positions(), birds: flock.positions(), noticed: { ...noticed }, dusty: { x: dusty.root.position.x, z: dusty.root.position.z }, mob: mob.map((f) => ({ x: f.root.position.x, z: f.root.position.z })), koalas: koalas.map((f) => ({ x: f.root.position.x, y: f.root.position.y, z: f.root.position.z })), bird: { x: bird.root.position.x, z: bird.root.position.z }, cows: cows.map((f) => ({ x: f.root.position.x, z: f.root.position.z })) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      flock.dispose(); critters.dispose();
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
      vcMat.dispose();
    },
  };
}
