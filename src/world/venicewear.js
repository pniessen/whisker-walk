// VENICE BEAUTY PASS: ROCK AND BARK. The wear of what stands there, drawn ON the big walls so nothing looks new: salt and green damp climbing the house walls from the water with a ragged
// top edge, soot gathered under every cornice, rain streaks running down the domed front from its terrace, ashlar courses and a salted foot on that front, string courses and a salted
// foot on the bell tower, and on the two arched bridges a green damp band that follows the arch, wedge-shaped arch stones round it and brick courses along the spandrels. Look only:
// ONE merged non-casting vertex-coloured mesh (one draw), no collider, no light, no words, no random number (hash01 of the place), nothing moves, so reduced motion shows the same frame.
// LOW keeps every other house; LITE (bare, rung 7 or more) none. Built with the place (venicestageb.js calls it from draw); the plan is plain numbers (wearPlan), the geometry follows it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { SIDES, on, BRICK, PALE, SHADE } from './venicekit.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
const DAMP = 0x56664a, SOOT = 0x3a322e, MOSS = 0x47583a, COURSE = 0xd9cfba, MORTAR = 0xd6b497, STAIN = 0x7a7160;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function wearLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The house faces that are worn (the same faces venicehouses.js draws): where, which way, how wide and tall, and the plaster's own colour. */
export function wearFaces(level = 'high') {
  if (level === 'lite') return [];
  /** @type {{ x: number, z: number, yaw: number, wide: number, h: number, wall: number, tone: number }[]} */ const out = [];
  P.houseUnits().forEach((u, k) => {
    if (level === 'low' && k % 2) return;
    const hidden = u.x < -20 && u.z > P.ARCADE.minZ && u.z < P.ARCADE.maxZ ? Math.PI / 2 : null;
    for (const yaw of SIDES) {
      if (u.shared === yaw || hidden === yaw) continue;
      const across = Math.abs(Math.cos(yaw)) > 0.5;
      const [x, , z] = on(u.x, 0, u.z, yaw, (across ? u.d : u.w) / 2);
      if (Math.abs(x) > 30.4 || z < -32.6) continue;
      out.push({ x, z, yaw, wide: across ? u.w : u.d, h: u.h, wall: u.wall, tone: hash01(u.x, u.z, 1) - 0.5 });
    }
  });
  return out;
}

const col = (/** @type {number} */ hex, tone = 0) => { const c = new THREE.Color(hex); if (tone) c.offsetHSL(0, 0, tone * 0.05); return c; };
const mix = (/** @type {THREE.Color} */ a, /** @type {number} */ hex, /** @type {number} */ t) => a.clone().lerp(new THREE.Color(hex), t);

/** Flat triangles gathered with their colours; every triangle is turned to face `hint` (outward), so no side is ever the wrong way round. */
function pile() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const rgb = [];
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {THREE.Color[]} */ k, /** @type {V3} */ hint) => {
    const n = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    const flip = n.x * hint[0] + n.y * hint[1] + n.z * hint[2] < 0;
    const order = flip ? [0, 2, 1] : [0, 1, 2], P3 = [a, b, c];
    for (const i of order) { pos.push(...P3[i]); rgb.push(k[i].r, k[i].g, k[i].b); }
  };
  /** A quad a-b-c-d round its edge, with a colour at each corner. */
  const quad = (/** @type {V3[]} */ q, /** @type {THREE.Color[]} */ k, /** @type {V3} */ hint) => { tri(q[0], q[1], q[2], [k[0], k[1], k[2]], hint); tri(q[0], q[2], q[3], [k[0], k[2], k[3]], hint); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    g.computeVertexNormals();
    return g;
  };
  return { tri, quad, geo };
}

/** A frame on a wall: `at(u, y, out)` is the point `u` along the face and `out` metres off it. */
const frame = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) => ({
  at: (/** @type {number} */ u, /** @type {number} */ y, out = 0) => /** @type {V3} */ (on(x, y, z, yaw, out, u)),
  n: /** @type {V3} */ ([Math.sin(yaw), 0, Math.cos(yaw)]),
});

