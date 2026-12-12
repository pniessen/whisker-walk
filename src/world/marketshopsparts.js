// The Market's shops, the drawing (docs/market-shops.md): a doorway in the north row of town fronts for each shop (drawFront), and the
// small room behind it (drawRoom), far north of the square. Part of the lazy shops chunk (?shops=1 only): nothing here is in the
// start-up download or the square's own chunk. Pictures only, no letters. Draws no random number and reads no clock.
//
// THE ROOM has three tall walls and a knee-high south one with the doorway (the den's rule: the follow camera sits behind her and may stand over it), all solid (boxes a hand thick, so a wall seen from outside is a wall, never a hole), a doorway in the south one, an open
// top (the follow camera is held inside, marketshopsplan.js camScale), beams across, a pendant lamp, a window, a rug, a counter with the
// shop's goods, shelves, and the shop's own nook: the bakery's oven and warm ledge, the wool shop's balls on the floor, the dairy's basket.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { ROOM, FRONT_Z, DOOR_ZONE } from './marketshopsplan.js';

const WARM = 0xffb860;
const BRASS = 0xc9a040;
/** @param {THREE.Object3D} o @param {number} x @param {number} y @param {number} z @param {number} [ry] */
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
/** @param {number} rt @param {number} rb @param {number} h @param {number} color @param {object} [extra] */
const cyl = (rt, rb, h, color, extra = {}) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 14), litMaterial(color, extra));
/** @param {number} r @param {number} color @param {[number, number, number]} [s] */
const ball = (r, color, s = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), litMaterial(color)); m.scale.set(s[0], s[1], s[2]); return m; };
/** @param {THREE.Object3D} g */
const still = (g) => { g.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; } }); return g; };
const glow = (/** @type {number} */ c, /** @type {number} */ k = 0.9) => ({ emissive: c, emissiveIntensity: k });
// box and rug are the shops' own (upstairsparts.js's and interiors.js's shapes): importing those would add their chunks' names to the square's landing, and the Market's download has no room.
/** @param {number} w @param {number} h @param {number} d @param {number} color @param {object} [extra] */
const box = (w, h, d, color, extra = {}) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), litMaterial(color, extra));
/** A flat rug with a border trim and two woven stripes. @param {number} x @param {number} z @param {number} w @param {number} d @param {number} color */
const rug = (x, z, w, d, color) => {
  const g = new THREE.Group(), border = 0xe8d0a8;
  g.add(at(box(w + 0.3, 0.012, d + 0.3, border), 0, 0.012, 0), at(box(w, 0.02, d, color), 0, 0.02, 0));
  for (const s of [-1, 1]) g.add(at(box(w * 0.92, 0.006, d * 0.08, border), 0, 0.028, s * d * 0.28));
  return at(g, x, 0, z);
};

/** A small thing for a shelf or a counter, standing on y 0. @param {string} kind @param {number} [color] */
export function thing(kind, color = 0xc47a3a) {
  const g = new THREE.Group();
  if (kind === 'loaf') {
    g.add(at(ball(0.13, 0xb8743a, [1.5, 0.8, 0.85]), 0, 0.1, 0));
    for (const x of [-0.07, 0, 0.07]) g.add(at(box(0.012, 0.02, 0.1, 0xe8c48a), x, 0.19, 0, 0.5));
  } else if (kind === 'bun') {
    g.add(at(ball(0.09, 0xc98a48, [1, 0.7, 1]), 0, 0.06, 0));
  } else if (kind === 'wool') {
    g.add(at(ball(0.11, color), 0, 0.11, 0));
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16), litMaterial(color + 0x202020)), 0, 0.11, 0));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16), litMaterial(color + 0x202020)); band.rotation.y = Math.PI / 2; g.add(at(band, 0, 0.11, 0, Math.PI / 2));
  } else if (kind === 'cheese') {
    g.add(at(cyl(0.15, 0.15, 0.12, 0xf0c84a), 0, 0.06, 0));
    g.add(at(cyl(0.025, 0.025, 0.125, 0xd09a28), 0.06, 0.06, 0.04));
  } else if (kind === 'jar') {
    g.add(at(cyl(0.07, 0.07, 0.2, 0xf4efe0, { roughness: 0.4 }), 0, 0.1, 0));
    g.add(at(cyl(0.075, 0.075, 0.03, color), 0, 0.215, 0));
  } else { // a wooden toy: a block with a ball on it
    g.add(at(box(0.16, 0.16, 0.16, color), 0, 0.08, 0));
    g.add(at(ball(0.07, 0xe2433a), 0, 0.23, 0));
  }
  return still(g);
}

