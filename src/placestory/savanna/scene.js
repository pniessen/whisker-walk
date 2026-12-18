// Zuri and the dust storm in the world: the cub, the six animals that shelter and follow, the glow over home, the dust, and the look of the storm and of the golden hour.
// index.js and beats.js say what happens; nothing here saves. Everything the story adds is its group (gone at walk end); the fog, sun and sky it changes are put back at dispose.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { litMaterial } from '../../render/materials.js';
import { nearGeometry } from '../../world/savannaanimals.js';
import { savannaColliders } from '../../world/savannaplan.js';
import { calfWet } from '../../world/savannaherd.js';
import { cubShape } from './shape.js';
import { HOME, SHELTER, SPECIES_OF } from './spots.js';
import { DUST, GOLD, stormFog, goldFog } from './rules.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */
const CUB_SCALE = 1.7; // (a little cub is small on a big plain: a child can see her from across the grass)
const DUST_N = 70;
const SKY_R = 140;

/** @param {StoryHost} host */
export function createSavannaScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`savanna-story:${key}`, fn));
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'savanna-story';
  const y = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  const reduced = host.reducedMotion;
  const fur = local('fur', () => litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));

  // ---- Zuri: stands where she is put, arcs (a hop) from one place to the next, rolls when she tumbles, crouches when she hides ----------------------
  const zuriMesh = local('zuri', () => new THREE.Mesh(local('zuriGeo', () => cubShape()), fur));
  zuriMesh.userData.noCast = true;
  const zuri = local('zuriGroup', () => new THREE.Group());
  zuri.name = 'savanna-story:zuri';
  zuri.add(zuriMesh);
  zuri.scale.setScalar(CUB_SCALE);
  zuri.visible = false;
  root.add(zuri);
  let from = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, t = 1, secs = 0.5, lift = 0.3, roll = 0, crouch = 0, crouchTo = 0, clock = 0;
  const cub = {
    group: zuri,
    get flying() { return t < 1; },
    get at() { return { x: zuri.position.x, y: zuri.position.y, z: zuri.position.z }; },
    show(/** @type {boolean} */ on) { zuri.visible = on; },
    /** put down at `p` (height `h`, else the ground's) */
    place(/** @type {At} */ p, h = y(p)) { zuri.position.set(p.x, h, p.z); from = { ...zuri.position }; t = 1; },
    face(/** @type {At} */ p) { zuri.rotation.y = Math.atan2(p.x - zuri.position.x, p.z - zuri.position.z); },
    /** an arc to `p` over `s` seconds, `h` high; `spin`: she rolls over on the way */
    arc(/** @type {At} */ p, s = 0.5, h = 0.3, spin = false, top = y(p)) { from = { ...zuri.position }; to = { x: p.x, y: top, z: p.z }; secs = s; lift = h; t = 0; roll = spin && !reduced ? 1 : 0; this.face(p); },
    /** walk-follow: set where she is this frame */
    set(/** @type {At} */ p, h = y(p)) { if (t >= 1) { zuri.position.set(p.x, h, p.z); from = { ...zuri.position }; } },
    crouch(/** @type {boolean} */ on) { crouchTo = on ? 1 : 0; },
    step(/** @type {number} */ dt) {
      clock += dt;
      if (t < 1) {
        t = Math.min(1, t + dt / secs);
        zuri.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + (reduced ? 0 : Math.sin(Math.PI * t) * lift), from.z + (to.z - from.z) * t);
        zuri.rotation.z = roll ? t * Math.PI * 2 : 0;
        if (t >= 1) zuri.rotation.z = 0;
      }
      crouch += Math.sign(crouchTo - crouch) * Math.min(Math.abs(crouchTo - crouch), (reduced ? 9 : 4) * dt);
      zuri.scale.set(CUB_SCALE, CUB_SCALE * (1 - 0.35 * crouch), CUB_SCALE);
    },
  };

  // ---- the six animals that shelter from the storm ----------------------------------------------------------------------------------------------
  const herd = SPECIES_OF.map((name, i) => {
    const mesh = local(`herd${i}`, () => new THREE.Mesh(local(`herdGeo${name}`, () => nearGeometry(name)), fur));
    mesh.userData.noCast = true;
    mesh.userData.noMerge = true;
    mesh.visible = false;
    mesh.position.set(SHELTER[i].x, y(SHELTER[i]), SHELTER[i].z);
    root.add(mesh);
    return mesh;
  });
  // A follower is drawn to one side of its path (a slot of its own, 1.2 to 3.2 m out: a phone sees little more than that to each side) so the herd fans out on both sides of the cat and never stands between her and the camera:
  // the mover (which knows the water and the cat's footprints) says where it is, the picture adds the side step, eased in and out so it never jumps, and never into the water or a trunk.
  const SIDE = Object.freeze([-2.2, 2.2, -1.2, 1.2, -3.2, 3.2]);
  const side = SIDE.map(() => 0);
  const solid = savannaColliders();
  /** an animal goes where it is told (`toward`: the one it follows, when it is following), facing the way it goes */
  const setHerd = (/** @type {number} */ i, /** @type {At} */ p, /** @type {At | null} */ toward = null, dt = 0) => {
    const m = herd[i];
    let q = p;
    if (toward) {
      const dx = toward.x - p.x, dz = toward.z - p.z, d = Math.hypot(dx, dz);
      side[i] += Math.max(-2 * dt, Math.min(2 * dt, (d > 1.5 ? SIDE[i] : 0) - side[i]));
      const o = { x: p.x - (dz / (d || 1)) * side[i], z: p.z + (dx / (d || 1)) * side[i] };
      if (!calfWet(o.x, o.z) && solid.every((s) => Math.hypot(o.x - s.x, o.z - s.z) > s.r + 0.8)) q = o;
    }
    const mx = q.x - m.position.x, mz = q.z - m.position.z;
    if (mx * mx + mz * mz > 1e-6) m.rotation.y = Math.atan2(mx, mz);
    m.position.set(q.x, y(q), q.z);
  };

  // ---- the glow over home: a column of warm light the fog does not hide, so home can always be found -------------------------------------------------
  const glowMat = local('glowMat', () => new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const glow = local('glow', () => new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 16, 12, 1, true).translate(0, 8, 0), glowMat));
  glow.position.set(HOME.x, y(HOME), HOME.z);
  glow.userData.noCast = true;
  glow.visible = false;
  root.add(glow);

  // ---- the dust: a dome of colour over the sky and a few motes of it drifting round the cat -----------------------------------------------------------
  const domeMat = local('domeMat', () => new THREE.MeshBasicMaterial({ color: DUST, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, side: THREE.BackSide }));
  const dome = local('dome', () => new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 16, 10), domeMat));
  dome.userData.noCast = true;
  dome.frustumCulled = false;
  dome.visible = false;
  root.add(dome);
  const motePos = new Float32Array(DUST_N * 3);
  const moteGeo = local('moteGeo', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(motePos, 3)); return g; });
  const moteMat = local('moteMat', () => new THREE.PointsMaterial({ color: 0xe6c690, size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
  const motes = local('motes', () => new THREE.Points(moteGeo, moteMat));
  motes.frustumCulled = false;
  motes.visible = false;
  motes.userData.noCast = true;
  root.add(motes);
  const moteAt = (/** @type {number} */ i, /** @type {number} */ time) => { // a mote's place, round the cat: a slow drift on a loop, never random
    const a = i * 2.399 + time * 0.12 * (1 + (i % 3) * 0.2), r = 2 + ((i * 7) % 13), h = 0.2 + ((i * 5) % 9) * 0.35;
    return [Math.cos(a) * r, h, Math.sin(a) * r];
  };

  // ---- the look: the walk's fog, sun and sky as they were, so the storm and the golden hour can be put away ----------------------------------------
  const fog = /** @type {THREE.Fog | null} */ (host.scene.fog instanceof THREE.Fog ? host.scene.fog : null);
  const base = fog ? { near: fog.near, far: fog.far, color: fog.color.getHex() } : null;
  /** @type {THREE.DirectionalLight[]} */ const suns = [];
  /** @type {THREE.HemisphereLight[]} */ const hemis = [];
  host.scene.traverse((o) => { if (/** @type {THREE.DirectionalLight} */ (o).isDirectionalLight) suns.push(/** @type {THREE.DirectionalLight} */ (o)); else if (/** @type {THREE.HemisphereLight} */ (o).isHemisphereLight) hemis.push(/** @type {THREE.HemisphereLight} */ (o)); });
  const sunWas = suns.map((s) => ({ c: s.color.getHex(), i: s.intensity })), hemiWas = hemis.map((h) => ({ c: h.color.getHex(), i: h.intensity }));
  const tint = new THREE.Color();
  const view = { storm: 0, gold: 0 };

  /** `storm` 0..1: the dust; `gold` 0..1: the golden hour (it follows the storm). */
  function look(/** @type {number} */ storm, /** @type {number} */ gold) {
    view.storm = storm; view.gold = gold;
    dome.visible = storm > 0 || gold > 0;
    domeMat.color.set(DUST).lerp(tint.set(GOLD), gold);
    domeMat.opacity = storm * (1 - gold) * 0.92 + gold * 0.12; // (the golden hour keeps the evening sky and only warms it)
    moteMat.opacity = storm * (1 - gold) * 0.55;
    motes.visible = moteMat.opacity > 0.01;
    glow.visible = storm > 0 && gold < 1;
    glowMat.opacity = (storm * 0.5 + 0.0) * (1 - gold);
    if (fog && base) {
      const f = gold > 0 ? goldFog(base, gold) : stormFog(base, storm);
      fog.near = f.near; fog.far = f.far;
      fog.color.set(base.color).lerp(tint.set(DUST), storm).lerp(tint.set(GOLD), gold);
    }
    suns.forEach((s, i) => { s.color.set(sunWas[i].c).lerp(tint.set(0xff8f3a), gold * 0.8); s.intensity = sunWas[i].i * (1 - 0.45 * storm * (1 - gold) + 0.2 * gold); });
    hemis.forEach((h, i) => { h.color.set(hemiWas[i].c).lerp(tint.set(0xd9b88a), storm * (1 - gold) * 0.6).lerp(tint.set(0xffc27a), gold * 0.5); h.intensity = hemiWas[i].i * (1 - 0.3 * storm * (1 - gold)); });
  }

  const glints = [0, 1].map((i) => {
    const m = local(`glint${i}`, () => new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })));
    m.visible = false;
    root.add(m);
    return m;
  });
  /** @type {{ t: number, fn: () => void }[]} */ const later = [];
  let time = 0;

  function sparkle(/** @type {At} */ p, color = 0xfff2c0, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); }

  return {
    cub, herd, setHerd, look, view, sparkle, local, y,
    later(/** @type {number} */ s, /** @type {() => void} */ fn) { later.push({ t: s, fn }); },
    /** the glints: what is worth a look now (hidden with the cue marks) */
    glint(/** @type {{ x: number, z: number, h?: number }[]} */ targets, /** @type {{ x: number, z: number }} */ cat) {
      const nearBy = targets.filter((p) => Math.hypot(p.x - cat.x, p.z - cat.z) < 22);
      glints.forEach((g, i) => {
        const p = nearBy[i];
        g.visible = !!p;
        if (!p) return;
        g.position.set(p.x, y(p) + (p.h ?? 0.5) + (reduced ? 0 : Math.sin(time * 3 + i) * 0.05), p.z);
        g.rotation.y = reduced ? 0 : time * 2;
      });
    },
    update(/** @type {number} */ dt, /** @type {{ x: number, y?: number, z: number }} */ cat) {
      time += dt;
      cub.step(dt);
      if (dome.visible) dome.position.set(cat.x, y(cat), cat.z);
      if (motes.visible) {
        for (let i = 0; i < DUST_N; i++) { const m = moteAt(i, reduced ? 0 : time); motePos[i * 3] = cat.x + m[0]; motePos[i * 3 + 1] = y(cat) + m[1]; motePos[i * 3 + 2] = cat.z + m[2]; }
        moteGeo.attributes.position.needsUpdate = true;
      }
      if (glow.visible && !reduced) glowMat.opacity = (0.4 + 0.1 * Math.sin(time * 2)) * view.storm * (1 - view.gold);
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) later.splice(i, 1)[0].fn(); }
    },
    /** the walk's own fog, sun and sky back as they were */
    restore() {
      if (fog && base) { fog.near = base.near; fog.far = base.far; fog.color.set(base.color); }
      suns.forEach((s, i) => { s.color.set(sunWas[i].c); s.intensity = sunWas[i].i; });
      hemis.forEach((h, i) => { h.color.set(hemiWas[i].c); h.intensity = hemiWas[i].i; });
    },
    dispose() { this.restore(); },
  };
}
