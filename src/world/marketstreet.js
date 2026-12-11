// =============================================================================
// THE STREET ARTIST AND THE CHURCH BELLS (Market beauty pass 13). Part of the Market's story stage (marketstagelife.js): no triangle, mesh
// or caster is added. Like passes 11 and 12 it lives in the one pooled Points of marketfest.js (more cells on its sheet, more slots in its
// arrays, the same normal-blend shader); fest hands it its `put`.
//   * A STREET ARTIST kneels on the cobbles with a stick of chalk and draws a picture beside her. It grows each time she comes by this
//     walk: the first visit it is a sun, then a cat's face, then flowers, then all in colour (at most four, and then it is done). Each
//     picture crossfades into the next. A visit is coming within a few metres after having been well away. After dark the artist has gone
//     home and the chalk picture stays.
//   * CHURCH BELLS. Four times in a market day (every HOUR.every walk seconds, by the walk's own seconds: the real clock is not read) a
//     church bell far off tolls once, softly (marketsound.js voice('toll'), obeying the sound caps), and the pigeons by the fountain
//     rise in a spiral, wheel up over the square and fade away while the ground pigeons flutter (marketrhythm.js flutter, through
//     h.onToll). Pigeons come back on their own; nothing is counted.
// Pure in the walk's seconds and hash01 (no random call, no clock read here). Under reduced motion the bell still tolls (a sound) but
// no pigeon rises, the artist keeps still and the chalk picture changes at once. Lite and bare draw none (fest is not made). Made
// once: a few pooled slots reused; nothing is made later.
// =============================================================================
import { hash01 } from './warehouselook.js';
import { PIGEONS_AT } from './marketrhythm.js';
import { oval, limb, soft, head } from './marketpaint.js';

export const SSALT = 733;
const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;

// cells 32 to 38 (row 5 of the sheet, which gains a row in pass 13)
export const SCELLS = Object.freeze({ chalk1: 32, chalk2: 33, chalk3: 34, chalk4: 35, flyA: 36, flyB: 37, artist: 38 });
export const SN = Object.freeze({ chalk: 2, artist: 1, flock: 10 });
export const STREET_COUNT = Object.values(SN).reduce((a, b) => a + b, 0);

export const STREET = Object.freeze({
  pic: Object.freeze({ x: 6.6, z: 3.6 }), size: 2.6, // the chalk picture's middle and its width (m)
  artist: Object.freeze({ x: 8.7, z: 4.2 }), artistSize: 1.2,
  near: 3.6, far: 9, maxVisits: 3, // a visit is within `near` after having been past `far`; the picture has 1 + maxVisits stages
  grow: 3.2, // s the next picture takes to come in
});
export const HOUR = Object.freeze({ every: 75, off: 40, life: 7, spin: 1.7, rise: 7.5 });

