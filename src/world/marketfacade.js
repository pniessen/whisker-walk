// =============================================================================
// THE SHOP ROWS' FACES (Market beauty pass 9, buildings round). Part of the Market's story stage (marketstagelife.js): no
// triangle, mesh or caster is added. market.js draws every town window, shop sign, poster, house number, clock, timber
// frame, brick course and tile course as a tagged plane in the ONE lit-window mesh (marketWindowsLit, red = kind / 32,
// green 0); this paints one CanvasTexture of rooms and signs and points each plane's UVs at a cell of it.
// A room is lit warm by day (WINDOW_DAY) and brighter after dark (look.windowBoost), a curtained or dark one hardly at all,
// through a second, glow-only copy of the sheet (the emissive map: signs, brick and tiles are black in it). Pictures only,
// no letters; one window has a cat in it. Nothing moves, so reduced motion has the same still faces. On the lite rung the
// sheet is half size; on the bare rung there is no sheet: the windows keep their flat glass and the decals fold away.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { BARE_RUNG } from '../render/quality.js';
import { nightOn } from './marketnight.js';
import { seasonOf } from './marketseason.js';
import { setMarketDusk } from './marketdusk.js';

const S = 512; // the sheet's side, px
// kind -> its cells [x, y, w, h]
const cells = (/** @type {number} */ n, /** @type {number} */ x0, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, per = 99) => Array.from({ length: n }, (_, i) => [x0 + (i % per) * w, y + Math.floor(i / per) * h, w, h]);
export const KINDS = [
  cells(8, 0, 0, 64, 96), // 0 upstairs rooms (the last, the cat's)
  cells(4, 0, 96, 128, 96), // 1 shop windows
  cells(8, 0, 192, 128, 32, 4), // 2 (unused slot)
  cells(8, 0, 192, 128, 32, 4), // 3 signs
  cells(4, 0, 256, 64, 96), // 4 posters
  cells(8, 0, 352, 32, 32), // 5 house numbers
  [[256, 256, 96, 96]], // 6 the clock
  [[0, 384, 128, 128]], // 7 timber
  [[128, 384, 128, 128]], // 8 brick
  [[256, 384, 128, 128]], // 9 tiles
];
const CAT = 7; // the cat's room
const WARM = ['#f6d27a', '#e9a64a'];

// rooms: [curtain colour, kind of thing on the sill or shelf]
function room(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  const dim = i === 5;
  bg.addColorStop(0, dim ? '#4a5f74' : WARM[0]); bg.addColorStop(1, dim ? '#26313c' : WARM[1]);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const rect = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const disc = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); };
  if (i === 0) { rect('#9c5a2a', 8, 62, w - 16, 5); rect('#fff3c0', w / 2 - 7, 42, 14, 20); rect('#d9482f', w / 2 - 12, 34, 24, 10); } // a lamp on a shelf
  if (i === 1) { rect('#efe2c0', 0, 0, w, h); for (let x = 4; x < w; x += 8) rect('#cdbb92', x, 0, 2, h); } // curtains drawn
  if (i === 2) { rect('#9c5a2a', 6, 66, w - 12, 5); for (let k = 0; k < 3; k++) { rect('#b5693f', 10 + k * 18, 56, 12, 10); disc('#4f9a3d', 16 + k * 18, 50, 8 - k); } } // plants
  if (i === 3) for (let r = 0; r < 4; r++) { rect('#8a5a2a', 4, 14 + r * 20, w - 8, 3); for (let x = 6; x < w - 8; x += 6) rect(['#b83a3a', '#2f5f9a', '#3d7a4f', '#e0b24a'][(x + r) % 4], x, 4 + r * 20, 5, 10); } // books
  if (i === 4) { rect('#9c5a2a', 6, 62, w - 12, 5); rect('#f4f0e6', 14, 50, 14, 12); disc('#f4f0e6', 38, 56, 7); rect('#f4f0e6', 44, 50, 3, 8); }
  if (i === 6) { for (let x = 0; x < w; x += 10) { rect('#3d7a4f', x, 0, 5, 36); rect('#f4f0e6', x + 5, 0, 5, 36); } } // a half-drawn striped blind
  if (i === CAT) { rect('#9c5a2a', 4, 70, w - 8, 6); disc('#d9822a', 28, 62, 10); disc('#d9822a', 28, 46, 7); g.fillStyle = '#d9822a'; g.beginPath(); g.moveTo(22, 42); g.lineTo(23, 33); g.lineTo(28, 40); g.moveTo(34, 42); g.lineTo(33, 33); g.lineTo(28, 40); g.fill(); rect('#8a4a1a', 20, 58, 3, 12); rect('#8a4a1a', 36, 56, 3, 12); disc('#222', 25, 46, 1.3); disc('#222', 31, 46, 1.3); } // her tabby friend, sitting on the sill
  festive(g, i, w, h);
  if (i !== 1) { // curtains tied back, either side
    const c = ['#b8505a', '#2f5f9a', '#3d7a4f'][i % 3];
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 0); g.lineTo(5, h * 0.55); g.lineTo(9, h); g.lineTo(0, h); g.fill();
    g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 13, 0); g.lineTo(w - 5, h * 0.55); g.lineTo(w - 9, h); g.lineTo(w, h); g.fill();
  }
}

