// Venice's buildings (stage b): the tall narrow houses (veniceplan.js houseUnits) with pointed windows, shutters, balconies, flower boxes, grilles, doors and peeling plaster,
// the washing lines over the lanes, and the old houses that stand straight out of the water where the canals leave town. Repeated modules, merged by bucket (venicekit.js).
// The little variations are hash01 of the piece's own place. No Math.random, no real building copied.
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { PALE, SHADE, GLASS, SHUTTER, ROOF, WOOD, BLACK, BRICK, GREEN, BLUE, WHITE, SIDES, box, cyl, on, arch, peak } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */
const FLOWERS = [0xe0526a, 0xf2b43c, 0xd9467f, 0xf4efe4];
const SHUTTERS = [SHUTTER, 0x5d7f8c, 0x7d4f37];
const DAMP = 0x8f8b78, LIT = 0x8a7454;
const BOX_FACE = [Math.PI / 2, -Math.PI / 2, 0, Math.PI]; // a box's side faces in its own order (+x, -x, then past top and bottom +z, -z)

/** A window: a stone surround, glass (some warm from a lamp inside), a glazing bar and a sill. */
export function windowAt(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
  peak(kit, PALE, on(x, y - 0.08, z, yaw, 0.02), yaw, 0.8, 1.38);
  peak(kit, hash01(x * 5, z * 5 + y, 11) < 0.16 ? LIT : GLASS, on(x, y, z, yaw, 0.035), yaw, 0.6, 1.18);
  kit.put('trim', new THREE.PlaneGeometry(0.05, 0.86), PALE, on(x, y + 0.43, z, yaw, 0.045), { yaw });
  ledge(kit, PALE, on(x, y - 0.1, z, yaw, 0.09), yaw, 0.88, 0.1);
}

/** A sill or a box front: one flat face looking out, so a camera backed into the house sees nothing of it floating there. */
function ledge(/** @type {Kit} */ kit, /** @type {number} */ hex, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number} */ w, /** @type {number} */ h) {
  kit.put('trim', new THREE.PlaneGeometry(w, h), hex, at, { yaw });
}

function flowerBox(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ pick) {
  ledge(kit, WOOD, on(x, y, z, yaw, 0.2), yaw, 0.82, 0.16);
  ledge(kit, GREEN, on(x, y + 0.13, z, yaw, 0.18), yaw, 0.78, 0.12); // the leaves, and heads of flowers in them
  for (let i = -1; i <= 1; i++) kit.put('trim', new THREE.OctahedronGeometry(0.1), FLOWERS[(pick + (i & 1)) % 4], on(x, y + 0.18 + (i ? 0 : 0.03), z, yaw, 0.26, i * 0.25), { yaw: i * 0.7 + 0.4, roll: i * 0.5 });
}

/** A small iron-railed balcony with pots, `wide` metres, its floor at `y`. */
function balcony(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ wide) {
  kit.put('walls', box(wide, 0.12, 0.55), PALE, on(x, y - 0.18, z, yaw, 0.27), { yaw });
  for (const s of [-1, 1]) {
    kit.put('walls', box(0.12, 0.22, 0.4), SHADE, on(x, y - 0.34, z, yaw, 0.2, s * (wide / 2 - 0.2)), { yaw }); // the stone brackets
    kit.put('trim', box(0.05, 0.05, 0.5), BLACK, on(x, y + 0.5, z, yaw, 0.28, s * (wide / 2 - 0.03)), { yaw });
  }
  kit.put('trim', box(wide, 0.06, 0.06), BLACK, on(x, y + 0.5, z, yaw, 0.52), { yaw });
  const n = Math.round(wide / 0.22);
  for (let i = 0; i <= n; i++) kit.put('trim', new THREE.PlaneGeometry(0.045, 0.62), BLACK, on(x, y + 0.19, z, yaw, 0.52, (i / n - 0.5) * (wide - 0.06)), { yaw });
  for (const [i, s] of [-1, 1].entries()) kit.put('trim', new THREE.OctahedronGeometry(0.17), FLOWERS[(i + Math.floor(hash01(x, z, 41) * 4)) % 4], on(x, y + 0.56, z, yaw, 0.4, s * (wide / 2 - 0.25)));
}

