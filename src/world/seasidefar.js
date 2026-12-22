// =============================================================================
// THE SEASIDE, beauty pass "far view and air". Part of the Seaside's chunk (hooked in by seasidelife.js; nothing here runs at start-up).
// The beach sits in a wide bay, so the far view is drawn the way a real coast is seen: rolling chalk-and-grass downs behind the dunes (three soft rings, each paler and bluer than the one before,
// every ridge fading into the haze at its foot), a blue-grey far coast of low headlands across the water (two layers), fair-weather cumulus banks high in the sky (rounded puffs, white on top,
// blue-grey underneath, flat at the base the way real cumulus is), and the soft shadows of other clouds drifting over the sand. Nature is true: downs and chalk headlands are what an English or
// Normandy bay looks like, and cumulus with flat bases is the sky of a sea breeze.
// Everything stays LOW (under four degrees at the horizon) so the sky keeps its colour, and the cliff to the north-west keeps clear sky behind it.
// TWO draw calls: one opaque merged mesh (ridges and clouds, haze painted into the vertex colours by distance, so it stays right whatever the fog) and one soft transparent mesh (the cloud
// shadows, the only moving thing: a slow drift along z, tiled so the wrap is seamless; reduced motion holds a pleasant still frame). Seeded by hash01 only: no random number, no clock.
// LOW builds half the columns, puffs and shadows; LITE (and the bare rung) builds nothing. No collider, no light, no shadow caster.
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
/** Smooth periodic value noise: u in turns*f, a lattice of f points that wraps. */
const vnoise = (/** @type {number} */ u, /** @type {number} */ f, /** @type {number} */ salt) => {
  const i = Math.floor(u), t = u - i;
  const a = hash01(((i % f) + f) % f, 0, salt), b = hash01((((i + 1) % f) + f) % f, 0, salt);
  return a + (b - a) * sm(t);
};
const HAZE_HEX = 0xe8e0d0; // the Seaside's fog and sky-horizon colour (seaside.js applySky)
const FOG_NEAR = 60, FOG_SPAN = 240;

export const FAR_RULE = Object.freeze({
  /** Ridge rings. R: radius (m) from the beach's middle; strength (m) of the hills round the whole ring; arc: only that part of the compass (centre/half-width in radians; 0 = due east, +z = south). */
  layers: Object.freeze([
    Object.freeze({ id: 'downs-near', R: 168, cols: 56, h: 16, tone: 0x93a56c, cool: 0x7b9680, hz: 0.7, arc: Object.freeze({ mid: Math.PI, half: 2.3 }) }),
    Object.freeze({ id: 'downs-far', R: 215, cols: 56, h: 24, tone: 0x8da386, cool: 0x7595a2, hz: 0.9, arc: Object.freeze({ mid: Math.PI, half: 2.0 }) }),
    Object.freeze({ id: 'coast-near', R: 240, cols: 44, h: 26, tone: 0x4f7ea6, cool: 0x4a78a4, hz: 0.45, arc: Object.freeze({ mid: 0.15, half: 1.15 }) }),
    Object.freeze({ id: 'coast-far', R: 290, cols: 40, h: 17, tone: 0x7c9fbc, cool: 0x7f9dba, hz: 1.1, arc: Object.freeze({ mid: -0.2, half: 1.0 }) }),
  ]),
  /** The north-west bearing of the cliff: the downs stay lower in this sector so nothing stands right behind it. */
  cliffTheta: -Math.PI * 0.62,
  clouds: Object.freeze({ banks: 4, puffs: 3, R: 250 }),
  shade: Object.freeze({ period: 120, perTile: 2, tiles: 4, speed: 1.1, still: 40 }),
  triCap: 2500,
});

const mixHaze = (/** @type {number} */ hex, /** @type {number} */ R, /** @type {THREE.Color} */ fog, /** @type {number} */ extra = 0, /** @type {number} */ hz = 1) => new THREE.Color(hex).lerp(fog, clamp01(clamp01((R - FOG_NEAR) / FOG_SPAN) * 0.4 * hz + extra));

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

/** Height of one ridge column: smooth rolling shape, tapering to nothing at the ends of an arc. */
function columnHeight(/** @type {(typeof FAR_RULE.layers)[number]} */ L, /** @type {number} */ li, /** @type {number} */ th, /** @type {number} */ i, /** @type {number} */ N) {
  const u = (th / TAU) * (5 + li), w = (th / TAU) * (13 + li * 2);
  let h = L.h * (0.08 + 0.72 * Math.pow(vnoise(u, 5 + li, li + 5), L.arc ? 1.5 : 1.4) + 0.2 * vnoise(w, 13 + li * 2, li + 9));
  h *= Math.pow(Math.max(0, Math.sin((Math.PI * i) / N)), 0.9); // an arc slopes away to nothing at both ends
  if (L.id.startsWith('downs')) { // keep the cliff's sky clear: the downs sink low behind it
    const d = Math.abs(Math.atan2(Math.sin(th - FAR_RULE.cliffTheta), Math.cos(th - FAR_RULE.cliffTheta)));
    h *= 0.4 + 0.6 * sm(clamp01(d / 0.8));
  }
  return h;
}

