// Himalayan Trail, stage b: the drawn pieces of the place. The trail's rock (a slab of stone under every strip of the walk's ground, a round under every landing, so the legs stand up out of the gorge and every
// edge is a wall to the eye as it is to the walk), the painted rim lines, the rope bridge (planks, hand ropes, hangers, posts), the village (tea house with its cloth awning, yak shed, pen fence, drying line, firewood),
// the lookout bench, the marked step on leg 3, the side stream and its plank log (on the gorge floor), the junipers and boulders, and the far ridges (unnamed flat cards with white caps, their haze painted in).
// Fills ST.b when it loads (himalayantrailstages.js); himalayantrail.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number, no clock.
// Respect rules (the spec): no prayer flags, no sacred objects, plain unmarked cloth in mixed colours with no fixed order, no people.
import * as THREE from 'three';
import { ST } from './himalayantrailstages.js';
import * as P from './himalayantrailplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createHimalayantrailLife } from './himalayantraillife.js';
import { rockSlab, rockDrum } from './himalayantrailrock.js';
import { paintTrailGround, withTrailGround } from './himalayantrailgroundkit.js';

const G = P.HIMALAYANTRAIL_GROUND;
const L = P.LOOK;
const TOP = { strip: 0.02, disc: 0.035, landing: 0.05 }; // how far a drawn top stands over the ground's number, so two tops meeting never fight for a pixel
const CLOTH = [0xc8503c, 0xe6dcc4, 0x3f7c86, 0xd9a23c, 0x7a4a6a, 0xe6dcc4, 0x5f8a50]; // plain cloth, mixed, no fixed order and no print

/** A solid under a sloping strip: the top quad (a painted trail) and its four sides down to `bot` (rock), as two flat-shaded geometries. */
function slab(/** @type {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, width: number }} */ k, /** @type {number} */ bot, /** @type {number} */ lift) {
  const len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), nx = (-(k.z1 - k.z0) / len) * (k.width / 2), nz = ((k.x1 - k.x0) / len) * (k.width / 2);
  const V = [[k.x0 + nx, k.y0 + lift, k.z0 + nz], [k.x0 - nx, k.y0 + lift, k.z0 - nz], [k.x1 - nx, k.y1 + lift, k.z1 - nz], [k.x1 + nx, k.y1 + lift, k.z1 + nz]];
  const B = V.map(([x, , z]) => [x, bot, z]);
  const c = [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2 + bot / 2, (k.z0 + k.z1) / 2];
  const make = (/** @type {number[][][]} */ quads) => {
    /** @type {number[]} */ const pos = [];
    const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d) => {
      const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
      const out = n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]) >= 0;
      pos.push(...a, ...(out ? b : d), ...(out ? d : b));
    };
    for (const [a, b, d, e] of quads) { tri(a, b, d); tri(a, d, e); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  return { top: make([[V[0], V[1], V[2], V[3]]]), sides: make([0, 1, 2, 3].map((i) => [V[i], V[(i + 1) % 4], B[(i + 1) % 4], B[i]])) };
}

/** A round landing: a column from the gorge floor to `y`, its top painted. */
function drumAt(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, r: number, y: number }} */ d, /** @type {number} */ topHex, /** @type {number} */ salt, /** @type {number} */ lift = TOP.disc) {
  kit.put('rock', M.paint, rockDrum(d, P.PIT, d.y, salt)); // the walls stop at the walk's own height (as before), only the painted top stands over it
  kit.put('trail', M.paint, K.paint(K.place(new THREE.CircleGeometry(d.r, 30), d.x, d.y + lift, d.z, { pitch: -Math.PI / 2 }), topHex, hash01(d.z, d.x, salt) - 0.5));
}

