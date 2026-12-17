// Venice's square and its landmarks (stage b): the dark paving with its pale inlaid pattern, the bell tower, the domed front, the arcade, the two columns, the café tables,
// the well, the flag masts and the lamps. Repeated modules, merged by bucket (venicekit.js); every place is veniceplan.js's. All Venice-inspired and drawn our own way: the
// emblems are cats, and no real building, artwork or brand is copied. No canvas, no Math.random.
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { STONE, PALE, SHADE, GLASS, ROOF, WOOD, BLACK, BRICK, LEAD, COPPER, GOLD, RED, WHITE, GREEN, BLUE, LAMPLIT, SIDES, box, cyl, on, arch, peak } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

const ROSY = 0xd59a86, LIT = 0xf2bd6a, SKYBLUE = 0x6fa8c8, DARKSTONE = 0x6f6a66;

/** A post with no ends (they are hidden in what it stands on and carries): half the triangles of a closed one. */
const tube = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ n) => new THREE.CylinderGeometry(r0, r1, h, n, 1, true);

/** A half ring standing on (x, y, z) facing `yaw`: an arch's moulding, `r` wide each side and `rise` high. */
function ring(/** @type {Kit} */ kit, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number} */ r, /** @type {number} */ rise, /** @type {number} */ thick) {
  kit.put(key, new THREE.TorusGeometry(1, thick / r, 3, 6, Math.PI).scale(r, rise, r), hex, at, { yaw });
}
const disc = (/** @type {Kit} */ kit, /** @type {number} */ hex, /** @type {number[]} */ at, /** @type {number} */ r, yaw = 0, n = 10) => kit.put('trim', new THREE.CircleGeometry(r, n), hex, at, { yaw });

/** A small sitting cat in gold, facing `yaw`, `s` times a metre-ish. */
function goldCat(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ s) {
  kit.put('statue', new THREE.SphereGeometry(0.3 * s, 6, 4).scale(0.85, 1.2, 1), GOLD, [x, y + 0.34 * s, z], { yaw });
  const [hx, , hz] = on(x, 0, z, yaw, 0.14 * s);
  kit.put('statue', new THREE.SphereGeometry(0.21 * s, 6, 4), GOLD, [hx, y + 0.82 * s, hz]);
  for (const side of [-1, 1]) kit.put('statue', new THREE.ConeGeometry(0.08 * s, 0.2 * s, 4), GOLD, on(hx, y + 1.04 * s, hz, yaw, 0, side * 0.11 * s), { yaw });
  kit.put('statue', new THREE.TorusGeometry(0.26 * s, 0.055 * s, 3, 6, Math.PI), GOLD, on(x, y + 0.08 * s, z, yaw, -0.2 * s, 0.14 * s), { yaw, pitch: -Math.PI / 2 });
}

/** The paving: a double frame round the square, a repeated module of squares and diamonds either side of the lane, and a wider star before the domed front. */
function drawPaving(/** @type {Kit} */ kit) {
  const S = P.SQUARE, Y = P.PAVING_Y;
  const strip = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, turn = 0, hex = /** @type {number} */ (P.LOOK.inlay)) => {
    kit.put('trim', new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), hex, [x, Y, z], { yaw: turn });
  };
  /** A square outline `r` from its middle, turned by `turn` (a quarter of a right angle makes a diamond). */
  const outline = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ turn, thick = 0.2) => {
    for (const k of [0, 1, 2, 3]) {
      const a = turn + (k * Math.PI) / 2;
      strip(x + Math.sin(a) * r, z + Math.cos(a) * r, 2 * r + thick, thick, a);
    }
  };
  const mx = (S.minX + S.maxX) / 2, mz = (S.minZ + S.maxZ) / 2, w = S.maxX - S.minX, d = S.maxZ - S.minZ;
  for (const [inset, thick] of [[0.5, 0.34], [1.15, 0.14]]) {
    for (const s of [-1, 1]) {
      strip(mx, mz + s * (d / 2 - inset), w - 2 * inset, thick);
      strip(mx + s * (w / 2 - inset), mz, thick, d - 2 * inset);
    }
  }
  for (const s of [-1, 1]) strip(s * 2.1, mz, 0.26, d - 2.6); // the way up to the doors
  for (const [i, x] of [-13, -8.6, -4.5, 4.5, 8.6, 12.4].entries()) {
    for (const [j, z] of [-4, -8.4, -12.8, -17.2].entries()) {
      if ((i + j) % 2) { outline(x, z, 1.45, Math.PI / 4); outline(x, z, 0.6, 0, 0.14); } else { outline(x, z, 1.5, 0); outline(x, z, 0.8, Math.PI / 4, 0.14); }
      strip(x, z, 0.42, 0.42, Math.PI / 4, (i + j) % 2 ? 0xc59080 : P.LOOK.inlay);
    }
  }
  for (const r of [1.9, 1.35]) outline(0, -18.8, r, Math.PI / 4, 0.18);
  outline(0, -18.8, 1.2, 0, 0.16);
  strip(0, -18.8, 0.9, 0.9, Math.PI / 4, 0xc59080);
}

