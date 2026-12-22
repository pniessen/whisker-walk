// Tidepool Cove: the sea's edge as one sees it (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). One see-through mesh, coloured per point with its own alpha, drawn in
// this order: soft ripple bands in the wet sand (a shaded trough and a lit crest, fading out at both ends), the wet dark band and its sheen above the water, then the water itself:
// a thin broken foam line on the curving edge (tidepoolcovetide.js seaEdge), clear shallows with the sand and stones showing through, deepening to blue-green and to the open sea
// (water.js's sea, which starts further out, under the deep end of this). The swash comes and goes: a time uniform moves the edge's rows up the beach and back, in a wave that runs
// along the shore. Reduced motion: it stands still. No random number: hash01 of each place.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import { hash01 } from './hashmath.js';
import { seaEdge, SEA_X } from './tidepoolcovetide.js';
import { litMaterial } from '../render/materials.js';

/** How far out (m past the drawn edge) the shallows reach full cover; water.js's sea starts under it. */
export const SHALLOWS_OUT = 12;
const STEP = 0.75; // m between columns along the shore
const Y_SAND = 0.016, Y_WATER = 0.05; // the wet band lies on the sand, under the pools' water (0.04); the sea's surface is the record's
// the rows, by distance from the drawn edge (negative: up the beach): [offset, colour, alpha, swash (how much of the coming-and-going it takes), y]
const ROWS = /** @type {const} */ ([
  [-2.6, 0x7d6a4c, 0, 0, Y_SAND], [-1.1, 0x6f5d42, 0.2, 0.15, Y_SAND], [-0.3, 0x5f5039, 0.32, 0.8, Y_SAND], // the wet band, darkest by the water
  [-0.14, 0xeef2ec, 0, 1, Y_WATER], [0, 0xf6f8f2, 0.9, 1, Y_WATER], [0.14, 0xdfeee8, 0.5, 1, Y_WATER], // the foam line
  [0.4, 0xa6d0c6, 0.1, 0.9, Y_WATER], [1.2, 0x7fbab2, 0.16, 0.4, Y_WATER], [1.9, 0xd8ece6, 0.22, 0.25, Y_WATER], [2.3, 0x62a6a2, 0.26, 0.1, Y_WATER], // clear shallows, a faint second line of foam
  [4.2, 0x3f8d93, 0.5, 0, Y_WATER], [6.8, 0x2f7584, 0.76, 0, Y_WATER], [9.4, 0x245f73, 0.93, 0, Y_WATER], [SHALLOWS_OUT, 0x1f5568, 1, 0, Y_WATER], // deepening to blue-green
]);
const RIPPLE_DARK = 0x6a5a40, RIPPLE_LIGHT = 0xeadcb6;

/** @param {number[]} pos @param {number[]} col @param {number[]} wav @param {number} x @param {number} y @param {number} z @param {THREE.Color} c @param {number} a @param {number} w */
function vert(pos, col, wav, x, y, z, c, a, w) { pos.push(x, y, z); col.push(c.r, c.g, c.b, a); wav.push(w); }

/** Soft ripple bands in the wet sand from 6 m above the drawn edge to 4 m under the water, across the cove, off paths, pools and stones: each a trough and a crest, fading out at both ends. */
function ripples(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ wav, /** @type {number[]} */ idx, /** @type {number} */ shore) {
  const dark = new THREE.Color(RIPPLE_DARK), light = new THREE.Color(RIPPLE_LIGHT), B = P.TIDEPOOLCOVE_BOUNDS;
  for (let row = 0, z0 = Math.max(-11, shore - 5.5); z0 < Math.min(B.maxZ, shore + 4.5); row++, z0 += 0.62 + hash01(row, 3, 940) * 0.2) {
    for (let x = B.minX + 2 + hash01(row, 1, 941) * 2; x < B.maxX - 2;) {
      const len = 2 + hash01(x, z0, 942) * 2.6, salt = hash01(x, z0, 943) * 6, strength = 0.55 + 0.45 * hash01(x, z0, 944);
      const at = (/** @type {number} */ t) => { const xx = x + t * len; return [xx, z0 + (seaEdge(xx, shore) - shore) * 0.6 + Math.sin(t * 2.6 + salt) * 0.16]; }; // they follow the edge's curve, softly
      const clear = [0, 0.5, 1].every((t) => { const [px, pz] = at(t); return P.scatterGap(px, pz) > 0.35; });
      if (clear && hash01(x, z0, 945) < 0.82) {
        const base = pos.length / 3, N = 4; // 4 points along, 4 lines across: 18 triangles a ripple
        for (let s = 0; s < N; s++) {
          const t = s / (N - 1), [px, pz] = at(t), fade = Math.sin(Math.PI * t) * strength;
          vert(pos, col, wav, px, Y_SAND - 0.004, pz - 0.13, dark, 0, 0);
          vert(pos, col, wav, px, Y_SAND - 0.004, pz, dark, 0.2 * fade, 0); // the trough's shade, on the side away from the sun
          vert(pos, col, wav, px, Y_SAND - 0.004, pz + 0.1, light, 0.16 * fade, 0); // the crest catching it
          vert(pos, col, wav, px, Y_SAND - 0.004, pz + 0.26, light, 0, 0);
        }
        for (let s = 0; s < N - 1; s++) for (let l = 0; l < 3; l++) { const a = base + s * 4 + l, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      }
      x += len + 0.4 + hash01(x, z0, 946) * 1.4;
    }
  }
}

/**
 * Draws the shore into `scene` for today's sea edge `shore` and returns the swash's clock: `update(dt)` (water.js's handles' shape; the world chains it to the sea's).
 * @param {THREE.Object3D} scene @param {number} shore @param {{ reducedMotion?: boolean }} [opts]
 */
export function drawShore(scene, shore, opts = {}) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), wav = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  ripples(pos, col, wav, idx, shore);
  const c = new THREE.Color(), x0 = SEA_X.minX - 1.5, cols = Math.round((SEA_X.maxX - SEA_X.minX + 3) / STEP) + 1, base = pos.length / 3;
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * STEP, e = seaEdge(x, shore), broken = 0.55 + 0.45 * Math.sin(x * 1.3 + Math.sin(x * 0.37) * 3) * hash01(i, 7, 950); // the foam line thins and breaks along the shore
    for (const [d, hex, a, w, y] of ROWS) vert(pos, col, wav, x + (hash01(i, d, 951) - 0.5) * 0.12 * w, y, e + d, c.setHex(hex), d >= -0.14 && d <= 0.14 || d === 1.9 ? a * broken : a, w);
  }
  const R = ROWS.length;
  for (let i = 0; i < cols - 1; i++) for (let r = 0; r < R - 1; r++) { const a = base + i * R + r, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('aSwash', new THREE.Float32BufferAttribute(wav, 1));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(idx);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.32, transparent: true, depthWrite: false });
  const time = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSwashTime = time;
    shader.vertexShader = 'attribute float aSwash;\nuniform float uSwashTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float swell = sin(uSwashTime * 0.55 + transformed.x * 0.11) * 0.5 + 0.5;\n  transformed.z -= aSwash * (swell * swell * 0.9 - 0.15);');
  };
  mat.customProgramCacheKey = () => 'tidepoolcove-shore';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'tidepoolcove:shore';
  mesh.renderOrder = 1; // over the paths' soft trail
  mesh.userData.noCast = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
  const still = !!opts.reducedMotion;
  return {
    mesh,
    update(/** @type {number} */ dt) { if (!still) time.value += dt; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
