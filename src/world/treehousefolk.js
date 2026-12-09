// THE TREEHOUSE VILLAGE: BEAUTY PASS 14 (2026-11-28), villagers, sound and surprises. NET ZERO triangles, no mesh, no caster, no new Points: every slot below is one more slot of the three pooled Points
// treehousefest.js already makes (sparkles S, friends M, soft glows G), so this file is only the plan and the per-frame numbers. Part of the lazy story stage. Flat painted dots only, like the windows' figures.
//   * THE LITTLE PEOPLE AND THEIR RHYTHM (the day-part comes from the walk's clock, ctx.hour first): a BAKER at the Bakery's oven who bends to the glowing door, draws out a tray of loaves with a puff of steam
//     and a few warm scent notes drifting up (mornings and days, not at night); two KIDS on rope swings under the Bookshop deck (days and dusk); a LANTERN-LIGHTER who makes the evening round of both bridges,
//     and the strings of little lanterns light up behind him one by one; and each of them waves politely, once, when she passes close (then not again for a good while).
//   * SURPRISES, each rare, calm and visual only: a HEDGEHOG that crosses a rope bridge very slowly (dusk and the night, it curls up if she comes close), a paper lantern BALLOON that drifts up from the Crown deck at dusk,
//     and on some walks a hidden KNOTHOLE POST OFFICE in a friend tree where a small letter pops out now and then when she is near. Nothing to pick up, nothing that blocks.
// Reduced motion: the baker, the kids and the little office stand still, the bridge strings are all lit, no lighter, no hedgehog, no balloon, no letter; the picture is the same at every hour.
// Pure numbers: the hour and the walk's time come in, no clock is read here.
import * as P from './treehouseplan.js';

