// =============================================================================
// SUNREED, beauty pass "far view and air". Part of the lazy stage (hooked in by sunreedstageb.js; nothing here runs at start-up).
// The Nile-valley country the village sits in, drawn so it reads as one wide real landscape: ridge after ridge of dunes in the west going paler and pinker with distance (the warm light on the
// faces that look at the sun, blue-brown shade on the others), the pale limestone escarpment of the desert edge in layered strata behind them, low brown hills beyond the far bank to the east, a
// mackerel sky of small high cloud lenses lit gold on top and rose underneath, and the soft shadows of other clouds drifting over the village. Nature is true: the strata, the dune trains and the
// cultivated green strip against the desert are what the real river valley looks like.
// TWO draw calls: one opaque merged mesh (ridges and clouds, haze painted into the vertex colours by distance, so it stays right whatever the fog) and one soft transparent mesh (the cloud shadows,
// the only moving thing: a slow drift along z, tiled so the wrap is seamless; reduced motion holds a pleasant still frame). Seeded by hash01 only: no random number, no clock (the caller's dt moves it).
// LOW builds half the columns, lenses and shadows; LITE (and the bare rung) builds nothing. No collider, no light, no shadow caster.
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { LOOK, SAND_RISE } from './pyramidsplan.js';

const TAU = Math.PI * 2;
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
/** Smooth periodic value noise: u in turns*f, a lattice of f points that wraps. */
const vnoise = (/** @type {number} */ u, /** @type {number} */ f, /** @type {number} */ salt) => {
  const i = Math.floor(u), t = u - i;
  const a = hash01(((i % f) + f) % f, 0, salt), b = hash01((((i + 1) % f) + f) % f, 0, salt);
  return a + (b - a) * sm(t);
};
const west = (/** @type {number} */ th) => 0.5 + 0.5 * Math.cos(th - Math.PI); // 1 due west (-x), 0 due east
const FOG_NEAR = 90, FOG_SPAN = 240;

/** What the world stands on far out: the sand's height in the west, the green bank's in the east. */
const plainY = (/** @type {number} */ x) => (x < -60 ? SAND_RISE.y : 0);

export const FAR_RULE = Object.freeze({
  /** Ridge rings: radius (m) from the village's middle, columns around, and the strength of the hills in each direction. */
  layers: Object.freeze([
    Object.freeze({ id: 'dune-near', R: 150, cols: 72, base: 3, west: 13, east: 0, kind: 'dune' }),
    Object.freeze({ id: 'dune-mid', R: 188, cols: 72, base: 4, west: 19, east: 3, kind: 'dune' }),
    Object.freeze({ id: 'hills-east', R: 205, cols: 40, base: 0, west: 0, east: 26, kind: 'hills' }),
    Object.freeze({ id: 'dune-far', R: 262, cols: 64, base: 8, west: 22, east: 12, kind: 'dune' }),
    Object.freeze({ id: 'escarpment', R: 236, cols: 52, base: 0, west: 24, east: 0, kind: 'strata' }),
  ]),
  clouds: Object.freeze({ groups: 6, lenses: 4, R: 245 }),
  shade: Object.freeze({ period: 120, perTile: 2, tiles: 4, speed: 1.3, still: 34 }),
  triCap: 2400,
});

const HAZE = new THREE.Color(LOOK.horizon);
/** A colour hazed by distance the way the fog would haze it, so the baked ridges match the plain they stand on. */
const hazed = (/** @type {number} */ hex, /** @type {number} */ R, /** @type {THREE.Color} */ fog, /** @type {number} */ extra = 0) => new THREE.Color(hex).lerp(fog, clamp01(clamp01((R - FOG_NEAR) / FOG_SPAN) * 0.5 + extra));

/** Growing lists of triangles with a colour each corner. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const v = (/** @type {number[]} */ p, /** @type {THREE.Color} */ c) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); };
  return {
    tri(/** @type {number[]} */ a, /** @type {THREE.Color} */ ca, /** @type {number[]} */ b, /** @type {THREE.Color} */ cb, /** @type {number[]} */ c, /** @type {THREE.Color} */ cc) { v(a, ca); v(b, cb); v(c, cc); },
    quad(/** @type {number[]} */ a, /** @type {THREE.Color} */ ca, /** @type {number[]} */ b, /** @type {THREE.Color} */ cb, /** @type {number[]} */ c, /** @type {THREE.Color} */ cc, /** @type {number[]} */ d, /** @type {THREE.Color} */ cd) { // a b along the lower edge, c d along the upper
      v(a, ca); v(b, cb); v(c, cc); v(c, cc); v(b, cb); v(d, cd);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      return g;
    },
    count: () => pos.length / 9,
  };
}

