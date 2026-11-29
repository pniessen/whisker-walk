// BEAUTY PASS 16 (2026-11-28), the nook grows (same pooled Points, no mesh, caster or triangle; a few more slots in the same three arrays):
//   * NEW LITTLE LIVES: a woodpecker taps the oak's trunk by day (dry knocking, chips fly; she comes near and it flits away); an acorn drops from the canopy by her on some walks (a tok, a tok, and a puff); a small blue bird
//     hops along the second bridge's rail and chirps, and flies off if she comes close; a rope's slow creak as the bridge eases under her (quiet, once in a while).
//   * THE CHIME READS STRONGER: its tubes are now the bigger painted dots, swing wider and longer, a ring of sparkles and a warm glow swell with each ring, it rings sooner and when she passes, answers with a second note,
//     and each ring is a gust: a few leaves sweep across the Crown deck with a hush of rustling.
//   * THE SHOOTING STAR READS STRONGER: a bigger head with two glows, a longer tail, a slower fall (4 s), a flash and a wider burst of sparkles where it fades, and a three-note shimmer.
// Reduced motion: none of the new creatures (and no gust, acorn or star), the chime's tubes hang still; the picture is the same at every hour. All sounds are the caller's voice, if any (voice.tap, tok, rustle, rope, chime), each optional.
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
export const STAR = Object.freeze({ every: 170, last: 9, fall: 4 }); // a night's shooting star: at most one per window of 170 s, 7 s long
export const LADY = Object.freeze({ every: 150, last: 70 });
export const MOUSE = Object.freeze({ every: 60, last: 14 });
const TAILM = [0.1, 0.24, 0.55, 0.95, 1.4];
const BAKERY = P.deckOf('bakery'); const CROWN = P.deckOf('crown');
export const NAP = Object.freeze({ x: BAKERY.x - BAKERY.w / 2 + 0.9, y: BAKERY.y, z: BAKERY.z + BAKERY.d / 2 - 0.9 }); // the deck's south-west corner, clear of the stairs and the baker
export const CHIME = Object.freeze({ x: CROWN.hut.x + 1.0, y: CROWN.y + 2.3, z: CROWN.hut.z + CROWN.hut.r - 0.05 }); // hangs from a peg on the Crown hut's face, beside the door
export const WOOD = Object.freeze({ every: 95, last: 13, x: P.OAK.x - 1.0, y: P.LEVELS[2] + 0.5, z: P.OAK.z + Math.sqrt(P.OAK.r * P.OAK.r - 1.0) + 0.12 }); // a woodpecker on the oak's south face, above the first landing
export const ACORN = Object.freeze({ every: 80, last: 9 });
export const BLUEBIRD = Object.freeze({ every: 70, last: 20, line: 1 });
const MOUSE_AT = Object.freeze({ x: P.OAK.x + 1.6, z: P.OAK.z + P.OAK.r * 0.98 }); // a hole between the oak's roots, on its south side

/** the slots the plan wants. Layout in each Points follows `layout`. */
export function planNook({ n }) {
  const L = { dew: n(6), nStar: 4 + n(6), nWish: n(8), nGust: n(4), nTailM: n(5) }; let s = 0; let m = 0; let g = 0; const at = (c) => { const v = s; s += c; return v; }; const atM = (c) => { const v = m; m += c; return v; }; const atG = (c) => { const v = g; g += c; return v; };
  L.iNap = at(5); L.iZ = at(3); L.iTail = at(1); L.iLady = at(3); L.iMouse = at(5); L.iMoth = at(2); L.iCord = at(2); L.iDew = at(L.dew); L.iStar = at(L.nStar); L.iWish = at(L.nWish);
  L.iTubeS = at(6); L.iClap = at(1); L.iRing = at(4); L.iGust = at(L.nGust); L.iChip = at(2); L.iPuff = at(3); L.iBirdS = at(2); L.iMote = at(2);
  L.iGlint = atM(1); L.iHead = atM(1); L.iTubeM = atM(3); L.iWood = atM(5); L.iAcorn = atM(1); L.iBird = atM(2); L.iTailM = atM(L.nTailM); L.iWishM = atM(3);
  L.iNapG = atG(1); L.iStarG = atG(1); L.iStarG2 = atG(1); L.iChimeG = atG(1);
  L.s = s; L.m = m; L.g = g;
  return L;
}