// beauty pass 10: the date's season in every shop window (set by dressFacades before the sheet is painted): spring flower buckets, summer ice
// cream, autumn pumpkins, winter wreaths
let SEASON_NOW = 'autumn';
// beauty pass 11: the real holiday in two windows (set by dressFacades from ctx.fest): Hanukkah's menorah burns in the lamp-on-a-shelf room, one more light each night; Christmas hangs a string of small coloured lights
// in the plant-shelf room; Winter Lights does the same in warm white
let FEST_NOW = /** @type {{ hanukkah?: boolean, night?: number, christmas?: boolean, kind?: string } | null} */ (null);
function festive(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  const f = FEST_NOW;
  if (!f) return;
  const rect = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const disc = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 6.3); g.fill(); };
  if (i === 0 && f.hanukkah) {
    // pass 12: the menorah fills the window (it was a small row of sticks): a warm glow behind it, thick candles, big flames
    disc('rgba(30,48,120,0.62)', w / 2, 62, 30, 38); disc('rgba(255,200,90,0.35)', w / 2, 52, 22, 20); // a deep blue night behind it, so the gold and the flames stand out of the lit window
    rect('#7a5614', 4, 80, w - 8, 6); rect('#e6b23a', 4, 79, w - 8, 3); rect('#e6b23a', w / 2 - 3, 63, 6, 17); disc('#e6b23a', w / 2, 78, 7, 3.4);
    for (let k = 0; k < 9; k++) {
      const x = 7 + k * ((w - 14) / 8); const sh = k === 4; const lit = sh || (k < 4 ? k : k - 1) >= 8 - Math.min(8, Math.max(1, /** @type {number} */ (f.night)));
      const top = sh ? 44 : 58;
      rect('#e6b23a', x - 3, 76, 6, 4); rect('#e8f0ff', x - 2.2, top, 4.4, 77 - top); rect('#9db8f0', x + 0.7, top, 1.5, 77 - top);
      if (lit) { disc('rgba(255,236,140,0.7)', x, top - 6, 9.5, 13.5); disc('#ffd23a', x, top - 5, 4.6, 8); disc('#ff8a10', x, top - 3.4, 2.8, 5); disc('#ffffff', x, top - 2.6, 1.3, 2.4); }
    }
  }
  if (i === 2 && (f.christmas || f.kind === 'winter')) {
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(2, 6); g.quadraticCurveTo(w / 2, 22, w - 2, 6); g.stroke();
    const cs = f.kind === 'winter' ? ['#fff0c0', '#bfe4ff', '#ffd878'] : ['#e8303a', '#ffc83a', '#38c85a'];
    for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7; disc(cs[k % 3], 2 + u * (w - 4), 6 + 16 * u * (1 - u) * 2 + 3, 3); }
  }
}
function seasonal(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  const rect = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const disc = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 6.3); g.fill(); };
  const x = w - 26 - (i % 2) * 6; const y = 60;
  if (SEASON_NOW === 'spring') { rect('#4f8a3a', x - 1, y - 12, 2, 12); rect('#4f8a3a', x - 8, y - 9, 2, 9); rect('#4f8a3a', x + 7, y - 10, 2, 10); disc('#f06a9a', x - 7, y - 11, 4); disc('#f8d84a', x, y - 14, 4); disc('#e84a4a', x + 8, y - 12, 4); rect('#6a8aa8', x - 12, y, 24, 13); rect('#8aaac8', x - 12, y, 24, 3); }
  else if (SEASON_NOW === 'summer') { g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(x - 7, y - 4); g.lineTo(x + 7, y - 4); g.lineTo(x, y + 14); g.fill(); disc('#f4a0b8', x, y - 8, 8, 6); disc('#fff4d8', x, y - 14, 6, 5); disc('#d83a3a', x, y - 19, 2); }
  else if (SEASON_NOW === 'autumn') { disc('#e07a20', x - 8, y + 5, 9, 8); disc('#e07a20', x + 8, y + 5, 9, 8); disc('#f08a28', x, y + 5, 9, 9); rect('#5a8a32', x - 1, y - 6, 3, 6); rect('#5a8a32', x + 8, y - 2, 2, 4); }
  else { g.strokeStyle = '#2f6a3a'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 11, 0, 6.3); g.stroke(); disc('#d83a3a', x - 8, y - 6, 2); disc('#d83a3a', x + 9, y + 3, 2); rect('#d83a3a', x - 5, y + 9, 4, 7); rect('#d83a3a', x + 1, y + 9, 4, 7); disc('#a82020', x, y + 10, 3); }
}

