// SNOWVILLE, BEAUTY PASS 19: A CROW IN THE SNOW AND A RED KITE. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night"); the atlas gains
// three silhouette cells (a crow walking, a crow in flight, a diamond kite), drawn by drawSmall19Cells below. Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 18 did not do (they gave her
// a cardinal, a squirrel, a dog, a mouse, a bunny, a reindeer, hares, a fox, owls, ducks and chickadees: all small, warm or pale; none was dark, none flew high):
//   (a) A CROW: the one black thing on the white. By day it struts over the snow by the baker's lane, nods at every step, pecks at a crumb, glances; when she comes close it gives one dry "kah" (a tiny low note,
//       one chime voice, no tune) and flaps up and away; it drifts back down when she has walked away. Not seen at night.
//   (b) A RED KITE tied to a stake at the sled hill's foot: it rides the wind high over the snow, swaying, its bow-tail of red and cream flicking, a dotted string sagging down to the stake. Not seen at night.
// Reduced motion = still (the crow stands on its first spot, the kite hangs steady with its string; no stride, no peck, no flight, no sway, no note); identical at every hour and date. Lite = a shorter tail and string.
// Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). Pooled: nothing grows; the note is a one-shot under the chime voice cap. Colours are darker and bluer than they look (the layer blends
// normally, so the black and the red read against the bright snow).
import * as P from './snowvilleplan.js';
import { takeVoice, soundCtx } from './snowvillesound.js';
import { DOT } from './snowvilletales.js';
export const CROW = 18; export const CROWFLY = 19; export const KITE = 20; export const CELLS = 21; // (pass 19's atlas cells: a crow walking, a crow flying, a kite; drawn facing screen-right, a negative number mirrors)

const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const SMALL19 = Object.freeze({
  crow: Object.freeze({ spots: Object.freeze([[9.2, 10.4], [10.6, 9.2], [9.2, 8.2]]), leg: 6.5, scare: 3.6, back: 7, size: 0.8, rise: 3.2, away: 4.2 }), // (the open snow east of the cocoa stall, clear of the drifts and the east cottage)
  kite: Object.freeze({ ax: 10.5, az: -7.5, dx: -3.4, dz: -1.2, high: 0.82, size: 1.25, tail: 4, tailLite: 3, line: 9, lineLite: 5 }), // (anchor at the hill's foot; `high` is a share of the village fir's own height; the kite stands off the stake by dx, dz)
});
const BLACK = [0.03, 0.035, 0.08]; const RED = [0.66, 0.07, 0.09]; const CREAM = [0.62, 0.64, 0.78]; const LINE = [0.22, 0.26, 0.42]; const SHADE = [0.36, 0.48, 0.82];

/** The crow `u` seconds into its rounds: { x, z, bob (0 .. 1 mid-stride), peck (0 .. 1 head down), spot, face (1 right, -1 left) }. Pure; still (its first spot) without motion. */
export function crowAt(u, motion = true) {
  const C = SMALL19.crow; const S = C.spots; if (!motion) return { x: S[0][0], z: S[0][1], bob: 0, peck: 0, spot: 0, face: 1 };
  const k = Math.floor(u / C.leg); const w = u / C.leg - k; const a = S[((k % 3) + 3) % 3]; const b = S[(((k + 1) % 3) + 3) % 3]; const f = sm(w / 0.45);
  const go = w < 0.45; const dir = b[0] >= a[0] ? 1 : -1;
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, bob: go ? Math.abs(Math.sin(u * 7)) : 0, peck: w > 0.55 && w < 0.9 ? Math.max(0, Math.sin(((w - 0.55) / 0.35) * Math.PI * 2)) : 0, spot: w < 0.45 ? k + 1 : k, face: dir };
}
/** The kite's rest: where the stake stands and where the kite hangs (the y of the kite is derived by the caller from the ground and the village fir). Pure. */
export function kiteSpot() { const K = SMALL19.kite; return { ax: K.ax, az: K.az, kx: K.ax + K.dx, kz: K.az + K.dz, up: P.SQUARE_FIR.h * K.high }; }

