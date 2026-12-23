// Himalayan Trail, the light (look round 2). The walk's sun is already low (render/rig.js) and the shadow fit keeps its direction for the whole walk, so the place does not move it.
// Instead: (1) a bake into the vertex colours of the rock, the trail and the far shoulders: faces turned to the sun and high up go warm, everything low in the gorge goes cool and a little
// darker, the way a deep valley sits in its own shade; (2) while the walk runs, the sun's colour is pulled toward a warm gold and the sky fill toward a cool blue, then both are put back.
// Both are relative (a lerp from whatever the walk set up), so a dusk walk keeps its dusk and is only nudged. No new mesh, no new draw.
import * as THREE from 'three';
import { SUN_POSITION } from '../render/rig.js';
import * as P from './himalayantrailplan.js';

export const WARM = Object.freeze([1.18, 1.04, 0.84]); // a sunlit high face, multiplied in
export const COOL = Object.freeze([0.6, 0.72, 0.94]); // the gorge floor's shade, multiplied in (linear colour: about 0.8 / 0.87 / 0.97 on screen)
export const SUN_GOLD = 0xffd6a0; // the sun's colour is pulled toward this ...
export const SKY_BLUE = 0x9db4dc; // ... and the hemisphere's sky toward this
export const GRADE = Object.freeze({ sun: 0.4, sky: 0.35 }); // how far
const LOW = P.PIT + 1.5, HIGH = P.PIT + 11; // the cool runs out between these heights (the village shelf, y 6, is just warm)
const BAKED = ['himalayantrail:rock', 'himalayantrail:trail', 'himalayantrail:massif'];
export const FLOOR_SHADE = 0.82; // the gorge floor (one plain colour under its paint) takes this share of the cool

/** Bake warm-high and cool-low light into the named meshes' vertex colours (in place; called once in draw), and shade the gorge floor's colour. @param {THREE.Object3D[]} meshes @param {THREE.Mesh | null} [floor] */
export function bakeLight(meshes, floor = null) {
  const fm = /** @type {THREE.MeshStandardMaterial | undefined} */ (floor?.material);
  if (fm && !Array.isArray(fm) && fm.color) fm.color.multiply(new THREE.Color(...COOL.map((c) => 1 + (c - 1) * FLOOR_SHADE)));
  const sun = new THREE.Vector3(...SUN_POSITION).normalize(), n = new THREE.Vector3();
  for (const m of meshes) {
    if (!BAKED.includes(m.name) || !(m instanceof THREE.Mesh)) continue;
    const g = /** @type {THREE.BufferGeometry} */ (m.geometry), col = g.getAttribute('color'), pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    if (!col || !pos || !nor) continue;
    for (let i = 0; i < col.count; i++) {
      const y = pos.getY(i), low = 1 - Math.min(1, Math.max(0, (y - LOW) / (HIGH - LOW)));
      const lit = Math.max(0, n.fromBufferAttribute(nor, i).dot(sun)) * Math.min(1, Math.max(0, (y - P.PIT - 3) / 6));
      const k = [0, 1, 2].map((c) => (1 + (COOL[c] - 1) * low) * (1 + (WARM[c] - 1) * lit));
      col.setXYZ(i, Math.min(1, col.getX(i) * k[0]), Math.min(1, col.getY(i) * k[1]), Math.min(1, col.getZ(i) * k[2]));
    }
    col.needsUpdate = true;
  }
}

/** Adds the walk-long grade of the sun and the sky fill to the place's life. @template {{ update: Function, dispose: () => void }} T */
export function withTrailLight(/** @type {T} */ life, /** @type {{ scene: THREE.Object3D }} */ ctx) {
  /** @type {{ sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight | null, sunC: THREE.Color, skyC: THREE.Color | null } | null} */ let was = null;
  let tried = false;
  const grade = () => {
    tried = true;
    const sun = /** @type {THREE.DirectionalLight | undefined} */ (ctx.scene.children.find((c) => /** @type {THREE.DirectionalLight} */ (c).isDirectionalLight));
    const hemi = /** @type {THREE.HemisphereLight | undefined} */ (ctx.scene.children.find((c) => /** @type {THREE.HemisphereLight} */ (c).isHemisphereLight)) ?? null;
    if (!sun) return;
    was = { sun, hemi, sunC: sun.color.clone(), skyC: hemi ? hemi.color.clone() : null };
    sun.color.lerp(new THREE.Color(SUN_GOLD), GRADE.sun);
    if (hemi) hemi.color.lerp(new THREE.Color(SKY_BLUE), GRADE.sky);
  };
  const up = life.update, done = life.dispose;
  life.update = /** @type {T['update']} */ ((/** @type {unknown[]} */ ...a) => { if (!tried) grade(); up.apply(life, a); });
  life.dispose = () => {
    if (was) { was.sun.color.copy(was.sunC); if (was.hemi && was.skyC) was.hemi.color.copy(was.skyC); was = null; }
    done.call(life);
  };
  return life;
}