/** The bell tower: a tall brick shaft with raised ribs, a little marble porch at its foot, an open belfry on columns, an attic with the cat's badge and a green spire. */
function drawTower(/** @type {Kit} */ kit) {
  const { x, z, side: s, shaft } = P.TOWER;
  const h = s / 2;
  kit.put('tower', box(s + 0.6, 0.7, s + 0.6), STONE, [x, 0.35, z]);
  kit.put('tower', box(s, shaft, s), BRICK, [x, shaft / 2, z]);
  for (const yaw of SIDES) {
    for (const u of [-h + 0.14, -0.6, 0.6, h - 0.14]) kit.put('tower', box(0.28, shaft - 0.7, 0.14), BRICK, on(x, shaft / 2 + 0.35, z, yaw, h + 0.05, u), { yaw, tone: 1.4 });
    for (const u of [-1.08, 0, 1.08]) ring(kit, 'tower', 0xc87a5c, on(x, shaft - 1.1, z, yaw, h + 0.07, u), yaw, 0.38, 0.5, 0.09);
    for (const y of [5.4, 8, 10.4]) arch(kit, GLASS, on(x, y, z, yaw, h + 0.02), yaw, 0.28, 0.75);
    // the belfry: dark inside, three arches on slim columns
    arch(kit, DARKSTONE, on(x, shaft + 0.45, z, yaw, h - 0.08, -1), yaw, 0.8, 1.9);
    for (const u of [0, 1]) arch(kit, DARKSTONE, on(x, shaft + 0.45, z, yaw, h - 0.08, u), yaw, 0.8, 1.9);
    for (const u of [-1.5, -0.5, 0.5, 1.5]) kit.put('tower', tube(0.09, 0.11, 1.55, 6), WHITE, on(x, shaft + 1.22, z, yaw, h + 0.04, u));
    for (const u of [-1, 0, 1]) ring(kit, 'tower', WHITE, on(x, shaft + 1.95, z, yaw, h + 0.02, u), yaw, 0.46, 0.46, 0.09);
    disc(kit, PALE, on(x, shaft + 4.15, z, yaw, h - 0.1 + 0.02), 0.62, yaw, 14);
    disc(kit, GOLD, on(x, shaft + 4.08, z, yaw, h - 0.1 + 0.04), 0.3, yaw, 10);
    for (const u of [-0.18, 0.18]) kit.put('trim', new THREE.CircleGeometry(0.15, 3, Math.PI / 2), GOLD, on(x, shaft + 4.36, z, yaw, h - 0.1 + 0.04, u), { yaw });
  }
  // the little porch on the side toward the cat: three arches, four columns and a flat top with a gold cat
  const face = z + h;
  for (const [u, w] of [[-1.05, 0.7], [0, 0.95], [1.05, 0.7]]) {
    arch(kit, WHITE, [x + u, 0.7, face + 0.16], 0, w + 0.22, u ? 1.75 : 2.15);
    arch(kit, u ? SKYBLUE : WOOD, [x + u, 0.7, face + 0.18], 0, w - 0.1, u ? 1.55 : 1.95);
  }
  for (const u of [-1.55, -0.57, 0.57, 1.55]) kit.put('tower', tube(0.08, 0.1, 2.2, 6), ROSY, [x + u, 1.8, face + 0.26]);
  kit.put('tower', box(s - 0.1, 0.22, 0.5), WHITE, [x, 3.02, face + 0.14]);
  kit.put('tower', box(1.7, 0.5, 0.2), PALE, [x, 3.38, face + 0.1]);
  goldCat(kit, x, 3.62, face + 0.12, 0, 0.55);

  for (const y of [shaft + 0.15, shaft + 3.05, shaft + 5.2]) kit.put('tower', box(s + 0.5, 0.3, s + 0.5), PALE, [x, y, z]);
  kit.put('tower', box(s - 0.2, 2.9, s - 0.2), PALE, [x, shaft + 1.45, z]);
  kit.put('tower', box(s - 0.2, 1.9, s - 0.2), BRICK, [x, shaft + 4.15, z]);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.put('tower', new THREE.ConeGeometry(0.22, 0.9, 4), WHITE, [x + dx * h, shaft + 5.8, z + dz * h]);
  kit.put('tower', new THREE.ConeGeometry((s + 0.1) * Math.SQRT1_2, 4.4, 4), COPPER, [x, shaft + 7.55, z], { yaw: Math.PI / 4 });
  kit.put('tower', new THREE.SphereGeometry(0.28, 8, 6), GOLD, [x, shaft + 9.85, z]);
  goldCat(kit, x, shaft + 10.05, z, 0, 0.8);
}

