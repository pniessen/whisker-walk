// Bamboo Mist beauty pass: light and color. Two soft decal meshes (shade, sun), about 450 triangles, no collider, no light, no shadow map, no motion (so reduced motion is the same still frame), plus a bake into the colours the
// stage's own meshes already carry (no triangles, no draw call). What the grove lacked: its ground was one flat green, the boards and the stalks stopped with no shade where they met it, and every culm was lit alike.
//   Shade (one mesh, dark soft discs, 12 sides, faint and round): a soft dark touch at the feet of the stalks nearest the boards and the wall, a darker lip along both edges of every board (the boards stand a hand above the damp ground),
//   a ring under each river boulder, the roof's shade round the tea hut, and a pool of leaf shade on the ground downwind of each arching clump (only where something above casts it).
//   Sun (one mesh, warm pale discs): round dapples on the boards and long ones on the grass, where the light comes through the leaves, a low sun from the north-west (the game's sun, render/rig.js).
//   Bake: the culms, the hut's walls and roof, the posts and the reeds get a warm tint on the sun side and a cool one on the shaded side, and the culms go from a deep, cool foot to a bright warm top.
// Seeded only (hash01), clear of nothing it could hide: decals lie flat a hand above the ground or the boards. Part of the lazy stage: bamboostageb.js calls draw(scene); the life hook calls thin() with the tier (LOW keeps about half, LITE none).
// No random number, no clock.
import * as THREE from 'three';
import * as P from './bambooplan.js';
import * as RB from './bamboorockbark.js';
import * as BP from './bamboobigplants.js';
import { hash01 } from './hashmath.js';

export const LL = Object.freeze({ shade: 'bamboo-ll:shade', sun: 'bamboo-ll:sun', feet: 12, dapples: 10, sides: 12 });

/** Which way the sun's light runs over the ground (away from the sun at (-36, 15, -24), render/rig.js): shade falls this way. */
const LEE = Object.freeze([0.83, 0.55]);
const SUN = (() => { const v = new THREE.Vector3(-36, 15, -24).normalize(); return [v.x, v.y, v.z]; })();
const GROUND = 0.025, SHADE = 0x1b2a1d, WARM = 0xffe9a6;
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** A growing list of coloured, alpha-faded triangles. */
function makeBuf() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return { pos, col, get tris() { return pos.length / 9; } };
}
/** @typedef {ReturnType<typeof makeBuf>} Buf */
const _c = new THREE.Color();

/** A flat soft disc: `sides` triangles from the centre (alpha `a`) to the rim (alpha 0), `rx` along the heading `yaw` and `rz` across it, at height `y`. */
function disc(/** @type {Buf} */ buf, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ a) {
  _c.setHex(hex);
  const n = LL.sides, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (/** @type {number} */ k) => { const t = (k / n) * Math.PI * 2, u = Math.cos(t) * rx, v = Math.sin(t) * rz; return [x + u * cs - v * sn, y, z + u * sn + v * cs]; };
  for (let k = 0; k < n; k++) {
    const p = at(k), q = at(k + 1);
    buf.pos.push(x, y, z, ...q, ...p); // wound to face up
    buf.col.push(_c.r, _c.g, _c.b, a, _c.r, _c.g, _c.b, 0, _c.r, _c.g, _c.b, 0);
  }
}

/** A strip along one board edge: from alpha `a` at the board's side to nothing `reach` out, two triangles. */
function lip(/** @type {Buf} */ buf, /** @type {readonly number[]} */ seg, /** @type {number} */ half, /** @type {number} */ side, /** @type {number} */ reach, /** @type {number} */ a) {
  const [x0, z0, x1, z1] = seg, len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * side, nz = ((x1 - x0) / len) * side;
  _c.setHex(SHADE);
  const o = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => [x + nx * d, GROUND, z + nz * d];
  const A = o(x0, z0, half - 0.02), B = o(x1, z1, half - 0.02), C = o(x1, z1, half + reach), D = o(x0, z0, half + reach);
  const hot = [_c.r, _c.g, _c.b, a], cold = [_c.r, _c.g, _c.b, 0];
  const flip = side > 0;
  const tri = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number[][]} */ c) => {
    if (flip) { buf.pos.push(...p, ...r, ...q); buf.col.push(...c[0], ...c[2], ...c[1]); } else { buf.pos.push(...p, ...q, ...r); buf.col.push(...c[0], ...c[1], ...c[2]); }
  };
  tri(A, B, C, [hot, hot, cold]); tri(A, C, D, [hot, cold, cold]);
}