function drawTrailRock(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.trailStrips().forEach((k, i) => {
    const s = slab(k, P.PIT, TOP.strip);
    kit.put('trail', M.paint, K.paint(s.top, L.path, hash01(k.x0, k.z0, 5) - 0.5));
    s.sides.dispose(); kit.put('rock', M.paint, rockSlab(k, P.PIT, TOP.strip, i));
    // the rim line: a darker painted band along both edges of a leg (not at the bends, where the landings are), so the edge reads in every picture (flat, laid on the trail: a stone curb here would be a thing she could stand in)
    const leg = i < 10; // the first ten strips are the three legs
    const len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0);
    if (!leg || len < 5) return;
    const ux = (k.x1 - k.x0) / len, uz = (k.z1 - k.z0) / len, trim = 1.6, f0 = trim / len, f1 = 1 - trim / len;
    const yAt = (/** @type {number} */ f) => k.y0 + (k.y1 - k.y0) * f;
    for (const side of [-1, 1]) {
      const o = side * (k.width / 2 - 0.16);
      const band = { x0: k.x0 + ux * trim - uz * o, z0: k.z0 + uz * trim + ux * o, y0: yAt(f0), x1: k.x0 + ux * (len - trim) - uz * o, z1: k.z0 + uz * (len - trim) + ux * o, y1: yAt(f1), width: 0.32 };
      kit.put('trail', M.paint, K.paint(slab(band, P.PIT, TOP.strip + 0.012).top, L.rock, 0.1));
    }
  });
  const S = P.SHELF, W = P.WEST_RIM_LANDING, F = P.FAR_LOOKOUT_DISC;
  drumAt(kit, M, S, L.ground, 1);
  drumAt(kit, M, W, L.ground, 2);
  drumAt(kit, M, F, L.ground, 3);
  P.landings().forEach((d, i) => drumAt(kit, M, d, L.path, 10 + i, TOP.landing));
  const V = P.VILLAGE_FLAT, s = slab({ x0: V.x0, z0: V.z0, y0: V.y, x1: V.x1, z1: V.z1, y1: V.y, width: V.width }, P.PIT, 0);
  kit.put('trail', M.paint, K.paint(s.top, L.ground, 0));
  s.sides.dispose(); kit.put('rock', M.paint, rockSlab({ x0: V.x0, z0: V.z0, y0: V.y, x1: V.x1, z1: V.z1, y1: V.y, width: V.width }, P.PIT, 0, 40));
}

/** One rope between two points in the (x, y) plane at depth z. */
function rope(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ z, /** @type {number} */ r = 0.045) {
  const len = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax);
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r, r, len, 5, 1), (ax + bx) / 2, (ay + by) / 2, z, { roll: a - Math.PI / 2 }), 0x8a7a5a, 0));
}

function drawBridge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BRIDGE, run = B.toX - B.fromX, slope = Math.atan2(1, run), deckY = (/** @type {number} */ x) => 5 + (x - B.fromX) / run;
  const planks = Math.round(run / 0.5);
  for (let i = 0; i < planks; i++) {
    const x = B.fromX + (i + 0.5) * (run / planks);
    kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(run / planks - 0.05, 0.08, B.deck), x, deckY(x) - 0.04 + 0.02, B.z, { roll: slope }), L.timber, hash01(i, 3, 41) - 0.5));
  }
  for (const side of [-1, 1]) {
    const z = B.z + side * (B.deck / 2 + 0.1);
    const pts = Array.from({ length: 8 }, (_, i) => { const t = i / 7, x = B.fromX + t * run; return [x, deckY(x) + 1.0 - 0.4 * 4 * t * (1 - t)]; });
    for (let i = 1; i < pts.length; i++) rope(kit, M, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], z);
    for (const [x, y] of pts.slice(1, -1)) kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.04, y - deckY(x), 0.04), x, (y + deckY(x)) / 2, z), 0x8a7a5a, 0)); // hangers
    for (const x of [B.fromX, B.toX]) kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.2, 1.5, 0.2), x, deckY(x) + 0.55, z), L.timber, 0.3));
    rope(kit, M, B.fromX, deckY(B.fromX) - 0.18, B.toX, deckY(B.toX) - 0.18, B.z + side * 0.45, 0.07); // the carrying cables under the planks
  }
}

function box(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number[]} */ [x, y, z, w, h, d], /** @type {number} */ hex, /** @type {number} */ jitter = 0, /** @type {number} */ yaw = 0) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, { yaw }), hex, jitter));
}

