// Star Observatory, stage b: the drawn pieces of the place (the dome and its slit, the lamp stones, the gate, the keeper's hut, the chart table, the pond's bench, the hedge and the hill trees).
// Fills ST.b when it loads (starobservatorystages.js); starobservatory.js calls draw(scene) inside its own withLocalUuids. Every position is starobservatoryplan.js's; nothing here is random.
import * as THREE from 'three';
import { ST } from './starobservatorystages.js';
import * as P from './starobservatoryplan.js';
import { createKit, place } from './starobservatorykit.js';
import { createStarobservatoryLife } from './starobservatorylife.js';
import { buildNightSky } from './starobservatorynight.js';

const L = P.LOOK;
const BRASS = 0xd9b25f, STONE_TOP = 0xb8b0d0, WOOD_DARK = 0x7a5a3a, ROOF = 0x6a5a8a, HEDGE = [0x4d8089, 0x58909a], LEAF = [0x4d8089, 0x5f93a0], BARK = 0x7a6272, CHART = 0x2f3f86;
const BASE = 0.05; // the dome stands on the hill (no plinth: the spiral's last stone is at its foot)

/** @typedef {ReturnType<typeof createKit>} Kit */

function drawDome(/** @type {Kit} */ kit) {
  const { x, z, r, h } = P.DOME, sy = h / r;
  kit.add('dome', place(new THREE.SphereGeometry(r, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), x, BASE, z, { sy }), L.dome);
  // the slit: a strip of the dome's skin, 2 m wide, from near the top down the south face (dark blue, the one dark shape; its own colour, whatever the light)
  const half = P.DOME.slit / 2 / r;
  kit.add('slit', place(new THREE.SphereGeometry(r + 0.04, 3, 10, Math.PI / 2 - half, half * 2, 0.04, 1.0), x, BASE, z, { sy }), L.slit, { glow: true });
  kit.add('brass', place(new THREE.TorusGeometry(r - 0.05, 0.17, 6, 48), x, BASE + 0.9, z, { pitch: Math.PI / 2 }), BRASS); // the brass ring that turns
  kit.add('wood', place(new THREE.BoxGeometry(1.8, 1.9, 0.06), x, BASE + 0.95, z + r - 0.04), WOOD_DARK); // the door, facing south: a thin slab on the skin (a thicker one stood in the cat's way, outside the wall's collider)
}

function drawStones(/** @type {Kit} */ kit) {
  for (const s of P.LAMP_STONES) {
    kit.add('stone', place(new THREE.CylinderGeometry(0.5, 0.56, 0.14, 14), s.x, 0.07, s.z), L.stone, { noCast: true });
    kit.add('stonetop', place(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10), s.x, 0.15, s.z), STONE_TOP, { noCast: true }); // the dark glass of the lamp, not yet lit
  }
}

function drawGate(/** @type {Kit} */ kit) {
  const { x, z, w } = P.GATE;
  for (const sx of [-1, 1]) {
    kit.add('stone', place(new THREE.BoxGeometry(0.6, 3.2, 0.6), x + sx * w / 2, 1.6, z), L.stone);
    kit.add('stonetop', place(new THREE.BoxGeometry(0.8, 0.18, 0.8), x + sx * w / 2, 3.25, z), STONE_TOP);
  }
  kit.add('brass', place(new THREE.TorusGeometry(w / 2, 0.12, 5, 18, Math.PI), x, 3.3, z, { sy: 0.32 }), BRASS); // a thin high arch: above the camera, so the first view is the cat, the lamps and the dome
}

/** A triangle with both faces drawn (the hut's gable ends). */
function tri(/** @type {number[]} */ v) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...v, v[6], v[7], v[8], v[3], v[4], v[5], v[0], v[1], v[2]]), 3));
  g.computeVertexNormals();
  return g;
}

function drawHut(/** @type {Kit} */ kit) {
  const { x, z, w, h } = P.HUT, wall = 3, rise = 1.8;
  kit.add('hut', place(new THREE.BoxGeometry(w, wall, h), x, wall / 2, z), L.hut);
  const run = Math.hypot(h / 2 + 0.4, rise), tilt = Math.atan2(rise, h / 2 + 0.4);
  for (const s of [1, -1]) kit.add('roof', place(new THREE.BoxGeometry(w + 0.8, 0.25, run), x, wall + rise / 2 + 0.05, z + s * (h / 4 + 0.2), { pitch: s * tilt }), ROOF);
  for (const s of [1, -1]) kit.add('hut', tri([x + s * w / 2, wall, z - h / 2, x + s * w / 2, wall, z + h / 2, x + s * w / 2, wall + rise, z]), L.hut); // the gable ends
  kit.add('wood', place(new THREE.BoxGeometry(1.2, 2.1, 0.2), x + 2.2, 1.05, z + h / 2 + 0.05), WOOD_DARK); // the door, south
  kit.add('glow', place(new THREE.BoxGeometry(1.5, 1.1, 0.12), x - 1.8, 1.7, z + h / 2 + 0.04), L.lamp, { glow: true }); // the lit window
  kit.add('wood', place(new THREE.BoxGeometry(0.5, 1.6, 0.5), x + 2.8, wall + rise + 0.2, z - 1.2), L.stone); // a chimney
}

