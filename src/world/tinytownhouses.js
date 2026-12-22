// Tiny Town's painted-wood houses and toy trees (stage b): every place is the plan's (tinytownplan.js), only the look varies.
// Houses: body size, storeys, a pyramid or a gable roof, board lines, framed windows, a chimney on some, and no two near neighbours in the same paint or roof.
// Trees: a cone, a two-tier fir or a round sponge top, in five greens, no tree the same green as the tree beside it.
import * as THREE from 'three';
import * as P from './tinytownplan.js';
import { mulberry32 } from '../rng.js';
import { paint, place } from './tinytownkit.js';

const L = P.LOOK;
const STICK = 0x8a6038, DARK = 0x3a2a22, FRAME = 0xf8f2e6, GLASS = 0xbfe0ec;
const BODIES = /** @type {number[]} */ ([L.paintA, L.paintB, L.paintC, L.paintD, L.paintE]);
const ROOFS = [0x7a4a30, L.paintA, 0x4f6f8f, 0x5d7f48, 0x8a5a6a];
const GREENS = [0x4f8a45, 0x5f9a4c, 0x3f7a3f, 0x6aa050, 0x4a8650];

/** A hex colour nudged in lightness (a hand-painted toy is never quite the same twice). */
const tint = (/** @type {number} */ hex, /** @type {number} */ dl) => new THREE.Color(hex).offsetHSL(0, 0, dl).getHex();

/** Pick from `list`, starting at `start`, the first entry that none of `taken` uses (or the start one if all are taken). */
function pickFree(/** @type {number[]} */ list, /** @type {number} */ start, /** @type {number[]} */ taken) {
  for (let k = 0; k < list.length; k++) { const c = list[(start + k) % list.length]; if (!taken.includes(c)) return c; }
  return list[start % list.length];
}

/** The fourteen painted houses, each turned by the plan's yaw; the footprint never outgrows the plan's 2.2 x 1.7 m (its collider). */
export function drawHouses(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const rnd = mulberry32(0x40a5e);
  /** @type {{ x: number, z: number, body: number, roof: number }[]} */
  const done = [];
  P.housesScatter().forEach((h, i) => {
    const near = done.filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < 9);
    const body = pickFree(BODIES, BODIES.indexOf(h.paint) + i, near.map((o) => o.body));
    const roof = pickFree(ROOFS.filter((c) => c !== body), i * 2, near.map((o) => o.roof));
    done.push({ x: h.x, z: h.z, body, roof });
    const w = 1.9 + rnd() * 0.3, d = 1.45 + rnd() * 0.25, tall = rnd() < 0.35, bh = tall ? 1.55 : 0.95 + rnd() * 0.2;
    const pitch = 0.55 + rnd() * 0.45, gable = rnd() < 0.55, col = tint(body, (rnd() - 0.5) * 0.08);
    const at = (/** @type {THREE.BufferGeometry} */ g) => place(g, h.x, 0, h.z, h.yaw);
    kit.put('houses', m, paint(at(new THREE.BoxGeometry(w, bh, d).translate(0, bh / 2, 0)), col));
    const board = tint(col, -0.07); // painted board lines along the long walls
    for (let y = 0.28; y < bh - 0.1; y += 0.3) for (const sz of [-1, 1]) kit.put('houses', m, paint(at(new THREE.BoxGeometry(w + 0.02, 0.03, 0.02).translate(0, y, sz * (d / 2 + 0.005))), board), { noCast: true });
    const rc = tint(roof, (rnd() - 0.5) * 0.06);
    if (gable) { // a ridge along the long side: a triangle extruded the house's length, eaves a little proud of the walls
      const e = d / 2 + 0.15, sh = new THREE.Shape();
      sh.moveTo(-e, 0); sh.lineTo(e, 0); sh.lineTo(0, pitch); sh.closePath();
      const prism = new THREE.ExtrudeGeometry(sh, { depth: w + 0.24, bevelEnabled: false }).translate(0, 0, -(w + 0.24) / 2).rotateY(Math.PI / 2);
      kit.put('roofs', m, paint(at(prism.translate(0, bh, 0)), rc));
    } else kit.put('roofs', m, paint(at(new THREE.ConeGeometry(Math.max(w, d) * 0.74, pitch + 0.2, 4).rotateY(Math.PI / 4).scale(1, 1, d / w).translate(0, bh + (pitch + 0.2) / 2, 0)), rc));
    if (rnd() < 0.5) kit.put('roofs', m, paint(at(new THREE.BoxGeometry(0.24, pitch * 0.8 + 0.3, 0.24).translate(-w * 0.28, bh + (pitch * 0.8 + 0.3) / 2, -d * 0.18)), 0x9a5a44)); // a brick chimney on half of them
    const doorX = (rnd() - 0.5) * (w - 1.0);
    kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.42, 0.62, 0.05).translate(doorX, 0.31, d / 2 + 0.01)), tint(DARK, rnd() * 0.12)));
    const rows = tall ? [0.55, 1.18] : [0.6];
    for (const sx of [-1, 1]) { // one window on each end wall, so no side is blank
      kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.03, 0.36, 0.42).translate(sx * (w / 2 + 0.01), rows[rows.length - 1], 0)), FRAME), { noCast: true });
      kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.03, 0.26, 0.32).translate(sx * (w / 2 + 0.025), rows[rows.length - 1], 0)), GLASS), { noCast: true });
    }
    for (const y of rows) for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - 0.42);
      if (Math.abs(x - doorX) < 0.45 && y < 0.9) continue; // no window over the door
      for (const sz of [-1, 1]) {
        kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.42, 0.36, 0.03).translate(x, y, sz * (d / 2 + 0.01))), FRAME), { noCast: true });
        kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.32, 0.26, 0.03).translate(x, y, sz * (d / 2 + 0.025))), GLASS), { noCast: true });
      }
    }
  });
}

