// =============================================================================
// THE FAIRGROUND: BEAUTY PASS 9, FESTIVE EVENINGS, THE SEASONS AND PASS 8 MADE READABLE (2026-11-28). No mesh, no triangle, no caster, no collider, no rule: ONE pooled
// Points ('fair:fest', normal blend, so a sprite reads on the pale sawdust), drawn from a small canvas atlas of little shapes, in the fair's lazy live stage.
//   THE DATE (the existing holiday mechanism: holidays.js activeHolidays/nightOf and the Settings choice 'holidayDecor', parity-tested against holidaydecor.js decorSet; no
//     second calendar): Christmas gives red, green, gold and white bulbs on every string and stall (the glow meshes' own vertex colours, recoloured once), wreaths on the stall
//     fronts and cocoa on the lemonade stall's counter, with a little steam; Hanukkah gives blue and white bulbs (no star, no figure, no words); the Winter Lights days
//     keep the warm winter bulbs and the cocoa. The SEASON (fairkit.js seasonLook, the paint the fair was built in) adds: spring flowers by the stalls, summer lemons and
//     glasses on the lemonade stall's counter, autumn pumpkins by the hay bales and on the counters.
//   PASS 8 MADE READABLE: her call's calliope note is a little gold music note that rises from the pipes; the ticket bell is a tiny bell and a ring that opens by the booth.
//   ONE CALM SURPRISE: on some evenings, in the first seconds of the real hour, three soft bursts of sparkles over the fair and one muffled pop (kid-safe: slow fades, no flash).
// Reduced motion: the dressing stands still (flowers, pumpkins, wreaths); no steam, no note, no ring, no display. Lite: fewer sparks and no steam. The bottom (bare) rung
// hides every Points in one place (render/baregate.js). Everything is pooled and sized once; nothing allocates per frame and nothing grows. The clock is T (a test or a
// picture replaces it) and `date` (a function, replaceable); the display is a pure function of T, so every device sees the same one.
// =============================================================================
import * as THREE from 'three'; import { cuesOn, deco, decoHex } from './cues.js';
import { activeHolidays, nightOf } from './holidays.js';
import { fairSeason } from './world/fairkit.js';
import { SPOTS } from './fairpals.js';
import { FLAT_GROUND } from './ground.js';

