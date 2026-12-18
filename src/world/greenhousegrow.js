// =============================================================================
// THE GARDEN GROWS WITH HER (beauty pass 11, 2026-11-28): memory and progress, shown softly. Net zero triangles: no mesh, no caster, no
// light, no collider, no word, no gameplay effect. Two pooled THREE.Points (normal blend, so they read on the pale tiles): one of soft dots
// (buds, vine, sprouts, drip rings, the butterfly) and one of paw prints. Everything is a fixed slot array: nothing is made after start.
//   * BLOOMS: every bed, hibiscus and orchid bench has a few extra buds. How many show grows with her visits (visits / 6, at most all of
//     them); each bud OPENS as she passes within 6 m and stays open the walk.
//   * VINE: a vine on the arch near the court's way in reaches toward her when she is within 14 m, and slowly lets go when she is not.
//   * SEED TRAY: six sprouts on the potting bench's tray come up over about four minutes of the walk (a little ahead on later visits).
//   * PAW PRINTS: soft moist prints on the tiled hall and court floor, at most 48 in a ring, drying and fading over about a minute.
//   * DRIP RINGS: while she carries the watering can, a drop falls every half second and spreads a ring on the floor (at most 4 rings).
//   * THE BUTTERFLY: she keeps count of where she sits (this walk); the bench she lingers at most is the one the butterfly comes to land on,
//     folding and opening its wings, and it flutters up when she comes close.
// Reduced motion: still pictures (blooms open to their level, vine halfway, sprouts at 70%, the butterfly landed, no rings). Lite: fewer.
// No random number and no clock of its own (a hash of a slot; time is summed dt). The bare rung hides the Points (render/baregate.js).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';
import { dotSprite } from './greenhouseweather.js';
import { BLOOMS } from './greenhousevoice.js';

const SALT = GH_STORY_SALT + 110;
const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const clamp01 = (/** @type {number} */ u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const PRINTS = 48; // the most paw prints at once
export const PRINT_LIFE = 60; // s a print takes to dry and fade
export const STEP = 0.55; // m she walks between two prints
export const RINGS = 4; // the most drip rings at once
export const RING_DOTS = 6;
export const VISITS_FULL = 6; // visits at which every bud shows
export const SPROUT_SECS = 240; // s of the walk a tray takes to come up
const BUDS = 28, VINE = 10, SPROUTS = 6;
const PET = [[1, 0.35, 0.55], [1, 0.6, 0.2], [0.75, 0.3, 1], [1, 0.85, 0.3]];
const BUD = [0.45, 0.72, 0.3], LEAF = [0.3, 0.68, 0.28], SPROUT = [0.42, 0.85, 0.25], DRIP = [0.4, 0.68, 0.95], WING = [1, 0.55, 0.15];
export const BENCHES = Object.freeze([
  ...P.ORCHID_BENCHES.map((b) => ({ id: 'orchid' + (b.x < 0 ? 'W' : 'E'), x: b.x, z: b.z, top: b.h + 0.12 })),
  { id: 'sunny', x: P.SUNNY_BENCH.x, z: P.SUNNY_BENCH.z, top: P.SUNNY_BENCH.y + 0.38 },
  { id: 'pond', x: P.POND_BENCH.x, z: P.POND_BENCH.z, top: P.POND_BENCH.y + 0.38 },
  { id: 'court', x: P.COURT_BENCH.x, z: P.COURT_BENCH.z, top: P.COURT_BENCH.y + 0.38 },
  { id: 'potting', x: P.POTTING.x - 1.8, z: P.POTTING.z, top: P.POTTING.h + 0.1 },
].map((b) => Object.freeze(b)));
const VINE_AT = Object.freeze({ x: P.RETURN_ARCH.x, z: P.RETURN_ARCH.z + 1.2 });
export const VINE_NEAR = 14, VINE_LEN = 5, BUD_NEAR = 6, DWELL_NEAR = 3.2, DWELL_MIN = 4;
/** how many of the buds show, by her visits */
export const budsShown = (/** @type {number} */ visits, total = BUDS) => Math.min(total, Math.round(total * (0.4 + 0.6 * clamp01((+visits || 0) / VISITS_FULL))));
/** the floor the prints and rings may fall on: the Palm House's floor plan and the fountain court */
export const onTiles = (/** @type {number} */ x, /** @type {number} */ z) => (x > P.PALM_HOUSE.x0 && x < P.PALM_HOUSE.x1 && z > P.PALM_HOUSE.z0 && z < P.PALM_HOUSE.z1) || (x > P.COURT.x0 && x < P.COURT.x1 && z > P.COURT.z0 && z < P.COURT.z1);

function pawSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  x.fillStyle = '#fff';
  const blob = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fill(); };
  blob(16, 21, 7, 6); blob(7.5, 12.5, 3, 3.8); blob(13, 7.5, 3, 3.8); blob(19.5, 7.5, 3, 3.8); blob(25, 12.5, 3, 3.8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function pointsOf(/** @type {number} */ n, /** @type {THREE.Texture} */ map, /** @type {string} */ key, /** @type {number} */ size) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); };
  mat.customProgramCacheKey = () => key;
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  points.castShadow = false;
  points.visible = false;
  return { pos, col, sz, geo, mat, points };
}