/** One ring of soft ridges: each column a rounded profile (foot in the haze, shoulder, crest), the face toward the beach lit by how it faces. `detail` 1 is full, 0.5 is LOW. */
function ridgeLayer(/** @type {ReturnType<typeof sink>} */ s, /** @type {(typeof FAR_RULE.layers)[number]} */ L, /** @type {number} */ detail, /** @type {THREE.Color} */ fog, /** @type {number} */ li) {
  const N = Math.max(12, Math.round(L.cols * detail));
  const th0 = L.arc ? L.arc.mid - L.arc.half : 0, span = L.arc ? L.arc.half * 2 : TAU;
  /** @type {{ x: number, z: number, h: number, lit: number, nx: number, nz: number }[]} */ const col = [];
  for (let i = 0; i <= N; i++) {
    const th = th0 + (span * i) / N;
    const R = L.R + (vnoise((th / TAU) * 9, 9, li + 70) - 0.5) * 26;
    const h = columnHeight(L, li, th, i, N);
    col.push({ x: R * Math.cos(th), z: R * Math.sin(th), h, lit: 0, nx: -Math.cos(th), nz: -Math.sin(th) });
  }
  for (let i = 0; i <= N; i++) col[i].lit = clamp01(0.5 + (col[Math.min(N, i + 1)].h - col[Math.max(0, i - 1)].h) * 0.04);
  const tone = (/** @type {number} */ lt, /** @type {number} */ Rm, /** @type {number} */ up) => mixHaze(L.cool, Rm, fog, (1 - up) * 0.7, L.hz).lerp(mixHaze(L.tone, Rm, fog, (1 - up) * 0.7, L.hz), lt);
  const prof = [0, 0.5, 1]; // 0 = foot, 1 = crest
  const at = (/** @type {typeof col[number]} */ c, /** @type {number} */ t) => { // a rounded profile: the crest rolls over, the foot is wide
    const y = c.h * Math.sin(t * Math.PI * 0.5) - 0.5 * (1 - t);
    const back = c.h * 2 * (1 - t); // the foot reaches toward the beach
    return [c.x + c.nx * back, y, c.z + c.nz * back];
  };
  for (let i = 0; i < N; i++) {
    const a = col[i], b = col[i + 1];
    const Rm = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
    for (let k = 0; k < prof.length - 1; k++) {
      const up0 = prof[k], up1 = prof[k + 1], j = (hash01(i, k + li * 3, 61) - 0.5) * 0.04;
      const c = (/** @type {typeof col[number]} */ q, /** @type {number} */ up) => tone(clamp01(0.25 + 0.5 * q.lit + j), Rm, up).multiplyScalar(0.8 + 0.1 * up);
      s.quad(at(a, up0), c(a, up0), at(b, up0), c(b, up0), at(a, up1), c(a, up1), at(b, up1), c(b, up1));
    }
  }
}

/** Fair-weather cumulus: banks of rounded puffs, each a smooth dome on a flat base (white on top, blue-grey beneath). */
function cumulus(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ detail, /** @type {THREE.Color} */ fog) {
  const C = FAR_RULE.clouds, banks = Math.max(2, Math.round(C.banks * detail));
  const top = new THREE.Color(0xffffff), side = new THREE.Color(0xeef1f5);
  const SEG = detail < 1 ? 10 : 12;
  for (let g = 0; g < banks; g++) {
    let th = (g / banks) * TAU + (hash01(g, 1, 101) - 0.5) * 0.5;
    if (Math.abs(Math.atan2(Math.sin(th - FAR_RULE.cliffTheta), Math.cos(th - FAR_RULE.cliffTheta))) < 0.5) th += 0.7; // not right behind the cliff
    const el = 0.035 + 0.04 * hash01(g, 2, 102), R = C.R + (hash01(g, 3, 103) - 0.5) * 30;
    const y0 = Math.tan(el) * R;
    const tx = -Math.sin(th), tz = Math.cos(th), rx = Math.cos(th), rz = Math.sin(th);
    const haze = 0.1 + 0.18 * hash01(g, 4, 104);
    const cT = top.clone().lerp(fog, haze * 0.4), cS = side.clone().lerp(fog, haze);
    for (let k = 0; k < C.puffs; k++) {
      const along = (k - (C.puffs - 1) / 2) * 26 + (hash01(g, k, 105) - 0.5) * 10;
      const out = (hash01(g, k, 106) - 0.5) * 10, big = k === 1 ? 1.1 : 0.7 + 0.2 * hash01(g, k, 107);
      const cx = rx * (R + out) + tx * along, cz = rz * (R + out) + tz * along, cy = y0 + (hash01(g, k, 108) - 0.5) * 2.5;
      const len = (28 + 10 * hash01(g, k, 109)) * big, dep = 16 * big, ht = (13 + 6 * hash01(g, k, 110)) * big;
      // rings up a round profile: the base, then the dome at 10, 35, 58 and 78 degrees (radius cos, height sin), then the top point
      const ringAt = (/** @type {number} */ r, /** @type {number} */ yy) => Array.from({ length: SEG }, (_, j) => {
        const p = (j / SEG) * TAU, wob = 1 + (hash01(g * 7 + k, j, 111) - 0.5) * 0.2;
        return [cx + (tx * Math.cos(p) * len * 0.5 + rx * Math.sin(p) * dep * 0.5) * r * wob, cy + yy * ht, cz + (tz * Math.cos(p) * len * 0.5 + rz * Math.sin(p) * dep * 0.5) * r * wob];
      });
      const rings = [[0.94, 0, 0], [1, 0.14, 0.12], [0.88, 0.5, 0.45], [0.66, 0.78, 0.72], [0.38, 0.96, 0.9]].map(([r, yy, t]) => ({ ring: ringAt(r, yy), c: fog.clone().lerp(cS, Math.min(1, t * 3)).lerp(cT, Math.max(0, (t - 0.3) / 0.6)) }));
      const apex = [cx, cy + ht * 1.04, cz];
      for (let j = 0; j < SEG; j++) {
        const n = (j + 1) % SEG;
        for (let q = 0; q < rings.length - 1; q++) s.quad(rings[q].ring[j], rings[q].c, rings[q].ring[n], rings[q].c, rings[q + 1].ring[j], rings[q + 1].c, rings[q + 1].ring[n], rings[q + 1].c);
        const top = rings[rings.length - 1];
        s.tri(top.ring[j], cT, top.ring[n], cT, apex, cT);
      }
    }
  }
}

