// =============================================================================
// THE CRYSTAL CAVE: BEAUTY PASS 11 (2026-11-28), the cave remembers her. NET ZERO triangles, no caster, no light, no collider, no word, no gameplay effect, no progress, no save.
// One pooled NORMAL-blend Points (`crystal:echo`, so it reads on the pale floors; additive dots would wash to white) whose points are all reused, never grown:
//   * PAW DUST: a ring of at most 48 soft prints (24 on the lite rung) drops behind her every 1.1 m she walks. Each glimmers and fades over about 80 s. A print laid where earlier prints
//     still glow counts how often she has walked there: a path she walks again and again turns into a warmer, brighter ribbon of light.
//   * WARM CRYSTALS: a hero crystal she has stood beside keeps a little warmth that cools over about 90 s.
//   * AN ECHO AFTER HER: a few seconds after she walks away from a crystal it hums once, very softly, and glows for a moment (once per crystal per 25 s, never over two louder events).
//   * THE RETURNING WAVE: when she lands from a jump (the bus's pounce:land) a shimmer runs out from where she came down, turns and comes back (3 s, once per 2.5 s).
//   * THE CAVE KNOWS HER: the more of the cave she has walked this walk (a coarse 8 m grid, 88 cells), the more the FAR crystals brighten. It starts again each walk.
// PASS 13 adds slots too (crystalgrow.js: sprouts that grow where she lingers, and a lullaby with a falling star after a long stillness).
// PASS 12 adds slots to the same Points (crystalseason.js: the date's glow, ceiling glow-worms, noon beams, bats, glass moths, the salamander's blink, drips, a secret constellation).
// Reduced motion: the dust, the warmth and the far glow stay (they only fade slowly); no wave and no pulse; the hum is kept. Lite: smaller pools. Bare rung: nothing is built.
// Draws no random number and reads no clock (time arrives as `t`). Memory is fixed: every array here is made once. Audio is the game's own object and optional-safe.
// =============================================================================
import * as THREE from 'three';
import { dotTexture } from './crystalparts.js';
import { planBeauty2, ZONE_RGB } from './crystaldecor.js';
import { crystalY, CRYSTAL_BOUNDS } from './crystalplan.js';
import { humNote } from './crystallife.js';
import { floorCalm } from './crystalvoice.js';
import { calm } from './crystalcalm.js';
import { createSeasonLayer } from './crystalseason.js'; // beauty pass 12: the date, small creatures and one secret share this Points
import { createGrowLayer } from './crystalgrow.js'; // beauty pass 13: new crystals sprout where she lingers; a lullaby after a long stillness
import { bus } from '../events.js';

const TAU = Math.PI * 2;
const sstep = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const CE = Object.freeze({
  prints: Object.freeze({ high: 48, low: 32, lite: 24 }), wave: Object.freeze({ high: 12, low: 8, lite: 6 }),
  step: 1.1, life: 80, ribbonR: 1.4, near: 3.5, far: 14, leave: 5, humAfter: 3.5, humGap: 25, cell: 8, cellsFull: 40, waveLife: 3.2, waveGap: 2.5, waveDelay: 0.4, waveR: 6, warmIn: 6, warmOut: 90,
});
const WARM = [1, 0.82, 0.45]; const PALE = [0.72, 0.88, 1];
const GX = Math.ceil((CRYSTAL_BOUNDS.maxX - CRYSTAL_BOUNDS.minX) / CE.cell) + 1; const GZ = Math.ceil((CRYSTAL_BOUNDS.maxZ - CRYSTAL_BOUNDS.minZ) / CE.cell) + 1;
/** The coarse cell of a spot (or -1 outside the bounds). Pure. */
export const cellOf = (x, z) => { const i = Math.floor((x - CRYSTAL_BOUNDS.minX) / CE.cell); const j = Math.floor((z - CRYSTAL_BOUNDS.minZ) / CE.cell); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i; };
/** How much of the cave she has walked, 0 to 1. Pure. */
export const knowing = (cells) => Math.min(1, cells / CE.cellsFull);
/** A print's brightness s seconds after it was laid, for how often she has walked there (1 to 3). Pure. */
export const printGlow = (s, often) => (s < 0 || s > CE.life ? 0 : Math.min(1, s / 0.4) * (1 - sstep((s - CE.life * 0.4) / (CE.life * 0.6))) * (0.7 + 0.15 * (Math.min(3, Math.max(1, often)) - 1)));
/** A hum glow s seconds after it: up in 0.4 s, gone by 3.4 s. Pure. */
export const humEnv = (s) => (s < 0 ? 0 : sstep(s / 0.4) * (1 - sstep((s - 0.6) / 2.8)));

