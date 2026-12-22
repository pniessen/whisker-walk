// =============================================================================
// SNOWVILLE'S CHAIRLIFT: THE DRAWING (cat ski area, slice 2; ?skihill=1). The still parts go into the kit's existing merged buckets (paint, glow): the two cables, the three towers, the two
// wheels with their hubs, a little cabin at each station, the red boarding mat and its sign. The CHAIR is one small vertex-coloured geometry (chairGeometry) that the live hangs eight times as
// one instanced mesh. Pure drawing: no canvas, no Math.random, no clock. Every number is snowvilleliftplan.js's.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as L from './snowvilleliftplan.js';
import { hillY } from './snowvillehillplan.js';
import { LOOK } from './catskiareaplan.js';
import { COL, paint, box, cyl, gable, hot } from './snowvilleparts.js';

/** @typedef {ReturnType<typeof import('./snowvilleparts.js').createKit>} Kit */
/** @typedef {ReturnType<typeof import('./snowvilleparts.js').snowvilleMaterials>} Mats */
/** @typedef {import('three').BufferGeometry} Geo */

const STEEL = 0x77808d, CABLE = 0x32373f, CUSHION = 0xb8362a, FRAME = 0x464b55;

/** One chair, facing -z, its origin in the middle of the seat (so y is the seat's height). 1.04 m wide: room for a cat and, to her right, a second cat. About 130 triangles. */
export function chairGeometry() {
  /** @param {Geo} g @param {number} hex @returns {Geo} */
  const p = (g, hex) => paint(g, hex);
  const parts = [
    p(box(1.04, 0.1, 0.62).translate(0, -0.05, 0), CUSHION), // the seat
    p(box(1.0, 0.05, 0.56).translate(0, -0.125, 0), FRAME), // its frame
    p(box(1.04, 0.6, 0.09).rotateX(-0.12).translate(0, 0.36, 0.3), CUSHION), // the back
    p(box(0.07, 0.07, 0.56).translate(-0.5, 0.27, 0.02), FRAME), p(box(0.07, 0.07, 0.56).translate(0.5, 0.27, 0.02), FRAME), // the two arms
    p(box(0.06, 0.28, 0.06).translate(-0.5, 0.13, -0.25), FRAME), p(box(0.06, 0.28, 0.06).translate(0.5, 0.13, -0.25), FRAME),
    p(box(0.9, 0.05, 0.14).translate(0, -0.52, -0.36), FRAME), // the foot rest
    p(box(0.05, 0.42, 0.05).translate(-0.4, -0.32, -0.34), FRAME), p(box(0.05, 0.42, 0.05).translate(0.4, -0.32, -0.34), FRAME),
    p(box(1.0, 0.05, 0.05).translate(0, 0.66, 0.35), FRAME), // the bar across the top of the back
    p(cyl(0.04, 0.04, L.HANG - 0.64, 6).translate(0, 0.66 + (L.HANG - 0.64) / 2, 0.35), STEEL), // the hanger up to the cable
    p(box(0.22, 0.16, 0.36).translate(0, L.HANG + 0.04, 0.35), 0x2c3036), // the grip on the cable
  ];
  const g = /** @type {Geo} */ (mergeGeometries(parts));
  for (const x of parts) x.dispose();
  return g;
}

const _m = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _mid = new THREE.Vector3();
/** A thin square bar from a to b, in world coordinates. @param {{ x: number, y: number, z: number }} a @param {{ x: number, y: number, z: number }} b @param {number} w */
function bar(a, b, w) {
  _a.set(a.x, a.y, a.z); _b.set(b.x, b.y, b.z);
  _mid.copy(_a).add(_b).multiplyScalar(0.5);
  const g = box(w, w, _a.distanceTo(_b));
  _m.lookAt(_mid, _b, _up); _m.setPosition(_mid);
  return g.applyMatrix4(_m);
}

const snowAt = (/** @type {number} */ x, /** @type {number} */ z) => hillY(x, z);
const stand = (/** @type {Geo} */ g, /** @type {number} */ x, /** @type {number} */ z, dy = 0) => g.translate(x, snowAt(x, z) + dy, z);

/** The two cables, in short straight runs that follow the cable's height over the hill. */
function drawCables(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const n = 7;
  for (const x of [L.LIFT.xUp, L.LIFT.xDown]) {
    for (let k = 0; k < n; k++) {
      const pt = (/** @type {number} */ i) => { const along = (L.LIFT_LEN * i) / n; const z = L.LIFT.zBot - along; return { x, y: snowAt(x, z) + L.gripAbove(along) + 0.04, z }; };
      kit.put('paint', M.paint, paint(bar(pt(k), pt(k + 1), 0.05), CABLE), { noCast: true });
    }
  }
}