export const FEST = Object.freeze({
  // the lemonade stall's counter (the east side, facing west), copied from world/fair.js STALLS (test/fair.contract.test.js checks it)
  lemon: Object.freeze({ x: 4.85, z: 26.5, top: 0.9 }),
  counters: Object.freeze([[-4.85, 40], [4.85, 40]]), // the candyfloss and popcorn counters (autumn pumpkins)
  note: Object.freeze({ n: 4, life: 2.1, rise: 1.5, size: 1.0, rim: 5.3, y: 2.2 }), // the notes puff out past the merry-go-round's edge on the side she is on and rise to its canopy (rim: just past MGR.canopyR; y: well under MGR.canopyY, so the whole rise is in the camera's frame; a test checks)
  front: 1.1, // a booth's bell hangs this far out from the booth's middle, over its counter
  bell: Object.freeze({ n: 2, life: 1.0, size: 0.55, ring: 1.5 }),
  steam: Object.freeze({ n: 3, life: 2.6, rise: 0.8 }),
  // the display: on `odds` of the real hours, three bursts in its first 20 seconds, each `life` long
  show: Object.freeze({ odds: 0.3, at: Object.freeze([1.5, 7.5, 13.5]), life: 4, sparks: 14, r: 4.6, sky: Object.freeze([[-13, 17, -26], [12, 18, -32], [-1, 21, -38]]), pop: 0.22, litFrom: 0.85 }),
  palettes: Object.freeze({
    christmas: Object.freeze([0xe83a3a, 0x3ac860, 0xffd75a, 0xfff4e0]),
    hanukkah: Object.freeze([0x6ab0ff, 0xf4f8ff, 0x9ac8ff, 0xffffff]),
  }),
  petals: Object.freeze([0xf8b8d0, 0xfff1a8, 0xffffff, 0xd4b8f0]),
});
const hash = (/** @type {number} */ n, /** @type {number} */ s) => { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(s | 0, 0x85ebca6b)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const K = Object.freeze({ dot: 0, note: 1, ring: 2, bell: 3, pumpkin: 4, lemon: 5, flower: 6, mug: 7, wreath: 8, glass: 9, wisp: 10 });
const CELLS = 11; const PX = 64;

/** Which holidays dress the fair now: { christmas, hanukkah, night } or null (Off). The same answer as holidaydecor.js decorSet (a test holds the two together). */
export function festOf(pick = 'auto', now = new Date(), opts = {}) {
  if (pick === 'off') return null;
  const on = activeHolidays(now, opts);
  if (!on.length) return null;
  let christmas = on.includes('christmas');
  let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  return { christmas, hanukkah, night: hanukkah ? nightOf(now, opts) : 0 };
}
/** The bulb colours a festive date wants, or null (the season's own stay). */
export function festPalette(/** @type {ReturnType<typeof festOf>} */ f) {
  if (!f) return null;
  if (f.christmas && f.hanukkah) return FEST.palettes.christmas.flatMap((c, i) => [c, FEST.palettes.hanukkah[i]]);
  if (f.christmas) return FEST.palettes.christmas;
  if (f.hanukkah) return FEST.palettes.hanukkah;
  return null;
}

/** The display over the fair at time T (seconds; the hour is the local one): { n (the hour), k (which burst), local (seconds into it), x, y, z } or null. A pure function of T. */
export function showAt(/** @type {number} */ T, offset = 0) {
  const S = FEST.show; const t = T + offset; const n = Math.floor(t / 3600); const l = t - n * 3600;
  if (!(hash(n, 201) < S.odds)) return null;
  for (let k = 0; k < S.at.length; k++) {
    const local = l - S.at[k];
    if (local >= 0 && local < S.life) { const s = S.sky[(k + Math.floor(hash(n, 202) * 3)) % S.sky.length]; return { n, k, local, x: s[0], y: s[1], z: s[2] }; }
  }
  return null;
}

const gr = (/** @type {number} */ v) => `rgb(${v},${v},${v})`;
const draw = [
  (/** @type {CanvasRenderingContext2D} */ x) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,0.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); },
  (/** @type {CanvasRenderingContext2D} */ x) => { // a music note: a dark edge, then white
    const shape = () => { x.beginPath(); x.ellipse(24, 49, 11, 8, -0.45, 0, 7); x.rect(31, 10, 5, 40); x.moveTo(35, 10); x.bezierCurveTo(40, 22, 54, 24, 52, 40); x.bezierCurveTo(50, 30, 42, 28, 35, 24); x.closePath(); };
    x.strokeStyle = gr(45); x.lineWidth = 8; x.lineJoin = 'round'; shape(); x.stroke(); x.fillStyle = '#fff'; shape(); x.fill();
  },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.strokeStyle = 'rgba(255,255,255,1)'; x.lineWidth = 6; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.stroke(); },
  (/** @type {CanvasRenderingContext2D} */ x) => { // a little brass bell
    const shape = () => { x.beginPath(); x.moveTo(10, 46); x.bezierCurveTo(14, 44, 14, 14, 32, 12); x.bezierCurveTo(50, 14, 50, 44, 54, 46); x.closePath(); };
    x.strokeStyle = gr(50); x.lineWidth = 8; x.lineJoin = 'round'; shape(); x.stroke(); x.fillStyle = '#fff'; shape(); x.fill(); x.fillStyle = gr(210); x.fillRect(12, 42, 40, 5); x.fillStyle = gr(120); x.beginPath(); x.arc(32, 53, 5, 0, 7); x.fill();
  },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(32, 38, 26, 19, 0, 0, 7); x.fill(); x.strokeStyle = gr(190); x.lineWidth = 3; for (const d of [-13, 0, 13]) { x.beginPath(); x.ellipse(32 + d, 38, Math.abs(d) < 1 ? 7 : 12, 18, 0, 0, 7); x.stroke(); } x.fillStyle = gr(95); x.fillRect(29, 11, 7, 11); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.save(); x.translate(32, 34); x.rotate(-0.35); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 25, 17, 0, 0, 7); x.fill(); x.fillRect(-29, -3, 6, 6); x.fillRect(23, -3, 6, 6); x.fillStyle = gr(175); x.beginPath(); x.ellipse(-4, -12, 8, 4, 0.5, 0, 7); x.fill(); x.restore(); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; x.beginPath(); x.arc(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 12, 0, 7); x.fill(); } x.fillStyle = gr(150); x.beginPath(); x.arc(32, 32, 8, 0, 7); x.fill(); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.fillStyle = '#fff'; x.fillRect(12, 20, 32, 34); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(46, 36, 10, -1.5, 1.5); x.stroke(); x.fillStyle = gr(110); x.fillRect(12, 20, 32, 6); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.strokeStyle = '#fff'; x.lineWidth = 13; x.beginPath(); x.arc(32, 31, 20, 0, 7); x.stroke(); x.fillStyle = gr(105); for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(32 + Math.cos(i * 1.7) * 20, 31 + Math.sin(i * 1.7) * 20, 3.2, 0, 7); x.fill(); } x.fillStyle = gr(150); x.beginPath(); x.moveTo(32, 55); x.lineTo(20, 63); x.lineTo(26, 51); x.lineTo(38, 51); x.lineTo(44, 63); x.closePath(); x.fill(); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(16, 14); x.lineTo(48, 14); x.lineTo(42, 56); x.lineTo(22, 56); x.closePath(); x.fill(); x.fillStyle = gr(205); x.fillRect(19, 24, 26, 4); x.fillStyle = gr(130); x.fillRect(37, 4, 4, 20); },
  (/** @type {CanvasRenderingContext2D} */ x) => { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 60); x.bezierCurveTo(10, 46, 54, 36, 30, 22); x.bezierCurveTo(22, 14, 34, 8, 40, 4); x.stroke(); },
];
let _tex = /** @type {THREE.CanvasTexture | null} */ (null);
function atlas() {
  if (_tex) return _tex;
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas'); c.width = PX * CELLS; c.height = PX;
    const x = c.getContext('2d');
    if (!x?.save) return null;
    for (let k = 0; k < CELLS; k++) { x.save(); x.translate(k * PX, 0); x.beginPath(); x.rect(0, 0, PX, PX); x.clip(); draw[k](x); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace;
    return (_tex = t);
  } catch { return null; }
}

