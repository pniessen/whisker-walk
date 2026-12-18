// Gaffer's Round-up in the world: the five story hens, the hole in the hen run's netting and the straw that plugs it, the tufts to carry,
// the glints, and the hens' voices. rounds.js and index.js say what happens; nothing here saves. Everything is the walk's story group, so
// it all goes at walk end.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { buildHen, farmAnimalMaterial } from '../../farmmodels.js';
import { HEN_LOOKS, TUFTS, GAP, RUN_SPOTS, GATE } from './spots.js';
import { homeHens, STEP, TUFT } from './rules.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */
const HEN_SCALE = 1.35; // (the farm's hens are small: a child can see these ones from across the yard)
const STRAW = 0xe2c066;
const POST = 0.9; // (the leaning posts at the hole, as tall as the netting's)
const RING_LIFT = 0.06; // (the glowing ring, just over the grass)
const strawBundle = (/** @type {number} */ s = 1) => {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: STRAW, roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.5 * s, 0.04 * s), mat);
    m.position.set((i - 3) * 0.045 * s, 0.22 * s, (i % 2) * 0.05 * s);
    m.rotation.z = (i - 3) * 0.12;
    m.userData.noCast = true;
    g.add(m);
  }
  return g;
};

/** @param {StoryHost} host */
export function createFarmScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`roundup:${key}`, fn));
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'roundup';
  const y = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  const material = local('material', () => farmAnimalMaterial());

  /** a hen: it stands where it is put, and hops (a short arc) when told */
  const hens = HEN_LOOKS.map((color, i) => {
    const built = local(`hen${i}`, () => buildHen(color, material));
    const group = built.group;
    group.name = `roundup:hen${i}`;
    group.scale.setScalar(HEN_SCALE);
    group.visible = false;
    root.add(group);
    let from = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, t = 1, secs = 0.5, lift = 0.25;
    return {
      group, i,
      get flying() { return t < 1; },
      get at() { return { x: group.position.x, y: group.position.y, z: group.position.z }; },
      place(/** @type {At} */ p, h = y(p)) { group.position.set(p.x, h, p.z); t = 1; },
      face(/** @type {At} */ p) { group.rotation.y = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
      hop(/** @type {At} */ p, s = 0.5, h = 0.25) { from = { ...group.position }; to = { x: p.x, y: p.y ?? y(p), z: p.z }; secs = s; lift = h; t = 0; this.face(p); },
      step(/** @type {number} */ dt, /** @type {boolean} */ reduced) {
        if (t >= 1) return;
        t = Math.min(1, t + dt / secs);
        group.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + (reduced ? 0 : Math.sin(Math.PI * t) * lift), from.z + (to.z - from.z) * t);
      },
    };
  });

  // the hole in the south netting: two leaning posts and a bare stretch; the straw (one bundle a tuft) grows in as she plugs it
  const hole = local('hole', () => {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a7a64, roughness: 1 });
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, POST, 0.12), wood);
      post.position.set(s * 1.1, POST / 2, 0);
      post.rotation.z = s * 0.28;
      post.userData.noCast = true;
      g.add(post);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfff0a8, transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = RING_LIFT;
    ring.name = 'roundup:mark';
    g.add(ring);
    g.position.set(GAP.x, y(GAP), GAP.z);
    return g;
  });
  root.add(hole);
  const mark = /** @type {THREE.Object3D} */ (hole.getObjectByName('roundup:mark'));
  const plugs = TUFT.map((_, i) => {
    const b = local(`plug${i}`, () => strawBundle(1.6));
    b.position.set(GAP.x + (i - 1) * 0.55, y(GAP), GAP.z + 0.05 * i);
    b.rotation.y = 0.4 * i;
    b.visible = false;
    root.add(b);
    return b;
  });
  const tuftMesh = () => strawBundle(1);
  // what she can carry: the three tufts, hidden until they are laid out (the gap stage shows them)
  TUFTS.forEach((p, i) => local(`item:${i}`, () => { host.addItem({ id: `tuft${i}`, kind: 'ribbon', label: 'a tuft of straw', mesh: tuftMesh(), x: p.x, z: p.z }); host.removeItem(`tuft${i}`); }));
  const glints = [0, 1, 2].map((i) => {
    const m = local(`glint${i}`, () => new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })));
    m.visible = false;
    root.add(m);
    return m;
  });
  /** @type {{ o: THREE.Object3D, t: number, s: number }[]} */ const pops = [];
  const later = /** @type {{ t: number, fn: () => void }[]} */ ([]);
  let t = 0;

  const audio = /** @type {{ cluck?: (v?: number, p?: number) => void } | undefined} */ (host.walk.audio);
  const near = (/** @type {number} */ d) => Math.max(0, 1 - d / 40);
  const voice = {
    cluck(/** @type {number} */ d = 0, pitch = 1) { audio?.cluck?.(0.55 * near(d), pitch); },
    bark(/** @type {number} */ d = 0) { audio?.cluck?.(0.7 * near(d), 0.55); },
  };

  /** Everything at its home for this step. `open`: a stage is open today (what it shows has changed in view). */
  function sync(/** @type {number} */ step, /** @type {number} */ flags, /** @type {boolean} */ open) {
    const mended = step >= STEP.GAP;
    mark.visible = !mended;
    plugs.forEach((p, i) => { p.visible = mended || !!(flags & TUFT[i]); });
    const home = open ? (step === STEP.FOUR ? 4 : 0) : homeHens(step);
    hens.forEach((h, i) => { h.group.visible = i < home; if (i < home) { h.place(RUN_SPOTS[i]); h.group.rotation.y = i * 1.9; } });
  }
  function pop(/** @type {THREE.Object3D} */ o, s = 1) { pops.push({ o, t: 0, s }); o.scale.setScalar(host.reducedMotion ? s : 0.05); }
  function sparkle(/** @type {At} */ p, color = 0xfff2b0, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); }

  return {
    hens, voice, sync, pop, sparkle, local, y, plugs, tuftMesh, GATE,
    later(/** @type {number} */ secs, /** @type {() => void} */ fn) { later.push({ t: secs, fn }); },
    /** the glints: what is worth a look now */
    glint(/** @type {{ x: number, z: number, h?: number }[]} */ targets, /** @type {{ x: number, z: number }} */ cat) {
      let at = 0; // (every frame: the next near target for each glint, no list made)
      for (let i = 0; i < glints.length; i++) {
        while (at < targets.length && Math.hypot(targets[at].x - cat.x, targets[at].z - cat.z) >= 16) at++;
        const g = glints[i], p = targets[at++];
        g.visible = !!p;
        if (!p) continue;
        g.position.set(p.x, y(p) + (p.h ?? 0.5) + (host.reducedMotion ? 0 : Math.sin(t * 3 + i) * 0.05), p.z);
        g.rotation.y = host.reducedMotion ? 0 : t * 2;
      }
    },
    update(/** @type {number} */ dt) {
      t += dt;
      for (const h of hens) h.step(dt, host.reducedMotion);
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) later.splice(i, 1)[0].fn(); }
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.t += dt;
        const k = Math.min(1, p.t / 1.1);
        p.o.scale.setScalar(p.s * (host.reducedMotion ? 1 : 0.05 + 0.95 * (k < 0.7 ? (k / 0.7) * 1.15 : 1.15 - 0.15 * ((k - 0.7) / 0.3))));
        if (k >= 1) pops.splice(i, 1);
      }
    },
    dispose() { TUFTS.forEach((_, i) => host.removeItem(`tuft${i}`)); },
  };
}