function shop(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f6d890'); bg.addColorStop(1, '#d9953f');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const rect = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const disc = (/** @type {string} */ c, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 6.3); g.fill(); };
  rect('#8a5a2a', 0, 36, w, 4); rect('#8a5a2a', 0, 70, w, 4); rect('#6e4a32', 0, 90, w, 6);
  disc('#fff3c0', w / 2, 8, 6); rect('#2a2420', w / 2 - 1, 0, 2, 6); // a hanging lamp
  const pal = [['#c98a4a', '#e8c27a'], ['#b83a3a', '#2f5f9a'], ['#c4673c', '#3d6b9a'], ['#e0a0b0', '#9a70b0']][i];
  for (let r = 0; r < 2; r++) for (let x = 10 + r * 9; x < w - 12; x += 22) {
    if (i === 0) disc(pal[(x >> 2) & 1], x, 31 + r * 34, 9, 5);
    else if (i === 1) rect(pal[(x >> 2) & 1], x - 5, 24 + r * 34, 10, 12);
    else if (i === 2) { disc(pal[r], x, 29 + r * 34, 6, 8); rect(pal[r], x - 2, 17 + r * 34, 4, 5); }
    else for (let k = 0; k < 3; k++) rect(pal[(k + r) & 1], x - 6 + k * 3, 22 + r * 34 + k, 3, 14 - k);
  }
  seasonal(g, i, w, h);
}

const SIGN_BG = ['#3d6b4f', '#7a2f35', '#2f4268', '#5a3b26', '#6b4d7a', '#2f5f5f', '#8a5a2a', '#2f5f9a'];
function sign(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  g.fillStyle = SIGN_BG[i]; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#efe6cf'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = '#e0b050';
  for (const x0 of [10, 82]) for (let k = 0; k < 3; k++) g.fillRect(x0 + k * 12, 14, 8 + (k * 7 + i) % 5, 4); // lettering-like dashes either side
  const cx = 64, cy = 16, f = (/** @type {string} */ c) => { g.fillStyle = c; };
  g.beginPath();
  if (i === 0) { f('#d9a050'); g.ellipse(cx, cy, 13, 7, 0, 0, 6.3); } // a loaf
  if (i === 1) { f('#9fc4de'); g.ellipse(cx - 2, cy, 12, 6, 0, 0, 6.3); g.moveTo(cx + 8, cy); g.lineTo(cx + 18, cy - 7); g.lineTo(cx + 18, cy + 7); } // a fish
  if (i === 2) { f('#f4f0e6'); g.arc(cx, cy + 1, 9, 0, 3.15); g.rect(cx + 8, cy - 3, 5, 3); } // a cup
  if (i === 3) { f('#c0c8d0'); g.moveTo(cx - 12, cy - 8); g.lineTo(cx + 2, cy); g.lineTo(cx - 12, cy + 8); g.moveTo(cx + 12, cy - 8); g.lineTo(cx - 2, cy); g.lineTo(cx + 12, cy + 8); } // scissors
  if (i === 4) { f('#f4f0e6'); g.rect(cx - 11, cy - 8, 22, 15); g.fillStyle = '#b83a3a'; g.rect(cx - 1, cy - 8, 2, 15); } // a book
  if (i === 5) { f('#f07a9a'); for (let k = 0; k < 5; k++) g.arc(cx + 8 * Math.cos(k * 1.26), cy + 8 * Math.sin(k * 1.26), 4, 0, 6.3); } // a flower
  if (i === 6) { f('#e0b050'); g.arc(cx - 6, cy, 6, 0, 6.3); g.rect(cx, cy - 2, 14, 4); g.rect(cx + 9, cy, 3, 6); } // a key
  if (i === 7) { f('#d9482f'); g.ellipse(cx, cy + 3, 13, 5, 0, 0, 6.3); g.rect(cx - 7, cy - 8, 14, 10); } // a hat
  g.fill();
}