function drawTable(/** @type {Kit} */ kit) {
  const { x, z, r } = P.CHART_TABLE;
  kit.add('stone', place(new THREE.CylinderGeometry(r - 0.1, r, 0.9, 28), x, 0.45, z), L.stone);
  kit.add('chart', place(new THREE.CylinderGeometry(r - 0.5, r - 0.5, 0.06, 28), x, 0.93, z), CHART, { noCast: true });
  for (let i = 0; i < 7; i++) { // a few gold stars on the chart (a fixed pattern)
    const a = i * 2.4, d = 0.6 + (i % 4) * 0.7;
    kit.add('glow', place(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6), x + Math.cos(a) * d, 0.98, z + Math.sin(a) * d), 0xf2cf6b, { glow: true, noCast: true });
  }
}

function drawPond(/** @type {Kit} */ kit) {
  const { x, z } = P.POND_BENCH;
  kit.add('wood', place(new THREE.BoxGeometry(1.2, 0.12, 0.5), x, 0.5, z), WOOD_DARK);
  kit.add('wood', place(new THREE.BoxGeometry(1.2, 0.4, 0.08), x, 0.75, z - 0.25), WOOD_DARK);
  for (const sx of [-1, 1]) kit.add('stone', place(new THREE.BoxGeometry(0.1, 0.5, 0.4), x + sx * 0.5, 0.25, z), L.stone);
  const { x: px, z: pz, w, h } = P.POND; // a low stone coping round the water
  for (const [cx, cz, bw, bd] of [[px, pz - h / 2 - 0.2, w + 0.8, 0.4], [px, pz + h / 2 + 0.2, w + 0.8, 0.4], [px - w / 2 - 0.2, pz, 0.4, h], [px + w / 2 + 0.2, pz, 0.4, h]]) kit.add('stone', place(new THREE.BoxGeometry(bw, 0.16, bd), cx, 0.08, cz), L.stone, { noCast: true });
}

/** The hedge: the plan's circles (hillEdge) drawn as rounded bars, one per run of up to 5 circles along a side, in two tones. The gate's gap is the plan's own (the south row is two runs). */
function drawHedge(/** @type {Kit} */ kit) {
  /** @type {Map<string, { x: number, z: number }[]>} */
  const rows = new Map();
  for (const c of P.hillEdge()) {
    const alongX = Math.abs(c.z) === P.HILL_EDGE.line; // the north and south rows (the plan puts no circle on a corner)
    const key = alongX ? (c.z < 0 ? 'n' : c.x < 0 ? 'sw' : 'se') : c.x < 0 ? 'w' : 'e';
    (rows.get(key) ?? rows.set(key, []).get(key))?.push(c);
  }
  let n = 0;
  for (const [key, row] of rows) {
    const horizontal = key.length === 2 || key === 'n';
    row.sort((a, b) => (horizontal ? a.x - b.x : a.z - b.z));
    for (let i = 0; i < row.length; i += 5, n++) {
      const run = row.slice(i, i + 5), a = run[0], b = run[run.length - 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      kit.add(n % 2 ? 'hedgeb' : 'hedge', place(new THREE.CapsuleGeometry(0.78, len, 3, 8), (a.x + b.x) / 2, 0.72, (a.z + b.z) / 2, horizontal ? { roll: Math.PI / 2 } : { pitch: Math.PI / 2 }), HEDGE[n % 2]);
    }
  }
}

function drawTrees(/** @type {Kit} */ kit) {
  P.hillTrees().forEach((t, i) => {
    kit.add('bark', place(new THREE.CylinderGeometry(0.18, 0.3, 2.4, 7), t.x, 1.2, t.z), BARK);
    kit.add('leaves', place(new THREE.IcosahedronGeometry(1.6, 1), t.x, 3.3, t.z, { sy: 0.85, yaw: i }), LEAF[0]);
    kit.add('leaves2', place(new THREE.IcosahedronGeometry(1.15, 1), t.x + 0.7, 2.7, t.z + 0.4, { sy: 0.85 }), LEAF[1]);
  });
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const kit = createKit('starobservatory');
    drawDome(kit); drawStones(kit); drawGate(kit); drawHut(kit); drawTable(kit); drawPond(kit); drawHedge(kit); drawTrees(kit);
    for (const m of kit.meshes()) scene.add(m);
    for (const o of buildNightSky()) scene.add(o);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createStarobservatoryLife>[0]} */ ctx) => createStarobservatoryLife(ctx), // slice 2: Quill, fireflies, moths, the hedgehog, the sky's streak and cloud, the sound spots (starobservatorylife.js)
});
