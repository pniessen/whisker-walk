// THE ZINC QUAYS: WATER AND WEATHER (a beauty pass). The river was one flat sheet with a hard-edged pale stripe; the pond a plain disc. Now (ONE merged unlit mesh over the water, ONE draw):
//  - the wall bases hold a soft dark reflection of the stone and a broken line of pale foam; the bridge piers and the moored barge wear a foam collar; the stripe's hard edges are softened;
//  - long lens-shaped sheens (a bright run of them toward the low sun) and small V-shaped wind ripples lie on the river and sway slowly; nothing here is a point or a glow;
//  - the fountain pond gets three spreading rings, a splash of foam round the pedestal, and lily pads.
// And ONE draw of the shared nature kit's makeDrift (docs/nature-kit/water.md): plane-tree leaves (14 cm) come off the quay's row, tumble down on the wind, lie, and are blown along the paving.
// Seeded only (mulberry32, hash01), motion is a function of the life's clock `t`, reduced motion holds one still frame, LOW draws about half, LITE (bare, rung 5+) none. No light, no collider, no Points.
// Lives in the lazy stage (parisstageb.js wraps the life slot with addWater); nothing here runs at start-up. Written in place at build time and per frame: update allocates nothing.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './parisplan.js';
import { makeDrift } from './naturedrift.js';
import { tierOf } from './naturewatercore.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const STILL_T = 25; // the held moment under reduced motion
export const SEED = 0x2a71;
export const BUDGET_TRIANGLES = 2500; // this pass: the river mesh and the leaves together
const Y = 0.1, PY = 0.225; // the river's layers (its sheet is at 0.06, the stripe at 0.07) and the pond's (its water is at 0.2)
const X0 = -58, X1 = 58, ZN = P.NORTH_WALL.z + 0.4, ZS = P.SHELF.z - 1.1; // the river's reach in x, and the two wall faces that stand in it (the north wall's south face; the shelf's north face)
const RIPPLE_HEX = 0xf3ecd2, SHEEN_HEX = 0xfbe6b4, SHADE_HEX = 0x4f6e69, TREE_HEX = 0x4d7a45, FOAM_HEX = 0xf2efe0, MID_HEX = 0xb5bfab, DEEP_HEX = 0x3f5a54, PAD_HEX = 0x587f45, PAD2_HEX = 0x6b9150;
const BARGE_RECT = Object.freeze({ x0: P.BARGE.x - 4.5, x1: P.BARGE.x + 4.5, z0: P.BARGE.z - 1.2, z1: P.BARGE.z + 1.2 });
const LEAVES = Object.freeze([0xa9b45a, 0xc9a94a, 0x8fa650, 0xb9803f]); // plane leaves at golden hour: yellow-green, a few gone brown

/** 'lite' none, 'low' about half, else 'high' (the kit's own tiers). */
export const waterLevel = (/** @type {Tier} */ tier) => tierOf({ tier });

const _c = new THREE.Color();
const lin = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };

/** The river's quads, written into growing arrays: `v(x, z, hex, a)` adds a vertex, `tri` an index triple. Every layer is flat at one height. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const idx = [];
  return {
    pos, col, idx,
    v(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ a) { const c = lin(hex); pos.push(x, y, z); col.push(c[0], c[1], c[2], a); return pos.length / 3 - 1; },
    tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) { // wound so its face looks up
      const up = (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]) - (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]);
      if (up >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    },
  };
}
/** @typedef {ReturnType<typeof sink>} Sink */

/** A soft band along a polyline of points with outward normals: opaque-ish `a` at the line, 0 at `w` out, each point's strength varied by `noise` so it breaks up. */
function band(/** @type {Sink} */ s, /** @type {{ x: number, z: number, nx: number, nz: number }[]} */ pts, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ a, /** @type {number} */ noise, /** @type {number} */ seed, y = Y) {
  let prev = -1, prevO = -1;
  pts.forEach((p, i) => {
    const k = a * (1 - noise * hash01(i, seed, 11));
    const inn = s.v(p.x, y, p.z, hex, k), out = s.v(p.x + p.nx * w, y, p.z + p.nz * w, hex, 0);
    if (prev >= 0) { s.tri(prev, prevO, inn); s.tri(inn, prevO, out); }
    prev = inn; prevO = out;
  });
}
/** Points along a straight line from (ax, az) to (bx, bz) every `step` metres, all with the normal (nx, nz). */
function line(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz, /** @type {number} */ step, /** @type {number} */ nx, /** @type {number} */ nz) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, nx, nz }));
}
/** The two stretches of a wall outside the bridge's gap. */
const wallRuns = (/** @type {readonly [number, number]} */ gap) => /** @type {[number, number][]} */ ([[X0, gap[0] - 0.6], [gap[1] + 0.6, X1]]);