/** A shelf: a plank on two brackets, `n` things along it. @param {number} x @param {number} y @param {number} z @param {number} w @param {number} ry @param {string} kind @param {number[]} colors */
function shelf(x, y, z, w, ry, kind, colors, n = Math.round(w / 0.3)) {
  const g = new THREE.Group();
  g.add(at(box(w, 0.045, 0.3, 0x8a5a32), 0, 0, 0));
  for (const s of [-1, 1]) g.add(at(box(0.04, 0.2, 0.22, 0x6a4a2a), s * (w / 2 - 0.12), -0.12, -0.03));
  for (let i = 0; i < n; i++) { const t = thing(kind, colors[i % colors.length]); g.add(at(t, -w / 2 + (w * (i + 0.5)) / n, 0.0225, 0)); }
  return still(at(g, x, y, z, ry));
}

/** The goods of a shop, by trade: [kind, colours]. */
const GOODS = /** @type {Record<string, [string, number[]]>} */ ({
  bakery: ['loaf', [0xb8743a]], wool: ['wool', [0xe2433a, 0x4a9ad0, 0xf2c14e, 0x6ac46a, 0xb86ac4]], dairy: ['cheese', [0xf0c84a]],
});

/** The picture on a sign (a loaf, a ball of wool, a cheese): drawn about its own origin, about 0.6 m across. @param {string} emblem */
export function emblem(emblem) {
  const g = new THREE.Group();
  if (emblem === 'loaf') {
    g.add(ball(0.3, 0xb8743a, [1.35, 0.62, 0.6]));
    for (const x of [-0.18, 0, 0.18]) g.add(at(box(0.03, 0.14, 0.05, 0xf0d29a), x, 0.1, 0.17, 0.5));
  } else if (emblem === 'wool') {
    g.add(ball(0.27, 0xe2566a));
    for (const [rx, ry] of [[0, 0], [0, 1.1], [1.57, 0.4]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 6, 20), litMaterial(0xf08a98)); t.rotation.set(rx, ry, 0); g.add(t); }
    for (const s of [-1, 1]) { const n = cyl(0.016, 0.016, 0.7, 0xe8d8b0); n.rotation.z = s * 0.9; n.position.set(s * 0.05, -0.02, 0.22); g.add(n); }
  } else {
    const wheel = cyl(0.3, 0.3, 0.22, 0xf0c84a); wheel.rotation.x = Math.PI / 2; g.add(wheel);
    for (const [x, y] of [[0.1, 0.08], [-0.12, -0.06], [0.04, -0.14]]) { const h = cyl(0.04, 0.04, 0.24, 0xcf9420); h.rotation.x = Math.PI / 2; g.add(at(h, x, y, 0)); }
    g.add(at(box(0.3, 0.3, 0.24, 0x4a3426), 0.2, 0.15, 0, 0.8));
  }
  return still(g);
}

