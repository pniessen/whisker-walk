// Bamboo Mist beauty pass: the landmark and the walls. One merged mesh (about 1,400 triangles), no collider, no light, no motion (reduced motion is the same still frame).
//   The boards (the biggest built surface): the planks nearest the views get lengthwise board seams of uneven width and one sun-bleached or weathered board each, so a 1 m slab reads as planks.
//   The tea hut (the landmark): a slatted frieze closing the gap under the roof, a woven ceiling with rafters, a ragged thatch edge, the veranda posts with foot blocks, collars and a header frame, windows with
//   frames, sills and rain stains on the three faces she can reach, a door frame, shiplap and a damp foot on the north and east walls (rock-and-bark did the west and south), corner posts.
//   The stream crossings: a round log along each edge of the boards where they cross water, and a rope lashing on every other rail post.
// Seeded only (hash01): no random number, no clock. Part of the lazy stage: bamboostageb.js calls draw(scene) after rock-and-bark has noted its planks; the life hook calls thin() with the tier
// (LOW keeps about half, LITE none; everything here is an addition: the plain shapes it dresses stay on every setting).
import * as THREE from 'three';
import * as P from './bambooplan.js';
import * as K from './hollowkit.js';
import * as RB from './bamboorockbark.js';
import { hash01 } from './hashmath.js';

export const LW = Object.freeze({ planks: 64, name: 'bamboo-lw:detail' });

