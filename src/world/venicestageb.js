// Venice, stage b: everything drawn on the stone and the water: the kerbs, the bridges and jetty, the bell tower, the domed front, the arcade, the winged cat on its column,
// the glass workshop, the moored boats, lamps and the islands far off; the houses are venicehouses.js's and the waterside (steps, poles, reflections) venicewater.js's.
// Fills ST.b when it loads (venicestages.js); venice.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted by vertex colour and merged into a handful
// of meshes (venicekit.js). No canvas, no Math.random: every number is veniceplan.js's, and the small variations are hash01 of the piece's own place. All Venice-inspired
// and drawn our own way: no real brand or logo.
import * as THREE from 'three';
import { ST } from './venicestages.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { STONE, PALE, SHADE, GLASS, ROOF, WOOD, BLACK, BRICK, LEAD, COPPER, GOLD, RED, WHITE, GREEN, SIDES, createKit, box, cyl, on, arch } from './venicekit.js';
import { drawHouses, drawHouse, drawPalazzi, drawWashing, windowAt, farWindows } from './venicehouses.js';
import { drawWaterEdge, drawReflections } from './venicewater.js';
import { createGondolaLive } from './venicegondola.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

/** The bell tower: a brick shaft, a pale belfry with arched openings, a green copper spire and a gold ball. */
function drawTower(/** @type {Kit} */ kit) {
  const { x, z, side: s, shaft } = P.TOWER;
  kit.put('tower', box(s + 0.6, 0.7, s + 0.6), STONE, [x, 0.35, z]);
  kit.put('tower', box(s, shaft, s), BRICK, [x, shaft / 2, z]);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.put('tower', box(0.3, shaft, 0.3), BRICK, [x + (dx * s) / 2, shaft / 2, z + (dz * s) / 2], { tone: -1 });
  kit.put('tower', box(s + 0.5, 0.3, s + 0.5), PALE, [x, shaft + 0.15, z]);
  kit.put('tower', box(s, 2.6, s), PALE, [x, shaft + 1.6, z]);
  for (const yaw of SIDES) {
    for (const u of [-0.9, 0, 0.9]) arch(kit, GLASS, on(x, shaft + 0.6, z, yaw, s / 2 + 0.02, u), yaw, 0.62, 1.8);
    arch(kit, PALE, on(x, shaft - 2.4, z, yaw, s / 2 + 0.03), yaw, 1.1, 1.6);
    arch(kit, GLASS, on(x, shaft - 2.3, z, yaw, s / 2 + 0.05), yaw, 0.8, 1.35);
  }
  arch(kit, WOOD, [x, 0.7, z + s / 2 + 0.05], 0, 1.2, 2.1);
  kit.put('tower', box(s + 0.5, 0.35, s + 0.5), PALE, [x, shaft + 3.05, z]);
  kit.put('tower', new THREE.ConeGeometry((s + 0.2) * Math.SQRT1_2, 3.6, 4), COPPER, [x, shaft + 5, z], { yaw: Math.PI / 4 });
  kit.put('tower', new THREE.SphereGeometry(0.3, 8, 6), GOLD, [x, shaft + 6.95, z]);
}