/** The toy forest: sixty trees on sticks in three shapes and five greens, and the hollow log. */
export function drawForest(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  /** @type {{ x: number, z: number, g: number }[]} */
  const done = [];
  P.forestTrees().forEach((t, i) => {
    const near = done.filter((o) => Math.hypot(o.x - t.x, o.z - t.z) < 2.2);
    const g = pickFree(GREENS, i, near.map((o) => o.g));
    done.push({ x: t.x, z: t.z, g });
    const s = t.s, col = tint(g, ((i * 37) % 11) / 11 * 0.06 - 0.03), shape = (i * 7 + Math.round(t.x * 3)) % 3;
    const at = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) => kit.put('cones', m, paint(place(geo, t.x, 0, t.z, t.yaw), hex));
    kit.put('sticks', m, paint(place(new THREE.CylinderGeometry(0.05, 0.06, 0.55 * s, 5).translate(0, 0.275 * s, 0), t.x, 0, t.z), STICK));
    if (shape === 0) at(new THREE.ConeGeometry(0.5 * s, 1.0 * s, 7).translate(0, 0.95 * s, 0), col); // the plain cone
    else if (shape === 1) { // a two-tier fir, a touch darker on top
      at(new THREE.ConeGeometry(0.55 * s, 0.8 * s, 7).translate(0, 0.8 * s, 0), col);
      at(new THREE.ConeGeometry(0.4 * s, 0.7 * s, 7).translate(0, 1.25 * s, 0), tint(col, -0.04));
    } else at(new THREE.IcosahedronGeometry(0.48 * s, 0).scale(1, 1.1, 1).translate(0, 0.9 * s, 0), tint(col, 0.03)); // a round sponge top
  });
  const g = P.LOG;
  kit.put('log', m, paint(place(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 10).rotateZ(Math.PI / 2).translate(0, 0.45, 0), g.x, 0, g.z, 0.5), 0x9a6b3e));
  kit.put('log', m, paint(place(new THREE.CircleGeometry(0.34, 10).rotateY(-Math.PI / 2).translate(-0.96, 0.45, 0), g.x, 0, g.z, 0.5), DARK)); // the open end
}
