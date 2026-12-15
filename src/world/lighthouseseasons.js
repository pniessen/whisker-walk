// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 12 (2026-11-28), the date's season on the point, a pod of dolphins and a rainbow. NET ZERO triangles, no mesh, no caster, no light, no collider,
// no word, no gameplay effect, no progress. Two pooled Points (one normal-blend of drawn shapes from lighthousesprites.js, one additive), fixed slots only, nothing made or grown while she walks:
//   SPRING   wildflowers on the dunes at the cliff foot, nesting gulls with an egg on the two sea stacks
//   SUMMER   sun-bleached grass tufts on the plateau, two kites flying over the cove (tails and all)
//   AUTUMN   storm-ready swells rolling in from the sea (pale glints), gulls gathering on the strand and on the Pinnacle, a warmer cottage window
//   WINTER   frost glints on the plateau, the cottage window's warm glow, the keeper's hat and scarf on the washing line
//   DOLPHINS on a rare walk (a hash of the room seed), at golden hour (17:00-19:15), a pod of three arcs far out in the east sea with a splash glint and ONE soft click (sound.click:
//            the shared four-accent cap); 'now' on the picture page
//   RAINBOW  after rain: when the weather module's storm level (rain is a storm of at least 0.5) falls away in daylight a soft arc eases in over the east sea, holds about a minute, fades.
//            No weather system of its own: it reads `wx.state.storm`.
// The shared caps (lighthousecaps.js): glow 'coast' (the additive points), event level 'surprise' raised by the dolphins and the rainbow, the click takes an accent slot. Reduced
// motion: still poses (no flutter, no rolling swells, no leaping: dolphins and swells are left out, the rainbow still appears). Lite: fewer points, no frost, no swells. No Date and no random
// number here: the hour comes in, the walk's seconds add to it, `clock: 'off'` freezes it (the tests and the picture page).
// =============================================================================
import * as THREE from 'three';
import { dotTex } from './lighthouseweather.js';
import { atlasTex, patchAtlas, KIND } from './lighthousesprites.js';
import { POOLS as PLAN_POOLS, PINNACLE, GULL_ROCK, BOAT } from './lighthouseplan.js';
import { dayAt } from './lighthousetide.js';
import { festivalOf, drawFest, drawRegatta, regattaWalk, regattaLife, middayAt, FEST_SOLID, FEST_GLOW, RG } from './lighthousefest.js';

const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const band = (/** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, f = 0.6) => sst((h - a) / f) * sst((b - h) / f);
const hex = (/** @type {number} */ c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
export const SX = Object.freeze({ dolphinEvery: 5, dolphinAt: 20, dolphinLife: 75, rainHold: 60, rainFade: 25, rainIn: 6, stormOn: 0.4, stormOff: 0.12 });
const RAINBOW = Object.freeze({ x: 96, z: 8, y: -2, R: 36, step: 3.8, per: 64, cols: [[1, 0.3, 0.28], [1, 0.66, 0.24], [0.62, 0.9, 0.35], [0.32, 0.66, 1], [0.64, 0.42, 0.95]], opacity: 0.6 });
const LINE = Object.freeze({ x: -37.8, y: 7.8, hat: -5.95, scarf: -5.3 }); // the washing line west of the cottage (pass 11's cloths hang on its first half)
const WINDOW = Object.freeze({ x: -33.4, y: 7.7, z: -4.3 }); // the cottage's lit south window
const POOLS = PLAN_POOLS.map((q) => [q.x, q.z, q.r]);

/** Whether a walk in room `seed` meets the dolphins (rare). Pure. */
export const dolphinWalk = (/** @type {unknown} */ seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 5 + 29) * SX.dolphinEvery) === 0;
/** Golden hour, 0..1, from the hour. Pure. */
export const goldenAt = (/** @type {number} */ hour) => { const h = ((hour % 24) + 24) % 24; return band(h, 17, 19.25, 0.4); };
/** The rainbow's level (0..1) a second `since` s after the rain let go: in, hold, fade. Pure. */
export const rainbowAt = (/** @type {number} */ since) => (since < 0 ? 0 : sst(since / SX.rainIn) * sst((SX.rainIn + SX.rainHold + SX.rainFade - since) / SX.rainFade));

