// =============================================================================
// THE TREEHOUSE VILLAGE: BEAUTY PASS 11 (2026-11-28), seasons, festivals and surprises, round two. NET ZERO triangles, no mesh, no caster, no light, no collider, no gameplay effect.
// Three pooled Points the story stage makes once a walk (normal blend, RGBA vertex colours, so a fade is a real fade over pale decks and leaves): sparkles (small round), friends (larger round) and soft warm glows. Every slot is chosen once at the start; a frame only writes numbers into slots already there (nothing is made per frame, nothing grows).
//   THE DATE'S SEASON (treehouseseason.js, one season per walk, thinned out near a boundary): SPRING blossom drifting on the wind and two nests whose chicks open their beaks when the mother comes in;
//     SUMMER fireflies at dusk and a rope swing under the Bookshop deck with a glint on its seat; AUTUMN leaves falling over the bridges and paper lanterns hung along them; WINTER frost on the rails and warm window glow.
//   ONE GENTLE EVENT FOR EACH PART OF THE DAY (dawn, day, dusk, night) in each season, a slow 26 s moment every 70 s (dew glints, a pair of butterflies, a drift of petals or flakes, quiet twinkles).
//   SURPRISES TIED TO WHAT SHE DOES (each rare, calm, never a rule, a find or a danger; only by day, one at a time, never over the older rare surprise): a squirrel races her along a bridge rail;
//     the Crown's bell rings by itself as she crosses the middle of the high bridge; the hanging lanterns (and the swing) sway after her landing; a shy cat peeks round the big oak.
//   STORY PROPS (treehouseprops.js; drawn as real flat shapes by treehousetrim.js, 132 triangles paid for by lighter moss): a half-built treehouse model on a little table on the Bookshop deck, letters peeking out of the
//     post box, three pinned drawings on the Bookshop's wall. Here only a little sawdust rises from the model.
// Reduced motion: one still frame at time zero, no surprise, no sound. Lite: fewer of everything. The bare rung is not made at all (the caller) and the gate hides Points in one place anyway.
// Pure numbers: a hash of an index, no random number, no clock (time arrives as `t`). Stage chunk code (made by treehousecritters.js).
// =============================================================================
import * as THREE from 'three';
import * as P from './treehouseplan.js';
import { rhythm, hourOf } from './treehouseliving.js';
import { takeVoice, gate } from './treehousecaps.js';
import { planProps } from './treehouseprops.js';

const TAU = Math.PI * 2;
const fr = (v) => v - Math.floor(v);
const sm = (u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
const hx = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export const FEST = { on: true }; // the picture page switches this off for its 'before' shots
export const KEEP = Object.freeze({ high: 1, low: 0.6, lite: 0.35 });
export const CYCLE = Object.freeze({ every: 70, live: 26 }); // the day-part event: seconds between starts, seconds it lasts
export const GAPS = Object.freeze({ first: 28, squirrel: 120, bell: 100, peek: 150, land: 3 }); // seconds before the first surprise, then between two of a kind
export const SEASON_NAMES = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
const WIND = Object.freeze({ x: 0.8, z: 0.6 });

// ---- the plan: where things are (pure, from the village's own plan) ----------------------------------------------------------------------------
const D = (id) => P.deckOf(id);
const LINES = P.BRIDGE_LINES;
const CUM = LINES.map((l) => { const c = [0]; for (let i = 0; i + 1 < l.length; i++) c.push(c[i] + Math.hypot(l[i + 1].x - l[i].x, l[i + 1].z - l[i].z)); return c; });
/** a point p (0..1) along bridge li, `off` metres to its side, on the rail's top -> out { x, y, z } */
export function railAt(li, p, off, out) {
  const l = LINES[li]; const c = CUM[li]; const d = Math.min(1, Math.max(0, p)) * c.at(-1);
  let i = 0; while (i + 2 < l.length && d > c[i + 1]) i++;
  const a = l[i]; const b = l[i + 1]; const s = c[i + 1] - c[i]; const u = Math.min(1, (d - c[i]) / s);
  out.x = a.x + (b.x - a.x) * u - ((b.z - a.z) / s) * off; out.z = a.z + (b.z - a.z) * u + ((b.x - a.x) / s) * off; out.y = a.y + (b.y - a.y) * u + P.RAIL_H + 0.03;
  return out;
}
/** where (x, z) lies along bridge li: out { p 0..1 by length, d metres off the line, y the line's height there } */
export function bridgeParam(li, x, z, out) {
  const l = LINES[li]; const c = CUM[li]; let best = Infinity;
  for (let i = 0; i + 1 < l.length; i++) {
    const a = l[i]; const b = l[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u));
    if (d < best) { best = d; out.p = (c[i] + u * (c[i + 1] - c[i])) / c.at(-1); out.d = d; out.y = a.y + (b.y - a.y) * u; }
  }
  return out;
}
const WINDOWS = (() => { const b = D('bakery'); const o = D('books'); const c = D('crown'); return [
  { x: b.hut.x - b.hut.r * 0.55 - 0.12, y: b.y + b.hut.h * 0.62, z: b.hut.z + b.hut.r * 0.82 + 0.1 },
  { x: o.hut.x - o.hut.r * 0.55 - 0.12, y: o.y + o.hut.h * 0.62, z: o.hut.z + o.hut.r * 0.82 + 0.1 },
  { x: c.hut.x, y: c.y + c.hut.h * 0.62, z: c.hut.z + c.hut.r * 0.95 + 0.1 }]; })();
