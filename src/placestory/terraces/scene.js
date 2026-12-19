// Quilla and the hiding cloud in the world: three veils of soft cloud over the way up, Quilla (a baby llama drawn from the herd's own shapes, half size) and the warm column of a nudge.
// index.js and rules.js say what happens; nothing here saves. Everything it adds is one group (gone at walk end). No light is added and no random number drawn; reduced motion stands the clouds still and lifts them at once.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { litMaterial } from '../../render/materials.js';
import { llamaTorso, llamaHead, llamaLegs, LLAMA } from '../../world/terracesanimals.js';
import { VEILS, LEDGE } from './spots.js';
import { ramp, FADE_S } from './rules.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
const WOOL = 0xf7ecd8, GLOW = 0xffd488, BABY = 0.52; // (a baby llama: about half the grown one's size)
const PUFFS = 14;

/** A soft round puff (a data texture: no canvas). */
function puffTexture() {
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 16) ** 0.8, i = (y * n + x) * 4;
      d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** @param {import('../../types/placestory.js').StoryHost} host */
export function createTerracesScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`terraces-story:${key}`, fn));
  const reduced = host.reducedMotion;
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'terraces-story';
  const tex = local('tex', puffTexture);
  const ground = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  let time = 0;

  // ---- the veils: fourteen soft puffs each, laid on a spiral over the terrace, one Points draw and one material each (so each thins on its own) ----
  const veils = VEILS.map((v) => local(`veil-${v.id}`, () => {
    const pos = new Float32Array(PUFFS * 3), base = new Float32Array(PUFFS * 3);
    for (let i = 0; i < PUFFS; i++) { // (a golden-angle spiral: even, and the same every walk)
      const a = i * 2.39996, r = v.r * Math.sqrt((i + 0.5) / PUFFS);
      base[i * 3] = v.x + Math.cos(a) * r; base[i * 3 + 1] = v.y + 0.7 + (i % 4) * 0.5; base[i * 3 + 2] = v.z + Math.sin(a) * r;
    }
    pos.set(base);
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: 11, sizeAttenuation: true, color: 0xffffff, map: tex, transparent: true, opacity: 0.92, depthWrite: false, fog: true });
    const points = new THREE.Points(geo, mat);
    points.name = `terraces-story:veil-${v.id}`; points.frustumCulled = false; points.castShadow = false; points.receiveShadow = false;
    Object.assign(points.userData, { noMerge: true, noCast: true, noContactShadow: true });
    root.add(points);
    return { points, geo, mat, pos, base, lift: 0, since: -1 };
  }));

  // ---- Quilla: the herd's torso, neck and legs at half size, lighter wool; the head is on its own pivot (it lifts to bleat) ----
  const quilla = local('quilla', () => {
    const g = new THREE.Group(); g.name = 'terraces-story:quilla';
    const mat = litMaterial(WOOL, { vertexColors: true, roughness: 0.95 });
    const mk = (/** @type {THREE.BufferGeometry} */ geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); return m; };
    const body = new THREE.Group(), head = new THREE.Group(), legA = new THREE.Group(), legB = new THREE.Group();
    body.add(mk(llamaTorso()));
    head.position.set(0, LLAMA.shoulder.y, LLAMA.shoulder.z); head.add(mk(llamaHead()));
    legA.position.y = LLAMA.hipY; legA.add(mk(llamaLegs(1)));
    legB.position.y = LLAMA.hipY; legB.add(mk(llamaLegs(-1)));
    body.add(head, legA, legB);
    body.scale.setScalar(BABY);
    g.add(body);
    g.visible = false;
    root.add(g);
    return { g, body, head, legA, legB, at: { x: LEDGE.x, z: LEDGE.z }, bleat: 0, v: 0, walk: 0 };
  });

  // ---- the nudge's warm column ----
  const beacon = local('beacon', () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 10, 1, true), new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.visible = false; m.userData.noCast = true; m.userData.noMerge = true;
    root.add(m);
    return m;
  });

  const burst = (/** @type {At} */ at, /** @type {number} */ color, /** @type {number} */ n) => host.session.fx?.burst?.({ x: at.x, y: at.y ?? ground(at) + 0.9, z: at.z }, color, n);
  return {
    quilla,
    veils,
    /** the veils' state, for the tests: how thick each is, 1 whole .. 0 gone */
    thick: () => veils.map((v) => 1 - v.lift),
    /** a veil starts to lift (idempotent) */
    lift(/** @type {number} */ i) { if (veils[i].since < 0) veils[i].since = time; },
    liftAll() { veils.forEach((_, i) => this.lift(i)); },
    show(/** @type {boolean} */ on) { quilla.g.visible = on; },
    /** put her at (x, z) on the ground, facing `yaw` */
    place(/** @type {{ x: number, z: number }} */ p, /** @type {number} */ yaw) {
      quilla.at = { x: p.x, z: p.z };
      quilla.g.position.set(p.x, ground(p), p.z);
      quilla.g.rotation.y = yaw;
    },
    face(/** @type {{ x: number, z: number }} */ to) {
      const dx = to.x - quilla.at.x, dz = to.z - quilla.at.z;
      if (Math.hypot(dx, dz) > 1e-3) quilla.g.rotation.y = Math.atan2(dx, dz);
    },
    /** her head lifts and she bleats (the sound is the caller's) */
    bleat() { quilla.bleat = 1; },
    walking(/** @type {number} */ v) { quilla.v = v; },
    sparkle: burst,
    beacon(/** @type {{ x: number, z: number } | null} */ p) {
      beacon.visible = !!p;
      if (p) beacon.position.set(p.x, ground(p) + 3, p.z);
    },
    update(/** @type {number} */ dt) {
      time += dt;
      for (const v of veils) {
        v.lift = v.since < 0 ? 0 : ramp(time - v.since, FADE_S, reduced);
        v.points.visible = v.lift < 1;
        v.mat.opacity = 0.92 * (1 - v.lift);
        if (!reduced && v.points.visible) { // (a slow sway, never a jump)
          for (let i = 0; i < PUFFS; i++) { v.pos[i * 3] = v.base[i * 3] + Math.sin(time * 0.25 + i) * 0.5; v.pos[i * 3 + 1] = v.base[i * 3 + 1] + Math.sin(time * 0.2 + i * 1.7) * 0.25; }
          v.geo.attributes.position.needsUpdate = true;
        }
      }
      const q = quilla;
      q.bleat = Math.max(0, q.bleat - dt / 1.2);
      q.walk += dt * q.v * 4;
      const swing = reduced ? 0 : Math.sin(q.walk) * Math.min(1, q.v) * 0.5;
      q.legA.rotation.x = swing; q.legB.rotation.x = -swing;
      q.head.rotation.x = -0.45 * Math.sin(Math.PI * q.bleat) + (reduced ? 0 : Math.sin(time * 1.3) * 0.04);
      q.body.position.y = reduced ? 0 : Math.abs(Math.sin(q.walk)) * 0.03 * Math.min(1, q.v);
      q.g.position.y = ground(q.at);
    },
    dispose() {
      for (const v of veils) { v.geo.dispose(); v.mat.dispose(); }
      tex.dispose();
      root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.geometry) { m.geometry.dispose(); const mat = /** @type {THREE.Material | undefined} */ (m.material); mat?.dispose?.(); } });
      root.removeFromParent();
    },
  };
}