const POSTERS = ['#f4e8c8', '#d8ecf2', '#f2d8e0', '#e6f0d0'];
function poster(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  g.fillStyle = POSTERS[i]; g.fillRect(0, 0, w, h);
  g.fillStyle = ['#d9482f', '#2f5f9a', '#9a4a8a', '#3d7a4f'][i]; g.fillRect(4, 4, w - 8, 30);
  g.fillStyle = '#fff'; g.beginPath();
  if (i === 0) { g.moveTo(10, 30); g.lineTo(w / 2, 6); g.lineTo(w - 10, 30); } // a tent
  if (i === 1) g.ellipse(w / 2, 19, 16, 8, 0, 0, 6.3); // a fish
  if (i === 2) { g.arc(24, 28, 5, 0, 6.3); g.rect(28, 8, 3, 20); } // a note
  if (i === 3) { for (let k = 0; k < 5; k++) g.arc(w / 2 + 8 * Math.cos(k * 1.26), 19 + 8 * Math.sin(k * 1.26), 4, 0, 6.3); }
  g.fill(); g.fillStyle = '#8a8070';
  for (let r = 0; r < 4; r++) g.fillRect(8, 44 + r * 10, w - 16 - (r % 2) * 14, 3);
}

function number(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  g.fillStyle = '#243a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0b050'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = '#f4e8c8'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), w / 2, h / 2 + 1);
}

function clock(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) {
  const r = w / 2;
  g.fillStyle = '#c9a040'; g.beginPath(); g.arc(r, r, r - 1, 0, 6.3); g.fill();
  g.fillStyle = '#f6efd8'; g.beginPath(); g.arc(r, r, r - 8, 0, 6.3); g.fill();
  g.strokeStyle = '#2a2420'; g.lineWidth = 3;
  for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.beginPath(); g.moveTo(r + (r - 11) * Math.sin(a), r - (r - 11) * Math.cos(a)); g.lineTo(r + (r - 18) * Math.sin(a), r - (r - 18) * Math.cos(a)); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(r, r); g.lineTo(r - 18, r - 20); g.moveTo(r, r); g.lineTo(r + 26, r - 20); g.stroke();
}

const timber = (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) => {
  g.fillStyle = '#4a3222';
  g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, h / 2 - 4, w, 8);
  for (const x of [0, w / 3 - 4, (2 * w) / 3 - 4, w - 8]) g.fillRect(x, 0, 8, h);
  g.strokeStyle = '#4a3222'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 3, h / 2); g.lineTo(0, 8); g.moveTo((2 * w) / 3, h / 2); g.lineTo(w, 8); g.moveTo(w / 3, h / 2); g.lineTo(w / 2, h - 8); g.stroke();
};
const brick = (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) => {
  g.fillStyle = '#6a3326';
  for (let r = 0; r < 12; r++) { g.fillRect(0, r * 10.6, w, 2); for (let x = (r % 2) * 5; x < w; x += 10) g.fillRect(x, r * 10.6, 1.4, 10.6); }
};
const tiles = (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ i, /** @type {number} */ w, /** @type {number} */ h) => {
  g.fillStyle = '#2c2a30';
  for (let r = 0; r < 8; r++) { g.fillRect(0, r * 16, w, 3); for (let x = (r % 2) * 8; x < w; x += 16) g.fillRect(x, r * 16, 2, 16); }
};

const PAINT = [room, shop, sign, sign, poster, number, clock, timber, brick, tiles];
const WINDOWS = [true, true]; // kinds 0 and 1 are rooms: the rest are black in the glow sheet