export function createGrow({ scene, reducedMotion = false, lite = false, visits = 0 } = /** @type {any} */ ({})) {
  const NB = lite ? 12 : BUDS, NR = lite ? 1 : RINGS, NP = lite ? 24 : PRINTS;
  const nDots = NB + VINE + SPROUTS + NR * RING_DOTS + 1;
  const sprite = dotSprite(), paw = pawSprite();
  const D = pointsOf(nDots, sprite, 'greenhouse-grow-v1', 1);
  const F = pointsOf(NP, paw, 'greenhouse-prints-v1', 1);
  D.points.name = 'greenhouse:grow'; F.points.name = 'greenhouse:prints';
  scene?.add(D.points); scene?.add(F.points);

  // fixed slot data, all from a hash of the slot: no random number
  const bud = Array.from({ length: NB }, (_, i) => {
    const b = BLOOMS[i % BLOOMS.length], a = hash01(i, 1, SALT) * TAU, r = 0.35 + 0.8 * hash01(i, 2, SALT);
    return { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r * 0.6, y: b.y - 0.05 + 0.2 * hash01(i, 3, SALT), c: PET[Math.floor(hash01(i, 4, SALT) * 4)], rank: hash01(i, 5, SALT), open: 0, size: 0.7 + 0.4 * hash01(i, 6, SALT) };
  });
  const shown = budsShown(visits, NB);
  // the buds that show are the lowest-ranked `shown` of them (so the same ones appear first on every visit)
  const order = bud.map((b, i) => i).sort((p, q) => bud[p].rank - bud[q].rank);
  const showAt = new Uint8Array(NB); for (let k = 0; k < shown; k++) showAt[order[k]] = 1;
  const level = clamp01((+visits || 0) / VISITS_FULL);
  const printT = new Float32Array(NP).fill(-1), printX = new Float32Array(NP), printY = new Float32Array(NP), printZ = new Float32Array(NP);
  const ringT = new Float32Array(NR).fill(-9), ringX = new Float32Array(NR), ringY = new Float32Array(NR), ringZ = new Float32Array(NR);
  const dwell = new Float32Array(BENCHES.length);
  const st = { clock: 0, vine: reducedMotion ? 0.5 : 0, printHead: 0, ringHead: 0, side: 1, lastX: NaN, lastZ: NaN, lastY: NaN, nextDrip: 0.3, fav: -1, bf: { mode: 'land', t: 0 }, prints: 0 };
  let disposed = false;

  const set = (/** @type {number} */ j, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ rgb, /** @type {number} */ a, /** @type {number} */ s) => {
    D.pos[j * 3] = x; D.pos[j * 3 + 1] = y; D.pos[j * 3 + 2] = z; D.sz[j] = s;
    D.col[j * 4] = rgb[0] * rgb[0]; D.col[j * 4 + 1] = rgb[1] * rgb[1]; D.col[j * 4 + 2] = rgb[2] * rgb[2]; D.col[j * 4 + 3] = a;
  };
  const hide = (/** @type {number} */ j) => { D.col[j * 4 + 3] = 0; D.sz[j] = 0; };

  return {
    points: D.points, prints: F.points, state: st, bud, dwell,
    get live() { return D.points.visible; },
    get favourite() { return st.fav >= 0 ? BENCHES[st.fav].id : null; },
    get printCount() { let n = 0; for (let i = 0; i < NP; i++) if (printT[i] >= 0 && st.clock - printT[i] < PRINT_LIFE) n++; return n; },
    /** dt; her place { x, y, z }; { held: carrying the can, idle: s still, perched } */
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ c, o = /** @type {{ held?: boolean, idle?: number, perched?: boolean }} */ ({})) {
      if (disposed || !c) return;
      const d = dt > 0 ? dt : 0;
      st.clock += d;
      const clock = st.clock, cx = c.x, cz = c.z, cy = Number.isFinite(c.y) ? c.y : 0;
      let j = 0;

      // ---- buds: open as she passes, stay open
      for (let i = 0; i < NB; i++, j++) {
        const b = bud[i];
        if (!showAt[i]) { hide(j); continue; }
        if (reducedMotion) b.open = 1;
        else if (Math.hypot(b.x - cx, b.z - cz) < BUD_NEAR) b.open = Math.min(1, b.open + d / 1.5);
        const u = sst(b.open);
        set(j, b.x, b.y + 0.15 * u, b.z, [BUD[0] + (b.c[0] - BUD[0]) * u, BUD[1] + (b.c[1] - BUD[1]) * u, BUD[2] + (b.c[2] - BUD[2]) * u], 0.7 + 0.3 * u, b.size * (0.45 + 0.55 * u));
      }

      // ---- the vine on the arch: a chain of leaf dots that bends toward her
      {
        const dx = cx - VINE_AT.x, dz = cz - VINE_AT.z, dist = Math.hypot(dx, dz) || 1;
        if (!reducedMotion) { const want = dist < VINE_NEAR ? 1 - dist / VINE_NEAR : 0; st.vine += (want - st.vine) * Math.min(1, d * (want > st.vine ? 0.9 : 0.15)); }
        const len = VINE_LEN * Math.min(1, st.vine * 1.4) * Math.min(1, dist / VINE_LEN), ux = dx / dist, uz = dz / dist;
        const upto = 3 + Math.round(st.vine * (VINE - 3));
        for (let k = 0; k < VINE; k++, j++) {
          if (k >= upto) { hide(j); continue; }
          const t = k / (VINE - 1), sway = reducedMotion ? 0 : 0.12 * Math.sin(clock * 0.8 + k) * t, tip = k === upto - 1 && st.vine > 0.55;
          set(j, VINE_AT.x + ux * len * t - uz * sway, 2.2 * (1 - t) * (1 - t * 0.4) + 0.25 + 0.5 * t * (1 - t), VINE_AT.z + uz * len * t + ux * sway, tip ? PET[1] : LEAF, 0.97, tip ? 1.6 : 0.95 + 0.15 * Math.sin(k * 2.1)); // pass 12: bigger leaves and a bigger flower at the tip
        }
      }

      // ---- the seed tray: six sprouts coming up over the walk
      for (let k = 0; k < SPROUTS; k++, j++) {
        const g = reducedMotion ? 0.7 : clamp01((clock + SPROUT_SECS * 0.2 * level - 6 * k) / SPROUT_SECS);
        if (g <= 0.02) { hide(j); continue; }
        set(j, P.POTTING.tray.x - 0.34 + 0.136 * k, P.POTTING.h + 0.12 + 0.3 * sst(g), P.POTTING.tray.z + 0.15 * Math.sin(k * 2.7), g > 0.92 ? PET[k % 4] : SPROUT, 1, 0.34 + 0.7 * sst(g)); // pass 12: bigger and brighter, so they read from the play camera
      }

      // ---- paw prints: a ring buffer; one when she has walked STEP, only on the tiles
      if (!Number.isFinite(st.lastX)) { st.lastX = cx; st.lastZ = cz; st.lastY = cy; }
      const moved = Math.hypot(cx - st.lastX, cz - st.lastZ);
      if (moved >= STEP) {
        if (Math.abs(cy - st.lastY) < 0.25 && onTiles(cx, cz)) {
          const hx = (cx - st.lastX) / moved, hz = (cz - st.lastZ) / moved; st.side = -st.side;
          const i = st.printHead; st.printHead = (st.printHead + 1) % NP;
          printT[i] = clock; printX[i] = cx - hz * 0.11 * st.side; printZ[i] = cz + hx * 0.11 * st.side; printY[i] = cy + 0.04; st.prints++;
        }
        st.lastX = cx; st.lastZ = cz; st.lastY = cy;
      }
      let prints = false;
      for (let i = 0; i < NP; i++) {
        const age = clock - printT[i], u = age / PRINT_LIFE;
        if (printT[i] < 0 || u >= 1) { F.col[i * 4 + 3] = 0; F.sz[i] = 0; continue; }
        const a = 0.85 * Math.min(1, age / 0.12) * (1 - sst(u)) * (1 - 0.5 * u);
        F.pos[i * 3] = printX[i]; F.pos[i * 3 + 1] = printY[i]; F.pos[i * 3 + 2] = printZ[i]; F.sz[i] = 0.6 * (1 - 0.25 * u);
        const dry = 0.05 + 0.5 * u; // wet blue-grey drying to a pale grey
        F.col[i * 4] = (0.14 + dry) ** 2; F.col[i * 4 + 1] = (0.2 + dry) ** 2; F.col[i * 4 + 2] = (0.3 + dry * 0.9) ** 2; F.col[i * 4 + 3] = a;
        prints = true;
      }
      F.points.visible = prints;
      if (prints) for (const n of ['position', 'color', 'aSize']) F.geo.attributes[n].needsUpdate = true;

      // ---- drip rings: while she carries the can, a drop falls now and then and a ring spreads on the floor
      if (o.held && !reducedMotion && NR > 0 && onTiles(cx, cz) && clock >= st.nextDrip) {
        st.nextDrip = clock + 0.5;
        const i = st.ringHead; st.ringHead = (st.ringHead + 1) % NR;
        ringT[i] = clock; ringX[i] = cx + 0.3 * Math.sin(clock * 7); ringZ[i] = cz + 0.3 * Math.cos(clock * 5); ringY[i] = cy + 0.05;
      }
      for (let i = 0; i < NR; i++) {
        const u = (clock - ringT[i]) / 1.4, live = u >= 0 && u < 1;
        for (let k = 0; k < RING_DOTS; k++, j++) {
          if (!live) { hide(j); continue; }
          const a = (k / RING_DOTS) * TAU + i, r = 0.08 + 0.5 * sst(u);
          set(j, ringX[i] + Math.cos(a) * r, ringY[i], ringZ[i] + Math.sin(a) * r, DRIP, 0.8 * (1 - u), 0.2);
        }
      }

      // ---- the favourite bench and its butterfly
      {
        const idle = +(o.idle ?? 0) || 0;
        if (idle > 1 && !o.perched) for (let k = 0; k < BENCHES.length; k++) if (Math.hypot(BENCHES[k].x - cx, BENCHES[k].z - cz) < DWELL_NEAR) dwell[k] += d;
        let best = st.fav, bv = st.fav >= 0 ? dwell[st.fav] * 1.25 : DWELL_MIN;
        for (let k = 0; k < BENCHES.length; k++) if (dwell[k] > bv) { best = k; bv = dwell[k]; }
        st.fav = best;
        if (best < 0) hide(j); else {
          const b = BENCHES[best], bf = st.bf, away = Math.hypot(b.x - cx, b.z - cz);
          if (bf.mode === 'land' && away < 1.8 && !reducedMotion) { bf.mode = 'fly'; bf.t = 0; }
          else if (bf.mode === 'fly') { bf.t += d; if (bf.t > 4 && away > 3.2) { bf.mode = 'land'; bf.t = 0; } }
          let x = b.x, y = b.top, z = b.z, s;
          if (bf.mode === 'land') { const w = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(clock * 0.9 + 1) ** 2; s = 0.18 + 0.14 * w; }
          else { const q = bf.t * 2.2; x = b.x + Math.cos(q) * (0.7 + 0.15 * bf.t); z = b.z + Math.sin(q) * (0.7 + 0.15 * bf.t); y = b.top + 0.7 + 0.25 * Math.sin(q * 2.3); s = 0.2 + 0.14 * Math.abs(Math.sin(clock * 14)); }
          set(j, x, y, z, WING, 0.95, s * 1.7);
        }
        j++;
      }
      D.points.visible = true;
      for (const n of ['position', 'color', 'aSize']) D.geo.attributes[n].needsUpdate = true;
    },
    dispose() {
      if (disposed) return; disposed = true;
      scene?.remove(D.points); scene?.remove(F.points);
      D.geo.dispose(); D.mat.dispose(); F.geo.dispose(); F.mat.dispose(); sprite.dispose(); paw.dispose();
    },
  };
}