/** @typedef {'w' | 'e' | 's' | 'n'} Face */
const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const up = (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(-Math.PI / 2);
const down = (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(Math.PI / 2);
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const WOOD = 0x9a8566; // the hut's wall boards (bamboostageb.js)

/** Where the views are: the landing, the boards to the bridge, the bridge, the loop north of it, the hut boardwalk and the hut. The planks nearest these get the seams. */
const FOCUS = Object.freeze([[-34, 27.5], [-34, 24], [-32, 17], [-27, 9], [-18, 4.5], [-14, 0], [-14, -5], [6, 26], [14, 26.5], [18.5, 26.5], [25, -3]]);

/** The planks that get board seams: the wide ones only (the pads' slats are narrow already), nearest the views first. */
export function chosenPlanks() {
  const gap = (/** @type {{ x: number, z: number }} */ p) => Math.min(...FOCUS.map(([x, z]) => Math.hypot(p.x - x, p.z - z)));
  const wide = RB.plankList().filter((p) => p.a >= 0.9);
  const turn = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(Math.sin(a - b)); // the angle between two plank lines (a plank has no front)
  const alone = (/** @type {typeof wide[number]} */ p) => !wide.some((q) => q !== p && Math.hypot(p.x - q.x, p.z - q.z) < 1.1 && turn(p.yaw, q.yaw) > 0.1 && Math.abs(Math.sin(p.yaw)) > Math.abs(Math.sin(q.yaw))); // where two runs of boards overlap at a bend only the straighter one gets seams (two sets would cross)
  return wide.filter(alone).sort((p, q) => gap(p) - gap(q)).slice(0, LW.planks);
}

/** @param {K.Kit} kit @param {K.Mats} M @param {THREE.BufferGeometry} g @param {number} hex @param {number} [jit] */
const put = (kit, M, g, hex, jit = 0) => kit.put('detail', M.paint, K.paint(g, hex, jit), { noCast: true });

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawSeams(kit, M, level) {
  const Y = P.BOARD_Y, dark = tone(P.LOOK.plank, 0.82 * 0.45);
  chosenPlanks().forEach((p, i) => {
    if (!keep(i, level)) return;
    const n = p.a > 2 ? 8 : 4; // boards across the width, of uneven width
    const w = Array.from({ length: n }, (_, k) => 0.6 + hash01(p.x, p.z, 200 + k) * 0.8), tot = w.reduce((s, v) => s + v, 0);
    const edge = /** @type {number[]} */ ([-p.a / 2]);
    for (let k = 0; k < n; k++) edge.push(edge[k] + (w[k] / tot) * p.a);
    const pick = 1 + Math.floor(hash01(p.x, p.z, 210) * (n - 2)), bleach = hash01(p.x, p.z, 211) < 0.5;
    const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ y) => K.place(g, p.x, Y + y, p.z, { yaw: p.yaw });
    put(kit, M, at(up(new THREE.PlaneGeometry(p.g * 0.97, edge[pick + 1] - edge[pick] - 0.05)).translate(0, 0, (edge[pick] + edge[pick + 1]) / 2), 0.008), tone(P.LOOK.plank, bleach ? 0.82 * 1.12 : 0.82 * 0.86), hash01(p.x, p.z, 212) - 0.5); // one board bleached by sun or greyed by rain
    for (let k = 1; k < n; k++) put(kit, M, at(up(new THREE.PlaneGeometry(p.g * 0.985, 0.03 + 0.02 * hash01(p.x, p.z, 220 + k))).translate(0, 0, edge[k]), 0.01), dark); // the gap between two boards
  });
}

/** The round log along each edge of the boards where they cross water, and a rope lashing on every other rail post. @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawBridges(kit, M, level) {
  let run = 0, post = 0;
  for (const g of P.PATHS.slice(1, 2)) for (const [x0, z0, x1, z1] of g.segs) {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, nx = -uz, nz = ux, yaw = -Math.atan2(uz, ux);
    const centre = (/** @type {number} */ d) => [x0 + ux * d, z0 + uz * d];
    /** @type {number[][]} */ const spans = [];
    let from = -1;
    for (let d = 0; d <= len + 1e-6; d += 0.5) {
      const [x, z] = centre(d), wet = P.streamGap(x, z) < 1.3;
      if (wet && from < 0) from = d;
      if ((!wet || d + 0.5 > len + 1e-6) && from >= 0) { if (d - from >= 1.5) spans.push([from, wet ? d : d - 0.5]); from = -1; }
    }
    for (const [a, b] of spans) {
      const i = run++;
      if (keep(i, level)) for (const s of [-1, 1]) {
        const [mx, mz] = centre((a + b) / 2), off = g.w / 2 + 0.07;
        put(kit, M, K.place(new THREE.CylinderGeometry(0.085, 0.095, b - a, 6, 1, true), mx + nx * s * off, P.BOARD_Y + 0.04, mz + nz * s * off, { roll: Math.PI / 2, yaw }), tone(P.LOOK.wood, 0.78), hash01(mx, mz, 230 + s) - 0.5); // a round edge log, as a marsh walk has
      }
    }
    for (const s of [-1, 1]) for (let d = 0; d <= len + 1e-6; d += 1) {
      const [cx, cz] = centre(d);
      if (P.streamGap(cx, cz) >= 0.9 || post++ % 2) continue; // the rail posts (drawRails in bamboostageb.js): every other one is lashed
      if (!keep(post >> 1, level)) continue;
      put(kit, M, K.place(new THREE.CylinderGeometry(0.066, 0.066, 0.07, 5, 1, true), cx + nx * s * 0.55, P.BOARD_Y + 0.62, cz + nz * s * 0.55), 0x7a6644, hash01(cx, cz, 240) - 0.5);
    }
  }
}