function drawVillage(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const T = P.TEA_HOUSE, y = T.y;
  box(kit, M, 'wood', [T.x, y + 1.1, T.z, 3.8, 2.2, 3.8], L.timber, 0.2);
  kit.put('roof', M.paint, K.paint(K.place(new THREE.ConeGeometry(3.1, 1.2, 4), T.x, y + 2.8, T.z, { yaw: Math.PI / 4 }), 0x6a5a4e, 0.1));
  box(kit, M, 'dark', [T.x, y + 0.85, T.z + 1.92, 0.95, 1.7, 0.06], 0x2a1c14); // the door, on the side the trail comes to
  box(kit, M, 'light', [T.x + 1.92, y + 1.3, T.z, 0.06, 0.6, 0.8], 0xe8c070); // a lit window
  box(kit, M, 'wood', [T.x - 1.1, y + 3.3, T.z - 0.9, 0.5, 1.1, 0.5], 0x5a4a40, 0.1); // the stove's chimney
  CLOTH.slice(0, 3).forEach((c, i) => kit.put('cloth', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.0, 0.04, 1.3), T.x + (i - 1) * 1.02, y + 2.15, T.z + 2.5, { pitch: 0.38 }), [CLOTH[0], CLOTH[1], CLOTH[3]][i], 0))); // the awning: three panels of plain cloth
  box(kit, M, 'wood', [T.x - 1.6, y + 1.0, T.z + 3.0, 0.1, 2.0, 0.1], L.timber); box(kit, M, 'wood', [T.x + 1.6, y + 1.0, T.z + 3.0, 0.1, 2.0, 0.1], L.timber);

  const S = P.YAK_SHED;
  box(kit, M, 'wood', [S.x, y + 0.9, S.z - 1.25, 3.0, 1.8, 0.14], L.timber, -0.2); // the back wall
  box(kit, M, 'wood', [S.x - 1.45, y + 0.9, S.z, 0.14, 1.8, 2.5], L.timber, 0.1); box(kit, M, 'wood', [S.x + 1.45, y + 0.9, S.z, 0.14, 1.8, 2.5], L.timber, 0.1);
  kit.put('roof', M.paint, K.paint(K.place(new THREE.BoxGeometry(3.4, 0.12, 3.0), S.x, y + 2.0, S.z, { pitch: 0.16 }), 0x6a5a4e, 0.2));
  box(kit, M, 'light', [S.x, y + 0.03, S.z, 2.6, 0.04, 2.2], 0xc9ae6a); // straw on the floor
  box(kit, M, 'light', [S.x + 0.6, y + 0.3, S.z - 0.7, 1.0, 0.55, 0.6], 0xd0b46a, 0.3);

  const f = P.FIREWOOD;
  [4, 3, 2].forEach((n, row) => { for (let i = 0; i < n; i++) kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 6), f.x + (i - (n - 1) / 2) * 0.27, f.y + 0.14 + row * 0.24, f.z, { pitch: Math.PI / 2 }), 0x8a6a4a, hash01(i, row, 52) - 0.5)); });

  const posts = P.penPosts();
  for (const p of posts) box(kit, M, 'wood', [p.x, P.PEN.y + 0.5, p.z, 0.14, 1.0, 0.14], L.timber, hash01(p.x, p.z, 53) - 0.5);
  posts.forEach((p, i) => posts.slice(i + 1).forEach((q) => {
    const d = Math.hypot(p.x - q.x, p.z - q.z);
    if (d < 0.95 || d > 1.05) return;
    for (const h of [0.4, 0.8]) box(kit, M, 'wood', [(p.x + q.x) / 2, P.PEN.y + h, (p.z + q.z) / 2, Math.abs(p.x - q.x) + 0.06, 0.07, Math.abs(p.z - q.z) + 0.06], 0x8a6e4e, 0.2);
  }));

  const [a, b] = P.DRYING_POSTS;
  for (const p of [a, b]) box(kit, M, 'wood', [p.x, P.DRYING_LINE.y + 0.95, p.z, 0.12, 1.9, 0.12], L.timber);
  box(kit, M, 'wood', [(a.x + b.x) / 2, P.DRYING_LINE.y + 1.7, a.z, b.x - a.x, 0.03, 0.03], 0x8a7a5a);
  CLOTH.forEach((c, i) => { const h = 0.5 + hash01(i, 1, 54) * 0.5, x = a.x + 0.3 + i * 0.44; box(kit, M, 'cloth', [x, P.DRYING_LINE.y + 1.68 - h / 2, a.z, 0.36, h, 0.02], c, 0); }); // bunting-sized cloth, mixed colours, no print
}

