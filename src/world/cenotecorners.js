// =============================================================================
// CENOTE PUEBLO beauty pass: NATURE CORNERS (lazy, part of the life's chunk: cenotestageb.js; nothing here runs at start-up). Four small composed scenes close beside the lane, at the cat's height,
// of things that really lie about on dry limestone hill-country with a damp sinkhole below it (the Yucatan's own kind of ground; a made-up village, no real place):
//   1. a fallen fig branch (a log, west of the lane's foot): moss painted into its bark, three bracket fungi on the lane side, a kit fern at its end;
//   2. a limestone outcrop (east of the lane's foot): pale weathered rock, moss in its top and hollows, kit ferns at both ends (they root where limestone stays damp), a land snail on it;
//   3. fallen tamarind pods under the tamarind tree nearest the lane: brown curved pods, a few limestone chips, a fern;
//   4. a second fallen branch, higher up the lane, with its fungi.
// One merged mesh (vertex colours, no texture) and one kit fern builder: two draw calls, no light. Two small circle colliders (cenoteplan.js CORNER_COLLIDERS): the outcrop and the west branch. Seeded (hash01 and fixed sites only), clear of the lane, the paths, the solids and the
// points of interest. LOW draws about half, LITE none; nothing here moves except the kit ferns, which hold one still frame under reduced motion. No people, no offerings, nothing sacred.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplantflora.js';
import { wearRung } from './cenotebeauty.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

/** What this layer may ever draw (a test reads it): up to 2,500 triangles in two draw calls on the top rung. */
export const CORNERS = Object.freeze({ maxTriangles: 2500, drawCalls: 2 });
/** The corners: where they lie (metres), what they are, how they turn. Every one is 1.2 to 3 m off the lane's edge, none on a path, a solid or a point of interest. */
export const SITES = Object.freeze([
  Object.freeze({ id: 'branch-west', kind: 'log', x: -2.95, z: 24.6, yaw: 0.55, len: 2.7, rad: 0.3, ferns: [[-0.95, 0.35]] }),
  Object.freeze({ id: 'outcrop-east', kind: 'outcrop', x: 3.5, z: 22.4, yaw: 0.9, len: 2.1, rad: 0.85, ferns: [[-0.85, -0.2], [0.85, 0.25]] }),
  Object.freeze({ id: 'tamarind-pods', kind: 'pods', x: 5.3, z: 26.4, yaw: 0.2, len: 1.5, rad: 0.55, ferns: [[0.5, -0.3]] }),
  Object.freeze({ id: 'branch-hill', kind: 'log', x: 3.4, z: 11.2, yaw: -0.45, len: 2.3, rad: 0.22, ferns: [] }),
]);

const LIMESTONE = [0xe6dcc0, 0xd9ceb0, 0xcdbf9f], MOSS = [0x587a2e, 0x6b8a36, 0x4a6a2a], BARK = [0x8c7558, 0x9c8568, 0x7a644a];
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth deterministic wobble in -1..1 (a few sines: no random number, no table). */
const wob = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) => (Math.sin(x * 7.3 + s) + Math.sin(y * 5.1 + z * 6.7 + s * 1.7) + Math.sin(z * 8.9 - x * 3.3 + s * 2.3)) / 3;

/** Fills a geometry with colours from `f(x, y, z, nx, ny, nz)` (y is metres above the ground there), then makes it plain non-indexed with a uv, so two of them merge. */
function finish(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color} */ f) {
  geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  return g;
}

