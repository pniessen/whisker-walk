import * as THREE from 'three';
import { hash01 } from './builder.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';

// The Woods landmark pass (the Great Oak and the fallen log). Both were plain
// cylinders. Here each is ONE vertex-coloured mesh that takes the place of the
// old one (same Mesh, same draw call), grown the way an old oak is: a trunk
// that flares into buttress ribs, furrowed bark whose ridges are lighter than
// its grooves, damp dark feet, moss on the shady side, and roots that fork and
// thin as they sink into the ground; a log that lies in the grass with a flared
// root end, a broken end with its rings, and silvery bare wood where the bark
// has gone. All of it is shape and paint of the wood already there: nothing is
// stuck on, nothing hangs, every root runs out of the trunk and into the
// ground. Seeded by hash01 only; no Math.random (the uuids are made under a
// local stream, so the Woods' pinned draw count does not move).

/** @typedef {number[]} Vert x, y, z, r, g, b */

const c3 = (/** @type {number} */ hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (/** @type {number[]} */ a, /** @type {number} */ k) => [a[0] * k, a[1] * k, a[2] * k];
const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const OAK_GROOVE = c3(0x47301e);
const OAK_RIDGE = c3(0x96693d);
const OAK_FOOT = c3(0x2f2216);
const MOSS = c3(0x5c7236);
const MOSS_DRY = c3(0x7a8442);
const LICHEN = c3(0x9aa78a);
const LOG_GROOVE = c3(0x35261a);
const LOG_RIDGE = c3(0x95683c);
const LOG_BARE = c3(0xa8977c);
const LOG_BARE_DARK = c3(0x7a6a52);
const GRAIN = c3(0xc4a678);
const GRAIN_RING = c3(0x9c7c52);
const GRAIN_RIM = c3(0x4a3524);

/** A little growing mesh: rows of vertices, joined into a skin. */
class Skin {
  constructor() { this.pos = /** @type {number[]} */ ([]); this.col = /** @type {number[]} */ ([]); this.idx = /** @type {number[]} */ ([]); }
  /** @param {Vert} v */
  add(v) { this.pos.push(v[0], v[1], v[2]); this.col.push(v[3], v[4], v[5]); return this.pos.length / 3 - 1; }
  /** Closed rows (same length each) joined row to row; `flip` turns the faces. @param {Vert[][]} rows */
  rows(rows, flip) {
    const ids = rows.map((r) => r.map((v) => this.add(v)));
    for (let i = 0; i + 1 < ids.length; i++) {
      const a = ids[i], b = ids[i + 1], n = a.length;
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n;
        if (flip) { this.idx.push(a[k], b[k], a[k2], a[k2], b[k], b[k2]); } else { this.idx.push(a[k], a[k2], b[k], a[k2], b[k2], b[k]); }
      }
    }
    return ids;
  }
  /** A fan from a closed row to one centre vertex. @param {number[]} ring @param {number} centre */
  fan(ring, centre, flip) {
    const n = ring.length;
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      if (flip) this.idx.push(ring[k], centre, ring[k2]); else this.idx.push(ring[k], ring[k2], centre);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/**
 * A root or limb: a thin tube along a path that tapers and closes in a point.
 * @param {Skin} S @param {{ p: number[], r: number, c: number[] }[]} pts @param {number} sides
 */
function tube(S, pts, sides) {
  const rows = pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const s = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const u = new THREE.Vector3().crossVectors(s, d).normalize();
    return Array.from({ length: sides }, (_, k) => {
      const t = (k / sides) * Math.PI * 2;
      const lit = 0.82 + 0.18 * Math.max(0, u.y * Math.sin(t) + s.y * Math.cos(t));
      return /** @type {Vert} */ ([
        q.p[0] + (s.x * Math.cos(t) + u.x * Math.sin(t)) * q.r,
        q.p[1] + (s.y * Math.cos(t) + u.y * Math.sin(t)) * q.r,
        q.p[2] + (s.z * Math.cos(t) + u.z * Math.sin(t)) * q.r,
        ...shade(q.c, lit)]);
    });
  });
  const ids = S.rows(rows, true);
  const last = pts[pts.length - 1];
  S.fan(ids[ids.length - 1], S.add([last.p[0], last.p[1] - 0.01, last.p[2], ...last.c]), true);
}