function drawBenchAndStep(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BENCH, y = 5;
  box(kit, M, 'wood', [B.x, y + 0.45, B.z, 1.6, 0.08, 0.46], L.timber, 0.2);
  box(kit, M, 'wood', [B.x, y + 0.8, B.z - 0.22, 1.6, 0.3, 0.06], L.timber, 0.1);
  for (const dx of [-0.65, 0.65]) box(kit, M, 'wood', [B.x + dx, y + 0.22, B.z, 0.08, 0.44, 0.4], 0x5a4630);
  // the washed-out step on leg 3: a darkened band across the trail with stepping stones (she walks over it; the leap is a later slice's press)
  const g = P.GAP, gy = G.y(g.x, g.z) + 0.07;
  box(kit, M, 'dark', [g.x, gy, g.z, g.len, 0.04, 1.9], 0x4b3a2c);
  [[-0.8, 0.3], [0, -0.25], [0.8, 0.2]].forEach(([dx, dz], i) => box(kit, M, 'rock', [g.x + dx, gy + 0.04, g.z + dz, 0.62, 0.07, 0.5], 0x9b8a78, hash01(i, 2, 55) - 0.5, hash01(i, 3, 56)));
}

function drawGorgeFloor(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const S = P.STREAM, y = P.PIT + 0.05;
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(S.maxX - S.minX, S.maxZ - S.minZ), (S.minX + S.maxX) / 2, y, (S.minZ + S.maxZ) / 2, { pitch: -Math.PI / 2 }), L.water, 0), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(1.6, S.maxZ - S.minZ), (S.minX + S.maxX) / 2, y + 0.01, (S.minZ + S.maxZ) / 2, { pitch: -Math.PI / 2 }), 0xb8d4cc, 0), { noCast: true });
  const log = P.PLANK_LOG; // resting across the stream bed (its balance crossing is a later slice's press)
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.2, log.len, 7), log.x, P.PIT + 0.3, log.z, { roll: Math.PI / 2 }), L.timber, 0.2));
  for (const k of P.junipersScatter()) kit.put('leaves', M.paint, K.paint(K.blob(k.x, G.y(k.x, k.z) + 0.3 * k.s, k.z, 0.6 * k.s, 70 + Math.round(k.x), { detail: 1, squash: 0.75 }), L.juniper, hash01(k.x, k.z, 57) - 0.5));
  for (let i = 0; i < 26; i++) { // boulders on the gorge floor, none on the trail or the stream
    const x = -40 + hash01(i, 1, 60) * 80, z = -34 + hash01(i, 2, 61) * 68, s = 0.5 + hash01(i, 3, 62) * 1.1;
    if (G.y(x, z) > P.PIT || P.inWater(x, z)) continue;
    kit.put('rock', M.paint, K.paint(K.blob(x, P.PIT + 0.3 * s, z, s, 90 + i, { detail: 0, squash: 0.7 }), L.rock, hash01(i, 4, 63) - 0.5));
  }
}

/** The near mountains: truncated cones of rock round the box (the trail is on a mountainside, not a desert), higher peaks capped white; none inside the bounds, none over the trail's view of the sky. */
function drawMassifs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  /** @type {number[][]} */ const spots = [];
  for (let i = 0; i < 9; i++) spots.push([-84 + i * 21 + hash01(i, 1, 80) * 8, -66 - hash01(i, 2, 80) * 16, 26 + hash01(i, 3, 80) * 10, 24 + hash01(i, 4, 80) * 22]); // the north range
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) spots.push([sx * (68 + hash01(i, 5, sx + 80) * 14), -40 + i * 24 + hash01(i, 6, 80) * 8, 20 + hash01(i, 7, 80) * 8, 12 + hash01(i, 8, sx + 80) * 18]); // the flanks
  for (let i = 0; i < 6; i++) spots.push([-70 + i * 28 + hash01(i, 9, 80) * 8, 78 + hash01(i, 10, 80) * 8, 20 + hash01(i, 11, 80) * 6, 8 + hash01(i, 12, 80) * 10]); // low hills behind the foot
  spots.forEach(([x, z, r, h], i) => {
    const shade = hash01(i, 13, 80) - 0.5;
    kit.put('massif', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.3, r, h, 6, 1), x, P.PIT + h / 2, z, { yaw: hash01(i, 14, 80) * 3 }), 0x8d8076, shade * 0.6));
    if (h > 36) kit.put('massif', M.paint, K.paint(K.place(new THREE.ConeGeometry(r * 0.3, h * 0.14, 6), x, P.PIT + h + h * 0.07 - 0.1, z, { yaw: hash01(i, 14, 80) * 3 }), L.snow, 0));
  });
}

