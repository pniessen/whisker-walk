// =============================================================================
// THE CRYSTAL CAVE: BEAUTY PASS 11 (2026-11-28), the cave remembers her. NET ZERO triangles, no caster, no light, no collider, no word, no gameplay effect, no progress, no save.
// One pooled NORMAL-blend Points (`crystal:echo`, so it reads on the pale floors; additive dots would wash to white) whose points are all reused, never grown:
//   * PAW DUST: a ring of at most 48 soft prints (24 on the lite rung) drops behind her every 1.1 m she walks. Each glimmers and fades over about 80 s. A print laid where earlier prints
//     still glow counts how often she has walked there: a path she walks again and again turns into a warmer, brighter ribbon of light.
//   * WARM CRYSTALS: a hero crystal she has stood beside keeps a little warmth that cools over about 90 s.
//   * AN ECHO AFTER HER: a few seconds after she walks away from a crystal it hums once, very softly, and glows for a moment (once per crystal per 25 s, never over two louder events).
//   * THE RETURNING WAVE: when she lands from a jump (the bus's pounce:land) a shimmer runs out from where she came down, turns and comes back (3 s, once per 2.5 s).
//   * THE CAVE KNOWS HER: the more of the cave she has walked this walk (a coarse 8 m grid, 88 cells), the more the FAR crystals brighten. It starts again each walk.
// PASS 14 adds slots too (crystalfest.js: festive evenings, her voice and moves answered, a calm aurora) and a sprite atlas (a soft dot, a faceted crystal, a four-point star, an ear: one CanvasTexture, a shape per point; shape 4 is the soft dot again, hardly fogged, for the aurora).
// PASS 13 adds slots too (crystalgrow.js: sprouts that grow where she lingers, and a lullaby with a falling star after a long stillness).
// PASS 12 adds slots to the same Points (crystalseason.js: the date's glow, ceiling glow-worms, noon beams, bats, glass moths, the salamander's blink, drips, a secret constellation).
// Reduced motion: the dust, the warmth and the far glow stay (they only fade slowly); no wave and no pulse; the hum is kept. Lite: smaller pools. Bare rung: nothing is built.
// Draws no random number and reads no clock (time arrives as `t`). Memory is fixed: every array here is made once. Audio is the game's own object and optional-safe.
// =============================================================================
import * as THREE from 'three'; import { cuesOn } from '../cues.js';
import { planBeauty2, ZONE_RGB } from './crystaldecor.js';
import { crystalY, CRYSTAL_BOUNDS } from './crystalplan.js';
import { humNote } from './crystallife.js';
import { floorCalm } from './crystalvoice.js';
import { calm } from './crystalcalm.js';
import { createSeasonLayer } from './crystalseason.js'; // beauty pass 12: the date, small creatures and one secret share this Points
import { createGrowLayer } from './crystalgrow.js'; // beauty pass 13: new crystals sprout where she lingers; a lullaby after a long stillness
import { createFestLayer } from './crystalfest.js'; // beauty pass 14: festive evenings, her voice and moves answered, a calm aurora
import { bus } from '../events.js';

const TAU = Math.PI * 2;
const sstep = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const CE = Object.freeze({
  prints: Object.freeze({ high: 48, low: 32, lite: 24 }), wave: Object.freeze({ high: 12, low: 8, lite: 6 }),
  step: 1.1, life: 80, ribbonR: 1.4, near: 3.5, far: 14, leave: 5, humAfter: 3.5, humGap: 25, cell: 8, cellsFull: 40, waveLife: 3.2, waveGap: 2.5, waveDelay: 0.4, waveR: 6, warmIn: 6, warmOut: 90,
});
const WARM = [1, 0.82, 0.45]; const PALE = [0.72, 0.88, 1];
const GX = Math.ceil((CRYSTAL_BOUNDS.maxX - CRYSTAL_BOUNDS.minX) / CE.cell) + 1; const GZ = Math.ceil((CRYSTAL_BOUNDS.maxZ - CRYSTAL_BOUNDS.minZ) / CE.cell) + 1;
/** The coarse cell of a spot (or -1 outside the bounds). Pure. */
export const cellOf = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor((x - CRYSTAL_BOUNDS.minX) / CE.cell); const j = Math.floor((z - CRYSTAL_BOUNDS.minZ) / CE.cell); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i; };
/** How much of the cave she has walked, 0 to 1. Pure. */
export const knowing = (/** @type {number} */ cells) => Math.min(1, cells / CE.cellsFull);
/** A print's brightness s seconds after it was laid, for how often she has walked there (1 to 3). Pure. */
export const printGlow = (/** @type {number} */ s, /** @type {number} */ often) => (s < 0 || s > CE.life ? 0 : Math.min(1, s / 0.4) * (1 - sstep((s - CE.life * 0.4) / (CE.life * 0.6))) * (0.7 + 0.15 * (Math.min(3, Math.max(1, often)) - 1)));
/** A hum glow s seconds after it: up in 0.4 s, gone by 3.4 s. Pure. */
export const humEnv = (/** @type {number} */ s) => (s < 0 ? 0 : sstep(s / 0.4) * (1 - sstep((s - 0.6) / 2.8)));