/**
 * A root that runs out of the trunk's foot, forks once and sinks. Heights are
 * in the oak's own frame (before its 1.6 scale).
 * @param {Skin} S @param {number} a bearing @param {number} k seed
 */
function forkRoot(S, a, k, low) {
  const at = (/** @type {number} */ ang, /** @type {number} */ r, /** @type {number} */ y) => [Math.cos(ang) * r, y, Math.sin(ang) * r];
  const wob = (/** @type {number} */ s) => (hash01(k, s, 951) - 0.5);
  const bark = mix(OAK_FOOT, OAK_RIDGE, 0.5);
  const earth = mix(OAK_FOOT, c3(0x4a3a24), 0.5);
  const sides = low ? 4 : 5;
  const a1 = a + wob(1) * 0.25;
  const stem = [
    { p: at(a, 0.28, 0.3), r: 0.17, c: bark },
    { p: at(a1, 0.5, 0.11), r: 0.12, c: bark },
    { p: at(a1 + wob(2) * 0.2, 0.7, 0.04), r: 0.085, c: mix(bark, earth, 0.4) },
  ];
  tube(S, stem, sides);
  if (low) return;
  // the fork: two arms of unequal thickness, one longer, both thinning into the ground
  const fa = a1 + 0.42 + wob(3) * 0.12, fb = a1 - 0.3 + wob(4) * 0.12;
  const f = stem[2].p;
  const arm = (/** @type {number} */ ang, /** @type {number} */ len, /** @type {number} */ r0) => {
    const pts = [{ p: f, r: r0, c: stem[2].c }];
    for (let i = 1; i <= 3; i++) {
      const t = i / 3;
      pts.push({ p: [f[0] + Math.cos(ang + wob(10 + i) * 0.3) * len * t, f[1] * (1 - t) - 0.012 * t, f[2] + Math.sin(ang + wob(10 + i) * 0.3) * len * t], r: Math.max(0.03, r0 * (1 - 0.6 * t)), c: mix(stem[2].c, earth, t) });
    }
    tube(S, pts, 4);
  };
  arm(fa, 0.6 + 0.14 * hash01(k, 5, 953), 0.075);
  arm(fb, 0.38 + 0.1 * hash01(k, 6, 954), 0.05);
}

const OAK_ROOT_ANGLES = [0.3, 1.5, 2.6, 4.9];

/**
 * The Great Oak's trunk: a 2-unit trunk (foot -0.08, top inside the crown at 2.05, as the plain one was),
 * flaring into buttresses, furrowed, mossy on the shady side, with forking roots.
 * @param {boolean} low
 */
