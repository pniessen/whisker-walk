// SILVERLEAF, ROCK AND BARK (1 of 2): the weathering of what stands there. Dressed stone coursed on the temple's cella, the press house and the court's low wall; plaster that has fallen from the hamlet's
// cubes to show the rubble under it, damp at their feet, drip streaks under the roof lips, a little moss on the shaded (south) faces; the temple's columns stained at the foot and jointed. Real limestone and
// lime plaster of a dry Aegean-type coast (the design's own landscape). Look only: the skin is thin, flat and does not cast; no collider, no light, nothing moves (so reduced motion shows the same frame).
// Same number every walk (hash01 of a piece's place). HIGH draws it all, LOW every second piece, LITE none. The rock, the trunks and the boat are silverleafrock.js; both are put together by drawRockAndBark.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { WHITE } from './silverleafparts.js';
import { buildRock } from './silverleafrock.js';
import { createSink, keep, frame, quad, patch, ashlar, gradient, shade, mix, jittered, weatherLevel } from './silverleafweathkit.js';

export { weatherLevel };
/** @typedef {import('./silverleafweathkit.js').Sink} Sink */
/** @typedef {import('./silverleafweathkit.js').Frame} Frame */

const MOSS = [0x7d8c58, 0x8a9a5e, 0x6f7f4e];
/** A little moss on a shaded face, low down. */
function moss(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ r, /** @type {number} */ seed) {
  patch(f, u, v, r, r * 0.7, 5, 0.03, MOSS[Math.floor(hash01(seed, 5, 6) * 3)], seed, hash01(seed, 7, 8) * 3);
}
/** A drip streak under a roof lip or a ledge, from v (its top) down len: darker at the lip, melting into the wall. */
function streak(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ vTop, /** @type {number} */ w, /** @type {number} */ len, /** @type {number} */ wall) {
  quad(f, u, vTop - len, w, len, 0.014, shade(wall, 0.7), wall);
}
/** A hairline crack of three short strokes going down a wall from (u, v). */
function crack(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ seed) {
  let x = u, y = v;
  for (let i = 0; i < 3; i++) {
    const a = (hash01(seed, i, 9) - 0.5) * 0.9;
    patch(f, x, y - 0.12, 0.014, 0.14, 4, 0.02, 0x7a7262, seed + i, a);
    x += Math.sin(a) * -0.2; y -= 0.24;
  }
}

const SHADE_BLUE = 0x8f9db3; // the faint blue-grey of limewash in shade

/** Soft rounded corners of a limewashed cube: three narrow bands at each vertical edge, each a little darker towards the edge, so the corner reads as turned away from the light, not sharp. All of it lies ON the wall. */
function softCorners(/** @type {Sink} */ s, /** @type {Frame} */ f, /** @type {number} */ W, /** @type {number} */ H, /** @type {number} */ wall) {
  for (const sd of [-1, 1]) for (let b = 0; b < 2; b++) {
    const wdt = 0.09 + 0.03 * b, edge = W / 2 - [0, 0.09][b] - wdt / 2; // bands from the edge inwards
    quad(f, sd * edge, 0, wdt, H, 0.012 + 0.001 * b, mix(wall, SHADE_BLUE, [0.28, 0.12][b]));
  }
}
/** A stone door step on the ground in front of a south door: a thick lower slab and a narrower upper one. */
function doorStep(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ zWall, /** @type {number} */ seed) {
  const tone = 0xbfb8a4;
  const slab = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ zc, /** @type {number} */ hex) => {
    const g = K.paint(new THREE.BoxGeometry(w, h + 0.1, d).translate(0, (h - 0.1) / 2, 0), hex, 0.2 * (hash01(seed, 1, 3) - 0.5));
    s.w.push(K.place(g, x, y, zc));
  };
  slab(1.5, 0.08, 0.75, zWall + 0.375, shade(tone, 0.94));
  slab(1.15, 0.2, 0.42, zWall + 0.21, tone);
}