// ---- the doorway in the square's north row ----------------------------------------------------------------------------------------
/** A shop's doorway, standing against the north row's face: a painted bay over the town front, an open door, lit windows, a striped awning, a sign, a step and a mat. @param {import('./marketshopsplan.js').Shop} shop */
export function drawFront(shop) {
  const g = new THREE.Group();
  g.name = `marketShopFront:${shop.id}`;
  const T = shop.trim, W = shop.wall;
  g.add(at(box(3.7, 3.9, 0.1, W), 0, 1.95, 0.12));
  g.add(at(box(3.7, 0.5, 0.12, shop.trim), 0, 0.25, 0.14)); // the plinth
  for (const s of [-1, 1]) g.add(at(box(0.24, 3.9, 0.2, T), s * 1.82, 1.95, 0.2));
  // the open doorway: a warm dark inside, jambs and a lintel, the leaf swung out to the square on its hinge
  g.add(at(box(1.0, 2.15, 0.04, 0x2a1a10, glow(WARM, 0.55)), 0, 1.075, 0.2));
  for (const s of [-1, 1]) g.add(at(box(0.12, 2.3, 0.16, T), s * 0.56, 1.15, 0.22));
  g.add(at(box(1.24, 0.14, 0.16, T), 0, 2.3, 0.22));
  const leaf = new THREE.Group();
  leaf.add(at(box(0.92, 2.1, 0.06, T), 0.46, 1.05, 0));
  leaf.add(at(box(0.5, 0.6, 0.02, 0xffe2a0, glow(0xffd890, 0.5)), 0.46, 1.6, 0.04));
  g.add(at(leaf, -0.5, 0, 0.24, -1.15));
  // two lit windows with goods on the sill
  for (const s of [-1, 1]) {
    const x = s * 1.17;
    g.add(at(box(1.0, 1.2, 0.03, 0xffe2a0, glow(0xffd070, 0.7)), x, 1.5, 0.19));
    for (const [w, h, px, py] of [[1.12, 0.07, 0, 0.6], [1.12, 0.07, 0, -0.6], [0.07, 1.2, -0.5, 0], [0.07, 1.2, 0.5, 0], [0.04, 1.2, 0, 0]]) g.add(at(box(w, h, 0.07, T), x + px, 1.5 + py, 0.22));
    g.add(at(box(1.2, 0.08, 0.3, T), x, 0.86, 0.3));
    const [kind, colors] = GOODS[shop.id];
    for (let i = 0; i < 3; i++) g.add(at(thing(kind, colors[(i + (s > 0 ? 2 : 0)) % colors.length]), x - 0.3 + i * 0.3, 0.9, 0.34));
  }
  // the sign: a painted board over the door with the shop's picture, and a lantern on a bracket
  g.add(at(box(3.4, 0.62, 0.14, T), 0, 3.0, 0.24));
  g.add(at(box(3.1, 0.46, 0.04, shop.awning[1]), 0, 3.0, 0.32));
  g.add(at(emblem(shop.emblem), 0, 3.0, 0.42));
  g.add(at(box(0.04, 0.04, 0.5, 0x2a2420), 1.5, 2.6, 0.5));
  g.add(at(box(0.16, 0.24, 0.16, 0xffe2a0, glow(WARM, 0.9)), 1.5, 2.45, 0.7));
  // the awning over the windows, the stripes sloping down to the front
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1, k = i % 3;
    const a = at(box(0.36, 0.05, 0.9, shop.awning[k % 2]), s * (0.95 + k * 0.36 - 0.1), 2.55, 0.62);
    a.rotation.x = 0.42;
    g.add(a);
    g.add(at(box(0.36, 0.2, 0.04, shop.awning[k % 2]), a.position.x, 2.3, 1.0));
  }
  g.add(at(box(1.7, 0.1, 0.5, 0x9a9284), 0, 0.05, 0.5)); // the step
  g.add(at(box(1.0, 0.03, 0.7, shop.rug), 0, 0.015, DOOR_ZONE.z - FRONT_Z - 0.07 + 0.1)); // the mat, where she stands to go in
  g.position.set(shop.door.x, 0, FRONT_Z + 0.07);
  return still(g);
}