const SPRING_FLOWERS = Object.freeze([0xf6f1e4, 0xf2cf3a, 0xe892ae, 0xb98fd2]); // (the season table's own spring flowers; the life hands its own in)
export function createLighthouseSeasons({ scene, ground = null, sound = null, wx = null, hour = 12, clock = null, season = 'summer', flowers = SPRING_FLOWERS, seed = null, dolphins = null, rainbow = null, regatta = null, fest, holidayDecor, now, reducedMotion = false, lite = false } = /** @type {any} */ ({})) {
  const motion = !reducedMotion; const frozen = clock === 'off'; const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground?.y ? ground.y(x, z) : 0);
  const SEA = ['spring', 'summer', 'autumn', 'winter'].includes(season) ? season : 'summer'; // (the date's season, named by the life: lighthouseseason.js stays in the landing chunk)
  // beauty pass 13: the festival (the picture page and the tests hand `fest` in; the walk hands the Settings choice and the date; nothing named: none) and the regatta's slots join the pools
  const FEST = fest !== undefined ? fest : holidayDecor !== undefined ? festivalOf(holidayDecor, now ?? new Date(), SEA) : null;
  const NS = (lite ? 44 : 84) + (lite ? 28 : FEST_SOLID + RG.boats); const NG = (lite ? 20 : 40) + (lite ? 12 : FEST_GLOW); const NB = RAINBOW.cols.length * (lite ? 24 : RAINBOW.per); const dry = (/** @type {number} */ x, /** @type {number} */ z) => { for (const [px, pz, pr] of POOLS) if (Math.hypot(x - px, z - pz) < pr + 0.6) return false; return true; };
  const pos = [new Float32Array(NS * 3), new Float32Array(NG * 3), new Float32Array(NB * 3)]; const col = [new Float32Array(NS * 3), new Float32Array(NG * 3), new Float32Array(NB * 3)]; const siz = [new Float32Array(NS), new Float32Array(NG), new Float32Array(NB)]; const kind = new Float32Array(NS);
  let nS = 0; let nG = 0; let nB = 0; let sS = 0; let sG = 0; let gw = 0; let disposed = false;
  const st = { season: SEA, hour: Number.isFinite(+hour) ? +hour : 12, rain: { peak: 0, since: -1 }, rainbow: 0, dolphins: 0, dolphinOn: dolphins === 'now' || dolphinWalk(seed), regattaOn: regatta === 'now' || regattaWalk(seed), regatta: 0, fest: FEST ? FEST.kind : null, clicked: -1, counts: { click: 0 }, statics: 0, dt: 0 };
  const put = (/** @type {number | boolean} */ add, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, kd = 0) => {
    const a = add ? 1 : 0; const i = add ? nG++ : nS++; if (i >= (add ? NG : NS)) return;
    pos[a][i * 3] = x; pos[a][i * 3 + 1] = y; pos[a][i * 3 + 2] = z; siz[a][i] = s; if (!add) kind[i] = kd; const q = add ? 1 : 2.2; col[a][i * 3] = r ** q; col[a][i * 3 + 1] = g ** q; col[a][i * 3 + 2] = b ** q;
  };
  // a spot on dry low ground in a box, by a hash (made once, at build)
  const spot = (/** @type {number} */ n, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ lo, /** @type {number} */ hi) => { for (let k = 0; k < 8; k++) { const x = x0 + (x1 - x0) * hash(n * 13 + k * 3); const z = z0 + (z1 - z0) * hash(n * 13 + k * 3 + 1); const y = gy(x, z); if (y >= lo && y <= hi && dry(x, z)) return [x, y, z]; } return null; };

  // ---- the season's static scatter, written once
  if (SEA === 'spring') {
    const nF = lite ? 14 : 30;
    for (let i = 0; i < nF; i++) { const p = spot(i, -24, 12, 5, 14, -0.1, 0.6); if (!p) continue; const c = hex(flowers[i % flowers.length]); put(0, p[0], p[1] + 0.12, p[2], 0.42 + 0.14 * hash(i + 90), c[0], c[1], c[2], KIND.bud); }
    for (const X of [GULL_ROCK, PINNACLE]) { put(0, X.x + 0.35, gy(X.x, X.z) + 0.34, X.z + 0.2, 0.95, 0.95, 0.93, 0.88, KIND.gull); put(0, X.x - 0.45, gy(X.x, X.z) + 0.12, X.z + 0.35, 0.34, 0.9, 0.86, 0.76, KIND.egg); put(0, X.x - 0.2, gy(X.x, X.z) + 0.1, X.z + 0.5, 0.3, 0.9, 0.86, 0.76, KIND.egg); }
  } else if (SEA === 'summer') {
    const nT = lite ? 12 : 26;
    for (let i = 0; i < nT; i++) { const p = spot(i + 40, -26, -8, -3, 2.6, 5.5, 6.5); if (!p) continue; put(0, p[0], p[1] + 0.3, p[2], 0.6 + 0.25 * hash(i + 7), 0.93, 0.82, 0.5, KIND.tuft); }
  } else if (SEA === 'autumn') {
    for (let i = 0; i < (lite ? 4 : 7); i++) { const p = spot(i + 60, 31, 34.2, 26, 42, 0, 0.5); if (p) put(0, p[0], p[1] + 0.32, p[2], 0.7, 0.93, 0.93, 0.92, KIND.gull); }
    put(0, BOAT.x, gy(BOAT.x, BOAT.z) + 1.0, BOAT.z, 0.7, 0.95, 0.95, 0.95, KIND.gull);
    for (const [dx, dz] of [[-0.3, 0.5], [0.5, -0.2]]) put(0, PINNACLE.x + dx, gy(PINNACLE.x, PINNACLE.z) + 0.34, PINNACLE.z + dz, 0.8, 0.93, 0.93, 0.92, KIND.gull);
  } else if (!lite) {
    for (let i = 0; i < 18; i++) { const p = spot(i + 80, -40, -8, -40, 3, 5.5, 6.5); if (p) put(1, p[0], p[1] + 0.15, p[2], 0.55, 0.85, 0.95, 1); }
  }
  sS = nS; sG = nG; st.statics = sS + sG;
  const winter = SEA === 'winter'; // (the hat and scarf are written each frame: they sway)

  /** @param {number} t */
  function frame(t) {
    nS = sS; nG = sG; gw = 0;
    const h = st.hour; const D = dayAt(h);
    // winter: the keeper's hat and scarf on the line; autumn and winter: the cottage window glows warmer toward dusk
    if (winter) { const sw = motion ? 0.07 * Math.sin(t * 1.1) : 0; put(0, LINE.x + sw, LINE.y - 0.1, LINE.hat, 0.7, 0.78, 0.3, 0.22, KIND.hat); put(0, LINE.x + sw, LINE.y - 0.45, LINE.scarf, 0.7, 0.8, 0.22, 0.24, KIND.scarf); }
    const wl = SEA === 'winter' ? 1 : SEA === 'autumn' ? 0.55 : 0;
    if (wl > 0) { const k = (0.35 + 0.65 * D.dusk) * wl; const fl = motion ? 0.94 + 0.06 * Math.sin(t * 3.1) : 1; put(1, WINDOW.x, WINDOW.y, WINDOW.z + 0.3, 3.2 * k * fl, 1, 0.62, 0.26); put(1, WINDOW.x, WINDOW.y, WINDOW.z + 0.2, 1.1 * k * fl, 1, 0.82, 0.5); gw += 0.14 * k; }
    // summer: two kites over the cove, drifting, with bow tails
    if (SEA === 'summer') for (let k = 0; k < (lite ? 1 : 2); k++) {
      const a = motion ? t * (0.05 + 0.012 * k) + k * 2.4 : k * 2.4; const x = 27 + 6 * k + 5 * Math.sin(a); const z = 15 - 7 * k + 4 * Math.cos(a * 1.3); const y = gy(x, z) + 6.2 + 1.4 * k + (motion ? 1.0 * Math.sin(t * 0.7 + k) : 0); // (over the cove's water, near enough and low enough to be in the play camera's view)
      const c = k ? [0.95, 0.4, 0.55] : [0.98, 0.78, 0.25]; put(0, x, y, z, 5.6, c[0], c[1], c[2], KIND.kite);
      for (let j = 1; j <= 5; j++) { const w = motion ? 0.5 * Math.sin(t * 1.6 - j * 0.9 + k) : 0.2 * (j % 2 ? 1 : -1); put(0, x + w, y - 1.7 - j * 0.85, z + 0.25 * w, 0.8, j % 2 ? 0.95 : 0.4, 0.5, j % 2 ? 0.4 : 0.9); }
    }
    // autumn: swells rolling in, pale glints on the sea (still: left out)
    if (SEA === 'autumn' && motion && !lite) for (let i = 0; i < 12; i++) {
      const ph = (t * 0.06 + hash(i + 120)) % 1; const x = 92 - 54 * ph; const z = -60 + 120 * hash(i + 140); const e = sst(ph / 0.15) * sst((1 - ph) / 0.2);
      put(1, x, 0.35, z, 2.4 * e, 0.5, 0.62, 0.72); gw += 0.012 * e;
    }
    // the dolphins, far out in the east sea, on a rare walk at golden hour (a still walk leaves them out)
    let dol = 0;
    if (st.dolphinOn && motion) {
      const gold = dolphins === 'now' ? 1 : goldenAt(h); const u0 = (t - (dolphins === 'now' ? 1 : SX.dolphinAt)) / SX.dolphinLife; const life = sst(u0 / 0.06) * sst((1 - u0) / 0.1);
      dol = gold * life;
      if (dol > 0.02) for (let k = 0; k < 3; k++) {
        const per = 5.6; const tt = (t - k * 1.7 + 100) % per; const u = tt / 2.2; const drift = 4 + 0.75 * (t - (dolphins === 'now' ? 1 : SX.dolphinAt)) + 3 * k; const z = drift + (u > 1 ? 2.2 : u * 2.2) * 2.4; const x = 44 + 2.5 * k;
        if (u >= 0 && u <= 1) { const ar = Math.sin(u * Math.PI); put(0, x, 0.5 + 2.6 * ar, z, 4.6 * dol, 0.3, 0.38, 0.5, KIND.dolphin); }
        const q = u < 0 ? 1 : u; const splash = Math.max(sst(1 - Math.abs(q) / 0.2), sst(1 - Math.abs(q - 1) / 0.2) * 0.8) * (u >= -0.05 && u <= 1.2 ? 1 : 0); if (splash > 0.02) { put(1, x, 0.25, z + (u > 0.5 ? 0.5 : -0.5), 3.2 * splash * dol, 0.85, 0.95, 1); gw += 0.03 * splash * dol; }
        if (k === 0 && !frozen && u > 0.02 && u < 0.5 && st.clicked !== Math.floor((t + 100) / per) && dol > 0.5) { st.clicked = Math.floor((t + 100) / per); if (st.clicked % 2 === 0) { try { if (sound?.click?.()) st.counts.click++; } catch { /* optional */ } } }
      }
    }
    st.dolphins = dol;
    // the regatta: six tiny white sails crossing the far east sea at midday on a rare walk (a still walk leaves it out, at every hour)
    let reg = 0;
    if (st.regattaOn && motion) { const t0 = t - (regatta === 'now' ? 1 : RG.at); reg = (regatta === 'now' ? 1 : middayAt(h)) * regattaLife(t0); reg = drawRegatta({ put, t0, level: reg, motion }); }
    st.regatta = reg;
    // the festival: fairy lights, the wreath, the lamp, the bunting (a still walk keeps it still)
    const gwF = drawFest({ put, fest: FEST, t, motion, lite, dusk: D.dusk });
    // the rainbow after rain: reads the weather's storm level only (a rainy walk is a storm of 0.5 at least)
    const storm = wx?.storm ?? 0; const R = st.rain;
    if (storm > SX.stormOn) R.peak = Math.max(R.peak, storm);
    if (R.peak > SX.stormOn && storm < SX.stormOff && R.since < 0) R.since = 0;
    if (R.since >= 0) { R.since += st.dt; if (R.since > SX.rainIn + SX.rainHold + SX.rainFade) { R.since = -1; R.peak = 0; } }
    const day = band(h, 6.5, 19.5, 0.8); const rb = (rainbow === 'now' ? 1 : rainbowAt(R.since)) * (rainbow === 'now' ? 1 : day); st.rainbow = rb;
    nB = 0; // (the bow: its own normal-blend points, so each band keeps its hue over the sky; the whole arc fades with the material's opacity)
    if (rb > 0.02) {
      const n = lite ? 12 : RAINBOW.per; for (let b = 0; b < RAINBOW.cols.length; b++) for (let i = 0; i < n; i++) {
        const th = ((12 + (156 * i) / (n - 1)) * Math.PI) / 180; const r = RAINBOW.R + (2 - b) * RAINBOW.step; const c = RAINBOW.cols[b]; const e = 0.65 + 0.35 * Math.sin(th); const o = nB++ * 3;
        pos[2][o] = RAINBOW.x; pos[2][o + 1] = RAINBOW.y + r * Math.sin(th); pos[2][o + 2] = RAINBOW.z + r * Math.cos(th); siz[2][nB - 1] = RAINBOW.step * 3.6 * e; col[2][o] = c[0] ** 2.2; col[2][o + 1] = c[1] ** 2.2; col[2][o + 2] = c[2] ** 2.2;
      }
    }
    for (let i = nB; i < NB; i++) siz[2][i] = 0;
    bow.p.material.opacity = RAINBOW.opacity * rb;
    const cp = sound?.caps; if (cp) { cp.raise('surprise', Math.max(dol, rb, reg * 0.8) * 0.45); cp.glow('coast', gw); cp.glow('fest', gwF); }
    const gk = cp ? cp.gk() : 1; for (let i = 0; i < nG * 3; i++) col[1][i] *= gk;
    for (let i = nS; i < NS; i++) siz[0][i] = 0;
    for (let i = nG; i < NG; i++) siz[1][i] = 0;
  }
  // the additive statics' colours were scaled by the glow budget above; keep a clean copy of them so the scale does not compound
  const keepG = new Float32Array(sG * 3); for (let i = 0; i < sG * 3; i++) keepG[i] = col[1][i];

  const tex = dotTex(); const atlas = atlasTex();
  const mk = (/** @type {string} */ name, /** @type {boolean} */ add, /** @type {number} */ a, /** @type {number} */ n, bowMat = false) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos[a], 3)); geo.setAttribute('color', new THREE.BufferAttribute(col[a], 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(siz[a], 1)); if (!add && !bowMat) geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    const m = new THREE.PointsMaterial({ map: add || bowMat ? tex : atlas, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, alphaTest: add || bowMat ? 0.01 : 0.35, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add && !bowMat });
    if (add || bowMat) m.onBeforeCompile = (/** @type {{ vertexShader: string }} */ sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); }; else patchAtlas(m);
    const p = new THREE.Points(geo, m); p.name = name; p.frustumCulled = false; p.renderOrder = 8; Object.assign(p.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene?.add(p); void n; return { p, geo };
  };
  const solid = mk('lighthouse:season-solid', false, 0, NS); const glow = mk('lighthouse:season-glow', true, 1, NG); const bow = mk('lighthouse:season-bow', false, 2, NB, true);

  /** One frame: t is the walk's seconds, dt the frame's. */
  function update(/** @type {number} */ dt, /** @type {number} */ t) {
    if (disposed) return;
    st.dt = Math.max(0, Math.min(dt, 0.25)); st.hour = (Number.isFinite(+hour) ? +hour : 12) + (frozen ? 0 : t / 3600);
    for (let i = 0; i < sG * 3; i++) col[1][i] = keepG[i];
    frame(t);
    for (const g of [solid, glow, bow]) { g.geo.attributes.position.needsUpdate = true; g.geo.attributes.color.needsUpdate = true; g.geo.attributes.aSize.needsUpdate = true; }
    solid.geo.attributes.aKind.needsUpdate = true; solid.p.visible = nS > 0; glow.p.visible = nG > 0; bow.p.visible = nB > 0;
  }
  function dispose() { if (disposed) return; disposed = true; for (const g of [solid, glow, bow]) { scene?.remove(g.p); g.geo.dispose(); g.p.material.dispose(); } tex.dispose?.(); atlas.dispose?.(); }
  return { update, dispose, state: st, solid: solid.p, glow: glow.p, bow: bow.p, frame };
}
