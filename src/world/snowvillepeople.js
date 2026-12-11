// SNOWVILLE'S VILLAGERS: the game's own jointed people (src/people/: face, arms, mittens, a real walk) in winter clothes, in place of the flat sprite figures of passes 12 to 26.
// The passes keep their schedules and places; each frame they only say where their villager is and what they are doing (show), and then step() poses everyone. Part of the lazy story stage.
// Nothing is built until a real camera is seen (a unit test without one keeps the passes' own sprite slots); the people code is then fetched, as the job system does, so it stays its own download. Reduced motion: the passes already hold still; the figures are posed without weight shift.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {{ x: number, y: number, z: number, hx?: number, hz?: number, vis?: number, act?: string, k?: number, tip?: number[] }} Shown */
/** What a pass needs of the villagers. @typedef {{ on: boolean, show: (id: string, s: Shown) => void, hide: () => void }} VillagerSink */
/** @typedef {typeof import('../people/index.js')} PeopleModule */
/** @typedef {ReturnType<PeopleModule['createPeopleKit']>} PeopleKit */
/** One built villager. @typedef {{ id: string, person: import('../types/people.js').Person, holder: THREE.Group, prop: THREE.Mesh | null, kind: string | null, gaze: ReturnType<PeopleKit['createGaze']>, s: Shown | null, walked: number, x: number, z: number, yaw: number, had: boolean }} Villager */

const BOOT = 0x4a3426;
const dress = (/** @type {string} */ kind, /** @type {string} */ sex, /** @type {number} */ height, /** @type {number} */ coat, /** @type {number} */ hat, /** @type {number} */ scarf, /** @type {number} */ mittens, /** @type {number} */ legs) => Object.freeze({
  kind, sex, height, top: { kind: 'coat', color: coat }, bottom: { kind: 'trousers', color: legs }, shoes: BOOT, hat: { kind: 'bobble', color: hat }, glasses: false, scarf, mittens,
});
// who is who: the look (x only picks the face, skin and hair from the spot's hash) and what they carry
export const VILLAGERS = Object.freeze({
  shoveller: { x: 5.5, look: dress('adult', 'm', 1.74, 0x3f6b48, 0xc8462f, 0xe8b83a, 0x7a3a30, 0x3a3a46), prop: 'shovel' },
  postman: { x: 8.2, look: dress('adult', 'f', 1.68, 0x33508f, 0x27345e, 0xd8503a, 0x27345e, 0x2e2e36), prop: 'sack' },
  kid0: { x: 22.4, look: dress('child', 'f', 1.2, 0xc8403c, 0xf2c13d, 0x4a9ad0, 0xf2c13d, 0x3e4a66), prop: 'sled' },
  kid1: { x: 20.9, look: dress('child', 'm', 1.12, 0x2f8f99, 0xe8703a, 0xf4f0e8, 0xe8703a, 0x4a4a52), prop: 'sled' },
  lighter: { x: -7, look: dress('adult', 'm', 1.78, 0x44366a, 0x2c2450, 0xf1e6c4, 0x3a2f28, 0x2e2e36), prop: 'pole' },
  lamper: { x: -5.3, look: dress('adult', 'f', 1.7, 0x8a4a2a, 0x3d7a52, 0xf4f0e8, 0x3d7a52, 0x3e4a66), prop: 'pole' },
  skater0: { x: -20.1, look: dress('adult', 'f', 1.66, 0xb23a52, 0xf4f0e8, 0xf4f0e8, 0xf4f0e8, 0x3e4a66), prop: null },
  skater1: { x: -22.6, look: dress('child', 'm', 1.3, 0x2f7f8c, 0xf2c13d, 0xf2c13d, 0xd8503a, 0x3e4a66), prop: null },
  angel: { x: -3.1, look: dress('child', 'f', 1.18, 0x2f6fb5, 0xe070b0, 0xe070b0, 0xf4f0e8, 0x4a4a52), prop: null },
  roller: { x: 9.4, look: dress('child', 'm', 1.24, 0xe8782a, 0x4eb86a, 0x4eb86a, 0x4a9ad0, 0x3e4a66), prop: null },
});