/** The wall bases: a soft dark reflection of the stone and a broken line of foam where the water meets it. */
function wallBases(/** @type {Sink} */ s, /** @type {number} */ step, low = false) {
  for (const [w, z, dir, seed] of /** @type {[typeof P.NORTH_WALL, number, number, number][]} */ ([[P.NORTH_WALL, ZN, 1, 3], [P.PARAPET, ZS, -1, 5]])) {
    for (const [a, b] of wallRuns(w.gap)) {
      band(s, line(a, z, b, z, step, 0, dir), 2.0, DEEP_HEX, 0.78, 0.45, seed);
      if (!low) band(s, line(a, z, b, z, step * 2.2, 0, dir), 0.9, SHADE_HEX, 0.55, 0.6, seed + 1);
      for (let x = a, k = 0; x < b; k++) { // the foam: a dash a metre or two long, a hand's width, then a gap
        const len = 0.8 + 1.8 * hash01(k, seed, 21), gap = 0.5 + 2.2 * hash01(k, seed, 22);
        if (hash01(k, seed, 23) > (low ? 0.6 : 0.28) && x + len < b) band(s, line(x, z + dir * 0.03, x + len, z + dir * 0.03, len / 2, 0, dir), 0.3 + 0.2 * hash01(k, seed, 24), FOAM_HEX, 0.95, 0.35, seed + k, Y + 0.004);
        x += len + gap;
      }
    }
  }
}

/** A foam collar round something standing in the water: a polyline of points (rectangle sides) with its outward normals. */
function collar(/** @type {Sink} */ s, /** @type {{ x: number, z: number, nx: number, nz: number }[]} */ pts, /** @type {number} */ seed) {
  band(s, pts, 0.7, SHADE_HEX, 0.4, 0.5, seed);
  band(s, pts, 0.32, FOAM_HEX, 0.8, 0.55, seed + 1, Y + 0.004);
}
const rectLoop = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1) => [
  ...line(x0, z0, x0, z1, 0.9, -1, 0).map((p, i, a) => (i === 0 ? { ...p, nx: -1, nz: -1 } : i === a.length - 1 ? { ...p, nx: -1, nz: 1 } : p)),
  ...line(x0, z1, x1, z1, 0.9, 0, 1).slice(1, -1),
  ...line(x1, z1, x1, z0, 0.9, 1, 0).map((p, i, a) => (i === 0 ? { ...p, nx: 1, nz: 1 } : i === a.length - 1 ? { ...p, nx: 1, nz: -1 } : p)),
  ...line(x1, z0, x0, z0, 0.9, 0, -1).slice(1, -1),
  { x: x0, z: z0, nx: -1, nz: -1 },
];

/** The bridge piers' water faces and the barge's hull get a foam collar. */
function collars(/** @type {Sink} */ s) {
  const D = P.FOOTBRIDGE.deck, R = P.RIVER;
  const nF = R.minZ + 1.5, sF = R.maxZ - 1.5; // the piers' water faces (z -10.5 and z 0.5)
  collar(s, [...line(D.minX - 0.25, nF - 1.4, D.minX - 0.25, nF, 0.6, -1, 0).map((p, i, a) => (i === a.length - 1 ? { ...p, nx: -1, nz: 1 } : p)), ...line(D.minX - 0.25, nF, D.maxX + 0.25, nF, 0.6, 0, 1).slice(1, -1), ...line(D.maxX + 0.25, nF, D.maxX + 0.25, nF - 1.4, 0.6, 1, 0).map((p, i) => (i === 0 ? { ...p, nx: 1, nz: 1 } : p))], 31);
  collar(s, [...line(D.minX - 0.25, sF + 1.4, D.minX - 0.25, sF, 0.6, -1, 0).map((p, i, a) => (i === a.length - 1 ? { ...p, nx: -1, nz: -1 } : p)), ...line(D.minX - 0.25, sF, D.maxX + 0.25, sF, 0.6, 0, -1).slice(1, -1), ...line(D.maxX + 0.25, sF, D.maxX + 0.25, sF + 1.4, 0.6, 1, 0).map((p, i) => (i === 0 ? { ...p, nx: 1, nz: -1 } : p))], 33);
  const B = BARGE_RECT;
  collar(s, rectLoop(B.x0, B.x1, B.z0, B.z1), 35);
}

