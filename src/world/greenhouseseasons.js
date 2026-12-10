// =============================================================================
// THE GREENHOUSE KEEPS THE SEASON, AND SPRINGS SURPRISES (beauty pass 12, 2026-11-28). Lazy: made once a walk by greenhouselife.js. Net zero
// triangles for the frame: ONE small decal mesh of four flat quads (eight triangles, paid for by the rooms' floors becoming one mesh and the
// arch's glow disc losing eight sides), one pooled normal-blend Points, no caster, no light, no collider, no word, no gameplay effect.
//   * THE DATE'S SEASON, as dots (the outside's colours were already the season's): spring seedlings in the kitchen bed that grow over the walk and
//     a slow watering shower (a drop-fall over the bed every 36 s); summer heat shimmer rising off the Palm House's south glass and a bee at the
//     catnip bed; autumn pumpkins by the bed and the court bench, and leaves blown in across the court; winter frost glitter on the glass and a
//     cosy warm glow at the court lamps and the shed window (the glass's own frost is greenhouseglass.js FROST).
//   * THREE STORY PROPS, painted on one CanvasTexture atlas (no text, only little pictures): the gardener's notebook open on the potting bench with
//     pressed leaves in the season's colours; the seed library, a wall of labelled drawers on the shed's west wall; and a mini weather station
//     (a painted post and screen) whose three cups and flag are dots moved by the real wind value the weather layer already makes.
//   * A SURPRISE: when the sprinklers run (the story's sprinkler moment) and the sun is low (afternoon gold, dusk, early morning) a small rainbow
//     rises in the misting spray (some walks, by hash). A parade of five ladybirds walks along a leaf of the west hibiscus.
//   * Reduced motion: still pictures (cups still, flag hanging, drops still, no bee). Lite: fewer dots. The bare rung hides the Points
//     (render/baregate.js); the four quads are flat and stay.
// No random number, no clock of its own (a hash of a slot; time is summed dt), nothing made after start, nothing that grows.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';
import { feastDots, FEAST_COUNT } from './greenhousefeast.js';
import { createGardener, GARDEN_COUNT } from './greenhousegardener.js';
import { createLiving, LIVING_COUNT } from './greenhouseliving.js';


const SALT = GH_STORY_SALT + 120;
const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const clamp01 = (/** @type {number} */ u) => (u < 0 ? 0 : u > 1 ? 1 : u);

// a round sprite with a solid core and a soft rim (so pumpkins, leaves and ladybirds read as things, not blurs)
function coreSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,0.97)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const STATION = Object.freeze({ x: 9.5, z: 24.8, top: 1.78 });
export const SEED_WALL = Object.freeze({ x: P.SHED.door.x - 0.07, z: 17.85, w: 1.1, y0: 0.55, y1: 1.85 });
export const NOTEBOOK = Object.freeze({ x: P.POTTING.x - 0.25, z: P.POTTING.z, y: P.POTTING.h + 0.008, w: 0.5, d: 0.35, yaw: 0.25 });
export const LEAF = Object.freeze({ x0: P.HIBISCUS_SPOTS[0][0] + 0.2, y0: 1.35, z0: P.HIBISCUS_SPOTS[0][1] + 0.2, x1: P.HIBISCUS_SPOTS[0][0] + 1.5, y1: 1.1, z1: P.HIBISCUS_SPOTS[0][1] + 1.0 });
export const SHOWER_EVERY = 36, SHOWER_LEN = 7; // s
export const RAIN_BANDS = 7, RAIN_MIST = 6, ROLL_RAINBOW = 0.6; // a sprinkler-and-low-sun walk shows the rainbow this often, by hash
const SEASON_SLOTS = 24, CUPS = 3, FLAG = 4, LEAF_DOTS = 7, LADY = 5;
const BAND = [[1, 0.25, 0.2], [1, 0.6, 0.15], [1, 0.9, 0.25], [0.3, 0.82, 0.3], [0.25, 0.65, 1], [0.35, 0.35, 0.95], [0.65, 0.3, 0.85]];
const AUTUMN = [[0.86, 0.45, 0.1], [0.8, 0.25, 0.08], [0.9, 0.7, 0.15], [0.6, 0.5, 0.12]];
const PUMPKINS = Object.freeze([[26.3, 9.7], [27.2, 9.4], [30.1, 9.8], [-4.3, 33.4], [-3.7, 31.9]]);