/** The sprite atlas (pass 14): one CanvasTexture, four 64 px cells side by side: a soft dot, a faceted crystal, a four-point star, an ear. White on clear: the vertex colour tints it. */
export function spriteAtlas() {
  const cv = globalThis.document?.createElement?.('canvas'); if (!cv) return new THREE.CanvasTexture(null); // (a headless test has no document: an empty atlas)
  cv.width = 256; cv.height = 64; const g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')); g.clearRect(0, 0, 256, 64);
  const dot = g.createRadialGradient(32, 32, 0, 32, 32, 31); [[0, 1], [0.25, 0.66], [0.5, 0.38], [0.75, 0.14], [1, 0]].forEach(([o, a]) => dot.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = dot; g.fillRect(0, 0, 64, 64);
  const poly = (/** @type {number[][]} */ pts, /** @type {number} */ ox, /** @type {number} */ shade) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(ox + x, y) : g.moveTo(ox + x, y))); g.closePath(); g.fillStyle = `rgb(${shade},${shade},${shade})`; g.fill(); };
  poly([[32, 2], [21, 16], [32, 14]], 64, 255); poly([[32, 2], [32, 14], [43, 16]], 64, 214); poly([[21, 16], [32, 14], [32, 62], [18, 58]], 64, 232); poly([[32, 14], [43, 16], [46, 58], [32, 62]], 64, 168); // a pointed prism, lit from the left
  if (cuesOn()) { g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 32, 17, 0, 7); g.fill(); } // ?cues=1: a round bead
  else poly([[32, 3], [37, 27], [61, 32], [37, 37], [32, 61], [27, 37], [3, 32], [27, 27]], 128, 255); // a four-point star
  const glow = g.createRadialGradient(160, 32, 0, 160, 32, 12); glow.addColorStop(0, 'rgba(255,255,255,0.9)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = glow; g.fillRect(148, 20, 24, 24);
  poly([[32, 4], [50, 58], [14, 58]], 192, 255); // an ear
  const tex = new THREE.CanvasTexture(cv); tex.needsUpdate = true; return tex;
}