/** Recolours every bulb of the fair's glow meshes (the ones sharing `material`), one palette colour to a bulb. Returns how many bulbs it recoloured. Vertex colours only. */
export function recolorBulbs(/** @type {import('three').Object3D} */ scene, /** @type {import('three').Material} */ material, /** @type {readonly number[] | null} */ palette) {
  if (!scene?.traverse || !material || !palette?.length) return 0;
  const c = new THREE.Color(); let bulbs = 0;
  scene.traverse((/** @type {import('three').Object3D & { isMesh?: boolean, material?: unknown, geometry?: import('three').BufferGeometry }} */ o) => {
    if (!o.isMesh || o.material !== material) return;
    const g = o.geometry; const pos = g?.attributes?.position; const col = g?.attributes?.color; const br = g?.attributes?.fairBulbR;
    if (!pos || !col || !br) return;
    let ax = 0; let ay = 0; let az = 0; let open = false;
    for (let v = 0; v < pos.count; v++) {
      const r = br.getX(v);
      if (!(r > 0)) { open = false; continue; }
      const px = pos.getX(v); const py = pos.getY(v); const pz = pos.getZ(v);
      if (!open || Math.hypot(px - ax, py - ay, pz - az) > 3 * r) { open = true; ax = px; ay = py; az = pz; bulbs++; }
      c.setHex(palette[(bulbs - 1) % palette.length]);
      col.setXYZ(v, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
  return bulbs;
}

// createFairFest({ scene, area, ground, reducedMotion, k, pick, date, calli, bulbs, onEvent, offset }) -> { update(dt, T, lit), cue(kind, x, z), dispose(), counts, state }
export function createFairFest({ scene, area = null, ground = FLAT_GROUND, reducedMotion = false, k = 1, pick = 'auto', date = () => new Date(), calli = null, bulbs = [], onEvent = () => {}, offset = null } = /** @type {any} */ ({})) {
  const lite = k < 0.5;
  const now = date();
  const season = fairSeason();
  const fest = festOf(pick, now);
  const palette = festPalette(fest);
  const cold = !!fest || season === 'winter'; // cocoa and wreaths
  const tz = offset ?? -now.getTimezoneOffset() * 60; // the local hour's start, in seconds from the epoch's
  const S = FEST.show;
  const nSpark = lite ? 8 : S.sparks;
  const base = 16; // the still dressing
  const nNote = reducedMotion ? 0 : FEST.note.n; const nBell = reducedMotion ? 0 : FEST.bell.n * 2; const nSteam = reducedMotion || lite || !cold ? 0 : FEST.steam.n;
  const nShow = reducedMotion ? 0 : nSpark * S.at.length;
  const N = base + nNote + nBell + nSteam + nShow;
  const iNote = base; const iBell = iNote + nNote; const iSteam = iBell + nBell; const iShow = iSteam + nSteam;
  const pos = new Float32Array(N * 3).fill(-999); const col = new Float32Array(N * 3); const siz = new Float32Array(N).fill(1); const kind = new Float32Array(N); const alp = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1)); geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alp, 1));
  const map = atlas();
  const mat = new THREE.PointsMaterial({ map, alphaTest: 0.02, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true, blending: THREE.NormalBlending });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nattribute float aKind;\nattribute float aAlpha;\nvarying float vKind;\nvarying float vAlpha;\nvoid main() {\nvKind = aKind; vAlpha = aAlpha;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vKind;\nvarying float vAlpha;\nvoid main() {').replace('#include <map_particle_fragment>', `vec4 mapTexel = texture2D(map, vec2((gl_PointCoord.x + vKind) / ${CELLS}.0, 1.0 - gl_PointCoord.y)); diffuseColor *= mapTexel; if (vKind > 0.5) diffuseColor.a = smoothstep(0.3, 0.6, diffuseColor.a); diffuseColor.a *= vAlpha;`);
  };
  mat.customProgramCacheKey = () => 'fair-fest-v1';
  const pts = new THREE.Points(geo, mat);
  pts.name = 'fair:fest'; pts.frustumCulled = false; pts.renderOrder = 3;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  const tint = new THREE.Color();
  const put = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ s, /** @type {number} */ kd, a = 1, v = 1) => { const o = i * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; tint.setHex(hex); col[o] = tint.r * v; col[o + 1] = tint.g * v; col[o + 2] = tint.b * v; siz[i] = s; kind[i] = kd; alp[i] = a; };
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);

  // ---- the still dressing, written once ----
  let w = 0;
  const still = (/** @type {number} */ x, /** @type {number} */ yUp, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ s, /** @type {number} */ kd) => { if (w < base && map) put(w++, x, gy(x, z) + yUp, z, hex, s, kd); };
  if (season === 'autumn') {
    SPOTS.bales.forEach((b, i) => { still(b.x + Math.cos(b.yaw) * 1.25, 0.2, b.z - Math.sin(b.yaw) * 1.25, i % 2 ? 0xe8801e : 0xd9531e, 0.7, K.pumpkin); still(b.x - Math.cos(b.yaw) * 1.5, 0.15, b.z + Math.sin(b.yaw) * 1.5, 0xf09a2a, 0.5, K.pumpkin); });
    FEST.counters.forEach((c, i) => still(c[0], 0.9 + 0.16, c[1] + (i ? -0.9 : 0.9), 0xe8801e, 0.5, K.pumpkin));
    still(FEST.lemon.x, FEST.lemon.top + 0.16, FEST.lemon.z + 1.2, 0xd9531e, 0.5, K.pumpkin);
  } else if (season === 'spring') {
    bulbs.slice(0, 8).forEach((/** @type {number[]} */ b, /** @type {number} */ i) => { still(b[0] + (b[0] < 0 ? -0.15 : 0.15), 0.18, b[1] + (i % 2 ? 0.7 : -0.7), FEST.petals[i % 4], 0.55, K.flower); still(b[0] + (b[0] < 0 ? 0.25 : -0.25), 0.14, b[1] + (i % 2 ? -0.5 : 0.5), FEST.petals[(i + 2) % 4], 0.42, K.flower); });
  } else if (season === 'summer') {
    for (let i = 0; i < 4; i++) still(FEST.lemon.x, FEST.lemon.top + 0.1, FEST.lemon.z - 1.2 + i * 0.22, 0xf9d648, 0.3, K.lemon);
    for (let i = 0; i < 3; i++) still(FEST.lemon.x, FEST.lemon.top + 0.13, FEST.lemon.z + 0.55 + i * 0.3, i % 2 ? 0xe8f0f8 : 0xffe48a, 0.36, K.glass);
    still(FEST.lemon.x - 0.2, FEST.lemon.top + 0.12, FEST.lemon.z - 0.5, 0xf9d648, 0.3, K.lemon);
  }
  if (cold && map) { // cocoa on the lemonade stall's counter, and a wreath on each stall front
    for (let i = 0; i < FEST.steam.n; i++) still(FEST.lemon.x, FEST.lemon.top + 0.13, FEST.lemon.z - 0.9 + i * 0.7, [0xd8c4a8, 0xc84a3a, 0x7ab0e8][i % 3], 0.32, K.mug);
    if (fest) bulbs.forEach((/** @type {number[]} */ b) => still(b[0] + (b[0] < 0 ? 0.12 : -0.12), 0.0, b[1], 0x2f7a4a, 0.75, K.wreath));
  }
  // wreaths hang at the bulbs' height, not the ground's: lift them
  if (fest && cold) for (let i = 0; i < w; i++) if (kind[i] === K.wreath) pos[i * 3 + 1] = gy(pos[i * 3], pos[i * 3 + 2]) + 1.72;
  const stills = w;
  const recolored = fest && palette && area?.glow?.material ? recolorBulbs(scene, area.glow.material, palette) : 0;

  pts.visible = stills > 0;
  scene.add(pts);
  const dirty = () => { geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.aSize.needsUpdate = geo.attributes.aAlpha.needsUpdate = geo.attributes.aKind.needsUpdate = true; };
  dirty();

  const /** @type {{ t0: number, x: number, y: number, z: number, c: number }[]} */ noteAt = []; const /** @type {{ t0: number, x: number, y: number, z: number }[]} */ bellAt = []; let ni = 0; let bi = 0;
  for (let i = 0; i < nNote; i++) noteAt.push({ t0: -1e9, x: 0, y: 0, z: 0, c: 0 });
  for (let i = 0; i < FEST.bell.n; i++) bellAt.push({ t0: -1e9, x: 0, y: 0, z: 0 });
  let pendingNote = false; let pendingBell = -1; let bx = 0; let bz = 0; let poppedHour = -1; let busy = true; let lastT = 0;
  const NOTE_HEX = [0xffd75a, 0xff9ac0, 0x9ad0ff, 0xb8f0a0];
  const noteHex = NOTE_HEX.map(decoHex), cue = cuesOn();

  const state = { stills, recolored, season, fest, palette, show: /** @type {ReturnType<typeof showAt> | null} */ (null), counts: { note: 0, bell: 0, pop: 0 } };

  return {
    counts: { stills, recolored, notes: nNote, bells: FEST.bell.n, steam: nSteam, spark: nShow, points: N },
    state,
    /** A cue from pass 8's voice: 'note' (her call's calliope note, at the pipes) or 'bell' (a ticket bell at the booth (x, z)). Pooled; a later cue takes the oldest slot. */
    cue(/** @type {string} */ what, x = 0, z = 0) {
      if (reducedMotion) return;
      if (what === 'note') pendingNote = true; else if (what === 'bell') { pendingBell = 1; bx = x; bz = z; }
    },
    update(/** @type {number} */ dt, /** @type {number} */ T, lit = 0, me = /** @type {{ x: number, z: number } | null} */ (null)) {
      if (reducedMotion || !Number.isFinite(T)) return;
      if (T < lastT - 5) { for (const q of noteAt) q.t0 = -1e9; for (const q of bellAt) q.t0 = -1e9; poppedHour = -1; } // the clock was set back
      lastT = T;
      const NOTE = FEST.note;
      if (pendingNote && me) { pendingNote = false; const q = noteAt[ni++ % nNote]; q.t0 = T; { const dx = me.x - SPOTS.mgr.x; const dz = me.z - SPOTS.mgr.z; const d = Math.hypot(dx, dz) || 1; q.x = SPOTS.mgr.x + dx / d * NOTE.rim; q.z = SPOTS.mgr.z + dz / d * NOTE.rim; q.y = gy(q.x, q.z) + NOTE.y; } q.c = state.counts.note++; }
      if (pendingBell > 0) { pendingBell = -1; const q = bellAt[bi++ % FEST.bell.n]; q.t0 = T; q.x = bx - Math.sign(bx) * FEST.front; q.y = gy(bx, bz) + 1.45; q.z = bz; state.counts.bell++; }
      let live = false;
      const NO = FEST.note; const BE = FEST.bell;
      for (let i = 0; i < nNote; i++) { // her call's note: a gold note that rises and sways, then fades
        const q = noteAt[i]; const a = T - q.t0; const o = iNote + i;
        if (a < 0 || a > NO.life) { if (pos[o * 3 + 1] !== -999) { pos[o * 3 + 1] = -999; alp[o] = 0; busy = true; } continue; }
        const u = a / NO.life; live = true;
        put(o, q.x + Math.sin(u * 5 + i) * 0.28, q.y + NO.rise * (1 - (1 - u) * (1 - u)), q.z, noteHex[(q.c | 0) % 4], NO.size * (0.8 + 0.3 * Math.min(1, u * 6)), K.note, Math.min(1, u * 8) * (1 - u * u));
      }
      for (let i = 0; i < FEST.bell.n; i++) { // the ticket bell: a tiny bell that swings, and a ring that opens round it
        const q = bellAt[i]; const a = T - q.t0; const ob = iBell + i * 2; const orr = ob + 1;
        if (a < 0 || a > BE.life) { if (pos[ob * 3 + 1] !== -999) { pos[ob * 3 + 1] = pos[orr * 3 + 1] = -999; alp[ob] = alp[orr] = 0; busy = true; } continue; }
        const u = a / BE.life; live = true;
        put(ob, q.x + Math.sin(u * 24) * 0.04 * (1 - u), q.y + 0.1 * u, q.z, 0xffd75a, BE.size, K.bell, Math.min(1, u * 10) * (1 - u * u * u));
        put(orr, q.x, q.y + 0.04, q.z, deco(0xfff0c0, 0xffffff), 0.2 + BE.ring * u, K.ring, 0.9 * (1 - u) ** 1.5);
      }
      for (let i = 0; i < nSteam; i++) { // cocoa steam over the counter's mugs
        const u = (T / FEST.steam.life + i / nSteam + hash(i, 5)) % 1; const o = iSteam + i;
        put(o, FEST.lemon.x + Math.sin(T * 0.8 + i * 2) * 0.05 * u, gy(FEST.lemon.x, FEST.lemon.z) + FEST.lemon.top + 0.3 + u * FEST.steam.rise, FEST.lemon.z - 0.9 + i * 0.7, 0xf4f0ea, 0.3, K.wisp, 0.55 * Math.sin(Math.PI * u));
        live = true;
      }
      // the display: a calm one now and then, in the first seconds of the real hour, only once the lights are up
      const sh = lit > S.litFrom && nShow ? showAt(T, tz) : null;
      state.show = sh;
      if (sh && poppedHour !== sh.n && sh.k === 0 && sh.local > 0.3) { poppedHour = sh.n; state.counts.pop++; onEvent({ type: 'firework-pop', volume: S.pop }); }
      for (let b = 0; b < S.at.length; b++) {
        const on = sh && sh.k === b;
        for (let j = 0; j < nSpark; j++) {
          const o = iShow + b * nSpark + j;
          if (!on) { if (pos[o * 3 + 1] !== -999) { pos[o * 3 + 1] = -999; alp[o] = 0; busy = true; } continue; }
          const u = sh.local / S.life; const e = 1 - (1 - Math.min(1, u * 1.6)) ** 2; const a = (j / nSpark) * 6.2832 * 2.3 + hash(sh.n, 3 + b); const el = (hash(j, sh.n + b) - 0.5) * 2.4;
          const rr = S.r * e * (0.75 + 0.25 * hash(j, 7)); const hue = (hash(sh.n, 9 + b) + (j & 1 ? 0.06 : 0)) % 1;
          const fh = festHue(fest, hue); tint.setHSL(cue && fh > 0.08 && fh < 0.18 ? fh + 0.5 : fh, 0.75, 0.72); // (?cues=1: no gold burst)
          const f = (u < 0.15 ? u / 0.15 : 1) * (1 - u) ** 1.6;
          put(o, sh.x + Math.cos(a) * Math.cos(el) * rr, sh.y + Math.sin(el) * rr - 2.4 * u * u, sh.z + Math.sin(a) * Math.cos(el) * rr, tint.getHex(), 1.7 - 0.7 * u, K.dot, f);
          live = true;
        }
      }
      if (live || busy) { dirty(); busy = live; }
      pts.visible = stills > 0 || live;
    },
    dispose() {
      scene.remove(pts); geo.dispose(); mat.dispose();
    },
  };
}
// a burst's hue: Christmas leans red/green/gold, Hanukkah blue and white-silver, otherwise any soft colour
function festHue(/** @type {ReturnType<typeof festOf>} */ f, /** @type {number} */ h) {
  if (f?.hanukkah && !f.christmas) return 0.58 + 0.06 * h;
  if (f?.christmas && !f.hanukkah) return [0.0, 0.33, 0.12, 0.0][Math.floor(h * 4) % 4];
  return h;
}
