// TUMBLEFORD: THE TOWN. The three false-front timber boxes (porch awnings the cat walks under, never onto), the Depot platform and its canopy, the rail siding and the tall water tank on stilts.
// Plain geometry from tumblefordplan.js's numbers, gathered by colour into a few merged meshes (tumblefordkit.js). No wall, roof or tank is climbable and none has a perch.
import * as THREE from 'three';
import * as P from './tumblefordplan.js';
import { box, pole, run, face } from './tumblefordkit.js';

/** @typedef {import('./tumblefordkit.js').Ctx} Ctx */
const L = P.LOOK;
const DARK = 0x5c452d, PLANK = 0xa68558, CREAM = 0xe8dcc0, BLUE = 0x5b86a8, GLASS = 0x6f8fa4, DOOR = 0x6d4d33;

/** Each building's wall colour: timber, a warmer cream, timber again. */
const WALL = Object.freeze({ store: L.timber, milkbar: 0xb59a6e, lostfound: 0x9a7b55 });

/** Solid props beyond the plan's list, as { x, z, r } circles: the store's two barrels and the siding's buffer stop (she walks round them; the plan's own colliders are tumblefordColliders()). */
export function propColliders() {
  const store = P.BUILDINGS.find((b) => b.id === 'store');
  const out = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  if (store) for (const dx of BARREL_DX) out.push({ x: store.x + dx, z: store.z + store.d / 2 + 0.46, r: 0.3 });
  for (const dz of [-0.7, 0, 0.7]) out.push({ x: P.SIDING.toX + 0.5, z: P.SIDING.z + dz, r: 0.35 });
  return out;
}
const BARREL_DX = [-2.6, -1.9];

/** One false-front building facing south onto the street: body, taller front with plank lines, door, two windows, a sign and a braced porch awning. */
function drawBuilding(/** @type {Ctx} */ c, /** @type {typeof P.BUILDINGS[number]} */ b) {
  const fz = b.z + b.d / 2; // the front wall's plane
  const wall = WALL[/** @type {keyof typeof WALL} */ (b.id)] ?? L.timber;
  box(c, 'wall', wall, b.w, 3.2, b.d, b.x, 1.6, b.z, {}, 0.3);
  box(c, 'trim', 0x6b5a48, b.w + 0.3, 0.3, b.d + 0.3, b.x, 0.15, b.z); // a stone footing, so it stands on the ground
  box(c, 'front', wall, b.w + 0.2, 4.6, 0.22, b.x, 2.3, fz + 0.12, {}, -0.2); // the false front, taller than the roof behind it
  box(c, 'trim', DARK, b.w + 0.5, 0.16, 0.36, b.x, 4.64, fz + 0.12); // its cap
  for (let px = -b.w / 2 + 0.6; px < b.w / 2; px += 0.9) box(c, 'trim', DARK, 0.05, 4.4, 0.03, b.x + px, 2.3, fz + 0.24); // plank lines
  box(c, 'roof', L.roof, b.w, 0.14, b.d, b.x, 3.27, b.z, {}, 0.2);
  const door = b.x; // the door in the middle, a window each side
  box(c, 'door', DOOR, 1.1, 2.1, 0.06, door, 1.05, fz + 0.27);
  for (const wx of [b.x - b.w * 0.33, b.x + b.w * 0.33]) {
    box(c, 'trim', DARK, 1.5, 1.2, 0.05, wx, 1.7, fz + 0.26);
    box(c, 'glass', GLASS, 1.3, 1.0, 0.05, wx, 1.7, fz + 0.29);
  }
  box(c, 'roof', L.roof, b.w + 0.4, 0.1, 1.7, b.x, 2.88, fz + 1.05, { pitch: 0.14 }, 0.2); // the porch awning, sloping away from the wall
  for (const sx of [-1, 1]) box(c, 'trim', DARK, 0.08, 0.08, 1.5, b.x + sx * (b.w / 2 - 0.5), 2.3, fz + 0.9, { pitch: -0.6 }); // a brace each end: no post to stand in the boardwalk
  box(c, 'sign', BLUE, b.w * 0.5 + 0.2, 1.0, 0.05, b.x, 3.75, fz + 0.26);
  box(c, 'sign', CREAM, b.w * 0.5, 0.8, 0.06, b.x, 3.75, fz + 0.28);
}