/** The pale run's two hard edges (z -7 and z -3) get a soft middle-coloured band over them. */
function stripeEdges(/** @type {Sink} */ s, low = false) {
  for (const z of [-7, -3]) { // a band that is strongest at the edge and fades to both sides
    for (const dir of low ? [-1] : [-1, 1]) band(s, line(X0, z, X1, z, 6, 0, dir), 0.8, MID_HEX, 0.5, 0.25, 41 + dir, Y - 0.003);
  }
}

/** True where a sheen may not lie: under the bridge's deck, on the barge, or against a wall. */
const blocked = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z) => {
  const D = P.FOOTBRIDGE.deck, B = BARGE_RECT;
  return (x1 > D.minX - 0.8 && x0 < D.maxX + 0.8) || (z > B.z0 - 0.9 && z < B.z1 + 0.9 && x1 > B.x0 - 0.9 && x0 < B.x1 + 0.9);
};

/** Builds the river mesh (and its sway lists). `level` 'high' | 'low'. */
export function buildRiver(/** @type {'high' | 'low'} */ level) {
  const s = sink(), rnd = mulberry32(SEED), low = level === 'low';
  const st = low ? 2 : 1; // LOW: every other thing, and the bands at half the points
  wallBases(s, 2.2 * st * st, low);
  if (!low) collars(s);
  stripeEdges(s, low);
  /** @type {{ v0: number, n: number, ax: number, w: number, ph: number, ay: number }[]} */ const sway = [];
  /** A soft lens: bright in its middle, nothing at its rim, so it has no edge to read as a shape. Returns its centre vertex (the four rim vertices follow it). */
  const lens = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ L, /** @type {number} */ hw, /** @type {number} */ hex, /** @type {number} */ a, /** @type {number} */ dy) => {
    const c = s.v(x, Y + dy, z, hex, a), l = s.v(x - L / 2, Y + dy, z, hex, 0), t = s.v(x, Y + dy, z - hw, hex, 0), r = s.v(x + L / 2, Y + dy, z, hex, 0), b = s.v(x, Y + dy, z + hw, hex, 0);
    s.tri(c, l, t); s.tri(c, t, r); s.tri(c, r, b); s.tri(c, b, l);
    return c;
  };
  // the north bank's hedge and plane trees, reflected: a green wash along the wall and a darker soft mass under each crown (the river mirrors the garden, which is why it reads as a river)
  band(s, line(X0, ZN, X1, ZN, 3.4 * st, 0, 1), 3.6, TREE_HEX, 0.38, 0.5, 9, Y - 0.002);
  for (const q of P.planeTrees()) if (q.z < P.NORTH_WALL.z - 1 && !blocked(q.x - 2, q.x + 2, ZN + 2)) lens(q.x, ZN + 1.9, 7 * q.s, 1.1 * q.s, TREE_HEX, 0.4, 0.001);
  // the sheens: long soft lenses lying along the flow, a bright run of them toward the sun (the west) and a darker run in the shade of the north wall
  const zLo = ZN + 1.0, zHi = ZS - 0.7;
  for (let n = 0, tries = 0; n < 130 / st && tries < 4000; tries++) {
    const x = X0 + 6 + rnd() * (X1 - X0 - 12), z = zLo + rnd() * (zHi - zLo), L = 3.6 + rnd() * rnd() * 9, hw = 0.12 + rnd() * 0.26, k = rnd();
    if (0.3 + 0.7 * Math.abs(Math.sin(x * 0.09 + z * 0.55)) < rnd() || blocked(x - L / 2, x + L / 2, z)) continue;
    const sun = Math.max(0, Math.min(1, 0.5 - x / 60)); // 1 toward the west
    const bright = k < 0.35 + 0.4 * sun, a = bright ? 0.75 + 0.2 * sun : 0.38;
    const c = lens(x, z, L, hw, bright ? SHEEN_HEX : SHADE_HEX, a, 0);
    sway.push({ v0: c, n: 5, ax: 0.5 + rnd() * 0.9, w: 0.18 + rnd() * 0.22, ph: rnd() * 6.283, ay: a });
    n++;
  }
  // the wind ripples: short bright dashes lying across the sheens
  for (let n = 0, tries = 0; n < 70 / st && tries < 4000; tries++) {
    const x = X0 + 6 + rnd() * (X1 - X0 - 12), z = zLo + rnd() * (zHi - zLo), L = 0.6 + rnd() * 0.7;
    if (blocked(x - L, x + L / 2, z)) continue;
    const a = 0.8 + rnd() * 0.15, c = lens(x, z, L, 0.1, rnd() < 0.7 ? RIPPLE_HEX : SHADE_HEX, a, 0.002);
    sway.push({ v0: c, n: 5, ax: 0.3 + rnd() * 0.6, w: 0.25 + rnd() * 0.3, ph: rnd() * 6.283, ay: a });
    n++;
  }
  return { s, sway };
}