/** A weathered limestone lump: a smooth rounded rock with a flat sunk base, bedding bands in its colour and moss painted into its top and hollows. */
function rock(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ salt, /** @type {number} */ detail, /** @type {number} */ mossy) {
  /** @type {THREE.BufferGeometry} */ let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), k = 1 + 0.2 * wob(px, py, pz, salt) + 0.07 * wob(px * 2.3, py * 2.3, pz * 2.3, salt + 4);
    let lx = px * k * rx, ly = Math.max(py * k, -0.2) * ry, lz = pz * k * rz;
    ly = ly < 0 ? ly * 0.35 : ly; // a flat sunk base, a round shoulder
    const c = Math.cos(yaw), s = Math.sin(yaw);
    p.setXYZ(i, x + lx * c + lz * s, ly + ry * 0.12, z - lx * s + lz * c);
  }
  return finish(g, (vx, vy, vz, _nx, ny) => {
    const band = 0.5 + 0.5 * Math.sin(vy * 11 + wob(vx, 0, vz, salt) * 2);
    let c = mix(col(LIMESTONE[0]), col(LIMESTONE[2]), band * 0.7 + 0.15 * wob(vx * 3, vy * 3, vz * 3, salt));
    const m = 0.85 * sst(0.1, 0.55, ny * 0.8 + 0.55 * wob(vx * 2.1, vy * 2.1, vz * 2.1, salt + 9) - 0.3 + mossy * 0.3) * (vy > 0.04 ? 1 : 0.4);
    c = mix(c, mix(col(MOSS[0]), col(MOSS[1]), 0.5 + 0.5 * wob(vx * 5, vy * 5, vz * 5, salt + 2)), m);
    return mix(c, col(0x4a4638), sst(0.09, -0.02, vy) * 0.5); // the foot is earth-stained
  });
}

/** The highest point of a geometry within `r` metres (across) of (x, z): where a small thing can rest on it. */
function topAt(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const p = g.attributes.position; let y = 0;
  for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < r) y = Math.max(y, p.getY(i));
  return y;
}

/** A fallen branch: a lumpy tapering tube lying on the ground along its slant, bark in long streaks, moss painted on its top, a pale broken end. Returns { geo, spots } (spots: where fungi may sit, on the lane side). */
function log(/** @type {typeof SITES[number]} */ s, /** @type {number} */ rings, /** @type {number} */ sides, /** @type {number} */ mossy) {
  const ax = Math.cos(s.yaw), az = Math.sin(s.yaw), pos = [], idx = [];
  const radiusAt = (/** @type {number} */ t) => s.rad * (1.1 - 0.35 * t) * (1 + 0.06 * Math.sin(t * 17 + s.x) + (t > 0.92 ? -0.12 * sst(0.92, 1, t) : 0)); // thick at the foot, thinner toward the tip, a knuckle or two
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, along = (t - 0.5) * s.len, r = radiusAt(t), cx = s.x + ax * along, cz = s.z + az * along;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2, rr = r * (1 + 0.08 * wob(cx * 3 + j, a, cz * 3, 5));
      pos.push(cx + Math.sin(a) * rr * -az, r * 0.78 + Math.cos(a) * rr, cz + Math.sin(a) * rr * ax);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides; idx.push(a, c, b, b, c, d); }
  const cap = (/** @type {number} */ ring, /** @type {boolean} */ flip) => { // a flat end, fanned from its middle
    const ci = pos.length / 3, t = ring / rings, along = (t - 0.5) * s.len;
    pos.push(s.x + ax * along, radiusAt(t) * 0.78, s.z + az * along);
    for (let j = 0; j < sides; j++) { const a = ring * sides + j, b = ring * sides + ((j + 1) % sides); idx.push(ci, flip ? b : a, flip ? a : b); }
  };
  cap(0, false); cap(rings, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const geo = finish(g, (vx, vy, vz, _nx, ny) => {
    const along = ((vx - s.x) * ax + (vz - s.z) * az) / s.len + 0.5, streak = 0.5 + 0.5 * Math.sin((vx * -az + vz * ax) * 70 + wob(vx, 0, vz, 3) * 4);
    let c = mix(col(BARK[0]), col(BARK[2]), streak * 0.8 + 0.2 * wob(vx * 4, vy * 4, vz * 4, 8));
    if (along < 0.04 || along > 0.96) c = mix(c, col(0xcdb48a), 0.7); // the pale wood of the broken ends
    const m = sst(0.2, 0.6, ny * 0.9 + 0.6 * wob(vx * 3.1, 0, vz * 3.1, s.x) + mossy * 0.5 - 0.35);
    c = mix(c, mix(col(MOSS[2]), col(MOSS[1]), 0.5 + 0.5 * wob(vx * 6, vy * 6, vz * 6, 2)), m);
    return c.multiplyScalar(0.8 + 0.2 * sst(-0.3, 0.6, ny)); // the underside a touch darker (one factor, all three channels)
  });
  const sg = -az * -s.x >= 0 ? 1 : -1; // which way round the log faces the lane (toward x 0)
  const spots = [0.3, 0.52, 0.72].map((t) => ({ x: s.x + ax * (t - 0.5) * s.len, z: s.z + az * (t - 0.5) * s.len, t, r: radiusAt(t), nx: sg * -az, nz: sg * ax }));
  return { geo, spots };
}