/** A band along a wall: `n` steps of width, bottom edge `y0`, ragged top edge `top(i)`, colour `low` at the bottom and `high` along the top. */
function band(/** @type {ReturnType<typeof pile>} */ g, /** @type {ReturnType<typeof frame>} */ f, /** @type {number} */ wide, /** @type {number} */ n, /** @type {number} */ y0, /** @type {(i: number) => number} */ top, /** @type {THREE.Color} */ low, /** @type {THREE.Color} */ high, out = 0.009) {
  for (let i = 0; i < n; i++) {
    const u0 = (i / n - 0.5) * wide, u1 = ((i + 1) / n - 0.5) * wide;
    g.quad([f.at(u0, y0, out), f.at(u1, y0, out), f.at(u1, top(i + 1), out), f.at(u0, top(i), out)], [low, low, high, high], f.n);
  }
}

/** One house face: salt and green damp rising from the foot with a ragged top, soot gathered under the cornice. */
function houseFace(/** @type {ReturnType<typeof pile>} */ g, /** @type {ReturnType<typeof wearFaces>[number]} */ q) {
  const f = frame(q.x, q.z, q.yaw), wall = col(q.wall, q.tone), n = Math.max(3, Math.round(q.wide / 0.9));
  const rise = (/** @type {number} */ i) => 0.95 + hash01(q.x + i, q.z, 71) * 0.95 + (i % 2 ? 0 : 0.28);
  band(g, f, q.wide, n, 0.44, rise, mix(wall, DAMP, 0.72), mix(wall, DAMP, 0.5));
  band(g, f, q.wide, 2, q.h - 1.25, () => q.h, wall, mix(wall, SOOT, 0.5));
  if (q.h > 6) { // the belt course between the ground and first floors: a pale ledge that runs the whole face, a dark underside beneath it
    const stone = mix(wall, 0xf0e9da, 0.7), under = mix(wall, SOOT, 0.45), hi = [3.78, 3.93], hint = /** @type {V3} */ ([0, 1, 0]);
    const w2 = q.wide / 2;
    g.quad([f.at(-w2, hi[0], 0.1), f.at(w2, hi[0], 0.1), f.at(w2, hi[1], 0.1), f.at(-w2, hi[1], 0.1)], Array(4).fill(stone), f.n);
    g.quad([f.at(-w2, hi[1], 0.1), f.at(w2, hi[1], 0.1), f.at(w2, hi[1], 0), f.at(-w2, hi[1], 0)], Array(4).fill(mix(stone, 0xffffff, 0.2)), hint);
    g.quad([f.at(-w2, hi[0], 0), f.at(w2, hi[0], 0), f.at(w2, hi[0], 0.1), f.at(-w2, hi[0], 0.1)], Array(4).fill(under), [0, -1, 0]);
  }
}

/** The domed front: ashlar courses across the whole face, a salted foot, soot under the terrace and rain streaks running down from it between the portals. */
function frontWear(/** @type {ReturnType<typeof pile>} */ g, /** @type {ReturnType<typeof frame>} */ f, /** @type {number} */ wide, /** @type {number} */ h) {
  void h;
  const wall = col(PALE), n = Math.round(wide / 0.7);
  band(g, f, wide, n, 0.2, (i) => 0.75 + hash01(i, 5, 73) * 0.85 + (i % 2 ? 0 : 0.2), mix(wall, DAMP, 0.6), mix(wall, STAIN, 0.3));
  band(g, f, wide, n, 4.0, () => 4.94, wall, mix(wall, SOOT, 0.45));
  for (let i = 0; i < 26; i++) { // rain streaks from the terrace slab: broad at the top, fading to the plaster's own colour
    const u = ((hash01(i, 7, 74) + i) / 26 - 0.5) * (wide - 1), w = 0.14 + hash01(i, 8, 75) * 0.2, len = 0.9 + hash01(i, 9, 76) * 1.5;
    g.quad([f.at(u - w / 2, 4.94 - len, 0.011), f.at(u + w / 2, 4.94 - len, 0.011), f.at(u + w * 0.9, 4.94, 0.011), f.at(u - w * 0.9, 4.94, 0.011)], [wall, wall, mix(wall, STAIN, 0.9), mix(wall, STAIN, 0.9)], f.n);
  }
}

