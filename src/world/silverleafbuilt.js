// SILVERLEAF, THE LANDMARK AND THE WALLS: what the built things were missing. The small plain temple (the place's one landmark) gets a tiled roof (terracotta pans and cover strips, tile courses, a row of tile ends at
// each eave, a plain marble fascia), its two gable ends filled (they stood open), round necks under the capitals of its front columns, a stone door frame, plain corner slabs, a step round its foot and joints in its
// floor. The harbour hamlet's white cubes get what a whitewashed island house has: a door frame with plank lines, windows with sills, lintels, blue leaves and a rain stain below, a raised parapet round the roof and a chimney
// on some. The wide steps get a front face. Our own plain shapes, no sculpture, no frieze, nothing a child can climb (the court's and the hamlet's colliders are unchanged). No random number (hash01 of a piece's
// own place), no clock, nothing moves, so reduced motion shows the same frame. HIGH draws it all, LOW every second unit, LITE none. One new non-casting mesh (one draw call). Look only.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { WHITE } from './silverleafparts.js';
import { createSink, keep, frame, quad, shade, mix, jittered, weatherLevel } from './silverleafweathkit.js';

/** @typedef {import('./silverleafweathkit.js').Sink} Sink */
/** @typedef {import('./silverleafweathkit.js').Frame} Frame */

const TILE = 0xb06c4a, TILE_COVER = 0xc88a62, TILE_DARK = 0x8b4e38, STONE = 0xcfc7b2, MARBLE = 0xe9e4d4, GLASS = 0x3b4a5a, SHADE_BLUE = 0x8f9db3;

/** A box on a wall's face: u across (centre), v from the face frame's foot, `d` out of the face (from `off`). */
function fbox(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ off, /** @type {number} */ hex) {
  f.sink.w.push(K.place(K.paint(new THREE.BoxGeometry(w, h, d).translate(u, v + h / 2, off + d / 2), hex, 0.15 * (hash01(Math.round(f.x * 10), Math.round(u * 10), 31) - 0.5)), f.x, f.y, f.z, { yaw: f.yaw }));
}
/** A box standing on the ground (floor at y). */
function gbox(/** @type {Sink} */ s, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, yaw = 0) {
  s.w.push(K.place(K.paint(new THREE.BoxGeometry(w, h, d), hex), x, y + h / 2, z, { yaw }));
}

/** A window on a face: dark glass, a stone sill that juts out, a lintel band, two blue leaves (one if the wall is too narrow) with their slats, and a rain stain under the sill. */
function window(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ room, /** @type {number} */ wall, avoid = /** @type {number[]} */ ([0, 0])) {
  const leaf = P.LOOK.door;
  quad(f, u, v, 0.5, 0.7, 0.02, GLASS, shade(GLASS, 0.7));
  fbox(f, u, v - 0.07, 0.72, 0.07, 0.16, 0, STONE); // the sill
  quad(f, u, v + 0.7, 0.66, 0.1, 0.022, mix(wall, SHADE_BLUE, 0.35)); // the shade of the lintel
  quad(f, u, v - 0.72, 0.34, 0.65, 0.016, shade(wall, 0.78), wall); // rain off the sill
  for (const sd of [-1, 1]) {
    const lu = u + sd * 0.39;
    if (Math.abs(lu) + 0.14 > room || (lu + 0.14 > avoid[0] && lu - 0.14 < avoid[1])) continue;
    quad(f, lu, v, 0.26, 0.7, 0.03, leaf, shade(leaf, 0.85));
    for (let k = 0; k < 2; k++) quad(f, lu, v + 0.2 + k * 0.28, 0.22, 0.025, 0.036, shade(leaf, 0.62));
  }
}

