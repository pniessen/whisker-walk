// =============================================================================
// WATTLE CREEK: WATER AND WEATHER (beauty pass, from the shared nature kit: docs/nature-kit/water.md). The billabong (18 x 10 m) and the rock pool were two flat painted discs with a hard white ring
// and nothing at their edge, and the dry creek bed a flat band of sand. Now: (1) the bank is darkened by damp red earth that fades out uneven over about two metres, with a few short wisps of pale scum
// riding the water's edge and breathing in and out; (2) two soft braids of damp, darker sand run down the dry creek bed, where the last flood's water ran; (3) round river cobbles lie in the shallows and along
// the creek bed's margins, the way a creek that runs once a year leaves them (the kit's makeStones: 80 triangles each, standing 9 cm proud of the sand).
// WHY (1) and (2) ARE OURS: the kit's makeShoreline only knows circles and rectangles; the billabong is an ellipse (rx 9, rz 5), and told to the kit as a chain of circles its damp ribbon fans into rays
// at every joint (tried, pictured, dropped). So the edge is one small mesh of ours (ellipse samples), and the braids ride in the same mesh: ONE draw call, the cobbles the second. Seeded (hash01), no random
// number, the clock is the walk's own. Reduced motion: the still frame. LOW: half the samples and cobbles. LITE: nothing. Part of the lazy stage's life (addWater, chained like the wind: wattlesway.js).
// This is a dry, rainless day (the plan's `evening` switch): no rain rings, no mist; the wind pass carries the drifting leaves and the sway.
// =============================================================================
import * as THREE from 'three';
import { makeStones, shallowSpots } from './naturewaterbed.js'; import { tierOf } from './naturewatercore.js';
import { hash01 } from './hashmath.js';
import * as P from './wattleplan.js';

const SEED = 0x3a77;
const WATER_Y = 0.045; // the painted water's height (wattleland.js)
const SAND_Y = 0.02; // the creek bed's painted sand
const GROUND_Y = 0.017; // the damp lies on the mud ring (0.014), under the rim disc (0.03)
const STILL_T = 1.9;
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth value noise, -1..1, from hash01 (no random number). */
const noise = (/** @type {number} */ x, /** @type {number} */ salt) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash01(i, salt, 3) * (1 - u) + hash01(i + 1, salt, 3) * u) * 2 - 1; };

/** The billabong's and the rock pool's water, as the kit's circle records (only for shallowSpots: the pebbles' places), a hair inside the painted water. Pure. */
export function wattleWaters() {
  /** @type {{ id: string, kind: 'circle', x: number, z: number, r: number }[]} */ const out = [];
  const chain = (/** @type {string} */ id, /** @type {{ x: number, z: number, rx: number, rz: number }} */ w, /** @type {number} */ n) => {
    for (let i = 0; i < n; i++) {
      const u = (-0.9 + (1.8 * i) / (n - 1)) * w.rx, r = w.rz * Math.sqrt(Math.max(0.04, 1 - (u / w.rx) ** 2)) - 0.12;
      out.push({ id: `${id}${i}`, kind: 'circle', x: w.x + u, z: w.z, r });
    }
  };
  chain('billabong', P.BILLABONG, 12);
  chain('pool', P.ROCK_POOL, 5);
  return out;
}

/** Seeded cobble places along the dry creek bed's margins: 1.8 to 2.8 m from its centre line (clear of the track's edge), off every collider, point of interest, the spawn and the water. Pure. */
export function creekCobbles(count = 10) {
  const pts = P.CREEK.points, colliders = P.wattleColliders();
  /** @type {{ x: number, z: number, y: number, scale: number }[]} */ const out = [];
  for (let k = 0; out.length < count && k < count * 60; k++) {
    const seg = Math.floor(hash01(k, 1, 31) * (pts.length - 1)), u = hash01(k, 2, 31);
    const [ax, az] = pts[seg], [bx, bz] = pts[seg + 1], len = Math.hypot(bx - ax, bz - az) || 1;
    const side = hash01(k, 3, 31) < 0.5 ? -1 : 1, d = 1.8 + hash01(k, 4, 31) * 1.0;
    const x = ax + (bx - ax) * u - ((bz - az) / len) * d * side, z = az + (bz - az) * u + ((bx - ax) / len) * d * side;
    if (P.pathGap(x, z) < 0.5 || P.inWater(x, z) || Math.hypot(x - P.WATTLE_SPAWN.x, z - P.WATTLE_SPAWN.z) < 3) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8) || P.WATTLE_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 1.8)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 1.2)) continue;
    out.push({ x, z, y: SAND_Y, scale: 0.8 + hash01(k, 5, 31) * 0.6 });
  }
  return out;
}