/** A patch where the plaster has come away and the brick shows. */
function patch(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
  const shape = new THREE.Shape([[-0.42, 0], [0.3, -0.08], [0.46, 0.3], [0.12, 0.56], [-0.1, 0.42], [-0.36, 0.5]].map(([u, v]) => new THREE.Vector2(u, v)));
  kit.put('trim', new THREE.ShapeGeometry(shape), BRICK, on(x, y, z, yaw, 0.012), { yaw, tone: hash01(x, z, 17) * 2 - 1 });
}

/** The ground floor: an arched door in the middle, barred windows beside it (nothing sticks out at the cat's height). */
function groundFloor(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {boolean} */ door) {
  if (door) {
    arch(kit, PALE, on(x, 0, z, yaw, 0.06), yaw, 1.16, 2.08);
    arch(kit, hash01(x, z, 9) < 0.5 ? WOOD : SHUTTER, on(x, 0, z, yaw, 0.08), yaw, 0.88, 1.9);
    return;
  }
  kit.put('trim', new THREE.PlaneGeometry(0.78, 0.98), PALE, on(x, 1.35, z, yaw, 0.06), { yaw });
  kit.put('trim', new THREE.PlaneGeometry(0.6, 0.8), GLASS, on(x, 1.35, z, yaw, 0.07), { yaw });
  for (const u of [-0.15, 0.15]) kit.put('trim', new THREE.PlaneGeometry(0.04, 0.8), BLACK, on(x, 1.35, z, yaw, 0.08, u), { yaw });
  kit.put('trim', new THREE.PlaneGeometry(0.6, 0.04), BLACK, on(x, 1.35, z, yaw, 0.082), { yaw });
}

/** One face of a house: `wide` metres, its middle at (x, z), looking the way `yaw` does. */
function face(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ wide, /** @type {number} */ h) {
  const cols = Math.max(2, Math.round(wide / 1.55));
  const front = Math.abs(Math.cos(yaw)) > 0.5 ? 0 : 1;
  const railed = wide > 2.4 && hash01(x + yaw, z, 23) < 0.5 ? 4.15 : 0; // the floor with the balcony
  const shutter = SHUTTERS[Math.floor(hash01(x, z + front, 29) * SHUTTERS.length)];
  for (let i = 0; i < cols; i++) {
    const u = ((i + 0.5) / cols - 0.5) * wide;
    const [px, , pz] = on(x, 0, z, yaw, 0, u);
    groundFloor(kit, px, pz, yaw, i === (cols >> 1));
    for (let y = 2.35; y + 1.55 < h; y += 1.8) {
      windowAt(kit, px, y, pz, yaw);
      const k = hash01(px * 3, pz * 3 + y, 5);
      if (k < 0.55) {
        for (const s of [-1, 1]) kit.put('trim', new THREE.PlaneGeometry(0.24, 0.9), shutter, on(px, y + 0.43, pz, yaw, 0.05, s * 0.52), { yaw });
      }
      if (k > 0.45 && k < 0.75 && y !== railed) flowerBox(kit, px, y - 0.2, pz, yaw, Math.floor(k * 37));
    }
  }
  if (railed && railed + 1.55 < h) balcony(kit, x, railed, z, yaw, Math.min(2.6, wide * 0.78));
  if (hash01(x, z + yaw, 31) < 0.6) patch(kit, ...at3(x, 0.55 + hash01(x, z, 32), z, yaw, (hash01(z, x, 33) < 0.5 ? -1 : 1) * (wide / 2 - 0.5)), yaw);
}
const at3 = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ u) => {
  const [a, b, c] = on(x, y, z, yaw, 0, u);
  return /** @type {[number, number, number]} */ ([a, b, c]);
};