const WOOD = 0x7a5232; const STEEL = 0x8b95a3; const RED = 0xc23a30; const LEATHER = 0x7a4a26; const PAPER = 0xf2ede0;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
function paint(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const c = new THREE.Color(hex); const n = g.getAttribute('position').count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** The props, in the figure's own frame (it faces -z, feet on y = 0), one merged vertex-coloured mesh each. The pole is a metre long up +y, stretched from the hand to its tip. */
/** @type {Readonly<Record<string, () => THREE.BufferGeometry[]>>} */
const PROPS = Object.freeze({
  shovel: () => [paint(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 6).rotateX(-0.85).translate(0.02, 0.52, -0.5), WOOD), box(0.34, 0.03, 0.26, 0.02, 0.1, -0.95, STEEL)],
  sack: () => [paint(new THREE.SphereGeometry(0.2, 10, 8).scale(0.85, 1.05, 0.7).translate(-0.3, 0.86, 0.1), LEATHER), box(0.2, 0.05, 0.16, -0.3, 1.05, 0.1, PAPER), paint(new THREE.CylinderGeometry(0.014, 0.014, 0.74, 5).rotateZ(-0.8).translate(-0.03, 1.2, 0.17), LEATHER)],
  sled: () => [box(0.34, 0.035, 0.74, 0, 0.13, 0, RED), box(0.035, 0.05, 0.84, -0.15, 0.025, 0, STEEL), box(0.035, 0.05, 0.84, 0.15, 0.025, 0, STEEL), box(0.03, 0.09, 0.06, -0.15, 0.08, -0.26, WOOD), box(0.03, 0.09, 0.06, 0.15, 0.08, -0.26, WOOD), box(0.03, 0.09, 0.06, -0.15, 0.08, 0.26, WOOD), box(0.03, 0.09, 0.06, 0.15, 0.08, 0.26, WOOD)],
  pole: () => [paint(new THREE.CylinderGeometry(0.016, 0.02, 1, 6).translate(0, 0.5, 0), WOOD)],
});

const _hand = new THREE.Vector3(); const _dir = new THREE.Vector3(); const _up = new THREE.Vector3(0, 1, 0);
const TURN = 7; // rad/s a villager turns