/** The fountain pond: three rings spreading from the pedestal, foam round its foot, lily pads. Returns the ring records (their vertex runs) for the clock. */
function buildPond(/** @type {Sink} */ s, /** @type {boolean} */ low) {
  const O = P.POND, SEG = 24;
  /** @type {{ v0: number, phase: number }[]} */ const rings = [];
  for (let k = 0; k < (low ? 2 : 3); k++) {
    const v0 = s.pos.length / 3;
    for (let i = 0; i < SEG; i++) { const a = (i / SEG) * 6.283; s.v(O.x + Math.cos(a), PY, O.z + Math.sin(a), FOAM_HEX, 0.5); s.v(O.x + Math.cos(a) * 1.1, PY, O.z + Math.sin(a) * 1.1, FOAM_HEX, 0.5); } // (laid out as a ring now, so the triangles are wound face up)
    for (let i = 0; i < SEG; i++) { const a = v0 + i * 2, b = v0 + ((i + 1) % SEG) * 2; s.tri(a, a + 1, b); s.tri(b, a + 1, b + 1); }
    rings.push({ v0, phase: k / (low ? 2 : 3) });
  }
  const foot = []; // foam round the pedestal's foot, broken
  for (let i = 0; i <= SEG; i++) { const a = (i / SEG) * 6.283; foot.push({ x: O.x + Math.cos(a) * 0.32, z: O.z + Math.sin(a) * 0.32, nx: Math.cos(a), nz: Math.sin(a) }); }
  band(s, foot, 0.55, FOAM_HEX, 0.9, 0.45, 51, PY + 0.004);
  const rim = []; // a soft shade just inside the stone rim
  for (let i = 0; i <= SEG; i++) { const a = (i / SEG) * 6.283; rim.push({ x: O.x + Math.cos(a) * (O.r - 0.15), z: O.z + Math.sin(a) * (O.r - 0.15), nx: -Math.cos(a), nz: -Math.sin(a) }); }
  band(s, rim, 0.5, DEEP_HEX, 0.5, 0.4, 53, PY - 0.002);
  const pads = low ? 4 : 7;
  for (let i = 0; i < pads; i++) { // each a round green pad with a notch, lying where the fountain's rings do not reach
    const a = 0.6 + i * 2.4 + hash01(i, 5, 61), d = 1.35 + 0.8 * hash01(i, 5, 62), r = 0.2 + 0.12 * hash01(i, 5, 63), cx = O.x + Math.cos(a) * d, cz = O.z + Math.sin(a) * d * 0.92;
    const hex = i % 2 ? PAD_HEX : PAD2_HEX, notch = hash01(i, 5, 64) * 6.283, c = s.v(cx, PY + 0.006, cz, hex, 1);
    let first = -1, last = -1;
    for (let j = 0; j <= 9; j++) { const t = notch + 0.45 + (j / 9) * (6.283 - 0.9), p = s.v(cx + Math.cos(t) * r, PY + 0.006, cz + Math.sin(t) * r, hex, 1); if (last >= 0) s.tri(c, last, p); else first = p; last = p; }
    void first;
  }
  return rings;
}