/** The domed front: a pale hall with three arched doors set in colour, a row of little arches above, three lead domes with gold tips and corner pinnacles. */
function drawFront(/** @type {Kit} */ kit) {
  const { x, z, w, d, h } = P.FRONT;
  const face = z + d / 2;
  kit.put('front', box(w, h, d), PALE, [x, h / 2, z]);
  kit.put('front', box(w + 1.4, 0.18, 1.4), STONE, [x, 0.09, face + 0.7]); // the step
  for (const [u, aw, ah] of [[-6.4, 3.4, 4], [0, 4.4, 5], [6.4, 3.4, 4]]) {
    arch(kit, SHADE, [x + u, 0, face + 0.03], 0, aw + 0.7, ah + 0.35);
    arch(kit, u ? 0x4a86a8 : GOLD, [x + u, 0, face + 0.05], 0, aw, ah);
    arch(kit, WOOD, [x + u, 0, face + 0.07], 0, aw * 0.6, ah * 0.6);
  }
  for (let u = -w / 2 + 1; u <= w / 2 - 1; u += 1.5) arch(kit, GLASS, [x + u, 5.3, face + 0.03], 0, 0.7, 0.95);
  kit.put('front', box(w + 0.5, 0.3, d + 0.5), STONE, [x, h + 0.15, z]);
  for (let i = 0; i <= 6; i++) {
    const u = (i / 6 - 0.5) * w;
    kit.put('front', box(0.42, 0.8, 0.42), PALE, [x + u, h + 0.7, face]);
    kit.put('front', new THREE.ConeGeometry(0.32, 0.8, 4), STONE, [x + u, h + 1.5, face], { yaw: Math.PI / 4 });
  }
  for (const [u, back, r] of [[-6, 0, 2.2], [0, 0.4, 3.1], [6, 0, 2.2]]) {
    kit.put('front', cyl(r, r, 1.2, 12), PALE, [x + u, h + 0.8, z - back]);
    kit.put('domes', new THREE.SphereGeometry(r * 1.04, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1), LEAD, [x + u, h + 1.4, z - back]);
    kit.put('domes', cyl(0.18, 0.28, 0.6, 6), PALE, [x + u, h + 1.4 + r * 1.2 + 0.25, z - back]);
    kit.put('domes', new THREE.SphereGeometry(0.22, 8, 6), GOLD, [x + u, h + 1.4 + r * 1.2 + 0.7, z - back]);
  }
}

/** The arcade: round columns, arches between them and a long house above and behind. */
function drawArcade(/** @type {Kit} */ kit) {
  const A = P.ARCADE, cols = P.arcadeColumns();
  const len = A.maxZ - A.minZ, mid = (A.minZ + A.maxZ) / 2;
  for (const c of cols) {
    kit.put('arcade', cyl(0.17, 0.2, 2.5), PALE, [c.x, 1.25, c.z]);
    kit.put('arcade', box(0.5, 0.16, 0.5), STONE, [c.x, 2.55, c.z]);
  }
  for (let i = 0; i + 1 < cols.length; i++) {
    const z = (cols[i].z + cols[i + 1].z) / 2;
    kit.put('arcade', new THREE.TorusGeometry(A.bay / 2 - 0.1, 0.14, 4, 10, Math.PI), PALE, [A.x, 2.55, z], { yaw: Math.PI / 2 });
    windowAt(kit, A.x + 0.11, 4.45, z, Math.PI / 2);
    arch(kit, GLASS, [A.x - 1.98, 0, z], Math.PI / 2, 1.2, 2.2);
  }
  kit.put('arcade', box(0.2, 2.2, len), 0xd9a96a, [A.x, 5, mid]); // the upper storey's front
  kit.put('walls', box(4, 6.1, len), 0xd9a96a, [A.x - 4, 3.05, mid]);
  kit.put('walls', box(2.1, 0.3, len), SHADE, [A.x - 1, 4, mid]); // the walk's ceiling
  kit.put('roofs', box(6.6, 0.35, len + 0.4), ROOF, [A.x - 2.8, 6.3, mid]);
}