/** The dune and hill rings. `detail` 1 is full, 0.5 is LOW. */
function ridgeLayer(/** @type {ReturnType<typeof sink>} */ s, /** @type {(typeof FAR_RULE.layers)[number]} */ L, /** @type {number} */ detail, /** @type {THREE.Color} */ fog, /** @type {number} */ li) {
  const cols = Math.max(12, Math.round(L.cols * detail));
  const arcOnly = L.kind === 'strata' || L.kind === 'hills';
  const mid = L.kind === 'strata' ? Math.PI - 1.15 : 0, half = L.kind === 'strata' ? 0.95 : 1.5; // the escarpment lies south-west, so the monument stands against clear sky
  const th0 = arcOnly ? mid - half : 0, span = arcOnly ? half * 2 : TAU;
  const N = arcOnly ? cols : cols;
  const f1 = 5 + li, f2 = 13 + li * 2;
  /** @type {{ x: number, z: number, h: number, lit: number, th: number }[]} */ const col = [];
  for (let i = 0; i <= N; i++) {
    const th = th0 + (span * i) / N;
    const wst = west(th), est = 1 - wst;
    const u = (th / TAU) * f1, w = (th / TAU) * f2;
    const wob = (vnoise(u, f1, li + 1) - 0.5) * 2 * 0.5 + (vnoise(w, f2, li + 40) - 0.5) * 0.5; // -0.5..0.5
    const R = L.R + wob * 26 + (vnoise((th / TAU) * 9, 9, li + 70) - 0.5) * 18;
    const strength = L.base + L.west * wst + L.east * est;
    let h;
    if (L.kind === 'strata') {
      const taper = sm(Math.pow(Math.max(0, Math.sin((Math.PI * i) / N)), 0.8)); // the escarpment slopes away at both ends into low ground
      const notch = vnoise((th / TAU) * 17, 17, 91) < 0.2 ? 0.45 : 1; // a wadi cuts the rim here and there
      h = strength * taper * (0.62 + 0.38 * vnoise(u * 1.7, 9, li + 5)) * notch;
    } else if (L.kind === 'hills') {
      const taper = Math.pow(Math.max(0, Math.sin((Math.PI * i) / N)), 0.6);
      const mesa = vnoise((th / TAU) * 11, 11, li + 12) > 0.7 ? 1.25 : 1; // a flat-topped one now and then
      h = strength * taper * (0.35 + 0.65 * vnoise(u * 1.3, 7, li + 5)) * mesa;
    } else {
      const saw = (u * 3 + 0.37) % 1; // a dune's long windward slope and short slip face
      h = strength * (0.2 + 0.5 * vnoise(u, f1, li + 5) + 0.25 * vnoise(w, f2, li + 9) + 0.25 * saw * saw);
    }
    col.push({ x: R * Math.cos(th), z: R * Math.sin(th), h, lit: 0, th });
  }
  for (let i = 0; i <= N; i++) col[i].lit = clamp01(0.5 + (col[Math.min(N, i + 1)].h - col[Math.max(0, i - 1)].h) * 0.7 / Math.max(2, L.west * 0.35 + 2)); // per column, so the colour runs smoothly across a face: the rising side takes the light
  for (let i = 0; i < N; i++) {
    const a = col[i], b = col[i + 1];
    const Rm = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
    const pa = plainY(a.x), pb = plainY(b.x);
    if (L.kind === 'strata') {
      const rows = [0, 0.2, 0.42, 0.64, 0.84, 1], tones = [0xb98a58, 0xdcc08c, 0xc49a62, 0xdfc08f, 0xb88858, 0xe4cc9c];
      const pa0 = (/** @type {number} */ r) => [a.x * (1 - 0.1 * (1 - r)), pa + a.h * r, a.z * (1 - 0.1 * (1 - r))], pb0 = (/** @type {number} */ r) => [b.x * (1 - 0.1 * (1 - r)), pb + b.h * r, b.z * (1 - 0.1 * (1 - r))];
      for (let k = 0; k < rows.length - 1; k++) {
        const j = (hash01(i, k, 61) - 0.5) * 0.12, base = hazed(tones[k], Rm, fog, 0.3), top = k === rows.length - 2 ? 1.04 : 1;
        const ca = base.clone().multiplyScalar(0.7 + 0.3 * a.lit + j), cb = base.clone().multiplyScalar(0.7 + 0.3 * b.lit + j), cc = ca.clone().multiplyScalar(top), cd = cb.clone().multiplyScalar(top);
        s.quad(pa0(rows[k]), ca, pb0(rows[k]), cb, pa0(rows[k + 1]), cc, pb0(rows[k + 1]), cd);
      }
      continue;
    }
    const warm = L.kind === 'hills' ? 0x9a9170 : 0xe3a85f, cool = L.kind === 'hills' ? 0x6f7a68 : 0x94704f;
    const crestOf = (/** @type {number} */ lt) => hazed(warm, Rm, fog).lerp(hazed(cool, Rm, fog), 1 - lt);
    const midOf = (/** @type {number} */ lt) => hazed(L.kind === 'hills' ? 0x948a6a : 0xc99358, Rm, fog).lerp(hazed(L.kind === 'hills' ? 0x78806a : 0x9a7a5c, Rm, fog), 1 - lt);
    const crestA = crestOf(a.lit), crestB = crestOf(b.lit), midA = midOf(a.lit), midB = midOf(b.lit);
    const footC = hazed(LOOK.sand, Rm, fog).lerp(fog, 0.1);
    const ya = (/** @type {{ x: number, z: number, h: number }} */ c, /** @type {number} */ p, /** @type {number} */ r) => [c.x, p + c.h * r, c.z];
    s.quad(ya(a, pa - 0.4, 0), footC, ya(b, pb - 0.4, 0), footC, ya(a, pa, 0.6), midA, ya(b, pb, 0.6), midB);
    s.quad(ya(a, pa, 0.6), midA, ya(b, pb, 0.6), midB, ya(a, pa, 1), crestA, ya(b, pb, 1), crestB);
  }
}

