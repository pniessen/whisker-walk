// =============================================================================
// THE REEF: BEAUTY PASS 4 ("stories, seasons and surprises"). Lives in the lazy story stage (made once a walk by reeflife.js; nothing here is in the landing chunk).
// No new caster and no new mesh: two pooled Points ('reef:tales', additive glints; 'reef:tales:solid', normal-blend sprites that stay dark on bright sand) and
// a few props appended to the seabed's existing non-casting 'reef:decor' mesh (paid for in reefdecorparts.js, which drops buried undersides: net triangles go DOWN).
//   * THE SEASON (the walk's date, or a named one): a gentle tint of the water, and one visitor each. Spring: three drifting clouds of tiny sparkles (spawning).
//     Summer: the sunbeams brighten and a bright gold shoal circles high. Autumn: kelp leaves drift down and, far off in the haze, a turtle migrates across.
//     Winter: calmer water (everything moves a little slower) and a green-and-violet shimmer along the surface.
//   * SURPRISES now and then: a trail of treasure glints runs from where she is toward the Pearl nook; a school of fish gathers into a heart (or an arrow
//     that points the way to the nook) in front of her, holds a few seconds and lets go; a shy octopus blinks from a hole (and ducks when she comes close).
//   * PROPS THAT TELL STORIES: three hand-painted marker stones lead from the start toward the Pearl nook; a driftwood shelf of message bottles sits by the
//     galleon; an old diver's helmet on the sand has three small fish living in it.
// Everything is kind: nothing chases her, nothing is dark or sudden. Draws no random number and reads no clock (hashes, and the life's own time).
// Reduced motion: no drift, no turtle crossing (it rests far off), no trail, formations only fade in place, the octopus stays put without blinking.
// Lite rung: fewer of everything and no props. Bare rung: not made at all (reeflife.js). Nothing here is a rule.
// =============================================================================

import * as THREE from 'three'; import { deco } from '../cues.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './reefplan.js';
import { makeGlow, glintPose } from './reefbeauty2.js';
import { paint, at } from './reefparts.js';
import { hash01 } from './reefcritters.js';
import { TAU, smooth, disc } from './reefkit.js';
import { topOnly } from './reefdecorparts.js';

const SALT = 0x72656634;
/** @param {number} i @param {number} k */
const H = (i, k) => hash01(i + k * 1291, SALT);

// ---- the season ---------------------------------------------------------------------------------------------------------------------------------
export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
const STARTS = Object.freeze([59, 151, 243, 334]); // 1 Mar, 1 Jun, 1 Sep, 1 Dec (day of the year)
const FADE = 10; // days either side of a boundary over which two seasons cross-fade
/** @param {Date | number | string | null} [date] */
export function seasonOf(date) {
  const d = date instanceof Date ? date : new Date(date ?? Date.now());
  if (!Number.isFinite(d.getTime())) return [0, 1, 0, 0];
  const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 86400000);
  let cur = 3;
  for (let i = 0; i < 4; i++) if (day >= STARTS[i]) cur = i;
  const next = (cur + 1) % 4; const prev = (cur + 3) % 4;
  const wrapDay = day < STARTS[0] ? day + 365 : day;
  const toNext = (STARTS[next] + (next === 0 ? 365 : 0)) - wrapDay;
  const since = day - (STARTS[cur] - (cur === 3 && day < STARTS[0] ? 365 : 0));
  const w = [0, 0, 0, 0]; w[cur] = 1;
  if (toNext < FADE) { const s = smooth(0.5 - toNext / (2 * FADE)); w[next] += s; w[cur] -= s; }
  else if (since < FADE) { const s = smooth(0.5 - since / (2 * FADE)); w[prev] += s; w[cur] -= s; }
  return w;
}
export const seasonWeights = ({ season = null, now = null } = /** @type {any} */ ({})) => (SEASONS.includes(season) ? SEASONS.map((s) => (s === season ? 1 : 0)) : seasonOf(now ?? new Date()));
export const TINT = Object.freeze([0x4fb890, 0x2a98c8, 0x78905a, 0x3a5ea8]); // the water's colour in each season (leaned on, never replaced)
export const TINT_MIX = 0.62; // (pass 5: 0.4 -> 0.62, the season read too softly at the play camera)
export const SHAFT_BY = Object.freeze([1.0, 1.2, 1.05, 0.85]); // each season's sunbeam strength
export const CALM = 0.3; // winter slows the water by this much (1 - CALM * winter)

