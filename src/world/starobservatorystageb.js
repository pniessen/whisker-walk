// Star Observatory, stage b: the drawn pieces of the place (the dome and its slit, the lamp stones, the gate, the keeper's hut, the chart table, the pond's bench, the hedge and the hill trees).
// Fills ST.b when it loads (starobservatorystages.js); starobservatory.js calls draw(scene) inside its own withLocalUuids. Every position is starobservatoryplan.js's; nothing here is random.
import * as THREE from 'three';
import { ST } from './starobservatorystages.js';
import * as P from './starobservatoryplan.js';
import { createKit, place } from './starobservatorykit.js';
import { createStarobservatoryLife } from './starobservatorylife.js';
import { buildNightSky, points, softDot } from './starobservatorynight.js';
import { ridges, skyDome, villageLights } from './starobservatoryhorizon.js';
import { drawDressing, dressColliders } from './starobservatorydress.js';
import { paintMeadow, withMeadow } from './starobservatorymeadow.js';
import { mulberry32 } from '../rng.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/starobservatory.js';

const L = P.LOOK;
const BRASS = 0xd9b25f, STONE_TOP = 0xb8b0d0, WOOD_DARK = 0x7a5a3a, ROOF = 0x6a5a8a, HEDGE = [0x2f4f34, 0x37583a], LEAF = [0x34563f, 0x41664a], BARK = 0x7a6272, CHART = 0x2f3f86, LANTERN = 0xffc879;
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
  drawDomeDetail(kit);
}

/** The dome's seams, the telescope looking out of the slit, the warm light inside, the gallery's railing and the door's steps. */
function drawDomeDetail(/** @type {Kit} */ kit) {
  const { x, z, r, h } = P.DOME, sy = h / r;
  for (let k = 0; k < 8; k++) kit.add('seam', place(new THREE.TorusGeometry(r + 0.02, 0.07, 3, 10, 1.35), x, BASE, z, { sy, yaw: Math.PI / 8 + k * Math.PI / 4 }), 0xc9c4d8, { noCast: true }); // the panels' seams, clear of the slit
  kit.add('seam', place(new THREE.TorusGeometry(r * 0.83, 0.06, 3, 40), x, BASE + h * 0.56, z, { pitch: Math.PI / 2 }), 0xc9c4d8, { noCast: true });
  const e = 0.5, d = new THREE.Vector3(0, Math.sin(e), Math.cos(e)), c = new THREE.Vector3(x, 4.6, z + 3); // the telescope: a pale tube out through the slit, looking up to the south
  kit.add('scope', place(new THREE.CylinderGeometry(0.42, 0.36, 7, 14, 1, true), c.x, c.y, c.z, { pitch: Math.PI / 2 - e }), 0xd4cfe6, { noCast: true }); // casts no shadow: the world's caster budget is full
  const tip = c.clone().addScaledVector(d, 3.5);
  kit.add('brass', place(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), tip.x, tip.y, tip.z, { pitch: Math.PI / 2 - e }), BRASS);
  kit.add('glow', place(new THREE.CircleGeometry(0.42, 14), tip.x + d.x * 0.16, tip.y + d.y * 0.16, tip.z + d.z * 0.16, { pitch: -e }), 0xbfd0ff, { glow: true, noCast: true }); // the lens catches the sky
  const half = P.DOME.slit / 2 / r; // the warm light inside, at the slit's foot and over the door
  kit.add('glow', place(new THREE.SphereGeometry(r + 0.05, 3, 2, Math.PI / 2 - half, half * 2, 0.86, 0.18), x, BASE, z, { sy }), 0xffd9a0, { glow: true, noCast: true });
  kit.add('glow', place(new THREE.CircleGeometry(0.9, 12, 0, Math.PI), x, BASE + 1.92, z + r - 0.02), 0xffd9a0, { glow: true, noCast: true }); // the fanlight
  const gy = 2.6, gr = r * Math.sqrt(1 - ((gy - BASE) / h) ** 2) + 0.35; // the gallery round the dome, and its railing
  kit.add('stonetop', place(new THREE.TorusGeometry(gr, 0.3, 3, 40), x, gy, z, { pitch: Math.PI / 2, sz: 0.4 }), STONE_TOP, { noCast: true });
  kit.add('brass', place(new THREE.TorusGeometry(gr + 0.2, 0.045, 3, 40), x, gy + 0.7, z, { pitch: Math.PI / 2 }), BRASS, { noCast: true });
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; kit.add('brass', place(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 4), x + Math.cos(a) * (gr + 0.2), gy + 0.35, z + Math.sin(a) * (gr + 0.2)), BRASS, { noCast: true }); }
  for (const [dz, hh] of [[0.45, 0.12], [0.15, 0.24]]) kit.add('stone', place(new THREE.BoxGeometry(2.6, hh, 0.5), x, hh / 2, z + r + dz), STONE_TOP, { noCast: true }); // two steps up to the door
}