/** One portal of the domed front: a deep pale surround, two stacked columns each side, a gold picture in the arch's head and a wooden door below. */
function portal(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ face, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ pick) {
  const r = w / 2, spring = h - r;
  arch(kit, SHADE, [x, 0, face + 0.03], 0, w + 0.5, h + 0.25);
  arch(kit, GOLD, [x, 0, face + 0.05], 0, w, h);
  ring(kit, 'front', ROSY, [x, spring, face + 0.08], 0, r + 0.16, r + 0.16, 0.12);
  ring(kit, 'front', WHITE, [x, spring, face + 0.12], 0, r - 0.04, r - 0.04, 0.07);
  // the picture: a blue sky, green hills and a round sun or a boat, in little pieces
  arch(kit, SKYBLUE, [x, spring, face + 0.07], 0, w * 0.72, w * 0.36);
  for (const [u, rr, hex] of [[-0.14, 0.13, GREEN], [0.1, 0.17, 0x3f7a58]]) kit.put('trim', new THREE.CircleGeometry(w * rr, 8, 0, Math.PI), hex, [x + u * w, spring + 0.01, face + 0.08]);
  if (pick % 2) disc(kit, 0xf6e27a, [x + w * 0.14, spring + w * 0.24, face + 0.085], w * 0.055);
  else kit.put('trim', new THREE.CircleGeometry(w * 0.09, 3, -Math.PI / 6), RED, [x - w * 0.1, spring + w * 0.22, face + 0.085]);
  kit.put('trim', box(w, 0.16, 0.1), WHITE, [x, spring - 0.06, face + 0.1]); // the lintel
  kit.put('trim', new THREE.PlaneGeometry(w * 0.82, spring - 0.14), DARKSTONE, [x, (spring - 0.14) / 2, face + 0.09]);
  arch(kit, WOOD, [x, 0, face + 0.11], 0, w * 0.56, spring - 0.3);
  kit.put('trim', new THREE.PlaneGeometry(0.05, spring - 0.45), GOLD, [x, (spring - 0.45) / 2, face + 0.12]);
  const tall = (spring - 0.1) / 2;
  for (const s of [-1, 1]) {
    for (const [k, hex] of /** @type {const} */ ([[0, ROSY], [1, WHITE]])) {
      kit.put('front', tube(0.1, 0.12, tall - 0.14, 6), hex, [x + s * (r + 0.17), tall * (k + 0.5), face + 0.22]);
      kit.put('front', box(0.3, 0.14, 0.3), PALE, [x + s * (r + 0.17), tall * (k + 1) - 0.06, face + 0.22]);
    }
  }
}