// ---- the numbers --------------------------------------------------------------------------------------------------------------------------------
export const TRAIL = Object.freeze({ n: 16, every: 55, first: 22, span: 5, linger: 2.6, min: 6, max: 26 });
export const FORM = Object.freeze({ n: 36, every: 80, first: 40, come: 3, hold: 5, go: 2.5, ahead: 6, up: 2.6 });
export const CLOUD = Object.freeze({ n: 22, sites: Object.freeze([[6, 22], [-14, 19], [-3, 8]]) });
export const BRIGHT = Object.freeze({ n: 40, shoal: Object.freeze({ x: -8, z: 18, rx: 7, rz: 5, y: 3.4, w: 0.17 }) });
export const AURORA = Object.freeze({ n: 24 });
export const LEAVES = Object.freeze({ n: 36, box: 24, top: 7.5, rate: 0.045 });
export const TURTLE = Object.freeze({ period: 160, y: 6.4, ahead: 24 });
export const OCTO = Object.freeze({ x: -22.5, z: 35, see: 14, shy: 3.0 });
export const MARKERS = Object.freeze([Object.freeze({ x: -6.5, z: 33.8 }), Object.freeze({ x: -11, z: 32.4 }), Object.freeze({ x: -14.6, z: 31.2 })]); // leading toward the Pearl nook
export const SHELF = Object.freeze({ x: 40.5, z: -39.4, yaw: 0.12 }); // by the galleon's south side
export const HELMET = Object.freeze({ x: 22, z: 12.5 });
export const NOOK = Object.freeze({ x: -17, z: 30 }); // reefbeauty3's Pearl nook (the trail ends there)

// slots of the additive pool
const A_TR = 0; const A_FM = A_TR + TRAIL.n; const A_SP = A_FM + FORM.n; const A_SU = A_SP + CLOUD.n * 3; const A_AU = A_SU + BRIGHT.n; const A_EY = A_AU + AURORA.n; const A_N = A_EY + 2;
// slots of the solid pool
const S_LV = 0; const S_TU = S_LV + LEAVES.n; const S_OC = S_TU + 10; const S_HF = S_OC + 14; const S_N = S_HF + 3;

const SHAFT_TINT = [0xe8b8d0, 0xe8d890, 0xe0a870, 0x90b0e8]; // each season's sunbeam hue (leaned on)
/** @param {number[]} w */
function shaftTintOf(w) { const c = new THREE.Color(0, 0, 0); for (let i = 0; i < 4; i++) if (w[i] > 0) { const k = new THREE.Color(SHAFT_TINT[i]); c.r += k.r * w[i]; c.g += k.g * w[i]; c.b += k.b * w[i]; } return c; }
export const glowDisc = () => disc('glow', /** @param {number} d */ (d) => Math.max(0, 1 - d) ** 1.4); // a smooth round glow with no rim (the shared glint disc has a pale rim, which reads as a bubble; here it would ring the aurora)
export const solidDisc = () => disc('solid', /** @param {number} d */ (d) => Math.min(1, Math.max(0, (1 - d) / 0.3))); // a plain soft-edged disc (the same pale rim would read as a bubble)