function hamlet(/** @type {Sink} */ s) {
  P.HAMLET.forEach((h, i) => {
    const hw = h.w / 2, wall = jittered(WHITE, hash01(h.x, h.z, 2) - 0.5), W = h.w - 0.1, room = W / 2 - 0.05;
    const top = greeceY(h.x, h.z - hw) + 2.9 + (i % 3) * 0.35, baseY = greeceY(h.x, h.z + hw);
    const south = frame(s, h.x, baseY, h.z + hw - 0.05, 0), du = -h.w * 0.12;
    s.pts.push({ x: h.x, z: h.z + hw });
    const ok = (/** @type {number} */ k) => s.level !== 'low' || (i % 2 === 1 && k < 2) || (i % 2 === 1 && k === 4); // LOW: the second and fourth house only, their door, window and parapet
    if (ok(0)) { // the door: stone jambs and a lintel, three plank lines
      for (const sd of [-1, 1]) fbox(south, du + sd * 0.54, 0, 0.13, 1.8, 0.1, 0, STONE);
      fbox(south, du, 1.75, 1.3, 0.1, 0.12, 0, STONE);
      for (let k = -1; k <= 1; k++) quad(south, du + k * 0.3, 0.02, 0.025, 1.7, 0.068, shade(P.LOOK.door, 0.6));
    }
    if (ok(1)) { // the small shutter window, framed, and a second window on the west side of the door
      fbox(south, h.w * 0.22, 1.03, 0.78, 0.07, 0.16, 0, STONE);
      quad(south, h.w * 0.22, 0.62 + 1.03, 0.72, 0.1, 0.022, mix(wall, SHADE_BLUE, 0.35));
      quad(south, h.w * 0.22, 0.45, 0.34, 0.58, 0.016, shade(wall, 0.78), wall);
      if (h.w > 4) window(south, -room + 0.4, 1.1, room, wall, [du - 0.7, du + 0.7]);
    }
    for (const side of [-1, 1]) { // each side wall: one window
      if (!ok(side > 0 ? 3 : 2)) continue;
      const x = h.x + side * (hw - 0.05), f = frame(s, x, greeceY(x, h.z), h.z, side * Math.PI / 2);
      window(f, W * (0.12 + 0.12 * hash01(h.x, side, 33)), 1.1, room, wall);
      if (i === 1 || i === 4) window(f, -W * 0.27, 1.1, room, wall, [-9, 9]); // the big sides get a second, plain window
    }
    if (ok(4)) { // the roof's parapet, raised round it, and a chimney on every second house
      const y0 = top + 0.14, e = h.w / 2 + 0.05;
      gbox(s, h.w + 0.1, 0.26, 0.14, h.x, y0, h.z + e - 0.07, shade(WHITE, 0.97));
      gbox(s, h.w + 0.1, 0.26, 0.14, h.x, y0, h.z - e + 0.07, shade(WHITE, 0.95)); // (all four sides: from the hill behind, a parapet that stops short looks unfinished)
      for (const sd of [-1, 1]) gbox(s, 0.14, 0.26, h.w - 0.18, h.x + sd * (e - 0.07), y0, h.z, shade(WHITE, 0.96));
      if (i === 0) { gbox(s, 0.5, 0.8, 0.5, h.x - hw * 0.45, y0, h.z - hw * 0.35, wall); gbox(s, 0.62, 0.1, 0.62, h.x - hw * 0.45, y0 + 0.8, h.z - hw * 0.35, STONE); }
    }
  });
}