// the pictures, painted into the sheet by marketfest.js: helpers { g, at, R, E }. The chalk is drawn flat on the cobbles (squashed to
// about half as tall, the way pass 12's rings are), pale chalk with a dark rim so it reads on pale stones.
export function paintStreet(/** @type {{ g: CanvasRenderingContext2D, at: (i: number, f: () => void) => void, R: (c: string, x: number, y: number, w: number, h: number) => void, E: (c: string, x: number, y: number, rx: number, ry: number) => void }} */ { g, at, R, E }) {
  const chalk = (/** @type {number} */ stage) => () => {
    g.save(); g.translate(16, 16); // painted square: marketflats.js lays it on the cobbles
    const line = (/** @type {string} */ c, /** @type {number} */ w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const two = (/** @type {() => void} */ draw) => { line('rgba(40,30,50,0.8)', 4.4); draw(); line(stage >= 4 ? '#fffaf0' : '#fff0a0', 2.3); draw(); };
    const disc = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const col = stage >= 4;
    two(() => { g.beginPath(); g.rect(-15, -12, 30, 24); g.stroke(); }); // the frame
    // stage 1: a sun with rays (left)
    if (col) disc('#ffd24a', -7.5, -1, 5.6);
    two(() => { g.beginPath(); g.arc(-7.5, -1, 5.6, 0, TAU); g.stroke(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.beginPath(); g.moveTo(-7.5 + Math.cos(a) * 7.6, -1 + Math.sin(a) * 7.6); g.lineTo(-7.5 + Math.cos(a) * 10.4, -1 + Math.sin(a) * 10.4); g.stroke(); } });
    if (stage >= 2) { // a cat's face (right)
      if (col) { disc('#f4a05c', 8, 0, 6.4); g.fillStyle = '#f4a05c'; g.beginPath(); g.moveTo(2.4, -3); g.lineTo(3.4, -10.5); g.lineTo(8.6, -5); g.fill(); g.beginPath(); g.moveTo(13.6, -3); g.lineTo(12.6, -10.5); g.lineTo(7.4, -5); g.fill(); }
      two(() => { g.beginPath(); g.arc(8, 0, 6.4, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(2.6, -3); g.lineTo(3.4, -10.5); g.lineTo(8.6, -5); g.moveTo(13.4, -3); g.lineTo(12.6, -10.5); g.lineTo(7.4, -5); g.stroke(); g.beginPath(); g.moveTo(6.4, 3); g.lineTo(9.6, 3); g.stroke(); });
      disc('#2a2030', 5.6, -1, 1.1); disc('#2a2030', 10.4, -1, 1.1);
    }
    if (stage >= 3) { // flowers along the bottom
      for (const [x, c] of /** @type {[number, string][]} */ ([[-12, '#ff8eb8'], [-3, '#8ec4ff'], [3, '#ffb060']])) {
        two(() => { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 5.6); g.stroke(); });
        for (let k = 0; k < 5; k++) { const a = k * TAU / 5; disc(col ? c : '#fff0a0', x + Math.cos(a) * 2.5, 3 + Math.sin(a) * 2.5, 1.9); }
        disc(col ? '#ffe070' : 'rgba(40,30,50,0.8)', x, 3, 1.5);
      }
    }
    g.restore();
  };
  at(SCELLS.chalk1, chalk(1)); at(SCELLS.chalk2, chalk(2)); at(SCELLS.chalk3, chalk(3)); at(SCELLS.chalk4, chalk(4));
  // a pigeon with its wings up, and with them down, seen from the side, feet at the bottom
  const fly = (/** @type {boolean} */ up) => () => {
    E('#7d838c', 15, 18, 8, 5); E('#aab0b8', 14, 17, 6, 3); E('#6d7a98', 22, 14, 3.4, 3); R('#e8c080', 25, 14.4, 3, 1.2); E('#241c14', 23, 13.2, 0.8, 0.8);
    g.fillStyle = '#5f656d';
    if (up) { g.beginPath(); g.moveTo(8, 16); g.lineTo(2, 3); g.lineTo(17, 12); g.fill(); g.beginPath(); g.moveTo(13, 14); g.lineTo(11, 1); g.lineTo(22, 12); g.fill(); } else { g.beginPath(); g.moveTo(8, 17); g.lineTo(1, 26); g.lineTo(17, 21); g.fill(); g.beginPath(); g.moveTo(13, 18); g.lineTo(9, 29); g.lineTo(22, 21); g.fill(); }
    g.fillStyle = '#aab0b8'; g.beginPath(); g.moveTo(8, 17); g.lineTo(1, 20); g.lineTo(2, 22); g.fill();
  };
  at(SCELLS.flyA, fly(true)); at(SCELLS.flyB, fly(false));
  // the artist kneeling, seen from the side, a stick of chalk in the hand, feet at the bottom
  at(SCELLS.artist, () => {
    oval(g, 'rgba(30,22,18,0.28)', 15, 30, 12, 1.8);
    limb(g, '#4a4a5c', 4.4, [13, 23, 19, 27.5, 9, 28]); oval(g, '#2a2420', 7.5, 28.4, 3, 1.7); // the kneeling leg
    soft(g, '#6a8a4a', 8.5, 12, 12, 13, 4.5); soft(g, '#8aaa6a', 9.5, 12.5, 8, 4, 2); // the green smock
    head(g, 16, 7.4, '#3a2418'); soft(g, '#c8503a', 10.4, 1.4, 11.2, 3.2, 1.6); // a red beret
    limb(g, '#6a8a4a', 3.2, [18, 15, 22, 20, 27, 23]); oval(g, '#ecbc94', 27.4, 23.4, 1.7, 1.7); limb(g, '#fff6f0', 1.8, [28, 24.5, 30, 26.5]);
  });
}

/** @typedef {{ x: number, z: number }} Cat */ /** @typedef {{ voice?: (name: string, d: number) => void, [k: string]: unknown }} Sound */
/** @typedef {{ put: (j: number, x: number, y: number, z: number, s: number, c: number, a: number, f?: number) => void, alpha: Float32Array, tintOf: (j: number, c: number[]) => void, I: Record<string, number>, gy: number, reduced?: boolean, night?: boolean, force?: string | null, onToll?: () => void }} StreetHost */
// createStreet(h) -> { update, state }; h = { put, alpha, tintOf, I (first slot of each group), gy, reduced, night, force, onToll }
export function createStreet(/** @type {StreetHost} */ h) {
  const { put, alpha, tintOf, I, gy } = h;
  const reduced = !!h.reduced;
  const night = !!h.night;
  const force = h.force ?? null; // a picture's choice: 'chalk' shows the whole picture, 'bells' tolls the bell once a few seconds in
  const WHITE = [1, 1, 1];
  const state = { visits: force === 'chalk' ? STREET.maxVisits : 0, stage: 1, grow: 1, away: true, tolls: 0, hour: /** @type {number | null} */ (null), flock: 0, flockT: -1, artist: 0, ringed: false };
  state.stage = 1 + state.visits;
  for (let q = 0; q < SN.chalk; q++) tintOf(I.chalk + q, WHITE);
  tintOf(I.artist, WHITE);
  for (let q = 0; q < SN.flock; q++) { const v = 0.82 + 0.25 * hash01(q, 3, SSALT); tintOf(I.flock + q, [v, v, v + 0.05]); }
  const cellOf = (/** @type {number} */ stage) => SCELLS.chalk1 + Math.min(3, Math.max(0, stage - 1));

  function toll(/** @type {number} */ t, /** @type {Cat | null | undefined} */ cat, /** @type {Sound | null | undefined} */ sound) {
    state.tolls++;
    const d = cat ? Math.hypot(cat.x - PIGEONS_AT.x, cat.z - PIGEONS_AT.z) : 0;
    sound?.voice?.('toll', d);
    h.onToll?.();
    if (!reduced && !night) state.flockT = t;
  }

  return {
    state,
    // update(dt, t, cat, sound, flipOf): t the walk's seconds, flipOf the camera's mirror for a heading
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Cat | null | undefined} */ cat, /** @type {Sound | null | undefined} */ sound, /** @type {((x: number, z: number) => number) | undefined} */ flipOf) {
      // the bell, by the walk's own seconds (the first update only reads the hour, so a walk never begins with a toll)
      const hour = Math.floor((t + HOUR.off) / HOUR.every);
      if (state.hour === null) state.hour = hour;
      else if (hour !== state.hour) { state.hour = hour; toll(t, cat, sound); }
      if (force === 'bells' && !state.ringed && t >= 3) { state.ringed = true; toll(t, cat, sound); }
      // the artist's visits: near after having been far
      if (cat) {
        const d = Math.hypot(cat.x - STREET.pic.x, cat.z - STREET.pic.z);
        if (d > STREET.far) state.away = true;
        if (d < STREET.near && state.away) { state.away = false; if (state.visits < STREET.maxVisits) { state.visits++; state.stage = 1 + state.visits; state.grow = reduced ? 1 : 0; } }
      }
      if (state.grow < 1) state.grow = reduced ? 1 : Math.min(1, state.grow + dt / STREET.grow);
      // the chalk: the old picture fades out as the next comes in
      const cur = state.stage; const old = state.grow < 1 ? cur - 1 : cur;
      const ink = night ? 0.8 : 0.92;
      if (state.grow < 1) {
        put(I.chalk, STREET.pic.x, gy, STREET.pic.z, STREET.size, cellOf(old), ink, 0);
        put(I.chalk + 1, STREET.pic.x, gy, STREET.pic.z, STREET.size, cellOf(cur), ink * ss(0, 1, state.grow), 0);
      } else { put(I.chalk, STREET.pic.x, gy, STREET.pic.z, STREET.size, cellOf(cur), ink, 0); alpha[I.chalk + 1] = 0; }
      // the artist kneels at the picture's edge by day, drawing (a small sway), and has gone home at night
      state.artist = night ? 0 : 1;
      if (night) alpha[I.artist] = 0;
      else put(I.artist, STREET.artist.x, gy + (reduced ? 0 : 0.012 * Math.abs(Math.sin(t * 3.1))), STREET.artist.z, STREET.artistSize, SCELLS.artist, 1, 1);
      // the flock: ten pigeons wheel up from the fountain pigeons' spot and fade away
      let lit = 0;
      for (let q = 0; q < SN.flock; q++) {
        const j = I.flock + q;
        if (state.flockT < 0) { alpha[j] = 0; continue; }
        const u = (t - state.flockT - q * 0.11) / HOUR.life;
        if (u < 0 || u > 1) { alpha[j] = 0; continue; }
        const a = hash01(q, 1, SSALT) * TAU + (t - state.flockT) * HOUR.spin * (0.8 + 0.4 * hash01(q, 2, SSALT));
        const r = 0.5 + 2.8 * u;
        const y = 0.25 + HOUR.rise * u ** 0.75;
        const s = 0.42;
        const fr = Math.floor(t * 9 + q) % 2;
        lit++;
        put(j, PIGEONS_AT.x + Math.cos(a) * r, gy + y - s * 0.5, PIGEONS_AT.z + Math.sin(a) * r, s, fr ? SCELLS.flyA : SCELLS.flyB, Math.min(1, u * 9, (1 - u) * 3), flipOf ? flipOf(-Math.sin(a), Math.cos(a)) : 0);
      }
      state.flock = lit;
    },
  };
}
