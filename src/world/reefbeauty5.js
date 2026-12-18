// =============================================================================
// THE REEF: BEAUTY PASS 5 ("night life and polish"). Lives in the lazy story stage (made once a walk by reeflife.js; nothing here is in the landing chunk).
// No new caster and no new mesh: one pooled additive Points ('reef:night', hidden by day), the ceiling's own shader (reeflight's 'reef:shimmer', a few more
// lines in its fragment), the sun, fill and fog colours put back at the end, and a small sleeping turtle folded into the seabed's non-casting 'reef:decor'
// mesh (its vertices are rewritten in place while it moves: no new mesh, no new draw; its triangles are paid for by reefbeauty4's trimmed props).
//   * THE REEF AFTER DARK (the real clock: 8 pm to 5 am, or ctx.night / ctx.force): the water goes deep blue (fog, background, lights), and
//       - plankton clouds that light up and swirl round her as she swims through (and a little wake of glow behind her),
//       - four jellyfish that glow and pulse as they drift, a school of lantern fish that twinkle as they circle,
//       - the sea's surface seen from below by moonlight: a silver moon with slow rays on the ceiling, the sun shafts turned to moonbeams.
//   * THE SEASON, a little stronger: the sun and fill lean into the season's colour, and so does the ceiling.
//   * THE WINTER CURTAINS: green-to-violet ribbons of light folded along the ceiling (the shader), where pass 4 had cyan blobs.
//   * A SLEEPING TURTLE on the sand by the first path. She can swim quietly beside it; if she stays close, or rushes, it stirs, lifts its head, lets a few
//     bubbles go and glides slowly away; much later (when she is far off) it is back asleep. No sound, no rule.
// Everything pooled and bounded (typed arrays made once; nothing grows). Draws no random number and reads the clock only to choose night (every 30 s).
// Reduced motion: no swirl, no pulse, no wake, the turtle sleeps for good; the night is a still grade. Lite rung: half the lights. Bare rung: not made.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './reefplan.js';
import { makeGlow, glintPose } from './reefbeauty2.js';
import { glowDisc, TINT } from './reefbeauty4.js';
import { paint } from './reefparts.js';
import { hash01 } from './reefcritters.js';
import { TAU, smooth, chainShader } from './reefkit.js';

const SALT = 0x72656635;
/** @param {number} i @param {number} k */ const H = (i, k) => hash01(i + k * 1597, SALT);

// after dark by the real clock: 8 pm to 5 am (the same hours as the Market's night)
/** @param {Date} d */ export const clockNight = (d) => { const h = d.getHours(); return h >= 20 || h < 5; };
export const nightOn = ({ night = null, force = null, now = null } = /** @type {any} */ ({})) => (force === 'night' ? true : force === 'day' ? false : typeof night === 'boolean' ? night : clockNight(now instanceof Date ? now : new Date()));

export const SITE = Object.freeze({ x: 4, z: 23, yaw: 2.2 }); // the sleeping turtle (clear of every decor piece and path, off the first walk's line)
export const TURTLE = Object.freeze({ near: 3.2, touch: 1.4, linger: 7, rush: 3.2, stir: 1.6, glide: 48, speed: 0.85, back: 42 });
export const PLANKTON = Object.freeze({ n: 14, reach: 2.8, sites: Object.freeze([[2, 28], [-9, 24], [9, 18], [-2, 10], [-14, 34]]) });
export const WAKE = Object.freeze({ n: 14, life: 1.6, gap: 0.1 });
export const JELLIES = Object.freeze([
  Object.freeze({ x: -6, z: 22, y: 3.6, c: [0.9, 0.35, 0.95], ph: 0.5 }), Object.freeze({ x: 8, z: 28, y: 4.4, c: [0.3, 0.8, 1.0], ph: 2.1 }),
  Object.freeze({ x: -14, z: 12, y: 4.8, c: [0.4, 1.0, 0.7], ph: 3.7 }), Object.freeze({ x: 12, z: 8, y: 3.8, c: [1.0, 0.5, 0.8], ph: 5.2 }),
]);
export const SCHOOL = Object.freeze({ n: 24, shoal: Object.freeze({ x: 8, z: 22, rx: 6, rz: 4, y: 3.0, w: 0.11 }) });
export const BUBBLES = Object.freeze({ n: 8, life: 2.6 });
export const NIGHT_LOOK = Object.freeze({ bg: 0.32, fog: 0.36, hemi: 0.07, sun: 0.04, fill: 0.3, env: 0.2, ease: 0.28 }); // (what each is multiplied by at full night)
export const SEASON_LIGHT = Object.freeze([0xffd2e6, 0xfff0b0, 0xffbe84, 0xb4d2ff]); // the sun's lean in each season
// pass 6: dusk keeps the sun. The sun, fill and sky lights follow `ni` squared-ish (the curve below), so half way to night the sun is still ~3/4 of its day strength, and the dusk leans amber; full night and full day are exactly as before.
/** @param {number} ni */ export const dusk = (ni) => ni * ni * (3 - 2 * ni);
export const DUSK_SUN = 0xffb678; export const DUSK_LEAN = 0.45; export const HEAR = Object.freeze({ secs: 2.4, lift: 0.09, reach: 0.04 });
export const SEASON_LEAN = 0.5; export const GROUND_LEAN = 0.4; // (how far the sun, and the sand itself, lean into the season's colour)