export const BELL = (() => { const c = D('crown'); return { x: 0, y: c.y + c.hut.h - 0.9, z: c.hut.z + c.hut.r * 0.95 + 0.28 }; })();
const FROST = (() => { // rail tops that wear frost (and dew, and a glint): each deck's north rail and both bridges
  const out = [];
  for (const k of P.DECKS) for (const f of [0.18, 0.5, 0.82]) out.push({ x: k.x - k.w / 2 + k.w * f, y: k.y + P.RAIL_H + 0.04, z: k.z - k.d / 2 });
  [0.1, 0.3, 0.5, 0.7, 0.9].forEach((p, i) => out.push(railAt(0, p, i % 2 ? 0.55 : -0.55, {})));
  [0.2, 0.5, 0.8].forEach((p, i) => out.push(railAt(1, p, i % 2 ? 0.55 : -0.55, {})));
  return out;
})();
const NEST_TREE = (() => { const a = 0.5; const r = P.OAK.r * (1 - 0.38 * (3.4 / P.OAK.h)) * 0.97 + 0.12; const f = P.FRIEND_TREES[6]; // nest 1 on the oak's face; nest 2 in a friend tree by the path in
  return [{ x: P.OAK.x + r * Math.sin(a), y: 3.4, z: P.OAK.z + r * Math.cos(a), a }, { x: f[0] + (f[2] + 0.12) * Math.sin(0.8), y: 2.3, z: f[1] + (f[2] + 0.12) * Math.cos(0.8), a: 0.8 }]; })();