/** @typedef {{ x: number, y?: number, z: number, ok?: boolean }} Cat */
/** @typedef {{ night: number, gold: number, noon: number }} RH */
/** @typedef {{ dusk: number, rh: object | null, lit?: (b: number, p: number) => number }} Frame */
/** @typedef {{ steam: number, scent: number, post: boolean, iBaker: number, iSteam: number, iScent: number, iKid: number, iLight: number, iHedge: number, iBalloon: number, iPost: number, iPane: number, s: number, m: number, g: number, p: number }} Layout */
/** @typedef {{ pos: Float32Array, col: Float32Array }} Buf */
/** @typedef {{ S: Buf, M: Buf, G: Buf, P: Buf, put(pts: Buf, i: number, x: number, y: number, z: number, r: number, g: number, b: number, a: number): void, base: { s: number, m: number, g: number }, L: Record<string, number>, still: boolean, railAt: (b: number, p: number, off: number, out: { x: number, y?: number, z: number }) => void, ground?: { y?: (x: number, z: number) => number }, jobFlags?: { kids?: boolean, quiet?: boolean, owl?: unknown }, windows: { x: number, y: number, z: number }[] }} FolkHost */
const TAU = Math.PI * 2;
const fr = (/** @type {number} */ v) => v - Math.floor(v);
const sm = (/** @type {number} */ u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
const hx = (/** @type {number} */ i, /** @type {number} */ k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export const WAVE = Object.freeze({ reach: 4.5, len: 2.4, gap: 26 }); // a villager waves when she is within `reach` metres, for `len` seconds, then not again for `gap` seconds
export const BRIDGE_SECS = 90; // the lighter takes this long over each bridge
export const BAKE = 36; // seconds between two trays
export const HEDGE = Object.freeze({ every: 200, last: 100 });
export const BALLOON = Object.freeze({ every: 130, last: 56, rise: 10 });
const BAKERY = /** @type {NonNullable<ReturnType<typeof P.deckOf>>} */ (P.deckOf('bakery')); const BOOKS = /** @type {NonNullable<ReturnType<typeof P.deckOf>>} */ (P.deckOf('books')); const CROWN = /** @type {NonNullable<ReturnType<typeof P.deckOf>>} */ (P.deckOf('crown'));
export const BAKER = (() => { const h = /** @type {NonNullable<typeof BAKERY.hut>} */ (BAKERY.hut); return { x: h.x - 0.75, y: BAKERY.y, z: h.z + Math.sqrt(h.r * h.r - 0.5625) + 0.55 }; })(); // in front of the hut's face, left of the door (the stairs are on its right)
export const OVEN = (() => { const h = /** @type {NonNullable<typeof BAKERY.hut>} */ (BAKERY.hut); return { x: h.x - 1.4, y: BAKERY.y + 0.45, z: h.z + Math.sqrt(h.r * h.r - 1.96) + 0.12 }; })();
export const KIDS = Object.freeze([7.3, 8.6].map((x) => Object.freeze({ x, y: BOOKS.y - P.DECK_THICK - 0.03, z: BOOKS.z + BOOKS.d / 2 + 0.05, len: 1.5 }))); // two seats hung from the Bookshop deck's front edge
export const POST_TREE = Object.freeze({ x: P.OAK.x, z: P.OAK.z, r: P.OAK.r * 0.98, ux: 0.6, uz: 0.8, h: 1.35 }); // the knot is low on the oak's south-east face, away from the friend's own hollow (treehousenight.js)
const BALLOON_AT = Object.freeze({ x: 2.4, y: CROWN.y + 1.0, z: CROWN.z + 1.4 });
const WIND = Object.freeze({ x: 0.8, z: 0.6 });

/** the slots the plan wants (post: this walk has the little post office). Layout in each Points follows `layout`. */
export function planFolk(/** @type {{ n: (c: number) => number, post?: unknown }} */ { n, post }) {
  const L = /** @type {Layout} */ ({ steam: n(6), scent: n(4), post: !!post });
  let s = 0; const at = (/** @type {number} */ c) => { const v = s; s += c; return v; };
  L.iBaker = at(5); L.iSteam = at(L.steam); L.iScent = at(L.scent); L.iKid = at(10); L.iLight = at(4); L.iHedge = at(7); L.iBalloon = at(1); L.iPost = L.post ? at(8) : -1; L.iPane = at(3);
  L.s = s; L.m = 3; L.g = L.post ? 4 : 3; L.p = 4; // p: the painted villagers (baker, two kids, lighter), one sprite each, in the folk Points
  return L;
}

/** createFolk(h) -> { draw(t, f, gates, cat), out }. h: { S, M, G, put, base: { s, m, g }, L, still, railAt, ground, jobFlags? }; f: { dusk, rh }; cat: { x, y, z, ok } */
export function createFolk(/** @type {FolkHost} */ h) {
  const { S, M, G, P: PF, put, base, L, still, railAt } = h; const FL = P.RAIL_H + 0.03; const live = { x: 0, y: 0, z: 0 };
  const pS = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, a = 1) => put(S, base.s + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pM = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, a = 1) => put(M, base.m + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pF = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, a = 1) => put(PF, i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const pG = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, a = 1) => put(G, base.g + i, x, y, z, r, g, b, Math.max(0, Math.min(1, a)));
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (h.ground?.y ? h.ground.y(x, z) : 0);
  const out = { lighter: 0, round: 0, lit: /** @type {(b: number, p: number) => number} */ (() => 1), hedge: 0, balloon: 0, post: 0 };
  // ---- waving ----
  const wv = Array.from({ length: 6 }, () => ({ t0: -99, next: 0 }));
  const waveAt = (/** @type {number} */ i, /** @type {number} */ t, /** @type {number} */ d) => { const w = wv[i]; if (t >= w.next && d < WAVE.reach) { w.t0 = t; w.next = t + WAVE.gap; } const a = t - w.t0; return a >= 0 && a < WAVE.len ? sm(a / 0.3) * (1 - sm((a - (WAVE.len - 0.4)) / 0.4)) : 0; };
  const dist = (/** @type {Cat} */ cat, /** @type {number} */ x, /** @type {number} */ z) => (cat.ok ? Math.hypot(cat.x - x, cat.z - z) : 99);
  // ---- the baker (a painted villager sprite; a few soft dots for the oven, the tray, the steam and the waving paw) ----
  const hidePaw = (/** @type {number} */ i0) => { pS(i0, 0, -200, 0, 0, 0, 0, 0); pS(i0 + 1, 0, -200, 0, 0, 0, 0, 0); };
  const paw = (/** @type {number} */ i0, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ sw, /** @type {number[]} */ c) => { pS(i0, x, y + 0.06 * Math.abs(sw), z, c[0], c[1], c[2], w); pS(i0 + 1, x + 0.06, y + 0.1 + 0.06 * Math.abs(sw), z, c[0], c[1], c[2], w); }; // two overlapping dots read as a raised paw
  const FUR = [0.95, 0.68, 0.38];
  function baker(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {Cat} */ cat) {
    const present = still ? 1 : 1 - /** @type {RH} */ (f.rh).night; const B = BAKER; const O = OVEN; const i0 = L.iBaker;
    if (present < 0.02) { for (let i = 0; i < 5; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); pF(0, 0, -200, 0, 0, 0, 0, 0); pG(0, 0, -200, 0, 0, 0, 0, 0); for (let i = 0; i < L.steam + L.scent; i++) pS(L.iSteam + i, 0, -200, 0, 0, 0, 0, 0); return; }
    const u = still ? 0.4 : fr(t / BAKE); const lean = still ? 0 : sm(u / 0.06) * (1 - sm((u - 0.3) / 0.06)); const door = still ? 0.5 : sm(u / 0.05) * (1 - sm((u - 0.3) / 0.08));
    const bx = B.x - 0.45 * lean; const by = B.y; const bz = B.z - 0.25 * lean; const w = still ? 0 : waveAt(0, t, dist(cat, B.x, B.z)); const sw = Math.sin(t * 9) * 0.12;
    pF(0, bx, by + 0.42 + 0.04 * w * Math.abs(sw), bz, 1, 1, 1, present); // the baker: a painted cat in a blue coat and a cream apron
    const hold = still ? 1 : sm((u - 0.2) / 0.08) * (1 - sm((u - 0.78) / 0.08)); // the tray: from the oven's mouth to her hands, then away
    const trX = O.x + (bx - 0.34 - O.x) * hold; const trY = O.y + (by + 0.62 - O.y) * hold; const trZ = O.z + (bz + 0.32 - O.z) * hold;
    const tk = present * Math.max(sm((u - 0.22) / 0.04), hold) * (still ? 1 : 1 - sm((u - 0.8) / 0.06));
    pS(i0 + 2, trX - 0.09, trY, trZ, 0.7, 0.42, 0.18, tk); pS(i0 + 3, trX + 0.09, trY, trZ, 0.62, 0.36, 0.14, tk); // the loaves, two golden-brown rolls
    if (w > 0.01) paw(i0, bx + 0.4, by + 0.95 + 0.3 * w, bz + 0.1, present * w, sw, FUR); else hidePaw(i0);
    pS(i0 + 4, O.x, O.y, O.z, 1, 0.55, 0.15, present * (0.15 + 0.85 * door)); // the oven's mouth, glowing when the door is open
    pG(0, O.x, O.y + 0.05, O.z + 0.05, 1, 0.6, 0.22, present * (0.15 + 0.6 * door));
    const pu = still ? 0.6 : Math.max(0, (u - 0.22) * BAKE); // seconds since the tray came out
    for (let i = 0; i < L.steam; i++) { const a = still ? i / L.steam * 1.6 : pu - 0.18 * i; const k = a > 0 && a < 2.4 ? a / 2.4 : -1;
      if (k < 0) pS(L.iSteam + i, 0, -200, 0, 0, 0, 0, 0); else pS(L.iSteam + i, trX + 0.12 * Math.sin(k * 7 + i * 2), trY + 0.15 + 0.9 * k, trZ + 0.1 * Math.cos(k * 5 + i), 0.97, 0.97, 0.99, present * Math.sin(k * Math.PI) * 0.8); }
    for (let i = 0; i < L.scent; i++) { const a = still ? 0.35 + i * 0.22 : pu - 0.5 - 1.1 * i; const k = a > 0 && a < 7 ? a / 7 : -1; // a few warm scent notes that drift up and away over the Bakery
      if (k < 0) pS(L.iScent + i, 0, -200, 0, 0, 0, 0, 0); else pS(L.iScent + i, trX + 0.5 * k + 0.25 * Math.sin(k * 11 + i * 1.7), trY + 0.5 + 2.4 * k, trZ + 0.3 * Math.cos(k * 8 + i), 1, 0.75 - 0.1 * (i % 2), 0.3, present * Math.sin(k * Math.PI) * 0.9); }
  }
  // ---- the kids on the swings ----
  function kids(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {Cat} */ cat) {
    const present = still ? 1 : (1 - /** @type {RH} */ (f.rh).night) * (1 - 0.3 * /** @type {RH} */ (f.rh).gold);
    const away = h.jobFlags?.kids ? 0 : 1; // a place job (src/jobs/places/treehouse.js): the job's own kid stands in for these two, so the painted ones sit out (the ropes stay, empty)
    for (let k = 0; k < 2; k++) {
      const K = KIDS[k]; const i0 = L.iKid + 5 * k; const th = still ? 0.28 * (k ? -1 : 1) : (0.34 + 0.2 * Math.sin(t * 0.13 + k)) * Math.sin(TAU * t / (3.3 + 0.5 * k) + 1.9 * k); const c = Math.cos(th); const s = Math.sin(th);
      const sx = K.x; const sy = K.y - K.len * c; const sz = K.z + K.len * s;
      pS(i0, sx, K.y - K.len * 0.35 * c, K.z + K.len * 0.35 * s, 0.5, 0.36, 0.22, 0.95 * present); pS(i0 + 1, sx, K.y - K.len * 0.7 * c, K.z + K.len * 0.7 * s, 0.5, 0.36, 0.22, 0.95 * present); // the rope
      const tint = k ? [0.75, 0.95, 0.85] : [1, 0.82, 0.9]; pF(1 + k, sx, sy + 0.36, sz + 0.05 * s, tint[0], tint[1], tint[2], present * away); // the kid, a painted cat tinted pink or green
      const w = still || !away ? 0 : waveAt(1 + k, t, dist(cat, K.x, K.z)); const sw = Math.sin(t * 10 + k) * 0.1;
      if (w > 0.01) paw(i0 + 2, sx + (k ? 0.34 : -0.34), sy + 0.7 + 0.3 * w, sz + 0.05 * s, present * w, sw, FUR); else hidePaw(i0 + 2);
    }
  }
  // ---- the lantern-lighter ----
  let t0 = /** @type {number | null} */ (null); let late = false; let prog = 0;
  function lighter(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {Cat} */ cat) {
    const i0 = L.iLight; const hide = () => { for (let i = 0; i < 4; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); pF(3, 0, -200, 0, 0, 0, 0, 0); pG(1, 0, -200, 0, 0, 0, 0, 0); out.lighter = 0; };
    if (still) { out.lit = () => 1; out.round = 0; return hide(); }
    const dusk = f.dusk;
    if (t0 === null && !late && dusk >= 0.1) { if (dusk >= 0.95) late = true; else t0 = t; }
    prog = t0 === null ? 0 : Math.min(2, (t - t0) / BRIDGE_SECS); const going = t0 !== null && prog < 2 && dusk > 0.05;
    const done = late || (t0 !== null && prog >= 2); const idle = t0 === null && !late; // idle: by day, the strings stay as they were
    out.round = going ? 1 : 0; out.lit = (b, p) => (idle || done ? 1 : sm((prog - (b + p)) * 14 + 0.5));
    if (!going) return hide();
    const b = prog >= 1 ? 1 : 0; const p = (b ? prog - 1 : prog) * 0.9 + 0.05; railAt(b, p, 0.0, live); const fy = live.y - FL; const a = sm(p * 12) * (1 - sm((p - 0.88) * 12)); out.lighter = a;
    const bob = 0.03 * Math.abs(Math.sin(t * 5)); const x = live.x; const z = live.z;
    pF(3, x, fy + 0.42 + bob, z, 0.7, 0.72, 0.95, a); // the lighter: a painted cat in a dusky coat
    pS(i0, x + 0.4, fy + 0.7, z, 0.45, 0.3, 0.16, a); pS(i0 + 1, x + 0.4, fy + 0.95, z, 0.45, 0.3, 0.16, a); // the lighting pole
    pS(i0 + 2, x + 0.4, fy + 1.3, z, 1, 0.78, 0.35, a * (0.8 + 0.2 * Math.sin(t * 9))); pG(1, x + 0.4, fy + 1.3, z, 1, 0.7, 0.28, a * 0.6); // the little flame
    const w = waveAt(3, t, dist(cat, x, z)); if (w > 0.01) paw(i0 + 3, x - 0.4, fy + 0.95 + 0.3 * w, z + 0.1, a * w, Math.sin(t * 10), FUR); else pS(i0 + 3, 0, -200, 0, 0, 0, 0, 0);
  }
  // ---- the surprises ----
  function hedgehog(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {Cat} */ cat, /** @type {number} */ gate) {
    const i0 = L.iHedge; const off = () => { for (let i = 0; i < 7; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); out.hedge = 0; };
    if (still) return off();
    const k = Math.floor(t / HEDGE.every); const a = t - k * HEDGE.every - (25 + 60 * hx(k, 932));
    if (hx(k, 931) >= 0.62 || a < 0 || a > HEDGE.last || /** @type {RH} */ (f.rh).noon > 0.6 || gate <= 0) return off();
    const li = hx(k, 933) < 0.5 ? 0 : 1; const dir = hx(k, 934) < 0.5 ? 1 : -1; const u = a / HEDGE.last; const p = dir > 0 ? 0.12 + 0.76 * u : 0.88 - 0.76 * u;
    railAt(li, p, 0.28, live); const fy = live.y - FL; const v = sm(a / 4) * (1 - sm((a - (HEDGE.last - 5)) / 5)) * Math.min(1, gate); out.hedge = v;
    const curl = cat.ok && Math.hypot(cat.x - live.x, cat.z - live.z) < 2.3 ? 1 : 0; const wob = curl ? 0 : 0.015 * Math.sin(t * 6);
    const hxv = live.x; const hzv = live.z; const q = { x: 0, z: 0 }; railAt(li, p + 0.02 * dir, 0.28, q);
    const dx = q.x - hxv; const dz = q.z - hzv; const d = Math.hypot(dx, dz) || 1;
    for (let j = 0; j < 3; j++) pS(i0 + j, hxv + (dx / d) * (0.06 - 0.14 * j), fy + 0.22 + wob + 0.03 * (j === 1 ? 1 : 0), hzv + (dz / d) * (0.06 - 0.14 * j), 0.3, 0.2, 0.12, v); // the round dark-brown back (dots overlap so it reads solid)
    pS(i0 + 3, hxv + (dx / d) * 0.3, fy + 0.15, hzv + (dz / d) * 0.3, 1, 0.9, 0.75, v * (1 - curl)); // the pale snout
    for (let j = 0; j < 3; j++) pS(i0 + 4 + j, hxv + (dx / d) * (0.14 - 0.14 * j), fy + 0.42 + wob, hzv + (dz / d) * (0.14 - 0.14 * j), 0.1, 0.06, 0.04, v * 0.95); // the dark spines on top
  }
  function balloon(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {number} */ gate) {
    const i0 = L.iBalloon;
    const off = () => { pS(i0, 0, -200, 0, 0, 0, 0, 0); for (let j = 0; j < 3; j++) pM(j, 0, -200, 0, 0, 0, 0, 0); pG(2, 0, -200, 0, 0, 0, 0, 0); out.balloon = 0; };
    if (still) return off();
    const k = Math.floor(t / BALLOON.every); const a = t - k * BALLOON.every - 14; const evening = sm((Math.min(1, /** @type {RH} */ (f.rh).gold + /** @type {RH} */ (f.rh).night) - 0.3) / 0.25);
    if (hx(k, 941) >= 0.7 || a < 0 || a > BALLOON.last || evening <= 0 || gate <= 0) return off();
    const u = a / BALLOON.last; const v = sm(a / 5) * (1 - sm((a - (BALLOON.last - 12)) / 12)) * evening * Math.min(1, gate); out.balloon = v;
    const x = BALLOON_AT.x + WIND.x * 11 * u + 0.5 * Math.sin(a * 0.4); const y = BALLOON_AT.y + BALLOON.rise * u; const z = BALLOON_AT.z + WIND.z * 5 * u + 0.4 * Math.cos(a * 0.33); // out over the open side, clear of the oak's leaves
    for (let j = 0; j < 3; j++) pM(j, x, y + 0.25 + 0.3 * j, z, 1, 0.4 + 0.08 * j, 0.06 + 0.05 * j, v); pG(2, x, y + 0.55, z, 1, 0.5, 0.14, v * 0.45); // the paper lantern, a tall warm oval of three overlapping dots and a halo // the paper lantern, warm and round
    pS(i0, x, y + 0.05, z, 1, 0.9, 0.55, v * (0.85 + 0.15 * Math.sin(a * 8))); // the little flame under it
  }
  let letterAt = -99; let nextLetter = 14;
  function post(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {Cat} */ cat, /** @type {number} */ gate) {
    if (!L.post) return; const i0 = L.iPost; const T = POST_TREE; const off = () => { for (let i = 0; i < 8; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); pG(3, 0, -200, 0, 0, 0, 0, 0); out.post = 0; };
    const ux = T.ux; const uz = T.uz; const kx = T.x + ux * (T.r + 0.04); const kz = T.z + uz * (T.r + 0.04); const y0 = gy(kx, kz) + T.h;
    const near = dist(cat, kx, kz); const seen = still ? 1 : sm((15 - near) / 6);
    if (seen < 0.02) return off();
    out.post = seen;
    pS(i0, kx, y0, kz, 0.14, 0.08, 0.05, seen); pS(i0 + 7, kx + ux * 0.02, y0 + 0.06, kz + uz * 0.02, 0.14, 0.08, 0.05, seen); // the knothole, a dark round door (two dots, so it reads)
    if (still) { pS(i0 + 1, kx, y0 - 0.09, kz, 1, 0.82, 0.45, 0.5); for (let i = 2; i < 7; i++) pS(i0 + i, 0, -200, 0, 0, 0, 0, 0); pG(3, kx, y0 - 0.05, kz, 1, 0.78, 0.4, 0.3); return; }
    if (t >= nextLetter && near < 5.5 && gate > 0) { letterAt = t; nextLetter = t + 55; }
    const a = t - letterAt; const lk = a >= 0 && a < 4.5 ? sm(a / 0.5) * (1 - sm((a - 3.6) / 0.9)) : 0; // the door glows a breath and the letter pops out, flutters and goes
    pS(i0 + 1, kx, y0 - 0.09, kz, 1, 0.82, 0.45, seen * (0.15 + 0.8 * lk)); pG(3, kx, y0 - 0.05, kz, 1, 0.78, 0.4, seen * 0.45 * lk);
    const rise = sm(a / 0.9); const fl = Math.sin(a * 5);
    pS(i0 + 2, kx + ux * 0.55 * rise + 0.06 * fl, y0 + 0.55 * rise - 0.12 * Math.max(0, a - 1.2) * 0.4 + 0.04 * Math.sin(a * 9), kz + uz * 0.55 * rise, 0.99, 0.96, 0.86, seen * lk); // the letter
    pS(i0 + 3, kx + ux * 0.55 * rise + 0.06 * fl + 0.05, y0 + 0.6 * rise - 0.05 * Math.max(0, a - 1.2) * 0.4, kz + uz * 0.55 * rise, 0.85, 0.2, 0.2, seen * lk * 0.9); // its red stamp
    for (let i = 0; i < 3; i++) { const s = a - 0.1 * i; const k = s > 0 && s < 1.6 ? s / 1.6 : -1; if (k < 0) pS(i0 + 4 + i, 0, -200, 0, 0, 0, 0, 0); else pS(i0 + 4 + i, kx + ux * 0.1 * k + (hx(i, 951) - 0.5) * 0.5 * k, y0 + 0.1 + 0.4 * k, kz + uz * 0.1 * k + (hx(i, 952) - 0.5) * 0.5 * k, 1, 0.95, 0.7, seen * Math.sin(k * Math.PI) * 0.85); } // a little dust of sparkles
  }
  function panes(/** @type {number} */ t, /** @type {Frame} */ f) { // the night's windows: a bright warm pane under each figure so the window reads from the play camera
    const w = h.windows; const glow = still ? 0.8 : sm((/** @type {RH} */ (f.rh).gold + /** @type {RH} */ (f.rh).night) * 1.2);
    for (let i = 0; i < 3; i++) pS(L.iPane + i, w[i].x, w[i].y, w[i].z, 1, 0.8, 0.38, Math.min(1, 0.1 + 0.9 * glow) * (still ? 1 : 0.95 + 0.05 * Math.sin(t * 1.7 + i)));
  }
  return { out, draw(/** @type {number} */ t, /** @type {Frame} */ f, /** @type {{ visitor: number }} */ gates, /** @type {Cat} */ cat) { out.lit = out.lit ?? (() => 1); baker(t, f, cat); kids(t, f, cat); lighter(t, f, cat); hedgehog(t, f, cat, gates.visitor); balloon(t, f, gates.visitor); post(t, f, cat, gates.visitor); panes(t, f); f.lit = out.lit; } };
}