/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, rung?: number }} o */
export function createSnowvillePeople({ scene, reducedMotion = false, rung = 0 }) {
  /** @type {PeopleKit | null} */ let kit = null;
  /** @type {Promise<void> | null} */ let ready = null;
  let dead = false;
  /** @type {Map<string, Villager>} */ const folk = new Map();
  /** @type {THREE.Material | null} */ let propMat = null;
  const spec = { mode: 'stand', t: 0, walked: 0, reducedMotion };
  const gazeOpts = { target: /** @type {THREE.Vector3 | null} */ (null), near: null, turnBody: false, reducedMotion };
  const eye = new THREE.Vector3();

  function build(/** @type {PeopleModule} */ m, /** @type {THREE.Camera} */ camera) {
    kit = m.createPeopleKit({ camera, reducedMotion, lodNear: () => m.lodNearFor(rung) });
    withLocalUuids('snowville-people', () => {
      propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
      for (const [id, v] of Object.entries(VILLAGERS)) {
        const k = /** @type {PeopleKit} */ (kit);
        const spot = k.buildSpot({ ...v.look, x: v.x, z: 0 });
        // a child's spot is a pair: keep the child, let the grown-up go
        const person = v.look.kind === 'child' && spot.people[1] ? spot.people[1] : spot.people[0];
        for (const p of spot.people) if (p !== person) { k.people.splice(k.people.indexOf(p), 1); p.dispose(); }
        const holder = new THREE.Group(); holder.name = `snowville:person:${id}`; holder.visible = false; holder.rotation.order = 'YXZ';
        holder.add(person.figure);
        let prop = /** @type {THREE.Mesh | null} */ (null);
        if (v.prop) {
          const parts = PROPS[v.prop](); // (each prop one mesh: one draw)
          prop = new THREE.Mesh(mergeGeometries(parts), propMat);
          for (const g of parts) g.dispose();
          prop.name = `snowville:person:${id}:${v.prop}`;
          (v.prop === 'pole' ? scene : holder).add(prop);
          prop.visible = v.prop !== 'pole';
        }
        holder.traverse((o) => Object.assign(o.userData, { noCast: true, noContactShadow: true, noMerge: true }));
        scene.add(holder);
        folk.set(id, { id, person, holder, prop, kind: v.prop, gaze: k.createGaze(person.look), s: /** @type {Shown | null} */ (null), walked: 0, x: 0, z: 0, yaw: 0, had: false });
      }
    });
  }

  const people = {
    /** True once the figures exist: the passes then leave their sprite figures (and the dots on them) out. */
    get on() { return !!kit; },
    /** Settles once the figures have been asked for and built (tests and the picture harness wait on it). */
    get ready() { return ready; },
    get people() { return kit?.people ?? []; },
    get folk() { return folk; },
    /** Where one villager is this frame, and what they are doing. */
    show(/** @type {string} */ id, /** @type {Shown} */ s) { const f = folk.get(id); if (f) f.s = s; },
    hide() { for (const f of folk.values()) { f.s = null; f.holder.visible = false; f.had = false; if (f.kind === 'pole' && f.prop) f.prop.visible = false; } },
    /** @param {number} dt @param {number} t @param {{ x: number, z: number }} cat @param {number} catY @param {THREE.Camera | null | undefined} camera */
    step(dt, t, cat, catY, camera) {
      if (!kit) { // (once they are built, the passes hand their villagers over; if the fetch fails the sprite figures stay)
        if (!ready && camera?.projectionMatrix) ready = import('../people/index.js').then((m) => { if (!dead) build(m, camera); }).catch((e) => { console.warn('snowville people', e); });
        return;
      }
      kit.update();
      for (const f of folk.values()) {
        const s = f.s; f.s = null;
        const vis = !!s && (s.vis ?? 1) > 0.5;
        f.holder.visible = vis;
        if (f.kind === 'pole' && f.prop) f.prop.visible = vis && !!s?.tip;
        if (!s || !vis) { f.had = false; continue; }
        const moved = f.had ? Math.hypot(s.x - f.x, s.z - f.z) : 0;
        const walking = s.act !== 'shovel' && moved > Math.max(1e-4, dt * 0.08) && moved < 1; // (the shoveller creeps along: no stride)
        if (walking) f.walked += moved;
        const want = s.hx || s.hz ? Math.atan2(-(s.hx ?? 0), -(s.hz ?? 0)) : f.yaw;
        const dYaw = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
        f.yaw += f.had ? Math.max(-TURN * dt, Math.min(TURN * dt, dYaw)) : dYaw;
        f.x = s.x; f.z = s.z; f.had = true;
        f.holder.position.set(s.x, s.y, s.z);
        const act = s.act ?? 'idle';
        const near = Math.hypot(cat.x - s.x, cat.z - s.z);
        // she is close and they are free: they turn to her and wave
        const free = act === 'idle' || act === 'shovel';
        const waving = free && near < 5.5 && !walking;
        if (waving) f.yaw += Math.atan2(Math.sin(Math.atan2(s.x - cat.x, s.z - cat.z) - f.yaw), Math.cos(Math.atan2(s.x - cat.x, s.z - cat.z) - f.yaw)) * Math.min(1, dt * 4 + (dt ? 0 : 1));
        f.holder.rotation.set(act === 'lie' ? Math.PI / 2 : 0, f.yaw, 0);
        if (act === 'lie') f.holder.position.y += 0.14;
        const p = f.person;
        if (!p.inView) { if (f.kind === 'pole' && f.prop) f.prop.visible = false; continue; }
        spec.mode = waving ? 'wave' : walking && act !== 'skate' && act !== 'sit' ? 'walk' : 'stand';
        spec.t = t; spec.walked = f.walked;
        kit.pose(p, spec);
        if (!waving) overlay(p, act, s.k ?? 0, reducedMotion ? 0 : t);
        kit.applyPose(p, dt);
        gazeOpts.target = near < 7 && act !== 'lie' && act !== 'push' ? eye.set(cat.x, catY + 0.4, cat.z) : null;
        kit.stepGaze(p, f.gaze, dt, t, gazeOpts);
        if (f.prop) place(f, s, act, walking);
      }
    },
    dispose() {
      dead = true;
      for (const f of folk.values()) {
        scene.remove(f.holder);
        if (f.prop) { f.prop.geometry.dispose(); f.prop.removeFromParent(); }
      }
      folk.clear();
      propMat?.dispose();
      kit?.dispose();
      kit = null;
    },
  };

  /** Where the prop is this frame. */
  function place(/** @type {Villager} */ f, /** @type {Shown} */ s, /** @type {string} */ act, /** @type {boolean} */ walking) {
    const prop = f.prop; if (!prop) return;
    if (f.kind === 'shovel') { prop.position.z = act === 'shovel' ? -0.22 * (s.k ?? 0) : 0; prop.position.y = act === 'shovel' ? 0.1 * Math.max(0, Math.sin((s.k ?? 0) * Math.PI)) : 0.05; return; }
    if (f.kind === 'sled') { prop.position.z = act === 'sit' ? -0.1 : walking ? 0.8 : 0.1; if (act !== 'sit' && !walking) prop.position.x = 0.45; else prop.position.x = 0; return; }
    if (f.kind !== 'pole' || !s.tip) return;
    f.holder.updateMatrixWorld(true);
    f.person.bones.handR.getWorldPosition(_hand);
    _dir.set(s.tip[0] - _hand.x, s.tip[1] - _hand.y, s.tip[2] - _hand.z);
    const len = _dir.length() || 1;
    prop.position.copy(_hand).addScaledVector(_dir, -0.28 / len); // (held a little above the pole's foot)
    prop.quaternion.setFromUnitVectors(_up, _dir.divideScalar(len));
    prop.scale.set(1, len + 0.28, 1);
  }
  return people;
}