export function greatOakTrunkGeometry(low = false) {
  const S = new Skin();
  const N = low ? 12 : 24;
  const ys = low ? [-0.08, 0.14, 0.7, 1.4, 2.05] : [-0.08, 0.03, 0.14, 0.3, 0.55, 0.85, 1.2, 1.6, 2.05];
  const lobe = (/** @type {number} */ a) => {
    let m = 0;
    for (const b of OAK_ROOT_ANGLES) { let d = Math.abs(a - b) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; m = Math.max(m, Math.exp(-((d / 0.34) ** 2))); }
    return m;
  };
  const ph = hash01(9.6, 21.4, 961) * 6;
  const rows = ys.map((y) => Array.from({ length: N }, (_, k) => {
    const a = (k / N) * Math.PI * 2;
    const t = Math.min(1, Math.max(0, y / 2));
    const flare = Math.exp(-Math.max(0, y) / 0.3);
    const ridge = 0.5 + 0.5 * Math.sin(a * 8 + 1.8 * Math.sin(y * 2.3 + a * 2) + ph);
    const base = (0.35 - 0.05 * t) * (1 + 0.5 * lobe(a) * flare + 0.06 * flare) * (1 + 0.1 * (ridge - 0.5)) * (y < 0 ? 0.95 : 1);
    // shady side (north, -z): moss up the foot, patchy; a few pale lichen spots higher up
    const shady = 0.5 - 0.5 * Math.sin(a);
    const patch = hash01(Math.round(a * 4), Math.round(y * 6), 962);
    const moss = shady * sstep(0.45, 1, patch * 0.8 + 0.4 * (1 - sstep(0, 0.9, y))) * (1 - sstep(0.3, 0.9, y));
    let col = mix(OAK_GROOVE, OAK_RIDGE, ridge ** 1.3);
    col = mix(col, OAK_FOOT, 0.45 * flare);
    col = mix(col, patch > 0.5 ? MOSS : MOSS_DRY, Math.min(0.55, moss));
    if (y > 0.6 && y < 1.7 && patch > 0.9 && ridge > 0.5) col = mix(col, LICHEN, 0.45);
    return /** @type {Vert} */ ([Math.cos(a) * base, y, Math.sin(a) * base, ...col]);
  }));
  S.rows(rows, true);
  OAK_ROOT_ANGLES.forEach((a, i) => forkRoot(S, a, i + 1, low));
  return S.geometry();
}

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier. @returns {'full' | 'low' | 'none'} */
export function landmarkTier(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return 'full';
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 'none';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'full';
}

/** A sawtooth along the broken end and a ragged rim (hash only). */
const jag = (/** @type {number} */ k, /** @type {number} */ s) => hash01(k, s, 971) - 0.5;

/**
 * The fallen log: along local z from -length/2 to length/2, its top at 0.5 (as the plain one),
 * root end at -z flaring and sinking, broken end at +z.
 * @param {number} length @param {boolean} low
 */
