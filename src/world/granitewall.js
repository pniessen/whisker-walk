// Granite Valley: the Long Face (the great wall), its falls and its mist. Plain boxes painted one colour each and merged by bucket (hollowkit.js): the face is broken into columns that step in and
// out, each cut into five bands (a damp dark foot to a pale sunlit top), then given cracks, tear-streaks, ledges and tiny pines so a 36 m wall reads huge (design section 10, attack 2).
// The numbers are graniteplan.js's (wallColumns); nothing here draws a random number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './graniteplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { ST } from './granitestages.js';

const BANDS = [0, 0.2, 0.42, 0.66, 0.86, 1];
const CRACK = 0x4d443c, STREAK_DARK = 0x4a4038, STREAK_PALE = 0xd8d2c2, LEDGE_TOP = 0xcfc6b2, PINE = 0x2f5a35;

/** A tiny pine: a cone on a stub, painted dark green. */
export function tinyPine(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, tone = 0) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.ConeGeometry(0.55 * s * 4, 3.2 * s * 4, 5), x, y + 1.6 * s * 4, z), PINE, tone));
}

/** The wall: columns, bands, cracks, streaks, ledges, tiny pines, and the buttresses standing back behind it (taller, paler: the skyline). */
export function drawWall(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  if (ST.b?.wall) { /** @type {Function} */ (ST.b.wall)(kit, M); return; } // the lazy stage draws the rock (granitewallface.js); the boxes below are only the fallback
  for (const c of P.wallColumns()) {
    const cz = c.front - P.WALL.depth / 2;
    for (let k = 0; k < 5; k++) {
      const y0 = c.h * BANDS[k], y1 = c.h * BANDS[k + 1];
      kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(c.w + 0.12, y1 - y0, P.WALL.depth), c.x, (y0 + y1) / 2, cz), P.LOOK.rock[k], (c.tone - 0.5) * 1.1 + (k % 2 ? 0.3 : -0.3)), { noCast: true });
    }
    // a pale lip at the top and a few broken blocks standing off the face (the relief)
    kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(c.w * 0.8, 1.1, 1.2), c.x + (c.tone - 0.5) * 1.2, c.h + 0.35, c.front - 0.2), 0xe4ddcc, 0.3), { noCast: true });
    const bx = hash01(c.x, 1, 71), by = hash01(c.x, 2, 72);
    if (c.x !== P.FALLS.x) kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.8 + bx * 1.6, 3 + by * 5, 1.1), c.x + (bx - 0.5) * 3, 2 + by * c.h * 0.5, c.front + 0.45, { yaw: (bx - 0.5) * 0.4 }), P.LOOK.rock[1 + (by > 0.5 ? 1 : 0)], 0.1), { noCast: true });
    for (const cr of c.cracks) { // a crack is two dark slivers, one leaning each way (a zig-zag line up the face)
      const half = cr.h / 2;
      kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.16, half, 0.1), cr.x, cr.y + half / 2, c.front + 0.07, { roll: cr.roll }), CRACK, 0));
      kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.2, half, 0.1), cr.x + cr.roll * half, cr.y + half * 1.5, c.front + 0.07, { roll: -cr.roll * 1.4 }), CRACK, 0));
    }
    for (const s of c.streaks) {
      kit.put('wall', M.paint, K.paint(K.place(new THREE.PlaneGeometry(s.w, s.h), s.x, s.y + s.h / 2, c.front + 0.1), s.pale ? STREAK_PALE : STREAK_DARK, s.w * 0.5), { noCast: true });
    }
    if (c.ledge) {
      const l = c.ledge;
      kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(l.w, 0.34, 1.5), l.x, l.y, c.front + 0.7), LEDGE_TOP, (c.tone - 0.5) * 0.3), { noCast: true });
      kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(l.w * 0.9, 0.5, 0.7), l.x, l.y - 0.4, c.front + 0.3), P.LOOK.rock[2], 0), { noCast: true });
    }
    for (const t of c.pines) tinyPine(kit, M, 'wall', t.x, t.y, t.z, t.s, c.tone - 0.5);
  }
  drawButtresses(kit, M);
}

function drawButtresses(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  // buttresses behind the face: fewer, paler, taller than the face itself, so the top is not a flat line
  [[-60, 45], [-34, 41], [-5, 47], [30, 43], [54, 46], [74, 42]].forEach(([x, h], i) => {
    kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(11 + (i % 3) * 3, h, 10), x, h / 2, P.WALL.face - 11), 0xb9b2a4, i * 0.2 - 0.4), { noCast: true });
    kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(8 + (i % 2) * 2, 2.2, 9), x + 0.4, h + 1, P.WALL.face - 11), 0xd2cab8, 0), { noCast: true });
  });
}

/** The falls: a ribbon of white water down the notch (a few bands, lighter and darker, each a flat strip) and the mist at its foot. Both are transparent (M.falls, M.mist). */
export function drawFalls(/** @type {K.Kit} */ kit, /** @type {{ falls: THREE.Material, mist: THREE.Material }} */ M) {
  const F = P.FALLS, cols = 7, cw = F.w / cols;
  for (let i = 0; i < cols; i++) {
    const x = F.x - F.w / 2 + cw * (i + 0.5), taper = 1 - Math.abs(i - (cols - 1) / 2) * 0.03, top = F.top - Math.abs(i - 3) * 0.7;
    const g = K.paint(K.place(new THREE.PlaneGeometry(cw * 1.04, top), x, top / 2, F.z + 0.12 * taper), i % 2 ? 0xffffff : 0xcfe6f2, 0);
    kit.put('falls', M.falls, g, { noCast: true });
  }
  for (let i = 0; i < 3; i++) { // mist: soft wide plates at the foot, leaning out over the pool
    kit.put('mist', M.mist, K.paint(K.place(new THREE.CircleGeometry(3 + i * 1.1, 10), F.x + (i - 1) * 1.2, 2.2 + i * 1.6, F.z + 1.6 + i * 0.9, { sy: 0.8 }), 0xf4fbff, 0), { noCast: true });
  }
}

/** The materials of the place: the lit painted one (vertex colours), the two transparent ones for the falls and the mist, and the far one (no fog: the dome and the ridges carry their own haze). */
export function graniteMaterials() {
  const far = litMaterial(0xffffff, { vertexColors: true, roughness: 1 });
  far.fog = false;
  return {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }),
    far,
    falls: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide }),
    mist: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false }),
  };
}

/** Adds the kit's merged meshes to the scene; the ones that cast nothing are tagged `noCast`, so the walk's shadow sweep (render/rig.js) leaves them out too (a 36 m wall must never become a caster). */
export function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}