/** Draw pass 19's three cells (64 px each, from x = 18 * 64): grey levels tint the colour (white = full, darker = shade); the shapes face screen-right. */
export function drawSmall19Cells(g) {
  const gr = (v) => `rgb(${v},${v},${v})`; const E = (x, y, rx, ry, v, rot = 0) => { g.fillStyle = gr(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const L = (x0, y0, x1, y1, w, v) => { g.strokeStyle = gr(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const T = (pts, v) => { g.fillStyle = gr(v); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const at = (c, f) => { g.save(); g.translate(c * 64, 0); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); };
  at(CROW, () => { // striding: a long body sloping down to a fanned tail, a heavy head and beak, long legs
    T([15, 34, 3, 47, 7, 50, 20, 42], 225); E(30, 36, 16, 10.5, 245, 0.18); E(27, 37, 10, 6, 205, 0.1); E(46, 28, 7.5, 7, 250); T([51, 24, 63, 29, 51, 33], 235);
    L(29, 45, 27, 59, 2.6, 255); L(36, 45, 38, 59, 2.6, 255); L(24, 59, 30, 59, 2, 255); L(35, 59, 42, 59, 2, 255);
  });
  at(CROWFLY, () => { // flying: wings up in a broad M, a fanned tail, the beak ahead
    T([16, 42, 3, 50, 6, 53, 22, 46], 225); E(31, 41, 13, 7.5, 245, 0.1); E(45, 37, 6, 5.5, 250); T([49, 35, 61, 38, 49, 41], 235);
    T([24, 38, 8, 14, 16, 8, 34, 34], 215); T([33, 36, 40, 4, 52, 6, 42, 41], 245);
  });
  at(KITE, () => { // a diamond kite: a lit side and a folded side, two cross-sticks
    T([32, 2, 31, 36, 31, 61, 12, 24], 255); T([32, 2, 52, 24, 33, 61, 33, 36], 190); L(32, 3, 32, 60, 1.8, 70); L(13, 24, 51, 24, 1.8, 70); T([31, 58, 26, 63, 37, 63, 33, 58], 120);
  });
}

// ---- sound (optional: nothing without a real, unmuted audio object; one chime voice under the cap) ----------------------------------------------------------------------------------------------------
export function crowKah(audio, k = 0, gain = 1) { // one dry low "kah": a short falling note, a little rough
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.4)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'triangle'; const f0 = 420 + 30 * (k % 3);
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f0 * 0.62, now + 0.2); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.0045 * gain + 0.0001, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(now); o.stop(now + 0.3); return true;
}

export function small19Count(rung = 'high') { return createSmall19({ put: () => {}, rung, dry: true }).count; }
export function createSmall19({ put, audio = null, rung = 'high', motion = true, dry = false }) {
  const lite = rung === 'lite'; const K = SMALL19.kite; const nT = lite ? K.tailLite : K.tail; const nL = lite ? K.lineLite : K.line;
  const o = {}; let N = 0; const take = (k, c) => { o[k] = N; N += c; }; take('crow', 2); take('kite', 1 + nT + nL);
  const st = { count: N, scare: 0, away: 0, last: -1, kahs: 0, fled: 0, fx: 1, fz: 0, shown: { crow: 0, kite: 0 }, pos: { x: 0, y: 0, z: 0, kx: 0, ky: 0, kz: 0, ax: 0, ay: 0, az: 0 } };
  if (dry) return { count: N, offsets: o, state: st };
  st.vis = new Uint8Array(N); const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  const C = SMALL19.crow; const KS = kiteSpot();

  function step({ t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.28 * night : 1; const day = motion ? 1 - sm((night - 0.55) / 0.2) : 1;
    // ---- the crow
    const ci = o.crow; const c = crowAt(T, motion); const dd = Math.hypot(cx - c.x, cz - c.z);
    if (motion) {
      if (dd < C.scare) { if (st.scare < 0.05) { const l = Math.hypot(c.x - cx, c.z - cz) || 1; st.fx = (c.x - cx) / l; st.fz = (c.z - cz) / l; } st.scare = ease(st.scare, 1, 5); st.away = 0; }
      else { st.away += dt; if (st.away > C.back && dd > C.scare + 3) st.scare = ease(st.scare, 0, 0.45); }
    }
    const sc = motion ? st.scare : 0; const fly = sc > 0.06; const fl = sm(sc); const alive = (1 - sm((sc - 0.7) / 0.3)) * day;
    const sy = P.snowY(c.x, c.z); const face = fly ? (st.fx >= 0 ? 1 : -1) : c.face; const flap = fly ? 1 + 0.16 * Math.sin(T * 17) : 1;
    const x = c.x + st.fx * C.away * fl; const z = c.z + st.fz * C.away * fl; const y = sy + 0.34 + C.rise * fl + 0.035 * c.bob - 0.1 * c.peck;
    P_(ci, (fly ? CROWFLY : CROW) * face, x, y, z, rcol(BLACK, tone), alive, C.size * flap * (1 - 0.05 * c.peck));
    P_(ci + 1, DOT, c.x + st.fx * C.away * fl * 0.5, P.snowY(c.x, c.z) + 0.04, c.z + st.fz * C.away * fl * 0.5, SHADE, fly ? 0.22 * alive * (1 - fl) : 0.3 * alive, 0.5);
    if (motion && sc > 0.5 && !st.fled && night < 0.5) { st.fled = 1; st.kahs++; try { crowKah(audio, st.kahs, 1); } catch { /* optional */ } } else if (sc < 0.1) st.fled = 0;
    cnt('crow', ci, 2); st.pos.x = x; st.pos.y = y; st.pos.z = z;
    // ---- the kite on its string
    const ki = o.kite; const ax = KS.ax; const az = KS.az; const ay = P.snowY(ax, az) + 0.45; const sw = motion ? 1 : 0;
    const kx = KS.kx + sw * (1.1 * Math.sin(T * 0.55) + 0.4 * Math.sin(T * 1.3)); const kz = KS.kz + sw * 0.8 * Math.sin(T * 0.43 + 2); const ky = P.snowY(kx, kz) + KS.up + sw * (0.35 * Math.sin(T * 0.9 + 1) + 0.15 * Math.sin(T * 2.1));
    P_(ki, KITE * (motion && Math.sin(T * 0.55 + 0.5) < 0 ? -1 : 1), kx, ky, kz, rcol(RED, tone), day, K.size);
    for (let j = 0; j < nT; j++) { const w = sw * Math.sin(T * 2.4 - j * 1.1) * (0.12 + 0.08 * j); P_(ki + 1 + j, DOT, kx + w - 0.1 * j, ky - 0.78 - 0.38 * j, kz + w * 0.4, j % 2 ? rcol(CREAM, tone) : rcol(RED, tone), 0.95 * day, 0.3); }
    for (let j = 0; j < nL; j++) { const f = (j + 1) / (nL + 1); const sag = sw ? 0.5 + 0.2 * Math.sin(T * 0.8) : 0.5; P_(ki + 1 + nT + j, DOT, ax + (kx - ax) * f, ay + (ky - 0.5 - ay) * f - sag * Math.sin(f * Math.PI), az + (kz - az) * f, rcol(LINE, tone), 0.9 * day, 0.22); }
    cnt('kite', ki, 1 + nT + nL); st.pos.kx = kx; st.pos.ky = ky; st.pos.kz = kz; st.pos.ax = ax; st.pos.ay = ay; st.pos.az = az;
    return 0;
  }
  return { step, state: st, count: N, offsets: o, dispose() { st.vis.fill(0); } };
}