/** The domed front: five portals, a terrace with a rail and two gold cats, pointed gables with round windows along the top, five lead domes and slim pinnacles. */
function drawFront(/** @type {Kit} */ kit) {
  const { x, z, w, d, h } = P.FRONT;
  const face = z + d / 2;
  kit.put('front', box(w, h, d), PALE, [x, h / 2, z]);
  kit.put('front', box(w + 1.4, 0.18, 1.4), STONE, [x, 0.09, face + 0.7]); // the step
  for (const [i, [u, pw, ph]] of [[-7.9, 2.2, 3.3], [-4.3, 3, 4], [0, 4.3, 4.7], [4.3, 3, 4], [7.9, 2.2, 3.3]].entries()) portal(kit, x + u, face, pw, ph, i);
  // the terrace and its rail
  kit.put('front', box(w + 0.7, 0.22, 0.75), WHITE, [x, 5.06, face + 0.2]);
  for (let u = -w / 2; u <= w / 2 + 0.01; u += 0.5) kit.put('trim', new THREE.PlaneGeometry(0.1, 0.4), WHITE, [x + u, 5.37, face + 0.55]);
  kit.put('trim', box(w + 0.1, 0.09, 0.18), STONE, [x, 5.6, face + 0.5]);
  for (const s of [-1, 1]) goldCat(kit, x + s * 2.35, 5.18, face + 0.3, -s * 0.5, 1);
  // the gables along the top, each with a window and a finial
  for (const [u, gw, gh] of [[-7.9, 2.4, 2], [-4.3, 3.1, 2.4], [0, 4.6, 3.3], [4.3, 3.1, 2.4], [7.9, 2.4, 2]]) {
    peak(kit, PALE, [x + u, 5.2, face + 0.06], 0, gw, gh, 'front');
    ring(kit, 'front', WHITE, [x + u, 5.2 + gh - gw * 0.7, face + 0.1], 0, gw / 2, gw * 0.5, 0.1);
    arch(kit, GOLD, [x + u, 5.5, face + 0.09], 0, gw * 0.46, gw * 0.4);
    arch(kit, GLASS, [x + u, 5.53, face + 0.11], 0, gw * 0.36, gw * 0.33);
    kit.put('front', new THREE.OctahedronGeometry(0.2), GOLD, [x + u, 5.35 + gh, face + 0.06]);
  }
  kit.put('front', box(w + 0.5, 0.3, d + 0.5), STONE, [x, h + 0.15, z]);
  for (const u of [-w / 2 + 0.2, -6.1, -2.25, 2.25, 6.1, w / 2 - 0.2]) {
    kit.put('front', box(0.36, 1.3, 0.36), WHITE, [x + u, h + 0.9, face]);
    kit.put('front', new THREE.ConeGeometry(0.3, 1, 4), STONE, [x + u, h + 2.05, face], { yaw: Math.PI / 4 });
    kit.put('front', new THREE.OctahedronGeometry(0.13), GOLD, [x + u, h + 2.65, face]);
  }
  for (const [u, back, r] of [[-6, 0, 2.2], [0, 0.4, 3.1], [6, 0, 2.2], [-3.4, 2.4, 1.7], [3.4, 2.4, 1.7]]) {
    const top = h + 1.4 + r * 1.2;
    kit.put('front', cyl(r, r, 1.4, 12), PALE, [x + u, h + 0.7, z - back]);
    if (back < 1) for (const a of [-0.9, -0.3, 0.3, 0.9]) arch(kit, GLASS, [x + u + Math.sin(a) * (r + 0.02), h + 0.45, z - back + Math.cos(a) * (r + 0.02)], a, 0.34, 0.7);
    kit.put('domes', new THREE.SphereGeometry(r * 1.04, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1), LEAD, [x + u, h + 1.4, z - back]);
    kit.put('domes', cyl(0.2, 0.3, 0.7, 8), PALE, [x + u, top + 0.2, z - back]);
    kit.put('domes', new THREE.SphereGeometry(0.34, 6, 4).scale(1, 0.85, 1), LEAD, [x + u, top + 0.72, z - back]);
    kit.put('domes', new THREE.ConeGeometry(0.12, 0.6, 6), GOLD, [x + u, top + 1.3, z - back]);
  }
}