/** The mackerel sky: rows of small high lenses, gold on top, rose below. */
function skyLenses(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ detail, /** @type {THREE.Color} */ fog) {
  const C = FAR_RULE.clouds, groups = Math.max(3, Math.round(C.groups * detail)), per = Math.max(3, Math.round(C.lenses * detail));
  const top = new THREE.Color(0xffd9a0), ring = new THREE.Color(0xeda57e), under = new THREE.Color(0xc8707a);
  for (let g = 0; g < groups; g++) {
    // spread round the sky, but most to the west and east where the walk looks along the village's long way
    const th = (g / groups) * TAU + (hash01(g, 1, 101) - 0.5) * 0.6;
    const el = 0.06 + 0.14 * hash01(g, 2, 102), R = C.R + (hash01(g, 3, 103) - 0.5) * 30;
    const y0 = Math.tan(el) * R;
    const tx = -Math.sin(th), tz = Math.cos(th), rx = Math.cos(th), rz = Math.sin(th);
    const haze = 0.18 + 0.2 * hash01(g, 4, 104);
    for (let k = 0; k < per; k++) {
      const along = (k - (per - 1) / 2) * 36 + (hash01(g, k, 105) - 0.5) * 8, out = (hash01(g, k, 106) - 0.5) * 18;
      const cx = rx * (R + out) + tx * along, cz = rz * (R + out) + tz * along, cy = y0 + (hash01(g, k, 107) - 0.5) * 5;
      const len = 26 + 22 * hash01(g, k, 108), dep = 9 + 5 * hash01(g, k, 109), th2 = 3.4 + 2.4 * hash01(g, k, 110);
      const cT = top.clone().lerp(fog, haze * 0.5), cR = ring.clone().lerp(fog, haze), cU = under.clone().lerp(fog, haze * 0.7);
      /** @type {number[][]} */ const rg = [];
      for (let j = 0; j < 6; j++) { const p = (j / 6) * TAU; rg.push([cx + tx * Math.cos(p) * len * 0.5 + rx * Math.sin(p) * dep * 0.5, cy, cz + tz * Math.cos(p) * len * 0.5 + rz * Math.sin(p) * dep * 0.5]); }
      const dome = rg.map((p) => [cx + (p[0] - cx) * 0.55, cy + th2, cz + (p[2] - cz) * 0.55]);
      const aB = [cx, cy - th2 * 0.6, cz];
      for (let j = 0; j < 6; j++) { const n = (j + 1) % 6; s.quad(rg[j], cR, rg[n], cR, dome[j], cT, dome[n], cT); s.tri(dome[j], cT, dome[n], cT, [cx, cy + th2 * 1.15, cz], cT); s.tri(aB, cU, rg[n], cR, rg[j], cR); }
    }
  }
}