/** The geometry as plain boxes for the courses (a ledge `h` thick that stands `out` off the face). */
function ledge(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {V3} */ at, /** @type {number} */ hex, yaw = 0, tone = 0) {
  const b = new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(...at).toNonIndexed(), n = b.attributes.position.count, c = col(hex, tone), arr = new Float32Array(n * 3);
  b.deleteAttribute('uv');
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  b.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  parts.push(b);
}

/** A box without one of its six faces (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z): the one against the wall. */
function dropFace(/** @type {THREE.BoxGeometry} */ b, /** @type {number} */ face) {
  const idx = /** @type {THREE.BufferAttribute} */ (b.index);
  b.setIndex(Array.from(idx.array).filter((_, i) => Math.floor(i / 6) !== face));
  return b;
}

/** The bell tower: a salted foot on every side and a string course round the shaft every 2.3 m. */
function towerWear(/** @type {ReturnType<typeof pile>} */ g, /** @type {THREE.BufferGeometry[]} */ parts) {
  const { x, z, side: s, shaft } = P.TOWER, wall = col(BRICK), h = s / 2;
  for (const yaw of SIDES) {
    const f = frame(x + Math.sin(yaw) * h, z + Math.cos(yaw) * h, yaw);
    band(g, f, s, 8, 0.7, (i) => 1.6 + hash01(i, yaw, 77) * 1.1 + (i % 2 ? 0 : 0.35), mix(wall, DAMP, 0.5), mix(wall, STAIN, 0.12), 0.016);
    band(g, f, s, 3, shaft - 1.4, () => shaft, wall, mix(wall, SOOT, 0.3), 0.016);
  }
  for (let y = 2.5; y < shaft - 0.5; y += 2.3) ledge(parts, s + 0.12, 0.16, s + 0.12, [x, y, z], COURSE, 0, hash01(y, 1, 78) - 0.5);
}

