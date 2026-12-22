// SUNSET SAVANNA beauty pass "light and color": soft ground shade. Under each acacia the grass was as bright as in the open, and the big stones and termite mounds met the ground with no
// dark touch, so everything looked set down on top of a flat sheet. Here ONE merged mesh of soft round pads (12 sides, a warm brown that keeps the grass's own gold, darkest in the middle and
// fading to nothing at the rim, so no edge, no band): a wide cool-warm pool of shade under every crown (nudged down-sun, where the low orange sun throws it) and a tight dark touch where
// each big stone, mound and log sits in the ground. Twelve triangles a pad. One draw call, no light, no shadow map, no collider, nothing moves (so reduced motion is the same still frame).
// Seeded: the pads come only from the plan (savannaplan.js, savannadecor2plan.js) and hash01. HIGH draws every pad, LOW the trees' pools only on every other tree (about half), LITE none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';
import { SAVANNA_DECOR } from './savannadecor2plan.js';

/** Down-sun direction on the ground (the sun stands at -x, -z of the place: render/rig.js SUN_POSITION). */
const DOWN_SUN = Object.freeze({ x: 0.83, z: 0.55 });
/** The shade's colour: warm umber, so gold stays gold (a grey or violet one would turn the grass dull). */
const SHADE = new THREE.Color(0x6b4220);
const SIDES = 12;
/** Most pads one build draws (12 triangles each: 40 pads = 480 triangles). */
export const MAX_PADS = 40;

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number, a: number }} Pad */

/** The pads of the place at a quality: the crown pools, then the stone, mound and log touches. */
export function lightPads(/** @type {string} */ quality = 'high') {
  if (quality === 'lite') return /** @type {Pad[]} */ ([]);
  /** @type {Pad[]} */ const pads = [];
  P.ACACIAS.forEach((t, i) => {
    if (quality === 'low' && i % 2) return;
    const R = 3.4 * t.s;
    pads.push({ x: t.x + DOWN_SUN.x * 0.6 * t.s, z: t.z + DOWN_SUN.z * 0.6 * t.s, rx: R * 1.1, rz: R, yaw: Math.atan2(DOWN_SUN.z, DOWN_SUN.x), a: 0.55 });
  });
  const touches = /** @type {Pad[]} */ ([]);
  for (const s of P.STONES) if (s.h > 0.3) touches.push({ x: s.x, z: s.z, rx: s.r * 1.55, rz: s.r * 1.55, yaw: 0, a: 0.65 });
  for (const d of SAVANNA_DECOR) {
    const yaw = hash01(d.x, d.z, 21) * 6.28;
    if (d.kind === 'termite-mound') touches.push({ x: d.x, z: d.z, rx: 0.6 * d.size, rz: 0.6 * d.size, yaw: 0, a: 0.6 });
    else if (d.kind === 'dry-log') touches.push({ x: d.x, z: d.z, rx: 0.85 * d.size, rz: 0.32 * d.size, yaw: -yaw, a: 0.6 });
  }
  const room = MAX_PADS - pads.length;
  const kept = quality === 'low' ? touches.filter((_, i) => i % 2 === 0) : touches;
  return pads.concat(kept.slice(0, Math.max(0, room)));
}

/** The pads as one geometry: a fan of SIDES triangles a pad, colour RGBA per corner (alpha full in the middle, none at the rim). */
export function lightGeometry(/** @type {Pad[]} */ pads) {
  const pos = new Float32Array(pads.length * SIDES * 9), col = new Float32Array(pads.length * SIDES * 12);
  let p = 0, c = 0;
  const vert = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos[p++] = x; pos[p++] = 0; pos[p++] = z; col[c++] = SHADE.r; col[c++] = SHADE.g; col[c++] = SHADE.b; col[c++] = a; };
  for (const pad of pads) {
    const cy = Math.cos(pad.yaw), sy = Math.sin(pad.yaw);
    const rim = (/** @type {number} */ k) => {
      const t = (k / SIDES) * Math.PI * 2, lx = Math.cos(t) * pad.rx, lz = Math.sin(t) * pad.rz;
      return [pad.x + lx * cy - lz * sy, pad.z + lx * sy + lz * cy];
    };
    for (let k = 0; k < SIDES; k++) {
      const [ax, az] = rim(k), [bx, bz] = rim(k + 1);
      vert(pad.x, pad.z, pad.a); vert(bx, bz, 0); vert(ax, az, 0); // (counter-clockwise seen from above: faces up)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}

/** Adds the one shade mesh to the scene (nothing at all on LITE). Returns it, or null. */
export function drawLight(/** @type {THREE.Scene} */ scene, /** @type {string} */ quality = 'high') {
  const pads = lightPads(quality);
  if (!pads.length) return null;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true });
  const mesh = new THREE.Mesh(lightGeometry(pads), mat);
  mesh.position.y = 0.03;
  mesh.name = 'savanna-shade';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.noCast = true;
  scene.add(mesh);
  return mesh;
}
