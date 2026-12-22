// Rock Canyon, light and color pass: what makes the place look sunlit and solid rather than flat. The sun is low and comes from the north-west (src/render/rig.js), so the walls that face it
// glow warm and the walls that turn away from it sit cool and a little darker (wallLight, used by the wall skin's colours: no triangle added), and the rock, the oleanders and the cistern each
// sit in a soft pool of shade on their far side, where a real stone shades the sand under it (soft, round, 12 sides, a warm umber, never grey). At the foot of every wall the floor darkens
// a little, in a gradient that fades out on its own, as sand does where a cliff leans over it (a shaded hollow, not a band). One merged mesh, one draw call, a see-through layer only a hand
// or two wide wherever it lies. Everything is a hash of the place (hash01), never a random number; nothing moves, so reduced motion shows the same picture. No collider, no light, no shadow map.
// LOW draws every other piece, a LITE tier none. Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { mixHex, shade } from './canyonsoup.js';

export const LIGHT = Object.freeze({ maxTris: 480, sides: 12, foot: 2.0, step: 3.5 });
const SUN = Object.freeze([-0.83, -0.55]); // the way the sun lies (horizontal, unit): toward the north-west
const UMBER = new THREE.Color(0x4a2a12).toArray(); // a warm umber (in the renderer's own colour space, so it really is dark)
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, pad = 0) => x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;

/** How much of the pass the tier gets: all, half for LOW, none for LITE / a bare tier. */
export function lightShare(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/**
 * A wall colour in the place's light. `inward` is the direction the wall faces (toward the floor), `t` its height (0 foot, 1 top). A wall facing the sun glows warm and a little brighter;
 * a wall turned away goes cool (a blue-grey from the sky) and darker; every wall is deeper in its hollows low down and catches the light at the crest.
 */
export function wallLight(/** @type {number} */ hex, /** @type {readonly number[]} */ inward, /** @type {number} */ t) {
  const lit = inward[0] * SUN[0] + inward[2] * SUN[1]; // +1 facing the sun, -1 turned away
  const toward = lit > 0 ? mixHex(hex, 0xffd49a, 0.14 * lit) : mixHex(hex, 0x8a4a30, 0.1 * -lit); // away: the same red-brown, a little deeper (never grey or blue)
  return shade(toward, (lit > 0 ? 1 + 0.04 * lit : 1 + 0.06 * lit) * (0.96 + 0.07 * Math.min(1, Math.max(0, t * 1.5 - 0.1))));
}

/** The pass as plain data: pools (round shade under a thing) and runs (the wall foot), the same every time. */
export function lightPlan() {
  const pools = /** @type {{ x: number, z: number, r: number, a: number, hole: number }[]} */ ([]);
  for (const k of P.canyonRocks()) pools.push({ x: k.x, z: k.z, r: 0.55 * k.s * 3.6, a: 0.78, hole: 0 });
  for (const o of P.oleanders()) pools.push({ x: o.x, z: o.z, r: 0.5 * o.s * 3.8, a: 0.85, hole: 0 });
  pools.push({ x: P.CISTERN.x, z: P.CISTERN.z, r: P.CISTERN.r + 1.4, a: 0.5, hole: P.CISTERN.r });
  const runs = /** @type {{ ax: number, az: number, bx: number, bz: number, nx: number, nz: number, n: number, openA: boolean, openB: boolean }[]} */ ([]);
  const loop = P.outline();
  const kept = (/** @type {number} */ i) => { const a = loop[(i + loop.length) % loop.length], b = loop[(i + 1 + loop.length) % loop.length]; return Math.hypot(b.x - a.x, b.z - a.z) >= 4 && !inRect(P.STAIR_RECT, (a.x + b.x) / 2, (a.z + b.z) / 2, 1.5); };
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (!kept(i)) return;
    runs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, nx: a.nx, nz: a.nz, n: Math.max(2, Math.round(len / LIGHT.step)), openA: !kept(i - 1), openB: !kept(i + 1) }); // an open end has no wall run joining it: it fades out
  });
  return { pools, runs };
}

