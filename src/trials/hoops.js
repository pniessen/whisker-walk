// The trial's hoops and its start marker: the race's ring look (src/race.js geometry, not forked), a thick candy hoop for the
// next one and thin faint ones for the rest. Everything it adds to the scene it removes in dispose().
import * as THREE from 'three'; import { deco } from '../cues.js'; import { goalPillar } from '../cuegoal.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { RING_LOOK as LOOK, RING_RADIUS, candyHoopGeometry, thinHoopGeometry } from '../hoopgeo.js';

/** @typedef {import('../types/trials.js').Hoop} Hoop */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */


/**
 * @param {import('three').Object3D} scene
 * @param {Hoop[]} hoops
 * @returns {{ group: import('three').Group, setNext(i: number): void, aim(dt: number, cat: { x: number, z: number }): void, dispose(): void }}
 */
export function createHoops(scene, hoops) {
  const group = new THREE.Group();
  const thick = /** @type {import('three').BufferGeometry} */ (candyHoopGeometry());
  const thin = /** @type {import('three').BufferGeometry} */ (thinHoopGeometry());
  const meshes = hoops.map((h) => {
    const mesh = new THREE.Mesh(thin, litMaterial(0xffffff, { vertexColors: true, transparent: true, emissive: 0x000000 }));
    mesh.position.set(h.x, h.y, h.z);
    group.add(mesh);
    return mesh;
  });
  scene.add(group);
  const goalMark = goalPillar(scene, { rank: 1 }); // ?cues=1: the next hoop wears the Pillar
  const goals = hoops.map((h) => ({ x: h.x, y: h.y - RING_RADIUS, z: h.z })); // the Pillar's foot under each hoop, made once
  let next = 0;
  /** @param {number} i */
  function setNext(i) {
    next = i;
    meshes.forEach((m, k) => {
      const look = LOOK[k < i ? 'passed' : k === i ? 'current' : 'upcoming'];
      m.geometry = k === i ? thick : thin;
      const mat = /** @type {import('three').MeshStandardMaterial} */ (m.material);
      mat.color.setHex(look.color);
      mat.emissive.setHex(look.emissive);
      mat.opacity = look.opacity;
    });
  }
  setNext(0);
  return {
    group,
    setNext,
    /** @param {number} dt @param {{ x: number, z: number }} cat each frame of a run */
    aim(dt, cat) { goalMark?.update(dt, goals[next] ?? null, cat); },
    dispose() {
      goalMark?.dispose();
      scene.remove(group);
      thick.dispose(); thin.dispose();
      for (const m of meshes) /** @type {import('three').Material} */ (m.material).dispose();
      group.clear();
    },
  };
}

// The skill's badge (its emoji, src/ui/skillbadgewords.js ICONS) floating over the marker: a small sprite drawn to a canvas.
// Null where there is no page (a headless test).
/** @param {string} icon @returns {import('three').Sprite | null} */
export function badgeSprite(icon) {
  if (!icon || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 96; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, 48, 52);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
  sprite.scale.set(0.9, 0.9, 1);
  sprite.position.y = 1.9;
  sprite.renderOrder = 10;
  return sprite;
}

/**
 * The start marker: a glowing disc on a post, with the skill's badge over it. Dim when the skill is already held (the replay marker).
 * @param {import('three').Object3D} scene
 * @param {TrialVec3} at
 * @param {string} [icon] the skill's badge
 * @param {boolean} [still] reduced motion: no pulse, wave or bob
 */
export function createMarker(scene, at, icon = '', still = false) {
  const group = new THREE.Group();
  group.position.set(at.x, at.y, at.z);
  // the disc and its post are one mesh (one geometry merged), the flag its own so it can wave
  const discGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.06, 24); discGeo.translate(0, 0.05, 0);
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6); postGeo.translate(0, 0.65, 0);
  const base = new THREE.Mesh(/** @type {import('three').BufferGeometry} */ (mergeGeometries([discGeo, postGeo])), litMaterial(deco(0xffd98a, 0xe8f0ff), { transparent: true, emissive: deco(0x6a4a10, 0x303848) }));
  discGeo.dispose(); postGeo.dispose();
  const flagGeo = new THREE.BoxGeometry(0.5, 0.3, 0.04); flagGeo.translate(0.27, 1.05, 0); // offset in the group's own frame (the group sits on the ground)
  const flag = new THREE.Mesh(flagGeo, litMaterial(0xff5a5f, { transparent: true }));
  group.add(base, flag);
  const badge = badgeSprite(icon);
  if (badge) group.add(badge);
  scene.add(group);
  const mats = [base, flag].map((m) => /** @type {import('three').MeshStandardMaterial} */ (m.material));
  return {
    group,
    /** @param {boolean} held @param {number} t */
    look(held, t) {
      const move = still ? 0 : 1, pulse = still ? 1 : 0.85 + 0.15 * Math.sin(t * 3);
      for (const m of mats) m.opacity = (held ? 0.35 : 0.95) * pulse;
      flag.rotation.y = Math.sin(t * 2) * 0.2 * move;
      if (badge) { badge.position.y = 1.9 + 0.08 * Math.sin(t * 2.4) * move; /** @type {import('three').SpriteMaterial} */ (badge.material).opacity = held ? 0.45 : 1; }
    },
    dispose() {
      scene.remove(group);
      for (const m of [base, flag]) { m.geometry.dispose(); /** @type {import('three').Material} */ (m.material).dispose(); }
      if (badge) { /** @type {import('three').SpriteMaterial} */ (badge.material).map?.dispose(); badge.material.dispose(); }
      group.clear();
    },
  };
}