/** A tower: a steel pole between the two lines, a cross arm and a wheel box over each cable. */
function drawTower(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {(typeof L.TOWERS)[number]} */ t) {
  const top = L.gripAbove(t.along) + 0.5;
  const put = (/** @type {Geo} */ g, /** @type {number} */ hex) => kit.put('paint', M.paint, paint(stand(g, t.x, t.z), hex), { noCast: true });
  put(cyl(0.12, 0.17, top, 6).translate(0, top / 2 - 0.05, 0), STEEL);
  put(box(3.1, 0.12, 0.18).translate(0, top - 0.06, 0), LOOK.accent);
  for (const x of [L.LIFT.xUp, L.LIFT.xDown]) put(box(0.3, 0.22, 0.55).translate(x - t.x, L.gripAbove(t.along) + 0.14, 0), FRAME);
}

/** A station: the wheel (the chairs swing round it), its hub post, a little cabin with a lit window, and the snow it has gathered. */
function drawStation(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }} */ booth) {
  const hubY = L.gripAbove(0) + 0.1;
  const put = (/** @type {Geo} */ g, /** @type {number} */ hex, /** @type {boolean} */ noCast = true, jit = 0) => kit.put('paint', M.paint, paint(stand(g, L.LIFT.hubX, z), hex, jit), { noCast });
  put(cyl(0.13, 0.2, hubY, 6).translate(0, hubY / 2, 0), STEEL);
  put(box(0.7, 0.18, 0.7).translate(0, 0.09, 0), COL.snowBright, true); // a drift of snow round its foot
  put(new THREE.TorusGeometry(0.98, 0.07, 4, 14).rotateX(Math.PI / 2).translate(0, hubY, 0), FRAME); // the wheel: a rim the chairs swing round, with three spokes
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) put(box(1.96, 0.05, 0.06).rotateY(a).translate(0, hubY, 0), STEEL);
  put(cyl(0.3, 0.3, 0.1, 8).translate(0, hubY + 0.07, 0), LOOK.accent); // its red cap
  // the cabin, east of the wheel
  const bx = booth.x - L.LIFT.hubX;
  put(box(1.9, 2.1, 1.9).translate(bx, 1.05, 0), COL.wood, true, 0.5);
  put(gable(2.5, 2.5, 0.75).translate(bx, 2.1, 0), 0x6a4a58, true);
  put(gable(2.7, 2.7, 0.8).translate(bx, 2.2, 0), COL.roofSnow, true);
  put(box(0.7, 1.5, 0.1).translate(bx - 0.5, 0.75, 0.96), COL.woodDark);
  kit.put('glow', M.glow, hot(paint(stand(box(0.55, 0.5, 0.06).translate(bx + 0.4, 1.3, 0.97), L.LIFT.hubX, z), 0xffc878), 2.1), { noCast: true });
  put(box(2.0, 0.22, 2.0).translate(bx, 0.05, 0), COL.snowBright, true);
}

/** The red mat: a pad with a cream edge (it shows on the white snow), and a sign on a post with an arrow going up. */
function drawMat(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z, w, d } = L.MAT;
  const put = (/** @type {Geo} */ g, /** @type {number} */ hex, /** @type {number} */ px = 0, /** @type {number} */ pz = 0) => kit.put('paint', M.paint, paint(stand(g, x + px, z + pz), hex), { noCast: true });
  put(box(w + 0.24, 0.05, d + 0.24).translate(0, 0.085, 0), COL.cream); // (it stands clear of the groomed path's ribbons, which lie 0.05 to 0.07 over the snow)
  put(box(w, 0.07, d).translate(0, 0.1, 0), LOOK.accent);
  for (const k of [-1, 0, 1]) put(box(0.12, 0.08, d - 0.3).translate(k * 0.6, 0.11, 0), COL.cream); // three cream stripes: the way to the chair
  // the sign: a post and a red board with a cream chair on it
  const sx = -2.2, sz = 0.1;
  put(box(0.12, 2.0, 0.12).translate(0, 1.0, -0.1), COL.woodDark, sx, sz);
  put(box(1.5, 1.0, 0.08).translate(0, 1.85, 0), LOOK.accent, sx, sz);
  put(box(1.62, 0.08, 0.12).translate(0, 2.4, 0), COL.snowBright, sx, sz);
  put(box(0.2, 0.55, 0.04).translate(0, 1.67, 0.06), COL.cream, sx, sz); // an arrow going up: the lift goes up the hill
  put(cyl(0, 0.34, 0.5, 3).scale(1, 1, 0.12).translate(0, 2.08, 0.06), COL.cream, sx, sz);
  put(box(0.7, 0.1, 0.04).translate(0, 1.4, 0.06), COL.cream, sx, sz);
}

/** Everything the lift adds to the kit's buckets. */
export function drawLift(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  drawCables(kit, M);
  for (const t of L.TOWERS) drawTower(kit, M, t);
  drawStation(kit, M, L.LIFT.zBot, L.BOOTHS[0]);
  drawStation(kit, M, L.LIFT.zTop, L.BOOTHS[1]);
  drawMat(kit, M);
}