/** What a villager does beyond standing and walking: turns added to the pose, before it is applied. A joint's three numbers start at its bone's index times 3. */
function overlay(/** @type {import('../types/people.js').Person} */ person, /** @type {string} */ act, /** @type {number} */ k, /** @type {number} */ t) {
  const r = person.target.rot;
  const at = (/** @type {string} */ n) => person.skeleton.bones.indexOf(person.bones[/** @type {import('../types/people.js').JointName} */ (n)]) * 3;
  const arms = (/** @type {number} */ x, /** @type {number} */ elbow, /** @type {number} */ out = 0.08) => {
    r[at('upperArmL')] = x; r[at('upperArmR')] = x; r[at('forearmL')] = elbow; r[at('forearmR')] = elbow; r[at('upperArmL') + 2] = -out; r[at('upperArmR') + 2] = out;
  };
  if (act === 'shovel') { // bent over the shovel: a reach, a push, a lift
    const push = Math.sin(k * Math.PI * 2);
    r[at('chest')] -= 0.34 + 0.08 * push; r[at('head')] += 0.18; arms(0.55 + 0.25 * push, 0.5 - 0.2 * push, -0.06);
  } else if (act === 'push') { r[at('chest')] -= 0.5; r[at('head')] += 0.35; arms(1.25, 0.15, 0.05); } else if (act === 'light') {
    r[at('upperArmR')] = 2.55; r[at('upperArmR') + 2] = 0.12; r[at('forearmR')] = 0.25; r[at('head')] += 0.28;
  } else if (act === 'carry') { r[at('upperArmR')] = 0.5; r[at('forearmR')] = 1.0; } else if (act === 'sit') {
    for (const s of ['L', 'R']) { r[at(`thigh${s}`)] = 1.45; r[at(`shin${s}`)] = -0.8; r[at(`foot${s}`)] = -0.4; }
    r[at('chest')] -= 0.08; arms(0.75, 0.45, 0.05);
  } else if (act === 'skate') { // a long glide on one leg, then the other
    const g = Math.sin(t * 2.2 + k);
    r[at('chest')] -= 0.22; r[at('head')] += 0.16;
    r[at('thighL')] = 0.18 + 0.3 * g; r[at('thighR')] = 0.18 - 0.3 * g; r[at('shinL')] = -0.4; r[at('shinR')] = -0.4;
    r[at('footL')] = -(r[at('thighL')] + r[at('shinL')]); r[at('footR')] = -(r[at('thighR')] + r[at('shinR')]);
    arms(-0.25 * g, 0.25, 0.55);
  } else if (act === 'lie') { // on her back in the snow, sweeping an angel (k 0 .. 1: closed to open)
    arms(0, 0.05, 0.25 + 2.3 * k);
    r[at('thighL') + 2] = -(0.04 + 0.42 * k); r[at('thighR') + 2] = 0.04 + 0.42 * k;
  }
}
