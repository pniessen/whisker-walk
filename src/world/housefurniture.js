// ---------------------------------------------------------------------------
// Furniture (Task 5)
// ---------------------------------------------------------------------------
//
// Each piece of HOUSE_FURNITURE is drawn in its own frame: the middle of its
// footprint on the floor, its front facing local +z, its width w along x, its
// depth d along z, nothing above its height h. house.js stands it at (x, floor,
// z) turned by rotY. Everything is on the shared atlas: the patterned cells
// (woods, wallpapers as upholstery, the rugs) stretched over a face, and
// SWATCHES, single texels of a cell for a flat colour (a book's spine, brass,
// cast iron, a china plate). Warm, old and simple: boxes, a few turned
// cylinders, no fine detail a far camera would only shimmer on.
// The walls, floors and stairs are houseparts.js's; the Piece and its swatches housepiece.js's.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** @typedef {import('../types/houseparts.js').Fixture} Fixture */
import { hash01 } from './builder.js';
import { ST } from './housestages.js'; // the wing's furniture builders arrive with the lazy wing stage (housestagewing.js)
import { HOUSE_ATLAS_CELLS } from './houseatlas.js';
import { kitFace, kitMeshFrom, rect } from './houseparts.js';
import { Piece, swUV, swFace, alongX, alongZ } from './housepiece.js';

const freeze = Object.freeze;
const C = HOUSE_ATLAS_CELLS;

const BOOK_SPINES = freeze(['red', 'navy', 'green', 'brown', 'ochre', 'rose', 'blue', 'tan', 'red', 'green']);
const JAR_LOOKS = freeze(['tile', 'ochre', 'red', 'tile', 'copper', 'white']);
const pick = (/** @type {readonly string[]} */ list, /** @type {Fixture} */ f, /** @type {number} */ i, /** @type {number} */ salt) => list[Math.floor(hash01(f.x * 3.1 + i, f.z * 2.3 + i * 0.7, salt) * list.length) % list.length];

// The piano's keys span its keyboard inside its cheeks (KEY_INSET in from each end), in
// eight equal keys. pianoKeyAt: which of them (0-7, west to east) is at world x over a
// keyboard whose footprint runs minX..maxX; past either end, the end key. The meshes
// (findParts) and the notes (housefinds.js) both use it, so the key that sounds dips.
export const KEY_INSET = 0.06;
export const pianoKeyAt = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ x) => Math.min(7, Math.max(0, Math.floor(((x - minX - KEY_INSET) / (maxX - minX - 2 * KEY_INSET)) * 8)));

// How far the toy box's inside floor lies under its top: where the toys lie, the tallest
// (0.09 m) under the shut lid.
export const TOYBOX_IN = 0.17;

