// Bamboo Mist beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (bark, stones), about 2,400 triangles, no collider, no light, no motion (so reduced motion is the same still frame).
//   Bamboo: the joints of the nearest culms (a ring at each node, pale or dark, as real culms show) and a mossy flare at the foot. Boards: a dark grain streak on every plank, knots on some, a green damp smudge
//   on the planks beside the water. Tea hut: shiplap lines, a damp band at the foot and rain streaks on the two walls she sees, and thatch courses on the roof. Stones: mossy river boulders (a base, a
//   layered slab, a moss cap) and pebbles on the stream's banks and the pond's rim, such as a slow lowland stream really leaves.
// Seeded only (hash01 and a mulberry32 stream), nothing in the way: stones keep off the boards, the posts and the hut. Part of the lazy stage: bamboostageb.js hands over what it draws (note*) and calls draw;
// the life hook calls thin() with the tier (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './bambooplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';

export const RB = Object.freeze({ stalks: 9, wallStalks: 19, nodes: 4, boulders: 5, pebbles: 6, knot: 8, bark: 'bamboo-rb:bark', stone: 'bamboo-rb:stones' });

/** @type {{ x: number, z: number, h: number, r: number, colour: number, wall: boolean }[]} */ let stalks = [];
/** @type {{ x: number, z: number, g: number, a: number, yaw: number }[]} */ let planks = [];

/** The planks the stage drew (the landmark-and-walls pass reads them). */ export const plankList = () => planks;
/** Forget what the last draw noted (a new draw starts here). */
export function begin() { stalks = []; planks = []; }
/** A bamboo stalk the stage drew (inner or wall). */
export function noteStalk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ colour, wall = false) { stalks.push({ x, z, h, r, colour, wall }); }
/** Every stalk noted so far (the light-and-color pass reads it). */ export const allStalks = () => stalks;
/** A plank the stage drew: `g` long along the grain, `a` across it, turned by `yaw`. */
export function notePlank(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ g, /** @type {number} */ a, /** @type {number} */ yaw) { planks.push({ x, z, g, a, yaw }); }

const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const flat = (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(-Math.PI / 2);
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** Where the wall's bamboo fills the picture from the path (the landing's west wall, the south wall by the hut): [x, z, how many]. */
const FOCUS = Object.freeze([[-41, 22, 10], [-40, 10, 2], [-6, 31, 2], [14, 31, 5]]);

/** Which stalks get joints: the inner ones nearest the boards, and the wall's nearest each focus (the wall is what fills the picture at the landing and by the hut). */
export function chosenStalks() {
  const gap = (/** @type {{ x: number, z: number }} */ s) => P.pathGap(s.x, s.z);
  const inner = stalks.filter((s) => !s.wall).sort((p, q) => gap(p) - gap(q)).slice(0, RB.stalks);
  const wall = /** @type {typeof stalks} */ ([]);
  for (const [fx, fz, n] of FOCUS) {
    const near = stalks.filter((s) => s.wall && !wall.includes(s)).sort((p, q) => Math.hypot(p.x - fx, p.z - fz) - Math.hypot(q.x - fx, q.z - fz));
    wall.push(...near.slice(0, n));
  }
  return [...inner, ...wall];
}

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawBark(kit, M, level) {
  const NODE = [0.7, 1.7, 3.0, 4.7];
  chosenStalks().forEach((s, i) => {
    if (!keep(i, level)) return;
    const rad = (/** @type {number} */ y) => s.r * (1 - 0.2 * y / s.h);
    if (!s.wall) kit.put('bark', M.paint, K.paint(K.place(new THREE.CylinderGeometry(rad(0.4) * 1.03, s.r * 1.55, 0.4, 5, 1, true), s.x, 0.2, s.z), 0x4a6b3a, hash01(s.x, s.z, 41) - 0.5)); // the mossy flare at the foot (the wall's feet are in the fog)
    for (let k = 0; k < RB.nodes; k++) {
      const y = NODE[k] + (hash01(s.x, s.z, 50 + k) - 0.5) * 0.25;
      const pale = hash01(s.x, s.z, 60 + k) < 0.55;
      kit.put('bark', M.paint, K.paint(K.place(new THREE.CylinderGeometry(rad(y + 0.05) * 1.24, rad(y - 0.05) * 1.24, 0.1, 5, 1, true), s.x, y, s.z), pale ? 0xa4b078 : tone(s.colour, 0.55), hash01(s.x, s.z, 70 + k) - 0.5));
    }
  });
}

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawBoards(kit, M, level) {
  const Y = P.BOARD_Y + 0.006, grain = tone(P.LOOK.plank, 0.82 * 0.68), knot = tone(P.LOOK.plank, 0.82 * 0.45), damp = 0x56703f;
  planks.forEach((p, i) => {
    if (!keep(i, level)) return;
    const len = p.g * (0.5 + 0.35 * hash01(p.x, p.z, 81)), ox = (hash01(p.x, p.z, 82) - 0.5) * (p.g - len) * 0.8, oz = (hash01(p.x, p.z, 83) - 0.5) * (p.a - 0.3);
    if (hash01(p.x, p.z, 88) < 0.3) kit.put('bark', M.paint, K.paint(K.place(flat(new THREE.PlaneGeometry(p.g * (0.5 + 0.35 * hash01(p.x, p.z, 89)), p.a * (0.12 + 0.12 * hash01(p.x, p.z, 90)))).translate((hash01(p.x, p.z, 91) - 0.5) * p.g * 0.4, 0, (hash01(p.x, p.z, 92) - 0.5) * p.a * 0.3), p.x, Y - 0.002, p.z, { yaw: p.yaw }), tone(P.LOOK.plank, 0.82 * 0.84), hash01(p.x, p.z, 93) - 0.5)); // a darker, rain-stained strip
    if (hash01(p.x, p.z, 87) < 0.7) kit.put('bark', M.paint, K.paint(K.place(flat(new THREE.PlaneGeometry(len, 0.04)).translate(ox, 0, oz), p.x, Y, p.z, { yaw: p.yaw }), grain, hash01(p.x, p.z, 84) - 0.5));
    if (i % RB.knot === 3) kit.put('bark', M.paint, K.paint(K.place(flat(new THREE.CircleGeometry(0.06, 5)).translate(-ox, 0, -oz * 0.5), p.x, Y + 0.002, p.z, { yaw: p.yaw, sx: 1.8 }), knot));
    if (P.streamGap(p.x, p.z) < 1.6 || Math.hypot(p.x - P.POND.x, p.z - P.POND.z) < P.POND.r + 2) { // damp, mossy planks beside the water
      kit.put('bark', M.paint, K.paint(K.place(flat(new THREE.CircleGeometry(0.2, 6)).translate(0, 0, (p.a / 2 - 0.2) * (hash01(p.x, p.z, 85) < 0.5 ? -1 : 1)), p.x, Y + 0.001, p.z, { yaw: p.yaw, sx: 1.5 }), damp, hash01(p.x, p.z, 86) - 0.5));
    }
  });
}

