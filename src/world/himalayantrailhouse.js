// Himalayan Trail, the village's two buildings drawn as built things, not boxes: the tea house on a coursed stone plinth with lime-washed walls, timber corner posts and an eave band,
// framed door and windows with shutters, a gabled roof that overhangs, and a stone chimney; the yak shed of vertical planks on a stone footing under a low roof held down by stones.
// Same footprints as before (the colliders in himalayantrailplan.js do not move). Plain shapes, no sign, no script, no ornament. No random number, no clock.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const STONE = [0x8a8278, 0x9b9186, 0x7c756c, 0xa69c8e]; // the plinth's courses
const WASH = 0xe6dfcc, TIMBER = 0x6e5440, DARK = 0x2a1c14, ROOF = 0x5a4c46, SHUTTER = 0x3f6a72, GLOW = 0xe8c070, PLANK = [0x7a5f44, 0x6c5440, 0x846a4e];

/** @param {K.Kit} kit @param {K.Mats} M @param {string} key @param {number[]} b [x, y, z, w, h, d] @param {number} hex @param {number} [jitter] @param {{ yaw?: number, pitch?: number, roll?: number }} [turn] */
function block(kit, M, key, [x, y, z, w, h, d], hex, jitter = 0, turn = {}) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, turn), hex, jitter));
}

/** A gable end: a flat triangle prism `w` wide (along x), `h` tall, `t` thick, its base at y, centred on x, z. */
function gable(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ t) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(x, y, z - t / 2);
  return g;
}

/** The tea house at T (its floor at T.y), 3.8 m square, door to +z where the trail comes in. */
export function drawTeaHouse(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, y: number }} */ T) {
  const { x, z, y } = T, W = 3.8, h = W / 2;
  // the plinth: two courses of stone, each course a ring of blocks of mixed tone, a little proud of the wall
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const c = STONE[(i + row * 2) % 4], j = hash01(i, row, 61) - 0.5;
      block(kit, M, 'rock', [x - h + 0.475 + i * 0.95 + row * 0.2 - 0.1, y + 0.18 + row * 0.36, z + h + 0.03, 0.93, 0.34, 0.1], c, j);
      block(kit, M, 'rock', [x - h + 0.475 + i * 0.95 - row * 0.2 + 0.1, y + 0.18 + row * 0.36, z - h - 0.03, 0.93, 0.34, 0.1], c, -j);
      block(kit, M, 'rock', [x + h + 0.03, y + 0.18 + row * 0.36, z - h + 0.475 + i * 0.95 + row * 0.2 - 0.1, 0.1, 0.34, 0.93], STONE[(i + row + 1) % 4], j);
      block(kit, M, 'rock', [x - h - 0.03, y + 0.18 + row * 0.36, z - h + 0.475 + i * 0.95 - row * 0.2 + 0.1, 0.1, 0.34, 0.93], STONE[(i + row + 3) % 4], -j);
    }
  }
  block(kit, M, 'wood', [x, y + 1.1, z, W, 2.2, W], WASH, 0.08); // the lime-washed walls (the plinth's stones stand proud of their foot)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(kit, M, 'wood', [x + sx * (h - 0.02), y + 1.3, z + sz * (h - 0.02), 0.18, 1.8, 0.18], TIMBER, 0.15); // corner posts
  for (const sz of [-1, 1]) block(kit, M, 'wood', [x, y + 2.25, z + sz * (h + 0.02), W + 0.1, 0.16, 0.1], TIMBER, 0.1); // the eave band, front and back
  for (const sx of [-1, 1]) block(kit, M, 'wood', [x + sx * (h + 0.02), y + 2.25, z, 0.1, 0.16, W + 0.1], TIMBER, 0.1); // and on the sides
  // the door, framed, on the trail side
  block(kit, M, 'dark', [x, y + 0.95, z + h + 0.04, 0.9, 1.6, 0.05], DARK);
  block(kit, M, 'wood', [x, y + 1.8, z + h + 0.07, 1.25, 0.14, 0.1], TIMBER); // lintel
  for (const s of [-1, 1]) block(kit, M, 'wood', [x + s * 0.55, y + 0.95, z + h + 0.06, 0.1, 1.7, 0.08], TIMBER);
  block(kit, M, 'rock', [x, y + 0.06, z + h + 0.35, 1.3, 0.12, 0.6], STONE[1], 0.1); // the door step (a flat stone, under the cat's step height)
  // windows: a lit pane in a dark frame, shutters folded back, a sill; one on the front beside the door, one on each side
  /** @type {[number, number, number][]} */ const wins = [[x + 1.15, z + h, 0], [x + h, z, Math.PI / 2], [x - h, z + 0.6, -Math.PI / 2]];
  for (const [wx, wz, yaw] of wins) {
    const ox = Math.sin(yaw), oz = Math.cos(yaw), tx = Math.cos(yaw), tz = -Math.sin(yaw);
    const at = (/** @type {number} */ along, /** @type {number} */ out) => [wx + tx * along + ox * out, wz + tz * along + oz * out];
    const [px, pz] = at(0, 0.04); block(kit, M, 'light', [px, y + 1.35, pz, 0.62, 0.62, 0.04], GLOW, 0, { yaw });
    const [fx, fz] = at(0, 0.06); block(kit, M, 'dark', [fx, y + 1.35, fz, 0.72, 0.08, 0.04], DARK, 0, { yaw });
    for (const s of [-1, 1]) { const [sx, sz] = at(s * 0.56, 0.06); block(kit, M, 'cloth', [sx, y + 1.35, sz, 0.34, 0.72, 0.04], SHUTTER, 0.1, { yaw }); }
    const [lx, lz] = at(0, 0.1); block(kit, M, 'wood', [lx, y + 0.99, lz, 0.86, 0.07, 0.16], TIMBER, 0, { yaw });
  }
  // the roof: a gable at each end, two overhanging pitches over a ridge beam (ridge along x)
  const rise = 1.15, eave = y + 2.33, pitch = Math.atan2(rise, h), run = Math.hypot(h + 0.45, rise * (h + 0.45) / h);
  for (const sx of [-1, 1]) kit.put('wood', M.paint, K.paint(K.place(gable(0, 0, 0, W, rise, 0.1), x + sx * (h - 0.05), eave, z, { yaw: Math.PI / 2 }), WASH, 0.06));
  for (const s of [-1, 1]) {
    const cz = z + s * (h + 0.45 - (h + 0.45) / 2), cy = eave + rise - (rise * (h + 0.45) / h) / 2 + 0.06;
    block(kit, M, 'roof', [x, cy, cz, W + 0.7, 0.1, run], ROOF, 0.12, { pitch: s * pitch });
  }
  block(kit, M, 'wood', [x, eave + rise + 0.07, z, W + 0.8, 0.14, 0.16], TIMBER, 0.1); // the ridge beam
  // a stone chimney through the back pitch, with a flat cap
  for (let i = 0; i < 4; i++) block(kit, M, 'rock', [x - 1.1, eave + 0.55 + i * 0.32, z - 0.9, 0.56, 0.3, 0.56], STONE[i % 4], hash01(i, 2, 62) - 0.5);
  block(kit, M, 'rock', [x - 1.1, eave + 1.86, z - 0.9, 0.72, 0.08, 0.72], STONE[2], 0);
}