/** A flared chimney, the canal town's own. */
function chimney(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ wall) {
  kit.put('roofs', box(0.34, 1.3, 0.34), wall, [x, y + 0.9, z]);
  kit.put('roofs', new THREE.CylinderGeometry(0.4, 0.19, 0.45, 6, 1, true), BRICK, [x, y + 1.75, z]); // no ends: nobody looks down a chimney
}

/** One narrow house. `shared` is the way its party wall looks (nothing is drawn on it). */
export function drawHouse(/** @type {Kit} */ kit, /** @type {{ x: number, z: number, w: number, d: number, h: number, wall: number, shared?: number | null }} */ u, /** @type {number | null} */ hidden = null) {
  const tone = hash01(u.x, u.z, 1) - 0.5;
  // no party wall: a camera backed into a house looks through it, as through any wall, not at the neighbour's blank side
  const body = box(u.w, u.h, u.d), index = /** @type {THREE.BufferAttribute} */ (body.index), side = BOX_FACE.indexOf(u.shared ?? NaN);
  if (side >= 0) body.setIndex(Array.from(index.array).filter((_, i) => Math.floor(i / 6) !== (side < 2 ? side : side + 2)));
  kit.put('walls', body, u.wall, [u.x, u.h / 2, u.z], { tone });
  kit.put('walls', box(u.w + 0.1, 0.45, u.d + 0.1), DAMP, [u.x, 0.225, u.z]); // the damp stone foot
  kit.put('roofs', box(u.w + 0.36, 0.16, u.d + 0.36), PALE, [u.x, u.h + 0.08, u.z]); // the cornice
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
  roof.rotateY(Math.PI / 4);
  roof.scale(u.w + 0.24, 0.95, u.d + 0.24);
  kit.put('roofs', roof, ROOF, [u.x, u.h + 0.63, u.z], { tone });
  chimney(kit, u.x + u.w * 0.24, u.h, u.z + (hash01(u.x, u.z, 2) - 0.5) * u.d * 0.4, u.wall);
  for (const yaw of SIDES) {
    if (u.shared === yaw || hidden === yaw) continue;
    const across = Math.abs(Math.cos(yaw)) > 0.5;
    const [x, , z] = on(u.x, 0, u.z, yaw, (across ? u.d : u.w) / 2);
    if (Math.abs(x) > 30.4 || z < -32.6) continue; // the town's outer backs: nobody can stand there to see them
    face(kit, x, z, yaw, across ? u.w : u.d, u.h);
  }
}
export function drawHouses(/** @type {Kit} */ kit) {
  // the houses west of the arcade stand half a metre off the long house behind it: nobody can see those faces
  for (const u of P.houseUnits()) drawHouse(kit, u, u.x < -20 && u.z > P.ARCADE.minZ && u.z < P.ARCADE.maxZ ? Math.PI / 2 : null);
}