/** Where the decals go (all of it seeded): shade spots, lips and sun dapples. */
export function lightPlan() {
  const dist = (/** @type {{ x: number, z: number }} */ s, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(s.x - x, s.z - z); // the wall the arrival view looks along, and the stalks beside the landing
  const wallAll = RB.allStalks().filter((s) => s.wall && s.h > 6), all = RB.allStalks(), along = wallAll.slice().sort((p, q) => dist(p, -41, 22) - dist(q, -41, 22)).slice(0, 6);
  const wallFeet = [...along, ...wallAll.filter((s) => !along.includes(s)).sort((p, q) => dist(p, -34, 26) - dist(q, -34, 26)).slice(0, 2)];
  const innerFeet = all.filter((s) => !s.wall).sort((p, q) => P.pathGap(p.x, p.z) - P.pathGap(q.x, q.z)).slice(0, LL.feet - 8);
  const feet = [...wallFeet, ...innerFeet].map((s) => ({ x: s.x, z: s.z, r: s.r * 6 + 0.3, a: s.wall ? 0.5 : 0.42 }));
  const glades = [[-27, 19, 0], [-23, 11, 1], [8, 18, 2], [-8, -4, 3]].map(([x, z, k]) => ({ x, z, rx: 5, rz: 3, yaw: -Math.atan2(LEE[1], LEE[0]) + (k - 1.5) * 0.15, a: 0.3 })).filter((g) => P.streamGap(g.x, g.z) > 3 && P.pathGap(g.x, g.z) > 0.5);
  const pools = BP.clumpPlan().map((c) => ({ x: c.x + LEE[0] * 1.3, z: c.z + LEE[1] * 1.3, rx: 2.3, rz: 1.5, a: 0.3 }));
  const stones = RB.stonePlan().filter((s) => s.big).map((s) => ({ x: s.x + LEE[0] * s.r * 0.25, z: s.z + LEE[1] * s.r * 0.25, r: s.r * 1.7, a: 0.4 }));
  const H = P.HUT, hut = { x: H.x + 0.3 + LEE[0] * 0.9, z: H.z + LEE[1] * 0.9, rx: H.deck.w / 2 + 2.0, rz: H.deck.d / 2 + 1.7, a: 0.34 };
  const lips = P.PATHS.flatMap((g) => g.segs.map((s) => ({ seg: s, half: g.w / 2 })));
  /** @type {{ x: number, z: number, y: number, rx: number, rz: number, yaw: number, a: number }[]} */ const dapples = [];
  const segs = P.PATHS[1].segs, onBoards = Math.ceil(LL.dapples * 0.55);
  for (let i = 0; i < LL.dapples; i++) {
    const s = segs[(i * 5 + 1) % segs.length], t = 0.2 + 0.6 * hash01(i, 3, 301), x0 = s[0] + (s[2] - s[0]) * t, z0 = s[1] + (s[3] - s[1]) * t;
    if (i < onBoards) { // round dapples on the boards, the way light really falls through a canopy
      const r = 0.28 + 0.14 * hash01(i, 4, 302), len = Math.hypot(s[2] - s[0], s[3] - s[1]), ox = (-(s[3] - s[1]) / len) * (hash01(i, 5, 303) - 0.5) * 0.3, oz = ((s[2] - s[0]) / len) * (hash01(i, 5, 303) - 0.5) * 0.3;
      dapples.push({ x: x0 + ox, z: z0 + oz, y: P.BOARD_Y + 0.014, rx: r, rz: r, yaw: 0, a: 0.55 });
    } else { // longer ones on the grass beside the boards, clear of the water
      const side = i % 2 ? 1 : -1, len = Math.hypot(s[2] - s[0], s[3] - s[1]), d = 2.6 + 2.4 * hash01(i, 6, 304), x = x0 + (-(s[3] - s[1]) / len) * d * side, z = z0 + ((s[2] - s[0]) / len) * d * side;
      if (P.pathGap(x, z) < 1.4 || P.streamGap(x, z) < 1.6 || Math.hypot(x - P.POND.x, z - P.POND.z) < P.POND.r + 1.6) continue;
      dapples.push({ x, z, y: GROUND + 0.004, rx: 1.0 + 0.5 * hash01(i, 7, 305), rz: 0.55, yaw: -Math.atan2(LEE[1], LEE[0]), a: 0.4 });
    }
  }
  return { feet, glades, pools, stones, hut, lips, dapples };
}

/** Builds the decal meshes for `level` (1 all, 0.5 about half, 0 none). @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const plan = lightPlan(), shade = makeBuf(), sun = makeBuf();
  const dark = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ a) => disc(shade, x, GROUND, z, rx, rz, yaw, SHADE, a);
  const yawLee = Math.atan2(LEE[1], LEE[0]);
  plan.feet.forEach((f, i) => { if (keep(i, level)) dark(f.x, f.z, f.r, f.r, 0, f.a); });
  plan.stones.forEach((s, i) => { if (keep(i, level)) dark(s.x, s.z, s.r, s.r, 0, s.a); });
  plan.pools.forEach((p, i) => { if (keep(i, level)) dark(p.x, p.z, p.rx, p.rz, -yawLee, p.a); });
  dark(plan.hut.x, plan.hut.z, plan.hut.rx, plan.hut.rz, 0, plan.hut.a); // one small building: it keeps its shade on LOW too
  plan.lips.forEach((l, i) => { if (keep(i, level)) for (const side of [-1, 1]) lip(shade, l.seg, l.half, side, 0.3, 0.22); });
  plan.glades.forEach((g, i) => { if (keep(i, level)) disc(sun, g.x, GROUND - 0.004, g.z, g.rx, g.rz, g.yaw, WARM, g.a); });
  plan.dapples.forEach((d, i) => { if (keep(i, level)) disc(sun, d.x, d.y, d.z, d.rx, d.rz, d.yaw, WARM, d.a); });
  /** @type {THREE.Mesh[]} */ const out = [];
  for (const [name, buf, order] of /** @type {const} */ ([[LL.shade, shade, 1], [LL.sun, sun, 2]])) {
    if (!buf.tris) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.name = name; m.castShadow = false; m.receiveShadow = false; m.renderOrder = order;
    Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
    out.push(m);
  }
  return out;
}