// one atlas: the seed library (left), the notebook (middle), the station (right). Pictures only.
const AW = 512, AH = 256;
const REG = { seeds: [0, 0, 192, 224], book: [200, 0, 160, 112], post: [370, 0, 136, 250] };
function paintAtlas(/** @type {string} */ season) {
  const c = document.createElement('canvas');
  c.width = AW; c.height = AH;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const rect = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ f) => { x.fillStyle = f; x.fillRect(px, py, w, h); };
  const disc = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r, /** @type {string} */ f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  // the seed library: a dark frame, four by five drawers, each with a brass knob and a paper label with a tiny seed picture
  const [sx, sy, sw, sh] = REG.seeds;
  rect(sx, sy, sw, sh, '#5a4028');
  const labels = ['#e07a24', '#58a840', '#f2cf3a', '#c83a4a', '#8a5ac8', '#e8e0c8', '#4a9ad0', '#7a9a30', '#e89aa8', '#c8a050'];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
    const dx = sx + 6 + i * 45, dy = sy + 6 + j * 43;
    rect(dx, dy, 41, 39, ((i + j) & 1) ? '#b08450' : '#a47a48');
    rect(dx + 3, dy + 3, 35, 33, ((i + j) & 1) ? '#c09460' : '#b58a56');
    rect(dx + 7, dy + 6, 27, 16, '#f2ead0');
    const k = labels[(i * 5 + j * 3) % labels.length];
    disc(dx + 20, dy + 14, 5, k);
    if ((i + j) % 3 === 0) rect(dx + 19, dy + 7, 2, 4, '#3f8a38');
    disc(dx + 20, dy + 30, 3, '#d8b24a');
  }
  // the notebook: two cream pages, a spine, ruled lines and three pressed leaves in the season's colours, a red ribbon
  const [bx, by, bw, bh] = REG.book;
  rect(bx, by, bw, bh, '#6a4a30');
  rect(bx + 4, by + 4, 74, bh - 8, '#f4ecd4'); rect(bx + 82, by + 4, 74, bh - 8, '#f1e8cc');
  rect(bx + 78, by + 2, 4, bh - 4, '#4a3220');
  x.fillStyle = '#c9bd9a';
  for (let r = 0; r < 6; r++) { x.fillRect(bx + 10, by + 70 + r * 6, 62, 1); x.fillRect(bx + 88, by + 70 + r * 6, 62, 1); }
  const tones = { spring: ['#7ac858', '#9ad870', '#e8a0b8'], summer: ['#4a9a38', '#68b848', '#f0d040'], autumn: ['#d8741c', '#c8a028', '#a8381c'], winter: ['#6a8a78', '#9ab8b0', '#d8e8f0'] }[/** @type {'spring' | 'summer' | 'autumn' | 'winter'} */ (season)] ?? ['#4a9a38', '#68b848', '#f0d040'];
  const leaf = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rot, /** @type {string} */ f) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = f; x.beginPath(); x.moveTo(0, -17); x.quadraticCurveTo(13, -2, 0, 17); x.quadraticCurveTo(-13, -2, 0, -17); x.fill(); x.fillStyle = 'rgba(60,40,20,0.55)'; x.fillRect(-0.5, -15, 1, 32); x.restore(); };
  leaf(bx + 26, by + 34, -0.4, tones[0]); leaf(bx + 54, by + 32, 0.5, tones[1]); leaf(bx + 112, by + 36, 0.15, tones[2]);
  rect(bx + 140, by + 2, 5, bh - 14, '#c8383a');
  // the weather station: a post, a white louvred screen with a little roof, a rain gauge tube, a base stone
  const [px, py, pw, ph] = REG.post;
  const mid = px + pw / 2;
  rect(mid - 4, py + 22, 8, ph - 22, '#7a5a3a');
  rect(mid - 36, py + 120, 72, 64, '#f2f0e8'); rect(mid - 40, py + 112, 80, 10, '#8a8a90');
  x.fillStyle = '#c9c8c0'; for (let k = 0; k < 6; k++) x.fillRect(mid - 32, py + 128 + k * 9, 64, 2);
  rect(mid + 44, py + 150, 10, 70, '#dcecf4'); rect(mid + 44, py + 196, 10, 24, '#58a8d8'); rect(mid + 42, py + 146, 14, 6, '#8a8a90');
  rect(mid - 20, py + ph - 14, 40, 14, '#8f9288');
  return c;
}