/** The hut's frame of reference: the room's centre, half sizes, the floor and the roof's footprint. */
function hutFrame() {
  const H = P.HUT, room = P.bambooMistColliders()[0];
  return { H, Y: P.BOARD_Y, cx: room.x + 0.2, cz: room.z, hw: H.room.w / 2, hd: H.room.d / 2, rx: H.x + 0.3, rz: H.z, hx: H.deck.w / 2 + 0.4, hz: H.deck.d / 2 + 0.4, posts: P.bambooMistColliders().slice(1) };
}

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawHut(kit, M, level) {
  const { H, Y, cx, cz, hw, hd, rx, rz, hx, hz, posts } = hutFrame();
  const dark = 0x3a2f24, wood = tone(WOOD, 0.62), frame = 0x5a4632, ceil = 0xb8a47c;
  /** A box on a wall face: `u` along the wall from its middle, `y` up from the floor, `off` out from the wall, `depth` out of it. */
  const faceBox = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ wd, /** @type {number} */ ht, /** @type {number} */ depth, /** @type {number} */ off, /** @type {number} */ hex) => {
    const o = off + depth / 2;
    if (f === 'w' || f === 'e') put(kit, M, K.place(new THREE.BoxGeometry(depth, ht, wd), cx + (f === 'w' ? -hw - o : hw + o), Y + y, cz + u), hex);
    else put(kit, M, K.place(new THREE.BoxGeometry(wd, ht, depth), cx + u, Y + y, cz + (f === 's' ? hd + o : -hd - o)), hex);
  };
  /** A flat panel on a wall face (a decal, 2 triangles). */
  const panel = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ wd, /** @type {number} */ ht, /** @type {number} */ off, /** @type {number} */ hex) => {
    const g = new THREE.PlaneGeometry(wd, ht);
    if (f === 'w') put(kit, M, K.place(g.rotateY(-Math.PI / 2), cx - hw - off, Y + y, cz + u), hex);
    else if (f === 'e') put(kit, M, K.place(g.rotateY(Math.PI / 2), cx + hw + off, Y + y, cz + u), hex);
    else if (f === 's') put(kit, M, K.place(g, cx + u, Y + y, cz + hd + off), hex);
    else put(kit, M, K.place(g.rotateY(Math.PI), cx + u, Y + y, cz - hd - off), hex);
  };
  const span = (/** @type {Face} */ f) => (f === 'w' || f === 'e' ? 2 * hd : 2 * hw);
  // the slatted frieze: it closes the gap between the wall and the ceiling
  put(kit, M, K.place(new THREE.BoxGeometry(2 * hw + 0.06, 0.78, 2 * hd + 0.06), cx, Y + 2.49, cz), tone(WOOD, 0.7));
  for (const f of /** @type {Face[]} */ (['w', 's', 'e', 'n'])) {
    const n = Math.round(span(f) / 0.3);
    for (let k = 0; k < n; k++) if (keep(k, level)) panel(f, (k + 0.5 - n / 2) * (span(f) / n), 2.49, 0.05, 0.62, 0.045, 0x3f3426);
  }
  // the ceiling under the thatch (woven, pale) and its rafters
  put(kit, M, K.place(down(new THREE.PlaneGeometry(2 * hx - 0.04, 2 * hz - 0.04)), rx, Y + 2.885, rz), ceil);
  const nr = Math.round((2 * hx) / 0.62);
  for (let k = 0; k < nr; k++) if (keep(k, level)) put(kit, M, K.place(down(new THREE.PlaneGeometry(0.08, 2 * hz - 0.1)), rx - hx + (k + 0.5) * ((2 * hx) / nr), Y + 2.878, rz), 0x5b4733);
  // the thatch's ragged lower edge: bundles of uneven length hanging from the roof's rim
  const rim = /** @type {[Face, number, number, number][]} */ ([['s', rx, rz + hz, 2 * hx], ['n', rx, rz - hz, 2 * hx], ['e', rx + hx, rz, 2 * hz], ['w', rx - hx, rz, 2 * hz]]);
  rim.forEach(([f, ex, ez, len], si) => {
    const n = Math.round(len / 0.45);
    for (let k = 0; k < n; k++) {
      if (!keep(k, level)) continue;
      const hgt = 0.2 + 0.16 * hash01(ex, ez + k, 250 + si), t = (k + 0.5 - n / 2) * (len / n), g = new THREE.PlaneGeometry(len / n - 0.02, hgt);
      const col = k % 2 ? 0x7d7a52 : 0x938a5c;
      const y = Y + 2.93 - hgt / 2, gp = g.attributes.position;
      for (let v = 0; v < gp.count; v++) if (gp.getY(v) < 0) gp.setX(v, gp.getX(v) * 0.7); // each bundle narrows to its tip
      if (f === 's') put(kit, M, K.place(g, ex + t, y, ez + 0.01), col, hash01(ex, k, 251) - 0.5);
      else if (f === 'n') put(kit, M, K.place(g.rotateY(Math.PI), ex + t, y, ez - 0.01), col, hash01(ex, k, 251) - 0.5);
      else if (f === 'e') put(kit, M, K.place(g.rotateY(Math.PI / 2), ex + 0.01, y, ez + t), col, hash01(ez, k, 251) - 0.5);
      else put(kit, M, K.place(g.rotateY(-Math.PI / 2), ex - 0.01, y, ez + t), col, hash01(ez, k, 251) - 0.5);
    }
  });
  // the veranda posts: a foot block, a collar under the roof, and the header frame that holds the roof
  const xs = posts.map((p) => p.x), zs = posts.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  for (const p of posts) {
    put(kit, M, K.place(new THREE.BoxGeometry(0.34, 0.14, 0.34), p.x, Y + 0.07, p.z), 0x6f5c44);
    put(kit, M, K.place(new THREE.BoxGeometry(0.3, 0.1, 0.3), p.x, Y + 2.78, p.z), 0x6f5c44);
  }
  for (const z of [z0, z1]) put(kit, M, K.place(new THREE.BoxGeometry(x1 - x0, 0.2, 0.15), (x0 + x1) / 2, Y + 2.7, z), 0x7a6548);
  for (const x of [x0, x1]) put(kit, M, K.place(new THREE.BoxGeometry(0.15, 0.2, z1 - z0), x, Y + 2.7, (z0 + z1) / 2), 0x7a6548);
  // the room's corner posts, the door frame
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(kit, M, K.place(new THREE.BoxGeometry(0.13, 2.1, 0.13), cx + sx * hw, Y + 1.05, cz + sz * hd), frame);
  const door = -0.75; // the door's middle on the south wall, from the wall's middle (bamboostageb.js)
  faceBox('s', door - 0.5, 0.85, 0.08, 1.7, 0.08, 0, frame); faceBox('s', door + 0.5, 0.85, 0.08, 1.7, 0.08, 0, frame); faceBox('s', door, 1.68, 1.08, 0.1, 0.08, 0, frame);
  // windows (with a frame, a sill, lattice and rain stains) on the west, east and north faces; shiplap and a damp foot on the east and north walls
  /** @type {[Face, number][]} */ const windows = [['w', 0.05], ['e', -0.25], ['n', 0.55]];
  windows.forEach(([f, u], wi) => {
    if (!keep(wi, level) && wi > 0) return;
    const yc = 1.25;
    panel(f, u, yc, 0.8, 0.6, 0.03, dark);
    for (let k = -1; k <= 1; k++) panel(f, u + k * 0.2, yc, 0.03, 0.6, 0.04, frame);
    faceBox(f, u, yc + 0.33, 0.96, 0.07, 0.07, 0, frame); faceBox(f, u, yc - 0.33, 0.96, 0.07, 0.07, 0, frame);
    faceBox(f, u - 0.445, yc, 0.07, 0.6, 0.07, 0, frame); faceBox(f, u + 0.445, yc, 0.07, 0.6, 0.07, 0, frame);
    faceBox(f, u, yc - 0.4, 1.12, 0.05, 0.14, 0, wood);
    for (const s of [-1, 1]) { const len = 0.3 + 0.25 * hash01(u, wi, 260 + s); panel(f, u + s * (0.12 + 0.1 * hash01(u, wi, 262 + s)), yc - 0.43 - len / 2, 0.06, len, 0.02, tone(WOOD, 0.8)); } // the rain's stain under the sill
  });
  for (const f of /** @type {Face[]} */ (['e', 'n'])) {
    for (let k = 1; k < 7; k++) if (keep(k, level)) panel(f, 0, k * 0.3, span(f), 0.025, 0.012, tone(WOOD, 0.72));
    panel(f, 0, 0.17, span(f), 0.34, 0.012, tone(WOOD, 0.5));
    for (let k = 0; k < 3; k++) if (keep(k, level)) panel(f, (hash01(k, f === 'e' ? 3 : 4, 270) - 0.5) * (span(f) - 0.5), 0.9 - hash01(k, 7, 271) * 0.2, 0.07, 0.6 + hash01(k, 8, 272) * 0.3, 0.014, tone(WOOD, 0.6));
  }
  void H;
}

/** Builds the mesh for `level` (1 all, 0.5 about half, 0 none). @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const M = K.hollowMaterials(), kit = K.createKit('bamboo-lw');
  drawSeams(kit, M, level);
  drawBridges(kit, M, level);
  drawHut(kit, M, level);
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** Adds the mesh to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** Re-draws the mesh for the tier (the life hook calls it once, when the walk starts): LITE none, LOW about half. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof RB.tierLevel>[0]} */ tier) {
  const level = RB.tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === LW.name) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