// slots of the additive pool
const A_PL = 0; const PN = PLANKTON.sites.length * PLANKTON.n; const A_WK = A_PL + PN; const A_JF = A_WK + WAKE.n; const A_SC = A_JF + JELLIES.length * 6; const A_BU = A_SC + SCHOOL.n; const A_N = A_BU + BUBBLES.n;

// ---- the turtle ---------------------------------------------------------------------------------------------------------------------------------
// Local axes: +x forward, +y up, +z to its left. Groups: 0 shell, 1 head, 2 front flippers, 3 back flippers, 4 tail. Lowest-poly it can be: 66 triangles.
/** @param {number} rx @param {number} rz @param {number} dx @param {number} dz */ const flipperGeo = (rx, rz, dx, dz) => { // a leaf (root, two sides, tip) seen from both faces: four triangles
  const R = [rx, 0.06, rz]; const T = [rx + dx, 0.0, rz + dz]; const L = [rx + dx * 0.45 - dz * 0.28, 0.035, rz + dz * 0.45 + dx * 0.28]; const Q = [rx + dx * 0.45 + dz * 0.28, 0.035, rz + dz * 0.45 - dx * 0.28];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...R, ...L, ...T, ...R, ...T, ...Q, ...R, ...T, ...L, ...R, ...Q, ...T], 3));
  return g;
};
export function turtleGeometry() {
  /** @type {THREE.BufferGeometry[]} */ const parts = []; const groups = /** @type {[number, number][]} */ ([]);
  /** @param {THREE.BufferGeometry} geo @param {number} hex @param {number} grp */ const add = (geo, hex, grp) => { const g = paint(geo, hex); parts.push(g); groups.push([grp, g.attributes.position.count]); };
  add(new THREE.SphereGeometry(0.5, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.0, 0.7, 0.82).translate(0, 0.02, 0), 0x4c6a34, 0);
  add(new THREE.OctahedronGeometry(0.17, 0).scale(1.5, 0.95, 1).translate(0.64, 0.17, 0), 0x8a9a5c, 1);
  add(flipperGeo(0.28, 0.3, 0.1, 0.45), 0x7e9456, 2); add(flipperGeo(0.28, -0.3, 0.1, -0.45), 0x7e9456, 2);
  add(flipperGeo(-0.3, 0.26, -0.22, 0.28), 0x7e9456, 3); add(flipperGeo(-0.3, -0.26, -0.22, -0.28), 0x7e9456, 3);
  add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.46, 0.05, 0.05, -0.46, 0.05, -0.05, -0.68, 0.02, 0, -0.46, 0.05, -0.05, -0.46, 0.05, 0.05, -0.68, 0.02, 0], 3)), 0x7e9456, 4);
  const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
  const n = geo.attributes.position.count;
  const grp = new Uint8Array(n); let at = 0; for (const [g, c] of groups) { grp.fill(g, at, at + c); at += c; }
  const col = geo.attributes.color; const pos = geo.attributes.position; const a = new THREE.Color(0x3c5a2a); const b = new THREE.Color(0x5f8040); const c0 = new THREE.Color(0x70924a);
  const w = new Float32Array(n);
  for (let v = 0; v < n; v++) { // plates: the shell's triangles alternate two greens and darken toward its rim; flipper weights run 0 at the root to 1 at the tip
    if (grp[v] === 0) { const k = (Math.floor(v / 3) % 2) ? a : b; const up = Math.min(1, pos.getY(v) / 0.35); col.setXYZ(v, k.r * (0.7 + 0.5 * up), k.g * (0.7 + 0.5 * up), k.b * (0.7 + 0.5 * up)); }
    else if (grp[v] === 2 || grp[v] === 3) { w[v] = Math.min(1, Math.hypot(pos.getX(v) - (grp[v] === 2 ? 0.28 : -0.3), pos.getZ(v) - Math.sign(pos.getZ(v)) * (grp[v] === 2 ? 0.3 : 0.26)) / 0.4); col.setXYZ(v, c0.r, c0.g, c0.b); }
  }
  return { geo, grp, w, count: n };
}
export const turtleTriangles = () => { const t = turtleGeometry(); const n = t.count / 3; t.geo.dispose(); return n; };