/** createNook(h) -> { draw(t, f, gates, cat), out }. h: { S, M, G, put, base: { s, m, g }, L, still, railAt, voice }; f: { dusk, rh }; cat: { x, y, z, ok } */
export function createNook(h) {
  const { S, M, G, put, base, L, still, railAt, voice, bridgeAt } = h; const live = { x: 0, y: 0, z: 0 };
  const pS = (i, x, y, z, r, g, b, a = 1) => put(S, base.s + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pM = (i, x, y, z, r, g, b, a = 1) => put(M, base.m + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pG = (i, x, y, z, r, g, b, a = 1) => put(G, base.g + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const hideS = (i0, c) => { for (let i = 0; i < c; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); };
  const out = { nap: 0, mouse: 0, lady: 0, star: 0, dew: 0, chime: 0, moth: 0, wood: 0, acorn: 0, bird: 0, gust: 0 };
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
  // ---- the chime on the Crown hut (pass 16: bigger, rings sooner and when she passes, a second note, a ring of sparkles, a warm glow, and a gust of leaves) ----
  let chimeAt = -99; let nextChime = 8; let second = false; let gustK = 0; const GUST = 3.2;
  function chime(t, f, cat, gate) {
    const C = CHIME; let swing = 0; const d = dist(cat, C.x, C.z);
    if (!still) {
      const due = t >= nextChime && d < 12; const passing = d < 3.5 && t - chimeAt > 16;
      if ((due || passing) && cat.ok && gate.visitor > 0 && f.rh.night < 0.6) { chimeAt = t; gustK++; second = false; nextChime = t + 38 + 30 * hx(Math.floor(t), 961); if (voice) { voice.chime(62, 1.3); voice.rustle?.(gustK); } }
      const a = t - chimeAt; if (a > 0.4 && !second && a < 3) { second = true; if (voice) voice.chime(71, 1.15); }
      swing = a >= 0 && a < 7 ? Math.exp(-a / 2.4) * Math.sin(a * 6.4) : 0;
    }
    out.chime = Math.abs(swing); const ring = Math.min(1, Math.abs(swing) * 1.6); const aa = t - chimeAt;
    pS(L.iCord, C.x, C.y + 0.32, C.z, 0.45, 0.3, 0.16, 0.95); pS(L.iCord + 1, C.x, C.y + 0.14, C.z, 0.45, 0.3, 0.16, 0.95); // the peg and its cord
    for (let j = 0; j < 3; j++) { const x = C.x + 0.2 * (j - 1) + 0.3 * swing * (1 + 0.3 * j); const y0 = C.y - 0.1 - 0.07 * (j === 1 ? 1 : 0) - 0.04 * j; pM(L.iTubeM + j, x, y0, C.z + 0.08, 0.18, 0.62, 0.74 + 0.06 * j, 1); pS(L.iTubeS + 2 * j, x, y0 - 0.14, C.z + 0.09, 0.3, 0.74, 0.84, 1); pS(L.iTubeS + 2 * j + 1, x, y0 - 0.27 - 0.05 * j, C.z + 0.09, 0.5, 0.86, 0.93, 1); } // three big glassy tubes (a deeper teal so they read on the pale wall)
    pS(L.iClap, C.x + 0.4 * swing, C.y - 0.38, C.z + 0.1, 0.5, 0.32, 0.18, still ? 1 : 0.95); // the wooden clapper that strikes them
    pM(L.iGlint, C.x, C.y - 0.2, C.z + 0.1, 1, 1, 0.9, 0.12 + 0.6 * Math.abs(swing)); // a soft glint that swells when it rings
    pG(L.iChimeG, C.x, C.y - 0.2, C.z + 0.14, 1, 0.9, 0.6, still ? 0 : ring * 0.45);
    for (let i = 0; i < 4; i++) { const r = still || ring < 0.04 ? 0 : ring * Math.max(0, 0.5 + 0.5 * Math.sin(t * 13 + i * 1.7)); const an = i * 1.57 + 0.4 + t * 0.6; pS(L.iRing + i, C.x + Math.cos(an) * (0.35 + 0.3 * (1 - ring)), C.y - 0.2 + Math.sin(an) * (0.35 + 0.3 * (1 - ring)), C.z + 0.12, 1, 0.97, 0.8, r); }
    out.gust = 0;
    for (let i = 0; i < L.nGust; i++) { const q = still || aa < 0 ? -1 : (aa - 0.12 * i) / GUST; if (q < 0 || q > 1) { pS(L.iGust + i, 0, -200, 0, 0, 0, 0, 0); continue; } out.gust = 1;
      pS(L.iGust + i, C.x - 4.5 + 9 * q, C.y - 1.3 + 0.6 * Math.sin(q * 6 + i * 2) + 0.3 * i * q, C.z + 1.2 + 0.4 * i - 0.2 * i * q, i % 2 ? 0.86 : 0.45, i % 2 ? 0.62 : 0.78, i % 2 ? 0.16 : 0.2, Math.sin(q * Math.PI) * 0.95); } // leaves sweep across the deck on the gust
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
  // ---- the shooting star (pass 16: a bigger head with two glows, a longer tail, a slower fall, a flash and a wider burst, a three-note shimmer) ----
  let starRang = -1; let starNote = 0; let anchor = null;
  function star(t, f, cat, gate) {
    const off = () => { hideS(L.iStar, L.nStar); hideS(L.iWish, L.nWish); pM(L.iHead, 0, -200, 0, 0, 0, 0, 0); for (let i = 0; i < L.nTailM; i++) pM(L.iTailM + i, 0, -200, 0, 0, 0, 0, 0); for (let i = 0; i < 3; i++) pM(L.iWishM + i, 0, -200, 0, 0, 0, 0, 0); pG(L.iStarG, 0, -200, 0, 0, 0, 0, 0); pG(L.iStarG2, 0, -200, 0, 0, 0, 0, 0); out.star = 0; };
    if (still) return off();
    const k = Math.floor(t / STAR.every); const a = t - k * STAR.every - (12 + 90 * hx(k, 991)); const clear = f.rh.night > 0.8 && gate.visitor > 0;
    if (hx(k, 990) >= 0.5 || a < 0 || a > STAR.last || !clear) { anchor = null; return off(); }
    if (anchor === null && cat.ok) anchor = { x: cat.x, y: cat.y, z: cat.z }; if (anchor === null) return off(); // it falls where she is, a few steps ahead of her, so it is always close enough to see (a far star would be a speck)
    const u = a / STAR.fall; const x = anchor.x - 3 + 6 * u; const y = anchor.y + 9.5 - 4.5 * u; const sz = anchor.z - 4; out.star = u < 1 ? 1 : 0;
    const head = u < 1 ? sm(u * 8) * (1 - sm((u - 0.85) / 0.15)) : 0; pM(L.iHead, x, y, sz, 1, 0.97, 0.85, head);
    pG(L.iStarG, x, y, sz, 0.85, 0.9, 1, head * 0.9); pG(L.iStarG2, x - 0.5, y + 0.5, sz, 1, 0.95, 0.75, head * 0.6); // a cool glow on the head and a warm one just behind it
    for (let i = 0; i < L.nStar; i++) pS(L.iStar + i, x - 0.3 * (i + 1), y + 0.2 * (i + 1), sz, 0.92, 0.95, 1, head * Math.max(0.15, 0.95 - 0.08 * i)); // the long tail of the streak
    for (let i = 0; i < L.nTailM; i++) pM(L.iTailM + i, x - TAILM[Math.min(4, i)] - 0.5 * Math.max(0, i - 4), y + 0.6 * TAILM[Math.min(4, i)] + 0.3 * Math.max(0, i - 4), sz, 0.85, 0.9, 1, head * (0.95 - 0.11 * Math.min(i, 5))); // big soft orbs down the tail, the first two packed tight behind the head so it burns brighter
    const w = a - STAR.fall; const dur = 3; const flash = w > 0 && w < 1 ? Math.sin(w * Math.PI) : 0; const fx = anchor.x + 3; const fy = anchor.y + 5;
    if (flash > 0) pG(L.iStarG2, fx, fy, sz, 1, 0.92, 0.65, flash * 0.8); // a flash where it fades
    for (let i = 0; i < 3; i++) { const q1 = (w - 0.15 * i) / 1.6; if (w < 0 || q1 < 0 || q1 > 1) pM(L.iWishM + i, 0, -200, 0, 0, 0, 0, 0); else { const an = i * 2.1 + 1; pM(L.iWishM + i, fx + Math.cos(an) * 0.7 * q1, fy + Math.sin(an) * 0.6 * q1, sz, 1, 0.88, 0.45, Math.sin(q1 * Math.PI) * 0.9); } } // three big gold stars of the wish
    for (let i = 0; i < L.nWish; i++) { const q0 = (w - 0.12 * i) / dur; if (w < 0 || q0 < 0 || q0 > 1) { pS(L.iWish + i, 0, -200, 0, 0, 0, 0, 0); continue; } const an = i * 2.4 + 0.5; pS(L.iWish + i, fx + Math.cos(an) * 1.1 * q0, fy + Math.sin(an) * 0.9 * q0 - 0.5 * q0 * q0, sz, 1, 0.9, 0.6, Math.sin(q0 * Math.PI) * 0.95); } // a wide wish of sparkles where it fades
    if (starRang !== k) { starRang = k; starNote = 0; } const notes = [78, 85, 90]; const at = [0, 0.45, 0.95];
    while (starNote < 3 && w >= at[starNote] - 0.2 && voice) { voice.chime(notes[starNote], 2.2 - 0.3 * starNote); starNote++; }
  }
  // ---- the woodpecker on the oak ----
  let woodBurst = -1; let woodFled = -1;
  function wood(t, f, cat, gate) {
    const i0 = L.iWood; const off = () => { pM(i0, 0, -200, 0, 0, 0, 0, 0); pM(i0 + 1, 0, -200, 0, 0, 0, 0, 0); pM(i0 + 2, 0, -200, 0, 0, 0, 0, 0); pM(i0 + 3, 0, -200, 0, 0, 0, 0, 0); pM(i0 + 4, 0, -200, 0, 0, 0, 0, 0); hideS(L.iChip, 2); out.wood = 0; };
    if (still) return off();
    const k = Math.floor(t / WOOD.every); const a = t - k * WOOD.every - (6 + 30 * hx(k, 1001)); const day = sm((f.rh.noon + 0.6 * f.rh.dawn + 0.6 * f.rh.gold - 0.3) / 0.4) * (1 - f.rh.night);
    if (hx(k, 1000) >= 0.6 || a < 0 || a > WOOD.last || day < 0.05 || gate.visitor <= 0) return off();
    if (dist(cat, WOOD.x, WOOD.z) < 3.2) woodFled = k; const gone = woodFled === k ? 1 : 0; // she comes close and it flits away for this visit
    const v = sm(a / 0.6) * (1 - sm((a - (WOOD.last - 1.5)) / 1.5)) * day * (1 - gone); out.wood = v; if (v < 0.02) return off();
    const ph = (a % 2.6); const tapping = ph < 1.1; const bob = tapping ? Math.max(0, Math.sin(ph * 14 * Math.PI)) : 0; const burst = Math.floor(a / 2.6);
    if (tapping && burst !== woodBurst) { woodBurst = burst; if (voice && cat.ok && dist(cat, WOOD.x, WOOD.z) < 16) voice.tap?.(burst); }
    const x = WOOD.x; const z = WOOD.z; const y = WOOD.y; const lean = 0.07 * bob; const tilt = tapping ? 0.04 : 0;
    pM(i0, x + 0.02, y, z + 0.02 + tilt, 0.1, 0.1, 0.13, v); pM(i0 + 3, x + 0.02, y - 0.1, z + 0.03 + tilt, 0.1, 0.1, 0.13, v); pM(i0 + 1, x + 0.08, y - 0.05, z + 0.1 + tilt, 0.93, 0.9, 0.8, v * 0.9); pM(i0 + 2, x - 0.02, y + 0.2, z + 0.06 - lean, 0.92, 0.12, 0.1, v); pM(i0 + 4, x - 0.02, y + 0.17, z + 0.07 - lean, 0.95, 0.15, 0.1, v); // dark back, pale breast, a red cap
    for (let i = 0; i < 2; i++) { const c = tapping && bob > 0.3 ? bob : 0; const q = fr(a * 7 + i * 0.5); pS(L.iChip + i, x + (i ? 0.2 : -0.22) * (0.4 + q), y + 0.15 - 0.4 * q, z + 0.2 + 0.1 * q, 0.85, 0.72, 0.5, c * (1 - q)); } // wood chips flicked out
  }
  // ---- an acorn drops ----
  let acornK = -1; let acornAt = null; let tokked = -1;
  function acorn(t, f, cat, gate) {
    const i0 = L.iAcorn; const off = () => { pM(i0, 0, -200, 0, 0, 0, 0, 0); hideS(L.iPuff, 3); out.acorn = 0; acornAt = null; };
    if (still) return off();
    const k = Math.floor(t / ACORN.every); const a = t - k * ACORN.every - (14 + 40 * hx(k, 1011));
    if (hx(k, 1010) >= 0.5 || a < 0 || a > ACORN.last || f.rh.night > 0.6 || gate.visitor <= 0) return off();
    if (acornK !== k) { if (!cat.ok) return off(); acornK = k; acornAt = { x: cat.x + 0.7 * (hx(k, 1012) - 0.5) * 2, y: cat.y, z: cat.z - 1.2 }; } if (!acornAt) return off();
    const A = acornAt; const fall = 1.4; const u = a / fall; let y; if (a < fall) y = A.y + 0.12 + 4.5 * (1 - u * u); else { const b = a - fall; const h = 0.5 * Math.exp(-b * 3.2) * Math.abs(Math.sin(b * 8)); y = A.y + 0.12 + h; }
    const v = a < ACORN.last - 2 ? 1 : 1 - sm((a - (ACORN.last - 2)) / 2); out.acorn = v; pM(i0, A.x, y, A.z, 0.72, 0.5, 0.25, v);
    if (a >= fall && tokked !== k) { tokked = k; if (voice) voice.tok?.(k); }
    const b = a - fall; for (let i = 0; i < 3; i++) { const q = b >= 0 && b < 1 ? b : -1; if (q < 0) pS(L.iPuff + i, 0, -200, 0, 0, 0, 0, 0); else pS(L.iPuff + i, A.x + (i - 1) * 0.3 * q, A.y + 0.15 + 0.4 * q, A.z + 0.1 * (i - 1) * q, 0.9, 0.82, 0.62, (1 - q) * 0.8); } // a puff of dust where it lands
  }
  // ---- a blue bird hops along the second bridge's rail ----
  let birdFled = -1; let fleeAt = 0; let chirpAt = -99;
  function bluebird(t, f, cat, gate) {
    const i0 = L.iBird; const off = () => { pM(i0, 0, -200, 0, 0, 0, 0, 0); pM(i0 + 1, 0, -200, 0, 0, 0, 0, 0); hideS(L.iBirdS, 2); out.bird = 0; };
    if (still) return off();
    const k = Math.floor(t / BLUEBIRD.every); const a = t - k * BLUEBIRD.every - (5 + 25 * hx(k, 1021)); const day = sm((f.rh.noon + 0.7 * f.rh.dawn + 0.5 * f.rh.gold - 0.3) / 0.4) * (1 - f.rh.night);
    if (hx(k, 1020) >= 0.55 || a < 0 || a > BLUEBIRD.last || day < 0.05 || gate.visitor <= 0) return off();
    const p = 0.36 + 0.02 * Math.floor(a * 0.8) + 0.0; railAt(BLUEBIRD.line, p, 0, live);
    if (birdFled !== k && dist(cat, live.x, live.z) < 2.6 && Math.abs(cat.y - live.y) < 2.5) { birdFled = k; fleeAt = a; }
    const fl = birdFled === k ? a - fleeAt : -1; if (fl > 2) return off();
    const hop = fl >= 0 ? 0 : Math.abs(Math.sin(a * 2.5 * Math.PI)) * 0.1; const fly = fl >= 0 ? fl : 0; const v = (sm(a / 0.5) * (1 - sm((a - (BLUEBIRD.last - 1.5)) / 1.5)) * day) * (fl >= 0 ? 1 - sm(fl / 2) : 1); out.bird = v; if (v < 0.02) return off();
    const x = live.x + 2.4 * fly; const y = live.y + 0.12 + hop + 1.4 * fly; const z = live.z - 1.2 * fly; const wing = fl >= 0 ? 0.06 * Math.sin(t * 40) : 0;
    pM(i0, x, y, z, 0.22, 0.46, 0.88, v); pM(i0 + 1, x + 0.02, y - 0.05, z + 0.07, 0.98, 0.88, 0.3, v * 0.95); // blue back, yellow belly
    pS(L.iBirdS, x - 0.12, y + 0.05 + wing, z, 0.14, 0.3, 0.6, v); pS(L.iBirdS + 1, x + 0.1, y + 0.1, z + 0.02, 0.32, 0.55, 0.95, v); // tail and head
    if (fl < 0 && t - chirpAt > 4 && voice && cat.ok && dist(cat, live.x, live.z) < 14) { chirpAt = t; voice.bird(k + Math.floor(a)); }
  }
  // ---- the bridge eases under her: a rope's slow creak ----
  let ropeAt = 5; let ropes = 0; const q = { p: 0, d: 0, y: 0 };
  function rope(t, cat, gate) {
    if (still || !voice || !bridgeAt || !cat.ok || gate.visitor <= 0 || t < ropeAt) return;
    for (let li = 0; li < 2; li++) { bridgeAt(li, cat.x, cat.z, q); if (q.d < 0.7 && Math.abs(cat.y - q.y) < 1.2 && q.p > 0.2 && q.p < 0.85) { ropes++; ropeAt = t + 14 + 10 * hx(ropes, 1031); voice.rope?.(ropes); return; } }
  }
  return { out, draw(t, f, gates, cat) { nap(t, f, cat); chime(t, f, cat, gates); lady(t, f, cat, gates); mouse(t, f, cat); moth(t, f); dew(t, f); star(t, f, cat, gates); wood(t, f, cat, gates); acorn(t, f, cat, gates); bluebird(t, f, cat, gates); rope(t, cat, gates); } };
}