/** The far ridges: unnamed flat cards round the place, each a jagged skyline with a white cap on its peaks, the distance's haze painted into the colours (they take no fog). */
function drawRidges(/** @type {K.Kit} */ kit, /** @type {THREE.Material} */ far) {
  const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
  [{ d: 150, h: 40, haze: 0.5 }, { d: 185, h: 58, haze: 0.72 }].forEach(({ d, h, haze }, layer) => {
    [[0, -d, 0], [0, d, Math.PI], [d, 0, -Math.PI / 2], [-d, 0, Math.PI / 2]].forEach(([cx, cz, yaw], side) => {
      const N = 26, span = 2 * d + 160, du = span / (N - 1);
      const tops = Array.from({ length: N }, (_, i) => h * (0.45 + 0.55 * hash01(i, side + 4 * layer, 70)) + 14 * Math.sin(i * 0.9 + layer));
      /** @type {number[]} */ const body = [], caps = [];
      for (let i = 0; i < N - 1; i++) {
        const u0 = -span / 2 + i * du, u1 = u0 + du, bot = -30;
        body.push(u0, bot, 0, u1, bot, 0, u1, tops[i + 1], 0, u0, bot, 0, u1, tops[i + 1], 0, u0, tops[i], 0);
      }
      for (let i = 1; i < N - 1; i++) if (tops[i] > tops[i - 1] && tops[i] > tops[i + 1]) {
        const u = -span / 2 + i * du, cut = (tops[i] - Math.max(tops[i - 1], tops[i + 1])) * 0.5 + 6;
        caps.push(u, tops[i], 0.3, u - du * (cut / (tops[i] - tops[i - 1] + 1e-6)) * 0.5, tops[i] - cut, 0.3, u + du * (cut / (tops[i] - tops[i + 1] + 1e-6)) * 0.5, tops[i] - cut, 0.3);
      }
      const geo = (/** @type {number[]} */ pos, /** @type {number} */ hex) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        return K.place(K.paint(g, hex), cx, 0, cz, { yaw });
      };
      kit.put('ridge' + layer, far, geo(body, mix(L.ridge, L.horizon, haze)), { noCast: true });
      if (caps.length) kit.put('ridge' + layer, far, geo(caps, mix(L.snow, L.horizon, haze)), { noCast: true });
    });
  });
}

function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  const meshes = kit.meshes();
  for (const m of meshes) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
  return meshes;
}

function draw(/** @type {THREE.Scene} */ scene, /** @type {THREE.Mesh | undefined} */ floor) {
  const M = K.hollowMaterials(), far = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const kit = K.createKit('himalayantrail');
  drawTrailRock(kit, M);
  drawBridge(kit, M);
  drawVillage(kit, M);
  drawBenchAndStep(kit, M);
  drawGorgeFloor(kit, M);
  drawMassifs(kit, M);
  drawRidges(kit, far);
  const meshes = addKit(scene, kit);
  paintTrailGround(scene, floor ?? null, meshes.find((m) => m.name === 'himalayantrail:trail') ?? null); // the painted ground on the gorge floor and the trail's tops (no new draw)
}

ST.b = Object.freeze({ draw, colliders: () => P.propColliders(), life: (/** @type {Parameters<typeof createHimalayantrailLife>[0] & { tier?: unknown }} */ ctx) => withTrailGround(createHimalayantrailLife(ctx), ctx) });