// ---- the life -----------------------------------------------------------------------------------------------------------------------------------
/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, rung?: string, night?: boolean | null, force?: string | null, now?: Date | null, weights?: number[] | null, sun?: THREE.Light | null, fill?: THREE.Light | null, turtle?: boolean }} opts */
export function createReefBeauty5({ scene, reducedMotion = false, rung = 'high', night = /** @type {boolean | null} */ (null), force = /** @type {string | null} */ (null), now = /** @type {Date | null} */ (null), weights = /** @type {number[] | null} */ (null), sun = null, fill = null, turtle = true }) {
  const lite = rung === 'lite';
  const pts = makeGlow(A_N, 0.3, 150); pts.name = 'reef:night'; pts.material.map = glowDisc(); pts.visible = false; scene.add(pts);
  const ap = pts.geometry.attributes.position; const ac = pts.geometry.attributes.color; const as = pts.geometry.attributes.aS;
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} r @param {number} g @param {number} b @param {number} s */ const a = (i, x, y, z, r, g, b, s) => { ap.setXYZ(i, x, y, z); ac.setXYZ(i, r, g, b); as.setX(i, s); };
  for (let i = 0; i < A_N; i++) ac.setXYZ(i, 0, 0, 0);
  const fixed = typeof night === 'boolean' || force === 'night' || force === 'day' || now instanceof Date;
  let isNight = nightOn({ night, force, now }); let ni = isNight ? 1 : 0; let recheck = 0;
  const w = weights ?? [0, 1, 0, 0];

  // the lights, the water and the ceiling: every base colour is kept and every frame is written from it (and put back in dispose)
  const fog = /** @type {THREE.Fog | null} */ (scene.fog)?.isFog ? scene.fog : null;
  /** @type {[THREE.Light, number, THREE.Color][]} */ const hemis = []; scene.traverse((ob) => { const o = /** @type {THREE.Light & { isHemisphereLight?: boolean, isAmbientLight?: boolean }} */ (ob); if (o.isHemisphereLight || o.isAmbientLight) hemis.push([o, o.intensity, o.color.clone()]); });
  const envI = scene.environmentIntensity ?? 1;
  /** @param {THREE.Light | null} l */ const keep = (l) => (l?.color ? { l, c: l.color.clone(), i: l.intensity } : null);
  const sunK = keep(sun); const fillK = keep(fill);
  const bgI = scene.backgroundIntensity ?? 1;
  /** @type {[THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>, THREE.Color, number][]} */ const shafts = []; scene.traverse((ob) => { const m = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (ob); if (m.name === 'reef:shaft' && m.material) shafts.push([m, m.material.color.clone(), m.material.opacity]); });
  const ground = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>} */ (scene.getObjectByName('reef:ground')); const groundBase = ground?.material?.color?.clone() ?? null;
  if (reducedMotion) for (const [m, , o0] of shafts) m.material.opacity = o0 * (1 - 0.3 * ni); // (a still grade, set once: reduced motion never changes it afterwards)
  const ceil = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined} */ (scene.getObjectByName('reef:shimmer')); const ceilBase = ceil?.material?.color?.clone() ?? null;
  const lean = new THREE.Color(0, 0, 0); const tint = new THREE.Color(0, 0, 0); const k = new THREE.Color();
  for (let i = 0; i < 4; i++) if (w[i] > 0) { k.setHex(SEASON_LIGHT[i]); lean.r += k.r * w[i]; lean.g += k.g * w[i]; lean.b += k.b * w[i]; k.setHex(TINT[i]); tint.r += k.r * w[i]; tint.g += k.g * w[i]; tint.b += k.b * w[i]; }
  const duskSun = new THREE.Color(DUSK_SUN); const moonlight = new THREE.Color(0x9ab8ff); const silver = new THREE.Color(0xbcd4ff); const navy = new THREE.Color(0x0c2a4a);
  const uni = { uNight: { value: ni }, uAur: { value: w[3] }, uT: { value: 0 }, uMoon: { value: new THREE.Vector2(0, 0) } };
  let unhook = /** @type {(() => void) | null} */ (null);
  if (ceil?.material) { // the ceiling's fragment: curtains of aurora (winter) and the moon with slow rays (night), over the ripple lines it already draws
    unhook = chainShader(ceil.material, uni, () => 'reef-shimmer-night', /** @param {THREE.WebGLProgramParametersWithUniforms} sh */ (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uAur; uniform float uT; uniform vec2 uMoon;')
        .replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 q = vMapUv;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.78, 1.0), 0.55 * uNight);
    float v = q.y * 0.9 + sin(q.x * 0.7 + uT * 0.1) * 0.9 + sin(q.x * 0.23 - uT * 0.07) * 1.6;
    float s = abs(fract(v * 0.33) - 0.5) * 2.0; float band = pow(1.0 - s, 2.2);
    float fold = 0.55 + 0.45 * sin(q.x * 9.0 + sin(q.y * 3.0) * 2.0 + uT * 0.35);
    float au = band * fold * uAur;
    float hue = 0.5 + 0.5 * sin(q.x * 0.5 + q.y * 0.3 + uT * 0.06);
    vec3 ac = mix(vec3(0.72, 0.3, 1.0), vec3(0.15, 1.0, 0.45), smoothstep(0.9, 0.25, s) * (0.65 + 0.35 * hue));
    diffuseColor.rgb = mix(diffuseColor.rgb, ac, clamp(au * 2.0, 0.0, 0.95)); diffuseColor.a = max(diffuseColor.a, au * 1.0);
    vec2 dm = (q - uMoon) * 14.0; float dd = length(dm);
    float ray = pow(0.5 + 0.5 * sin(atan(dm.y, dm.x) * 9.0 + uT * 0.05 + sin(atan(dm.y, dm.x) * 3.0) * 1.5), 3.0) * exp(-dd / 26.0) * 0.45 * smoothstep(3.5, 8.0, dd);
    float mo = (smoothstep(5.0, 3.2, dd) + exp(-dd / 9.0) * 0.35 + ray) * uNight;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.96, 1.0), clamp(mo, 0.0, 0.95)); diffuseColor.a = max(diffuseColor.a, clamp(mo, 0.0, 1.0) * 0.9); }`);
    });
  }

  // the turtle (appended to reef:decor; its vertex range is rewritten in place)
  const decor = turtle ? /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('reef:decor')) : null;
  let ownGeo = /** @type {THREE.BufferGeometry | null} */ (null); let origGeo = /** @type {THREE.BufferGeometry | null} */ (null); let t0 = 0; let tt = /** @type {ReturnType<typeof turtleGeometry> | null} */ (null); let rest = /** @type {Float32Array | null} */ (null); let restN = /** @type {Float32Array | null} */ (null);
  if (decor?.geometry) {
    tt = turtleGeometry(); origGeo = decor.geometry; ownGeo = mergeGeometries([/** @type {THREE.BufferGeometry} */ (origGeo), tt.geo]);
    if (ownGeo) {
      decor.geometry = ownGeo; t0 = /** @type {THREE.BufferGeometry} */ (origGeo).attributes.position.count;
      /** @type {THREE.BufferAttribute} */ (ownGeo.attributes.position).setUsage(THREE.DynamicDrawUsage); /** @type {THREE.BufferAttribute} */ (ownGeo.attributes.normal).setUsage(THREE.DynamicDrawUsage);
      rest = /** @type {Float32Array} */ (tt.geo.attributes.position.array).slice(); restN = /** @type {Float32Array} */ (tt.geo.attributes.normal.array).slice();
    } else origGeo = null;
    tt.geo.dispose();
  }
  const sy = P.reefY(SITE.x, SITE.z);
  const tur = /** @type {any} */ ({ state: 'sleep', t: 0, x: SITE.x, z: SITE.z, h: SITE.yaw, near: 0, scale: 1, lift: 0, speed: 0, dx: 0, dz: 0, wakes: 0, glides: 0 });
  let flush = false; let heard = 0;
  /** @param {number} clock */ const writeTurtle = (clock) => {
    if (!rest) return;
    const og = /** @type {THREE.BufferGeometry} */ (ownGeo), T = /** @type {NonNullable<typeof tt>} */ (tt), RN = /** @type {Float32Array} */ (restN); const pa = /** @type {THREE.BufferAttribute} */ (og.attributes.position); const na = /** @type {THREE.BufferAttribute} */ (og.attributes.normal); const n = T.count;
    const asleep = tur.state === 'sleep' || tur.state === 'settle';
    const breath = reducedMotion ? 0 : Math.sin(clock * 0.8) * (asleep ? 1 : 0.4);
    const listen = heard > 0 ? Math.sin(Math.PI * (1 - heard / HEAR.secs)) : 0; // (pass 6: a meow, and the head comes up)
    const stirU = tur.state === 'stir' ? smooth(tur.t / TURTLE.stir) : tur.state === 'glide' ? 1 : 0;
    const flap = tur.state === 'glide' ? Math.sin(tur.t * 2.1) * 0.34 * smooth(tur.t / 3) : tur.state === 'stir' ? Math.sin(tur.t * 3) * 0.1 * stirU : 0;
    const pitch = tur.state === 'glide' ? 0.2 * (1 - smooth((tur.t - 4) / 10)) : 0;
    const cp = Math.cos(pitch); const sp = Math.sin(pitch); const fx = Math.cos(tur.h); const fz = Math.sin(tur.h);
    const y0 = (tur.state === 'glide' ? P.reefY(tur.x, tur.z) : sy) + tur.lift; const sc = tur.scale;
    for (let v = 0; v < n; v++) {
      const g = T.grp[v]; const i3 = v * 3;
      let x = rest[i3]; let y = rest[i3 + 1]; let z = rest[i3 + 2];
      if (g === 0) y *= 1 + 0.045 * breath + 0.1 * stirU;
      else if (g === 1) { y += 0.07 * stirU + 0.012 * breath + HEAR.lift * listen; x += 0.05 * stirU + HEAR.reach * listen; }
      else if (g === 2) y += T.w[v] * (flap * 1.0 - 0.02 * stirU);
      else if (g === 3) y += T.w[v] * flap * -0.6;
      let nx = RN[i3]; let ny = RN[i3 + 1]; const nz = RN[i3 + 2];
      const x2 = x * cp - y * sp; const y2 = x * sp + y * cp; const nx2 = nx * cp - ny * sp; const ny2 = nx * sp + ny * cp;
      pa.setXYZ(t0 + v, tur.x + (x2 * fx - z * fz) * sc, y0 + y2 * sc, tur.z + (x2 * fz + z * fx) * sc);
      na.setXYZ(t0 + v, nx2 * fx - nz * fz, ny2, nx2 * fz + nz * fx);
    }
    for (const at of [pa, na]) { at.clearUpdateRanges(); at.addUpdateRange(t0 * 3, n * 3); at.needsUpdate = true; }
  };

  // ---- pools
  const hx = new Float32Array(PN); const hz = new Float32Array(PN); const hy = new Float32Array(PN);
  for (let c = 0; c < PLANKTON.sites.length; c++) for (let j = 0; j < PLANKTON.n; j++) {
    const i = c * PLANKTON.n + j; const [cx, cz] = PLANKTON.sites[c]; const ang = H(i, 1) * TAU; const r = 3.2 * Math.sqrt(H(i, 2));
    hx[i] = cx + Math.cos(ang) * r; hz[i] = cz + Math.sin(ang) * r; hy[i] = P.reefY(hx[i], hz[i]) + 0.5 + 2.6 * H(i, 3);
  }
  const ox = new Float32Array(PN); const oz = new Float32Array(PN); const oy = new Float32Array(PN);
  const vx = new Float32Array(PN); const vy = new Float32Array(PN); const vz = new Float32Array(PN); const glow = new Float32Array(PN);
  const wkAge = new Float32Array(WAKE.n).fill(99); const wkX = new Float32Array(WAKE.n); const wkZ = new Float32Array(WAKE.n); const wkY = new Float32Array(WAKE.n); let wkNext = 0; let wkClock = 0; let wkEmits = 0;
  const buAge = new Float32Array(BUBBLES.n).fill(99); const buX = new Float32Array(BUBBLES.n); const buY = new Float32Array(BUBBLES.n); const buZ = new Float32Array(BUBBLES.n); let buNext = 0; let buLive = 0; let zzClock = 1.5;
  let clock = 0; const pose = /** @type {{ x: number, y: number, z: number, flash: number }} */ ({}); let last = { x: 0, y: 0, z: 0, ok: false }; let forceWake = 0;
  /** @param {number} n @param {number} x @param {number} y @param {number} z */ const burst = (n, x, y, z) => { for (let b = 0; b < n; b++) { const s = buNext; buNext = (buNext + 1) % BUBBLES.n; buAge[s] = -b * 0.35; buX[s] = x + (H(s + tur.wakes, 4) - 0.5) * 0.12; buY[s] = y; buZ[s] = z + (H(s + tur.wakes, 5) - 0.5) * 0.12; } };

  const api = {
    points: pts, counts: { additive: A_N, turtleTris: rest ? Math.round(/** @type {NonNullable<typeof tt>} */ (tt).count / 3) : 0 },
    uniforms: uni,
    get night() { return isNight; },
    get level() { return ni; },
    get state() { return { turtle: tur.state, wakes: tur.wakes, glides: tur.glides, night: isNight, ni, x: tur.x, z: tur.z }; },
    /** @param {string} kind */ force(kind) { if (kind === 'wake') forceWake = 1; },
    hear() { if (!reducedMotion && rest && tur.state === 'sleep') heard = HEAR.secs; }, // pass 6: she meows near; the sleeper lifts its head a moment (it does not wake)
    /** @param {number} dt @param {{ x: number, y: number, z: number } | null} cat @param {unknown} [camera] */ update(dt, cat, camera = null) {
      dt = Math.max(0, Math.min(dt, 0.5)) || 0;
      clock += dt; const tm = reducedMotion ? 0 : clock;
      if (!fixed) { recheck += dt; if (recheck > 30) { recheck = 0; isNight = nightOn({}); } }
      const want = isNight ? 1 : 0;
      ni = reducedMotion ? want : ni + Math.max(-dt * NIGHT_LOOK.ease, Math.min(dt * NIGHT_LOOK.ease, want - ni));
      uni.uNight.value = ni; uni.uT.value = tm; uni.uAur.value = w[3] * (1 + 0.5 * ni);
      // ---- the water, the lights and the ceiling
      if (fog) { fog.color.multiplyScalar(1 - (1 - NIGHT_LOOK.fog) * ni).lerp(navy, 0.35 * ni); }
      scene.backgroundIntensity = bgI * (1 - (1 - NIGHT_LOOK.bg) * ni);
      const nd = dusk(ni); const amber = Math.sin(Math.PI * ni) * DUSK_LEAN; // (the sun and the sky lights keep their strength through dusk; the sun leans amber)
      for (const [l, i0, c0] of hemis) { l.intensity = i0 * (1 - (1 - NIGHT_LOOK.hemi) * nd); l.color.copy(c0).lerp(moonlight, 0.6 * ni); }
      if (scene.environment) scene.environmentIntensity = envI * (1 - (1 - NIGHT_LOOK.env) * nd);
      if (sunK) { sunK.l.color.copy(sunK.c).lerp(lean, SEASON_LEAN).lerp(duskSun, amber).lerp(moonlight, 0.7 * ni); sunK.l.intensity = sunK.i * (1 - (1 - NIGHT_LOOK.sun) * nd); }
      if (fillK) { fillK.l.color.copy(fillK.c).lerp(lean, SEASON_LEAN * 0.6).lerp(silver, 0.5 * ni); fillK.l.intensity = fillK.i * (1 - (1 - NIGHT_LOOK.fill) * nd); }
      for (const [m, c0, o0] of shafts) { m.material.color.copy(c0).lerp(silver, 0.7 * ni); if (reducedMotion) m.material.opacity = o0 * (1 - 0.3 * ni); else m.material.opacity *= 1 - 0.3 * ni; } // (the light sets its breathing each frame just before this)
      if (groundBase) ground.material.color.copy(groundBase).lerp(lean, GROUND_LEAN * (1 - 0.6 * ni));
      if (ceil && ceilBase) ceil.material.color.copy(ceilBase).lerp(tint, 0.22 * (1 - ni)).multiplyScalar(1 - 0.45 * ni);
      const cx = cat ? cat.x : 0; const cz = cat ? cat.z : 20;
      const moved = last.ok && cat ? Math.hypot(cat.x - last.x, cat.z - last.z) : 0;
      if (ceil?.material?.map) { // a moon that drifts lazily with her, in the ceiling texture's own units (14 m tiles, centred on the camera, plus the ripple's scroll)
        const off = ceil.material.map.offset; const half = P.GROUND_SIZE / 2;
        uni.uMoon.value.set((cx * 0.7 - 3 + half - ceil.position.x) / 14 + off.x, (cz * 0.7 - 13 + half - ceil.position.z) / 14 + off.y);
      }

      // ---- the turtle
      if (rest) {
        const dxs = cat ? cat.x - tur.x : 99; const dzs = cat ? cat.z - tur.z : 99; const d = Math.hypot(dxs, dzs); const close = cat && Math.abs(cat.y - (sy + 0.5)) < 2.6;
        const speed = moved / Math.max(dt, 1e-3);
        tur.t += dt;
        if (tur.state === 'sleep') {
          tur.near = close && d < TURTLE.near && speed < TURTLE.rush ? tur.near + dt : Math.max(0, tur.near - dt * 0.5);
          zzClock -= dt;
          if (!reducedMotion && zzClock < 0) { zzClock = 3.6; burst(1, tur.x + Math.cos(tur.h) * 0.7, sy + 0.32, tur.z + Math.sin(tur.h) * 0.7); }
          if (!reducedMotion && (forceWake || (close && (d < TURTLE.touch || tur.near > TURTLE.linger || (speed > TURTLE.rush && d < 4))))) {
            tur.state = 'stir'; tur.t = 0; tur.wakes++; tur.near = 0;
            const l = d > 0.2 ? d : 1; tur.dx = d > 0.2 ? -dxs / l : Math.cos(tur.h); tur.dz = d > 0.2 ? -dzs / l : Math.sin(tur.h); // away from her
            tur.h = Math.atan2(tur.dz, tur.dx); burst(3, tur.x + Math.cos(tur.h) * 0.7, sy + 0.34, tur.z + Math.sin(tur.h) * 0.7);
          }
          forceWake = 0;
        } else if (tur.state === 'stir') {
          if (tur.t > TURTLE.stir) { tur.state = 'glide'; tur.t = 0; tur.glides++; tur.speed = 0; }
        } else if (tur.state === 'glide') {
          tur.speed = TURTLE.speed * smooth(tur.t / 3);
          tur.x = Math.max(P.REEF_BOUNDS.minX + 3, Math.min(P.REEF_BOUNDS.maxX - 3, tur.x + tur.dx * tur.speed * dt));
          tur.z = Math.max(P.REEF_BOUNDS.minZ + 3, Math.min(P.REEF_BOUNDS.maxZ - 3, tur.z + tur.dz * tur.speed * dt));
          tur.lift = 0.04 + smooth(tur.t / 12) * 2.2 + Math.sin(tur.t * 0.5) * 0.12;
          tur.scale = 1 - smooth((tur.t - (TURTLE.glide - 5)) / 5);
          if (tur.t > TURTLE.glide) { tur.state = 'gone'; tur.t = 0; tur.scale = 0; flush = true; }
        } else if (tur.state === 'gone') {
          if (tur.t > TURTLE.back && cat && Math.hypot(cat.x - SITE.x, cat.z - SITE.z) > 20) { tur.state = 'settle'; tur.t = 0; tur.x = SITE.x; tur.z = SITE.z; tur.h = SITE.yaw; tur.lift = 0; tur.speed = 0; tur.scale = 0; }
        } else if (tur.state === 'settle') {
          tur.scale = smooth(tur.t / 4); if (tur.t >= 4) { tur.state = 'sleep'; tur.t = 0; tur.scale = 1; tur.near = 0; zzClock = 2; }
        }
        if (heard > 0) { heard = Math.max(0, heard - dt); if (heard === 0) flush = true; }
        const live = heard > 0 || tur.state === 'stir' || tur.state === 'glide' || tur.state === 'settle' || (tur.state === 'sleep' && !reducedMotion && d < 30);
        if (live || flush) { writeTurtle(clock); flush = false; }
      }
      last.x = cx; last.z = cz; last.ok = !!cat;

      // ---- bubbles (the turtle's sleep, and its waking)
      buLive = 0;
      for (let b = 0; b < BUBBLES.n; b++) {
        const i = A_BU + b;
        buAge[b] = Math.min(99, buAge[b] + dt);
        if (buAge[b] < 0 || buAge[b] > BUBBLES.life) { ac.setXYZ(i, 0, 0, 0); continue; }
        buLive++;
        const u = buAge[b] / BUBBLES.life; const f = Math.sin(Math.PI * Math.min(1, u * 1.2)) * 0.8;
        a(i, buX[b] + Math.sin(buAge[b] * 2 + b) * 0.05, buY[b] + buAge[b] * 0.4, buZ[b], 0.55 * f, 0.85 * f, 1.0 * f, 0.5 + 0.3 * u);
      }
      pts.visible = ni > 0.01 || buLive > 0;
      if (ni > 0.01) {
        const nl = ni; const catY = cat ? cat.y + 0.4 : 0;
        const R = PLANKTON.reach; const R2 = R * R;
        // ---- plankton: pale blue-green lights that swirl and flare round her
        for (let c = 0; c < PLANKTON.sites.length; c++) for (let j = 0; j < PLANKTON.n; j++) {
          const i = c * PLANKTON.n + j; const slot = A_PL + i;
          if (lite && j % 2) { ac.setXYZ(slot, 0, 0, 0); continue; }
          if (!reducedMotion) {
            if (cat) {
              const x = hx[i] + ox[i]; const y = hy[i] + oy[i]; const z = hz[i] + oz[i]; const dx = x - cat.x; const dy = y - catY; const dz = z - cat.z; const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 < R2) {
                const d = Math.sqrt(d2) + 1e-3; const u = 1 - d / R; const dh = Math.hypot(dx, dz) + 1e-3;
                vx[i] += ((-dz / dh) * 2.2 + (dx / d) * 1.0) * u * dt * 3; vz[i] += ((dx / dh) * 2.2 + (dz / d) * 1.0) * u * dt * 3; vy[i] += (dy / d) * 0.8 * u * dt * 3;
                glow[i] = Math.max(glow[i], u * 1.3);
              }
            }
            vx[i] -= ox[i] * 0.6 * dt; vz[i] -= oz[i] * 0.6 * dt; vy[i] -= oy[i] * 0.6 * dt;
            const damp = Math.max(0, 1 - 1.2 * dt); vx[i] *= damp; vy[i] *= damp; vz[i] *= damp;
            ox[i] += vx[i] * dt; oy[i] += vy[i] * dt; oz[i] += vz[i] * dt; glow[i] = Math.max(0, glow[i] - dt * 0.9);
          }
          const tw = 0.2 + 0.12 * Math.sin(tm * 1.7 + i * 2.3); const lv = (tw + glow[i] * 1.1) * nl;
          a(slot, hx[i] + ox[i], hy[i] + oy[i] + (reducedMotion ? 0 : Math.sin(tm * 0.4 + i) * 0.12), hz[i] + oz[i], 0.1 * lv, 0.6 * lv, 0.75 * lv, 0.8 + glow[i] * 0.9);
        }
        // ---- her wake: a little trail of the same light behind a swimming (or walking) cat
        wkClock += dt;
        if (!reducedMotion && cat && wkClock > WAKE.gap && moved > 0.005) {
          wkClock = 0; const s = wkNext; wkNext = (wkNext + 1) % WAKE.n; wkEmits++;
          wkAge[s] = 0; wkY[s] = cat.y + 0.25; wkX[s] = cat.x + (H(wkEmits, 6) - 0.5) * 0.5; wkZ[s] = cat.z + (H(wkEmits, 7) - 0.5) * 0.5;
        }
        for (let s = 0; s < WAKE.n; s++) {
          wkAge[s] = Math.min(99, wkAge[s] + dt); const i = A_WK + s;
          if (reducedMotion || wkAge[s] > WAKE.life) { ac.setXYZ(i, 0, 0, 0); continue; }
          const u = wkAge[s] / WAKE.life; const f = (1 - u) * Math.min(1, wkAge[s] * 8) * nl * 0.9;
          a(i, wkX[s] + Math.sin(wkAge[s] * 3 + s) * 0.2, wkY[s] + wkAge[s] * 0.18, wkZ[s] + Math.cos(wkAge[s] * 2.6 + s) * 0.2, 0.2 * f, 0.9 * f, 1.0 * f, 1.0 + 0.6 * u);
        }
        // ---- jellyfish: a glowing bell that pulses, with a halo and four trailing threads
        for (let jn = 0; jn < JELLIES.length; jn++) {
          const J = JELLIES[jn]; const base = A_JF + jn * 6; const off = lite && jn % 2;
          const x = J.x + Math.sin(tm * 0.07 + J.ph) * 3.8 + Math.sin(tm * 0.19 + J.ph * 2) * 0.8; const z = J.z + Math.cos(tm * 0.06 + J.ph * 1.3) * 3.2;
          const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(tm * 1.3 + J.ph); const y = Math.max(P.reefY(x, z) + 1.6, J.y + Math.sin(tm * 0.21 + J.ph) * 0.9 + pulse * 0.25);
          const m = off ? 0 : nl;
          a(base, x, y, z, J.c[0] * 0.9 * m, J.c[1] * 0.9 * m, J.c[2] * 0.9 * m, 3.8 * (0.92 + 0.12 * pulse));
          a(base + 1, x, y - 0.05, z, J.c[0] * 0.16 * m, J.c[1] * 0.16 * m, J.c[2] * 0.16 * m, 8.0 * (0.95 + 0.1 * pulse));
          for (let t = 0; t < 4; t++) { const sw = reducedMotion ? 0 : Math.sin(tm * 0.9 + t * 1.7 + J.ph) * (0.1 + 0.08 * t); a(base + 2 + t, x + sw + (t - 1.5) * 0.12, y - 0.4 - t * 0.38, z + sw * 0.6, J.c[0] * 0.4 * m, J.c[1] * 0.4 * m, J.c[2] * 0.45 * m, 1.1 - t * 0.15); }
        }
        // ---- lantern fish: a school that circles slowly, each twinkling its own small lamp
        for (let f = 0; f < SCHOOL.n; f++) {
          const i = A_SC + f;
          if (lite && f % 2) { ac.setXYZ(i, 0, 0, 0); continue; }
          glintPose(SCHOOL.shoal, f + 900, tm, pose); const lv = (0.35 + 0.65 * pose.flash) * nl;
          a(i, pose.x, pose.y, pose.z, 0.5 * lv, 1.0 * lv, 0.8 * lv, 1.4);
        }
      } else {
        for (let i = 0; i < A_BU; i++) ac.setXYZ(i, 0, 0, 0);
      }
      ap.needsUpdate = true; ac.needsUpdate = true; as.needsUpdate = true;
    },
    dispose() {
      scene.remove(pts); pts.geometry.dispose(); pts.material.dispose();
      scene.backgroundIntensity = bgI;
      for (const [l, i0, c0] of hemis) { l.intensity = i0; l.color.copy(c0); }
      if (scene.environment) scene.environmentIntensity = envI;
      for (const kp of [sunK, fillK]) if (kp) { kp.l.color.copy(kp.c); kp.l.intensity = kp.i; }
      for (const [m, c0, o0] of shafts) { m.material.color.copy(c0); if (reducedMotion) m.material.opacity = o0; }
      if (groundBase) ground.material.color.copy(groundBase);
      if (ceil?.material) { if (ceilBase) ceil.material.color.copy(ceilBase); unhook?.(); }
      if (decor && ownGeo && origGeo) { decor.geometry = origGeo; ownGeo.dispose(); }
    },
  };
  writeTurtle(0);
  return api;
}
