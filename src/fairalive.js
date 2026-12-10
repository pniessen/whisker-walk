// =============================================================================
// THE FAIRGROUND: BEAUTY PASS 3, THE FAIR REACTS AND LIVES. Three small pooled THREE.Points (no mesh, no triangle, no caster, no collider; Points are not meshes
// so rig.js's caster sweep never sees them) and nothing else drawn:
//   * KICKED BITS (normal blending): confetti and popcorn (on the midway and round the plaza) or a puff of dust (elsewhere) fly up from her paws as she runs;
//   * STEAM (additive): a few soft wisps climb from the candyfloss and popcorn stalls (pink sugar, warm butter), brighter at dusk;
//   * A FIREWORK now and then at dusk (additive): a rocket and a burst high over the fair, a pure function of the time of day, so every device sees the same one.
// Reduced motion: nothing is drawn. Lite: fewer. Hash of counters only; no Math.random. Nothing here is solid, a perch, a find or a rule.
// =============================================================================
import * as THREE from 'three'; import { cuesOn, deco, decoHex } from './cues.js';
import { seasonLook } from './world/fairkit.js';
import { createFairPals, syncToBeat, WIND } from './fairpals.js';
import { createFairWx, wxCounts, gustAt } from './fairwx.js';
import { createVistas, vistaCounts } from './fairvista.js';
import { createFairVoice } from './fairvoice.js';
import { createFairFest } from './fairfest.js';