/** The spandrel wall over one bay, `bay` wide, its pointed arch cut out of it, 1.5 m from the capitals to the floor above. */
function spandrel(/** @type {number} */ bay) {
  const r = bay / 2 - 0.16;
  const pts = [[-bay / 2, 0], [-r, 0], [-r * 0.92, 0.45], [-r * 0.62, 0.84], [0, 1.2], [r * 0.62, 0.84], [r * 0.92, 0.45], [r, 0], [bay / 2, 0], [bay / 2, 1.5], [-bay / 2, 1.5]];
  return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))), { depth: 0.22, bevelEnabled: false }).translate(0, 0, -0.11);
}

/** The arcade: columns with carved heads, pointed arches with round openings between them, a second row of small windows, a rose-and-white upper wall and lit shops behind. */
function drawArcade(/** @type {Kit} */ kit) {
  const A = P.ARCADE, cols = P.arcadeColumns(), EAST = Math.PI / 2;
  const first = cols[0].z, last = cols[cols.length - 1].z, len = A.maxZ - A.minZ, mid = (A.minZ + A.maxZ) / 2;
  for (const c of cols) {
    kit.put('arcade', box(0.46, 0.18, 0.46), STONE, [c.x, 0.09, c.z]);
    kit.put('arcade', tube(0.15, 0.2, 2.15, 8), WHITE, [c.x, 1.25, c.z]);
    kit.put('arcade', tube(0.3, 0.16, 0.3, 8), PALE, [c.x, 2.45, c.z]); // the capital, flaring up
    kit.put('arcade', box(0.58, 0.1, 0.58), STONE, [c.x, 2.65, c.z]);
  }
  for (let i = 0; i + 1 < cols.length; i++) {
    const z = (cols[i].z + cols[i + 1].z) / 2;
    kit.put('arcade', spandrel(A.bay), PALE, [A.x, 2.7, z], { yaw: EAST });
    // behind the columns: a lit shop window with a striped awning over it
    arch(kit, STONE, [A.x - 1.97, 0, z], EAST, 1.7, 2.45);
    arch(kit, i % 3 === 1 ? WOOD : LIT, [A.x - 1.95, i % 3 === 1 ? 0 : 0.45, z], EAST, 1.4, i % 3 === 1 ? 2.25 : 1.8);
    if (i % 3 !== 1) {
      for (const u of [-0.35, 0.35]) kit.put('trim', new THREE.PlaneGeometry(0.06, 1.7), WOOD, [A.x - 1.94, 1.3, z + u], { yaw: EAST });
      kit.put('trim', new THREE.PlaneGeometry(1.4, 0.07), WOOD, [A.x - 1.935, 1.2, z], { yaw: EAST });
      for (let k = 0; k < 6; k++) { // the awning: slanted stripes with a scalloped edge
        const u = z - 0.75 + k * 0.3, hex = k % 2 ? WHITE : [RED, GREEN, BLUE][Math.floor(i / 3) % 3];
        kit.put('trim', new THREE.PlaneGeometry(0.3, 0.7).rotateX(-1.05), hex, [A.x - 1.65, 2.5, u], { yaw: EAST });
        kit.put('trim', new THREE.CircleGeometry(0.15, 5, Math.PI, Math.PI), hex, [A.x - 1.34, 2.33, u], { yaw: EAST });
      }
    }
    // the upper floor: two small pointed windows to a bay on a slim column
    for (const u of [-0.55, 0.55]) {
      peak(kit, WHITE, [A.x + 0.12, 4.38, z + u], EAST, 0.82, 1.22);
      peak(kit, GLASS, [A.x + 0.14, 4.45, z + u], EAST, 0.6, 1.04);
    }
    kit.put('trim', cyl(0.05, 0.05, 0.8, 5), WHITE, [A.x + 0.18, 4.85, z]);
    for (let k = 0; k < 3; k++) kit.put('trim', new THREE.CircleGeometry(0.16, 4), WHITE, [A.x + 0.115, 5.82, z - 0.9 + k * 0.9], { yaw: EAST }); // diamonds in the brick
  }
  for (const c of cols.slice(1, -1)) { // the round openings over each inner column
    disc(kit, WHITE, [A.x + 0.13, 3.66, c.z], 0.29, EAST, 12);
    for (const [u, v] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) disc(kit, 0x35465a, [A.x + 0.14 + Math.abs(v) * 0.01, 3.66 + v, c.z + u], 0.09, EAST, 8);
  }
  for (const end of [(A.minZ + first) / 2, (last + A.maxZ) / 2]) { // the stubs of wall past the end columns
    const wide = end < mid ? first - A.minZ : A.maxZ - last;
    if (wide > 0.05) kit.put('arcade', box(0.22, 1.5, wide), PALE, [A.x, 3.45, end]);
  }
  kit.put('arcade', box(0.34, 0.16, len), WHITE, [A.x, 4.24, mid]); // the sill along the upper floor
  kit.put('arcade', box(0.2, 1.9, len), 0xdc9f8a, [A.x, 5.15, mid]);
  kit.put('arcade', box(0.3, 0.14, len), WHITE, [A.x, 6.14, mid]);
  for (let u = A.minZ + 0.45; u < A.maxZ; u += 0.9) kit.put('arcade', new THREE.ConeGeometry(0.2, 0.55, 4), WHITE, [A.x, 6.75, u]); // the lacy top
  kit.put('walls', box(4, 6.1, len), 0xd9a96a, [A.x - 4, 3.05, mid]);
  kit.put('walls', box(2.1, 0.2, len), SHADE, [A.x - 1, 4.08, mid]); // the walk's ceiling
  kit.put('roofs', box(6.4, 0.35, len + 0.4), ROOF, [A.x - 2.95, 6.3, mid]);
}