export function createCrystalEcho(/** @type {{ scene?: THREE.Scene | null, audio?: import('./crystalfest.js').SoundHost,tier?: { rung?: number, name?: string, shadows?: boolean } | null, reducedMotion?: boolean, decor?: { uniforms?: { season?: { value: THREE.Color } } } | null, now?: (() => Date) | null, holidayDecor?: string }} */ { scene, audio = null, tier = null, reducedMotion = false, decor = null, now = null, holidayDecor = 'auto' } = /** @type {any} */ ({})) {
  const rung0 = tier?.rung ?? 0;
  if (rung0 >= 6) return { points: null, state: {}, step() {}, update() {}, at() {}, dispose() {} }; // the bare rung: nothing is built
  const rung = rung0 >= 5 ? 'lite' : tier && (tier.name === 'low' || tier.shadows === false || rung0 >= 3) ? 'low' : 'high';
  const NP = CE.prints[rung]; const NW = CE.wave[rung];
  const sites = planBeauty2('high').hero.map((/** @type {{ x: number, z: number, s: number, hue: keyof typeof ZONE_RGB }} */ h) => ({ x: h.x, z: h.z, top: crystalY(h.x, h.z) + 1.4 + h.s * 1.2, mid: crystalY(h.x, h.z) + 0.7 + h.s * 0.5, rgb: (ZONE_RGB[h.hue] ?? WARM).map((/** @type {number} */ v) => v * 0.5 + 0.5) }));
  const NS = sites.length; const N0 = NP + NW + NS * 2; const ext = createSeasonLayer({ rung, reducedMotion, audio, now }); const fest = createFestLayer({ rung, reducedMotion, audio, now, holidayDecor }); const grow = createGrowLayer({ rung, reducedMotion, audio }); const N1 = N0 + ext.n; const N2 = N1 + grow.n; const N = N2 + fest.n; const SE = decor?.uniforms?.season;
  const GU = scene?.getObjectByName?.('crystal:greats')?.material?.userData?.great?.uDim ?? null; const cam = { x: 0, y: 0, z: 0 }; grow.cam = cam; const _x = { fx: 0, fz: -1, lull: 0 };
  const pr = Array.from({ length: NP }, () => ({ t0: -1, x: 0, z: 0, y: 0, often: 1 })); let head = 0;
  const warm = new Float32Array(NS); const was = new Uint8Array(NS); const pend = new Float32Array(NS).fill(-1); const humAt = new Float32Array(NS).fill(-99); const nextHum = new Float32Array(NS).fill(-99);
  const cells = new Uint8Array(GX * GZ); let seen = 0;
  const st = { landed: false, waveAt: -99, wx: 0, wz: 0, wy: 0, nextWave: -1, lastX: 1e9, lastZ: 1e9, side: 1, know: 0, hums: 0, waves: 0, laid: 0 };
  const c = { x: 0, y: 0, z: 0 };
  const _o = { x: 0, y: -50, z: 0, a: 0, rgb: PALE, s: 1, h: 0 };

  function lay(/** @type {number} */ t) {
    let often = 1; for (const q of pr) if (q.t0 >= 0 && t - q.t0 < CE.life && Math.hypot(q.x - c.x, q.z - c.z) < CE.ribbonR) often++;
    const q = pr[head]; head = (head + 1) % NP; st.side = -st.side; st.laid++;
    q.t0 = t; q.x = c.x + 0.16 * st.side; q.z = c.z; q.y = crystalY(q.x, q.z) + 0.3; q.often = often;
  }
  function step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number } | null | undefined} */ cat, /** @type {{ perched?: boolean } | null | undefined} */ session) {
    if (!cat) return;
    c.x = cat.x; c.z = cat.z; c.y = Number.isFinite(cat.y) ? /** @type {number} */ (cat.y) : crystalY(cat.x, cat.z);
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
    ext.step(dt, t, cat, session); _x.fx = ext.st.fx; _x.fz = ext.st.fz; _x.lull = grow.st.lull; fest.step(dt, t, cat, session, _x); grow.step(dt, t, cat, session, ext.st.fx, ext.st.fz);
    if (st.landed) { st.landed = false; if (t >= st.nextWave && !reducedMotion) { st.nextWave = t + CE.waveGap; st.waveAt = t + CE.waveDelay; st.wx = c.x; st.wz = c.z; st.wy = crystalY(c.x, c.z); st.waves++; } }
  }
  /** Point i at time t: fills out { x, y, z, a, rgb }. Pure but for the shared `out`. */
  function at0(/** @type {number} */ i, /** @type {number} */ t, /** @type {typeof _o} */ out) {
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

  const at = (/** @type {number} */ i, /** @type {number} */ t, /** @type {typeof _o} */ out) => (i < N0 ? at0(i, t, out) : i < N1 ? ext.at(i - N0, t, out) : i < N2 ? grow.at(i - N1, t, out) : fest.at(i - N2, t, out));
  const pos = new Float32Array(N * 3).fill(-999); const col = new Float32Array(N * 4); const sz = new Float32Array(N).fill(1); const shp = new Float32Array(N);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aSz', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('aShape', new THREE.BufferAttribute(shp, 1));
  const atlas = spriteAtlas(); const mat = new THREE.PointsMaterial({ map: atlas, alphaTest: 0.02, size: 1.0, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1, blending: THREE.NormalBlending, depthWrite: false, fog: true });
  mat.customProgramCacheKey = () => 'crystalEchoSh'; // (pass 12: a size for each point, so a ceiling star is bigger and a salamander's eye smaller; pass 14: and a sprite SHAPE, a cell of the atlas)
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float aSz;\nattribute float aShape;\nvarying float vShape;\n${sh.vertexShader}`.replace('gl_PointSize = size;', 'gl_PointSize = size * aSz; vShape = aShape;');
    sh.fragmentShader = `varying float vShape;\n${sh.fragmentShader}`.replace('#include <map_particle_fragment>', 'float sh = floor(vShape + 0.5); diffuseColor *= texture2D(map, vec2((gl_PointCoord.x + (sh > 3.5 ? 0.0 : sh)) * 0.25, 1.0 - gl_PointCoord.y));').replace('#include <fog_fragment>', 'float fogK = smoothstep(fogNear, fogFar, vFogDepth) * (floor(vShape + 0.5) > 3.5 ? 0.12 : 1.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogK);'); // (shape 4 is the soft dot that keeps its colour through the haze: the aurora)
  };
  const points = new THREE.Points(geo, mat);
  points.name = 'crystal:echo'; points.frustumCulled = false; points.visible = false; points.renderOrder = 4; Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  if (scene) scene.add(points);
  const off = [bus.on('pounce:land', () => { st.landed = true; })];
  return {
    points, state: st, ext, fest, grow, step, at, pr, warm, cells,
    land() { st.landed = true; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number } | null | undefined} */ catPos, /** @type {{ position?: { x: number, y: number, z: number } } | null | undefined} */ _camera, /** @type {{ perched?: boolean } | null | undefined} */ session) {
      if (!catPos) return;
      step(dt, t, catPos, session);
      let any = false;
      for (let i = 0; i < N; i++) {
        _o.s = 1; _o.h = 0; at(i, t, _o); sz[i] = _o.s; shp[i] = _o.h; pos[i * 3] = _o.x; pos[i * 3 + 1] = _o.y; pos[i * 3 + 2] = _o.z;
        col[i * 4] = _o.rgb[0]; col[i * 4 + 1] = _o.rgb[1]; col[i * 4 + 2] = _o.rgb[2]; col[i * 4 + 3] = _o.a; if (_o.a > 0.004) any = true;
      }
      points.visible = any; geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.aSz.needsUpdate = true; geo.attributes.aShape.needsUpdate = true;
      if (_camera?.position) { cam.x = _camera.position.x; cam.y = _camera.position.y; cam.z = _camera.position.z; }
      if (GU) GU.value = grow.st.dim; // (the lullaby dims the big pillars through their own uniform: they are lit by their own shader, not the glow-temperature one)
      if (SE) SE.value.set(Math.min(1.5, ext.tint[0] * fest.tint[0]) * grow.st.dim, Math.min(1.5, ext.tint[1] * fest.tint[1]) * grow.st.dim, Math.min(1.5, ext.tint[2] * fest.tint[2]) * grow.st.dim); // (the lullaby dims the crystals through the same glow-temperature uniform)
      if (scene?.fog) { const f = scene.fog.color; const dk = 0.5 + 0.5 * grow.st.dim; f.r = Math.min(1, f.r * dk * (1 + (ext.tint[0] - 1) * 1.3)); f.g = Math.min(1, f.g * dk * (1 + (ext.tint[1] - 1) * 1.3)); f.b = Math.min(1, f.b * dk * (1 + (ext.tint[2] - 1) * 1.3)); } // (the cave's haze takes a little of the season: the colour grade sets it afresh every frame, before this)
    },
    dispose() { ext.dispose(); fest.dispose(); grow.dispose(); if (SE) SE.value.set(1, 1, 1); if (GU) GU.value = 1; for (const o of off) { try { o?.(); } catch { /* gone */ } } scene?.remove(points); geo.dispose(); atlas.dispose(); points.material.dispose(); },
  };
}