// ---- the props (appended to reef:decor; triangles counted against what reefdecorparts.js now saves) -------------------------------------------------
/** @param {number} rt @param {number} rb @param {number} h @param {number} seg @param {boolean} [open] */
const cyl = (rt, rb, h, seg, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
export function propGeometries() {
  /** @type {import('three').BufferGeometry[]} */ const parts = [];
  /** @param {import('three').BufferGeometry} geo @param {number} x @param {number} z @param {number} dy @param {number} ry @param {number} hex */
  const put = (geo, x, z, dy, ry, hex) => parts.push(paint(at(geo, x, z, dy, ry, 0), hex));
  /** @param {import('three').BufferGeometry} geo */
  const flat = (geo) => geo.rotateX(-Math.PI / 2);
  // marker stones: a smooth grey-blue stone each, a bright painted mark on top (a heart, a star, a triangle)
  MARKERS.forEach((m, i) => {
    const top = 0.1;
    put(topOnly(new THREE.IcosahedronGeometry(0.24, 0).scale(1.1, 0.5, 0.9)), m.x, m.z, 0, i * 1.7, 0x8a98a4);
    if (i === 0) { // a heart: two round lobes and a point
      put(flat(new THREE.CircleGeometry(0.05, 6)).translate(-0.04, top, -0.02), m.x, m.z, 0, 0, 0xff7a96);
      put(flat(new THREE.CircleGeometry(0.05, 6)).translate(0.04, top, -0.02), m.x, m.z, 0, 0, 0xff7a96);
      put(flat(new THREE.CircleGeometry(0.1, 3)).rotateY(Math.PI).translate(0, top, 0.03), m.x, m.z, 0, 0, 0xff7a96);
    } else if (i === 1) put(flat(new THREE.CircleGeometry(0.11, 5)).translate(0, top, 0), m.x, m.z, 0, 0.4, deco(0xffd45a, 0xffffff)); // a star-ish pentagon
    else put(flat(new THREE.CircleGeometry(0.11, 3)).translate(0, top, 0), m.x, m.z, 0, 0.9, 0x6adcf0); // a triangle sail
  });
  // the octopus's rock: a low mound and a dark hole on its front
  put(topOnly(new THREE.IcosahedronGeometry(0.5, 0).scale(1.25, 0.8, 0.95)), OCTO.x, OCTO.z, -0.05, 0.3, 0x7d6a72);
  put(new THREE.CircleGeometry(0.16, 8).translate(0, 0.25, 0.43), OCTO.x, OCTO.z, 0, 0.3, 0x2a1a2c);
  // the bottle shelf: a driftwood plank on two stones, three bottles with a rolled note in each neck
  const S = SHELF;
  put(topOnly(new THREE.BoxGeometry(1.5, 0.06, 0.3).toNonIndexed().translate(0, 0.2, 0)), S.x, S.z, 0, S.yaw, 0xa88c64);
  for (const dx of [-0.55, 0.55]) put(topOnly(new THREE.IcosahedronGeometry(0.14, 0).scale(1, 0.9, 1).translate(dx, 0.1, 0)), S.x, S.z, 0, 0, 0x9aa4a0);
  [[-0.5, 0x4ab89a], [0, 0x4a8ad0], [0.5, 0xd09a4a]].forEach(([dx, hex], i) => {
    const lean = (i - 1) * 0.12;
    put(topOnly(cyl(0.065, 0.065, 0.26, 6).toNonIndexed().translate(0, 0.16, 0).rotateZ(lean).translate(dx, 0.23, 0)), S.x, S.z, 0, S.yaw, hex);
    put(topOnly(cyl(0.024, 0.03, 0.12, 5).toNonIndexed().translate(0, 0.35, 0).rotateZ(lean).translate(dx, 0.23, 0)), S.x, S.z, 0, S.yaw, hex);
    put(topOnly(cyl(0.018, 0.018, 0.1, 4).toNonIndexed().translate(0, 0.45, 0).rotateZ(lean).translate(dx, 0.23, 0)), S.x, S.z, 0, S.yaw, 0xf6ebc8);
  });
  // the diver's old helmet: a brass dome lying open toward the south, a rim and a dark inside
  const Hm = HELMET;
  put(new THREE.SphereGeometry(0.4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0.36, 0), Hm.x, Hm.z, 0, 0.35, 0xb08a3a);
  put(new THREE.TorusGeometry(0.4, 0.045, 3, 8).translate(0, 0.36, 0), Hm.x, Hm.z, 0, 0.35, 0xd8b45a);
  put(new THREE.CircleGeometry(0.36, 10).translate(0, 0.36, -0.1), Hm.x, Hm.z, 0, 0.35, 0x0e1c26);
  put(new THREE.OctahedronGeometry(0.06, 0).translate(0, 0.78, -0.1), Hm.x, Hm.z, 0, 0.35, 0xd8b45a);
  return parts;
}
export const propTriangles = () => propGeometries().reduce((n, g) => n + g.attributes.position.count / 3, 0);

// ---- the life -----------------------------------------------------------------------------------------------------------------------------------
/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, rung?: string, now?: Date | number | string | null, season?: string | null, props?: boolean }} opts */
export function createReefBeauty4({ scene, reducedMotion = false, rung = 'high', now = null, season = null, props = true }) {
  const lite = rung === 'lite';
  const w = seasonWeights({ season, now });
  const add = makeGlow(A_N, 0.3, 150); add.name = 'reef:tales';
  const sol = makeGlow(S_N, 0.3, 60); sol.name = 'reef:tales:solid';
  add.material.map = glowDisc();
  sol.material.blending = THREE.NormalBlending; sol.material.map = solidDisc();
  scene.add(add); scene.add(sol);
  const ap = add.geometry.attributes.position; const ac = add.geometry.attributes.color; const as = add.geometry.attributes.aS;
  const sp = sol.geometry.attributes.position; const sc = sol.geometry.attributes.color; const ss = sol.geometry.attributes.aS;
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} r @param {number} g @param {number} b @param {number} s */
  const a = (i, x, y, z, r, g, b, s) => { ap.setXYZ(i, x, y, z); ac.setXYZ(i, r, g, b); as.setX(i, s); };
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} r @param {number} g @param {number} b @param {number} s */
  const o = (i, x, y, z, r, g, b, s) => { sp.setXYZ(i, x, y, z); sc.setXYZ(i, r, g, b); ss.setX(i, s); };
  /** @param {number} i */
  const aOff = (i) => ac.setXYZ(i, 0, 0, 0);
  /** @param {number} i */
  const oOff = (i) => ss.setX(i, 0);

  // the props
  const decor = props ? scene.getObjectByName('reef:decor') : null;
  let ownGeo = /** @type {import('three').BufferGeometry | null} */ (null); let origGeo = /** @type {import('three').BufferGeometry | null} */ (null);
  if (decor && decor.geometry) {
    const extra = propGeometries();
    origGeo = /** @type {import('three').BufferGeometry} */ (decor.geometry); ownGeo = mergeGeometries([origGeo, ...extra]);
    if (ownGeo) decor.geometry = ownGeo;
    extra.forEach((g) => g.dispose());
  }

  // the shafts (the light's own meshes): their strength follows the season
  /** @type {[import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>, number, import('three').Color][]} */ const shafts = []; scene.traverse((o) => { const m = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>} */ (o); if (m.name === 'reef:shaft' && m.material) shafts.push([m, m.material.opacity, m.material.color.clone()]); });
  const shaftMul = w.reduce((s, k, i) => s + k * SHAFT_BY[i], 0);
  const fog = /** @type {{ isFog?: boolean } | null} */ (scene.fog)?.isFog ? /** @type {import('three').Fog} */ (scene.fog) : null;
  const tint = new THREE.Color(0, 0, 0);
  for (let i = 0; i < 4; i++) if (w[i] > 0) { const c = new THREE.Color(TINT[i]); tint.r += c.r * w[i]; tint.g += c.g * w[i]; tint.b += c.b * w[i]; }
  const calm = 1 - CALM * w[3];
  for (const [m, base, hue] of shafts) { if (reducedMotion) m.material.opacity = base * shaftMul; m.material.color.copy(hue).lerp(shaftTintOf(w), 0.35); }

  let clock = 0; let formN = 0; let trailN = 0;
  const forced = { trail: 0, form: 0, octo: 0 };
  const tr = { t: -99, sx: 0, sz: 0, ex: NOOK.x, ez: NOOK.z, bend: 1 };
  const fm = { t: -99, x: 0, y: 0, z: 0, rx: 1, rz: 0, heart: true, dir: 1 };
  let octoV = 0; let octoBlink = 0; let anchorZ = 0; let haveAnchor = false;
  /** @type {{ hx: number, hy: number, ax: number, ay: number }[]} */ const forms = []; // the target points of the heart and the arrow, in her view's right-and-up metres
  for (let k = 0; k < FORM.n; k++) {
    const t = (k / FORM.n) * TAU;
    forms.push({ ax: 0, ay: 0, hx: (16 * Math.sin(t) ** 3 / 16) * 1.6, hy: ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 1.6 });
    let ax; let ay;
    if (k < 14) { ax = -1.6 + (3.2 * k) / 13; ay = 0; } else { const j = (k - 14) % 11; const side = k < 25 ? 1 : -1; ax = 1.6 - 0.8 * ((j + 1) / 11); ay = side * 0.8 * ((j + 1) / 11); }
    forms[k].ax = ax; forms[k].ay = ay;
  }

  /** @param {{ x: number, y: number, z: number }} cat */
  const startTrail = (cat) => {
    const dx = NOOK.x - cat.x; const dz = NOOK.z - cat.z; const d = Math.hypot(dx, dz);
    if (d < TRAIL.min) return false;
    const lead = Math.min(4, d * 0.25);
    tr.sx = cat.x + (dx / d) * lead; tr.sz = cat.z + (dz / d) * lead; tr.t = clock; tr.bend = trailN % 2 ? -1 : 1; trailN++;
    return true;
  };
  /** @param {{ x: number, y: number, z: number }} cat @param {{ matrixWorld?: { elements: ArrayLike<number> } } | null} camera */
  const startForm = (cat, camera) => {
    let rx = 1; let rz = 0; let fx = 0; let fz = -1;
    const e = camera?.matrixWorld?.elements;
    if (e && Number.isFinite(e[0])) { const lr = Math.hypot(e[0], e[2]) || 1; rx = e[0] / lr; rz = e[2] / lr; fx = -e[8]; fz = -e[10]; const lf = Math.hypot(fx, fz) || 1; fx /= lf; fz /= lf; }
    fm.x = Math.min(P.REEF_BOUNDS.maxX - 3, Math.max(P.REEF_BOUNDS.minX + 3, cat.x + fx * FORM.ahead));
    fm.z = Math.min(P.REEF_BOUNDS.maxZ - 3, Math.max(P.REEF_BOUNDS.minZ + 3, cat.z + fz * FORM.ahead));
    fm.y = Math.max(P.reefY(fm.x, fm.z) + 1.6, cat.y + FORM.up);
    fm.rx = rx; fm.rz = rz;
    fm.heart = formN % 2 === 0; formN++;
    const dn = (NOOK.x - cat.x) * rx + (NOOK.z - cat.z) * rz; fm.dir = dn >= 0 ? 1 : -1; // the arrow points the way to the nook, as she sees it
    fm.t = clock;
  };

  const api = {
    adds: add, solid: sol, weights: w, calm, counts: { additive: A_N, solid: S_N, propTris: props ? Math.round(propTriangles()) : 0 },
    get state() { return { formations: formN, trails: trailN, octo: octoV, heart: fm.heart }; },
    /** @param {string} kind */
    force(kind) { if (kind in forced) forced[/** @type {'trail' | 'form' | 'octo'} */ (kind)] = 1; },
    /** @param {number} dt @param {{ x: number, y: number, z: number } | null} cat @param {{ matrixWorld?: { elements: ArrayLike<number> } } | null} [camera] */
    update(dt, cat, camera = null) {
      dt = Math.max(0, Math.min(dt, 0.5)) || 0;
      clock += dt * calm;
      const tt = reducedMotion ? 0 : clock;
      // ---- the water's colour and the beams
      if (fog) fog.color.lerp(tint, TINT_MIX); // (the depth tint writes the fog afresh each frame just before this)
      for (const [m] of shafts) if (!reducedMotion) m.material.opacity *= shaftMul; // (the light sets its breathing each frame just before this; under reduced motion it is set once, above)

      // ---- spring: three clouds of tiny sparkles rising
      for (let c = 0; c < CLOUD.sites.length; c++) for (let k = 0; k < CLOUD.n; k++) {
        const i = A_SP + c * CLOUD.n + k;
        if (w[0] < 0.02 || (lite && k % 2)) { aOff(i); continue; }
        const [cx, cz] = CLOUD.sites[c]; const h = H(i, 1);
        const f = (tt * 0.1 + h) % 1; const ph = H(i, 2) * TAU;
        const x = cx + Math.cos(ph + tt * 0.2) * 2.6 * H(i, 3); const z = cz + Math.sin(ph + tt * 0.17) * 2.6 * H(i, 3);
        const y = P.reefY(x, z) + 0.4 + f * 3.4;
        const tw = (0.55 + 0.45 * Math.sin(tt * 6 + i)) * Math.sin(Math.PI * f) * w[0] * 1.7;
        a(i, x, y, z, 1 * tw, 0.55 * tw, 0.8 * tw, 2.6 + 1.0 * H(i, 4));
      }
      // ---- summer: a bright gold shoal circling high
      const pose = { x: 0, y: 0, z: 0, flash: 0 };
      for (let k = 0; k < BRIGHT.n; k++) {
        const i = A_SU + k;
        if (w[1] < 0.02 || (lite && k % 2)) { aOff(i); continue; }
        glintPose(BRIGHT.shoal, k + 400, tt, pose);
        const f = (0.4 + 0.7 * pose.flash) * w[1] * 1.0;
        a(i, pose.x, Math.max(pose.y, 2.6), pose.z, 1 * f, 0.86 * f, 0.5 * f, 2.6);
      }
      // ---- winter: the curtains themselves are reefbeauty5's ceiling shader (green to violet bands); here only small twinkles drift in them
      for (let k = 0; k < AURORA.n; k++) {
        const i = A_AU + k;
        if (w[3] < 0.02 || (lite && k % 2)) { aOff(i); continue; }
        const x = (cat ? cat.x : 0) + ((k % 8) - 3.5) * 9 + Math.sin(tt * 0.1 + k) * 2; const z = (cat ? cat.z : 20) - 6 - Math.floor(k / 8) * 11 + Math.cos(tt * 0.08 + k * 1.3) * 3;
        const u = 0.5 + 0.5 * Math.sin(tt * 0.22 + x * 0.1 + z * 0.07);
        const f = w[3] * (0.35 + 0.35 * Math.sin(tt * 1.3 + k * 2.1)) ** 2 * 1.6;
        a(i, x, P.SURFACE_Y - 0.5, z, (0.25 + 0.5 * u) * f, (0.95 - 0.55 * u) * f, (0.5 + 0.5 * u) * f, 3.2);
      }
      // ---- autumn: leaves drift down; a turtle crosses far off
      const cx = cat ? cat.x : 0; const cz = cat ? cat.z : 20;
      for (let k = 0; k < LEAVES.n; k++) {
        const i = S_LV + k;
        if (w[2] < 0.02 || (lite && k % 2)) { oOff(i); continue; }
        const h = H(k, 5); const f = (tt * LEAVES.rate * (0.7 + 0.6 * h) + h) % 1;
        const half = LEAVES.box / 2;
        const bx = H(k, 6) * LEAVES.box + Math.sin(tt * 0.3 + k) * 0.8; const bz = H(k, 7) * LEAVES.box + Math.cos(tt * 0.27 + k * 1.7) * 0.8;
        const x = cx + ((((bx - cx + half) % LEAVES.box) + LEAVES.box) % LEAVES.box) - half; const z = cz + ((((bz - cz + half) % LEAVES.box) + LEAVES.box) % LEAVES.box) - half;
        const y = LEAVES.top - f * (LEAVES.top - (P.reefY(x, z) + 0.3));
        const s = Math.min(1, f * 8, (1 - f) * 8) * w[2];
        const rust = H(k, 8);
        o(i, x, y, z, 0.8 - 0.2 * rust, 0.42 - 0.12 * rust, 0.1, 2.6 * s);
      }
      {
        const u = reducedMotion ? 0.12 : (clock / TURTLE.period) % 1;
        if (!haveAnchor && cat) { anchorZ = cat.z - TURTLE.ahead; haveAnchor = true; }
        if (cat && !reducedMotion) anchorZ += (Math.max(-36, Math.min(30, cat.z - TURTLE.ahead)) - anchorZ) * Math.min(1, dt * 0.05);
        const tx = -56 + 112 * u; const tz = haveAnchor ? anchorZ : -4; const ty = TURTLE.y + 0.4 * Math.sin(tt * 0.3);
        const flap = reducedMotion ? 0 : Math.sin(clock * 1.3) * 0.18; const on = w[2] > 0.02 ? w[2] : 0;
        const pts = [[0, 0, 0, 3.4], [0.5, 0, 0, 2.8], [-0.5, 0, 0, 2.6], [0, 0, 0.35, 2.4], [0, 0, -0.35, 2.4], [1.35, 0.05, 0, 1.3], [0.55, flap, 0.95, 1.4], [0.55, flap, -0.95, 1.4], [-0.65, -flap, 0.8, 1.1], [-0.65, -flap, -0.8, 1.1]];
        pts.forEach(([dx, dy, dz, s], k) => { const head = k === 5; o(S_TU + k, tx + dx, ty + dy, tz + dz, head ? 0.14 : 0.1, head ? 0.3 : 0.24, head ? 0.32 : 0.28, s * on); });
      }

      // ---- the helmet's fish (always there: they live in it)
      {
        const hx = HELMET.x + Math.sin(0.35) * 0.0; const hy = P.reefY(HELMET.x, HELMET.z) + 0.36;
        for (let k = 0; k < 3; k++) {
          const ph = k * 2.1; const s = reducedMotion ? 0.2 : Math.sin(tt * 0.5 + ph);
          const out = Math.max(0, s) * 0.55; // each fish noses out of the helmet now and then and back in
          const sx = Math.sin(0.35) * (0.1 + out) + Math.cos(0.35) * (k - 1) * 0.12; const sz = Math.cos(0.35) * (0.1 + out) - Math.sin(0.35) * (k - 1) * 0.12;
          o(S_HF + k, hx + sx, hy + (k - 1) * 0.06 + (reducedMotion ? 0 : Math.sin(tt * 1.7 + ph) * 0.03), HELMET.z + sz, 1, 0.55 - 0.1 * k, 0.15, 0.5);
        }
      }

      // ---- the octopus: a rounded rose-violet head up over the rock's lip, gold eyes and six arms draped down the front onto the sand; it ducks when she comes close
      {
        const cy = Math.cos(0.3); const sy = Math.sin(0.3); // the rock's front is (sy, cy); its right is (cy, -sy)
        const gy = P.reefY(OCTO.x, OCTO.z);
        const d = cat ? Math.hypot(cat.x - OCTO.x, cat.z - OCTO.z) : 99;
        const want = forced.octo ? 1 : d > OCTO.shy && d < OCTO.see ? 1 : 0;
        octoV += (want - octoV) * Math.min(1, dt * 1.5);
        if (reducedMotion) octoV = want;
        octoBlink = reducedMotion ? 0 : (clock % 5.3) < 0.18 ? 1 : 0; // a blink every five seconds or so
        const open = octoV * (1 - octoBlink); const hide = 1 - octoV;
        /** @param {number} fwd @param {number} lat @param {number} up */
        const P3 = (fwd, lat, up) => { const f = fwd - hide * 0.25; return [OCTO.x + sy * f + cy * lat, gy + up - hide * 0.3, OCTO.z + cy * f - sy * lat]; };
        let q = P3(0.5, 0, 0.34); o(S_OC, q[0], q[1], q[2], 0.74, 0.28, 0.5, 3.0 * octoV);
        q = P3(0.5, -0.05, 0.46); o(S_OC + 1, q[0], q[1], q[2], 0.9, 0.5, 0.68, 1.0 * octoV);
        for (let k = 0; k < 12; k++) { // six arms of two beads each, curling out over the sand
          const arm = k >> 1; const sd = arm % 2 ? 1 : -1; const fan = (arm >> 1) - 1; const u = (k & 1) + 1; // the three arms of a side fan out: -1, 0, 1
          const wig = reducedMotion ? 0 : Math.sin(tt * 0.9 + arm * 1.7) * 0.05 * u;
          q = P3(0.5 + 0.2 * u + 0.05 * fan * fan, sd * (0.17 * u + 0.1 * (fan + 1)) + wig, 0.22 - 0.1 * u);
          o(S_OC + 2 + k, q[0], Math.max(q[1], P.reefY(q[0], q[2]) + 0.1), q[2], 0.68, 0.24, 0.44, (1.5 - 0.35 * u) * octoV);
        }
        [-1, 1].forEach((sd, k) => { q = P3(0.72, sd * 0.1, 0.4); a(A_EY + k, q[0], q[1], q[2], 1.3 * open, 1.2 * open, 0.55 * open, 0.8); });
        forced.octo = 0;
      }

      // ---- the surprises (they need her)
      if (cat) {
        // the treasure-glint trail toward the Pearl nook
        const age = clock - tr.t;
        if (!reducedMotion && (forced.trail || (clock > TRAIL.first && Math.floor((clock - TRAIL.first) / TRAIL.every) !== Math.floor((clock - dt * calm - TRAIL.first) / TRAIL.every))) && age > TRAIL.span + TRAIL.linger) {
          const dn = Math.hypot(cat.x - NOOK.x, cat.z - NOOK.z);
          if (dn < TRAIL.max) startTrail(cat);
        }
        forced.trail = 0;
        for (let k = 0; k < TRAIL.n; k++) {
          const i = A_TR + k; const u = k / (TRAIL.n - 1);
          const on = (clock - tr.t) - u * TRAIL.span; // seconds since this glint lit
          if (reducedMotion || on < 0 || on > TRAIL.linger || (lite && k % 2)) { aOff(i); continue; }
          const x = tr.sx + (tr.ex - tr.sx) * u + Math.sin(u * Math.PI) * 1.6 * tr.bend; const z = tr.sz + (tr.ez - tr.sz) * u + Math.sin(u * Math.PI * 2) * 0.7 * tr.bend;
          const f = Math.sin(Math.PI * Math.min(1, on / TRAIL.linger)) ** 1.5 * 0.55;
          a(i, x, P.reefY(x, z) + 0.3 + 0.1 * Math.sin(on * 5), z, 1 * f, 0.8 * f, 0.4 * f, 0.8 + 0.4 * Math.sin(on * 8) ** 2);
        }
        // a school forms a heart (or an arrow to the nook) in front of her
        const fa = clock - fm.t; const total = FORM.come + FORM.hold + FORM.go;
        if ((forced.form || (clock > FORM.first && Math.floor((clock - FORM.first) / FORM.every) !== Math.floor((clock - dt * calm - FORM.first) / FORM.every))) && fa > total) startForm(cat, camera);
        forced.form = 0;
      }
      {
        const fa = clock - fm.t; const total = FORM.come + FORM.hold + FORM.go;
        for (let k = 0; k < FORM.n; k++) {
          const i = A_FM + k;
          if (fa < 0 || fa > total || (lite && k % 2)) { aOff(i); continue; }
          const m = smooth(fa / FORM.come); const e = reducedMotion ? 1 : m;
          const gone = fa > FORM.come + FORM.hold ? (fa - FORM.come - FORM.hold) / FORM.go : 0;
          const tgt = fm.heart ? [forms[k].hx, forms[k].hy] : [forms[k].ax * fm.dir, forms[k].ay];
          const jx = (H(k, 9) - 0.5) * 7; const jy = (H(k, 10) - 0.5) * 3.5; const jz = (H(k, 11) - 0.5) * 5; // where each fish comes from
          const wob = reducedMotion ? 0 : Math.sin(clock * 3 + k) * 0.05 * m;
          const lx = tgt[0] * e + jx * (1 - e) + wob; const ly = tgt[1] * e + jy * (1 - e) + gone * 1.2 + wob;
          const x = fm.x + fm.rx * lx - fm.rz * jz * (1 - e); const z = fm.z + fm.rz * lx + fm.rx * jz * (1 - e);
          const y = Math.max(P.reefY(x, z) + 0.8, fm.y + ly);
          const f = Math.min(1, fa * 1.2) * (1 - gone) * (0.55 + 0.35 * Math.sin(clock * 5 + k * 1.3));
          a(i, x, y, z, 0.8 * f, 1.1 * f, 1.3 * f, 1.8);
        }
      }
      ap.needsUpdate = true; ac.needsUpdate = true; as.needsUpdate = true;
      sp.needsUpdate = true; sc.needsUpdate = true; ss.needsUpdate = true;
    },
    dispose() {
      scene.remove(add); scene.remove(sol);
      for (const p of [add, sol]) { p.geometry.dispose(); p.material.dispose(); }
      if (decor && ownGeo && origGeo) { decor.geometry = origGeo; ownGeo.dispose(); }
    },
  };
  return api;
}