const SWING = (() => { const k = D('books'); return { x: k.x + 1, y: k.y - P.DECK_THICK - 0.03, z: k.z + k.d / 2 + 0.05, len: 1.55 }; })(); // hung from the Bookshop deck's front edge
const TABLE = planProps().table; // the little table on the Bookshop deck (treehousetrim.js draws it)
const OAKPEEK = Object.freeze({ x: P.OAK.x, z: P.OAK.z, r: P.OAK.r });
const FLY_AT = Object.freeze([[-9.5, 1.9, 13.6], [0, 1.2, 17], [9, 3.3, 3.8], [-5, 0.9, 22]]);
const LANTERNS = Object.freeze([{ li: 0, p: 0.28, off: 0.55 }, { li: 1, p: 0.75, off: -0.55 }, { li: 0, p: 0.72, off: -0.55 }, { li: 1, p: 0.25, off: 0.55 }]); // the first two all year, the last two join in autumn
// What each part of the day does, in each season: [kind, r, g, b] (kind 0 dew/frost glints on the rails, 1 a pair of butterflies, 2 a slow drift, 3 quiet twinkles); parts: dawn, day, dusk, night.
export const EVENTS = Object.freeze([
  [[0, 0.8, 0.95, 1], [1, 1, 0.95, 0.55], [2, 1, 0.75, 0.82], [3, 0.95, 0.85, 0.95]],
  [[0, 0.85, 0.95, 0.85], [1, 0.45, 0.85, 0.85], [2, 1, 0.88, 0.5], [3, 0.7, 1, 0.55]],
  [[0, 1, 0.85, 0.6], [2, 0.82, 0.5, 0.2], [2, 1, 0.55, 0.2], [3, 1, 0.85, 0.55]],
  [[0, 0.95, 0.98, 1], [2, 1, 1, 1], [2, 1, 0.8, 0.4], [3, 0.7, 0.85, 1]],
]);
export const partOf = (rh) => { let b = 0; const v = [rh.dawn, rh.noon, rh.gold, rh.night]; for (let i = 1; i < 4; i++) if (v[i] > v[b]) b = i; return b; };
export const dominantOf = (w) => { let b = 0; for (let i = 1; i < 4; i++) if (w[i] > w[b]) b = i; return b; };
// ---- the creation ----------------------------------------------------------------------------------------------------------------------------
/** createFest(ctx, env) -> { update(t, dt, catPos), land(t, catPos), counts, dispose() }; env { rung, reducedMotion, season (the four weights), dotTexture, voice { chime(k, pitch), bird(k), squirrel(k) }, busy() }. */
export function createFest(ctx, env) {
  const { scene, audio = null } = ctx; const { rung, reducedMotion: still, season, voice = null } = env; const busy = env.busy ?? (() => false);
  const sd = dominantOf(season); const K = KEEP[rung]; const n = (v) => Math.max(1, Math.round(v * K));
  const fade = sm((season[sd] - 0.5) * 2); // 0 at a boundary, 1 in the middle of a season: slots thin out and come back rather than jump
  const cnt = { s: 0, m: 0, g: 0 }; const A = (k, c) => { const o = cnt[k]; cnt[k] += c; return o; };
  // allocation (offsets only; arrays below): the order matches slotsFor
  const nPet = n(26); const nFly = n(14); const nLeaf = n(18); const nFrost = Math.min(FROST.length, n(20)); const nNest = rung === 'lite' ? 1 : 2; const nLan = n(2);
  const nEv = n(8);
  const o = {};
  if (sd === 0) { o.pet = A('s', nPet); o.chick = A('s', nNest * 2); o.nest = A('m', nNest * 2); }
  if (sd === 1) { o.fly = A('s', nFly); o.rope = A('s', 4); o.glint = A('s', 1); o.seat = A('m', 1); }
  if (sd === 2) { o.leaf = A('s', nLeaf); }
  if (sd === 3) { o.frost = A('s', nFrost); o.win = A('g', 3); }
  const lanCount = nLan + (sd === 2 ? 2 : 0); o.lanBody = A('m', lanCount); o.lanCord = A('s', lanCount); o.lanG = A('g', lanCount);
  o.evS = A('s', nEv); o.evM = A('m', 2);
  o.sq = A('m', 2); o.bellRing = A('s', 6); o.bellGlint = A('m', 1); o.bellG = A('g', 1); o.peekFace = A('m', 1); o.peekS = A('s', 4);
  o.dust = A('s', 2); // (two motes of sawdust)

  const mk = (count, name, size, map, opacity = 1) => {
    const pos = new Float32Array(count * 3); const col = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) pos[i * 3 + 1] = -200;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, alphaTest: 0.02, size, sizeAttenuation: true, vertexColors: true, transparent: true, opacity, depthWrite: false, fog: true }));
    pts.name = name; pts.frustumCulled = false; pts.castShadow = pts.receiveShadow = false; Object.assign(pts.userData, { noMerge: true, noCast: true, noContactShadow: true }); scene.add(pts);
    return { pts, geo, pos, col };
  };
  const dot = env.dotTexture();
  const S = mk(Math.max(1, cnt.s), 'treehouse:festsparks', 0.3, dot); const M = mk(Math.max(1, cnt.m), 'treehouse:festfriends', 0.42, dot, 0.95); const G = mk(Math.max(1, cnt.g), 'treehouse:festglow', 1.0, dot, 0.6);
  const put = (G, i, x, y, z, r, g, b, a = 1) => { G.pos[i * 3] = x; G.pos[i * 3 + 1] = y; G.pos[i * 3 + 2] = z; G.col[i * 4] = r; G.col[i * 4 + 1] = g; G.col[i * 4 + 2] = b; G.col[i * 4 + 3] = a; };
  const away = (G, i) => { G.pos[i * 3 + 1] = -200; G.col[i * 4 + 3] = 0; };
  const awayRange = (G, i0, c) => { for (let i = i0; i < i0 + c; i++) away(G, i); };

  const rh = rhythm(0, {}); let lastClock = -99; let part = 1; let dim = 1; let nightK = 0; let dusk = 0;
  function clock(t) { // the day's four weights, read every 5 s (the walk's own clock rule)
    if (t - lastClock < 5 && lastClock >= 0) return; lastClock = t; rhythm(hourOf(ctx), rh); part = partOf(rh);
    nightK = rh.night; dim = 1 - 0.5 * rh.night; dusk = Math.min(1, rh.gold * 0.8 + rh.night);
  }
  const live = { x: 0, y: 0, z: 0 };
  const cat = { x: 0, y: 0, z: 0, ok: false, speed: 0, still: 0 };
  let swingT = -99; let swingK = 0; // her landing sets the lanterns and the swing swaying; swingK 0..1 is how hard
  const swayAt = (t) => (still ? 0 : swingK * Math.exp(-(t - swingT) / 2.4));
  const alive = (i, k) => hx(i, k) < fade; // a slot of this season shows when its own hash is under the season's strength

  // ---- the season -------------------------------------------------------------------------------------------------------------------------
  const mother = [{ u: 0 }, { u: 0 }];
  function drawSeason(t) {
    const ph = still ? 0 : t;
    if (sd === 0) {
      for (let i = 0; i < nPet; i++) { // blossom drifting on the wind, in over the village and out the far side
        const u = still ? hx(i, 3) : fr(t / (55 + 20 * hx(i, 5)) + hx(i, 3)); const a = alive(i, 11) ? Math.sin(u * Math.PI) ** 0.6 : 0;
        const pink = i % 3 === 0 ? [0.99, 0.93, 0.95] : [0.97, 0.7, 0.8];
        put(S, o.pet + i, (hx(i, 1) - 0.5) * 40 + (u - 0.5) * 34 * WIND.x + 0.5 * Math.sin(ph * 0.8 + i), 1.1 + 6.5 * hx(i, 4) + 0.5 * Math.sin(ph * 0.6 + i * 1.9), (hx(i, 2) - 0.5) * 40 + (u - 0.5) * 34 * WIND.z + 0.4 * Math.cos(ph * 0.7 + i), pink[0], pink[1], pink[2], a * 0.95);
      }
      for (let j = 0; j < nNest; j++) { // a nest on a branch with two chicks; the mother flies in, the chicks open their beaks, she leaves
        const nt = NEST_TREE[j]; const u = still ? 0.3 : fr(t / 16 + j * 0.37); const was = mother[j].u; mother[j].u = u;
        const feed = alive(j, 12) ? sm((u - 0.22) / 0.04) * (1 - sm((u - 0.4) / 0.04)) : 0; const on = alive(j, 12) ? 1 : 0;
        put(M, o.nest + j * 2, nt.x, nt.y, nt.z, 0.48, 0.34, 0.2, on); // the nest
        for (let c = 0; c < 2; c++) put(S, o.chick + j * 2 + c, nt.x + Math.cos(nt.a) * (c ? 0.07 : -0.07), nt.y + 0.07 + 0.07 * feed + (still ? 0 : 0.012 * Math.sin(t * 3 + c + j)), nt.z - Math.sin(nt.a) * (c ? 0.07 : -0.07), 1, 0.86, 0.4, on);
        let mx = 0; let my = -200; let mz = 0; let ma = 0; // she flies in from one side (u 0..0.22), feeds (to 0.4), leaves to the other (to 0.6), then is away
        if (u < 0.6) {
          const k = u < 0.22 ? 1 - sm(u / 0.22) : u < 0.4 ? 0 : sm((u - 0.4) / 0.2); const sgn = u < 0.4 ? 1 : -1; const fx = Math.cos(nt.a + 1.2); const fz = Math.sin(nt.a + 1.2);
          mx = nt.x + sgn * fx * 4.5 * k; mz = nt.z + sgn * fz * 4.5 * k; my = nt.y + 0.2 + 1.5 * k + 3.6 * k * (1 - k); ma = on * (1 - 0.2 * k);
        }
        put(M, o.nest + j * 2 + 1, mx, my, mz, 0.38, 0.55, 0.78, ma);
        if (!still && voice && was < 0.22 && u >= 0.22 && on && cat.ok && Math.hypot(cat.x - nt.x, cat.z - nt.z) < 16) voice.bird(j + 11);
      }
    } else if (sd === 1) {
      for (let i = 0; i < nFly; i++) { // fireflies low in the evening: the grass by the huts and the path in
        const c = FLY_AT[i % FLY_AT.length]; const tw = still ? 0.8 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (0.9 + 0.4 * hx(i, 5)) + i * 3)) ** 2; const q = ph * (0.3 + 0.1 * hx(i, 6));
        put(S, o.fly + i, c[0] + 1.6 * Math.sin(q + i * 2) + hx(i, 7) - 0.5, c[1] + 0.35 * Math.sin(ph * 0.5 + i), c[2] + 1.6 * Math.cos(q * 0.8 + i), 0.78, 1, 0.35, alive(i, 13) ? tw * dusk : 0);
      }
      const th = still ? 0.15 : (0.14 + 0.22 * swayAt(t)) * Math.sin(2.5 * t + 0.4); // the rope swing hangs under the Bookshop deck's edge, swaying a little in the wind
      for (let r = 0; r < 4; r++) { const f = (r + 1) / 5; put(S, o.rope + r, SWING.x, SWING.y - SWING.len * f * Math.cos(th), SWING.z + SWING.len * f * Math.sin(th), 0.55, 0.4, 0.25, 0.9); }
      const sx = SWING.x; const sy = SWING.y - SWING.len * Math.cos(th); const sz = SWING.z + SWING.len * Math.sin(th);
      put(M, o.seat, sx, sy - 0.04, sz, 0.62, 0.42, 0.22, 1);
      const gl = still ? 0.8 : sm(1 - Math.abs(fr(t / 6 + 0.3) - 0.05) / 0.07); put(S, o.glint, sx + 0.11, sy + 0.1, sz, 1, 1, 0.9, gl); // a glint on the seat now and then
    } else if (sd === 2) {
      for (let i = 0; i < nLeaf; i++) { // leaves let go over the bridges and settle on them
        const u = still ? hx(i, 3) : fr(t / (17 + 8 * hx(i, 5)) + hx(i, 3)); railAt(i % 2, hx(i, 2), 0, live);
        const c = i % 3; const a = alive(i, 14) ? sm(u * 10) * (1 - sm((u - 0.9) / 0.1)) : 0;
        put(S, o.leaf + i, live.x + 0.9 * Math.sin(u * 9 + i) + u * 1.6, live.y - 0.7 + 5.6 * (1 - u), live.z + 0.7 * Math.cos(u * 7 + i * 1.3), c === 0 ? 0.85 : c === 1 ? 0.78 : 0.62, c === 0 ? 0.62 : c === 1 ? 0.4 : 0.25, c === 0 ? 0.25 : c === 1 ? 0.18 : 0.14, a * 0.95);
      }
    } else {
      for (let i = 0; i < nFrost; i++) { // frost glinting on the rail tops
        const f = FROST[i]; const tw = still ? 0.8 : 0.3 + 0.7 * Math.max(0, Math.sin(t * 0.8 + hx(i, 4) * TAU)) ** 2;
        put(S, o.frost + i, f.x, f.y + 0.02, f.z, 0.88, 0.95, 1, alive(i, 15) ? tw : 0);
      }
      for (let w = 0; w < 3; w++) { const q = WINDOWS[w]; put(G, o.win + w, q.x, q.y, q.z, 1, 0.72, 0.35, alive(w, 16) ? Math.min(0.95, 0.28 + 0.6 * (rh.gold + rh.night)) * (still ? 1 : 0.93 + 0.07 * Math.sin(t * 1.7 + w)) : 0); }
    }
    for (let i = 0; i < lanCount; i++) { // hanging lanterns: the cord and the paper body; she lands and they swing (more of them in autumn)
      const L = LANTERNS[i]; railAt(L.li, L.p, L.off, live); const sw = swayAt(t) * Math.sin(5 * t + i * 1.7) * 0.32 + (still ? 0 : 0.03 * Math.sin(t * 0.9 + i));
      const glow = 0.55 + 0.45 * Math.min(1, rh.gold + rh.night);
      put(S, o.lanCord + i, live.x, live.y + 0.08, live.z, 0.35, 0.25, 0.18, 0.95);
      put(G, o.lanG + i, live.x + sw, live.y - 0.3 * Math.cos(sw), live.z + sw * 0.4, 1, 0.7, 0.3, 0.25 + 0.6 * glow);
      put(M, o.lanBody + i, live.x + sw, live.y - 0.3 * Math.cos(sw), live.z + sw * 0.4, 1, 0.62 + 0.15 * glow, 0.28, 0.5 + 0.5 * glow);
    }
  }
  // ---- the day-part event ---------------------------------------------------------------------------------------------------------------------
  function drawEvent(t) {
    const cyc = still ? 0.5 : (t - hx(part, 7) * 20) / CYCLE.every; const u = still ? 0.4 : ((cyc - Math.floor(cyc)) * CYCLE.every) / CYCLE.live; const w = still ? 0.8 : u >= 0 && u <= 1 ? sm(u / 0.15) * (1 - sm((u - 0.8) / 0.2)) : 0;
    const [kind, r, g, b] = EVENTS[sd][part];
    awayRange(S, o.evS, nEv); awayRange(M, o.evM, 2);
    if (w <= 0.001) return;
    if (kind === 0) for (let i = 0; i < nEv; i++) { const f = FROST[(i * 2 + part) % FROST.length]; put(S, o.evS + i, f.x, f.y + 0.05, f.z, r, g, b, w * (0.3 + 0.7 * (still ? 0.8 : Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 2))); }
    else if (kind === 1) for (let j = 0; j < 2; j++) { const q = still ? 0 : t; put(M, o.evM + j, -4 + 3 * Math.sin(q * 0.5 + j * 3), 3 + 0.6 * Math.sin(q * 1.3 + j), 12 + 2.5 * Math.cos(q * 0.37 + j * 2), r, g, b, w * (still ? 0.9 : 0.65 + 0.35 * Math.sin(q * 18 + j))); }
    else if (kind === 2) for (let i = 0; i < nEv; i++) { const a = (still ? 0 : t * 0.35) + (i * TAU) / nEv; const v = still ? i / nEv : fr(t / 14 + i / nEv); put(S, o.evS + i, Math.cos(a) * (2.4 + Math.sin(i)), 0.8 + 5 * v, 14 + Math.sin(a) * (2.4 + Math.cos(i)), r, g, b, w * Math.sin(v * Math.PI)); }
    else for (let i = 0; i < nEv; i++) put(S, o.evS + i, P.OAK.x + (hx(i, 21) - 0.5) * 22, 4 + 5 * hx(i, 22), P.OAK.z + (hx(i, 23) - 0.5) * 18 + 6, r, g, b, w * (still ? 0.8 : 0.2 + 0.8 * Math.max(0, Math.sin(t * 1.1 + i * 2.7)) ** 2));
  }
  // ---- a little sawdust rising from the half-built model (the props themselves are shapes: treehousetrim.js) --------------------------------------------
  function drawProps(t) {
    const T = TABLE;
    for (let i = 0; i < 2; i++) { const v = still ? i / 2 : fr(t / 6 + i / 2); put(S, o.dust + i, T.x + 0.2 + 0.08 * Math.sin(v * 5 + i), T.y + T.top + 0.1 + 0.55 * v, T.z, 0.95 * dim, 0.88 * dim, 0.7 * dim, Math.sin(v * Math.PI) * 0.8); }
  }
  // ---- surprises ----------------------------------------------------------------------------------------------------------------------------
  const sq = { on: false, li: 0, p: 0, dir: 1, t0: 0, rest: 0 };
  let nextSq = GAPS.first + 12; let nextBell = 0; let nextPeek = GAPS.first + 30; let sqCount = 0; let peekCount = 0;
  const pk = { on: false, t0: 0, side: 1, ux: 0, uz: 1, k: 0 }; let stillFor = 0;
  const free = (t) => !still && !busy() && gate.visitor > 0 && !sq.on && !pk.on && rh.night < 0.5 && t > GAPS.first;
  function drawSquirrel(t, dt) {
    if (!sq.on) { away(M, o.sq); away(M, o.sq + 1); return; }
    const len = CUM[sq.li].at(-1); const age = t - sq.t0; let a = 1;
    if (sq.rest === 0) { sq.p += (sq.dir * 3.4 * dt) / len; if (sq.p >= 0.96 || sq.p <= 0.04 || age > 15) { sq.p = Math.min(0.96, Math.max(0.04, sq.p)); sq.rest = t; } }
    const sitting = sq.rest > 0; if (sitting) { a = 1 - sm((t - sq.rest - 2.2) / 0.8); if (a <= 0) { sq.on = false; away(M, o.sq); away(M, o.sq + 1); return; } }
    railAt(sq.li, sq.p, 0.5, live); const hop = sitting ? 0 : 0.06 * Math.abs(Math.sin(age * 12)); const tail = sitting ? 0.05 * Math.sin(t * 5) : 0;
    put(M, o.sq, live.x, live.y + 0.07 + hop, live.z, 0.54, 0.35, 0.2, a);
    put(M, o.sq + 1, live.x - 0.04 + tail, live.y + 0.22 + hop, live.z - sq.dir * 0.0, 0.78, 0.58, 0.38, a); // bushy tail up
  }
  function drawBell(t) {
    const age = t - ringAt; const on = age >= 0 && age < 2.6;
    if (!on) { away(M, o.bellGlint); away(G, o.bellG); awayRange(S, o.bellRing, 6); return; }
    const k = sm(age / 0.3) * (1 - sm((age - 1.2) / 1.4)); put(M, o.bellGlint, BELL.x, BELL.y, BELL.z, 1, 0.9, 0.55, 0.9 * k); put(G, o.bellG, BELL.x, BELL.y, BELL.z, 1, 0.85, 0.4, 0.8 * k);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + age * 0.8; const r = 0.15 + 0.6 * sm(age / 1.8); put(S, o.bellRing + i, BELL.x + Math.cos(a) * r, BELL.y + Math.sin(a) * r * 0.9, BELL.z + 0.05, 1, 0.92, 0.6, 0.85 * (1 - sm((age - 0.4) / 2)) ); }
  }
  let ringAt = -99;
  function ring(t) {
    ringAt = t; nextBell = t + GAPS.bell;
    const ac = audio && typeof audio.getContext === 'function' && !audio.isMuted?.() ? audio.getContext() : null; // the bell's own two soft strokes (only on the walk's real audio object)
    if (!ac || !ac.createOscillator || !ac.createGain || !takeVoice(ac.currentTime, 2.6)) return;
    for (const [f, g, d] of [[262, 0.016, 2.6], [723, 0.004, 1.3]]) { const os = ac.createOscillator(); const gn = ac.createGain(); const at = ac.currentTime; os.type = 'sine'; os.frequency.value = f; gn.gain.setValueAtTime(0.0001, at); gn.gain.exponentialRampToValueAtTime(g, at + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, at + d); os.connect(gn); gn.connect(audio.getMaster?.() ?? ac.destination); os.start(at); os.stop(at + d + 0.05); }
  }
  function drawPeek(t) {
    if (!pk.on) { away(M, o.peekFace); awayRange(S, o.peekS, 4); return; }
    const age = t - pk.t0; const stay = 7.5; if (age > stay + 1.4) { pk.on = false; return; }
    if (age < stay && cat.ok && Math.hypot(cat.x - (OAKPEEK.x - pk.ux * OAKPEEK.r), cat.z - (OAKPEEK.z - pk.uz * OAKPEEK.r)) < 2.4) pk.t0 = t - stay; // shy: she comes close and it ducks back
    const k = sm(age / 1.3) * (1 - sm((age - stay) / 1.3)); const r = OAKPEEK.r; const s0 = r * 0.8; const s1 = Math.sqrt((r + 0.22) ** 2 - (0.3 * r) ** 2); const s = s0 + (s1 - s0) * k; // slides out from behind the trunk
    const px = -pk.uz * pk.side; const pz = pk.ux * pk.side; const bx = OAKPEEK.x + pk.ux * r * 0.3 + px * s; const bz = OAKPEEK.z + pk.uz * r * 0.3 + pz * s;
    const gy = ctx.ground?.y ? ctx.ground.y(bx, bz) : 0; const blink = fr(age / 2.4) < 0.07 ? 0 : 1; const ear = fr(age / 3) < 0.15 ? 0.03 * Math.sin(age * 20) : 0;
    put(M, o.peekFace, bx, gy + 0.5, bz, 0.85, 0.6, 0.35, 1);
    for (let e = 0; e < 2; e++) { const sg = e ? 1 : -1; put(S, o.peekS + e, bx + px * sg * 0.1, gy + 0.7 + (e ? ear : 0), bz + pz * sg * 0.1, 0.6, 0.4, 0.22, 1); put(S, o.peekS + 2 + e, bx + px * sg * 0.055 - pk.ux * 0.1, gy + 0.53, bz + pz * sg * 0.055 - pk.uz * 0.1, 0.25, 0.75, 0.3, blink); }
  }
  const prevP = [-1, -1]; const bpa = { p: 0, d: 0, y: 0 };
  function surprises(t) {
    if (!cat.ok) return;
    const free0 = free(t);
    for (let li = 0; li < 2; li++) { // where she is along each bridge, and which way she is going
      bridgeParam(li, cat.x, cat.z, bpa); const on = bpa.d < 0.9 && Number.isFinite(cat.y) && Math.abs(cat.y - bpa.y) < 1.2; const dp = on && prevP[li] >= 0 ? bpa.p - prevP[li] : 0;
      if (on && li === 1 && t >= nextBell && ((prevP[1] < 0.5 && bpa.p >= 0.5) || (prevP[1] > 0.5 && bpa.p <= 0.5)) && prevP[1] >= 0) ring(t); // the Crown's bell, once she crosses the middle of the high bridge
      if (on && !sq.on && free0 && t >= nextSq && cat.speed > 0.8 && Math.abs(dp) > 0.0005) { // a squirrel races her along the rail, a head start ahead
        nextSq = t + GAPS.squirrel; sqCount++;
        if (hx(sqCount, 31) <= 0.7) { const dir = dp > 0 ? 1 : -1; Object.assign(sq, { on: true, li, dir, p: Math.min(0.9, Math.max(0.1, bpa.p + dir * 0.16)), t0: t, rest: 0 }); if (voice) voice.squirrel(sqCount); }
      }
      prevP[li] = on ? bpa.p : -1;
    }
    if (!pk.on && free0 && t >= nextPeek && cat.y < 1.2 && stillFor > 1.5) {
      const dx = OAKPEEK.x - cat.x; const dz = OAKPEEK.z - cat.z; const d = Math.hypot(dx, dz);
      if (d > 5.5 && d < 13) { nextPeek = t + GAPS.peek; peekCount++; if (hx(peekCount, 41) < 0.6) Object.assign(pk, { on: true, t0: t, side: hx(peekCount, 42) < 0.5 ? -1 : 1, ux: dx / d, uz: dz / d }); }
    }
  }
  clock(0); drawSeason(0); drawEvent(0); drawProps(0); drawSquirrel(0, 0); drawBell(0); drawPeek(0); for (const Gx of [S, M, G]) { Gx.geo.attributes.position.needsUpdate = true; Gx.geo.attributes.color.needsUpdate = true; }

  let lastX = 0; let lastZ = 0; let haveLast = false;
  return {
    counts: { s: cnt.s, m: cnt.m, g: cnt.g, season: SEASON_NAMES[sd] },
    state: { sq, pk, get ringAt() { return ringAt; } },
    update(t, dt, catPos) {
      if (still) return; // one still frame was drawn at the start
      clock(t);
      if (catPos && Number.isFinite(catPos.x) && Number.isFinite(catPos.z)) {
        const mv = haveLast ? Math.hypot(catPos.x - lastX, catPos.z - lastZ) : 0; if (dt > 0 && mv < 3) cat.speed = mv / dt; // a jump of a few metres is a hop through a door, not a stride
        stillFor = cat.speed < 0.3 ? stillFor + dt : 0; cat.x = catPos.x; cat.y = catPos.y; cat.z = catPos.z; cat.ok = true; lastX = catPos.x; lastZ = catPos.z; haveLast = true;
      } else cat.ok = false;
      surprises(t);
      drawSeason(t); drawEvent(t); drawProps(t); drawSquirrel(t, dt); drawBell(t); drawPeek(t);
      for (const Gx of [S, M, G]) { Gx.geo.attributes.position.needsUpdate = true; Gx.geo.attributes.color.needsUpdate = true; }
    },
    /** she has landed: lanterns and the swing sway (harder the nearer she is), a tiny ting */
    land(t, catPos) {
      if (still || !catPos || t - swingT < GAPS.land) return;
      let d = sd === 1 ? Math.hypot(catPos.x - SWING.x, catPos.z - SWING.z) : 99;
      for (let i = 0; i < lanCount; i++) { railAt(LANTERNS[i].li, LANTERNS[i].p, 0, live); d = Math.min(d, Math.hypot(catPos.x - live.x, catPos.z - live.z)); }
      const k = sm(1 - d / 15); if (k <= 0.05) return;
      swingT = t; swingK = Math.max(0.35, k); if (voice) voice.chime(70, 1.8);
    },
    dispose() { scene.remove(S.pts, M.pts, G.pts); for (const Gx of [S, M, G]) { Gx.geo.dispose(); Gx.pts.material.dispose(); } },
  };
}