/** The two arched bridges: damp along the arch, arch stones round it, brick courses on the spandrels. */
function bridgeWear(/** @type {ReturnType<typeof pile>} */ g, /** @type {THREE.BufferGeometry[]} */ parts) {
  const B = P.BRIDGE, brick = col(BRICK);
  for (const { deck: k, axis } of P.BRIDGES) {
    const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
    const [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
    const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2;
    const w = P.WATERS.find((q) => q.id === (axis === 'z' ? 'grandwater' : 'rio'));
    const half = w ? (axis === 'z' ? w.maxZ - w.minZ : w.maxX - w.minX) / 2 : len / 4;
    const top = (/** @type {number} */ u) => B.h * Math.min(1, (len / 2 - Math.abs(u)) / (len / 2 - B.top / 2));
    const under = (/** @type {number} */ u) => (Math.abs(u) >= half ? 0 : Math.max(0, Math.min(top(u) - B.thick, (B.h - B.thick) * Math.sqrt(1 - (u / half) ** 2))));
    const at = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => /** @type {V3} */ (axis === 'z' ? [cross + v, y, mid + u] : [mid + u, y, cross - v]);
    for (const s of [-1, 1]) {
      const face = s * (wide / 2 + 0.105), hint = /** @type {V3} */ (axis === 'z' ? [s, 0, 0] : [0, 0, -s]);
      const us = Array.from({ length: 17 }, (_, i) => (i / 16 - 0.5) * len);
      // the damp band: green at the water's edge, fading up into the brick, with a ragged top edge
      for (let i = 0; i < us.length - 1; i++) {
        const [u0, u1] = [us[i], us[i + 1]], r0 = 0.22 + hash01(i, s, 79) * 0.3, r1 = 0.22 + hash01(i + 1, s, 79) * 0.3;
        const y0 = under(u0), y1 = under(u1);
        if (top(u0) < 0.05 && top(u1) < 0.05) continue;
        g.quad([at(u0, y0, face + 0.006 * s), at(u1, y1, face + 0.006 * s), at(u1, Math.min(y1 + r1, top(u1) + 0.3), face + 0.006 * s), at(u0, Math.min(y0 + r0, top(u0) + 0.3), face + 0.006 * s)], [mix(brick, MOSS, 0.7), mix(brick, MOSS, 0.7), mix(brick, STAIN, 0.1), mix(brick, STAIN, 0.1)], hint);
      }
      // brick courses along the spandrel, each parallel to the road, a little paler than the brick
      for (let c = 1; c <= 5; c++) {
        for (let i = 0; i < us.length - 1; i += 2) {
          const [u0, u1] = [us[i], us[i + 2]], y = (/** @type {number} */ u) => top(u) + 0.34 - 0.21 * c;
          if (y(u0) < under(u0) + 0.5 || y(u1) < under(u1) + 0.5) continue;
          g.quad([at(u0, y(u0) - 0.014, face + 0.009 * s), at(u1, y(u1) - 0.014, face + 0.009 * s), at(u1, y(u1) + 0.014, face + 0.009 * s), at(u0, y(u0) + 0.014, face + 0.009 * s)], Array(4).fill(col(MORTAR)), hint);
        }
      }
      // the arch stones: wedges all round the arch, alternating pale and shade, standing proud of the brick
      const m = half > 3 ? 11 : 8;
      for (let i = 0; i < m; i++) {
        const t = ((i + 0.5) / m) * Math.PI, ux = -half * Math.cos(t), uy = (B.h - B.thick) * Math.sin(t);
        const nx = -Math.cos(t) / half, ny = Math.sin(t) / (B.h - B.thick), nl = Math.hypot(nx, ny);
        const [ox, oy] = [nx / nl, ny / nl], ang = Math.atan2(oy, ox), arc = (Math.PI * Math.hypot(half, B.h - B.thick) * 0.72) / m;
        const [px, py] = [ux + ox * 0.17, uy + oy * 0.17];
        if (py < 0.4) continue;
        // a block standing radially: its long side (0.34) along the radius, its narrow side along the arch; turned to lie in the face
        const q = dropFace(new THREE.BoxGeometry(0.3, arc * 0.93, 0.12), s === 1 ? 4 : 5).rotateZ(ang).rotateY(axis === 'z' ? -Math.PI / 2 : 0).translate(...at(px, py, face + 0.03 * s));
        const paint = col(i % 2 ? PALE : SHADE, hash01(i, s + half, 80) - 0.5), n = q.toNonIndexed(), cnt = n.attributes.position.count, arr = new Float32Array(cnt * 3);
        for (let j = 0; j < cnt; j++) { arr[j * 3] = paint.r; arr[j * 3 + 1] = paint.g; arr[j * 3 + 2] = paint.b; }
        n.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        n.deleteAttribute('uv');
        parts.push(n);
        q.dispose();
      }
    }
  }
}

/** The merged geometry of the wear for one level. */
export function wearGeometry(level = 'high') {
  if (level === 'lite') return new THREE.BufferGeometry();
  const g = pile(), parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const q of wearFaces(level)) houseFace(g, q);
  const F = P.FRONT;
  frontWear(g, frame(F.x, F.z + F.d / 2, 0), F.w, F.h);
  for (let y = 0.95; y < 4.7; y += 0.8) ledge(parts, F.w, 0.09, 0.06, [F.x, y, F.z + F.d / 2 + 0.03], 0xb9ad94, 0, hash01(y, 2, 81) - 0.5);
  if (level === 'high') { towerWear(g, parts); bridgeWear(g, parts); }
  const base = g.geo();
  const out = mergeGeometries([base, ...parts]) ?? base;
  for (const p of [base, ...parts]) if (p !== out) p.dispose();
  return out;
}

/** Adds the wear to the scene (one mesh, one draw); returns it, or null at LITE. */
export function addWear(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const level = wearLevel(tier);
  if (level === 'lite') return null;
  const mesh = new THREE.Mesh(wearGeometry(level), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  mesh.name = 'venice:wear';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  return mesh;
}