// the balloon's silhouette: [height, radius] of the top and each ring (a round envelope, narrowing to the neck)
const BALLOON = Object.freeze({ rings: Object.freeze([[6.15, 0], [5.85, 0.75], [5.15, 1.2], [4.3, 1.42], [3.45, 1.22], [2.85, 0.85], [2.4, 0.5]]), pal: Object.freeze([0xe8423a, 0x3aa0e0, 0xf6c92e, 0x4cb860]) });
export const ALIVE = Object.freeze({
  bits: 30, steam: 8, spark: 20, step: 0.55, life: 1.0, run: 3.2,
  steamLife: 5, steamHear: 30, fireEvery: 13, fireFrom: 0.8, rise: 0.8, burst: 1.9, fireR: 4.2,
  stalls: Object.freeze([Object.freeze({ x: -5.7, z: 40, rgb: [1, 0.55, 0.75] }), Object.freeze({ x: 5.7, z: 40, rgb: [1, 0.85, 0.5] })]),
  sky: Object.freeze([[-16, 17, -14], [15, 16, -20], [-6, 19, -34], [24, 17, -8], [-26, 18, -30]]),
  // beauty pass 4: rare surprises, each a pure function of the time of day (the same on every device)
  drift: 18, lanterns: 6, bulbs: Object.freeze([[-3.3, 40, 2.14], [-4.2, 34, 2.12], [-3.3, 26, 2.14], [-4.2, 15.5, 2.12], [4.2, 40, 2.12], [3.3, 34.5, 2.14], [3.3, 26.5, 2.14], [3.3, 16.5, 2.14]]), // a bulb on each stall's front
  balloon: Object.freeze({ every: 420, len: 170, odds: 0.4, y: 12, s: 3.4 }),
  cannon: Object.freeze({ every: 300, odds: 0.35, life: 4.5, n: 24 }),
  flock: Object.freeze({ every: 260, odds: 0.4, len: 60 }),
  lucky: Object.freeze({ every: 75, odds: 0.45, len: 40, near: 4.5 }),
  paper: Object.freeze([0xe8403a, 0xf7c93b, 0x3b8de0, 0x4cb860, 0xe86aa8, 0xffffff]),
});
const hash = (/** @type {number} */ n, /** @type {number} */ s) => { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(s | 0, 0x85ebca6b)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// whether a spot is on the midway or round the plaza (where the fair's confetti and popcorn lie)
export const littered = (/** @type {number} */ x, /** @type {number} */ z) => (Math.abs(x) < 8 && z > 8) || Math.hypot(x, z) < 14;

// Where the firework of cycle `n` goes off (a point in the sky), and how far along `T` is in its cycle.
/** @param {number} T */
export function fireAt(T) {
  const per = ALIVE.fireEvery;
  const n = Math.floor(T / per);
  const k = ALIVE.sky[Math.floor(hash(n, 5) * ALIVE.sky.length) % ALIVE.sky.length];
  return { n, local: T - n * per, x: k[0], y: k[1], z: k[2] };
}

// the hot-air balloon (null when none is up): drifts across the sky behind the big wheel
/** @param {number} T */
export function balloonAt(T) {
  const B = ALIVE.balloon; const n = Math.floor(T / B.every); const local = T - n * B.every;
  if (hash(n, 21) >= B.odds || local >= B.len) return null;
  const u = local / B.len; const s = -80 + 160 * u; // it drifts with the one wind (fairpals WIND), from the west
  return { n, x: s * WIND.x, y: B.y + 1.2 * Math.sin(u * 7), z: -50 + hash(n, 23) * 6 + s * WIND.z };
}
// a burst of confetti cannons from the big wheel: seconds since it went off, or -1
/** @param {number} T */
export function cannonAt(T) {
  const C = ALIVE.cannon; const n = Math.floor(T / C.every); const local = T - n * C.every;
  return hash(n, 31) < C.odds && local < C.life ? local : -1;
}
// a flock of paper lanterns rising at dusk: seconds into it, or -1
export const flockAt = (/** @type {number} */ T) => { const F = ALIVE.flock; const n = Math.floor(T / F.every); const l = T - n * F.every; return hash(n, 41) < F.odds && l < F.len ? l : -1; };
// the lucky bulb: { n, x, y, z, local } while one is up (a bulb on a stall's front that turns gold when she passes)
/** @param {number} T */
export function luckyAt(T) {
  const L = ALIVE.lucky; const n = Math.floor(T / L.every); const local = T - n * L.every;
  if (hash(n, 51) >= L.odds || local >= L.len) return null;
  const b = ALIVE.bulbs[Math.floor(hash(n, 53) * ALIVE.bulbs.length) % ALIVE.bulbs.length];
  return { n, local, x: b[0], y: b[2], z: b[1] };
}

let _dot = /** @type {THREE.DataTexture | null} */ (null); let _soft = /** @type {THREE.DataTexture | null} */ (null);
/** @param {boolean} soft */
function dot(soft) { // the round sprite (soft: beauty pass 7's own, a gentle falloff all the way out, for haze and halos)
  if (soft ? _soft : _dot) return soft ? _soft : _dot;
  const n = 16; const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    const k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = r >= 1 ? 0 : Math.round(255 * (soft ? (1 - r) ** 2 : Math.min(1, (1 - r) * 2.2)));
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (soft) _soft = t; else _dot = t;
  return t;
}
/** @param {number} count @param {number} size @param {boolean} additive @param {string} name @param {boolean} [soft] */
function makePoints(count, size, additive, name, soft = false) {
  const pos = new Float32Array(count * 3).fill(-999);
  const col = new Float32Array(count * 3);
  const siz = new Float32Array(count).fill(1); // beauty pass 6: each point's own size, a multiple of the pool's
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
  const mat = new THREE.PointsMaterial({
    map: dot(soft), alphaTest: additive ? 0.02 : 0.4, size, sizeAttenuation: true, vertexColors: true, transparent: additive, opacity: 1,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive, fog: !additive,
  });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = `attribute float aSize;\n${sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;')}`; };
  mat.customProgramCacheKey = () => 'fair-pts-v1';
  const pts = new THREE.Points(geo, mat);
  pts.name = name; pts.frustumCulled = false;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return { pts, geo, pos, col, siz };
}