/** A column with a winged cat on top (our own take on a city's winged emblem), sitting and looking south over the water. */
function drawColumn(/** @type {Kit} */ kit) {
  const { x, z, h } = P.COLUMN;
  kit.put('column', box(1.4, 0.3, 1.4), STONE, [x, 0.15, z]);
  kit.put('column', box(1, 0.3, 1), PALE, [x, 0.45, z]);
  kit.put('column', cyl(0.24, 0.32, h - 0.9, 10), SHADE, [x, (h + 0.3) / 2, z]);
  kit.put('column', box(0.95, 0.3, 0.95), PALE, [x, h - 0.15, z]);
  kit.put('statue', new THREE.SphereGeometry(0.34, 10, 8).scale(0.9, 1.15, 1), GOLD, [x, h + 0.36, z - 0.05]);
  kit.put('statue', new THREE.SphereGeometry(0.25, 10, 8), GOLD, [x, h + 0.9, z + 0.12]);
  for (const s of [-1, 1]) {
    kit.put('statue', new THREE.ConeGeometry(0.09, 0.22, 4), GOLD, [x + s * 0.13, h + 1.17, z + 0.12], { roll: -s * 0.25 });
    kit.put('statue', box(0.12, 0.34, 0.12), GOLD, [x + s * 0.15, h + 0.17, z + 0.26]);
    const wing = new THREE.Shape([[0.14, 0.62], [0.42, 1.02], [0.9, 1.32], [0.84, 1.04], [0.68, 0.98], [0.7, 0.8], [0.5, 0.74], [0.5, 0.56], [0.14, 0.34]].map(([u, v]) => new THREE.Vector2(s * u, v)));
    kit.put('statue', new THREE.ExtrudeGeometry(wing, { depth: 0.08, bevelEnabled: false }), GOLD, [x, h, z - 0.24], { tone: -1 });
  }
  kit.put('statue', new THREE.TorusGeometry(0.3, 0.07, 5, 10, Math.PI), GOLD, [x + 0.3, h + 0.1, z - 0.2], { pitch: -Math.PI / 2 });
}

/** The glassmaker's: a warm brick house, its wide doorway glowing orange behind a rail, a tall chimney and a few glass pieces on a shelf outside. */
function drawWorkshop(/** @type {Kit} */ kit) {
  const { x, z, w, d, h } = P.WORKSHOP;
  const face = z + d / 2;
  drawHouse(kit, { x, z: z - 0.01, w: w - 0.1, d: d - 0.1, h, wall: BRICK });
  arch(kit, PALE, [x - 0.5, 0, face + 0.1], 0, 2.5, 2.7);
  arch(kit, 0x4a2a1c, [x - 0.5, 0, face + 0.12], 0, 2.1, 2.45);
  arch(kit, 0xffa640, [x - 0.5, 0.2, face + 0.14], 0, 1.2, 1.4); // the furnace's glow, behind the rail
  for (let i = 0; i < 5; i++) kit.put('trim', box(0.06, 0.8, 0.06), BLACK, [x - 1.5 + i * 0.5, 0.4, face + 0.35]);
  kit.put('trim', box(2.2, 0.07, 0.07), BLACK, [x - 0.5, 0.82, face + 0.35]);
  kit.put('walls', box(0.9, 4, 0.9), BRICK, [x - 2.4, h + 1.4, z - 1], { tone: -1 });
  kit.put('trim', box(1.6, 0.08, 0.4), WOOD, [x + 2, 0.75, face + 0.25]);
  for (const [i, c] of [0x4fb6c8, 0xd9467f, 0x6ac46a, GOLD].entries()) {
    kit.put('trim', new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.4, 1), c, [x + 1.4 + i * 0.4, 0.97, face + 0.25]);
  }
}