/** The temple's roof (with the pitch the plain slabs now have), the gables, the eave and the necks under the capitals. */
function temple(/** @type {Sink} */ s) {
  const T = P.TEMPLE, y = greeceY(T.x, T.z), L = (T.d + 1) / 2 / Math.cos(0.2), half = (T.w + 1) / 2;
  s.pts.push({ x: T.x, z: T.z + T.d / 2 + 0.5 });
  for (const sd of [-1, 1]) { // the two slopes: pans, cover strips, tile courses and the tile ends at the eave, all in the slab's own tilted frame
    /** @param {THREE.BufferGeometry} g */
    const slope = (g) => s.w.push(K.place(g, T.x, y + 4.3, T.z + sd * (T.d + 1) / 4, { pitch: sd * 0.2 }));
    const flat = (/** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ lift, /** @type {number} */ hex) => slope(K.paint(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.09 + lift, z), hex));
    const eave = sd * L / 2;
    flat(T.w + 1, L, 0, 0, 0.012, TILE);
    const low = s.level === 'low';
    for (let x = -half + 0.4, n = 0; x < half - 0.2; x += 0.62, n++) {
      if (low && n % 2) continue; // (LOW: every second cover strip and tile end, no courses)
      flat(0.15, L - 0.06, x, 0, 0.022, TILE_COVER);
      if (n % 2 === 0) slope(K.paint(new THREE.PlaneGeometry(0.15, 0.12).rotateY(sd < 0 ? Math.PI : 0).translate(x, 0.04, eave + sd * 0.006), TILE_DARK)); // a tile's round end, under the lip
    }
    for (let k = 1; k <= (low ? 0 : 5); k++) flat(T.w + 0.96, 0.03, 0, eave - sd * k * 0.5, 0.03, shade(TILE, 0.74)); // the courses of tiles, one lapping the next
    gbox(s, T.w + 1.0, 0.24, 0.14, T.x, y + 3.8, T.z + sd * 3.58, MARBLE); // the plain fascia along the eave
    const g = new THREE.Shape([new THREE.Vector2(-3.4, 0), new THREE.Vector2(3.4, 0), new THREE.Vector2(0, 0.78)]); // the gable's fill (it stood open): a plain marble triangle under the roof's end
    s.w.push(K.place(K.paint(new THREE.ExtrudeGeometry(g, { depth: 0.3, bevelEnabled: false }).rotateY(Math.PI / 2), MARBLE), T.x + (sd > 0 ? half - 0.3 : -half), y + 3.77, T.z));
  }
  const eight = P.templeColumns().slice(0, 8).filter((_, j) => j % 2 === 1); // the south front colonnade's necks: a round cushion between the shaft and the square cap (the cap is still square, and plain)
  eight.forEach(([x, z], i) => {
    if (keep(s, i)) s.w.push(K.paint(new THREE.CylinderGeometry(0.4, 0.272, 0.12, 8, 1, true).translate(x, y + 3.06, z), 0xe6e0d0));
  });
  const cd = T.d - 2, cw = T.w - 1.6, front = frame(s, T.x, y + 0.12, T.z + cd / 2, 0);
  for (const sd of [-1, 1]) fbox(front, sd * 0.82, 0, 0.2, 2.3, 0.14, 0, 0xcfc6ae); // the door's stone frame, a warmer stone than the wall so it reads
  fbox(front, 0, 2.2, 1.84, 0.24, 0.16, 0, 0xc6bca3);
  fbox(front, 0, -0.04, 1.84, 0.06, 0.4, 0, 0xc6bca3); // its threshold slab
  for (const sd of [-1, 1]) fbox(front, sd * (cw / 2 - 0.25), 0, 0.5, 3.2, 0.1, 0, shade(MARBLE, 0.97)); // a plain slab at each corner of the closed room
  gbox(s, T.w + 2.0, 0.07, T.d + 2.0, T.x, y - 0.02, T.z, shade(MARBLE, 0.93)); // one more step round the foot
  for (let k = 0; k < (s.level === 'low' ? 0 : 8); k++) s.w.push(K.place(K.paint(new THREE.PlaneGeometry(0.03, 0.4).rotateX(-Math.PI / 2), 0xb8b09a), T.x - 5.6 + k * 1.6, y + 0.126, T.z + 3.2)); // the joints of the stylobate's front rim
}

/** The wide steps' front faces: a flight of slabs that looked like boards laid on the ground. */
function steps(/** @type {Sink} */ s) {
  let i = 0;
  for (let z = -3; z > -19.5; z -= 1.7, i++) {
    if (!keep(s, i)) continue;
    const y = greeceY(0, z) - 0.02;
    gbox(s, 3.1, 0.3, 0.12, 0, y - 0.23, z + 0.26, shade(0xe0d9c6, 0.86 + 0.06 * hash01(0, z, 35))); // the tread's front face, sunk into the slope
  }
}

/** The pass: every piece, as non-casting geometry. */
export function buildBuilt(/** @type {string} */ level) {
  const s = createSink(level);
  if (level === 'lite') return { geos: [], anchors: [], sections: {} };
  /** @type {Record<string, number>} */ const sections = {};
  for (const [name, fn] of /** @type {[string, (s: Sink) => void][]} */ ([['hamlet', hamlet], ['temple', temple], ['steps', steps]])) {
    const n0 = s.w.length;
    fn(s);
    sections[name] = s.w.slice(n0).reduce((n, g) => n + g.attributes.position.count / 3, 0);
  }
  return { geos: s.w, anchors: s.pts, sections };
}

/** Puts the pass into the stage's kit: one non-casting bucket, one draw call. */
export function drawBuilt(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {string} */ level) {
  for (const g of buildBuilt(level).geos) kit.put('built', M.paint, g, { noCast: true });
}
export { weatherLevel };