/** One bracket fungus: a flat half-dome shelf set half into the wood (cream rim and underside, tan to russet rings above), of radius `r` metres. */
function bracket(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ r, /** @type {number} */ salt) {
  const g = new THREE.SphereGeometry(1, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(r, r * 0.34, r * 0.85);
  g.rotateZ(0.14); g.rotateY(Math.atan2(nx, nz) + Math.PI / 2);
  g.translate(x, y, z);
  return finish(g, (vx, vy, vz) => {
    const d = Math.hypot(vx - x, vz - z) / r, ring = 0.5 + 0.5 * Math.sin(d * 11 + salt);
    return d > 0.86 ? col(0xefe3c6) : mix(col(0xd2a468), col(0x8e5c30), ring * 0.65 + 0.2 * (1 - d));
  });
}

/** A land snail resting on a rock: a banded round shell on a short pale body (real size: about 3 cm). */
function snail(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
  const shell = new THREE.SphereGeometry(0.019, 8, 5), body = new THREE.SphereGeometry(0.014, 6, 4);
  shell.scale(1, 0.95, 0.9); shell.translate(0, 0.022, -0.002);
  body.scale(2.4, 0.6, 1); body.translate(0.012, 0.007, 0.0);
  const s = finish(shell, (_vx, vy) => mix(col(0xb08a52), col(0x6e4a2a), 0.5 + 0.5 * Math.sin(vy * 220)));
  const b = finish(body, () => col(0xcfc3a6));
  const m = mergeGeometries([s, b]);
  m.rotateY(yaw); m.translate(x, y, z);
  return m;
}

/** A fallen tamarind pod: a brown, slightly curved, bumpy tube about 12 cm long lying on the ground. */
function pod(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ bend) {
  const segs = 5, sides = 5, pos = [], idx = [], c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs - 0.5, lx = t * len, lz = bend * (1 - 4 * t * t) * len, r = 0.0085 * (0.65 + 0.35 * Math.sin((i / segs) * Math.PI)) * (1 + 0.25 * (i % 2));
    for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2; pos.push(x + (lx + 0 * Math.cos(a)) * c + (lz + Math.sin(a) * r) * s, 0.0085 * 0.7 + Math.cos(a) * r, z - (lx) * s + (lz + Math.sin(a) * r) * c); }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides), cc = a + sides, d = b + sides; idx.push(a, cc, b, b, cc, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return finish(g, (_vx, vy) => mix(col(0x7a4f30), col(0xa87a4c), sst(0, 0.017, vy)));
}

/** Every corner's solid pieces, painted, conformed to the ground and merged into one geometry. `rung` is 'high' or 'low'. */
export function cornerGeometry(/** @type {'high' | 'low'} */ rung) {
  const hi = rung === 'high', parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const sites = hi ? SITES : SITES.filter((s) => s.id === 'branch-west' || s.id === 'outcrop-east');
  for (const s of sites) {
    if (s.kind === 'log') {
      const { geo, spots } = log(s, hi ? 10 : 6, hi ? 10 : 6, 0.5);
      parts.push(geo);
      const n = hi ? 3 : 1;
      for (let i = 0; i < n; i++) { const k = spots[i], up = k.r * (0.55 + 0.32 * i); parts.push(bracket(k.x + k.nx * k.r * 0.9, up, k.z + k.nz * k.r * 0.9, k.nx, k.nz, 0.12 - 0.02 * i, i + s.x)); }
    } else if (s.kind === 'outcrop') {
      const d = hi ? 2 : 1, ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
      const top = rock(s.x, s.z, s.len * 0.5, s.rad * 0.8, s.len * 0.36, s.yaw, 3, d, 1);
      parts.push(top);
      parts.push(rock(s.x + ca * 1.15, s.z - sa * 1.15, 0.5, 0.3, 0.42, s.yaw + 0.6, 7, 1, 1));
      if (hi) parts.push(snail(s.x - 0.1, topAt(top, s.x - 0.1, s.z + 0.2, 0.14) - 0.006, s.z + 0.2, 0.9)); // the shell sits on the rock's own surface
    } else if (hi) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + hash01(s.x, i, 21) * 0.8, d = 0.72 + hash01(s.z, i, 22) * 0.45;
        parts.push(pod(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d * 0.7, hash01(i, s.x, 23) * Math.PI, 0.11 + hash01(i, s.z, 24) * 0.04, 0.07 + hash01(i, 2, 25) * 0.05));
      }
      parts.push(rock(s.x + 0.15, s.z - 0.1, 0.62, 0.4, 0.5, s.yaw, 13, 2, 0.3)); for (let i = 0; i < 3; i++) parts.push(rock(s.x - 0.55 + i * 0.5, s.z + 0.55 - i * 0.2, 0.09 + 0.03 * i, 0.05, 0.08, i, 11 + i, 0, 0.3));
    }
  }
  const geo = mergeGeometries(parts, false);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + P.hillY(p.getZ(i))); // everything was made as height above the ground: lay it on the hill
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  return geo;
}