const ground = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ last) => { const y = P.canyonY(x, z); return y >= P.WALL_Y ? last : y; };

/** The pass as one mesh in `scene` (null on a LITE tier). */
export function createLight(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = lightShare(ctx.tier);
  if (share === 0) return null;
  const { pools, runs } = lightPlan(), every = (/** @type {number} */ k) => share >= 1 || k % 2 === 0;
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const v = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a) => { pos.push(x, y + 0.03, z); col.push(UMBER[0], UMBER[1], UMBER[2], a); };
  pools.forEach((p, k) => {
    if (!every(k)) return;
    const cx = p.x - SUN[0] * p.r * 0.25, cz = p.z - SUN[1] * p.r * 0.25, y0 = ground(cx, cz, 0), rot = hash01(k, 3, 17) * 6.283;
    const ring = (/** @type {number} */ i) => {
      const a = rot + (i / LIGHT.sides) * 6.283, rr = p.r * (0.9 + 0.2 * hash01(k, i, 5)), x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      return [x, ground(x, z, y0), z];
    };
    const inner = (/** @type {number} */ i) => { const a = rot + (i / LIGHT.sides) * 6.283, x = cx + Math.cos(a) * p.hole, z = cz + Math.sin(a) * p.hole; return [x, ground(x, z, y0), z]; };
    for (let i = 0; i < LIGHT.sides; i++) {
      const o0 = ring(i), o1 = ring(i + 1);
      if (p.hole > 0) { // a ring round a round thing (the cistern): its outer side only is seen
        const i0 = inner(i), i1 = inner(i + 1);
        v(i0[0], i0[1], i0[2], p.a); v(o0[0], o0[1], o0[2], 0); v(o1[0], o1[1], o1[2], 0);
        v(i0[0], i0[1], i0[2], p.a); v(o1[0], o1[1], o1[2], 0); v(i1[0], i1[1], i1[2], p.a);
      } else { v(cx, y0, cz, p.a); v(o0[0], o0[1], o0[2], 0); v(o1[0], o1[1], o1[2], 0); }
    }
  });
  runs.forEach((r, k) => {
    if (!every(k)) return;
    let last = 0;
    for (let s = 0; s < r.n; s++) {
      const pt = [0, 1].map((e) => {
        const u = (s + e) / r.n, x = r.ax + (r.bx - r.ax) * u, z = r.az + (r.bz - r.az) * u, w = LIGHT.foot * (0.65 + 0.6 * hash01(Math.round(x * 2), Math.round(z * 2), 29 + k));
        const end = Math.min(r.openA ? u * r.n : 9, r.openB ? (1 - u) * r.n : 9), sp = Math.hypot(x - P.SPRING.x, z - P.SPRING.z) - P.SPRING.r; // steps from an open end; metres from the water
        const soft = Math.min(1, Math.max(0, end / 1.5)), wet = Math.min(1, Math.max(0, (sp - 0.5) / 5));
        const a = (0.3 + 0.18 * hash01(Math.round(x * 3), Math.round(z * 3), 41 + k)) * soft * soft * (3 - 2 * soft) * wet;
        const fy = ground(x - r.nx * 0.1, z - r.nz * 0.1, last), ix = x - r.nx * w, iz = z - r.nz * w;
        last = fy;
        return { x, z, fy, ix, iz, iy: ground(ix, iz, fy), a };
      });
      const [p0, p1] = pt;
      v(p0.x, p0.fy, p0.z, p0.a); v(p1.x, p1.fy, p1.z, p1.a); v(p1.ix, p1.iy, p1.iz, 0);
      v(p0.x, p0.fy, p0.z, p0.a); v(p1.ix, p1.iy, p1.iz, 0); v(p0.ix, p0.iy, p0.iz, 0);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'canyon:light';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 1; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  return { mesh, triangles: pos.length / 9, dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