function drawStones(/** @type {Kit} */ kit) {
  for (const s of P.LAMP_STONES) {
    kit.add('stone', place(new THREE.CylinderGeometry(0.5, 0.56, 0.14, 14), s.x, 0.07, s.z), L.stone, { noCast: true });
    kit.add('stonetop', place(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10), s.x, 0.15, s.z), STONE_TOP, { noCast: true }); // the dark glass of the lamp, not yet lit
  }
}

function drawGate(/** @type {Kit} */ kit) {
  const { x, z, w } = P.GATE;
  for (const sx of [-1, 1]) { // two straight slim posts on a stone foot, each with a small lantern hung on its inner side
    kit.add('stone', place(new THREE.BoxGeometry(0.62, 0.35, 0.62), x + sx * w / 2, 0.17, z), STONE_TOP, { noCast: true });
    kit.add('stone', place(new THREE.BoxGeometry(0.32, 3.2, 0.32), x + sx * w / 2, 1.6, z), L.stone);
    kit.add('stonetop', place(new THREE.BoxGeometry(0.46, 0.14, 0.46), x + sx * w / 2, 3.25, z), STONE_TOP);
    kit.add('brass', place(new THREE.BoxGeometry(0.36, 0.04, 0.04), x + sx * (w / 2 - 0.3), 2.5, z), BRASS, { noCast: true });
    kit.add('glow', place(new THREE.BoxGeometry(0.2, 0.28, 0.2), x + sx * (w / 2 - 0.42), 2.3, z), LANTERN, { glow: true, noCast: true });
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
  const { x: px, z: pz, w, h } = P.POND; // a low stone rim, rounded: it paves the water's square corners, so the pond reads round; its outer edge (power 1/6) runs round the water's corners, so no blue shows past it
  const ring = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ p = 2 / 3) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return new THREE.Vector2(a * Math.sign(c) * Math.abs(c) ** p, b * Math.sign(s) * Math.abs(s) ** p); });
  const rim = new THREE.Shape(ring(w / 2 + 0.75, h / 2 + 0.75, 1 / 6));
  rim.holes.push(new THREE.Path(ring(w / 2 + 0.02, h / 2 + 0.02).reverse()));
  kit.add('stonetop', place(new THREE.ExtrudeGeometry(rim, { depth: 0.16, bevelEnabled: false }), px, 0, pz, { pitch: -Math.PI / 2 }), STONE_TOP, { noCast: true });
}

/** The stars in the still pond: a fixed scatter of faint points on the water (the sky's own are too far to mirror). */
function pondStars() {
  const { x, z, w, h } = P.POND, rnd = mulberry32(53), pos = [], col = [];
  for (let i = 0; i < 70; i++) {
    const t = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.9;
    const k = 0.35 + rnd() * 0.55;
    pos.push(x + Math.cos(t) * d * (w / 2 - 0.6), 0.07, z + Math.sin(t) * d * (h / 2 - 0.5)); col.push(k * 0.9, k * 0.95, k);
  }
  const p = points(pos, col, softDot(32, 0.2), 0.16, true, 'starobservatory-pond-stars');
  p.renderOrder = 0; p.userData.sky = false;
  return p;
}