export const BUILDERS = {
  // a grandfather clock: plinth, a slim trunk with its pendulum window, the hood with a brass-ringed dial
  clock(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, 0, 0.48, -hd, hd, 'darkWood', ['y-']);
    p.box(-0.2, 0.2, 0.48, 1.42, -hd + 0.03, hd - 0.04, 'darkWood', ['y-', 'y+']);
    p.box(-hw + 0.02, hw - 0.02, 1.42, 1.48, -hd, hd, 'darkWood', ['y-']);
    p.box(-hw + 0.04, hw - 0.04, 1.48, 1.92, -hd + 0.01, hd - 0.02, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 1.92, 1.98, -hd, hd + 0.01, 'darkWood', ['y-']);
    p.box(-0.17, 0.17, 1.98, h, -hd + 0.04, hd - 0.03, 'darkWood', ['y-']);
    const fz = hd - 0.02;
    // the dial and its face on the hood's front (step 2: they stood inside the hood)
    p.prim(new THREE.CylinderGeometry(0.165, 0.165, 0.01, 16), 'gold', 0, 1.7, fz + 0.005, alongZ);
    p.prim(new THREE.CylinderGeometry(0.145, 0.145, 0.006, 16), 'white', 0, 1.7, fz + 0.013, alongZ);
    p.box(-0.006, 0.006, 1.7, 1.81, fz + 0.016, fz + 0.022, 'navy');
    p.box(-0.006, 0.075, 1.694, 1.706, fz + 0.016, fz + 0.022, 'navy');
    p.box(-0.11, 0.11, 0.62, 1.32, hd - 0.04, hd - 0.03, 'navy', ['z-']); // the pendulum's window (findParts)
    for (const s of [-1, 1]) p.cyl(0.018, 0.026, 1.98, 2.08, 6, 'gold', s * (hw - 0.06), 0);
  },

  // a hall console table on slim legs, a shelf low down, a china vase on top (its brass
  // bowl made way for the flowerpot she knocks off, step 2)
  console(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, h - 0.04, h, -hd, hd, 'darkWood');
    p.box(-hw + 0.05, hw - 0.05, h - 0.14, h - 0.04, -hd + 0.03, hd - 0.04, 'darkWood', ['y-', 'y+']);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.05) - 0.025, sx * (hw - 0.05) + 0.025, 0, h - 0.14, sz * (hd - 0.05) - 0.025, sz * (hd - 0.05) + 0.025, 'darkWood', ['y-', 'y+']);
    p.box(-hw + 0.07, hw - 0.07, 0.14, 0.17, -hd + 0.06, hd - 0.06, 'darkWood');
    p.cyl(0.05, 0.08, h, h + 0.2, 10, 'rugBlue', -hw + 0.25, 0);
    // a small pile of books and a candle in a brass stick
    p.box(-0.1, 0.16, h, h + 0.045, -0.1, 0.1, 'red', ['y-']);
    p.box(-0.07, 0.13, h + 0.045, h + 0.085, -0.09, 0.09, 'green', ['y-']);
    p.cyl(0.03, 0.035, h, h + 0.02, 8, 'gold', -0.2, 0);
    p.cyl(0.013, 0.013, h + 0.02, h + 0.14, 6, 'white', -0.2, 0);
  },

  // an oak settle: a boxed seat, a panelled back, arms at its ends, a long cushion
  bench(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.05, hw - 0.05, 0.04, 0.42, -hd + 0.02, hd - 0.02, 'oak', ['y-']);
    p.box(-hw + 0.06, hw - 0.06, 0.42, 0.48, -hd + 0.06, hd - 0.03, 'sage', ['y-']);
    p.box(-hw + 0.05, hw - 0.05, 0.42, h, -hd, -hd + 0.06, 'oak', ['y-']);
    for (const s of [-1, 1]) p.box(s * hw - (s > 0 ? 0.05 : 0), s * hw + (s < 0 ? 0.05 : 0), 0, 0.68, -hd, hd, 'oak', ['y-']);
    p.box(-hw, hw, h - 0.04, h, -hd - 0.01, -hd + 0.08, 'darkWood', ['y-']);
  },

  // a china umbrella stand by the door, two closed umbrellas in it
  umbrellas(/** @type {Piece} */ p, /** @type {Fixture} */ { w, h }) {
    const r = w / 2 - 0.01;
    p.cyl(r, r * 0.92, 0, 0.5, 12, 'kitchen', 0, 0);
    p.cyl(r * 0.8, r * 0.8, 0.49, 0.5, 12, 'navy', 0, 0);
    p.cyl(0.012, 0.045, 0.25, h - 0.06, 6, 'navy', -0.04, 0.02, (/** @type {THREE.BufferGeometry} */ g) => g.rotateZ(0.08));
    p.cyl(0.012, 0.045, 0.25, h - 0.1, 6, 'red', 0.045, -0.02, (/** @type {THREE.BufferGeometry} */ g) => g.rotateZ(-0.1));
    p.box(-0.07, -0.02, h - 0.06, h - 0.03, 0.005, 0.035, 'brown');
    p.box(0.05, 0.1, h - 0.1, h - 0.07, -0.035, -0.005, 'brown');
  },

  // a tall glazed bookcase: cornice, plinth, five shelves of books of every height and colour
  bookcase(/** @type {Piece} */ p, /** @type {Fixture} */ f) {
    const { w, d, h } = f;
    const hw = w / 2, hd = d / 2;
    const t = 0.04;
    p.box(-hw, hw, 0, 0.1, -hd, hd, 'darkWood', ['y-']);
    for (const s of [-1, 1]) p.box(s > 0 ? hw - t : -hw, s > 0 ? hw : -hw + t, 0.1, h - 0.08, -hd, hd, 'darkWood', ['y-', 'y+']);
    p.box(-hw - 0.03, hw + 0.03, h - 0.08, h, -hd, hd + 0.03, 'darkWood', ['y-']);
    p.box(-hw + t, hw - t, 0.1, h - 0.08, -hd, -hd + 0.02, 'darkWood', ['x-', 'x+', 'y-', 'y+', 'z-']);
    const shelves = [0.1, 0.52, 0.94, 1.36, 1.78].filter((y) => y < h - 0.3); // all five in a 2.25 m bookcase
    for (const y of shelves.slice(1)) p.box(-hw + t, hw - t, y - 0.025, y, -hd + 0.02, hd - 0.01, 'darkWood', ['x-', 'x+', 'z-']);
    shelves.forEach((y0, row) => {
      const top = (row + 1 < shelves.length ? shelves[row + 1] - 0.025 : h - 0.08) - 0.03;
      let x = -hw + t + 0.01;
      let prevGap = true;
      for (let i = 0; x < hw - t - 0.04; i++) {
        const u = hash01(f.x * 5 + i, f.z * 3 + row, 71);
        if (u < 0.06) { x += 0.06 + 0.1 * u; prevGap = true; continue; } // a gap
        const bw = 0.028 + 0.045 * hash01(f.x + i, f.z + row * 3, 72);
        const bh = Math.min(top - y0, 0.24 + 0.14 * hash01(f.x - i, f.z - row, 73));
        const bd = 0.2 + 0.07 * hash01(f.x * 2 + i, row, 74);
        const x1 = Math.min(x + bw, hw - t - 0.005);
        const next = hash01(f.x * 5 + i + 1, f.z * 3 + row, 71) < 0.06 || x1 + 0.03 >= hw - t - 0.04;
        const skip = ['y-', 'z-'];
        if (!prevGap) skip.push('x-');
        if (!next) skip.push('x+');
        p.box(x, x1, y0, y0 + bh, hd - 0.02 - bd, hd - 0.02 - 0.01 * hash01(i, row, 75), pick(BOOK_SPINES, f, i * 7 + row, 76), skip);
        x = x1 + 0.002;
        prevGap = false;
      }
    });
  },

  // a library ladder leaning on the bookcase: two rails, rungs, brass hooks at the top, wheels at the foot
  // library steps (step 2): a sturdy step box, a tread let into its front, a flat top she stands on
  steps(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const t = 0.04;
    for (const s of [-1, 1]) p.box(s > 0 ? hw - t : -hw, s > 0 ? hw : -hw + t, 0, h - 0.04, -hd, hd, 'darkWood', ['y-', 'y+']);
    p.box(-hw + t, hw - t, 0, h - 0.04, -hd, -hd + 0.03, 'darkWood', ['x-', 'x+', 'y-', 'y+']);
    p.box(-hw - 0.01, hw + 0.01, h - 0.04, h, -hd - 0.01, hd + 0.01, 'oak', ['y-']);
    p.box(-hw + t, hw - t, h / 2 - 0.03, h / 2, -hd + 0.03, hd, 'oak', ['x-', 'x+']);
    p.box(-hw + t, hw - t, 0.04, h / 2 - 0.03, hd - 0.05, hd - 0.03, 'darkWood', ['x-', 'x+', 'y-', 'y+']);
    p.box(-hw + t, hw - t, h / 2, h - 0.04, hd - 0.05, hd - 0.03, 'darkWood', ['x-', 'x+', 'y-', 'y+']);
    p.box(-hw + 0.08, hw - 0.08, h, h + 0.003, -hd + 0.08, hd - 0.08, 'rugRed', ['y-']); // a leather top
  },

  // a stack of big old books on the floor (step 2): five, each a little turned out, the top one flat
  bigbooks(/** @type {Piece} */ p, /** @type {Fixture} */ f) {
    const { w, d, h } = f;
    const hw = w / 2, hd = d / 2;
    const n = 5;
    const th = h / n;
    for (let i = 0; i < n; i++) {
      const top = i === n - 1;
      const inset = top ? 0 : 0.02 + 0.04 * hash01(f.x + i, f.z, 81);
      const ox = top ? 0 : (hash01(f.x, f.z + i, 82) - 0.5) * 0.04;
      const x0 = -hw + inset + ox, x1 = hw - inset + ox;
      const z0 = -hd + inset, z1 = hd - inset * 0.5;
      const y0 = i * th, y1 = (i + 1) * th;
      const cover = pick(['red', 'navy', 'green', 'brown', 'ochre'], f, i, 83);
      p.box(x0, x1, y0, y0 + 0.02, z0, z1, cover, ['y-']);
      p.box(x0, x1, y1 - 0.02, y1, z0, z1, cover, ['y-']);
      p.box(x0, x0 + 0.03, y0 + 0.02, y1 - 0.02, z0, z1, cover, ['y-', 'y+']);
      p.box(x0 + 0.03, x1 - 0.01, y0 + 0.02, y1 - 0.02, z0 + 0.01, z1 - 0.01, 'white', ['x-', 'y-', 'y+']);
    }
  },

  // a linen chest (step 2): a plain wooden box with a lid, brass corners, iron handles at its ends
  chest(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.02, hw - 0.02, 0, 0.05, -hd + 0.02, hd - 0.02, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.05, h - 0.06, -hd, hd, 'oak', ['y-', 'y+']);
    p.box(-hw - 0.015, hw + 0.015, h - 0.06, h, -hd - 0.015, hd + 0.015, 'darkWood', ['y-']);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (hw - 0.02), z = sz * (hd - 0.02);
      p.box(x - 0.03, x + 0.03, 0.05, 0.13, z - 0.03, z + 0.03, 'gold', ['y-']);
    }
    p.box(-0.05, 0.05, h - 0.16, h - 0.07, hd, hd + 0.012, 'gold', ['z-']);
    for (const s of [-1, 1]) p.box(s * hw - (s > 0 ? 0 : 0.02), s * hw + (s > 0 ? 0.02 : 0), h * 0.45, h * 0.55, -0.1, 0.1, 'navy');
  },

  // a window seat (step 2): a panelled wooden base and a long cushion, its top the seat
  seat(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const base = h - 0.1;
    p.box(-hw, hw, 0, base, -hd, hd - 0.02, 'lightWood', ['y-']);
    const n = Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      const x0 = -hw + (w * i) / n, x1 = -hw + (w * (i + 1)) / n;
      p.box(x0 + 0.05, x1 - 0.05, 0.08, base - 0.06, hd - 0.02, hd - 0.008, 'darkWood', ['z-', 'y-']);
    }
    p.box(-hw + 0.02, hw - 0.02, base, h, -hd + 0.02, hd, 'rose', ['y-']);
    for (const s of [-1, 1]) p.box(s * hw * 0.55 - 0.16, s * hw * 0.55 + 0.16, h, h + 0.1, -hd + 0.04, -hd + 0.16, 'rugBlue', ['y-']);
  },

  ladder(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const zFoot = hd - 0.04, zTop = -hd + 0.02;
    const run = zFoot - zTop;
    const len = Math.hypot(run, h);
    const tilt = Math.atan2(run, h);
    for (const s of [-1, 1]) {
      p.prim(new THREE.BoxGeometry(0.05, len, 0.035), 'lightWood', s * (hw - 0.05), h / 2, (zFoot + zTop) / 2, (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(-tilt));
      p.cyl(0.035, 0.035, -0.012, 0.012, 8, 'navy', s * (hw - 0.05), zFoot, (/** @type {THREE.BufferGeometry} */ g) => { alongX(g); g.translate(0, 0.035, 0); });
      p.box(s * (hw - 0.05) - 0.02, s * (hw - 0.05) + 0.02, h - 0.06, h, zTop - 0.02, zTop + 0.03, 'gold');
    }
    for (let y = 0.3; y < h - 0.1; y += 0.3) {
      const z = zFoot + (zTop - zFoot) * (y / h);
      p.cyl(0.016, 0.016, -(hw - 0.06), hw - 0.06, 6, 'lightWood', 0, z, (/** @type {THREE.BufferGeometry} */ g) => { alongX(g); g.translate(0, y, 0); });
    }
  },

  // a wing chair: a fat seat, rolled arms, a high back with wings, stubby legs
  armchair(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h, look }) {
    const hw = w / 2, hd = d / 2;
    const fab = look === 'library' ? 'green' : 'parlour';
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.08) - 0.03, sx * (hw - 0.08) + 0.03, 0, 0.12, sz * (hd - 0.08) - 0.03, sz * (hd - 0.08) + 0.03, 'darkWood', ['y-', 'y+']);
    p.box(-hw + 0.03, hw - 0.03, 0.12, 0.4, -hd + 0.04, hd - 0.03, fab, ['y-']);
    p.box(-hw + 0.17, hw - 0.17, 0.4, 0.5, -hd + 0.2, hd - 0.02, fab, ['y-']);
    p.box(-hw + 0.07, hw - 0.07, 0.4, h, -hd + 0.02, -hd + 0.2, fab, ['y-']);
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? hw - 0.17 : -hw + 0.03;
      p.box(x0, x0 + 0.14, 0.4, 0.62, -hd + 0.04, hd - 0.03, fab, ['y-', 'y+']);
      p.cyl(0.075, 0.075, -hd + 0.04, hd - 0.03, 8, fab, x0 + 0.07, 0, (/** @type {THREE.BufferGeometry} */ g) => { alongZ(g); g.translate(0, 0.62, 0); });
      p.box(x0, x0 + 0.12, 0.62, h - 0.08, -hd + 0.02, -hd + 0.34, fab, ['y-']);
    }
    p.box(-0.15, 0.15, 0.5, 0.78, -hd + 0.2, -hd + 0.3, look === 'library' ? 'gold' : 'sky', ['y-']); // a scatter cushion against the back
  },

  // a writing desk: two pedestals of drawers with brass knobs, a green leather top, books and an inkwell
  desk(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, h - 0.04, h, -hd, hd, 'darkWood');
    p.box(-hw + 0.08, hw - 0.08, h, h + 0.004, -hd + 0.08, hd - 0.08, 'green', ['y-']);
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? hw - 0.42 : -hw + 0.02;
      p.box(x0, x0 + 0.4, 0, h - 0.04, -hd + 0.02, hd - 0.03, 'darkWood', ['y-', 'y+']);
      for (const [y0, y1] of [[0.06, 0.28], [0.31, 0.5], [0.53, 0.72]]) {
        p.box(x0 + 0.03, x0 + 0.37, y0, y1, hd - 0.03, hd - 0.015, 'lightWood', ['z-', 'y-']);
        p.box(x0 + 0.18, x0 + 0.22, (y0 + y1) / 2 - 0.015, (y0 + y1) / 2 + 0.015, hd - 0.015, hd, 'gold', ['z-']);
      }
    }
    p.box(-hw + 0.42, hw - 0.42, h - 0.14, h - 0.04, hd - 0.03, hd - 0.015, 'lightWood', ['z-', 'y-']);
    p.box(-hw + 0.42, hw - 0.42, 0.2, h - 0.14, -hd + 0.03, -hd + 0.05, 'darkWood', ['y-']);
    p.box(-hw + 0.15, -hw + 0.4, h + 0.004, h + 0.05, -hd + 0.12, -hd + 0.3, 'red', ['y-']);
    p.box(-hw + 0.17, -hw + 0.38, h + 0.05, h + 0.085, -hd + 0.13, -hd + 0.28, 'navy', ['y-']);
    p.cyl(0.035, 0.04, h + 0.004, h + 0.06, 8, 'navy', hw - 0.3, -hd + 0.2);
    p.cyl(0.05, 0.05, h + 0.004, h + 0.02, 8, 'gold', hw - 0.15, -hd + 0.18);
    p.cyl(0.012, 0.012, h + 0.02, h + 0.14, 6, 'white', hw - 0.15, -hd + 0.18);
  },

  // a library globe on a turned stand, a brass meridian round it
  globe(/** @type {Piece} */ p, /** @type {Fixture} */ { h }) {
    p.cyl(0.2, 0.22, 0, 0.04, 12, 'darkWood', 0, 0);
    p.cyl(0.03, 0.05, 0.04, 0.5, 8, 'darkWood', 0, 0);
    const y = h - 0.27;
    p.prim(new THREE.SphereGeometry(0.22, 12, 8), 'rugBlue', 0, y, 0, (/** @type {THREE.BufferGeometry} */ g) => g.rotateZ(0.4));
    p.prim(new THREE.TorusGeometry(0.25, 0.012, 4, 18, Math.PI), 'gold', 0, y, 0, (/** @type {THREE.BufferGeometry} */ g) => { g.rotateZ(-Math.PI / 2 + 0.4); });
  },

  // a fireplace on the wall: a cream surround, a dark wood mantel, a grate with logs, a hearth, things on the mantel
  // step 2: the mantel's top is 1.3 m, the knock-over perch's height (housemoves.js), and the
  // things on it stand up to the piece's h
  fireplace(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const sd = 0.36;
    const top = 1.3;
    const under = top - 0.06;
    p.box(-hw - 0.04, hw + 0.04, 0, 0.04, -hd, hd, 'stone', ['y-']);
    for (const s of [-1, 1]) p.box(s > 0 ? hw - 0.28 : -hw, s > 0 ? hw : -hw + 0.28, 0.04, under, -hd, -hd + sd, 'plaster', ['y-', 'y+']);
    p.box(-hw + 0.28, hw - 0.28, 0.84, under, -hd, -hd + sd - 0.02, 'plaster', ['y+']);
    p.box(-hw + 0.28, hw - 0.28, 0.04, 0.84, -hd, -hd + 0.05, 'navy', ['y-', 'x-', 'x+']);
    for (const s of [-1, 1]) p.box(s > 0 ? hw - 0.3 : -hw + 0.28, s > 0 ? hw - 0.28 : -hw + 0.3, 0.04, 0.84, -hd + 0.05, -hd + sd - 0.02, 'navy', ['y-', 'y+']);
    p.box(-hw - 0.05, hw + 0.05, under, top, -hd, -hd + sd + 0.08, 'darkWood');
    p.box(-0.32, 0.32, 0.14, 0.17, -hd + 0.08, -hd + 0.3, 'navy');
    for (const s of [-1, 1]) p.box(s * 0.3 - 0.02, s * 0.3 + 0.02, 0.04, 0.14, -hd + 0.26, -hd + 0.3, 'navy', ['y-']);
    p.box(-0.24, 0.24, 0.17, 0.2, -hd + 0.1, -hd + 0.26, 'red', ['y-']);
    p.cyl(0.055, 0.055, -0.25, 0.25, 7, 'darkWood', 0, -hd + 0.15, (/** @type {THREE.BufferGeometry} */ g) => { alongX(g); g.translate(0, 0.25, 0); });
    p.cyl(0.05, 0.05, -0.22, 0.22, 7, 'oak', 0.02, -hd + 0.23, (/** @type {THREE.BufferGeometry} */ g) => { g.rotateY(0.15); alongX(g); g.translate(0, 0.24, 0); });
    for (const [x, hgt, look] of /** @type {[number, number, string][]} */ ([[-0.14, 0.26, 'copper'], [0.0, 0.34, 'gold'], [0.15, 0.24, 'copper']])) p.prim(new THREE.CylinderGeometry(0, 0.07, hgt, 5), look, x, 0.2 + hgt / 2, -hd + 0.18);
    const mz = -hd + 0.18;
    p.box(-0.1, 0.1, top, top + 0.13, mz - 0.05, mz + 0.05, 'darkWood', ['y-']);
    p.prim(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 12), 'white', 0, top + 0.075, mz + 0.053, alongZ); // on the clock's front
    for (const s of [-1, 1]) {
      p.cyl(0.03, 0.02, top, top + 0.03, 8, 'gold', s * (hw - 0.25), mz);
      p.cyl(0.012, 0.015, top + 0.03, top + 0.07, 6, 'gold', s * (hw - 0.25), mz);
      p.cyl(0.013, 0.013, top + 0.07, h, 6, 'white', s * (hw - 0.25), mz);
    }
    p.cyl(0.035, 0.05, top, top + 0.12, 8, 'rose', -0.45, mz);
  },

  // an upright piano's case (step 2: its keyboard is the keys piece in front of it, a ledge
  // of its own): the case, the lid, the music desk, candle sconces, the pedals at its foot
  piano(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, 0, h - 0.03, -hd, hd, 'darkWood', ['y-']);
    p.box(-hw - 0.02, hw + 0.02, h - 0.03, h, -hd - 0.01, hd + 0.02, 'darkWood', ['y-']);
    p.box(-hw + 0.06, hw - 0.06, 0.86, 1.06, hd, hd + 0.03, 'darkWood', ['y-', 'z-']);
    p.box(-0.3, 0.3, 0.86, 0.98, hd + 0.03, hd + 0.05, 'darkWood', ['y-', 'z-']);
    for (const s of [-1, 1]) {
      p.cyl(0.03, 0.02, 1.0, 1.03, 8, 'gold', s * (hw - 0.14), hd + 0.06);
      p.cyl(0.012, 0.012, 1.03, 1.15, 6, 'white', s * (hw - 0.14), hd + 0.06);
      p.box(s * 0.06 - 0.025, s * 0.06 + 0.025, 0.03, 0.05, hd, hd + 0.1, 'gold', ['y-', 'z-']);
    }
  },

  // the piano's keyboard (step 2), in front of its case: the key bed on two legs, its
  // cheeks, the white keys and the black, their tops at the piece's height (she walks them)
  keys(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const k0 = -hw + KEY_INSET, k1 = hw - KEY_INSET;
    const bed = h - 0.03;
    p.box(-hw + 0.06, hw - 0.06, bed - 0.1, bed, -hd, hd - 0.02, 'darkWood', ['y+', 'z-']);
    for (const s of [-1, 1]) p.box(s > 0 ? hw - 0.06 : -hw, s > 0 ? hw : -hw + 0.06, bed - 0.12, h + 0.04, -hd, hd, 'darkWood', ['z-']);
    // the white and black keys are the eight keys she plays, each its own mesh (findParts)
    p.box(k0, k1, bed - 0.1, h, hd - 0.04, hd - 0.02, 'darkWood', ['y-', 'z-', 'x-', 'x+']);
    for (const s of [-1, 1]) p.box(s * (hw - 0.05) - 0.025, s * (hw - 0.05) + 0.025, 0, bed - 0.1, hd - 0.07, hd - 0.02, 'darkWood', ['y-', 'y+']);
  },

  // a small round side table: a turned pedestal on a foot, a teacup on its saucer
  sidetable(/** @type {Piece} */ p, /** @type {Fixture} */ { w, h }) {
    const r = w / 2;
    p.cyl(r, r, h - 0.03, h, 16, 'darkWood', 0, 0);
    p.cyl(0.035, 0.05, 0.05, h - 0.03, 8, 'darkWood', 0, 0);
    p.cyl(r * 0.6, r * 0.7, 0, 0.05, 12, 'darkWood', 0, 0);
    p.cyl(0.07, 0.07, h, h + 0.01, 10, 'white', 0.05, 0.03);
    p.cyl(0.04, 0.03, h + 0.01, h + 0.06, 8, 'white', 0.05, 0.03);
    p.cyl(0.03, 0.04, h, h + 0.13, 8, 'rose', -0.1, -0.06);
  },

  // a kitchen counter: cream cupboards with sage doors and brass knobs, a scrubbed oak top, a few things on it
  counter(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h, look }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.03, hw - 0.03, 0, 0.1, -hd, hd - 0.07, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.1, h - 0.04, -hd, hd - 0.03, 'white', ['y-', 'y+']);
    p.box(-hw, hw, h - 0.04, h, -hd, hd, 'oak', ['y-']);
    const n = Math.max(1, Math.round(w / 0.55));
    for (let i = 0; i < n; i++) {
      const x0 = -hw + (w * i) / n, x1 = -hw + (w * (i + 1)) / n;
      p.box(x0 + 0.035, x1 - 0.035, 0.16, h - 0.1, hd - 0.03, hd - 0.015, 'sage', ['z-', 'y-']);
      const kx = i % 2 ? x0 + 0.08 : x1 - 0.08;
      p.box(kx - 0.015, kx + 0.015, h - 0.22, h - 0.19, hd - 0.015, hd, 'gold', ['z-']);
    }
    if (look === 'a') {
      p.box(-hw + 0.2, -hw + 0.6, h, h + 0.26, -hd + 0.06, -hd + 0.34, 'tile', ['y-']);
      p.box(-hw + 0.2, -hw + 0.6, h + 0.26, h + 0.28, -hd + 0.06, -hd + 0.34, 'navy', ['y-']);
      for (const [x, look2] of /** @type {[number, string][]} */ ([[0.15, 'ochre'], [0.35, 'red'], [0.55, 'tile']])) {
        p.cyl(0.05, 0.05, h, h + 0.16, 8, look2, -hw + 0.75 + x, -hd + 0.12);
        p.cyl(0.054, 0.054, h + 0.16, h + 0.185, 8, 'white', -hw + 0.75 + x, -hd + 0.12);
      }
      p.box(hw - 0.75, hw - 0.3, h, h + 0.025, -0.05, 0.2, 'lightWood', ['y-']);
      p.box(hw - 0.7, hw - 0.42, h + 0.025, h + 0.12, -0.0, 0.15, 'tan', ['y-']);
    } else {
      p.cyl(0.16, 0.09, h, h + 0.13, 12, 'white', -hw + 0.45, 0);
      p.cyl(0.025, 0.025, -0.22, 0.22, 8, 'lightWood', 0.3, 0.05, (/** @type {THREE.BufferGeometry} */ g) => { g.rotateY(0.4); alongX(g); g.translate(0, h + 0.025, 0); });
      p.cyl(0.09, 0.07, h, h + 0.2, 10, 'copper', hw - 0.35, -hd + 0.15);
    }
  },

  // a black-leaded kitchen range: oven doors, hotplates, a brass rail, a copper kettle on the hob
  range(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.06) - 0.03, sx * (hw - 0.06) + 0.03, 0, 0.06, sz * (hd - 0.06) - 0.03, sz * (hd - 0.06) + 0.03, 'navy', ['y-', 'y+']);
    p.box(-hw, hw, 0.06, 0.84, -hd, hd - 0.03, 'navy', ['y-', 'y+']);
    p.box(-hw - 0.01, hw + 0.01, 0.84, 0.88, -hd, hd, 'stone', ['y-']);
    p.box(-hw, hw, 0.88, h, -hd, -hd + 0.05, 'navy', ['y-']);
    for (const s of [-1, 1]) {
      p.box(s > 0 ? 0.03 : -hw + 0.06, s > 0 ? hw - 0.06 : -0.03, 0.14, 0.62, hd - 0.03, hd - 0.01, 'navy', ['z-', 'y-']);
      p.box(s > 0 ? 0.12 : -hw + 0.15, s > 0 ? hw - 0.15 : -0.12, 0.5, 0.53, hd - 0.01, hd + 0.01, 'gold', ['z-']);
      p.cyl(0.13, 0.13, 0.88, 0.895, 14, 'navy', s * 0.28, 0.02);
    }
    p.cyl(0.014, 0.014, -hw + 0.04, hw - 0.04, 6, 'gold', 0, hd + 0.05, (/** @type {THREE.BufferGeometry} */ g) => { alongX(g); g.translate(0, 0.76, 0); });
    for (const s of [-1, 1]) p.box(s * (hw - 0.06) - 0.012, s * (hw - 0.06) + 0.012, 0.74, 0.78, hd - 0.03, hd + 0.05, 'gold');
    p.cyl(0.075, 0.1, 0.895, 1.05, 10, 'copper', -0.28, 0.02);
    p.cyl(0.03, 0.05, 1.05, 1.08, 8, 'copper', -0.28, 0.02);
    p.box(-0.21, -0.1, 0.94, 0.97, 0.0, 0.04, 'copper');
    // a white enamel kettle on the right ring
    p.cyl(0.1, 0.12, 0.895, 1.0, 12, 'white', 0.28, 0.02);
    p.cyl(0.04, 0.05, 1.0, 1.03, 8, 'white', 0.28, 0.02);
    p.box(0.37, 0.47, 0.96, 0.99, 0.0, 0.04, 'white'); // the spout
    p.box(0.2, 0.36, 1.03, 1.06, 0.0, 0.04, 'brown'); // the handle
  },

  // a white butler's sink on a cupboard, oak draining boards either side, brass taps
  sink(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const top = 0.92;
    p.box(-hw + 0.03, hw - 0.03, 0, 0.1, -hd, hd - 0.07, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.1, top - 0.32, -hd, hd - 0.03, 'white', ['y-', 'y+']);
    for (const s of [-1, 1]) p.box(s > 0 ? 0.01 : -hw + 0.035, s > 0 ? hw - 0.035 : -0.01, 0.15, top - 0.36, hd - 0.03, hd - 0.015, 'sage', ['z-', 'y-']);
    const bx = 0.32;
    p.box(-bx, bx, top - 0.32, top, -hd + 0.06, hd - 0.01, 'white', ['y-', 'y+']);
    p.box(-bx + 0.04, bx - 0.04, top - 0.24, top - 0.24, -hd + 0.1, hd - 0.05, 'tile', ['y-']);
    for (const [x0, x1, z0, z1] of [[-bx, bx, -hd + 0.06, -hd + 0.1], [-bx, bx, hd - 0.05, hd - 0.01], [-bx, -bx + 0.04, -hd + 0.1, hd - 0.05], [bx - 0.04, bx, -hd + 0.1, hd - 0.05]]) {
      p.box(x0, x1, top - 0.24, top, z0, z1, 'white', ['y-']);
    }
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? bx : -hw, x1 = s > 0 ? hw : -bx;
      p.box(x0, x1, top - 0.32, top - 0.04, -hd, hd - 0.03, 'white', ['y+', 'y-']);
      p.box(x0, x1, top - 0.04, top, -hd, hd, 'oak', ['y-']);
      p.cyl(0.015, 0.015, top, h - 0.02, 6, 'gold', s * 0.1, -hd + 0.035);
      p.box(s * 0.1 - 0.012, s * 0.1 + 0.012, h - 0.04, h - 0.02, -hd + 0.035, -hd + 0.12, 'gold');
      p.box(s * 0.1 - 0.025, s * 0.1 + 0.025, h - 0.02, h, -hd + 0.02, -hd + 0.05, 'white');
    }
  },

  // a plate dresser: a pine cupboard base, a rack of three shelves above with blue-and-white plates, jugs
  dresser(/** @type {Piece} */ p, /** @type {Fixture} */ f) {
    const { w, d, h } = f;
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.02, hw - 0.02, 0, 0.06, -hd + 0.02, hd - 0.04, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.06, 0.88, -hd, hd - 0.02, 'lightWood', ['y-', 'y+']);
    p.box(-hw - 0.02, hw + 0.02, 0.88, 0.92, -hd, hd + 0.01, 'lightWood', ['y-']);
    for (let i = 0; i < 3; i++) {
      const x0 = -hw + 0.04 + (i * (w - 0.08)) / 3, x1 = -hw + 0.04 + ((i + 1) * (w - 0.08)) / 3;
      p.box(x0 + 0.015, x1 - 0.015, 0.7, 0.84, hd - 0.02, hd - 0.005, 'pine', ['z-', 'y-']);
      p.box((x0 + x1) / 2 - 0.015, (x0 + x1) / 2 + 0.015, 0.76, 0.79, hd - 0.005, hd + 0.01, 'gold', ['z-']);
    }
    for (const s of [-1, 1]) {
      p.box(s > 0 ? 0.02 : -hw + 0.05, s > 0 ? hw - 0.05 : -0.02, 0.12, 0.65, hd - 0.02, hd - 0.005, 'pine', ['z-', 'y-']);
      p.box(s * 0.08 - 0.015, s * 0.08 + 0.015, 0.4, 0.44, hd - 0.005, hd + 0.01, 'gold', ['z-']);
    }
    const rd = 0.26;
    p.box(-hw + 0.03, hw - 0.03, 0.92, h - 0.08, -hd, -hd + 0.02, 'pine', ['y-', 'y+', 'x-', 'x+', 'z-']);
    for (const s of [-1, 1]) p.box(s > 0 ? hw - 0.03 : -hw, s > 0 ? hw : -hw + 0.03, 0.92, h - 0.08, -hd, -hd + rd, 'lightWood', ['y-', 'y+']);
    p.box(-hw - 0.03, hw + 0.03, h - 0.08, h, -hd, -hd + rd + 0.04, 'lightWood', ['y-']);
    const rows = [0.92, 1.3, 1.66];
    for (const y of rows.slice(1)) p.box(-hw + 0.03, hw - 0.03, y - 0.025, y, -hd + 0.02, -hd + rd, 'lightWood', ['x-', 'x+', 'z-']);
    rows.forEach((y, row) => {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const r = 0.1 + 0.025 * hash01(f.x + i, f.z + row, 81);
        const x = -hw + 0.03 + ((i + 0.5) * (w - 0.06)) / n;
        const look = (i + row) % 2 ? 'rugBlue' : 'white';
        p.cyl(r, r, -0.008, 0.008, 12, look, 0, 0, (/** @type {THREE.BufferGeometry} */ g) => { alongZ(g); g.rotateX(-0.22); g.translate(x, y + r + 0.01, -hd + 0.07); });
      }
      p.box(-hw + 0.03, hw - 0.03, y + 0.04, y + 0.06, -hd + 0.1, -hd + 0.12, 'lightWood', ['y-', 'z-']);
    });
    p.cyl(0.06, 0.08, 0.92, 1.1, 10, 'white', -hw + 0.3, 0.1);
    p.cyl(0.05, 0.065, 0.92, 1.06, 10, 'rugBlue', hw - 0.35, 0.12);
  },

  // a scrubbed pine kitchen table on four square legs, a teapot, cups and a loaf on it
  table(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, h - 0.04, h, -hd, hd, 'pine');
    p.box(-hw + 0.07, hw - 0.07, h - 0.14, h - 0.04, -hd + 0.07, hd - 0.07, 'lightWood', ['y-', 'y+']);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.1) - 0.035, sx * (hw - 0.1) + 0.035, 0, h - 0.04, sz * (hd - 0.1) - 0.035, sz * (hd - 0.1) + 0.035, 'lightWood', ['y-', 'y+']);
    p.cyl(0.09, 0.1, h, h + 0.13, 10, 'blue', 0.05, 0);
    p.cyl(0.04, 0.06, h + 0.13, h + 0.16, 8, 'white', 0.05, 0);
    p.box(0.13, 0.2, h + 0.05, h + 0.08, -0.012, 0.012, 'blue');
    for (const [x, z] of [[-0.35, -0.22], [0.4, 0.22]]) {
      p.cyl(0.06, 0.06, h, h + 0.008, 10, 'white', x, z);
      p.cyl(0.04, 0.032, h + 0.008, h + 0.07, 8, 'white', x, z);
    }
    p.prim(new THREE.SphereGeometry(0.1, 8, 5), 'tan', -0.45, h + 0.04, 0.12, (/** @type {THREE.BufferGeometry} */ g) => g.scale(1.5, 0.75, 1));
  },

  // a wooden kitchen chair (or, in the attic, an old rocking chair with a cushion)
  chair(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h, look }) {
    const hw = w / 2;
    const rocking = look === 'rocking';
    const sd = rocking ? 0.44 : d;
    const hd = sd / 2;
    const wood = rocking ? 'darkWood' : 'lightWood';
    const foot = rocking ? 0.06 : 0;
    const seat = 0.45;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.04) - 0.02, sx * (hw - 0.04) + 0.02, foot, seat, sz * (hd - 0.04) - 0.02, sz * (hd - 0.04) + 0.02, wood, ['y-', 'y+']);
    p.box(-hw, hw, seat, seat + 0.04, -hd, hd, wood);
    for (const s of [-1, 1]) p.box(s * (hw - 0.04) - 0.022, s * (hw - 0.04) + 0.022, seat + 0.04, h, -hd + 0.02, -hd + 0.06, wood, ['y-']);
    p.box(-hw + 0.02, hw - 0.02, h - 0.1, h - 0.03, -hd + 0.025, -hd + 0.055, wood);
    p.box(-hw + 0.06, hw - 0.06, seat + 0.2, seat + 0.25, -hd + 0.03, -hd + 0.05, wood);
    if (rocking) {
      const rd = d / 2;
      for (const s of [-1, 1]) {
        const x = s * (hw - 0.04);
        p.box(x - 0.02, x + 0.02, 0, 0.06, -hd, hd, wood, ['y-']);
        for (const e of [-1, 1]) {
          const len = rd - hd + 0.04;
          p.prim(new THREE.BoxGeometry(0.04, 0.05, len), wood, x, 0.05, e * (hd + len / 2 - 0.03), (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(e * 0.3));
        }
      }
      p.box(-hw + 0.04, hw - 0.04, seat + 0.04, seat + 0.09, -hd + 0.06, hd - 0.02, 'rugRed', ['y-']);
    }
  },

  // a big old bed: a panelled headboard with tall posts, a footboard, the mattress, a red coverlet, two pillows
  bed(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    for (const s of [-1, 1]) {
      p.box(s > 0 ? hw - 0.07 : -hw, s > 0 ? hw : -hw + 0.07, 0, h, -hd, -hd + 0.07, 'darkWood', ['y-']);
      p.box(s > 0 ? hw - 0.07 : -hw, s > 0 ? hw : -hw + 0.07, 0, 0.72, hd - 0.07, hd, 'darkWood', ['y-']);
      p.box(s > 0 ? hw - 0.06 : -hw + 0.03, s > 0 ? hw - 0.03 : -hw + 0.06, 0.2, 0.32, -hd + 0.07, hd - 0.07, 'darkWood', ['y-']);
    }
    p.box(-hw + 0.07, hw - 0.07, 0.32, h - 0.1, -hd + 0.015, -hd + 0.055, 'darkWood', ['y-']);
    p.box(-hw + 0.07, hw - 0.07, h - 0.1, h - 0.04, -hd, -hd + 0.07, 'darkWood', ['y-']);
    p.box(-hw + 0.07, hw - 0.07, 0.3, 0.64, hd - 0.055, hd - 0.015, 'darkWood', ['y-']);
    p.box(-hw + 0.06, hw - 0.06, 0.3, 0.5, -hd + 0.07, hd - 0.07, 'white', ['y-']);
    p.box(-hw + 0.03, hw - 0.03, 0.36, 0.56, -hd + 0.62, hd - 0.06, 'rugRed', ['y-', 'z+']);
    p.box(-hw + 0.04, hw - 0.04, 0.5, 0.575, -hd + 0.52, -hd + 0.66, 'white', ['y-']);
    for (const s of [-1, 1]) p.box(s > 0 ? 0.03 : -hw + 0.12, s > 0 ? hw - 0.12 : -0.03, 0.5, 0.64, -hd + 0.1, -hd + 0.45, 'white', ['y-']);
  },

  // a little bedside cupboard: a drawer, a door, a candlestick and a book on top
  bedside(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, 0.04, h - 0.03, -hd, hd - 0.02, 'darkWood', ['y-', 'y+']);
    p.box(-hw - 0.01, hw + 0.01, h - 0.03, h, -hd, hd, 'darkWood', ['y-']);
    p.box(-hw + 0.03, hw - 0.03, h - 0.16, h - 0.06, hd - 0.02, hd - 0.005, 'lightWood', ['z-', 'y-']);
    p.box(-hw + 0.03, hw - 0.03, 0.08, h - 0.19, hd - 0.02, hd - 0.005, 'lightWood', ['z-', 'y-']);
    p.box(-0.015, 0.015, h - 0.125, h - 0.095, hd - 0.005, hd + 0.01, 'gold', ['z-']);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.04) - 0.02, sx * (hw - 0.04) + 0.02, 0, 0.04, sz * (hd - 0.04) - 0.02, sz * (hd - 0.04) + 0.02, 'darkWood', ['y-', 'y+']);
    p.cyl(0.045, 0.035, h, h + 0.02, 8, 'gold', -0.08, -0.05);
    p.cyl(0.012, 0.012, h + 0.02, h + 0.13, 6, 'white', -0.08, -0.05);
    p.box(0.0, 0.16, h, h + 0.035, -0.05, 0.14, 'navy', ['y-']);
    p.box(0.01, 0.15, h + 0.035, h + 0.065, -0.04, 0.12, 'ochre', ['y-']);
  },

  // a tall wardrobe: two panelled doors, a drawer under them, a cornice, bun feet
  wardrobe(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.03, hw - 0.03, 0, 0.1, -hd + 0.03, hd - 0.05, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.1, h - 0.1, -hd, hd - 0.02, 'darkWood', ['y-', 'y+']);
    p.box(-hw - 0.03, hw + 0.03, h - 0.1, h, -hd, hd + 0.02, 'darkWood', ['y-']);
    p.box(-hw + 0.04, hw - 0.04, 0.14, 0.34, hd - 0.02, hd - 0.005, 'lightWood', ['z-', 'y-']);
    for (const s of [-1, 1]) {
      p.box(s * 0.18 - 0.015, s * 0.18 + 0.015, 0.22, 0.26, hd - 0.005, hd + 0.01, 'gold', ['z-']);
      const x0 = s > 0 ? 0.01 : -hw + 0.04, x1 = s > 0 ? hw - 0.04 : -0.01;
      p.box(x0, x1, 0.38, h - 0.16, hd - 0.02, hd - 0.008, 'darkWood', ['z-', 'y-']);
      for (const [y0, y1] of [[0.48, 1.08], [1.18, h - 0.26]]) p.box(x0 + 0.07, x1 - 0.07, y0, y1, hd - 0.008, hd - 0.002, 'lightWood', ['z-', 'y-', 'x-', 'x+', 'y+']);
      p.box(s * 0.04 - 0.012, s * 0.04 + 0.012, 1.05, 1.12, hd - 0.008, hd + 0.008, 'gold', ['z-']);
    }
  },

  // a chest of drawers: four drawers with brass knobs, a jug and basin and a little mirror on top
  drawers(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const top = 0.82;
    p.box(-hw + 0.02, hw - 0.02, 0, 0.08, -hd + 0.02, hd - 0.04, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.08, top - 0.03, -hd, hd - 0.02, 'darkWood', ['y-', 'y+']);
    p.box(-hw - 0.015, hw + 0.015, top - 0.03, top, -hd, hd + 0.01, 'darkWood', ['y-']);
    const rows = [[0.1, 0.28], [0.3, 0.47], [0.49, 0.64]];
    for (const [y0, y1] of rows) {
      p.box(-hw + 0.03, hw - 0.03, y0, y1, hd - 0.02, hd - 0.005, 'lightWood', ['z-', 'y-']);
      for (const s of [-1, 1]) p.box(s * hw * 0.5 - 0.015, s * hw * 0.5 + 0.015, (y0 + y1) / 2 - 0.015, (y0 + y1) / 2 + 0.015, hd - 0.005, hd + 0.01, 'gold', ['z-']);
    }
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? 0.01 : -hw + 0.03, x1 = s > 0 ? hw - 0.03 : -0.01;
      p.box(x0, x1, 0.66, top - 0.05, hd - 0.02, hd - 0.005, 'lightWood', ['z-', 'y-']);
      p.box((x0 + x1) / 2 - 0.015, (x0 + x1) / 2 + 0.015, 0.7, 0.73, hd - 0.005, hd + 0.01, 'gold', ['z-']);
    }
    p.cyl(0.18, 0.12, top, top + 0.07, 12, 'white', -0.15, 0.02);
    p.cyl(0.05, 0.07, top + 0.02, h - 0.02, 10, 'white', -0.15, 0.02);
    p.box(0.12, 0.42, top, top + 0.04, -hd + 0.03, -hd + 0.1, 'darkWood');
    p.box(0.14, 0.4, top + 0.04, h, -hd + 0.05, -hd + 0.08, 'sky');
  },

  // a tall pantry cupboard (step 2): a plinth, two panelled doors with brass knobs, a cornice
  pantry(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw + 0.03, hw - 0.03, 0, 0.1, -hd + 0.03, hd - 0.05, 'darkWood', ['y-', 'y+']);
    p.box(-hw, hw, 0.1, h - 0.1, -hd, hd - 0.02, 'pine', ['y-', 'y+']);
    p.box(-hw - 0.03, hw + 0.03, h - 0.1, h, -hd, hd + 0.02, 'lightWood', ['y-']);
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? 0.01 : -hw + 0.04, x1 = s > 0 ? hw - 0.04 : -0.01;
      p.box(x0, x1, 0.16, h - 0.16, hd - 0.02, hd - 0.008, 'lightWood', ['z-', 'y-']);
      for (const [y0, y1] of [[0.26, 0.86], [0.98, h - 0.26]]) p.box(x0 + 0.06, x1 - 0.06, y0, y1, hd - 0.008, hd - 0.002, 'pine', ['z-', 'y-', 'x-', 'x+', 'y+']);
      p.box(s * 0.05 - 0.012, s * 0.05 + 0.012, 0.9, 0.96, hd - 0.008, hd + 0.008, 'gold', ['z-']);
    }
  },

  // two flour sacks slumped against the wall (step 2), their necks tied with string
  sacks(/** @type {Piece} */ p, /** @type {Fixture} */ f) {
    const { w, d, h } = f;
    const r = Math.min(d / 2 - 0.02, w / 4);
    for (const [i, x, hh] of [[0, -w / 4, h], [1, w / 4, h * 0.85]]) {
      p.prim(new THREE.SphereGeometry(r, 9, 7), i ? 'tan' : 'white', x, hh * 0.42, 0, (/** @type {THREE.BufferGeometry} */ g) => g.scale(1, (hh * 0.84) / (2 * r), 0.9));
      p.cyl(r * 0.35, r * 0.5, hh * 0.78, hh, 7, i ? 'tan' : 'white', x, -0.02);
      p.cyl(r * 0.38, r * 0.38, hh * 0.84, hh * 0.88, 7, 'brown', x, -0.02);
    }
  },

  // an old painted toy box (step 2): a lid with a lip, iron corners, a name plate
  toybox(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    p.box(-hw, hw, 0.02, h - 0.07, -hd, hd, 'rose', ['y-', 'y+']);
    p.box(-hw + 0.02, hw - 0.02, h - TOYBOX_IN - 0.01, h - TOYBOX_IN, -hd + 0.02, hd - 0.02, 'brown', ['y-', 'x-', 'x+', 'z-', 'z+']); // inside, under the lid (findParts)
    for (const sx of [-1, 1]) p.box(sx * hw - (sx > 0 ? 0.04 : 0), sx * hw + (sx < 0 ? 0.04 : 0), 0.02, h - 0.07, hd, hd + 0.008, 'navy', ['z-', 'y-']);
    p.box(-0.12, 0.12, h * 0.45, h * 0.62, hd, hd + 0.008, 'white', ['z-']);
    p.box(-0.03, 0.03, h - 0.12, h - 0.07, hd, hd + 0.012, 'gold', ['z-']);
  },

  // stacked boxes, no higher than the piece: two on the floor, two on top, a hatbox, tape on the lids
  boxes(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const h1 = h * 0.42, h2 = h * 0.32;
    const a = [-hw, -hw + w * 0.55, -hd, hd - d * 0.1];
    p.box(a[0], a[1], 0, h1, a[2], a[3], 'ochre', ['y-']);
    p.box(a[0] + 0.04, a[1] - 0.04, h1, h1 + 0.002, (a[2] + a[3]) / 2 - 0.03, (a[2] + a[3]) / 2 + 0.03, 'white', ['y-']);
    p.box(-hw + w * 0.58, hw, 0, h1 * 0.85, -hd + d * 0.05, hd, 'lightWood', ['y-']);
    const c = [-hw + w * 0.05, -hw + w * 0.5, -hd + d * 0.08, hd - d * 0.2];
    p.box(c[0], c[1], h1, h1 + h2, c[2], c[3], 'ochre', ['y-']);
    p.box(c[0] + 0.03, c[1] - 0.03, h1 + h2, h1 + h2 + 0.002, (c[2] + c[3]) / 2 - 0.03, (c[2] + c[3]) / 2 + 0.03, 'white', ['y-']);
    p.box(-hw + w * 0.1, -hw + w * 0.42, h1 + h2, h, -hd + d * 0.15, hd - d * 0.35, 'tan', ['y-']);
    const r = Math.min(0.18, (w * 0.42) / 2 - 0.02, d / 2 - 0.05);
    p.cyl(r, r, h1 * 0.85, h1 * 0.85 + 0.2, 12, 'parlour', hw - w * 0.21, 0);
  },

  // an old domed trunk: dark wood with pale straps, a brass lock, iron handles
  trunk(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const body = h - hd * 0.6;
    p.box(-hw, hw, 0.02, body, -hd, hd, 'darkWood', ['y-', 'y+']);
    p.prim(new THREE.CylinderGeometry(hd, hd, w, 10, 1, false, 0, Math.PI), 'darkWood', 0, body, 0, (/** @type {THREE.BufferGeometry} */ g) => { g.rotateZ(Math.PI / 2); g.scale(1, (h - body) / hd, 1); });
    for (const s of [-1, 1]) {
      p.box(s * hw * 0.55 - 0.035, s * hw * 0.55 + 0.035, 0.02, body, -hd - 0.006, hd + 0.006, 'tan', ['y-', 'y+']);
      p.box(s * hw - (s > 0 ? 0 : 0.02), s * hw + (s > 0 ? 0.02 : 0), body * 0.55, body * 0.7, -0.1, 0.1, 'navy');
    }
    p.box(-0.05, 0.05, body - 0.12, body + 0.02, hd, hd + 0.015, 'gold', ['z-']);
  },

  // three oak barrels, iron hoops round them, a brass tap in the middle one
  barrels(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2;
    const r = Math.min(d / 2 - 0.03, w / 6 - 0.02);
    const prof = [[0, 0], [r * 0.86, 0], [r * 0.97, h * 0.22], [r, h * 0.5], [r * 0.97, h * 0.78], [r * 0.86, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y));
    for (let i = 0; i < 3; i++) {
      const x = -hw + r + 0.03 + (i * (w - 2 * r - 0.06)) / 2;
      p.prim(new THREE.LatheGeometry(prof, 10), 'oak', x, 0, 0, (/** @type {THREE.BufferGeometry} */ g) => g.rotateY(i * 0.7));
      for (const y of [0.16, 0.84]) {
        const rr = r * 0.95 + 0.006; // just proud of the staves
        p.prim(new THREE.CylinderGeometry(rr, rr, 0.04, 10, 1, true), 'navy', x, h * y, 0);
      }
    }
    p.box(-0.02, 0.02, h * 0.3, h * 0.36, r - 0.01, r + 0.06, 'gold');
  },

  // pine crates: two on the floor, one on top, battens on their fronts
  crates(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const boxes = /** @type {[number, number, number, number, number, number, string][]} */ ([
      [-hw, -hw + w * 0.5, 0, h * 0.5, -hd, hd - d * 0.1, 'pine'],
      [-hw + w * 0.53, hw, 0, h * 0.45, -hd + d * 0.08, hd, 'pine'],
      [-hw + w * 0.08, -hw + w * 0.62, h * 0.5, h, -hd + d * 0.05, hd - d * 0.25, 'lightWood'],
    ]);
    for (const [x0, x1, y0, y1, z0, z1, look] of boxes) {
      p.box(x0, x1, y0, y1, z0, z1, look, ['y-']);
      for (const x of [x0 + 0.03, x1 - 0.07]) p.box(x, x + 0.04, y0, y1, z1, z1 + 0.012, 'darkWood', ['y-', 'z-']);
      p.box(x0 + 0.07, x1 - 0.07, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, z1, z1 + 0.012, 'darkWood', ['y-', 'z-']);
    }
  },

  // rough pine shelving with jars of jam, honey and pickles, some with lids
  jarshelf(/** @type {Piece} */ p, /** @type {Fixture} */ f) {
    const { w, d, h } = f;
    const hw = w / 2, hd = d / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(sx * (hw - 0.03) - 0.025, sx * (hw - 0.03) + 0.025, 0, h, sz * (hd - 0.03) - 0.025, sz * (hd - 0.03) + 0.025, 'darkWood', ['y-']);
    const ys = [0.08, 0.54, 1.0, 1.46, h - 0.03];
    for (const y of ys) p.box(-hw, hw, y, y + 0.03, -hd + 0.01, hd - 0.01, 'pine');
    ys.slice(0, 4).forEach((y, row) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const r = 0.055 + 0.03 * hash01(f.x + i, f.z + row, 91);
        const jh = 0.12 + 0.1 * hash01(f.x - i, f.z + row, 92);
        const x = -hw + 0.12 + ((i + 0.5) * (w - 0.24)) / n + 0.03 * (hash01(i, row, 93) - 0.5);
        const z = 0.04 * (hash01(i, row, 94) - 0.5);
        const y0 = y + 0.03;
        p.cyl(r, r, y0, y0 + jh, 8, pick(JAR_LOOKS, f, i + row * n, 95), x, z);
        if ((i + row) % 2 === 0) p.cyl(r + 0.006, r + 0.006, y0 + jh, y0 + jh + 0.025, 8, hash01(i, row, 96) < 0.5 ? 'red' : 'white', x, z);
      }
    });
  },
};