/** A little flat bridge over a deck (no boat goes under it): a flat stone walk (the cat's feet stay level) between parapets that rise to the middle, with a shadowed arch on each side. */
function drawBridge(/** @type {Kit} */ kit, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ k, /** @type {'x' | 'z'} */ axis) {
  const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
  const [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
  const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2;
  const yaw = axis === 'z' ? 0 : Math.PI / 2;
  const at = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => (axis === 'z' ? [cross + v, y, mid + u] : [mid + u, y, cross + v]);
  kit.put('bridges', box(wide, 0.1, len), STONE, at(0, 0.05, 0), { yaw });
  for (let i = 1; i < 12; i += 2) kit.put('trim', box(wide - 0.3, 0.02, 0.12), SHADE, at(((i + 0.5) / 12 - 0.5) * len, 0.11, 0), { yaw }); // the step lines
  // the parapets: one smooth rise to the middle, with a pale coping along the top
  const top = (/** @type {number} */ u) => 0.3 + 0.6 * Math.cos((Math.PI * u) / len);
  const run = Array.from({ length: 13 }, (_, i) => (i / 12 - 0.5) * len);
  const band = (/** @type {(u: number) => number} */ low, /** @type {(u: number) => number} */ high, /** @type {number} */ thick) => {
    const shape = new THREE.Shape([...run.map((u) => new THREE.Vector2(u, high(u))), ...[...run].reverse().map((u) => new THREE.Vector2(u, low(u)))]);
    return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateY(-Math.PI / 2); // the run now lies along z
  };
  for (const s of [-1, 1]) {
    kit.put('bridges', band(() => 0, top, 0.2), BRICK, at(0, 0, s * (wide / 2 - 0.1)), { yaw });
    kit.put('bridges', band(top, (u) => top(u) + 0.12, 0.3), PALE, at(0, 0, s * (wide / 2 - 0.1)), { yaw });
  }
  const span = Math.min(3.2, len * 0.32);
  for (const s of [-1, 1]) { // the arch: a pale ring round the shadow under the bridge
    const side = at(0, 0.05, s * (wide / 2 + 0.02));
    const ring = new THREE.TorusGeometry(1, 0.09, 4, 16, Math.PI).scale(span, 0.66, 1);
    kit.put('trim', ring, PALE, side, { yaw: yaw + Math.PI / 2 });
    const under = new THREE.CircleGeometry(1, 16, 0, Math.PI).scale(span, 0.62, 1);
    kit.put('trim', under, 0x27403d, at(0, 0.04, s * (wide / 2 + 0.012)), { yaw: axis === 'z' ? (s * Math.PI) / 2 : (1 - s) * (Math.PI / 2) }); // looking out from its own side
  }
}

/** A bridge a boat goes under: the stone follows the way the cat walks it (veniceplan BRIDGE), with a round arch open over the water, brick sides and a pale coping. */
function drawHighBridge(/** @type {Kit} */ kit, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ k, /** @type {'x' | 'z'} */ axis) {
  const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
  const [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
  const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2, B = P.BRIDGE;
  const w = P.WATERS.find((q) => q.id === (axis === 'z' ? 'grandwater' : 'rio'));
  const half = w ? (axis === 'z' ? w.maxZ - w.minZ : w.maxX - w.minX) / 2 : len / 4;
  const top = (/** @type {number} */ u) => B.h * Math.min(1, (len / 2 - Math.abs(u)) / (len / 2 - B.top / 2));
  const under = (/** @type {number} */ u) => (Math.abs(u) >= half ? 0 : Math.max(0, Math.min(top(u) - B.thick, (B.h - B.thick) * Math.sqrt(1 - (u / half) ** 2))));
  const run = [...new Set([...Array.from({ length: 45 }, (_, i) => (i / 44 - 0.5) * len), -half, half, -B.top / 2, B.top / 2])].sort((a, b) => a - b);
  const band = (/** @type {(u: number) => number} */ low, /** @type {(u: number) => number} */ high, /** @type {number} */ thick) => {
    const shape = new THREE.Shape([...run.map((u) => new THREE.Vector2(u, high(u) + 0.004)), ...[...run].reverse().map((u) => new THREE.Vector2(u, low(u)))]);
    return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateY(-Math.PI / 2); // the run now lies along z
  };
  const yaw = axis === 'z' ? 0 : Math.PI / 2;
  const at = (/** @type {number} */ v) => (axis === 'z' ? [cross + v, 0, mid] : [mid, 0, cross - v]);
  kit.put('bridges', band(under, top, wide), STONE, at(0), { yaw });
  for (const s of [-1, 1]) {
    kit.put('bridges', band(under, (u) => top(u) + 0.34, 0.16), BRICK, at(s * (wide / 2 + 0.02)), { yaw });
    kit.put('bridges', band((u) => top(u) + 0.34, (u) => top(u) + 0.46, 0.26), PALE, at(s * (wide / 2 + 0.02)), { yaw });
    kit.put('trim', new THREE.TorusGeometry(1, 0.045, 4, 20, Math.PI).scale(half, B.h - B.thick, 1), PALE, at(s * (wide / 2 + 0.11)), { yaw: yaw + Math.PI / 2 }); // the arch's ring
  }
  for (let i = 1; i < 14; i++) { // the step lines
    const u = (i / 14 - 0.5) * len;
    kit.put('trim', box(wide - 0.3, 0.02, 0.12), SHADE, axis === 'z' ? [cross, top(u) + 0.012, mid + u] : [mid + u, top(u) + 0.012, cross], { yaw });
  }
}

function drawWaterside(/** @type {Kit} */ kit) {
  for (const [x1, z1, x2, z2] of P.QUAY_EDGES) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    kit.put('kerbs', box(x1 === x2 ? 0.45 : len, 0.12, x1 === x2 ? len : 0.45), P.LOOK.kerb, [(x1 + x2) / 2, 0.06, (z1 + z2) / 2]);
  }
  const J = P.DECKS.jetty;
  for (let z = J.minZ + 0.3; z < J.maxZ; z += 0.55) kit.put('bridges', box(J.maxX - J.minX, 0.1, 0.5), WOOD, [(J.minX + J.maxX) / 2, 0.05, z], { tone: hash01(z, 0, 4) * 2 - 1 });
  drawBridge(kit, P.DECKS.small, 'z');
  for (const b of P.BRIDGES) drawHighBridge(kit, b.deck, b.axis);
  for (const k of P.STAGES) { // the gondola's landings: a few planks on the quay
    const w = k.maxX - k.minX, d = k.maxZ - k.minZ;
    for (let i = 0.2; i < d; i += 0.4) kit.put('bridges', box(w, 0.06, 0.36), WOOD, [(k.minX + k.maxX) / 2, 0.09, k.minZ + i], { tone: hash01(i, w, 5) * 2 - 1 });
  }
  drawWaterEdge(kit);
}

/** A long black rowing boat with its two ends turned up, a red seat and a pale curl at the bow. */
function drawBoat(/** @type {Kit} */ kit, /** @type {(typeof P.BOATS)[number]} */ boat) {
  const { yaw } = boat;
  const at = (/** @type {number} */ u, /** @type {number} */ y) => [boat.x + Math.cos(yaw) * u, y, boat.z - Math.sin(yaw) * u];
  kit.put('boats', box(3, 0.34, 0.9), BLACK, at(0, 0.24), { yaw });
  kit.put('boats', box(2.6, 0.05, 0.62), WOOD, at(0, 0.43), { yaw });
  for (const e of [-1, 1]) {
    kit.put('boats', new THREE.ConeGeometry(0.46, 1.3, 4).scale(0.55, 1, 1), BLACK, at(e * 2.05, 0.38), { roll: -e * 1.32, yaw });
    kit.put('boats', box(0.1, 0.5, 0.08), e > 0 ? LEAD : BLACK, at(e * 2.62, 0.76), { yaw });
  }
  kit.put('boats', new THREE.TorusGeometry(0.16, 0.04, 4, 8, Math.PI * 1.4), LEAD, at(2.62, 1.14), { yaw });
  kit.put('boats', box(0.55, 0.22, 0.5), RED, at(-0.5, 0.56), { yaw });
}

/** The water bus at the jetty: a broad white and green boat with a windowed cabin and a pointed bow. */
function drawWaterBus(/** @type {Kit} */ kit) {
  const { x, z } = P.WATERBUS;
  kit.put('boats', box(5.4, 0.6, 2.1), WHITE, [x, 0.4, z]);
  kit.put('boats', box(5.5, 0.18, 2.2), GREEN, [x, 0.2, z]);
  kit.put('boats', new THREE.CylinderGeometry(1.2, 1.2, 0.6, 3), WHITE, [x + 3.3, 0.4, z], { yaw: Math.PI / 2 });
  kit.put('boats', box(3, 1.2, 1.7), WHITE, [x - 0.4, 1.3, z]);
  kit.put('boats', box(3.4, 0.14, 2), GREEN, [x - 0.4, 1.97, z]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) kit.put('trim', new THREE.PlaneGeometry(0.5, 0.55), GLASS, [x - 1.45 + i * 0.7, 1.4, z + s * 0.87], { yaw: s > 0 ? 0 : Math.PI });
  }
}