/** The plan of the cloud shadows: patches in one tile of the drift, each an ellipse longer along the drift. Pure and seeded. */
export function shadowPlan() {
  const S = FAR_RULE.shade;
  return Array.from({ length: S.perTile }, (_, i) => {
    const slot = S.period / S.perTile;
    return { x: -40 + 50 * hash01(i, 1, 201), z: slot * (i + 0.5) + (hash01(i, 2, 202) - 0.5) * slot * 0.25, rx: 16 + 8 * hash01(i, 3, 203), rz: 24 + 12 * hash01(i, 4, 204), a: 0.1 + 0.03 * hash01(i, 5, 205) };
  });
}

function shadowGeometry(/** @type {number} */ detail) {
  const S = FAR_RULE.shade, plan = shadowPlan(), tiles = Math.max(2, Math.round(S.tiles * (detail < 1 ? 0.5 : 1)));
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const tint = new THREE.Color(0x3d4f6e);
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos.push(x, 0.075, z); col.push(tint.r, tint.g, tint.b, a); };
  for (let t = -tiles + 2; t < 2; t++) {
    plan.forEach((p, pi) => {
      if (detail < 1 && pi % 2) return;
      const cz = p.z + t * S.period, n = 12;
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * TAU, a1 = ((j + 1) / n) * TAU;
        const r0 = 0.85 + 0.25 * hash01(pi * 31 + t + 9, j, 206), r1 = 0.85 + 0.25 * hash01(pi * 31 + t + 9, (j + 1) % n, 206);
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
  const s = sink(), fog = new THREE.Color(HAZE_HEX);
  FAR_RULE.layers.forEach((L, i) => ridgeLayer(s, L, detail, fog, i));
  cumulus(s, detail, fog);
  return { solid: s.count(), shade: shadowGeometry(detail).attributes.position.count / 3 };
}

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };

/** The far view and its air for one walk. Null on LITE and the bare rung. */
export function createFarView(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const rung = ctx.tier?.rung ?? 0;
  if (ctx.tier && (ctx.tier.bare === true || rung >= 6)) return null;
  const detail = ctx.tier && rung >= 3 ? 0.5 : 1;
  const fog = ctx.scene.fog instanceof THREE.Fog ? ctx.scene.fog.color.clone() : new THREE.Color(HAZE_HEX);
  const s = sink();
  FAR_RULE.layers.forEach((L, i) => ridgeLayer(s, L, detail, fog, i));
  cumulus(s, detail, fog);
  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const far = /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(s.geometry(), solidMat)));
  far.name = 'seaside:farview';
  far.renderOrder = -1;
  far.userData.duskLawnTint = { desat: 0.4, dark: 0.5, cool: [0.9, 0.97, 1.1] };
  const shadeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shade = /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(shadowGeometry(detail), shadeMat)));
  shade.name = 'seaside:cloudshade';
  shade.renderOrder = 2;
  const group = new THREE.Group();
  group.name = 'seaside:farview-group';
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

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} LifeLike */
/** Wraps the Seaside's life so the far view moves and goes with it; the life's own object is returned.
 * @template {LifeLike} T
 * @param {T} life
 * @param {Parameters<typeof createFarView>[0]} ctx
 * @returns {T} */
export function withFarView(life, ctx) {
  const far = ctx.scene ? createFarView(ctx) : null;
  if (!far) return life;
  const upd = life.update, dis = life.dispose;
  life.update = (dt, t, cat) => { far.update(dt); return upd(dt, t, cat); };
  life.dispose = () => { far.dispose(); dis(); };
  return life;
}