// ---- the room ----------------------------------------------------------------------------------------------------------------------
/** The shop's room, local to its middle (the caller places the group); `parts` gives the live bits: the bell, the nap glow, the oven's glow, the wool balls. @param {import('./marketshopsplan.js').Shop} shop */
export function drawRoom(shop) {
  const g = new THREE.Group();
  g.name = `marketShop:${shop.id}`;
  const { halfX: hx, halfZ: hz, wallH: H, wallT: T, doorW } = ROOM;
  const wall = shop.wall, trim = shop.trim;
  // the floor, boards running north-south
  g.add(at(box(hx * 2 + T * 2, 0.2, hz * 2 + T * 2, shop.floor, glow(shop.floor, 0.32)), 0, -0.1, 0)); // a little self-light: a matte floor seen low would take the sky's grey
  for (let i = 1; i < 12; i++) g.add(at(box(0.03, 0.012, hz * 2, 0x6a4a2a), -hx + (i * hx * 2) / 12, 0.004, 0));
  // four solid walls, the south one with the doorway
  g.add(at(box(hx * 2 + T * 2, H, T, wall), 0, H / 2, -hz - T / 2));
  for (const s of [-1, 1]) g.add(at(box(T, H, hz * 2 + T * 2, wall), s * (hx + T / 2), H / 2, 0));
  const half = (hx + T - doorW / 2);
  for (const s of [-1, 1]) g.add(at(box(half, ROOM.southH, T, wall), s * (doorW / 2 + half / 2), ROOM.southH / 2, hz + T / 2)); // the south wall is knee-high (the den's rule: the follow camera sits behind her)
  for (const s of [-1, 1]) g.add(at(box(0.14, ROOM.southH + 0.08, T + 0.06, trim), s * (doorW / 2), (ROOM.southH + 0.08) / 2, hz + T / 2)); // the door's jambs, knee-high with the wall: nothing tall for the camera to look through
  g.add(at(box(hx * 2 + T * 2, 0.2, 0.22, 0x6a4a2a), 0, H - 0.1, hz + T / 2)); // and the beam over it, where the bell hangs
  g.add(at(box(doorW + 0.4, 2.4, 0.05, 0xfff2c8, glow(0xfff2c8, 0.9)), 0, 1.2, hz + T + 0.9)); // the bright street beyond
  // skirting and a picture rail round the three inner walls
  for (const [w, d, x, z] of [[hx * 2, 0.05, 0, -hz + 0.03], [0.05, hz * 2, hx - 0.03, 0], [0.05, hz * 2, -hx + 0.03, 0]]) {
    g.add(at(box(w, 0.18, d, trim), x, 0.09, z));
    g.add(at(box(w, 0.06, d, trim), x, 2.15, z));
  }
  for (const z of [-1.4, 0.2, 1.6]) g.add(at(box(hx * 2 + T, 0.2, 0.22, 0x6a4a2a), 0, H - 0.1, z)); // beams across the open top
  // the pendant lamp, to one side of the camera's line to the counter
  g.add(at(box(0.02, 0.8, 0.02, 0x2a2420), 1.6, H - 0.5, -0.3));
  g.add(at(cyl(0.06, 0.3, 0.22, shop.awning[0]), 1.6, H - 1.0, -0.3));
  g.add(at(ball(0.08, 0xfff0c0, [1, 1, 1]), 1.6, H - 1.08, -0.3));
  /** @type {THREE.Mesh} */ (g.children[g.children.length - 1]).material = litMaterial(0xfff0c0, glow(0xfff0c0, 1.2));
  // the window in the east wall, sunlit
  const win = new THREE.Group();
  win.add(at(box(0.04, 1.2, 1.1, 0xcfe8f6, glow(0xbfe0f4, 0.8)), 0, 0, 0));
  for (const [h, d, y, z] of [[0.07, 1.25, 0.6, 0], [0.07, 1.25, -0.6, 0], [1.2, 0.07, 0, -0.55], [1.2, 0.07, 0, 0.55], [1.2, 0.04, 0, 0], [0.04, 1.1, 0, 0]]) win.add(at(box(0.07, h, d, trim), -0.02, y, z));
  g.add(at(win, hx - 0.04, 1.55, -0.1));
  // a rug, the counter and its goods, the keeper's shelves
  g.add(rug(0, 0.9, 2.6, 1.7, shop.rug));
  const c = shop.counter;
  g.add(at(box(c.w, 0.92, 0.72, trim), c.x, 0.46, -1.55));
  g.add(at(box(c.w + 0.12, 0.06, 0.84, 0xe8d6b0), c.x, 0.95, -1.55));
  const [kind, colors] = GOODS[shop.id];
  for (let i = 0; i < 4; i++) g.add(at(thing(kind, colors[i % colors.length]), c.x - c.w / 2 + 0.4 + i * ((c.w - 0.8) / 3), 0.98, -1.4));
  g.add(shelf(-1.6 - 0.3, 1.95, -hz + 0.17, 1.6, 0, kind, colors));
  g.add(shelf(1.6 + 0.3, 2.35, -hz + 0.17, 1.6, 0, kind, colors));
  g.add(shelf(-hx + 0.17, 1.45, 1.4, 1.2, Math.PI / 2, kind, colors));
  g.add(shelf(-hx + 0.17, 1.05, 1.4, 1.2, Math.PI / 2, shop.id === 'wool' ? 'toy' : 'jar', [0xd9566a, 0x4a9ad0, 0x6ac46a]));
  g.add(shelf(hx - 0.17, 1.2, 1.4, 1.2, -Math.PI / 2, kind, colors));
  // the nook: where she naps (a cushion, and a glow that warms while she does), and what is special to the shop
  const nap = shop.nap;
  const cushion = new THREE.Group();
  cushion.add(at(cyl(0.46, 0.5, 0.14, shop.awning[0]), 0, 0.07, 0));
  cushion.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 8, 20), litMaterial(shop.awning[0])), 0, 0.14, 0));
  cushion.children[1].rotation.x = Math.PI / 2;
  g.add(at(cushion, nap.x, 0, nap.z));
  const napGlow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0, depthWrite: false }));
  napGlow.rotation.x = -Math.PI / 2;
  g.add(at(napGlow, nap.x, 0.03, nap.z));
  /** @type {THREE.Mesh | null} */ let ovenGlow = null;
  if (shop.id === 'bakery') { // a brick oven in the west wall, its mouth glowing, a broad warm ledge along its foot
    g.add(at(box(0.6, 1.7, 1.8, 0xa65a44), -hx + 0.3, 0.85, nap.z));
    g.add(at(box(0.55, 0.3, 2.3, 0x8a4a38), -hx + 0.28, 0.15, nap.z));
    g.add(at(box(0.7, 0.18, 2.0, 0x6a4a3a), -hx + 0.33, 1.78, nap.z));
    ovenGlow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.8), litMaterial(0x2a1208, glow(0xff7a20, 1.1)));
    g.add(at(ovenGlow, -hx + 0.62, 0.78, nap.z));
    g.add(at(cyl(0.12, 0.12, 0.5, 0x4a4a4e), -hx + 0.3, 2.05, nap.z));
  } else if (shop.id === 'wool') { // a basket of wool, a rack of skeins on the north wall
    const basket = cyl(0.4, 0.34, 0.34, 0xb98a52);
    g.add(at(basket, 2.0, 0.17, 1.85));
    for (let i = 0; i < 4; i++) g.add(at(thing('wool', [0xe2433a, 0x6ac46a, 0xf2c14e, 0x4a9ad0][i]), 1.85 + (i % 2) * 0.2, 0.3, 1.78 + (i >> 1) * 0.16));
  } else { // the dairy: churns by the counter, a basket of straw by the window
    for (const x of [-2.5, -2.15]) { g.add(at(cyl(0.16, 0.2, 0.72, 0xc9ccd2, { metalness: 0.5, roughness: 0.4 }), x, 0.36, -1.9)); g.add(at(cyl(0.14, 0.14, 0.05, 0x8a8e96), x, 0.74, -1.9)); }
    g.add(at(cyl(0.5, 0.42, 0.22, 0xb98a52), nap.x, 0.11, nap.z + 0.0));
  }
  // the bell on the door: a brass bell on a spring arm, over the doorway, rung by the live
  const bell = new THREE.Group();
  bell.add(at(box(0.015, 0.5, 0.015, 0x2a2420), 0, -0.25, 0));
  bell.add(at(cyl(0.03, 0.12, 0.15, BRASS, { metalness: 0.7, roughness: 0.3 }), 0, -0.58, 0));
  bell.add(at(ball(0.035, 0x6a4a1a), 0, -0.68, 0));
  bell.scale.setScalar(0.75);
  g.add(at(bell, 0.5, H - 0.2, hz + 0.15));
  // the shop's wool on the floor, to bat about (the wool shop's balls; the live rolls them)
  const balls = shop.balls.map((b) => { const m = ball(0.16, b.color); for (const [rx, ry] of [[0, 0], [0, 1.57]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 16), litMaterial(b.color + 0x303030)); t.rotation.set(rx, ry, 0); m.add(t); } g.add(m); return m; });
  g.visible = false;
  return { group: still(g), parts: { bell, napGlow, ovenGlow, balls } };
}
