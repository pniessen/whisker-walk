// THE TREEHOUSE VILLAGE: BEAUTY PASS 15 (2026-11-28), little living details and a few rare surprises. NET ZERO triangles, no mesh, no caster, no new Points: every slot below is one more slot of the pooled Points
// treehousefest.js already makes (sparkles S, friends M, soft glows G), so this file is only the plan and the per-frame numbers. Part of the lazy story stage. Flat painted dots only.
//   * ROOMS IN USE: a grey cat naps on the Bakery deck's sunny corner (its loaf of a back rises and falls, little sleepy Zs drift up; she tiptoes close and the Zs stop and its tail flicks); a moth circles the Crown's lit window
//     at night; a wind chime on the Crown hut's wall glints and rings softly on a gust (sound is optional: the caller's voice, if any).
//   * LITTLE CREATURES: a ladybird walks the bridge rail (rare, slow); a mouse peeks out from the oak's roots at dawn and dusk and ducks away if she comes near.
//   * WEATHER TOUCHES: dew glints on the first bridge's rail at dawn; nothing is drawn by the clock here, the day's weights come in.
//   * A RARE SURPRISE: a shooting star that falls a few steps ahead of her on some clear nights, with a wish of sparkles where it fades (visual and one soft chime).
// Reduced motion: the cat sleeps with its Zs, the chime hangs, the ladybird rests on the rail, the dew shows; no mouse, moth or star; the picture is the same at every hour.
// Pure numbers: the hour and the walk's time come in; no clock is read here.
import * as P from './treehouseplan.js';