const WARMTINT = [1.07, 1.0, 0.88], COOLTINT = [0.9, 0.97, 1.07];
const ramp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Bakes the sun side warm and the shaded side cool into the colours of the stage's own meshes, and a deep foot to a bright top into the culms. No triangle, no draw call. @param {import('three').Scene} scene */
export function bake(scene) {
  for (const o of scene.children) {
    const key = o.name.startsWith('bamboo:') ? o.name.slice(7) : '';
    if (!['culms', 'walls', 'roof', 'posts', 'reeds'].includes(key)) continue;
    const g = /** @type {THREE.Mesh} */ (o).geometry, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
    if (!pos || !nor || !col || col.itemSize !== 3 || g.userData.llBaked) continue;
    for (let i = 0; i < col.count; i++) {
      const l = nor.getX(i) * SUN[0] + nor.getY(i) * SUN[1] + nor.getZ(i) * SUN[2], w = Math.min(1, Math.max(-1, l)) * 0.5 + 0.5;
      let k = 1;
      if (key === 'culms') k = 0.7 + 0.5 * ramp(0, 9, pos.getY(i)); // a deep, cool foot to a bright top
      else if (key === 'reeds') k = 0.8 + 0.3 * ramp(0.05, 1.1, pos.getY(i));
      const f = key === 'culms' ? 0.9 : 0.6; // how much of the warm/cool shift to apply
      for (let c = 0; c < 3; c++) {
        const tint = COOLTINT[c] + (WARMTINT[c] - COOLTINT[c]) * w;
        col.setComponent(i, c, col.getComponent(i, c) * k * (1 + (tint - 1) * f));
      }
    }
    col.needsUpdate = true;
    g.userData.llBaked = true;
  }
}

/** Adds the decal meshes to the scene (full detail) and bakes the light into the stage's own colours. */
export function draw(/** @type {import('three').Scene} */ scene) { bake(scene); for (const m of make(1)) scene.add(m); }

/** Re-draws the decals for the tier (the life hook calls it once, when the walk starts): LITE none, LOW about half. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {number} */ level) {
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === LL.shade || o.name === LL.sun) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