// The walked-over pieces: a rug or runner (a thin slab of its rug cell), a cobweb.
const FLAT_BUILDERS = {
  rug(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h, look }) {
    const hw = w / 2, hd = d / 2;
    kitFace(p.kit, 'y', h, 1, rect(-hw, hw, -hd, hd), C[look ?? 'rugRed']);
    const brown = swUV('brown');
    swFace(p.kit, 'z', hd, 1, rect(-hw, hw, 0, h), brown);
    swFace(p.kit, 'z', -hd, -1, rect(-hw, hw, 0, h), brown);
    swFace(p.kit, 'x', hw, 1, rect(-hd, hd, 0, h), brown);
    swFace(p.kit, 'x', -hw, -1, rect(-hd, hd, 0, h), brown);
  },
  runner(/** @type {Piece} */ p, /** @type {Fixture} */ f) { FLAT_BUILDERS.rug(p, { ...f, look: f.look ?? 'rugBlue' }); },
  // an old round cushion on the hearth (step 2) with a cat-shaped dent in it: a curled
  // body, a head and a tail pressed in, as if someone else naps here too
  cushion(/** @type {Piece} */ p, /** @type {Fixture} */ { w, h, look }) {
    const r = w / 2;
    p.cyl(r, r * 0.94, 0, h, 16, look ?? 'sky', 0, 0);
    p.cyl(r * 0.97, r * 0.97, h * 0.45, h * 0.6, 16, 'gold', 0, 0);
    const dent = (/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ z) => p.cyl(1, 1, h, h + 0.003, 12, 'blue', x, z, (/** @type {THREE.BufferGeometry} */ g) => g.scale(rx, 1, rz));
    dent(0.17, 0.12, 0.02, 0.02);
    dent(0.07, 0.065, -0.17, -0.1);
    dent(0.1, 0.035, 0.12, -0.15);
  },
  // an old pile of books left on the floor: three, each a little turned
  books(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d }) {
    /** @type {[string, number][]} */ ([['red', 0], ['green', 0.07], ['ochre', 0.12]]).forEach(([look, y], i) => {
      const hw = w * (0.5 - 0.08 * i) / 2, hd = d * (0.5 - 0.04 * i) / 2;
      p.prim(new THREE.BoxGeometry(hw * 2, i === 2 ? 0.04 : 0.065, hd * 2), look, 0.02 * i, y + (i === 2 ? 0.02 : 0.033), 0.015 * i, (/** @type {THREE.BufferGeometry} */ g) => g.rotateY(0.35 * i - 0.2));
    });
  },
  // a web across a floor corner: from the corner seam (h up) to its two walls, five
  // radials and three rings of thin strands, both faces (no back-face material)
  cobweb(/** @type {Piece} */ p, /** @type {Fixture} */ { w, d, h }) {
    const hw = w / 2, hd = d / 2;
    const P = new THREE.Vector3(-hw, h, -hd);
    const A = new THREE.Vector3(hw, 0.03, -hd);
    const B = new THREE.Vector3(-hw, 0.03, hd);
    const n = new THREE.Vector3().subVectors(A, P).cross(new THREE.Vector3().subVectors(B, P)).normalize();
    const uv = swUV('white');
    const strand = (/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, wide = 0.011) => {
      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      const side = new THREE.Vector3().crossVectors(dir, n).multiplyScalar(wide / 2);
      const pts = [a.clone().sub(side), b.clone().sub(side), b.clone().add(side), a.clone().add(side)].map((v) => [v.x, v.y, v.z]);
      p.kit.fan(pts, pts.map(() => uv), [n.x, n.y, n.z]);
      p.kit.fan(pts, pts.map(() => uv), [-n.x, -n.y, -n.z]);
    };
    const ends = [0, 1, 2, 3, 4].map((k) => new THREE.Vector3().lerpVectors(A, B, k / 4));
    for (const q of ends) strand(P, q);
    for (const t of [0.4, 0.66, 0.9]) {
      const ring = ends.map((q) => new THREE.Vector3().lerpVectors(P, q, t));
      for (let k = 0; k + 1 < ring.length; k++) strand(ring[k], ring[k + 1], 0.008);
    }
  },
};