const fr = (v) => v - Math.floor(v);
const sm = (u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
const hx = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export const STAR = Object.freeze({ every: 170, last: 7 }); // a night's shooting star: at most one per window of 170 s, 7 s long
export const LADY = Object.freeze({ every: 150, last: 70 });
export const MOUSE = Object.freeze({ every: 60, last: 14 });
const BAKERY = P.deckOf('bakery'); const CROWN = P.deckOf('crown');
export const NAP = Object.freeze({ x: BAKERY.x - BAKERY.w / 2 + 0.9, y: BAKERY.y, z: BAKERY.z + BAKERY.d / 2 - 0.9 }); // the deck's south-west corner, clear of the stairs and the baker
export const CHIME = Object.freeze({ x: CROWN.hut.x + 1.0, y: CROWN.y + 2.3, z: CROWN.hut.z + CROWN.hut.r - 0.05 }); // hangs from a peg on the Crown hut's face, beside the door
const MOUSE_AT = Object.freeze({ x: P.OAK.x + 1.6, z: P.OAK.z + P.OAK.r * 0.98 }); // a hole between the oak's roots, on its south side

/** the slots the plan wants. Layout in each Points follows `layout`. */
export function planNook({ n }) {
  const L = { dew: n(6) }; let s = 0; let m = 0; let g = 0; const at = (c) => { const v = s; s += c; return v; };
  L.iNap = at(5); L.iZ = at(3); L.iTail = at(1); L.iLady = at(3); L.iMouse = at(5); L.iMoth = at(2); L.iCord = at(2); L.iTube = at(3); L.iDew = at(L.dew); L.iStar = at(6); L.iWish = at(3);
  L.iGlint = m; m += 1; L.iHead = m; m += 1; L.iNapG = g; g += 1; L.iStarG = g; g += 1;
  L.s = s; L.m = m; L.g = g;
  return L;
}

/** createNook(h) -> { draw(t, f, gates, cat), out }. h: { S, M, G, put, base: { s, m, g }, L, still, railAt, voice }; f: { dusk, rh }; cat: { x, y, z, ok } */
export function createNook(h) {
  const { S, M, G, put, base, L, still, railAt, voice } = h; const live = { x: 0, y: 0, z: 0 };
  const pS = (i, x, y, z, r, g, b, a = 1) => put(S, base.s + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pM = (i, x, y, z, r, g, b, a = 1) => put(M, base.m + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pG = (i, x, y, z, r, g, b, a = 1) => put(G, base.g + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const hideS = (i0, c) => { for (let i = 0; i < c; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); };
  const out = { nap: 0, mouse: 0, lady: 0, star: 0, dew: 0, chime: 0, moth: 0 };
  const dist = (cat, x, z) => (cat.ok ? Math.hypot(cat.x - x, cat.z - z) : 99);
  // ---- the napping cat ----
  function nap(t, f, cat) {
    const N = NAP; const present = still ? 1 : sm((f.rh.noon + 0.6 * f.rh.gold + 0.5 * f.rh.dawn - 0.15) / 0.3) * (1 - f.rh.night); out.nap = present;
    if (present < 0.02) { hideS(L.iNap, 5); hideS(L.iZ, 3); hideS(L.iTail, 1); pG(L.iNapG, 0, -200, 0, 0, 0, 0, 0); return; }
    const near = still ? 0 : 1 - sm((dist(cat, N.x, N.z) - 1.2) / 1.2); const br = still ? 0 : Math.sin(t * 1.7) * 0.012;
    for (let j = 0; j < 3; j++) pS(L.iNap + j, N.x + 0.1 * (j - 1), N.y + 0.14 + br * (j === 1 ? 1.4 : 1), N.z, 0.62 + 0.04 * j, 0.6 + 0.03 * j, 0.68, present); // the loaf of its back, a grey tabby
    pS(L.iNap + 3, N.x - 0.26, N.y + 0.11, N.z + 0.04, 0.68, 0.66, 0.72, present); pS(L.iNap + 4, N.x - 0.3, N.y + 0.1, N.z + 0.1, 1, 0.9, 0.88, present * 0.85); // the head tucked down, a pale muzzle
    const flick = still ? 0 : near * Math.max(0, Math.sin(t * 9)) * 0.1; pS(L.iTail, N.x + 0.3, N.y + 0.1 + flick, N.z + 0.12 - flick, 0.55, 0.53, 0.6, present); // the tail tip (it flicks when she tiptoes close)
    for (let i = 0; i < 3; i++) { const k = still ? 0.25 + i * 0.3 : fr((t - i * 1.1) / 3.4); // each Z drifts up and a little aside, then fades
      pS(L.iZ + i, N.x - 0.2 + 0.18 * k, N.y + 0.35 + 0.55 * k, N.z + 0.06, 0.9, 0.95, 1, present * Math.sin(Math.min(1, k) * Math.PI) * 0.85 * (1 - near)); }
    pG(L.iNapG, N.x, N.y + 0.1, N.z, 1, 0.88, 0.5, present * 0.28); // the warm patch of sun it lies in
  }
  // ---- the chime on the Crown hut ----
  let chimeAt = -99; let nextChime = 20;
  function chime(t, f, cat, gate) {
    const C = CHIME; let swing = 0;
    if (!still) { if (t >= nextChime && cat.ok && dist(cat, C.x, C.z) < 12 && gate.visitor > 0 && f.rh.night < 0.6) { chimeAt = t; nextChime = t + 38 + 30 * hx(Math.floor(t), 961); if (voice) voice.chime(62, 1.3); } const a = t - chimeAt; swing = a >= 0 && a < 5 ? Math.exp(-a / 1.6) * Math.sin(a * 7) : 0; }
    out.chime = Math.abs(swing);
    pS(L.iCord, C.x, C.y + 0.32, C.z, 0.45, 0.3, 0.16, 0.95); pS(L.iCord + 1, C.x, C.y + 0.14, C.z, 0.45, 0.3, 0.16, 0.95); // the peg and its cord
    for (let j = 0; j < 3; j++) { const x = C.x + 0.2 * (j - 1) + 0.14 * swing * (1 + 0.3 * j); pS(L.iTube + j, x, C.y - 0.12 - 0.07 * (j === 1 ? 1 : 0) - 0.04 * j, C.z + 0.08, 0.2, 0.55, 0.68, 1); } // three glassy tubes (a deeper teal so they read on the pale wall)
    pM(L.iGlint, C.x, C.y - 0.2, C.z + 0.1, 1, 1, 0.9, 0.12 + 0.6 * Math.abs(swing)); // a soft glint that swells when it rings
  }
  // ---- the ladybird ----
  function lady(t, f, cat, gate) {
    const i0 = L.iLady; const off = () => { hideS(i0, 3); out.lady = 0; };
    let p; let v;
    if (still) { p = 0.62; v = 1; } else {
      const k = Math.floor(t / LADY.every); const a = t - k * LADY.every - (10 + 30 * hx(k, 971));
      if (hx(k, 970) >= 0.55 || a < 0 || a > LADY.last || f.rh.night > 0.5 || gate.visitor <= 0) return off();
      p = 0.2 + 0.5 * a / LADY.last; v = sm(a / 3) * (1 - sm((a - (LADY.last - 4)) / 4));
    }
    out.lady = v; railAt(0, p, 0.0, live); const wob = still ? 0 : 0.01 * Math.sin(t * 8);
    pS(i0, live.x, live.y + 0.07 + wob, live.z, 0.9, 0.12, 0.1, v); pS(i0 + 1, live.x, live.y + 0.1 + wob, live.z, 0.1, 0.07, 0.07, v * 0.9); pS(i0 + 2, live.x + 0.06, live.y + 0.07, live.z, 0.1, 0.07, 0.07, v); // the red shell, its dark spot and head
  }
  // ---- the mouse in the oak's roots ----
  function mouse(t, f, cat) {
    const i0 = L.iMouse; const off = () => { hideS(i0, 5); out.mouse = 0; };
    if (still) return off();
    const k = Math.floor(t / MOUSE.every); const a = t - k * MOUSE.every - (6 + 20 * hx(k, 981)); const twilight = Math.max(f.rh.dawn, f.rh.gold);
    if (hx(k, 980) >= 0.6 || a < 0 || a > MOUSE.last || twilight < 0.3) return off();
    const shy = dist(cat, MOUSE_AT.x, MOUSE_AT.z) < 2.2 ? 1 : 0; const peek = sm(a / 1.2) * (1 - sm((a - (MOUSE.last - 2)) / 2)) * (1 - shy); out.mouse = peek; if (peek < 0.02) return off();
    const y = (h.ground?.y ? h.ground.y(MOUSE_AT.x, MOUSE_AT.z) : 0); const ear = 0.03 * Math.sin(t * 4.1); const x = MOUSE_AT.x; const z = MOUSE_AT.z;
    pS(i0, x, y + 0.12, z, 0.62, 0.55, 0.5, peek); pS(i0 + 1, x, y + 0.2, z, 0.66, 0.6, 0.55, peek); // the round head and shoulders, a soft grey-brown
    pS(i0 + 2, x - 0.08, y + 0.33 + ear, z, 0.95, 0.7, 0.72, peek * 0.9); pS(i0 + 3, x + 0.09, y + 0.33 - ear, z, 0.95, 0.7, 0.72, peek * 0.9); // the pink ears
    pS(i0 + 4, x + 0.02, y + 0.2, z + 0.1, 0.95, 0.5, 0.55, peek); // the pink nose
  }
  // ---- the moth ----
  function moth(t, f) {
    const i0 = L.iMoth; const W = h.windows?.[2]; if (still || !W) return hideS(i0, 2);
    const v = sm((f.rh.night + f.rh.gold * 0.4 - 0.3) / 0.3); out.moth = v; if (v < 0.02) return hideS(i0, 2);
    const a = t * 2.3; const r = 0.5 + 0.12 * Math.sin(t * 0.7); const fl = 0.5 + 0.5 * Math.sin(t * 22);
    pS(i0, W.x + r * Math.cos(a), W.y + 0.3 * Math.sin(a * 1.3), W.z + 0.3 + 0.12 * Math.sin(a), 0.5, 0.42, 0.34, v * (0.6 + 0.35 * fl)); pS(i0 + 1, W.x + r * Math.cos(a) + 0.05, W.y + 0.3 * Math.sin(a * 1.3) + 0.03, W.z + 0.3 + 0.12 * Math.sin(a), 0.55, 0.46, 0.36, v * (0.95 - 0.5 * fl)); // two flickering wings
  }
  // ---- dew glints on the first bridge ----
  function dew(t, f) {
    const w = still ? 0.9 : f.rh.dawn * (1 - f.rh.night); out.dew = w;
    for (let i = 0; i < L.dew; i++) { const p = 0.1 + 0.8 * (i + 0.5) / L.dew; railAt(0, p, 0, live); const tw = still ? 0.8 : 0.5 + 0.5 * Math.sin(t * (1.1 + 0.4 * (i % 3)) + i * 2.3);
      pS(L.iDew + i, live.x + 0.25 * (i % 2 ? 1 : -1), live.y + 0.03, live.z, 0.9, 0.97, 1, w * tw * 0.9); }
  }
  // ---- the shooting star ----
  let starRang = -1; let anchor = null;
  function star(t, f, cat, gate) {
    const off = () => { hideS(L.iStar, 6); hideS(L.iWish, 3); pM(L.iHead, 0, -200, 0, 0, 0, 0, 0); pG(L.iStarG, 0, -200, 0, 0, 0, 0, 0); out.star = 0; };
    if (still) return off();
    const k = Math.floor(t / STAR.every); const a = t - k * STAR.every - (12 + 90 * hx(k, 991)); const clear = f.rh.night > 0.8 && gate.visitor > 0;
    if (hx(k, 990) >= 0.5 || a < 0 || a > STAR.last || !clear) { anchor = null; return off(); }
    if (anchor === null && cat.ok) anchor = { x: cat.x, y: cat.y, z: cat.z }; if (anchor === null) return off(); // it falls where she is, a few steps ahead of her, so it is always close enough to see (a far star would be a speck)
    const u = a / 3.2; const x = anchor.x - 2.5 + 5 * u; const y = anchor.y + 7 - 5.5 * u; const sz = anchor.z - 5; out.star = u < 1 ? 1 : 0;
    const head = u < 1 ? sm(u * 8) * (1 - sm((u - 0.8) / 0.2)) : 0; pM(L.iHead, x, y, sz, 1, 0.97, 0.85, head); pG(L.iStarG, x, y, sz, 0.85, 0.9, 1, head * 0.5);
    for (let i = 0; i < 6; i++) pS(L.iStar + i, x - 0.4 * (i + 1), y + 0.45 * (i + 1), sz, 0.9, 0.93, 1, head * (0.85 - 0.12 * i)); // the tail of the streak
    const w = a - 3.2; for (let i = 0; i < 3; i++) { const s = w - 0.25 * i; const q = s > 0 && s < 2.6 ? s / 2.6 : -1; if (q < 0) pS(L.iWish + i, 0, -200, 0, 0, 0, 0, 0); else pS(L.iWish + i, x + (i - 1) * 0.5 * q, y - 0.5 * q, sz, 1, 0.9, 0.6, Math.sin(q * Math.PI) * 0.9); } // a wish of sparkles where it fades
    if (starRang !== k && voice && a > 3.0) { starRang = k; voice.chime(78, 2.2); }
  }
  return { out, draw(t, f, gates, cat) { nap(t, f, cat); chime(t, f, cat, gates); lady(t, f, cat, gates); mouse(t, f, cat); moth(t, f); dew(t, f); star(t, f, cat, gates); } };
}