// createFairAlive({ scene, reducedMotion, scale }) -> { update(dt, T, catPos, lit, speed), counts, dispose() }
// scale: the quality tier's ambientScale (1, 0.5, 0.25): the pools shrink with it.
export function createFairAlive({ scene = /** @type {THREE.Object3D} */ (/** @type {unknown} */ (undefined)), reducedMotion = false, scale = 1, area = /** @type {{ rides?: { crystalBall?: THREE.Object3D, merryGoRound?: { musicBoxDrum?: THREE.Object3D } }, anchors?: { wheelHub?: { x: number, y: number, z: number } } } | null} */ (null), onEvent = /** @type {any} */ (() => {}), weather = null, ground = /** @type {typeof import('./ground.js').FLAT_GROUND | undefined} */ (undefined), fest: festOpts = {} }) {
  const k = Math.max(0.25, Math.min(1, Number.isFinite(scale) ? scale : 1));
  const nBits = reducedMotion ? 0 : Math.max(4, Math.round(ALIVE.bits * k));
  const nSteam = reducedMotion ? 0 : Math.max(2, Math.round(ALIVE.steam * k));
  const nSpark = reducedMotion || k < 0.5 ? 0 : ALIVE.spark;
  const nDrift = reducedMotion || !seasonLook().drift ? 0 : Math.round(ALIVE.drift * k); // petals, leaves or snow on the air
  const nLant = reducedMotion ? 0 : Math.round(ALIVE.lanterns * k);
  const nPaper = reducedMotion ? 0 : Math.round(ALIVE.cannon.n * k);
  const wc = wxCounts(k, reducedMotion); // beauty pass 6: weather and atmosphere take the last slots of three pools
  const bits = makePoints(Math.max(1, nBits + nDrift + wc.bits), 0.2, false, 'fair:bits');
  const nVista = vistaCounts(k, reducedMotion); // beauty pass 7: the photogenic spots take the very last glow slots
  const glow = makePoints(Math.max(1, nSteam + 2 + nLant + wc.glow), 0.6, true, 'fair:glow');
  const vis = makePoints(Math.max(1, nVista), 0.6, true, 'fair:vista', true); // its own pool (a soft sprite), drawn only while she stands at a spot
  const sky = makePoints(reducedMotion ? 1 : 49, 6.2, false, 'fair:sky'); // the balloon's envelope: a top and six rings of eight gores
  const basket = makePoints(reducedMotion ? 1 : 12, 0.9, false, 'fair:basket'); // its basket and ropes
  const paper = makePoints(Math.max(1, nPaper), 1.1, false, 'fair:paper'); // the cannons' confetti
  const ball = new THREE.Vector3(1e4, 0, 0); const hub = new THREE.Vector3(0, 8, -30);
  if (area?.rides?.crystalBall) { area.rides.crystalBall.updateWorldMatrix(true, false); area.rides.crystalBall.getWorldPosition(ball); }
  if (area?.anchors?.wheelHub) hub.set(area.anchors.wheelHub.x, area.anchors.wheelHub.y + 0.5, area.anchors.wheelHub.z);
  const cue = cuesOn(); const paperHex = ALIVE.paper.map(decoHex); const scrapHex = deco(0xfff0c8, 0xffffff);
  let popped = -1; let luckyHit = -99; let luckyN = -1; let cannonN = -1; let me = /** @type {{ x: number, z: number } | null} */ (null);
  const fire = makePoints(Math.max(1, nSpark + wc.fire), 1.5, true, 'fair:fire'); // far off in the sky, so each spark is a big point
  bits.pts.visible = glow.pts.visible = fire.pts.visible = sky.pts.visible = basket.pts.visible = paper.pts.visible = vis.pts.visible = false;
  if (!reducedMotion) scene.add(bits.pts, glow.pts, fire.pts, sky.pts, basket.pts, paper.pts, vis.pts);
  const kick = Array.from({ length: nBits }, () => ({ age: 99, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1 }));
  let slot = 0; let n = 0; let walked = 0; let last = /** @type {{ x: number, z: number } | null} */ (null);
  const tint = new THREE.Color();
  const calli = new THREE.Vector3(0, 2, 0); // the calliope's pipes, where its sparks rise
  if (area?.rides?.merryGoRound?.musicBoxDrum) { area.rides.merryGoRound.musicBoxDrum.updateWorldMatrix(true, false); area.rides.merryGoRound.musicBoxDrum.getWorldPosition(calli); }
  const wx = reducedMotion ? null : createFairWx({ scene, area, k, onEvent, weather, ground, hub, mgr: { x: 0, z: 0 }, calli, bulbs: ALIVE.bulbs, glow: { pos: glow.pos, col: glow.col, siz: glow.siz, at: nSteam + 2 + nLant }, bits: { pos: bits.pos, col: bits.col, siz: bits.siz, at: nBits + nDrift }, fire: { pos: fire.pos, col: fire.col, siz: fire.siz, at: nSpark, n: wc.fire } });
  const vistas = createVistas({ scene, glow: { pos: vis.pos, col: vis.col, siz: vis.siz, at: 0 }, pts: vis.pts, geo: vis.geo, k, reducedMotion, ground, onEvent });
  const puff = (/** @type {number} */ x, /** @type {number} */ z, n = 16, big = 1) => { for (let i = 0; i < n; i++) spawn(x, z, big > 1 ? 12 : 9, 0, big); };
  const pals = createFairPals({ scene, reducedMotion, scale: k, makePoints, hub: area?.anchors?.wheelHub ? hub : null, ground, onEvent, puff });
  const fest = festOpts === false ? null : createFairFest({ scene, area, ground, reducedMotion, k, calli, bulbs: ALIVE.bulbs, onEvent, ...festOpts }); // beauty pass 9: festive evenings, the season's goods, pass 8's cues, a calm display (fairfest.js)
  const voice = createFairVoice({ motion: !reducedMotion, k, pals, puff, cue: fest ? (/** @type {string} */ what, /** @type {number} */ x, /** @type {number} */ z) => fest.cue(what, x, z) : null, onEvent }); // beauty pass 8: her call and her landings answered (fairvoice.js)

  let sizeDirty = false;
  /** @param {number} x @param {number} z @param {number} speed @param {number} yaw @param {number} [big] */
  function spawn(x, z, speed, yaw, big = 1) {
    const s = kick[slot]; if (bits.siz[slot] !== big) { bits.siz[slot] = big; sizeDirty = true; } slot = (slot + 1) % kick.length; n++; // (big: her landing's puff is made of larger scraps)
    const paper = littered(x, z);
    const dr = seasonLook().drift; // in spring, autumn and winter the kicked bits are petals, leaves or snow
    if (paper && dr && hash(n, 7) < 0.6) tint.setHex(dr[Math.floor(hash(n, 8) * dr.length) % dr.length]);
    else if (paper) { tint.setHex(hash(n, 9) < 0.3 ? scrapHex : paperHex[Math.floor(hash(n, 8) * paperHex.length) % paperHex.length]); }
    else tint.setRGB(0.68, 0.58, 0.44);
    s.age = 0; s.r = tint.r; s.g = tint.g; s.b = tint.b;
    const out = 0.6 + speed * 0.12;
    // up and out, a little back from her heading
    s.x = x + (hash(n, 1) - 0.5) * 0.3; s.z = z + (hash(n, 2) - 0.5) * 0.3; s.y = 0.1;
    s.vx = (hash(n, 3) - 0.5) * out * 2.2 - Math.sin(yaw) * 0.7 + WIND.x * 0.5; s.vz = (hash(n, 4) - 0.5) * out * 2.2 - Math.cos(yaw) * 0.7 + WIND.z * 0.5; // out to the sides and on ahead of her (she faces -z at yaw 0)
    s.vy = 1.9 + hash(n, 6) * (paper ? 1.8 : 1.0);
  }

  return {
    fest,
    counts: { pals: pals.counts, bits: nBits, steam: nSteam, spark: nSpark, drift: nDrift, lanterns: nLant, paper: nPaper },
    // update(dt, T, catPos {x, z}, lit 0..1 (the fair's lights), speed m/s, yaw)
    update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{ x: number, z: number } | null | undefined} */ catPos, lit = 0, speed = 0, yaw = 0) {
      pals.update(dt, T, catPos, lit, speed);
      voice.update(dt, T, catPos);
      if (reducedMotion) { vistas.update(Math.max(0, Math.min(dt, 0.25)) || 0, T, catPos, yaw, lit, speed); return; } // (only the warm light)
      syncToBeat(T);
      dt = Math.max(0, Math.min(dt, 0.25)) || 0;
      const wxs = wx?.update(dt, T, catPos, lit, 1 - 0.55 * lit);
      if (wxs) lit = wxs.lit; // the walk's weather and the clock may have brought the lamps up
      vistas.update(dt, T, catPos, yaw, lit, speed);
      fest?.update(dt, T, lit, catPos);
      bits.pts.visible = glow.pts.visible = true;
      if (catPos) {
        me = catPos;
        if (last && dt > 0) {
          const d = Math.min(2, Math.hypot(catPos.x - last.x, catPos.z - last.z));
          walked += d;
          const step = speed > ALIVE.run ? ALIVE.step * 0.5 : ALIVE.step;
          if (walked >= step) { walked = 0; if (nBits) spawn(catPos.x, catPos.z, speed, yaw); }
        }
        last = { x: catPos.x, z: catPos.z };
      }
      const dim = 1 - 0.55 * lit; // unlit bits go dusky at dusk
      for (let i = 0; i < nBits; i++) {
        const s = kick[i]; s.age += dt;
        const u = s.age / ALIVE.life;
        if (u >= 1 || s.y < -0.01 && s.age > 0.1) { bits.pos[i * 3 + 1] = -999; continue; }
        s.vy -= 6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        if (s.y < 0.08) { s.y = 0.08; s.vy = 0; s.vx *= 0.4; s.vz *= 0.4; }
        bits.pos[i * 3] = s.x; bits.pos[i * 3 + 1] = s.y; bits.pos[i * 3 + 2] = s.z;
        bits.col[i * 3] = s.r * dim; bits.col[i * 3 + 1] = s.g * dim; bits.col[i * 3 + 2] = s.b * dim;
      }
      // steam: stateless, a pure function of T, near enough to be seen
      for (let i = 0; i < nSteam; i++) {
        const st = ALIVE.stalls[i % ALIVE.stalls.length];
        const near = catPos ? 1 - smooth(ALIVE.steamHear * 0.6, ALIVE.steamHear, Math.hypot(catPos.x - st.x, catPos.z - st.z)) : 0;
        const u = (T / ALIVE.steamLife + i / nSteam + hash(i, 3)) % 1;
        const f = Math.sin(Math.PI * u) * near * (0.55 + 0.4 * lit);
        const o = i * 3;
        glow.pos[o] = st.x + Math.sin(T * 0.7 + i * 2.1) * 0.25 * u + u * 1.1 * WIND.x;
        glow.pos[o + 1] = 1.9 + u * 1.6; glow.pos[o + 2] = st.z + Math.cos(T * 0.5 + i) * 0.2 * u + u * 1.1 * WIND.z;
        glow.col[o] = st.rgb[0] * f; glow.col[o + 1] = st.rgb[1] * f; glow.col[o + 2] = st.rgb[2] * f;
      }
      // a firework: only once the lights are up; a rocket, then a burst that droops and fades
      const fw = fireAt(T);
      const on = lit > 0.85 && nSpark > 0;
      for (let j = 0; j < nSpark; j++) {
        const o = j * 3;
        let f = 0; let x = 0; let y = -999; let z = 0;
        if (on) {
          if (j === 0 && fw.local < ALIVE.rise) { const u = fw.local / ALIVE.rise; x = fw.x; z = fw.z; y = 2 + (fw.y - 2) * (1 - (1 - u) * (1 - u)); f = 0.9; }
          else if (j > 0 && fw.local >= ALIVE.rise && fw.local < ALIVE.rise + ALIVE.burst) {
            const u = (fw.local - ALIVE.rise) / ALIVE.burst;
            const a = (j / (nSpark - 1)) * Math.PI * 2 * 3.1 + hash(fw.n, 2); const el = (hash(j, fw.n) - 0.5) * 2.2; // a ball of sparks
            const r = ALIVE.fireR * (1 - (1 - u) * (1 - u));
            x = fw.x + Math.cos(a) * Math.cos(el) * r; z = fw.z + Math.sin(a) * Math.cos(el) * r; y = fw.y + Math.sin(el) * r - 2.2 * u * u;
            f = (1 - u) * (1 - u) * 1.3;
          }
        }
        fire.pos[o] = x; fire.pos[o + 1] = y; fire.pos[o + 2] = z;
        const hue = hash(fw.n, 4); tint.setHSL(cue && hue > 0.08 && hue < 0.18 ? hue + 0.5 : hue, 0.9, 0.62); // (?cues=1: no gold burst)
        fire.col[o] = tint.r * f; fire.col[o + 1] = tint.g * f; fire.col[o + 2] = tint.b * f;
      }
      // beauty pass 4: the season on the air, a crystal ball's glow, and the rare moments
      const dr = seasonLook().drift;
      for (let i = 0; i < nDrift; i++) {
        const o = (nBits + i) * 3; const c = me ?? { x: 0, z: 0 };
        const fall = 0.5 + 0.4 * hash(i, 61); const ph = (T * fall * 0.12 + hash(i, 62)) % 1;
        const wx = hash(i, 63) * 24 + T * 0.45 * WIND.x * (0.6 + hash(i, 64)); const wz = hash(i, 65) * 24 + Math.sin(T * 0.4 + i) * 1.2 + T * 0.45 * WIND.z;
        bits.pos[o] = c.x + (((wx - c.x) % 24) + 36) % 24 - 12; bits.pos[o + 2] = c.z + (((wz - c.z) % 24) + 36) % 24 - 12;
        bits.pos[o + 1] = 5.5 - ph * 5.3;
        tint.setHex(dr[i % dr.length]);
        bits.col[o] = tint.r * dim; bits.col[o + 1] = tint.g * dim; bits.col[o + 2] = tint.b * dim;
      }
      const gb = nSteam * 3; // the crystal ball's own glow (violet, slow breath), seen from near
      const near = me ? 1 - smooth(8, 26, Math.hypot(me.x - ball.x, me.z - ball.z)) : 0; const fb = near * (0.5 + 0.2 * Math.sin(T * 1.3) + 0.3 * lit);
      glow.pos[gb] = ball.x; glow.pos[gb + 1] = ball.y + 0.05; glow.pos[gb + 2] = ball.z;
      glow.col[gb] = 0.55 * fb; glow.col[gb + 1] = 0.45 * fb; glow.col[gb + 2] = fb;
      const lk = luckyAt(T); // the lucky bulb: a shimmer on one pole's bulbs, gold and a chime when she comes close
      const lb = (nSteam + 1) * 3; let fl = 0;
      if (lk && lit > 0.3) {
        glow.pos[lb] = lk.x; glow.pos[lb + 1] = lk.y; glow.pos[lb + 2] = lk.z;
        if (me && luckyN !== lk.n && Math.hypot(me.x - lk.x, me.z - lk.z) < ALIVE.lucky.near) { luckyN = lk.n; luckyHit = T; onEvent({ type: 'lucky' }); }
        fl = luckyN === lk.n ? 1.3 * Math.max(0.5, 1 - (T - luckyHit) / 8) : 0.25 + 0.15 * Math.sin(T * 5);
        glow.col[lb] = fl; glow.col[lb + 1] = fl * (luckyN === lk.n ? 0.55 : 0.9); glow.col[lb + 2] = fl * (luckyN === lk.n ? 0.06 : 0.6);
      } else { glow.pos[lb + 1] = -999; }
      const fk = flockAt(T); // paper lanterns rise from the plaza at dusk
      for (let i = 0; i < nLant; i++) {
        const o = (nSteam + 2 + i) * 3; const t = fk - i * 4; let f = 0;
        if (fk >= 0 && lit > 0.85 && t > 0) {
          f = Math.min(1, t / 3) * Math.min(1, (ALIVE.flock.len - fk + i * 4) / 6) * (0.85 + 0.15 * Math.sin(T * 3 + i));
          glow.pos[o] = -8 + i * 3.2 + Math.sin(t * 0.3 + i) * 1.5 + t * 0.3 * WIND.x; glow.pos[o + 1] = 2.2 + t * 0.22; glow.pos[o + 2] = 8 + hash(i, 71) * 8 + t * 0.3 * WIND.z;
        } else glow.pos[o + 1] = -999;
        glow.col[o] = 1.3 * f; glow.col[o + 1] = 0.5 * f; glow.col[o + 2] = 0.12 * f;
      }
      // the hot-air balloon, and confetti cannons from the wheel
      const bl = reducedMotion ? null : balloonAt(T);
      sky.pts.visible = basket.pts.visible = !!bl;
      if (bl) { // a round, striped envelope (a top and six rings of eight gores, wider at the shoulder), a basket and its ropes; one colour for the stripes, cream between
        const gu = wxs ? gustAt(T) : 0; const S = ALIVE.balloon.s; const A = BALLOON.pal[bl.n % 4]; const band = BALLOON.pal[(bl.n + 2) % 4]; let p = 0;
        for (let r = 0; r < BALLOON.rings.length; r++) {
          const [ry, rr] = BALLOON.rings[r]; const m = r === 0 ? 1 : 8;
          for (let g = 0; g < m; g++, p++) {
            const a = g * Math.PI / 4; tint.setHex(r === 4 ? band : g % 2 ? 0xfbf1dc : A); tint.multiplyScalar((0.62 + 0.38 * Math.min(1, ry / 5.2)) * dim * (0.9 + 0.1 * Math.cos(a)));
            sky.pos[p * 3] = bl.x + Math.cos(a) * rr * S + (ry - 3.4) * S * 0.07 * gu; sky.pos[p * 3 + 1] = bl.y + (ry - 3.4) * S; sky.pos[p * 3 + 2] = bl.z + Math.sin(a) * rr * S;
            sky.col[p * 3] = tint.r; sky.col[p * 3 + 1] = tint.g; sky.col[p * 3 + 2] = tint.b;
          }
        }
        const nk = bl.y + (2.4 - 3.4) * S; const bt = nk - 2.6 * S / 3; // the neck, and the basket's top
        for (let q = 0; q < 12; q++) {
          const rope = q < 6; const side = (q % 2 ? 1 : -1); const f = rope ? Math.floor(q / 2) / 2 : 0;
          basket.pos[q * 3] = bl.x + (rope ? side * (0.5 - 0.3 * f) * S * 0.55 : ((q - 6) % 3 - 1) * 0.5 * S * 0.32);
          basket.pos[q * 3 + 1] = rope ? nk - f * (nk - bt) : bt - 0.18 * S - (q > 8 ? 0.3 : 0) * S * 0.5; basket.pos[q * 3 + 2] = bl.z;
          if (rope) tint.setHex(0x4a3a2a); else tint.setHex(q > 8 ? 0x8a5a2a : 0xa8743a);
          tint.multiplyScalar(dim); basket.col[q * 3] = tint.r; basket.col[q * 3 + 1] = tint.g; basket.col[q * 3 + 2] = tint.b;
        }
        sky.geo.attributes.position.needsUpdate = sky.geo.attributes.color.needsUpdate = true;
        basket.geo.attributes.position.needsUpdate = basket.geo.attributes.color.needsUpdate = true;
      }
      const cn = cannonAt(T); paper.pts.visible = cn >= 0;
      if (cn >= 0) {
        if (cannonN !== Math.floor(T / ALIVE.cannon.every)) { cannonN = Math.floor(T / ALIVE.cannon.every); if (me) onEvent({ type: 'firework-pop', volume: 0.5 * (1 - smooth(20, 70, Math.hypot(me.x - hub.x, me.z - hub.z))) }); }
        for (let i = 0; i < nPaper; i++) {
          const a = i * 2.4 + hash(i, 81) * 6; const e = (1 - Math.exp(-1.6 * cn)) / 1.6; const o = i * 3; // two cannons, either side of the wheel's boarding, fire up and the paper drifts down
          const h = 1 + hash(i, 82) * 3.5; const y = 0.8 + (9 + hash(i, 83) * 6) * e - 0.8 * cn * cn;
          paper.pos[o] = hub.x + (i % 2 ? 2.2 : -2.2) + Math.cos(a) * h * e + WIND.x * 0.7 * cn; paper.pos[o + 1] = y > 0.15 ? y : -999; paper.pos[o + 2] = hub.z + 4.5 + Math.sin(a) * h * e + WIND.z * 0.7 * cn;
          tint.setHex(ALIVE.paper[i % ALIVE.paper.length]); paper.col[o] = tint.r * dim; paper.col[o + 1] = tint.g * dim; paper.col[o + 2] = tint.b * dim;
        }
        paper.geo.attributes.position.needsUpdate = paper.geo.attributes.color.needsUpdate = true;
      }
      if (sizeDirty) { sizeDirty = false; bits.geo.attributes.aSize.needsUpdate = true; }
      if (wxs) bits.geo.attributes.aSize.needsUpdate = glow.geo.attributes.aSize.needsUpdate = fire.geo.attributes.aSize.needsUpdate = true;
      bits.geo.attributes.position.needsUpdate = bits.geo.attributes.color.needsUpdate = true;
      glow.geo.attributes.position.needsUpdate = glow.geo.attributes.color.needsUpdate = true;
      if (on && fw.local >= ALIVE.rise && popped !== fw.n) { popped = fw.n; if (me) onEvent({ type: 'firework-pop', volume: Math.max(0.15, 0.6 * (1 - smooth(25, 90, Math.hypot(me.x - fw.x, me.z - fw.z)))) }); }
      fire.pts.visible = on || !!wxs && wxs.fin >= 0; fire.geo.attributes.position.needsUpdate = fire.geo.attributes.color.needsUpdate = true;
    },
    dispose() {
      fest?.dispose();
      voice.dispose();
      pals.dispose();
      scene.remove(bits.pts, glow.pts, fire.pts, sky.pts, basket.pts, paper.pts, vis.pts);
      for (const q of [bits, glow, fire, sky, basket, paper, vis]) { q.geo.dispose(); q.pts.material.dispose(); }
    },
  };
}