/** Washing hung across a lane, high over the cat's head: a sagging line of shirts, towels, trousers and socks, each pegged at the top. */
export function drawWashing(/** @type {Kit} */ kit) {
  const CLOTH = [WHITE, 0xd98a75, BLUE, WHITE, 0xe0ae5a, 0x7fa08a, 0xc0453a];
  const SHAPES = [
    [[-0.22, 0], [-0.46, -0.16], [-0.34, -0.3], [-0.24, -0.22], [-0.24, -0.72], [0.24, -0.72], [0.24, -0.22], [0.34, -0.3], [0.46, -0.16], [0.22, 0]], // a shirt
    [[-0.3, 0], [-0.3, -0.86], [0.3, -0.86], [0.3, 0]], // a towel
    [[-0.22, 0], [-0.3, -0.9], [-0.06, -0.9], [0, -0.34], [0.06, -0.9], [0.3, -0.9], [0.22, 0]], // trousers
    [[-0.08, 0], [-0.08, -0.38], [-0.24, -0.46], [-0.18, -0.56], [0.08, -0.46], [0.08, 0]], // a sock
  ].map((s) => new THREE.Shape(s.map(([u, v]) => new THREE.Vector2(u, v))));
  for (const [x1, x2, z, y] of P.WASHING) {
    const sag = (/** @type {number} */ t) => y - Math.sin(Math.PI * t) * 0.3;
    for (let i = 0; i < 4; i++) {
      const a = i / 4, c = (i + 1) / 4, run = (x2 - x1) / 4, drop = sag(c) - sag(a);
      kit.put('trim', box(Math.hypot(run, drop), 0.025, 0.025), BLACK, [x1 + (x2 - x1) * ((a + c) / 2), (sag(a) + sag(c)) / 2, z], { roll: Math.atan2(drop, run) });
    }
    const n = Math.floor((x2 - x1) / 0.95);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x1 + t * (x2 - x1), shape = SHAPES[Math.floor(hash01(x, z, 51) * SHAPES.length)];
      const hex = CLOTH[Math.floor(hash01(x, z, 53) * CLOTH.length)], tall = 0.65 + hash01(x, z, 52) * 0.3;
      for (const yaw of [0, Math.PI]) kit.put('trim', new THREE.ShapeGeometry(shape).scale(1, tall, 1), hex, [x, sag(t), z], { yaw });
      for (const yaw of [0, Math.PI]) kit.put('trim', new THREE.PlaneGeometry(0.05, 0.09), WOOD, [x, sag(t), z + (yaw ? -0.012 : 0.012)], { yaw }); // the peg
    }
  }
}

/** The old houses past the town's edge, rising straight out of the grand canal and the side canal, so no canal ends in an empty sky. */
export function drawPalazzi(/** @type {Kit} */ kit) {
  for (const p of P.PALAZZI) {
    const tone = hash01(p.x, p.z, 61) - 0.5;
    kit.put('far', box(p.w, p.h, p.d), p.wall, [p.x, p.h / 2, p.z], { tone });
    kit.put('far', box(p.w + 0.08, 0.5, p.d + 0.08), DAMP, [p.x, 0.25, p.z]);
    kit.put('far', box(p.w + 0.3, 0.16, p.d + 0.3), PALE, [p.x, p.h + 0.08, p.z]);
    const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
    roof.rotateY(Math.PI / 4);
    roof.scale(p.w + 0.2, 0.9, p.d + 0.2);
    kit.put('far', roof, ROOF, [p.x, p.h + 0.6, p.z], { tone });
    // the face on the water: a water door and pointed windows; the face toward town has windows too
    const sides = p.face === 0 || p.face === Math.PI ? [p.face, p.x > 0 ? -Math.PI / 2 : Math.PI / 2] : [p.face, 0];
    for (const yaw of sides) {
      const across = Math.abs(Math.cos(yaw)) > 0.5, wide = across ? p.w : p.d;
      const [x, , z] = on(p.x, 0, p.z, yaw, (across ? p.d : p.w) / 2);
      if (yaw === p.face) peak(kit, 0x2d241d, on(x, 0.04, z, yaw, 0.06), yaw, 1, 1.7);
      for (let y = 2.3; y + 1.4 < p.h; y += 1.8) {
        for (const u of [-wide / 4, wide / 4]) {
          peak(kit, PALE, on(x, y - 0.07, z, yaw, 0.02, u), yaw, 0.74, 1.32);
          peak(kit, GLASS, on(x, y, z, yaw, 0.04, u), yaw, 0.56, 1.14);
        }
      }
    }
  }
}

/** Rows of little windows on a far block's face that looks at the town. */
export function farWindows(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ wide, /** @type {number} */ h) {
  for (let y = 1.4; y + 0.6 < h; y += 1.6) {
    for (const u of [-wide * 0.28, 0, wide * 0.28]) kit.put('far', new THREE.PlaneGeometry(0.45, 0.75), 0x5a6572, on(x, y, z, yaw, 0.02, u), { yaw });
  }
}