/** The two columns by the water: the winged cat on one, a gold fish on the other (our own take on a city's emblems), both looking south. */
function drawColumns(/** @type {Kit} */ kit) {
  const { x, z, h } = P.COLUMN;
  for (const c of [P.COLUMN, P.COLUMN2]) {
    kit.put('column', box(1.4, 0.3, 1.4), STONE, [c.x, 0.15, c.z]);
    kit.put('column', box(1, 0.3, 1), PALE, [c.x, 0.45, c.z]);
    kit.put('column', cyl(0.24, 0.32, c.h - 0.9, 10), c === P.COLUMN ? SHADE : ROSY, [c.x, (c.h + 0.3) / 2, c.z]);
    kit.put('column', cyl(0.42, 0.25, 0.3, 8), PALE, [c.x, c.h - 0.45, c.z]);
    kit.put('column', box(0.95, 0.3, 0.95), PALE, [c.x, c.h - 0.15, c.z]);
  }
  kit.put('statue', new THREE.SphereGeometry(0.34, 10, 8).scale(0.9, 1.15, 1), GOLD, [x, h + 0.36, z - 0.05]);
  kit.put('statue', new THREE.SphereGeometry(0.25, 10, 8), GOLD, [x, h + 0.9, z + 0.12]);
  for (const s of [-1, 1]) {
    kit.put('statue', new THREE.ConeGeometry(0.09, 0.22, 4), GOLD, [x + s * 0.13, h + 1.17, z + 0.12], { roll: -s * 0.25 });
    kit.put('statue', box(0.12, 0.34, 0.12), GOLD, [x + s * 0.15, h + 0.17, z + 0.26]);
    const wing = new THREE.Shape([[0.14, 0.62], [0.42, 1.02], [0.9, 1.32], [0.84, 1.04], [0.68, 0.98], [0.7, 0.8], [0.5, 0.74], [0.5, 0.56], [0.14, 0.34]].map(([u, v]) => new THREE.Vector2(s * u, v)));
    kit.put('statue', new THREE.ExtrudeGeometry(wing, { depth: 0.08, bevelEnabled: false }), GOLD, [x, h, z - 0.24], { tone: -1 });
  }
  kit.put('statue', new THREE.TorusGeometry(0.3, 0.07, 5, 10, Math.PI), GOLD, [x + 0.3, h + 0.1, z - 0.2], { pitch: -Math.PI / 2 });
  const f = P.COLUMN2; // the fish, tail up, on a gold ball
  kit.put('statue', new THREE.SphereGeometry(0.2, 8, 6), GOLD, [f.x, f.h + 0.2, f.z]);
  kit.put('statue', new THREE.SphereGeometry(0.3, 8, 6).scale(1.7, 0.8, 0.55), GOLD, [f.x, f.h + 0.65, f.z], { roll: 0.2 });
  kit.put('statue', new THREE.ConeGeometry(0.28, 0.4, 4).scale(1, 1, 0.3), GOLD, [f.x - 0.62, f.h + 0.55, f.z], { roll: -Math.PI / 2 - 0.4 });
}