export function createSeasons({ scene, season = 'summer', reducedMotion = false, lite = false, visits = 0, dusk = false, hour = 12, audio = null, ground = null, roll = null, fest = null, force = null, jobFlags = null } = /** @type {any} */ ({})) {
  const atlas = new THREE.CanvasTexture(paintAtlas(season));
  atlas.colorSpace = THREE.SRGBColorSpace;
  const quad = (/** @type {number[]} */ pos, /** @type {number[]} */ uv, /** @type {number[]} */ nor, /** @type {number[]} */ reg, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number[]} */ n) => {
    const [px, py, pw, ph] = reg, u0 = px / AW, u1 = (px + pw) / AW, v1 = 1 - py / AH, v0 = 1 - (py + ph) / AH, k = pos.length / 3;
    for (const [pt, u, v] of /** @type {[number[], number, number][]} */ ([[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]])) { pos.push(pt[0], pt[1], pt[2]); uv.push(u, v); nor.push(n[0], n[1], n[2]); }
    return [k, k + 1, k + 2, k, k + 2, k + 3];
  };
  const dm = (() => {
    const pos = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
    const W = SEED_WALL, N = NOTEBOOK, S = STATION;
    idx.push(...quad(pos, uv, nor, REG.seeds, [W.x, W.y0, W.z - W.w / 2], [W.x, W.y0, W.z + W.w / 2], [W.x, W.y1, W.z + W.w / 2], [W.x, W.y1, W.z - W.w / 2], [-1, 0, 0]));
    const cs = Math.cos(N.yaw), sn = Math.sin(N.yaw), hw = N.w / 2, hd = N.d / 2, at = (/** @type {number} */ lx, /** @type {number} */ lz) => [N.x + lx * cs + lz * sn, N.y, N.z - lx * sn + lz * cs];
    idx.push(...quad(pos, uv, nor, REG.book, at(-hw, hd), at(hw, hd), at(hw, -hd), at(-hw, -hd), [0, 1, 0]));
    const hs = 0.5, ph = 1.85;
    idx.push(...quad(pos, uv, nor, REG.post, [S.x - hs, 0, S.z], [S.x + hs, 0, S.z], [S.x + hs, ph, S.z], [S.x - hs, ph, S.z], [0, 0, 1]));
    idx.push(...quad(pos, uv, nor, REG.post, [S.x, 0, S.z + hs], [S.x, 0, S.z - hs], [S.x, ph, S.z - hs], [S.x, ph, S.z + hs], [1, 0, 0]));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.4, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.name = 'ghDecals';
    Object.assign(m.userData, { noCast: true, noMerge: true, noContactShadow: true });
    m.castShadow = false; m.receiveShadow = false;
    return m;
  })();
  scene?.add(dm);

  const RB = lite ? 14 : 26; // pass 14: a fuller arc
  const gardener = createGardener({ reducedMotion, lite, hour, dusk, visits, season, audio, force, jobFlags });
  const living = createLiving({ reducedMotion, lite, hour, dusk, visits, audio, force, season }); // pass 15: the little living things
  const nS = SEASON_SLOTS, nCup = CUPS, nFlag = FLAG, nLeaf = LEAF_DOTS, nLady = LADY * 2, nRb = RAIN_BANDS * RB + RAIN_MIST;
  const n = nS + nCup + nFlag + nLeaf + nLady + nRb + GARDEN_COUNT + LIVING_COUNT + FEAST_COUNT; // pass 14: the gardener's day; pass 13: the festive slots come last
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  const sprite = coreSprite();
  const mat = new THREE.PointsMaterial({ size: 1, map: sprite, vertexColors: true, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); };
  mat.customProgramCacheKey = () => 'greenhouse-seasons-v1';
  const points = new THREE.Points(geo, mat);
  points.name = 'greenhouse:seasons';
  points.frustumCulled = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  points.castShadow = false;
  points.visible = false;
  scene?.add(points);

  const st = { clock: 0, rainbow: 0, chimed: false, spin: 0, wind: 0, shower: 0, lowSun: 0 };
  // the surprise's roll for this walk and whether the sun is low (pure; hour is the real clock's hour, or the dusk walk)
  const early = hour >= 5.5 && hour < 8.5, evening = hour >= 16 && hour < 21;
  const low = dusk || evening || early || reducedMotion ? 1 : 0; // (reduced motion: the real clock does not change what she sees)
  const rolls = roll === null || roll === undefined ? hash01(visits, 12, SALT) < ROLL_RAINBOW : !!roll; // (pictures and tests may force it)
  // pass 13: how far into the evening it is, for the festive lights (a dusk walk is full evening; reduced motion ignores the clock so a still picture is the same at every hour)
  const eve = dusk ? 1 : reducedMotion ? 0.5 : Math.max(sst((hour - 15.5) / 3), hour < 6 ? 1 : 0);
  let disposed = false;

  const put = (/** @type {number} */ j, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {ArrayLike<number>} */ rgb, /** @type {number} */ a, /** @type {number} */ s) => {
    pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; sz[j] = s;
    col[j * 4] = rgb[0] * rgb[0]; col[j * 4 + 1] = rgb[1] * rgb[1]; col[j * 4 + 2] = rgb[2] * rgb[2]; col[j * 4 + 3] = a;
  };
  const hide = (/** @type {number} */ j) => { col[j * 4 + 3] = 0; sz[j] = 0; };
  const SEED = [0.45, 0.8, 0.3], PINK = [1, 0.6, 0.75], DROP = [0.3, 0.6, 1], SHIM = [1, 0.84, 0.4], BEE = [1, 0.8, 0.12], DARK = [0.18, 0.14, 0.1], PUMP = [0.95, 0.5, 0.1], STEM = [0.3, 0.45, 0.15], FROST = [0.55, 0.8, 1], LAMP = [1, 0.74, 0.34];
  const bedX = P.KITCHEN_BED.x, bedZ = P.KITCHEN_BED.z;

  function seasonDots(/** @type {number} */ clock, /** @type {boolean} */ still, /** @type {number} */ wind) {
    let j = 0;
    const move = still ? 0 : 1;
    if (season === 'spring') {
      for (let i = 0; i < 8; i++, j++) {
        const g = still ? 0.8 : sst((clock + 55 - 5 * i) / 100);
        if (g < 0.03) { hide(j); continue; }
        put(j, bedX - 1.6 + 0.46 * i, 0.4 + 0.2 * g, bedZ + 0.5 * Math.sin(i * 2.3), i % 3 === 2 && g > 0.7 ? PINK : SEED, 0.95, 0.15 + 0.35 * g);
      }
      const ph = ((clock % SHOWER_EVERY) / SHOWER_LEN), on = !still && ph < 1 ? Math.sin(Math.min(1, ph) * Math.PI) : 0;
      st.shower = on;
      for (let i = 0; i < 8; i++, j++) {
        if (!(on > 0.02)) { hide(j); continue; }
        const f = (clock * 1.6 + i * 0.37) % 1;
        put(j, bedX - 1.5 + 0.43 * i + 0.1 * Math.sin(i * 5), 1.6 - 1.2 * f, bedZ + 0.7 * Math.cos(i * 3.1), DROP, 0.95 * on * (1 - f * 0.3), 0.24);
      }
    } else if (season === 'summer') {
      const k = still ? 1 : 0.55 + 0.45 * Math.min(1, (hour >= 10 && hour < 17 ? 1 : 0.5)); // (reduced motion: one still picture at every hour)
      for (let i = 0; i < 12; i++, j++) { // pass 13: more, warmer and bigger, so the heat reads as a golden haze rising off the south glass
        const h = hash01(i, 1, SALT), f = still ? 0.2 + 0.6 * h : (clock * (0.08 + 0.05 * h) + h * 7) % 1;
        put(j, -12 + 24 * hash01(i, 2, SALT) + move * 0.22 * Math.sin(clock * 1.7 + i * 2), 0.7 + 2.6 * f, 0.7 + 0.3 * h, SHIM, 0.5 * k * Math.sin(Math.PI * f), 4);
      }
      if (still) { hide(j); hide(j + 1); } else {
        const a = clock * 1.1, cx = P.CATNIP_BEDS[1].x, cz = P.CATNIP_BEDS[1].z;
        put(j, cx + Math.cos(a) * 0.9 + 0.25 * Math.sin(a * 3.3), 0.75 + 0.18 * Math.sin(a * 2.1), cz + Math.sin(a) * 0.55, BEE, 0.95, 0.2);
        put(j + 1, cx + Math.cos(a - 0.12) * 0.9 + 0.25 * Math.sin(a * 3.3), 0.77 + 0.18 * Math.sin(a * 2.1), cz + Math.sin(a - 0.12) * 0.55, DARK, 0.9, 0.12);
      }
      j += 2;
    } else if (season === 'autumn') {
      for (let i = 0; i < PUMPKINS.length; i++, j += 2) {
        put(j, PUMPKINS[i][0], 0.17, PUMPKINS[i][1], PUMP, 0.97, 0.5 + 0.08 * hash01(i, 3, SALT));
        put(j + 1, PUMPKINS[i][0], 0.36, PUMPKINS[i][1], STEM, 0.97, 0.16);
      }
      for (let i = 0; i < 12; i++, j++) {
        const h = hash01(i, 4, SALT), h2 = hash01(i, 5, SALT), u = still ? h : (clock * (0.04 + 0.03 * h) * (1 + 1.5 * wind) + h) % 1;
        put(j, -9 + 18 * u + (still ? 0 : 0.4 * Math.sin(clock * 1.3 + i * 3)), 0.06 + 2.4 * (1 - u) * (1 - u), 27 + 7 * h2 + (still ? 0 : 0.4 * Math.cos(clock * 1.1 + i)), AUTUMN[i % 4], 0.9 * Math.min(1, u * 8), 0.3);
      }
    } else {
      for (let i = 0; i < 16; i++, j++) { // pass 13: sixteen bigger frost stars (they were ten pin-pricks)
        const tw = still ? 0.85 : 0.35 + 0.65 * Math.max(0, Math.sin(clock * (1.1 + 0.3 * hash01(i, 6, SALT)) + i * 2.1)) ** 2;
        put(j, -12 + 24 * hash01(i, 7, SALT), 0.6 + 2.8 * hash01(i, 8, SALT), 0.35, FROST, 0.98 * tw, 1.6);
      }
      const flick = still ? 1 : 0.9 + 0.1 * Math.sin(clock * 2.3);
      for (const lp of P.COURT_LAMPS) { put(j, lp.x, 2.7, lp.z, LAMP, 0.42 * flick, 4.2); j++; }
      put(j, P.SHED.door.x - 0.3, 1.3, P.SHED.door.z - 1.4, LAMP, 0.42 * flick, 2.2); j++;
    }
    for (; j < nS; j++) hide(j);
  }

  return {
    points, mesh: dm, state: st, season,
    get rainbowShown() { return st.rainbow > 0.02; },
    /** dt; the walk clock t; her place; { wind: the weather layer's wind 0-1, spray: the sprinkler moment is running, rain: 0-1 } */
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ wind?: number, spray?: boolean, rain?: number, canHome?: boolean }} */ o = {}) {
      if (disposed) return;
      const d = dt > 0 ? dt : 0;
      st.clock += d;
      const clock = st.clock, wind = clamp01(+(/** @type {number} */ (o.wind)) || 0), still = reducedMotion;
      st.wind = wind;
      let j = nS;
      seasonDots(clock, still, wind);
      // the weather station: three cups spin with the wind (a breath of their own at rest), the flag lifts and streams with it
      const sx = STATION.x, sz0 = STATION.z, top = STATION.top, spin = still ? 0 : clock * (0.6 + 7 * wind) + 0.6 * wind * clock;
      st.spin = spin;
      for (let i = 0; i < nCup; i++, j++) {
        const a = spin * 1.3 + (i / nCup) * TAU;
        put(j, sx + Math.cos(a) * 0.2, top + 0.03, sz0 + Math.sin(a) * 0.2, i === 0 ? [0.9, 0.2, 0.2] : [0.92, 0.92, 0.9], 0.95, 0.42); // pass 15: the cups read bigger
      }
      const bear = 0.7 + 0.2 * Math.sin(still ? 0 : clock * 0.15), lift = still ? 0.15 : clamp01(0.15 + 0.95 * wind);
      for (let i = 0; i < nFlag; i++, j++) {
        const f = (i + 1) / nFlag, wave = still ? 0 : 0.05 * Math.sin(clock * (3 + 6 * wind) - i * 1.3) * f;
        put(j, sx + Math.cos(bear) * (0.15 + 0.3 * f * (0.4 + 0.6 * lift)) - Math.sin(bear) * wave, top - 0.25 - 0.18 * f * (1 - lift) + 0.08 * f * lift, sz0 + Math.sin(bear) * (0.15 + 0.3 * f * (0.4 + 0.6 * lift)) + Math.cos(bear) * wave, [1, 0.55, 0.15], 0.97, 0.4);
      }
      // the leaf and the ladybird parade
      for (let i = 0; i < nLeaf; i++, j++) {
        const t = i / (nLeaf - 1);
        put(j, LEAF.x0 + (LEAF.x1 - LEAF.x0) * t, LEAF.y0 + (LEAF.y1 - LEAF.y0) * t - 0.06 * Math.sin(t * Math.PI), LEAF.z0 + (LEAF.z1 - LEAF.z0) * t, [0.5, 0.82, 0.32], 0.9, 0.62 * (1 - 0.35 * Math.abs(t - 0.45)));
      }
      for (let i = 0; i < LADY; i++, j += 2) {
        const u = still ? 0.12 + i * 0.17 : (clock * 0.035 + i * 0.17) % 1, e = Math.sin(Math.PI * u) ** 0.5;
        const x = LEAF.x0 + (LEAF.x1 - LEAF.x0) * u, y = LEAF.y0 + (LEAF.y1 - LEAF.y0) * u - 0.06 * Math.sin(u * Math.PI) + 0.07, z = LEAF.z0 + (LEAF.z1 - LEAF.z0) * u;
        put(j, x, y, z, [0.92, 0.12, 0.1], 0.97 * e, 0.36); // pass 15: the ladybirds read bigger
        put(j + 1, x + 0.045, y + 0.015, z + 0.03, DARK, 0.95 * e, 0.16);
      }
      // the rainbow in the sprinklers' mist: only while the sprinkler moment runs, the sun is low, and this walk's roll says so
      const want = o.spray && low && rolls ? 1 : 0;
      st.lowSun = low;
      st.rainbow += (want - st.rainbow) * Math.min(1, d * (want ? 0.5 : 0.7));
      if (want && !st.chimed && st.rainbow > 0.3) { st.chimed = true; try { if (audio && audio.isMuted?.() === false) audio.chime?.(); } catch { /* sound is optional */ } }
      // pass 14: bigger (about nine metres across), denser, brighter bands, a pale mist at its feet and across its middle, so it reads from the play camera
      const cx = 0, cz = 21.4, r0 = 3.3, sp = 0.34, bs = lite ? 1.9 : 2.1;
      for (let b = 0; b < RAIN_BANDS; b++) for (let i = 0; i < RB; i++, j++) {
        if (!(st.rainbow > 0.02)) { hide(j); continue; }
        const a = Math.PI * (0.03 + 0.94 * (i / (RB - 1))), rr = r0 + (3 - b) * sp, ends = Math.sin(a) ** 0.5;
        put(j, cx + Math.cos(a) * rr, 0.2 + Math.sin(a) * rr * 0.95 + (still ? 0 : 0.03 * Math.sin(clock * 1.4 + i)), cz, BAND[b], 0.92 * st.rainbow * ends, bs);
      }
      for (let m = 0; m < RAIN_MIST; m++, j++) {
        if (!(st.rainbow > 0.02)) { hide(j); continue; }
        const a = Math.PI * (m < 2 ? (m ? 0.05 : 0.95) : 0.2 + 0.6 * ((m - 2) / 3)), rr = r0 + 0.3;
        put(j, cx + Math.cos(a) * rr, 0.25 + Math.sin(a) * rr * 0.95, cz + 0.05, [0.95, 0.97, 1], 0.4 * st.rainbow, 6.5);
      }
      j += gardener.dots({ put, hide, j0: j, clock, cat });
      j += living.dots({ put, hide, j0: j, clock, cat, rain: +(/** @type {number} */ (o.rain)) || 0, wind, canHome: o.canHome !== false });
      feastDots({ put, hide, j0: j, fest, clock, still, lite, evening: eve });
      points.visible = true;
      for (const nm of ['position', 'color', 'aSize']) geo.attributes[nm].needsUpdate = true;
      void cat; void ground;
    },
    dispose() {
      if (disposed) return; disposed = true;
      scene?.remove(points); scene?.remove(dm);
      geo.dispose(); mat.dispose(); sprite.dispose(); dm.geometry.dispose(); dm.material.dispose(); atlas.dispose();
    },
  };
}