function drawLamps(/** @type {Kit} */ kit) {
  for (const l of P.LAMPS) {
    kit.put('poles', cyl(0.06, 0.12, 2.5, 6), BLACK, [l.x, 1.25, l.z]);
    kit.put('poles', box(0.28, 0.34, 0.28), 0xffdc90, [l.x, 2.66, l.z]);
    kit.put('poles', new THREE.ConeGeometry(0.27, 0.2, 4), BLACK, [l.x, 2.93, l.z], { yaw: Math.PI / 4 });
  }
}

/** Far off over the water and round the town: islands, rooftops and a couple of towers in the haze. Beyond the bounds, so nothing here is solid. */
function drawFar(/** @type {Kit} */ kit) {
  /** @type {number[][]} */ const blocks = [];
  for (let i = 0; i < 18; i++) blocks.push([-48 + i * 5.6, 55 + hash01(i, 1, 31) * 4, 3 + hash01(i, 2, 32) * 2.5]); // an island across the lagoon
  for (let i = 0; i < 16; i++) blocks.push([-42 + i * 5.6, -41 - hash01(i, 3, 33) * 5, 5 + hash01(i, 4, 34) * 4]); // the town behind
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) blocks.push([s * (40 + hash01(i, s + 2, 35) * 4), -36 + i * 5.6, 4 + hash01(i, s + 3, 36) * 3]);
  blocks.forEach(([x, z, h], i) => {
    if (z > 0 && z < 13) return; // the grand canal runs on out of the town
    if (Math.abs(x - 20.5) < 5 && z < 0) return; // and so does the side canal
    kit.put('far', box(5.2, h, 4), [0xd9a08c, 0xdcb982, 0xd8cdb4, 0xc98c74][i % 4], [x, h / 2, z]);
    kit.put('far', new THREE.ConeGeometry(3.4, 1.2, 4), ROOF, [x, h + 0.6, z], { yaw: Math.PI / 4 });
    if (Math.abs(x) < 38) farWindows(kit, x, z > 0 ? z - 2 : z + 2, z > 0 ? Math.PI : 0, 5.2, h);
    else farWindows(kit, x - Math.sign(x) * 2.6, z, -Math.sign(x) * (Math.PI / 2), 4, h);
  });
  for (const [x, z, h] of [[-22, 56, 11], [30, -44, 14]]) {
    kit.put('far', box(2.4, h, 2.4), BRICK, [x, h / 2, z]);
    kit.put('far', new THREE.ConeGeometry(1.8, 3.4, 4), COPPER, [x, h + 1.7, z], { yaw: Math.PI / 4 });
  }
  kit.put('far', cyl(3, 3, 6, 12), PALE, [14, 3, 56]);
  kit.put('far', new THREE.SphereGeometry(3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), LEAD, [14, 6, 56]);
}