/** A clipped hedge block: a box cut into a few faces, its corners pushed in and out by a fixed wobble of where they stand (neighbouring blocks share the wobble, so the rows read as one lumpy clipped hedge). */
function hedgeBlock(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ len, /** @type {boolean} */ horizontal) {
  const g = place(new THREE.BoxGeometry(horizontal ? len : 1.5, 1.7, horizontal ? 1.5 : len, 6, 3, 2), cx, 0.85, cz);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = Math.sin(x * 1.9 + z * 0.7) * 0.5 + Math.sin(x * 0.6 - z * 2.3) * 0.5 + Math.sin(x * 4.1 + z * 3.7 + y * 2) * 0.35;
    const top = y > 1.6 ? 0.7 : y > 0.5 && y < 1.2 ? 1.12 : 1; // a rounded top and a little belly, so the hedge reads as grown and clipped, never a box
    const ox = horizontal ? 0 : (x - cx) * (top - 1) + w * 0.22, oz = horizontal ? (z - cz) * (top - 1) + w * 0.22 : 0;
    p.setXYZ(i, x + ox, y > 0.05 ? y + w * 0.28 : y, z + oz);
  }
  g.computeVertexNormals();
  return g;
}

/** Warm lanterns on short posts: two pairs beside the gate path, and one outward of every third lamp stone up the spiral, leading the eye to the dome. Never on a path or in a collider. */
function lanternSpots() {
  const out = /** @type {{ x: number, z: number }[]} */ ([]), cols = P.starobservatoryColliders();
  const free = (/** @type {number} */ x, /** @type {number} */ z) => !P.onPath(x, z) && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
  for (const zz of [30.4, 33.8]) for (const sx of [-1, 1]) out.push({ x: P.GATE.x + sx * 2.3, z: zz });
  for (let k = 2; k < P.LAMP_STONES.length - 2; k += 3) {
    const s = P.LAMP_STONES[k], dx = s.x - P.DOME.x, dz = s.z - P.DOME.z, d = Math.hypot(dx, dz);
    out.push({ x: s.x + (dx / d) * 1.5, z: s.z + (dz / d) * 1.5 });
  }
  return out.filter((p) => free(p.x, p.z));
}

function drawLanterns(/** @type {Kit} */ kit) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  for (const { x, z } of lanternSpots()) {
    kit.add('wood', place(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 5, 1, true), x, 0.65, z), WOOD_DARK, { noCast: true });
    kit.add('glow', place(new THREE.BoxGeometry(0.22, 0.26, 0.22), x, 1.42, z), LANTERN, { glow: true, noCast: true });
    kit.add('brass', place(new THREE.ConeGeometry(0.2, 0.16, 4), x, 1.63, z, { yaw: Math.PI / 4 }), BRASS, { noCast: true });
    pos.push(x, 1.42, z); col.push(0.55, 0.36, 0.16);
  }
  for (const sx of [-1, 1]) { pos.push(P.GATE.x + sx * (P.GATE.w / 2 - 0.42), 2.3, P.GATE.z); col.push(0.55, 0.36, 0.16); }
  const halo = points(pos, col, softDot(32, 0), 1.7, true, 'starobservatory-lanterns');
  halo.renderOrder = 1; halo.userData.sky = false;
  return halo;
}

/** The hedge: the plan's circles (hillEdge) drawn as clipped blocks, one per run of up to 5 circles along a side, in two tones. The gate's gap is the plan's own (the south row is two runs). */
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
      kit.add(n % 2 ? 'hedgeb' : 'hedge', hedgeBlock((a.x + b.x) / 2, (a.z + b.z) / 2, len + 1.5, horizontal), HEDGE[n % 2]);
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

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintMeadow>>>} */
const painted = new WeakMap(); // the meadow's painted ground, per scene, for life to set its tier and dress it

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const pm = paintMeadow(scene);
    if (pm) painted.set(scene, pm);
    const kit = createKit('starobservatory');
    drawDome(kit); drawStones(kit); drawGate(kit); drawHut(kit); drawTable(kit); drawPond(kit); drawHedge(kit); drawTrees(kit); const lanterns = drawLanterns(kit); drawDressing(kit, lanternSpots());
    for (const m of kit.meshes()) scene.add(m);
    scene.add(skyDome(), ridges(), villageLights(), lanterns);
    scene.add(pondStars());
    for (const o of buildNightSky()) scene.add(o);
  },
  colliders: () => dressColliders(),
  life: (/** @type {Parameters<typeof createStarobservatoryLife>[0]} */ ctx) => withMeadow(createStarobservatoryLife(ctx), ctx, painted.get(ctx.scene) ?? null), // slice 2: Quill, fireflies, moths, the hedgehog, the sky's streak and cloud, the sound spots (starobservatorylife.js)
});