/** The yak shed at S (floor at y): three plank walls on a stone footing, open to +z, a low roof weighted with stones, straw and a hay bale. */
export function drawYakShed(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number }} */ S, /** @type {number} */ y) {
  // the footing: a course of stones under each wall
  for (let i = 0; i < 4; i++) block(kit, M, 'rock', [S.x - 1.125 + i * 0.75, y + 0.16, S.z - 1.25, 0.73, 0.32, 0.22], STONE[i % 4], hash01(i, 0, 63) - 0.5);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) block(kit, M, 'rock', [S.x + sx * 1.45, y + 0.16, S.z - 0.83 + i * 0.83, 0.22, 0.32, 0.81], STONE[(i + 2) % 4], hash01(i, sx, 64) - 0.5);
  // vertical planks, mixed tone, standing on the footing
  for (let i = 0; i < 10; i++) block(kit, M, 'wood', [S.x - 1.35 + i * 0.3, y + 1.06, S.z - 1.25, 0.28, 1.48, 0.12], PLANK[i % 3], hash01(i, 1, 65) - 0.5);
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) block(kit, M, 'wood', [S.x + sx * 1.45, y + 1.06, S.z - 1.05 + i * 0.3, 0.12, 1.48, 0.28], PLANK[(i + 1) % 3], hash01(i, sx + 3, 65) - 0.5);
  for (const sx of [-1, 1]) block(kit, M, 'wood', [S.x + sx * 1.45, y + 1.0, S.z + 1.2, 0.16, 2.0, 0.16], TIMBER, 0.1); // the front posts
  block(kit, M, 'wood', [S.x, y + 1.86, S.z + 1.2, 3.1, 0.14, 0.14], TIMBER, 0.1); // the front beam
  block(kit, M, 'roof', [S.x, y + 2.0, S.z, 3.4, 0.12, 3.0], ROOF, 0.2, { pitch: 0.16 });
  for (let i = 0; i < 5; i++) block(kit, M, 'rock', [S.x - 1.2 + i * 0.6, y + 2.1 + (hash01(i, 5, 66) - 0.5) * 0.04, S.z - 0.6 + (i % 2) * 0.9, 0.28, 0.18, 0.26], STONE[i % 4], 0.3, { yaw: i }); // stones holding the roof down
  block(kit, M, 'light', [S.x, y + 0.03, S.z, 2.6, 0.04, 2.2], 0xc9ae6a); // straw on the floor
  block(kit, M, 'light', [S.x + 0.6, y + 0.3, S.z - 0.7, 1.0, 0.55, 0.6], 0xd0b46a, 0.3); // a hay bale
}
