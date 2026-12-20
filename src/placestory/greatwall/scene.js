// Momo and the Cold Beacons in the world: Momo (the game's own cat shape in a dark, ink-coloured coat, posed by the cat's own animator) and the magpie that leads (the life's own bird shape, made again for the story).
// index.js and rules.js say what happens; nothing here saves. Everything it adds is one group (gone at walk end). No light is added and no random number drawn; reduced motion holds both still
// (Momo sits where she is told, the magpie does not flap or arc).
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';
import { withLocalUuids } from '../../world/localuuids.js';
import { createMagpie } from '../../world/greatwalllifeparts.js';
import { MOMO_HOME, MAGPIE_SPOTS } from './spots.js';
import { HOP_S } from './rules.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
const NOTHING = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
const INK = { base: 0x1d2128, belly: 0x2b3038, accent: 0x12151a }; // a dark, ink-coloured coat (a touch of blue so she reads against the stone and the grass)
const facing = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz) + Math.PI; // (the cat's model faces -z)

/** @param {import('../../types/placestory.js').StoryHost} host */
export function createGreatwallScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`greatwall-story:${key}`, fn));
  const reduced = host.reducedMotion;
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'greatwall-story';
  const ground = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  let time = 0;

  // ---- Momo: the cat's own model, ink-dark, the walker's size ----
  const momo = local('momo', () => {
    const g = new THREE.Group(); g.name = 'greatwall-story:momo';
    const cat = buildCat('black', { ...NOTHING }, { simple: true, style: Object.freeze({ ...INK, scale: 1 }) });
    cat.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; } });
    g.add(cat);
    g.userData.noMerge = true; g.userData.noContactShadow = true;
    root.add(g);
    return { g, cat, at: { x: MOMO_HOME.x, z: MOMO_HOME.z }, yaw: facing(0, -1), pose: 'requestPet', v: 0 };
  });
  momo.g.position.set(momo.at.x, ground(momo.at), momo.at.z);

  // ---- the magpie that leads: the life's bird shape (it adds itself to the group it is given) ----
  const bird = local('magpie', () => createMagpie(/** @type {THREE.Scene} */ (/** @type {unknown} */ (root))));
  bird.group.name = 'greatwall-story:magpie';
  bird.group.visible = false;
  const magpie = { at: { x: MAGPIE_SPOTS[0].x, z: MAGPIE_SPOTS[0].z, y: 0 }, from: 0, to: 0, u: -1, tilt: 0 };

  const placeBird = () => {
    const m = magpie, a = MAGPIE_SPOTS[m.from], b = MAGPIE_SPOTS[m.to], u = m.u < 0 ? 1 : m.u;
    const x = m.u < 0 ? MAGPIE_SPOTS[m.to].x : a.x + (b.x - a.x) * u, z = m.u < 0 ? MAGPIE_SPOTS[m.to].z : a.z + (b.z - a.z) * u;
    const arc = m.u < 0 || reduced ? 0 : Math.sin(u * Math.PI) * 0.7;
    m.at = { x, z, y: ground({ x, z }) + arc };
    bird.group.position.set(x, m.at.y, z);
    if (m.u >= 0 && (b.x !== a.x || b.z !== a.z)) bird.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    const flying = m.u >= 0 && !reduced;
    bird.wings.forEach((w, i) => { w.rotation.z = flying ? (i ? -1 : 1) * Math.sin(time * 32) * 0.9 : 0; w.scale.x = flying ? 1 : 0.35; });
    bird.body.rotation.z = reduced ? 0 : (m.tilt > 0 ? Math.sin(m.tilt * 9) * 0.25 : Math.sin(time * 2.3) * 0.04);
  };

  /** A little round burst of light where something good happens (the walk's own effects, when the walk has them). */
  const burst = (/** @type {At} */ p, hex = 0xffd47a, n = 10) => { if (!reduced) /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, hex, n); };

  return {
    momo, magpie, bird,
    sparkle: burst,
    /** Momo at (x, z), facing the way she goes. */
    placeMomo(/** @type {{ x: number, z: number }} */ p) { momo.at = { x: p.x, z: p.z }; momo.g.position.set(p.x, ground(p), p.z); },
    faceMomo(/** @type {{ x: number, z: number }} */ to) {
      const dx = to.x - momo.at.x, dz = to.z - momo.at.z;
      if (Math.hypot(dx, dz) > 1e-3) { momo.yaw = facing(dx, dz); momo.g.rotation.y = momo.yaw; }
    },
    /** how fast she is going now (0 sits) */
    moving(/** @type {number} */ v) { momo.v = v; momo.pose = v > 0.05 ? 'follow' : 'requestPet'; },
    showMagpie(/** @type {boolean} */ on) { bird.group.visible = on; },
    /** the magpie on perch `from`, or hopping to `to` at `u` (0..1; -1 sits on `to`) */
    setMagpie(/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ u) { magpie.from = from; magpie.to = to; magpie.u = u; placeBird(); },
    chatter() { magpie.tilt = 1.4; },
    update(/** @type {number} */ dt) {
      time += dt;
      momo.g.rotation.y = momo.yaw;
      animateCat(momo.cat, momo.pose, time, momo.v, reduced);
      magpie.tilt = Math.max(0, magpie.tilt - dt);
      if (bird.group.visible) placeBird();
    },
    dispose() {
      root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.geometry) { m.geometry.dispose(); const mat = /** @type {THREE.Material | undefined} */ (m.material); mat?.dispose?.(); } });
      root.removeFromParent();
    },
  };
}