// A piece's geometry in its own frame (the middle of its footprint on the floor, front +z).
export function furnitureGeometry(/** @type {Fixture} */ f) {
  const make = /** @type {Record<string, Function | undefined>} */ (BUILDERS)[f.kind] ?? /** @type {Record<string, Function | undefined>} */ (FLAT_BUILDERS)[f.kind] ?? ST.wing?.builders[f.kind] ?? ST.wing?.flatBuilders[f.kind];
  if (!make) throw new Error(`no builder for furniture kind ${f.kind}`);
  const p = new Piece();
  make(p, f);
  return p.geometry();
}

// A solid piece as a mesh in its own frame (house.js stands it and turns it). It casts:
// it joins its room's merged mesh, or is a tall piece's own group.
export function furnitureMesh(/** @type {Fixture} */ f, /** @type {THREE.Material} */ material) {
  return kitMeshFrom(furnitureGeometry(f), material, `houseFurniture:${f.id}`, { cast: !f.nocast }); // a low ring or box she crawls through (`nocast`) throws no shadow
}

// The walked-over pieces of a room (its rugs, its runner, its cobwebs) as one mesh in
// world space, standing on floor y. noCast and noMerge, so the prop merge keeps them
// their own mesh and the walk's caster sweep never makes them cast.
export function flatsMesh(/** @type {Fixture[]} */ list, /** @type {number} */ y, /** @type {THREE.Material} */ material, /** @type {string} */ name) {
  const geos = list.map((/** @type {Fixture} */ f) => {
    const g = furnitureGeometry(f);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(f.rotY).setPosition(f.x, y, f.z));
    return g;
  });
  const m = kitMeshFrom(geos.length === 1 ? geos[0] : mergeGeometries(geos), material, name, { cast: false });
  m.userData.noMerge = true;
  m.userData.houseFlat = true;
  return m;
}