/** What each sign shows (a picture, never lettering): a barrel, a glass of milk, a cat's head for lost pets. */
function drawSignIcon(/** @type {Ctx} */ c, /** @type {typeof P.BUILDINGS[number]} */ b) {
  const z = b.z + b.d / 2 + 0.33;
  if (b.id === 'store') {
    c.kit.put('icon', c.M.paint, paintCyl(0xa5733f, 0.2, 0.2, 0.5, b.x, 3.75, z, 8));
    box(c, 'icon', DARK, 0.44, 0.04, 0.02, b.x, 3.9, z + 0.14); box(c, 'icon', DARK, 0.44, 0.04, 0.02, b.x, 3.6, z + 0.14);
  } else if (b.id === 'milkbar') {
    c.kit.put('icon', c.M.paint, paintCyl(0xfaf6ea, 0.2, 0.15, 0.5, b.x, 3.75, z, 10));
    box(c, 'icon', BLUE, 0.3, 0.08, 0.02, b.x, 3.88, z + 0.14);
  } else {
    face(c, 'icon', 0x3a2c20, new THREE.CircleGeometry(0.24, 10), b.x, 3.72, z + 0.02);
    for (const sx of [-1, 1]) face(c, 'icon', 0x3a2c20, new THREE.ConeGeometry(0.1, 0.22, 3), b.x + sx * 0.15, 3.98, z + 0.02);
  }
}

/** A cylinder painted one colour, upright at (x, y, z) (the sign icons, the tank, the barrels). */
function paintCyl(/** @type {number} */ hex, /** @type {number} */ rTop, /** @type {number} */ rBot, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ seg) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  g.translate(x, y, z);
  return paintGeo(g, hex);
}
const paintGeo = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.attributes.position.count, col = new Float32Array(n * 3), k = new THREE.Color(hex);
  for (let i = 0; i < n; i++) { col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return ng;
};

/** The porch things: barrels and a hay bale at the store, two stools at the milk bar, a bench and the lost-pet notices at the Lost-and-Found, and the plain tin star on its hook. */
function drawPorches(/** @type {Ctx} */ c) {
  for (const b of P.BUILDINGS) {
    const fz = b.z + b.d / 2, pz = fz + 0.46; // flush to the wall, inside the wall circles' reach
    if (b.id === 'store') {
      for (const dx of BARREL_DX) c.kit.put('barrels', c.M.paint, paintCyl(0x7d5a38, 0.22, 0.24, 0.8, b.x + dx, 0.4, pz, 9));
      box(c, 'hay', 0xd9bf6b, 0.95, 0.5, 0.5, b.x + 2.9, 0.25, pz, { yaw: 0.05 }, 0.5);
      box(c, 'hay', 0xcdb360, 0.9, 0.5, 0.5, b.x + 3.0, 0.75, pz, { yaw: -0.08 }, -0.4);
    } else if (b.id === 'milkbar') {
      for (const dx of [-3.4, -2.6]) { pole(c, 'stool', 0x6d4d33, 0.04, 0.5, b.x + dx, pz); box(c, 'stool', 0xb8362a, 0.34, 0.07, 0.34, b.x + dx, 0.55, pz); }
    } else {
      box(c, 'bench', PLANK, 1.5, 0.08, 0.36, b.x - 2.1, 0.5, pz);
      for (const sx of [-0.6, 0.6]) box(c, 'bench', DARK, 0.08, 0.5, 0.3, b.x - 2.1 + sx, 0.25, pz);
      for (let i = 0; i < 3; i++) { box(c, 'paper', CREAM, 0.36, 0.46, 0.015, b.x + 1.2 + i * 0.5, 1.5, fz + 0.28, { roll: (i - 1) * 0.06 }); box(c, 'paper', 0x6d4d33, 0.12, 0.1, 0.01, b.x + 1.2 + i * 0.5, 1.5, fz + 0.29); } // lost-pet notices: a drawn animal, no words
    }
    drawSignIcon(c, b);
  }
  const s = P.TIN_STAR; // a plain six-point tin star on a hook: two triangles, no lettering, no circle tips
  box(c, 'trim', DARK, 0.06, 0.2, 0.06, s.x, 2.8, s.z - 0.02);
  face(c, 'star', 0xc9ced2, new THREE.CircleGeometry(0.3, 3), s.x, 2.55, s.z, { roll: Math.PI / 2 });
  face(c, 'star', 0xc9ced2, new THREE.CircleGeometry(0.3, 3), s.x, 2.55, s.z + 0.005, { roll: -Math.PI / 2 });
}