/** The pale inlaid lines across the square's paving. */
function drawInlay(/** @type {Kit} */ kit) {
  const S = P.SQUARE;
  const flat = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) => kit.put('trim', new THREE.PlaneGeometry(w, d), P.LOOK.inlay, [x, 0.016, z], { pitch: -Math.PI / 2 });
  for (const z of [-18.6, -11, -5, -1.8]) flat((S.minX + S.maxX) / 2, z, S.maxX - S.minX - 1, 0.24);
  for (const x of [-13.8, -9.2, -4.6, 4.6, 9.2, 13.8]) flat(x, (S.minZ + S.maxZ) / 2, 0.24, S.maxZ - S.minZ - 1);
}

ST.b = Object.freeze({
  life: createGondolaLive,
  draw(/** @type {THREE.Scene} */ scene, /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
    const kit = createKit();
    drawWaterside(kit);
    drawInlay(kit);
    drawHouses(kit);
    drawWashing(kit);
    drawPalazzi(kit);
    drawTower(kit);
    drawFront(kit);
    drawArcade(kit);
    drawColumn(kit);
    drawWorkshop(kit);
    for (const boat of P.BOATS) drawBoat(kit, boat);
    drawWaterBus(kit);
    drawLamps(kit);
    drawFar(kit);
    for (const m of kit.meshes()) scene.add(m);
    drawReflections(scene, reducedMotion);
  },
  colliders: () => [],
});