/** One café table: a white cloth, cups, chairs round it and a striped parasol. */
function cafeSet(/** @type {Kit} */ kit, /** @type {(typeof P.CAFES)[number]} */ c, /** @type {number} */ n) {
  const stripe = [RED, GREEN, BLUE, 0xe09a3c][n % 4];
  kit.put('cafe', cyl(0.36, 0.42, 0.14, 8), WHITE, [c.x, 0.6, c.z]);
  kit.put('cafe', tube(0.03, 0.03, 2.2, 4), BLACK, [c.x, 1.1, c.z]);
  kit.put('cafe', new THREE.ConeGeometry(0.27, 0.07, 6, 1, true), BLACK, [c.x, 0.035, c.z]);
  for (const [u, v, hex] of [[0.2, 0.08, WHITE], [-0.18, -0.12, 0xd8734a]]) kit.put('cafe', tube(0.055, 0.045, 0.09, 5), hex, [c.x + u, 0.72, c.z + v]);
  for (let k = 0; k < 8; k++) { // the parasol, a stripe a panel
    const panel = new THREE.ConeGeometry(1.05, 0.42, 1, 1, true, (k * Math.PI) / 4, Math.PI / 4);
    kit.put('cafe', panel, k % 2 ? WHITE : stripe, [c.x, 2.12, c.z]);
    const under = new THREE.ConeGeometry(1.04, 0.4, 1, 1, true, (k * Math.PI) / 4, Math.PI / 4);
    const index = /** @type {THREE.BufferAttribute} */ (under.index);
    under.setIndex(Array.from(index.array).reverse()); // seen from below
    kit.put('cafe', under, k % 2 ? SHADE : stripe, [c.x, 2.11, c.z], { tone: -2 });
  }
  kit.put('cafe', new THREE.OctahedronGeometry(0.07), GOLD, [c.x, 2.38, c.z]);
  for (let k = 0; k < c.chairs; k++) {
    const a = c.turn + (k * Math.PI * 2) / c.chairs, yaw = a + Math.PI; // each chair faces the table
    const sx = c.x + Math.sin(a) * 0.66, sz = c.z + Math.cos(a) * 0.66;
    kit.put('cafe', box(0.34, 0.05, 0.32), WOOD, [sx, 0.36, sz], { yaw });
    for (const u of [-0.14, 0.14]) {
      kit.put('cafe', tube(0.025, 0.025, 0.36, 3), BLACK, on(sx, 0.18, sz, yaw, 0.12, u), { yaw });
      kit.put('cafe', tube(0.025, 0.025, 0.74, 3), BLACK, on(sx, 0.37, sz, yaw, -0.15, u), { yaw });
    }
    for (const y of [0.66]) kit.put('cafe', box(0.34, 0.14, 0.035), WOOD, on(sx, y, sz, yaw, -0.15), { yaw });
  }
}