/** The tea hut's room wall (west and south faces, the two she sees) and the thatch courses. @param {K.Kit} kit @param {K.Mats} M */
function drawHut(kit, M) {
  const H = P.HUT, Y = P.BOARD_Y, room = P.bambooMistColliders()[0];
  const cx = room.x + 0.2, cz = room.z, hw = H.room.w / 2, hd = H.room.d / 2, wood = tone(0x9a8566, 0.72), wet = tone(0x9a8566, 0.5), streak = tone(0x9a8566, 0.6);
  /** A flat panel on a wall face: `u` along the wall, `y` up the wall, `face` 'w' (west) or 's' (south). */
  const panel = (/** @type {'w' | 's'} */ face, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ wd, /** @type {number} */ ht, /** @type {number} */ hex) => {
    const g = new THREE.PlaneGeometry(wd, ht);
    if (face === 'w') kit.put('bark', M.paint, K.paint(K.place(g.rotateY(-Math.PI / 2), cx - hw - 0.012, Y + y, cz + u), hex));
    else kit.put('bark', M.paint, K.paint(K.place(g, cx + u, Y + y, cz + hd + 0.012), hex));
  };
  for (const face of /** @type {const} */ (['w', 's'])) {
    const span = face === 'w' ? H.room.d : H.room.w;
    for (let k = 1; k < 7; k++) panel(face, 0, k * 0.3, span, 0.025, wood); // shiplap lines
    panel(face, 0, 0.17, span, 0.34, wet); // the damp band at the foot
    for (let k = 0; k < 3; k++) panel(face, (hash01(k, face === 'w' ? 1 : 2, 91) - 0.5) * (span - 0.5), 1.55 - hash01(k, 5, 92) * 0.3, 0.07, 0.8 + hash01(k, 6, 93) * 0.3, streak); // rain streaks from the eave
  }
  const sx = (H.deck.w / 2 + 0.4) / 2.76, sz = (H.deck.d / 2 + 0.4) / 2.76;
  for (let k = 0; k < 5; k++) { // thatch courses: darker and paler rings stepping up the roof (the same slope as the roof, a hair outside it)
    const t = 0.12 + k * 0.17, rAt = (/** @type {number} */ u) => (3.9 + (0.15 - 3.9) * u) * 1.012;
    const g = new THREE.CylinderGeometry(rAt(t + 0.04), rAt(t - 0.04), 0.09, 4, 1, true).rotateY(Math.PI / 4);
    kit.put('bark', M.paint, K.paint(K.place(g, H.x + 0.3, Y + 3.45 - 0.55 + 1.1 * t, H.z, { sx, sz }), k % 2 ? 0x56694a : 0x7d8c63, hash01(k, 9, 94) - 0.5));
  }
}