export function fallenLogGeometry(length, low = false) {
  const S = new Skin();
  const N = low ? 10 : 16;
  const M = low ? 7 : 13;
  const axis = 0.085;
  const ph = 2.1;
  const R0 = 0.4, R1 = 0.355;
  const rowAt = (/** @type {number} */ m) => {
    const t = m / (M - 1);
    const z = -length / 2 + t * length;
    const sink = m === 0 ? 0.12 : 0;
    const butt = Math.exp(-(z + length / 2) / 0.55);
    const wob = 1 + 0.03 * Math.sin(z * 2.4 + 1) + 0.02 * Math.sin(z * 5.1);
    return Array.from({ length: N }, (_, k) => {
      const a = (k / N) * Math.PI * 2; // a = pi/2 is the top
      const ridge = 0.5 + 0.5 * Math.sin(a * 6 + 1.4 * Math.sin(z * 1.7 + a) + ph);
      const R = (R0 + (R1 - R0) * t) * wob * (m === 0 ? 0.7 : 1);
      const rx = R * (1 + 0.5 * butt * Math.abs(Math.cos(a)));
      const ry = Math.min(0.41, R) * (1 + 0.03 * (ridge - 0.5));
      const up = Math.max(0, Math.sin(a));
      const patch = hash01(Math.round(z * 2), Math.round(a * 2), 973);
      // silvery bare wood on one flank where the bark has gone, with grain streaks along it
      const bare = sstep(0.7, 0.9, Math.cos(a - 0.2)) * sstep(0.5, 0.7, hash01(Math.round(z * 1.2), 1, 974) + 0.3 * Math.sin(z * 1.1));
      let col = mix(LOG_GROOVE, LOG_RIDGE, ridge ** 1.2);
      col = mix(col, mix(LOG_BARE_DARK, LOG_BARE, ridge), Math.min(0.95, bare));
      col = mix(col, patch > 0.45 ? MOSS : MOSS_DRY, up ** 2 * sstep(0.4, 0.8, patch) * 0.5 * (1 - bare));
      col = mix(col, OAK_FOOT, 0.5 * (m === 0 ? 1 : butt));
      return /** @type {Vert} */ ([Math.cos(a) * rx, axis + ry * Math.sin(a) - sink, z, ...col]);
    });
  };
  const rows = Array.from({ length: M }, (_, m) => rowAt(m));
  const ids = S.rows(rows, false);
  S.fan(ids[0], S.add([0, axis - 0.1, -length / 2, ...OAK_FOOT]), true);
  // the broken end: a bark rim, a pale ring of wood, a darker growth ring, a pith; the break is ragged
  const zEnd = length / 2;
  const R = R1 * (1 + 0.03 * Math.sin(zEnd * 2.4 + 1));
  const endRow = (/** @type {number} */ f, /** @type {number[]} */ col, /** @type {number} */ out) => Array.from({ length: N }, (_, k) => {
    const a = (k / N) * Math.PI * 2;
    return /** @type {Vert} */ ([Math.cos(a) * R * f, axis + Math.sin(a) * Math.min(0.41, R) * f, zEnd + out + 0.045 * jag(k, 1) * (1 - f * 0.5), ...col]);
  });
  const e = S.rows([rows[M - 1], endRow(0.985, GRAIN_RIM, 0.005), endRow(0.86, GRAIN, 0.0), endRow(0.58, GRAIN_RING, -0.015), endRow(0.3, GRAIN, -0.03)], false);
  S.fan(e[e.length - 1], S.add([0, axis, zEnd - 0.05, ...GRAIN_RING]), false);
  // two flaring roots at the sunk end, each forking
  if (!low) {
    for (const [i, side] of [-1, 1].entries()) {
      const bark = mix(OAK_FOOT, LOG_RIDGE, 0.4);
      const root = [
        { p: [side * 0.2, axis + 0.05, -length / 2 + 0.35], r: 0.1, c: bark },
        { p: [side * 0.42, axis - 0.03, -length / 2 + 0.2 - 0.1 * i], r: 0.07, c: bark },
        { p: [side * 0.62, axis - 0.1, -length / 2 + 0.02], r: 0.05, c: mix(bark, OAK_FOOT, 0.5) },
      ];
      tube(S, root, 4);
      tube(S, [{ p: root[2].p, r: 0.045, c: root[2].c }, { p: [side * 0.78, axis - 0.12, root[2].p[2] + 0.1], r: 0.03, c: root[2].c }, { p: [side * 0.88, axis - 0.14, root[2].p[2] + 0.18], r: 0.012, c: root[2].c }], 4);
    }
  }
  return S.geometry();
}

/**
 * Swap the Great Oak's plain trunk for the grown one (same mesh, same draw).
 * @param {THREE.Object3D} oak @param {{ quality?: unknown }} [o]
 */
export function dressGreatOak(oak, { quality = 'high' } = {}) {
  const trunk = /** @type {THREE.Mesh | undefined} */ (oak.children[0]);
  if (!trunk?.isMesh) return;
  const tier = landmarkTier(quality);
  if (tier === 'none') return;
  const low = tier === 'low';
  withLocalUuids('woods-great-oak-uuids', () => {
    const old = trunk.geometry;
    trunk.geometry = greatOakTrunkGeometry(low);
    trunk.material = litMaterial(0xffffff, { ...surfaceProps('bark'), vertexColors: true });
    old.dispose();
    trunk.position.y = 0;
  });
}

/**
 * Swap the fallen log's plain trunk for the grown one (the group's first child; its branch stub stays).
 * @param {THREE.Object3D} log @param {number} length @param {{ quality?: unknown }} [o]
 */
export function dressFallenLog(log, length, { quality = 'high' } = {}) {
  const trunk = /** @type {THREE.Mesh | undefined} */ (log.children[0]);
  if (!trunk?.isMesh) return log;
  const tier = landmarkTier(quality);
  if (tier === 'none') return log;
  const low = tier === 'low';
  withLocalUuids('woods-fallen-log-uuids', () => {
    const old = trunk.geometry;
    trunk.geometry = fallenLogGeometry(length, low);
    trunk.material = litMaterial(0xffffff, { ...surfaceProps('bark'), vertexColors: true });
    old.dispose();
    trunk.position.y = 0;
  });
  return log;
}