function sheet(/** @type {number} */ scale, /** @type {boolean} */ glow) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(S * scale);
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.scale(scale, scale);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  KINDS.forEach((list, kind) => { // kinds 6-9 (clock corners, timber, brick, tiles) are cut-outs: cleared to clear first
    if (kind === 2 || (glow && !WINDOWS[kind])) return;
    list.forEach(([x, y, w, h], i) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); if (kind >= 6) g.clearRect(0, 0, w, h); PAINT[kind](g, i, w, h); g.restore(); });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// dressFacades(area, ctx): paints the lit-window mesh (once). Returns what it did, for the page and the tests.
export function dressFacades(/** @type {{ look: { windows: THREE.MeshStandardMaterial, lantern: THREE.MeshStandardMaterial, packing: THREE.Object3D, baskets: THREE.Object3D, windowBoost?: number, level?: number } }} */ area, /** @type {{ scene?: THREE.Object3D, tier?: { rung?: number, shadows?: boolean, name?: string }, season?: string, now?: Date, fest?: { hanukkah?: boolean, night?: number, christmas?: boolean, kind?: string } | null }} */ ctx = {}) {
  const mesh = ctx.scene?.getObjectByName?.('marketWindowsLit');
  const geo = mesh?.geometry;
  if (!geo || mesh.userData.dressed) return null;
  mesh.userData.dressed = true;
  const rung = ctx.tier?.rung ?? 0;
  const bare = rung >= BARE_RUNG;
  const lite = !!ctx.tier && (ctx.tier.shadows === false || ctx.tier.name === 'low' || rung >= 3);
  const pos = geo.attributes.position, col = geo.attributes.color, uv = geo.attributes.uv;
  const n = pos.count >> 2;
  const catAt = { x: -2.6, y: 4.85, z: -21.8 }; // the window the cat sits in: nearest this spot upstairs on the north row (seen from the spawn's walk up the square)
  let cat = -1, best = 1e9;
  const kindOf = (/** @type {number} */ q) => (col.getY(q * 4) > 0.01 ? 1 : Math.round(col.getX(q * 4) * 32));
  const mid = (/** @type {number} */ q) => { let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { x += pos.getX(q * 4 + j); y += pos.getY(q * 4 + j); z += pos.getZ(q * 4 + j); } return [x / 4, y / 4, z / 4]; };
  for (let q = 0; q < n; q++) {
    if (kindOf(q) !== 0) continue;
    const [x, y, z] = mid(q);
    if (y < 4) continue;
    const d = Math.hypot(x - catAt.x, y - catAt.y, z - catAt.z);
    if (d < best) { best = d; cat = q; }
  }
  const useMap = !bare && typeof document !== 'undefined';
  SEASON_NOW = ctx.season ?? seasonOf(ctx.now ?? new Date());
  FEST_NOW = ctx.fest ?? null;
  const done = { quads: n, cat, bare, lite, sheet: useMap };
  for (let q = 0; q < n; q++) {
    const k = kindOf(q);
    const [x, y, z] = mid(q);
    const list = KINDS[k === 2 ? 0 : k];
    const i = q === cat ? CAT : Math.floor(hash01(x * 3.7 + z, y * 5.3, 211 + k) * (k === 0 ? list.length - 1 : list.length));
    const [cx, cy, cw, ch] = list[i];
    for (let j = 0; j < 4; j++) {
      const v = q * 4 + j;
      if (useMap) {
        const u0 = (cx + 2) / S, u1 = (cx + cw - 2) / S, v1 = 1 - (cy + 2) / S, v0 = 1 - (cy + ch - 2) / S;
        uv.setXY(v, u0 + uv.getX(v) * (u1 - u0), v0 + uv.getY(v) * (v1 - v0));
        col.setXYZ(v, 1, 1, 1);
      } else if (bare && k > 1) pos.setXYZ(v, x, y, z); // no sheet: the decals fold away
      else if (bare) col.setXYZ(v, 0.2, 0.25, 0.3); // and the windows stay flat glass
    }
  }
  pos.needsUpdate = col.needsUpdate = uv.needsUpdate = true;
  if (useMap) {
    const m = area.look.windows, s = lite ? 0.5 : 1;
    m.map = sheet(s, false);
    m.emissiveMap = sheet(s, true);
    m.alphaTest = 0.5;
    m.needsUpdate = true;
    area.look.windowBoost = nightOn(ctx) ? 1.5 : 1;
    setMarketDusk(area, area.look.level ?? 0);
  }
  return done;
}