/** The kit ferns' places (x, z) for a rung: at the ends of the corners that have them. */
export function fernPlaces(/** @type {'high' | 'low'} */ rung) {
  const out = /** @type {{ x: number, z: number, y: number, yaw: number, scale: number }[]} */ ([]);
  for (const s of rung === 'high' ? SITES : SITES.filter((q) => q.id === 'branch-west' || q.id === 'outcrop-east')) {
    const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
    for (const [u, v] of s.ferns) { const x = s.x + ca * u - sa * v, z = s.z + sa * u + ca * v; out.push({ x, z, y: P.hillY(z), yaw: hash01(x, z, 31) * 6.28, scale: 1 }); }
  }
  return out;
}

/** Ground that is clear: off every path, solid and point of interest (the sites are fixed, and a test reads this). */
export function siteClear(/** @type {number} */ x, /** @type {number} */ z, pad = 0.9) {
  if (Q.pathGap(x, z) < pad) return false;
  for (const c of P.cenoteColliders()) if (!P.CORNER_COLLIDERS.some((k) => k.x === c.x && k.z === c.z) && Math.hypot(x - c.x, z - c.z) < c.r + 0.3) return false;
  for (const p of P.CENOTE_POIS) if (Math.hypot(x - p.x, z - p.z) < 2.5) return false;
  return true;
}

/** The layer: `ctx` is the life's own { scene, reducedMotion, tier }. LITE adds nothing. */
export function createCenoteCorners(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const rung = wearRung(ctx.tier), group = new THREE.Group();
  group.name = 'cenote:corners';
  /** @type {ReturnType<typeof makeFern> | null} */ let ferns = null;
  let mesh = /** @type {THREE.Mesh | null} */ (null), mat = /** @type {THREE.Material | null} */ (null);
  const info = { triangles: 0, drawCalls: 0 };
  if (rung !== 'lite') {
    const geo = cornerGeometry(rung);
    mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
    mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'cenote:corners-solid'; mesh.castShadow = true; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
    group.add(mesh);
    info.triangles += geo.attributes.position.count / 3; info.drawCalls++;
    ferns = makeFern({ placements: fernPlaces(rung), seed: 5, tier: rung, reducedMotion: !!ctx.reducedMotion, frond: 0x5a8c3e });
    group.add(ferns.object);
    info.triangles += ferns.stats.count * ferns.stats.trianglesEach; info.drawCalls += ferns.stats.draws;
  }
  ctx.scene.add(group);
  let S = 0, disposed = false;
  return {
    object: group, info,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed || !ferns) return;
      if (!ctx.reducedMotion) S += Math.min(dt, 0.1);
      ferns.update(S, cat);
    },
    dispose() {
      if (disposed) return; disposed = true;
      ctx.scene.remove(group); ferns?.dispose(); mesh?.geometry.dispose(); mat?.dispose();
    },
  };
}

/** Joins the layer to the village's own life: one update, one dispose. */
export function withCorners(/** @type {typeof import('./cenotelife.js').createCenoteLife} */ createLife) {
  return (/** @type {Parameters<typeof import('./cenotelife.js').createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), corners = createCenoteCorners(ctx);
    return { ...life, corners, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); corners.update(dt, t, cat); }, dispose() { corners.dispose(); life.dispose(); } };
  };
}