function hamlet(/** @type {Sink} */ s) {
  P.HAMLET.forEach((h, i) => {
    const hw = h.w / 2, wall = jittered(WHITE, hash01(h.x, h.z, 2) - 0.5), W = h.w - 0.1;
    const top = greeceY(h.x, h.z - hw) + 2.9 + (i % 3) * 0.35;
    const south = frame(s, h.x, greeceY(h.x, h.z + hw), h.z + hw - 0.05, 0), H = top - south.y;
    s.pts.push({ x: h.x, z: h.z + hw });
    quad(south, 0, 0, W, 0.8, 0.01, wall, mix(wall, SHADE_BLUE, 0.4)); // the foot: a faint blue-grey shade, no tan
    if (keep(s, i)) quad(south, 0, H - 0.45, W, 0.45, 0.01, mix(wall, SHADE_BLUE, 0.22), wall); // under the roof edge
    if (keep(s, i)) softCorners(s, south, W, H, wall);
    if (keep(s, i)) doorStep(s, h.x - h.w * 0.12, south.y, h.z + hw - 0.05, i);
    for (let k = 0; k < 3; k++) if (keep(s, k + 1)) streak(south, -W / 2 + (k + 0.5) * W / 3 + (hash01(h.x, k, 6) - 0.5) * 0.4, H, 0.1 + 0.14 * hash01(h.x, k, 7), 0.5 + 0.9 * hash01(h.z, k, 8), wall);
    for (let k = 0; k < 1; k++) if (keep(s, k + 2)) moss(south, -W / 2 + 0.3 + hash01(h.x, k, 9) * (W - 0.6), 0.16 + 0.08 * k, 0.16 + 0.14 * hash01(h.z, k, 10), 51 + k + i * 3);
    for (const side of [-1, 1]) { // the two side walls: a damp foot and one fallen patch, a streak or two
      const x = h.x + side * (hw - 0.05), f = frame(s, x, greeceY(x, h.z), h.z, side * Math.PI / 2);
      if (keep(s, i)) quad(f, 0, -0.2, W, 1.1, 0.01, wall, mix(wall, SHADE_BLUE, 0.4));
      if (keep(s, i)) quad(f, 0, top - f.y - 0.45, W, 0.45, 0.01, mix(wall, SHADE_BLUE, 0.22), wall);
      if (keep(s, i)) softCorners(s, f, W, top - f.y, wall);
      if (keep(s, i + 1 + (side > 0 ? 1 : 0))) streak(f, W * 0.25, H + 0.3, 0.16, 0.9 + 0.5 * hash01(h.x, side, 11), wall);
    }
  });
}

function pressHouse(/** @type {Sink} */ s) {
  const H = P.PRESS_HOUSE, yc = greeceY(H.x, H.z) - 0.3, wall = P.LOOK.stone, jit = 0.2 * 0; // the box's own jitter is 0.2: close enough to match the base tone
  const south = frame(s, H.x, yc, H.z + H.d / 2 - 0.025, 0);
  s.pts.push({ x: H.x, z: H.z + H.d / 2 });
  ashlar(south, -(H.w - 0.05) / 2, (H.w - 0.05) / 2, 0, 2.9, 0.3625, 0.95, 0.02, wall, 91, (u, v, w, h) => Math.abs(u + 1.1) < 0.62 + w / 2 && v < 1.8, 0.14, 1.3); // the door's gap is left
  for (const side of [-1, 1]) {
    const f = frame(s, H.x + side * ((H.w - 0.05) / 2), yc, H.z, side * Math.PI / 2);
    if (side < 0) ashlar(f, -(H.d - 0.05) / 2, (H.d - 0.05) / 2, 0, 2.9, 0.3625, 1.15, 0.02, wall, 97, undefined, 0.14, 1.3);
  }
  for (const [u, v, r, k] of [[-1.5, 0.12, 0.3, 0], [1.4, 0.1, 0.24, 1], [0.2, 0.08, 0.2, 2]]) if (keep(s, k + 1)) moss(south, u, v, r, 81 + k);
  streak(south, 1.2, 2.88, 0.18, 1.0, wall);
  streak(south, -0.2, 2.88, 0.12, 0.7, wall);
}