/** The plan of the cloud shadows: patches in one tile of the drift, each an ellipse longer along the drift. Pure and seeded. */
export function shadowPlan() {
  const S = FAR_RULE.shade;
  return Array.from({ length: S.perTile }, (_, i) => {
    const slot = S.period / S.perTile;
    return { x: -52 + 104 * hash01(i, 1, 201), z: slot * (i + 0.5) + (hash01(i, 2, 202) - 0.5) * slot * 0.25, rx: 16 + 10 * hash01(i, 3, 203), rz: 26 + 14 * hash01(i, 4, 204), a: 0.3 + 0.08 * hash01(i, 5, 205) };
  });
}
const groundY = (/** @type {number} */ x) => Math.max(0, SAND_RISE.y * clamp01((x - SAND_RISE.x0) / (SAND_RISE.x1 - SAND_RISE.x0))) + 0.13;

function shadowGeometry(/** @type {number} */ detail) {
  const S = FAR_RULE.shade, plan = shadowPlan(), tiles = Math.max(2, Math.round(S.tiles * (detail < 1 ? 0.5 : 1)));
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const tint = new THREE.Color(0x5b4a6e);
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos.push(x, groundY(x), z); col.push(tint.r, tint.g, tint.b, a); };
  for (let t = -tiles + 2; t < 2; t++) {
    plan.forEach((p, pi) => {
      if (detail < 1 && pi % 2) return;
      const cz = p.z + t * S.period, n = 9;
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * TAU, a1 = ((j + 1) / n) * TAU;
        const r0 = 0.8 + 0.3 * hash01(pi * 31 + t + 9, j, 206), r1 = 0.8 + 0.3 * hash01(pi * 31 + t + 9, (j + 1) % n, 206);
        put(p.x, cz, p.a);
        put(p.x + Math.cos(a0) * p.rx * r0, cz + Math.sin(a0) * p.rz * r0, 0);
        put(p.x + Math.cos(a1) * p.rx * r1, cz + Math.sin(a1) * p.rz * r1, 0);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  return g;
}

/** Counts of what a tier draws (a test reads these without a GPU). */
export function farTriangles(/** @type {number} */ detail) {
  const s = sink(), fog = HAZE.clone();
  FAR_RULE.layers.forEach((L, i) => ridgeLayer(s, L, detail, fog, i));
  skyLenses(s, detail, fog);
  return { solid: s.count(), shade: shadowGeometry(detail).attributes.position.count / 3 };
}

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };

/** The far view and its air for one walk. Null on LITE and the bare rung. */
export function createFarView(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const rung = ctx.tier?.rung ?? 0;
  if (ctx.tier && (ctx.tier.bare === true || rung >= 6)) return null;
  const detail = ctx.tier && rung >= 3 ? 0.5 : 1;
  const fog = ctx.scene.fog instanceof THREE.Fog ? ctx.scene.fog.color.clone() : HAZE.clone();
  const s = sink();
  FAR_RULE.layers.forEach((L, i) => ridgeLayer(s, L, detail, fog, i));
  skyLenses(s, detail, fog);
  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const far = /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(s.geometry(), solidMat)));
  far.name = 'sunreed:farview';
  far.renderOrder = -1;
  const shadeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shade = /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(shadowGeometry(detail), shadeMat)));
  shade.name = 'sunreed:cloudshade';
  shade.renderOrder = 2;
  const group = new THREE.Group();
  group.name = 'sunreed:farview-group';
  group.add(far, shade);
  ctx.scene.add(group);
  const still = !!ctx.reducedMotion, S = FAR_RULE.shade;
  let T = 0, disposed = false;
  const pose = () => { shade.position.z = still ? S.still : (S.still + T * S.speed) % S.period; };
  pose();
  return {
    group,
    update(/** @type {number} */ dt) { if (disposed || still) return; T += Math.min(dt, 0.1); pose(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      ctx.scene.remove(group);
      far.geometry.dispose(); shade.geometry.dispose(); solidMat.dispose(); shadeMat.dispose();
    },
  };
}

/** Wraps the village's life so the far view moves and goes with it; the life's own object is returned. */
/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} LifeLike */
/** Wraps the village's life so the far view moves and goes with it; the life's own object is returned.
 * @template {LifeLike} T
 * @param {T} life
 * @param {Parameters<typeof createFarView>[0]} ctx
 * @returns {T} */
export function withFarView(life, ctx) {
  const far = createFarView(ctx);
  if (!far) return life;
  const upd = life.update, dis = life.dispose;
  life.update = (dt, t, cat) => { far.update(dt); return upd(dt, t, cat); };
  life.dispose = () => { far.dispose(); dis(); };
  return life;
}