/** Writes pond ring `k` at time t: its radius grows from the pedestal to the rim and its strength fades out. */
function writeRing(/** @type {Float32Array} */ pos, /** @type {Float32Array} */ col, /** @type {{ v0: number, phase: number }} */ r, /** @type {number} */ t, /** @type {number} */ SEG) {
  const O = P.POND, f = (t * 0.16 + r.phase) % 1, rad = 0.55 + f * (O.r - 0.75), wd = 0.05 + 0.05 * f, a = Math.sin(f * Math.PI) * 0.85;
  for (let i = 0; i < SEG; i++) {
    const ang = (i / SEG) * 6.283, ca = Math.cos(ang), sa = Math.sin(ang), v = r.v0 + i * 2, broken = 0.55 + 0.45 * hash01(i, Math.floor(t * 0.16 + r.phase), 91);
    pos[v * 3] = O.x + ca * (rad - wd); pos[v * 3 + 2] = O.z + sa * (rad - wd);
    pos[(v + 1) * 3] = O.x + ca * (rad + wd); pos[(v + 1) * 3 + 2] = O.z + sa * (rad + wd);
    col[v * 4 + 3] = col[(v + 1) * 4 + 3] = a * broken;
  }
}

/** Adds the water and weather to the place's life: the river mesh over the water and the plane-tree leaves on the quay. Returns the same life, grown. */
export function addWater(/** @type {Record<string, any> & { update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = waterLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  const state = { level, triangles: 0, leaves: 0, t: STILL_T };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {ReturnType<typeof makeDrift> | null} */ let leaves = null;
  /** @type {(t: number) => void} */ let paint = () => {};
  if (scene && level !== 'lite') {
    const { s, sway } = buildRiver(level), rings = buildPond(s, level === 'low');
    const geo = new THREE.BufferGeometry(), SEG = 24;
    const pos = new Float32Array(s.pos), col = new Float32Array(s.col), base = Float32Array.from(pos), a0 = Float32Array.from(col);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(s.idx);
    geo.computeBoundingSphere();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'paris-water:river';
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(mesh);
    state.triangles = s.idx.length / 3;
    paint = (/** @type {number} */ t) => {
      for (const q of sway) {
        const dx = q.ax * Math.sin(q.w * t + q.ph), k = 0.7 + 0.3 * Math.sin(q.w * 1.7 * t + q.ph * 2);
        for (let i = 0; i < q.n; i++) { const v = q.v0 + i; pos[v * 3] = base[v * 3] + dx; col[v * 4 + 3] = a0[v * 4 + 3] * k; }
      }
      for (const r of rings) writeRing(pos, col, r, t, SEG);
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    paint(STILL_T);
    const QY = P.LEVELS.quayY, crowns = P.planeTrees().filter((q) => q.z > P.LEVELS.quayEdgeZ + 2).map((q) => ({ x: q.x, z: q.z, r: 1.3 * q.s, height: 3.2 * q.s + 0.8 * q.s }));
    leaves = makeDrift({ seed: SEED, tier: ctx?.tier, reducedMotion: still, kind: 'leaf', sources: crowns, count: 30, size: 0.52, colors: [...LEAVES], wind: { x: 0.55, z: 0.28 }, ground: QY + 0.014 });
    if (/** @type {THREE.Mesh} */ (leaves.object).isMesh) {
      leaves.object.name = 'paris-water:leaves';
      Object.assign(leaves.object.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(leaves.object);
      leaves.update(STILL_T, undefined); // the held frame (and the first one) already has leaves lying about
      state.leaves = leaves.count;
    }
  }
  const base = life.update;
  /** Moves the sheens, the ripples and the leaves by the life's own clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (still || level === 'lite') return;
    state.t = t;
    paint(t);
    leaves?.update(t, cat);
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    water: state,
    dispose() {
      if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; }
      if (leaves) { scene?.remove(leaves.object); leaves.dispose(); leaves = null; }
      dispose();
    },
  });
}