export function createCrystalEcho({ scene, audio = null, tier = null, reducedMotion = false, decor = null, now = null } = {}) {
  const rung0 = tier?.rung ?? 0;
  if (rung0 >= 6) return { points: null, state: {}, step() {}, update() {}, at() {}, dispose() {} }; // the bare rung: nothing is built
  const rung = rung0 >= 5 ? 'lite' : tier && (tier.name === 'low' || tier.shadows === false || rung0 >= 3) ? 'low' : 'high';
  const NP = CE.prints[rung]; const NW = CE.wave[rung];
  const sites = planBeauty2('high').hero.map((h) => ({ x: h.x, z: h.z, top: crystalY(h.x, h.z) + 1.4 + h.s * 1.2, mid: crystalY(h.x, h.z) + 0.7 + h.s * 0.5, rgb: (ZONE_RGB[h.hue] ?? WARM).map((v) => v * 0.5 + 0.5) }));
  const NS = sites.length; const N0 = NP + NW + NS * 2; const ext = createSeasonLayer({ rung, reducedMotion, audio, now }); const grow = createGrowLayer({ rung, reducedMotion, audio }); const N1 = N0 + ext.n; const N = N1 + grow.n; const SE = decor?.uniforms?.season;
  const pr = Array.from({ length: NP }, () => ({ t0: -1, x: 0, z: 0, y: 0, often: 1 })); let head = 0;
  const warm = new Float32Array(NS); const was = new Uint8Array(NS); const pend = new Float32Array(NS).fill(-1); const humAt = new Float32Array(NS).fill(-99); const nextHum = new Float32Array(NS).fill(-99);
  const cells = new Uint8Array(GX * GZ); let seen = 0;
  const st = { landed: false, waveAt: -99, wx: 0, wz: 0, wy: 0, nextWave: -1, lastX: 1e9, lastZ: 1e9, side: 1, know: 0, hums: 0, waves: 0, laid: 0 };
  const c = { x: 0, y: 0, z: 0 };
  const _o = { x: 0, y: -50, z: 0, a: 0, rgb: PALE, s: 1 };

  function lay(t) {
    let often = 1; for (const q of pr) if (q.t0 >= 0 && t - q.t0 < CE.life && Math.hypot(q.x - c.x, q.z - c.z) < CE.ribbonR) often++;
    const q = pr[head]; head = (head + 1) % NP; st.side = -st.side; st.laid++;
    q.t0 = t; q.x = c.x + 0.16 * st.side; q.z = c.z; q.y = crystalY(q.x, q.z) + 0.3; q.often = often;
  }
  function step(dt, t, cat, session) {
    if (!cat) return;
    c.x = cat.x; c.z = cat.z; c.y = Number.isFinite(cat.y) ? cat.y : crystalY(cat.x, cat.z);
    const ground = crystalY(c.x, c.z);
    if (c.y - ground < 0.6 && !(session && session.perched) && Math.hypot(c.x - st.lastX, c.z - st.lastZ) >= CE.step) { st.lastX = c.x; st.lastZ = c.z; lay(t); }
    const ci = cellOf(c.x, c.z); if (ci >= 0 && !cells[ci]) { cells[ci] = 1; seen++; st.know = knowing(seen); }
    for (let i = 0; i < NS; i++) {
      const s = sites[i]; const d = Math.hypot(s.x - c.x, s.z - c.z);
      warm[i] = d < CE.near ? Math.min(1, warm[i] + dt / CE.warmIn) : Math.max(0, warm[i] - dt / CE.warmOut);
      if (d < CE.near + 0.5) was[i] = 1;
      else if (was[i] && d > CE.leave) { was[i] = 0; if (t >= nextHum[i]) { pend[i] = t + CE.humAfter; nextHum[i] = t + CE.humGap; } }
      if (pend[i] >= 0 && t >= pend[i]) {
        pend[i] = -1; humAt[i] = t; st.hums++;
        if (calm.allow('song')) { try { humNote(audio, i % 3, 2, 0, { level: 0.2 }); } catch { /* the walk's audio only, and optional */ } }
      }
    }
    ext.step(dt, t, cat, session); grow.step(dt, t, cat, session, ext.st.fx, ext.st.fz);
    if (st.landed) { st.landed = false; if (t >= st.nextWave && !reducedMotion) { st.nextWave = t + CE.waveGap; st.waveAt = t + CE.waveDelay; st.wx = c.x; st.wz = c.z; st.wy = crystalY(c.x, c.z); st.waves++; } }
  }
  /** Point i at time t: fills out { x, y, z, a, rgb }. Pure but for the shared `out`. */
  function at0(i, t, out) {
    out.a = 0; out.y = -50; out.x = c.x; out.z = c.z; out.rgb = PALE;
    if (i < NP) {
      const q = pr[i]; if (q.t0 < 0) return out; const g = printGlow(t - q.t0, q.often); if (g <= 0) return out;
      const sp = 0.8 + 0.2 * Math.sin((t - q.t0) * 2.1 + i * 1.7); // a slow glimmer
      out.x = q.x; out.z = q.z; out.y = q.y; out.rgb = q.often >= 3 ? WARM : q.often === 2 ? [0.9, 0.9, 0.85] : PALE; out.a = g * sp * floorCalm(q.x, q.z) * (reducedMotion ? 0.9 : 1); return out;
    }
    if (i < NP + NW) {
      const k = i - NP; const age = t - st.waveAt; if (age < 0 || age > CE.waveLife) return out;
      const u = age / CE.waveLife; const r = CE.waveR * Math.sin(u * Math.PI); const a = (k / NW) * TAU + 0.3;
      out.x = st.wx + Math.cos(a) * r; out.z = st.wz + Math.sin(a) * r; out.y = crystalY(out.x, out.z) + 0.4; out.rgb = k % 2 ? WARM : PALE; out.a = Math.sin(u * Math.PI) * 0.7 * floorCalm(out.x, out.z); return out;
    }
    const k = i - NP - NW; const s = sites[k >> 1]; const si = k >> 1; const far = Math.hypot(s.x - c.x, s.z - c.z) > CE.far;
    const pulse = reducedMotion ? 0 : humEnv(t - humAt[si]);
    const g = Math.max(warm[si] * 0.6, far ? st.know * 0.5 : 0, pulse * 0.8);
    if (g <= 0.003) return out;
    out.x = s.x; out.z = s.z; out.y = k & 1 ? s.mid : s.top; out.rgb = s.rgb; out.a = g * (k & 1 ? 0.55 : 0.8) * calm.dim('voice'); return out;
  }

  const at = (i, t, out) => (i < N0 ? at0(i, t, out) : i < N1 ? ext.at(i - N0, t, out) : grow.at(i - N1, t, out));
  const pos = new Float32Array(N * 3).fill(-999); const col = new Float32Array(N * 4); const sz = new Float32Array(N).fill(1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aSz', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.PointsMaterial({ map: dotTexture(), alphaTest: 0.02, size: 1.0, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1, blending: THREE.NormalBlending, depthWrite: false, fog: true });
  mat.customProgramCacheKey = () => 'crystalEchoSz'; // (pass 12: a size for each point, so a ceiling star is bigger and a salamander's eye smaller)
  mat.onBeforeCompile = (sh) => { sh.vertexShader = `attribute float aSz;\n${sh.vertexShader}`.replace('gl_PointSize = size;', 'gl_PointSize = size * aSz;'); };
  const points = new THREE.Points(geo, mat);
  points.name = 'crystal:echo'; points.frustumCulled = false; points.visible = false; points.renderOrder = 4; Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  if (scene) scene.add(points);
  const off = [bus.on('pounce:land', () => { st.landed = true; })];
  return {
    points, state: st, ext, grow, step, at, pr, warm, cells,
    land() { st.landed = true; },
    update(dt, t, catPos, _camera, session) {
      if (!catPos) return;
      step(dt, t, catPos, session);
      let any = false;
      for (let i = 0; i < N; i++) {
        _o.s = 1; at(i, t, _o); sz[i] = _o.s; pos[i * 3] = _o.x; pos[i * 3 + 1] = _o.y; pos[i * 3 + 2] = _o.z;
        col[i * 4] = _o.rgb[0]; col[i * 4 + 1] = _o.rgb[1]; col[i * 4 + 2] = _o.rgb[2]; col[i * 4 + 3] = _o.a; if (_o.a > 0.004) any = true;
      }
      points.visible = any; geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.aSz.needsUpdate = true;
      if (SE) SE.value.set(ext.tint[0] * grow.st.dim, ext.tint[1] * grow.st.dim, ext.tint[2] * grow.st.dim); // (the lullaby dims the crystals through the same glow-temperature uniform)
      if (scene?.fog) { const f = scene.fog.color; const dk = 0.5 + 0.5 * grow.st.dim; f.r = Math.min(1, f.r * dk * (1 + (ext.tint[0] - 1) * 1.3)); f.g = Math.min(1, f.g * dk * (1 + (ext.tint[1] - 1) * 1.3)); f.b = Math.min(1, f.b * dk * (1 + (ext.tint[2] - 1) * 1.3)); } // (the cave's haze takes a little of the season: the colour grade sets it afresh every frame, before this)
    },
    dispose() { ext.dispose(); grow.dispose(); if (SE) SE.value.set(1, 1, 1); for (const o of off) { try { o?.(); } catch { /* gone */ } } scene?.remove(points); geo.dispose(); points.material.dispose(); },
  };
}
