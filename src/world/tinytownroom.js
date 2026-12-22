// Tiny Town's room: the child's bedroom round the toy table, far off and soft. Four pale blue walls with a butter dado, a window with curtains on the east wall (the start view looks at it),
// a shelf of books with a glowing lamp on the north wall, a child's drawing on the south wall, a glow round the ceiling lamp, and the floor below. Unlit, low contrast and
// graded colour (no textures, no transparency), all one merged mesh, so the fog softens it into a calm blur. Stage b only (tinytownstageb.js).
import * as THREE from 'three';
import * as P from './tinytownplan.js';
import { createKit, paint, place } from './tinytownkit.js';

export const ROOM = Object.freeze({ x: 120, z: 96, floorY: -9, top: 100 }); // the walls' half-sizes round the table's centre, the floor below the table top, the ceiling
const WALL = 0xd6e4e6, WALL_LOW = 0xc2d4da, DADO = 0xeedaa4, DADO_LOW = 0xdcc48c, WHITE = 0xf8f2e6; // pale blue walls over a butter-yellow dado, so the room reads apart from the cream ceiling
const _a = new THREE.Color(), _b = new THREE.Color();

/** Shades a painted geometry per vertex: f gives each vertex's mix (0..1) between colours a and b. */
function shade(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ a, /** @type {number} */ b, /** @type {(x: number, y: number) => number} */ f) {
  const pos = g.attributes.position, col = g.attributes.color;
  _a.setHex(a); _b.setHex(b);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, f(pos.getX(i), pos.getY(i))));
    col.setXYZ(i, _a.r + (_b.r - _a.r) * t, _a.g + (_b.g - _a.g) * t, _a.b + (_b.b - _a.b) * t);
  }
  return g;
}

/** A flat panel w x h on a wall, in that wall's own frame (u along the wall, v up), graded bottom to top (a to b), or by f when given. */
function panel(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, f = (/** @type {number} */ _x, /** @type {number} */ y) => y / h + 0.5, segs = 1) {
  return shade(paint(new THREE.PlaneGeometry(w, h, segs, segs), a), a, b, f);
}
/** A soft glow: bright in the middle, fading to the edge colour (an ellipse on an 8 x 8 grid, so it has no hard rim). */
const glow = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ inner, /** @type {number} */ outer) => panel(w, h, inner, outer, (x, y) => Math.hypot(x / (w / 2), y / (h / 2)) ** 1.4, 8);

/** The four walls' frames: where u and v go and how far out each wall stands. */
const WALLS = {
  n: { yaw: 0, at: (/** @type {number} */ u, /** @type {number} */ d) => [u, -ROOM.z + d] },
  s: { yaw: Math.PI, at: (/** @type {number} */ u, /** @type {number} */ d) => [-u, ROOM.z - d] },
  e: { yaw: -Math.PI / 2, at: (/** @type {number} */ u, /** @type {number} */ d) => [ROOM.x - d, u] },
  w: { yaw: Math.PI / 2, at: (/** @type {number} */ u, /** @type {number} */ d) => [-ROOM.x + d, -u] },
};
/** Hangs a panel on a wall: centred at u along it and v up, d in front of the plaster (each layer a little further out, so none fight). */
function hang(/** @type {THREE.BufferGeometry} */ g, /** @type {keyof typeof WALLS} */ wall, /** @type {number} */ u, /** @type {number} */ v, d = 0) {
  const W = WALLS[wall], [x, z] = W.at(u, d);
  return place(g, x, v, z, W.yaw);
}