/** The Depot: a plank platform, a canopy on two posts over a bench, a lamp post, and the 30 m rail siding to its buffer stop. */
function drawDepot(/** @type {Ctx} */ c) {
  const D = P.DEPOT;
  box(c, 'deck', PLANK, D.w, 0.05, D.d, D.x, 0.025, D.z, {}, 0.3);
  for (let i = 0; i <= D.w; i += 1) box(c, 'trim', 0x8a6a4a, 0.04, 0.052, D.d, D.x - D.w / 2 + i, 0.027, D.z); // plank joins
  const cx = D.x - D.w / 2 + 0.6; // a bench at the platform's west end, back to the plain (no roof over her: the camera sits behind her here)
  box(c, 'bench', PLANK, 0.4, 0.08, 1.6, cx - 0.2, 0.5, D.z); box(c, 'bench', DARK, 0.06, 0.45, 1.6, cx - 0.45, 0.75, D.z);
  for (const dz of [-0.6, 0.6]) box(c, 'bench', DARK, 0.3, 0.45, 0.08, cx - 0.2, 0.25, D.z + dz);
  pole(c, 'post', DARK, 0.05, 2.8, D.x + D.w / 2 - 0.3, D.z - D.d / 2 + 0.2);
  box(c, 'lamp', 0xf3e2a0, 0.25, 0.32, 0.25, D.x + D.w / 2 - 0.3, 2.95, D.z - D.d / 2 + 0.2);
  box(c, 'roof', L.roof, 0.4, 0.06, 0.4, D.x + D.w / 2 - 0.3, 3.18, D.z - D.d / 2 + 0.2);
  const S = P.SIDING; // two plain rails and sleepers: decoration, never a collider
  for (const dz of [-0.72, 0.72]) run(c, 'rail', 0x6a6a68, S.fromX, S.z + dz, S.toX, S.z + dz, 0.12, 0.07, 0.07);
  for (let x = S.fromX; x <= S.toX; x += 0.8) box(c, 'sleeper', 0x6d4d33, 0.16, 0.08, 2.0, x, 0.04, S.z);
  box(c, 'post', DARK, 0.3, 0.8, 2.0, S.toX + 0.5, 0.4, S.z); box(c, 'post', 0xb8362a, 0.12, 0.2, 1.6, S.toX + 0.28, 0.6, S.z); // the buffer stop
}

/** The water tank on four stilts, braced and hooped, with a cone roof and a spout, seen from below and never climbed (no ladder, no perch). */
function drawTank(/** @type {Ctx} */ c) {
  const T = P.TANK, cx = T.x, cz = T.z;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.kit.put('legs', c.M.paint, paintGeo(tilted(0.14, 3.7, cx + sx * 1.5, 1.85, cz + sz * 1.5, sx * 0.04, -sz * 0.04), DARK));
  for (const y of [1.2, 2.6]) { run(c, 'legs', DARK, cx - 1.5, cz - 1.5, cx + 1.5, cz - 1.5, y, 0.08, 0.1); run(c, 'legs', DARK, cx - 1.5, cz + 1.5, cx + 1.5, cz + 1.5, y, 0.08, 0.1); run(c, 'legs', DARK, cx - 1.5, cz - 1.5, cx - 1.5, cz + 1.5, y, 0.08, 0.1); run(c, 'legs', DARK, cx + 1.5, cz - 1.5, cx + 1.5, cz + 1.5, y, 0.08, 0.1); }
  box(c, 'legs', PLANK, 3.6, 0.14, 3.6, cx, 3.7, cz); // the floor under the tank
  c.kit.put('tank', c.M.paint, paintCyl(0x9a7a52, 2.0, 2.0, 2.6, cx, 5.0, cz, 14));
  for (const y of [3.95, 4.9, 5.85]) c.kit.put('hoop', c.M.paint, paintCyl(0x3e3a36, 2.06, 2.06, 0.1, cx, y, cz, 14));
  c.kit.put('roof', c.M.paint, paintGeo(new THREE.ConeGeometry(2.25, 1.0, 14).translate(cx, 6.8, cz), L.roof));
  pole(c, 'legs', 0x3e3a36, 0.1, 1.5, cx + 1.9, cz, 0.1, 3.0, 6); // the downpipe from the tank's side
  box(c, 'legs', 0x3e3a36, 0.9, 0.16, 0.16, cx + 2.35, 3.0, cz); // the spout, high over the Depot footpath's side
}

/** A leaning post: a box w square and h tall at (x, y, z), leaned by roll and pitch. */
function tilted(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ roll, /** @type {number} */ pitch) {
  const g = new THREE.BoxGeometry(w, h, w);
  g.rotateZ(roll); g.rotateX(pitch); g.translate(x, y, z);
  return g;
}

/** The whole built town into the kit. */
export function drawTown(/** @type {Ctx} */ c) {
  for (const b of P.BUILDINGS) drawBuilding(c, b);
  drawPorches(c);
  drawDepot(c);
  drawTank(c);
}

export { paintGeo, paintCyl, tilted };