/** The cobbles: the billabong's and the pool's shallows, then the creek bed's margins. Pure. */
export function wattleStones() {
  const wet = shallowSpots({ waters: wattleWaters(), count: 6, seed: SEED, near: 0.4, far: 1.3, clump: 2 }).map((s) => ({ ...s, y: WATER_Y }));
  return [...wet, ...creekCobbles(8)];
}

/** @typedef {{ x: number, z: number, nx: number, nz: number, w: number, f: number }} Sample one point of an edge: where, its outward normal, how far its damp reaches, how much foam rides there */
/** The samples round an ellipse (centre, half-axes), the outward normal pointing away from the water. Pure. */
export function ringSamples(/** @type {{ x: number, z: number, rx: number, rz: number }} */ w, /** @type {number} */ n, /** @type {number} */ salt) {
  /** @type {Sample[]} */ const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nl = Math.hypot(c / w.rx, s / w.rz), arc = i * 0.9;
    const dampN = 0.5 + 0.5 * (0.6 * noise(arc * 0.45, salt) + 0.4 * noise(arc * 1.7, salt + 5)); // 0..1, uneven round the shore
    out.push({ x: w.x + c * (w.rx - 0.06), z: w.z + s * (w.rz - 0.06), nx: c / w.rx / nl, nz: s / w.rz / nl, w: (0.8 + 1.7 * dampN) * Math.min(1, w.rz / 3), f: smooth(0.15, 0.55, noise(arc * 0.5, salt + 11)) * smooth(-0.5, 0.2, noise(arc * 2.2, salt + 17)) });
  }
  return out;
}

/** One braid of damp sand down the creek: samples every `step` metres (2) along the creek's centre line, swinging to either side, tapering at both ends. Pure. */
export function braidSamples(/** @type {number} */ salt, /** @type {number} */ swing, step = 2) {
  const pts = P.CREEK.points;
  /** @type {Sample[]} */ const out = [];
  let run = 0;
  const total = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    for (let d = 0; d < len; d += step) {
      const s = run + d, off = swing * noise(s * 0.16, salt) + 0.25 * noise(s * 0.7, salt + 3), taper = smooth(0, 6, s) * smooth(0, 6, total - s);
      out.push({ x: ax + tx * d - tz * off, z: az + tz * d + tx * off, nx: -tz, nz: tx, w: (0.7 + 0.6 * (0.5 + 0.5 * noise(s * 0.3, salt + 7))) * taper, f: 0 });
    }
    run += len;
  }
  return out;
}

const RIP_COLS = 4;
/** The wind's wavelets: `n` seeded lenses of pale water, each drifting a few metres downwind (+x) in its own period and fading in and out; all start inside the billabong. Pure. */
export function ripples(/** @type {number} */ n) {
  const B = P.BILLABONG;
  return Array.from({ length: n }, (_, k) => {
    const a = hash01(k, 1, 41) * Math.PI * 2, r = Math.sqrt(hash01(k, 2, 41)) * 0.8;
    return { x: B.x + Math.cos(a) * r * B.rx - 1.5, z: B.z + Math.sin(a) * r * B.rz, len: 1.1 + hash01(k, 3, 41) * 1.6, hw: 0.07 + hash01(k, 4, 41) * 0.06, ph: hash01(k, 5, 41), per: 16 + hash01(k, 6, 41) * 14, run: 2.5 + hash01(k, 7, 41) * 2, tilt: (hash01(k, 8, 41) - 0.5) * 0.5 };
  });
}
const DAMP = new THREE.Color(0x5a3223), FOAM = new THREE.Color(0xeee6d2), SILT = new THREE.Color(0x9c7f58);