/** The room's merged pieces, in the wall frames. */
function roomPieces() {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const H = ROOM.top - ROOM.floorY, dado = 5;
  // each wall stops half a unit short of its corners, so walls and floor share no points and stay separate pieces (not one box round the table)
  for (const [k, len] of /** @type {[keyof typeof WALLS, number][]} */ ([['n', ROOM.x * 2], ['s', ROOM.x * 2], ['e', ROOM.z * 2], ['w', ROOM.z * 2]])) {
    out.push(hang(panel(len - 1, H, WALL_LOW, WALL, (_x, y) => (y / H + 0.5) * 2.2), k, 0, ROOM.floorY + H / 2));
    out.push(hang(panel(len, dado, DADO_LOW, DADO), k, 0, ROOM.floorY + dado / 2, 0.3));
    out.push(hang(panel(len, 1.6, WHITE, WHITE), k, 0, ROOM.floorY + dado, 0.6)); // the dado rail
    out.push(hang(panel(len, 3, WHITE, 0xe8e0d0), k, 0, ROOM.floorY + 1.5, 0.6)); // the skirting
  }
  // the east window: daylight through it (the start view looks this way), a garden hedge outside, white bars and two curtains
  const wu = -8, wv = 17, ww = 74, wh = 34;
  out.push(hang(glow(ww * 1.9, wh * 1.9, 0xfff6e4, WALL), 'e', wu, wv, 0.15));
  out.push(hang(panel(ww + 4, wh + 4, WHITE, WHITE), 'e', wu, wv, 0.8));
  out.push(hang(panel(ww, wh, 0xdcebf0, 0xa9cbe6), 'e', wu, wv, 1.0));
  out.push(hang(panel(ww, 9, 0x8fb57c, 0xa6c690, (_x, y) => (y / 9 + 0.5) + Math.sin(_x * 0.25) * 0.3), 'e', wu, wv - wh / 2 + 4.5, 1.2)); // the hedge outside
  out.push(hang(panel(2.2, wh, WHITE, WHITE), 'e', wu, wv, 1.4), hang(panel(ww, 2.2, WHITE, WHITE), 'e', wu, wv, 1.4));
  out.push(hang(panel(ww + 10, 2.6, WHITE, 0xe6ddd0), 'e', wu, wv - wh / 2 - 2, 1.6)); // the sill
  for (const s of [-1, 1]) out.push(hang(panel(16, wh + 12, 0xe2a9a0, 0xf0c4b8, (x, y) => (y / (wh + 12) + 0.5) * 0.6 + Math.abs(Math.sin(x * 0.9)) * 0.4, 6), 'e', wu + s * (ww / 2 + 6), wv + 2, 1.8));
  // the north wall's shelf: a long plank on two brackets, a row of books, a toy box, and a little lamp with a warm pool of light on the wall
  const su = -30, sv = 1;
  out.push(hang(glow(48, 34, 0xfff0cc, WALL), 'n', su + 22, sv + 10, 0.15));
  out.push(hang(panel(70, 2, 0xa77a52, 0x8a6444), 'n', su, sv, 0.8));
  for (const b of [-24, 24]) out.push(hang(panel(1.6, 6, 0x8a6444, 0x8a6444), 'n', su + b, sv - 4, 0.7));
  const BOOKS = [0xc8574a, 0x5a7fb4, 0xe0b04c, 0x6b9a62, 0xb47ab0, 0xd88a4a, 0x4f8d9c, 0xc8574a, 0xe8d28c];
  let bu = su - 32;
  for (let i = 0; i < 14; i++) {
    const bw = 2 + ((i * 7) % 5) * 0.4, bh = 8 + ((i * 5) % 4) * 1.5;
    out.push(hang(panel(bw, bh, BOOKS[i % BOOKS.length], BOOKS[(i + 4) % BOOKS.length], (_x, y) => (y / bh + 0.5) * 0.25), 'n', bu + bw / 2, sv + 1 + bh / 2, 1.0));
    bu += bw + 0.3;
  }
  out.push(hang(panel(12, 9, 0xd86a5a, 0xe88a74), 'n', su + 10, sv + 5.5, 1.0)); // the toy box
  out.push(hang(panel(1, 8, 0x8a6444, 0x8a6444), 'n', su + 22, sv + 5, 1.0)); // the lamp's stem
  out.push(hang(panel(9, 6, 0xffe6a8, 0xfff4d4, (x, y) => (y / 6 + 0.5) * 0.7 + Math.abs(x) / 9, 4), 'n', su + 22, sv + 11, 1.2)); // its shade, lit
  // the south wall: a child's drawing in a frame (a sun, a hill, a red house: no writing)
  const du = 10, dv = 12;
  out.push(hang(panel(34, 26, 0xc8a070, 0xb08a60), 's', du, dv, 0.8));
  out.push(hang(panel(30, 22, 0xfbf8ee, 0xfbf8ee), 's', du, dv, 1.0));
  out.push(hang(glow(9, 9, 0xf2c64a, 0xfbf8ee), 's', du + 9, dv + 6, 1.2));
  out.push(hang(panel(30, 7, 0x8fc070, 0x9fca7c), 's', du, dv - 7.5, 1.2));
  out.push(hang(panel(9, 7, 0xd8584a, 0xd8584a), 's', du - 5, dv - 1, 1.4));
  // the ceiling round the lamp: a broad warm glow, and the floor far below the table
  const ceil = paint(new THREE.CircleGeometry(60, 24, 0, Math.PI * 2), P.LOOK.top);
  shade(ceil, 0xfff4dc, P.LOOK.top, (x, y) => Math.hypot(x, y) / 60);
  ceil.rotateX(Math.PI / 2);
  out.push(place(ceil, P.LAMP.x, 69.5, P.LAMP.z));
  const floor = paint(new THREE.PlaneGeometry(ROOM.x * 2, ROOM.z * 2, 1, 1), 0x9a8268);
  floor.rotateX(-Math.PI / 2);
  out.push(place(floor, 0, ROOM.floorY, 0));
  const rug = shade(paint(new THREE.CircleGeometry(70, 24), 0xb98a70), 0xc49a80, 0xa87a62, (x, y) => (Math.hypot(x, y) > 58 ? 1 : 0.2));
  rug.rotateX(-Math.PI / 2);
  out.push(place(rug, 0, ROOM.floorY + 0.2, 0));
  return out;
}

/** The ceiling's lamp (one bright disc far above the north-east, the sun) and the soft room round the table: two meshes. */
export function drawRoom(/** @type {THREE.Scene} */ scene) {
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(9, 28), new THREE.MeshBasicMaterial({ color: P.LOOK.lamp, fog: false }));
  lamp.rotation.x = Math.PI / 2; // faces down
  lamp.position.set(P.LAMP.x, 70, P.LAMP.z);
  lamp.name = 'tinytown:lamp';
  lamp.userData.noMerge = true;
  const kit = createKit('tinytown');
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const g of roomPieces()) kit.put('room', m, g, { noCast: true });
  const [room] = kit.meshes();
  room.receiveShadow = false;
  scene.add(lamp, room);
}