/** A stone well-head with eight sides and an iron arch over it, as the squares have. */
function drawWell(/** @type {Kit} */ kit) {
  const { x, z } = P.WELL;
  kit.put('column', cyl(0.95, 1.05, 0.14, 8), STONE, [x, 0.07, z]);
  kit.put('column', cyl(0.62, 0.52, 0.66, 8), PALE, [x, 0.47, z]);
  kit.put('column', cyl(0.72, 0.66, 0.14, 8), WHITE, [x, 0.84, z]);
  kit.put('column', cyl(0.52, 0.52, 0.04, 8), BLACK, [x, 0.93, z]);
  kit.put('column', new THREE.TorusGeometry(0.55, 0.035, 3, 8, Math.PI), BLACK, [x, 0.92, z]);
  disc(kit, GOLD, [x, 0.5, z + 0.58], 0.13);
}

/** The three tall masts before the domed front's doors, each with a long two-pointed pennant of our own colours. */
function drawMasts(/** @type {Kit} */ kit) {
  for (const [i, m] of P.MASTS.entries()) {
    kit.put('column', cyl(0.24, 0.34, 0.55, 8), LEAD, [m.x, 0.27, m.z]);
    kit.put('poles', cyl(0.04, 0.07, 5.2, 6), DARKSTONE, [m.x, 3.1, m.z]);
    kit.put('poles', new THREE.SphereGeometry(0.13, 6, 4), GOLD, [m.x, 5.78, m.z]);
    const flag = new THREE.Shape([[0, 0], [1.9, -0.12], [1.35, -0.4], [1.9, -0.7], [0, -0.9]].map(([u, v]) => new THREE.Vector2(u, v)));
    const hex = [RED, GOLD, BLUE][i % 3];
    for (const yaw of [0, Math.PI]) {
      const g = new THREE.ShapeGeometry(flag);
      if (yaw) g.rotateY(Math.PI).translate(1.9, 0, 0); // the back of the same cloth
      kit.put('trim', g, hex, [m.x + 0.05, 5.6, m.z]);
    }
  }
}

/** An iron lamp: a post on a stone foot with rosy glass lanterns, three of them in the square. */
function drawLamps(/** @type {Kit} */ kit) {
  const lantern = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    kit.put('glow', tube(0.17, 0.1, 0.34, 6), LAMPLIT, [x, y, z]);
    kit.put('poles', new THREE.ConeGeometry(0.22, 0.17, 6, 1, true), BLACK, [x, y + 0.25, z]);
    kit.put('poles', new THREE.ConeGeometry(0.1, 0.12, 6, 1, true).rotateX(Math.PI), BLACK, [x, y - 0.2, z]);
  };
  for (const l of P.LAMPS) {
    kit.put('poles', cyl(0.14, 0.2, 0.3, 6), DARKSTONE, [l.x, 0.15, l.z]);
    kit.put('poles', tube(0.05, 0.09, 2.35, 6), BLACK, [l.x, 1.45, l.z]);
    kit.put('poles', tube(0.11, 0.11, 0.07, 6), BLACK, [l.x, 0.85, l.z]);
    const three = l.z < P.SQUARE.maxZ && l.z > P.SQUARE.minZ;
    lantern(l.x, three ? 3 : 2.78, l.z);
    if (three) {
      kit.put('poles', box(0.9, 0.05, 0.05), BLACK, [l.x, 2.3, l.z]);
      for (const s of [-1, 1]) {
        kit.put('poles', new THREE.TorusGeometry(0.16, 0.025, 3, 5, Math.PI), BLACK, [l.x + s * 0.26, 2.3, l.z], { roll: Math.PI });
        lantern(l.x + s * 0.45, 2.52, l.z);
      }
    }
  }
}

export function drawSquare(/** @type {Kit} */ kit) {
  drawPaving(kit);
  drawTower(kit);
  drawFront(kit);
  drawArcade(kit);
  drawColumns(kit);
  for (const [n, c] of P.CAFES.entries()) cafeSet(kit, c, n);
  drawWell(kit);
  drawMasts(kit);
  drawLamps(kit);
}