/** Mossy river boulders and pebbles on the stream's banks and the pond's rim: seeded, off the boards, the posts and the hut. */
export function stonePlan() {
  const rnd = mulberry32(0x5a7e);
  const out = /** @type {{ x: number, z: number, r: number, big: boolean, yaw: number }[]} */ ([]);
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    const B = P.BAMBOO_BOUNDS;
    if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
    if (P.pathGap(x, z) < 0.9 + r || Math.hypot(x - P.HUT.x, z - P.HUT.z) < 5 + r) return false;
    if (P.CHIME_POSTS.some((c) => Math.hypot(x - c.x, z - c.z) < 1 + r) || Math.hypot(x - P.HERON_POST.x, z - P.HERON_POST.z) < 1.2 + r) return false;
    return !out.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r + 0.15);
  };
  const pts = P.STREAM.points;
  const bank = (/** @type {number} */ x0, /** @type {number} */ r) => { // a point on a bank of the stream at about x0 (the polyline's own normal)
    const seg = Math.min(pts.length - 2, Math.max(0, pts.findIndex((p, k) => k < pts.length - 1 && x0 <= pts[k + 1][0]))), [ax, az] = pts[seg], [bx, bz] = pts[seg + 1], len = Math.hypot(bx - ax, bz - az);
    const t = Math.min(1, Math.max(0, (x0 - ax) / (bx - ax))), side = rnd() < 0.5 ? -1 : 1, off = P.STREAM.width / 2 + (rnd() - 0.4) * 1.2 + r * 0.3;
    return [ax + (bx - ax) * t - ((bz - az) / len) * off * side, az + (bz - az) * t + ((bx - ax) / len) * off * side];
  };
  for (let k = 0; k < RB.boulders * 3 && out.filter((o) => o.big).length < RB.boulders; k++) { // one boulder to a stretch of the stream (and one on the pond's rim), so the stones are spread along it
    const n = out.filter((o) => o.big).length, r = 0.5 + rnd() * 0.32;
    let x, z;
    if (n === RB.boulders - 1) { const a = rnd() * Math.PI * 2, d = P.POND.r + 0.4 + rnd() * 0.5; x = P.POND.x + Math.cos(a) * d; z = P.POND.z + Math.sin(a) * d; }
    else [x, z] = bank(-37 + (n + rnd() * 0.8) * (74 / (RB.boulders - 1)), r);
    if (free(x, z, r)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, big: true, yaw: rnd() * Math.PI });
  }
  const bigs = out.slice();
  for (let i = 0; i < 200 && out.length < bigs.length + RB.pebbles && bigs.length; i++) { // pebbles lie round the boulders
    const o = bigs[i % bigs.length], a = rnd() * Math.PI * 2, d = o.r * 1.4 + 0.1 + rnd() * 0.5, r = 0.07 + rnd() * 0.07, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d;
    if (free(x, z, r)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, big: false, yaw: rnd() * Math.PI });
  }
  return out;
}

/** The boulders' colliders ({ x, z, r } circles, as the hut's): a boulder is as tall as a knee, so she walks round it and cannot stand inside it. Pebbles are low and stay walkable. */
export function stoneColliders() { return stonePlan().filter((s) => s.big).map((s) => ({ x: s.x, z: s.z, r: Math.round(s.r * 1.25 * 100) / 100 })); }

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawStones(kit, M, level) {
  const GREY = [0x646c68, 0x706f66, 0x5a6460, 0x756e60]; // slate, river-grey, wet green-grey, a warm sandstone
  stonePlan().forEach((s, i) => {
    if (!keep(i, level)) return;
    const grey = GREY[Math.floor(hash01(s.x, s.z, 101) * GREY.length)];
    if (!s.big) { kit.put('stones', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(s.r, 0), s.x, s.r * 0.35, s.z, { sy: 0.6, yaw: s.yaw }), grey, hash01(s.x, s.z, 102) - 0.5)); return; }
    const r = s.r, salt = Math.round(s.x * 13 + s.z * 7);
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, r, salt, { detail: 0, squash: 1 }), s.x, r * 0.3, s.z, { sx: 1.3, sy: 0.7, sz: 1, yaw: s.yaw }), grey, hash01(s.x, s.z, 103) - 0.5)); // the base
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, r * 0.55, salt + 5, { detail: 0, squash: 1 }), s.x + Math.cos(s.yaw) * r * 0.75, r * 0.2, s.z - Math.sin(s.yaw) * r * 0.75, { sx: 1.3, sy: 0.55, sz: 1, yaw: s.yaw + 0.4 }), tone(grey, 1.2))); // a paler bed of the rock, low on one side (layers)
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, r * 0.9, salt + 9, { detail: 0, squash: 1 }), s.x - Math.cos(s.yaw) * r * 0.1, r * 0.58, s.z + Math.sin(s.yaw) * r * 0.1, { sx: 1.2, sy: 0.55, sz: 1, yaw: s.yaw + 0.4 }), 0x55703f, hash01(s.x, s.z, 104) - 0.5)); // moss over the top, where the rain and the shade stay
  });
}

/** Builds the two meshes for `level` (1 all, 0.5 about half, 0 none). @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const M = K.hollowMaterials(), kit = K.createKit('bamboo-rb');
  drawBark(kit, M, level);
  drawBoards(kit, M, level);
  drawHut(kit, M); // one small building: it keeps its walls on LOW too
  drawStones(kit, M, level);
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === RB.bark || o.name === RB.stone) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