function temple(/** @type {Sink} */ s) {
  const T = P.TEMPLE, y = greeceY(T.x, T.z) + 0.12, cd = T.d - 2, cw = T.w - 1.6, marble = 0xece7d8;
  const front = frame(s, T.x, y, T.z + cd / 2, 0);
  s.pts.push({ x: T.x, z: T.z + cd / 2 });
  ashlar(front, -cw / 2, cw / 2, 0, 3.2, 3.2 / 6, 1.25, 0.02, marble, 101, (u, v, w) => Math.abs(u) < 0.7 + w / 2 && v < 2.3, 0.07, 0.9); // the door's recess is left
  for (const side of [-1, 1]) ashlar(frame(s, T.x + side * cw / 2, y, T.z, side * Math.PI / 2), -cd / 2, cd / 2, 0, 3.2, 3.2 / 6, 1.45, 0.02, marble, 105 + side, undefined, 0.07, 0.9);
  for (let k = 0; k < 4; k++) if (keep(s, k + 1)) streak(front, -cw / 2 + 1.2 + k * 2.5 + hash01(k, 1, 12) * 0.8, 3.2, 0.14, 0.6 + 0.9 * hash01(k, 2, 13), marble);
  moss(front, -3.5, 0.1, 0.3, 111); moss(front, 3.9, 0.1, 0.24, 112);
  const arch = frame(s, T.x, y + 3.2, T.z + (T.d + 0.4) / 2, 0); // the architrave's joints, one block's end every 1.55 m
  for (let u = -5.4; u <= 5.5; u += 1.55) quad(arch, u + (hash01(u, 1, 14) - 0.5) * 0.05, 0.02, 0.022, 0.43, 0.012, 0xb9b29c);
  P.templeColumns().forEach(([x, z], i) => { // each column foot stained, and a joint between two drums
    if (!((i < 8 && i % 2 === 1) || i >= 14) || (s.level === 'low' && i % 4 === 3)) return; // the four of the front and the two nearest on the sides (LOW: half)
    const rBot = 0.32, rAt = (/** @type {number} */ h) => 0.32 - 0.05 * h / 3;
    s.w.push(gradient(K.paint(new THREE.CylinderGeometry(rAt(0.9) + 0.012, rBot + 0.012, 0.9, 8, 1, true).translate(x, y + 0.45, z), 0xe2dccb), 0xe2dccb, 0xa9a28c));
    if (i % 4 === 1 && i < 8) s.w.push(K.paint(new THREE.CylinderGeometry(rAt(1.7) + 0.008, rAt(1.6) + 0.008, 0.05, 8, 1, true).translate(x, y + 1.65, z), 0xaaa38e));
  });
}

/** The court's low wall (the plan's runs, split the way silverleafparts2's wallRun splits them): two courses of blocks on the faces she sees, a little moss at the foot. */
function courtWall(/** @type {Sink} */ s) {
  P.COURT_WALL.forEach((run, ri) => {
    const [x1, z1, x2, z2] = run, len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.6)), yaw = -Math.atan2(z2 - z1, x2 - x1), seg = len / n;
    const facing = [[1], [], [], [1], [1]][ri]; // the court's inner face, and both faces of the two south runs (the ones she climbs towards)
    for (let i = 0; i < n; i++) {
      if (!keep(s, i + ri)) continue;
      const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = greeceY(x, z), nx = Math.sin(yaw), nz = Math.cos(yaw);
      facing.forEach((sgn) => {
        const f = frame(s, x + sgn * nx * 0.205, y - 0.02, z + sgn * nz * 0.205, sgn > 0 ? yaw : yaw + Math.PI);
        ashlar(f, -seg / 2 + 0.03, seg / 2 - 0.03, 0, 0.6, 0.3, 1.5, 0.014, 0xdad3c0, 121 + ri * 31 + i, undefined, 0.11, 0.4);
        if (hash01(x, z, 15) > 0.55) moss(f, (hash01(x, z, 16) - 0.5) * seg * 0.8, 0.06, 0.13, 131 + i);
      });
      s.pts.push({ x, z });
    }
  });
}

/** @param {string} level */
export function buildRockAndBark(level) {
  const s = createSink(level);
  if (level === 'lite') return { weather: [], rock: [], anchors: [], sections: {} };
  /** @type {Record<string, number>} */ const sections = {};
  const tri = () => s.w.reduce((n, g) => n + g.attributes.position.count / 3, 0);
  for (const [name, fn] of /** @type {[string, (s: Sink) => void][]} */ ([['hamlet', hamlet], ['press', pressHouse], ['temple', temple], ['court', courtWall]])) { const t0 = tri(); fn(s); sections[name] = tri() - t0; }
  const rock = buildRock(s);
  return { weather: s.w, rock: s.r.concat(rock), anchors: s.pts, sections };
}

/** Puts the pass into the stage's kit: the skin in one new non-casting bucket (one draw call), the solid rock into the rock bucket that was already there (none). */
export function drawRockAndBark(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {string} */ level) {
  const b = buildRockAndBark(level);
  for (const g of b.weather) kit.put('weather', M.paint, g, { noCast: true });
  for (const g of b.rock) kit.put('rock', M.paint, g);
}