/**
 * makeWaterEdge({ seed, tier, reducedMotion }) — the billabong's and the pool's damp bank and foam wisps, and the creek bed's two braids, as ONE transparent unlit mesh (vertex colours with alpha, no texture,
 * no Points). `update(t)` breathes the foam (the still frame at reduced motion). About 800 triangles at HIGH, half at LOW; LITE nothing.
 * @param {{ tier?: { name?: string, bare?: boolean, rung?: number } | string | null, reducedMotion?: boolean }} o
 */
export function makeWaterEdge(o) {
  const tier = tierOf(o), group = new THREE.Group();
  if (tier === 'lite') return { object: group, tris: 0, update() {}, dispose() {} };
  const low = tier === 'low', still = !!o.reducedMotion;
  /** @type {{ rows: [number, number, number][], s: Sample[], closed: boolean, y: number, rgb: THREE.Color, foam: boolean }[]} */ const strips = [];
  // rows: [offset along the normal as a fraction of the sample's reach (damp) or in metres (foam), height, alpha]
  const ring = (/** @type {{ x: number, z: number, rx: number, rz: number }} */ w, /** @type {number} */ n, /** @type {number} */ salt) => {
    const s = ringSamples(w, low ? Math.ceil(n / 2) : n, salt);
    strips.push({ s, closed: true, y: GROUND_Y, rgb: DAMP, foam: false, rows: [[-0.1, 0, 0.42], [0.3, 0, 0.28], [1, 0, 0]] });
    strips.push({ s, closed: true, y: WATER_Y + 0.006, rgb: FOAM, foam: true, rows: [[0, 0, 0], [-0.16, 0, 1], [-0.55, 0, 0]] });
  };
  ring(P.BILLABONG, 60, 5); ring(P.ROCK_POOL, 22, 9);
  strips.push({ s: braidSamples(21, 0.8, low ? 4 : 2), closed: false, y: 0.03, rgb: SILT, foam: false, rows: [[-1, 0, 0], [0, 0, 0.3], [1, 0, 0]] });
  strips.push({ s: braidSamples(33, 1.2, low ? 4 : 2), closed: false, y: 0.031, rgb: SILT, foam: false, rows: [[-1, 0, 0], [0, 0, 0.22], [1, 0, 0]] });
  const wind = ripples(low ? 9 : 18); // the wind's wavelets on the billabong (a lens of pale water, 12 triangles)
  let verts = 0, idxCount = 0;
  for (const st of strips) { verts += st.s.length * st.rows.length; idxCount += (st.closed ? st.s.length : st.s.length - 1) * (st.rows.length - 1) * 6; }
  const ripBase = verts;
  verts += wind.length * RIP_COLS * 3; idxCount += wind.length * (RIP_COLS - 1) * 12;
  const pos = new Float32Array(verts * 3), col = new Float32Array(verts * 4), idx = new Uint32Array(idxCount);
  let v0 = 0, ii = 0;
  for (let k = 0; k < wind.length; k++) for (let c = 0; c < RIP_COLS - 1; c++) for (let r = 0; r < 2; r++) {
    const a = ripBase + (k * RIP_COLS + c) * 3 + r, b = a + 3;
    idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = b; idx[ii++] = b; idx[ii++] = a + 1; idx[ii++] = b + 1;
  }
  for (let q = ripBase * 4; q < col.length; q += 4) { col[q] = 0.93; col[q + 1] = 0.97; col[q + 2] = 0.96; }
  const base = strips.map((st) => { const b = v0; v0 += st.s.length * st.rows.length; return b; });
  strips.forEach((st, k) => {
    const n = st.s.length, R = st.rows.length, last = st.closed ? n : n - 1;
    for (let i = 0; i < last; i++) for (let r = 0; r < R - 1; r++) {
      const a = base[k] + i * R + r, b = base[k] + ((i + 1) % n) * R + r;
      idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = b; idx[ii++] = b; idx[ii++] = a + 1; idx[ii++] = b + 1;
    }
    for (let i = 0; i < n; i++) for (let r = 0; r < R; r++) {
      const q = (base[k] + i * R + r) * 4;
      col[q] = st.rgb.r; col[q + 1] = st.rgb.g; col[q + 2] = st.rgb.b;
    }
  });
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3), colAttr = new THREE.BufferAttribute(col, 4);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr); geo.setAttribute('color', colAttr); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wattle:waterEdge';
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(mesh);
  const frame = (/** @type {number} */ t) => {
    strips.forEach((st, k) => {
      const R = st.rows.length;
      st.s.forEach((p, i) => {
        const swash = 0.5 + 0.5 * Math.sin((t / 6.5) * Math.PI * 2 + i * 0.37);
        for (let r = 0; r < R; r++) {
          const [off, , a0] = st.rows[r], vi = base[k] + i * R + r;
          const d = st.foam ? off * (0.6 + 0.4 * swash) * (0.5 + 0.5 * p.f) : off * p.w;
          pos[vi * 3] = p.x + p.nx * d; pos[vi * 3 + 1] = st.y; pos[vi * 3 + 2] = p.z + p.nz * d;
          col[vi * 4 + 3] = st.foam ? a0 * p.f * (0.75 + 0.25 * swash) * 0.8 : a0;
        }
      });
    });
    wind.forEach((w, k) => {
      const life = t / w.per + w.ph, u = life - Math.floor(life), x = w.x + u * w.run, z = w.z + Math.sin(u * 3 + w.ph * 9) * 0.25;
      const B = P.BILLABONG, inside = smooth(1, 0.72, ((x - B.x) / B.rx) ** 2 + ((z - B.z) / B.rz) ** 2), a = Math.sin(u * Math.PI) ** 1.5 * inside * 0.5;
      const ca = Math.cos(w.tilt), sa = Math.sin(w.tilt);
      for (let c = 0; c < RIP_COLS; c++) {
        const s = (c / (RIP_COLS - 1)) * 2 - 1, along = s * w.len / 2, hw = w.hw * (1 - s * s) * (0.8 + 0.2 * Math.sin(t * 0.8 + w.ph * 20));
        const cx = x + sa * along, cz = z + ca * along; // crests run across the wind (the wind blows towards +x)
        for (let r = 0; r < 3; r++) {
          const vi = ripBase + (k * RIP_COLS + c) * 3 + r, side = (r - 1) * hw;
          pos[vi * 3] = cx + ca * side; pos[vi * 3 + 1] = WATER_Y + 0.008; pos[vi * 3 + 2] = cz - sa * side;
          col[vi * 4 + 3] = r === 1 ? a * (1 - s * s) : 0;
        }
      }
    });
    posAttr.needsUpdate = true; colAttr.needsUpdate = true;
  };
  frame(STILL_T);
  return {
    object: group, tris: idxCount / 3,
    update(/** @type {number} */ t) { if (!still) frame(t); },
    dispose() { group.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

/** Adds the water dressing to a life object; chains update and dispose, keeps every other member. */
export function addWater(/** @type {{ update?: (dt: number, t: number, cat?: unknown) => unknown, dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null } | undefined} */ ctx) {
  if (!ctx?.scene) return life;
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const edge = makeWaterEdge(base);
  const stones = makeStones({ ...base, spots: wattleStones(), y: WATER_Y, top: 0.09, size: 0.27, colors: [0xa89a86, 0x8d7f6e, 0xb8a88f, 0x7d6c5c, 0x9a8470, 0xc0b49c] });
  const pieces = [edge, stones];
  for (const p of pieces) if (/** @type {THREE.Mesh} */ (p.object).isMesh || p.object.children.length) ctx.scene.add(p.object); // (a LITE tier gives an empty group: nothing added)
  let done = false;
  return {
    ...life,
    water: { pieces },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update?.(dt, t, cat); for (const p of pieces) p.update(t, cat); },
    dispose() { life.dispose(); if (done) return; done = true; for (const p of pieces) p.dispose(); },
  };
}
