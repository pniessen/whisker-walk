// The WANT of a keyed spot (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 4, step 1): the child sees the thing she
// wants before she can reach it. Three parts, none of them a card or a toast:
//   * the skill's badge floats over the edge she cannot cross (src/ui/skillbadgewords.js ICONS);
//   * when she lingers at that edge without the skill, the cat does a short "can't" of her own: she crouches and wiggles (a hop too
//     high), scrabbles (a trunk), or wobbles (a line), then carries on. She is never moved, stopped or blocked by it;
//   * a small once-a-walk moment draws the eye to the prize (a bird at the nest, squirrels up to the drey, a toy blown onto the line).
// One want is one `spec` from a place's file (src/trials/wants/<area>.js). Everything it adds it removes in dispose(); it shortens its
// motion under reduced motion and never removes it. It saves nothing. Lazy: game/trialhook.js loads src/trials/keywants.js only on a solo walk
// in a place with a trial skill she does not yet hold.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { badgeSprite } from './hoops.js';
import { ICONS } from '../ui/skillbadgewords.js';

/** @typedef {'crouch' | 'scrabble' | 'wobble'} CantStyle */
/** @typedef {{ skill: string, edge?: { x: number, z: number, y: number, r: number }, badge?: { x: number, y: number, z: number }, style?: CantStyle, moment?: { near: { x: number, z: number, r: number }, make(scene: import('three').Object3D, reduced: boolean): { update(dt: number): boolean, dispose(): void } } }} WantSpec */

const DWELL = 0.7; // s she must stand at the edge before the cat does her "can't"
const CANT = 1.5; // s the "can't" lasts (0.8 with reduced motion)
const COOLDOWN = 10; // s before she does it again

/**
 * @param {WantSpec} spec
 * @param {{ scene: import('three').Object3D, cat: import('three').Object3D, reducedMotion?: boolean, busy?: () => boolean }} o
 */
export function createWant(spec, { scene, cat, reducedMotion = false, busy = () => false }) {
  const sprite = spec.badge ? badgeSprite(/** @type {Record<string, string>} */ (ICONS)[spec.skill] ?? '') : null; // a want with no badge and no edge is a moment alone (the slice 2 places already show their own badge and "can't": src/trials/wants.js)
  if (sprite && spec.badge) { sprite.position.set(spec.badge.x, spec.badge.y, spec.badge.z); scene.add(sprite); }
  let dwell = 0; let cooldown = 0; let t = -1; let time = 0;
  let base = { sy: 1, rx: 0, rz: 0 };
  /** @type {{ update(dt: number): boolean, dispose(): void } | null} */
  let moment = null; let momentDone = false;
  const rest = () => { cat.scale.y = base.sy; cat.rotation.x = base.rx; cat.rotation.z = base.rz; };
  return {
    /** @param {number} dt */
    update(dt) {
      time += dt;
      if (sprite && spec.badge) sprite.position.y = spec.badge.y + 0.08 * Math.sin(time * 2.4);
      const p = cat.position;
      if (cooldown > 0) cooldown -= dt;
      if (!momentDone && !moment && spec.moment && Math.hypot(p.x - spec.moment.near.x, p.z - spec.moment.near.z) < spec.moment.near.r) moment = spec.moment.make(scene, reducedMotion);
      if (moment && moment.update(dt)) { moment.dispose(); moment = null; momentDone = true; }
      if (t >= 0) { // the "can't"
        t += dt;
        const total = reducedMotion ? CANT * 0.55 : CANT;
        const k = Math.min(1, t / total);
        const bump = Math.sin(k * Math.PI); const amp = reducedMotion ? 0.4 : 1;
        if (spec.style === 'crouch') { cat.scale.y = base.sy * (1 - 0.2 * bump); cat.rotation.z = base.rz + 0.14 * amp * bump * Math.sin(t * 24); }
        else if (spec.style === 'scrabble') { cat.rotation.x = base.rx - 0.4 * amp * bump; cat.rotation.z = base.rz + 0.1 * amp * bump * Math.sin(t * 30); }
        else cat.rotation.z = base.rz + 0.32 * amp * bump * Math.sin(t * 9);
        if (t >= total) { t = -1; rest(); cooldown = COOLDOWN; dwell = 0; }
        return;
      }
      if (!spec.edge) return;
      const near = Math.hypot(p.x - spec.edge.x, p.z - spec.edge.z) < spec.edge.r && Math.abs(p.y - spec.edge.y) < 0.6;
      dwell = near && cooldown <= 0 && !busy() ? dwell + dt : 0;
      if (dwell >= DWELL) { base = { sy: cat.scale.y, rx: cat.rotation.x, rz: cat.rotation.z }; t = 0; }
    },
    dispose() {
      if (t >= 0) rest();
      moment?.dispose();
      if (sprite) { scene.remove(sprite); /** @type {import('three').SpriteMaterial} */ (sprite.material).map?.dispose(); sprite.material.dispose(); }
    },
    get cantPlaying() { return t >= 0; },
    get momentPlaying() { return !!moment; },
  };
}

/**
 * A small thing for a want's moment: a body (a scaled sphere) in `color`, added to the scene at `at`; its dispose() removes it.
 * @param {import('three').Object3D} scene @param {number} color @param {number} r @param {[number, number, number]} [stretch]
 */
export function makeBit(scene, color, r, stretch = [1.5, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), litMaterial(color));
  mesh.scale.set(...stretch);
  scene.add(mesh);
  return {
    mesh,
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); /** @type {import('three').Material} */ (mesh.material).dispose(); },
  };
}
