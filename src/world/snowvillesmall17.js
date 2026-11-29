// SNOWVILLE, BEAUTY PASS 17: A CARDINAL AND THE ICE LANTERNS. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night"); the atlas gains
// two silhouette cells (a cardinal sitting, a cardinal with its wings up), drawn by drawSmall17Cells below. Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 16 did not do:
//   (a) A CARDINAL (a red bird with a black mask and a crest, the one bright red thing in the white): it hops over the snow between three spots by the bunny, pecks, looks about, and now and then gives two tiny
//       "tew" notes (day only; one chime voice, no tune). If she comes close it bursts up on open wings and is gone; it comes back when she has walked away. On a rare day (the date's own draw, same all day) a
//       brown-grey mate with red wing tips hops beside it.
//   (b) ICE LANTERNS: an arc of little domes of ice around the village hearth, each with a candle inside: pale blue and clear by day, a warm glow by night (and flickering a little). Still and steady in reduced motion.
//   (c) POLISH of things that read too small: the snow bunny, the dog's bowl and the mouse's head drawn about 1.3x larger (done in snowvillesmall.js).
// Reduced motion = still (the cardinal sits on its first spot, the lanterns lit steady; no mate, no hop, no note, no flicker); identical at every hour and date. Lite = fewer lanterns, no mate. Draws no random number,
// reads no clock (the date comes in as `now`, time as `t`). Pooled: nothing grows; the note is a one-shot under the chime voice cap. Colours are darker and bluer than they look (the layer blends normally).
import * as P from './snowvilleplan.js';
import { takeVoice, soundCtx } from './snowvillesound.js';
import { DOT, BALL } from './snowvilletales.js';
export const CARD = 14; export const CARDUP = 15; export const CELLS = 16; // (pass 17's atlas cells: a cardinal sitting, a cardinal with wings up; drawn facing screen-right, a negative number mirrors)

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const SMALL17 = Object.freeze({
  card: Object.freeze({ spots: Object.freeze([[-9.4, 0.4], [-10.6, 1.4], [-8.6, 2.2]]), hop: 4.4, scare: 3.4, back: 9, mate: 0.3, mateRich: 0.5 }),
  lamps: Object.freeze({ spots: Object.freeze([[-3.8, -1], [-1.5, -1.6], [0.8, -1], [2.5, 0.7], [3.1, 3], [2.5, 5.3]]), n: 6, nLite: 3 }), // (a clear arc round the village hearth's south and east side)
});
const RED = [0.72, 0.06, 0.08]; const MATE = [0.3, 0.2, 0.14]; const BEAK = [0.95, 0.5, 0.1]; const ICE = [0.28, 0.46, 0.85]; const CANDLE = [1, 0.62, 0.22]; const SHADE = [0.36, 0.48, 0.82];

/** Is this a day the cardinal has a mate? The date's own draw (the same at every hour). Pure. */
export function rareMate(now, rich = false) { const key = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate(); return hash(key + 191) < (rich ? SMALL17.card.mateRich : SMALL17.card.mate); }
/** Where the cardinal is `u` seconds into its rounds: { x, z, lift (the hop's arc), peck (0 .. 1 head down), spot }. Pure. */
export function cardAt(u, motion = true) {
  const C = SMALL17.card; const S = C.spots; if (!motion) return { x: S[0][0], z: S[0][1], lift: 0, peck: 0, spot: 0 };
  const k = Math.floor(u / C.hop); const w = u / C.hop - k; const a = S[((k % 3) + 3) % 3]; const b = S[(((k + 1) % 3) + 3) % 3]; const f = sm(w / 0.2);
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, lift: w < 0.2 ? 0.28 * Math.sin((w / 0.2) * Math.PI) : 0, peck: w > 0.35 && w < 0.85 ? Math.max(0, Math.sin(((w - 0.35) / 0.5) * Math.PI * 3)) : 0, spot: w < 0.2 ? k + 1 : k };
}
/** The arc of ice lanterns: lantern j of n at its place. Pure. */
export function lampSpot(j, n = SMALL17.lamps.n) { return SMALL17.lamps.spots[n < SMALL17.lamps.n ? j * 2 : j]; }

/** Draw pass 17's two cells (64 px each, from x = 14 * 64): grey levels tint the colour (white = full, darker = shade, black = the mask and eye); the shapes face screen-right. */
export function drawSmall17Cells(g) {
  const gr = (v) => `rgb(${v},${v},${v})`; const E = (x, y, rx, ry, v, rot = 0) => { g.fillStyle = gr(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const L = (x0, y0, x1, y1, w, v) => { g.strokeStyle = gr(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const T = (pts, v) => { g.fillStyle = gr(v); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const at = (c, f) => { g.save(); g.translate(c * 64, 0); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); };
  const head = (hx, hy) => { E(hx, hy, 9, 8.5, 245); T([hx - 3, hy - 6, hx - 9, hy - 17, hx + 2, hy - 8], 235); E(hx + 3.2, hy + 1.2, 6.2, 5, 10); E(hx + 4, hy - 0.6, 1.5, 1.5, 255); T([hx + 7, hy - 1, hx + 16, hy + 3, hx + 7, hy + 6], 215); }; // (round head, a crest, a black mask, an eye, a stout beak)
  at(CARD, () => { // sitting: a plump body, a long tail, a stout beak, a black mask
    T([6, 36, 22, 28, 22, 44], 225); L(8, 44, 2, 58, 5, 215); E(30, 38, 19, 14, 240); E(26, 40, 11, 8, 205, -0.3); head(44, 22); L(27, 50, 26, 59, 2.2, 90); L(35, 50, 36, 59, 2.2, 90);
  });
  at(CARDUP, () => { // taking off: wings spread up and back, tail down
    T([4, 38, 20, 33, 20, 48], 225); E(30, 38, 15, 11, 240); T([22, 33, 10, 8, 4, 22, 18, 40], 215); T([30, 31, 24, 2, 12, 4, 26, 40], 235); head(46, 27);
  });
}

// ---- sound (optional: nothing without a real, unmuted audio object; one chime voice under the cap) ----------------------------------------------------------------------------------------------------
export function cardinalNote(audio, k = 0, gain = 1) { // two tiny falling "tew" notes
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.5)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); const f0 = 3100 * (1 + 0.05 * hash(k + 4));
  o.type = 'sine'; o.frequency.setValueAtTime(f0 * 1.25, now); o.frequency.exponentialRampToValueAtTime(f0, now + 0.12); o.frequency.setValueAtTime(f0 * 1.2, now + 0.22); o.frequency.exponentialRampToValueAtTime(f0 * 0.95, now + 0.34);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.004 * gain + 0.0001, now + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13); g.gain.exponentialRampToValueAtTime(0.004 * gain + 0.0001, now + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(now); o.stop(now + 0.45); return true;
}

export function small17Count(rung = 'high') { return createSmall17({ put: () => {}, rung, dry: true }).count; }
export function createSmall17({ put, audio = null, rung = 'high', motion = true, now = null, rich = false, dry = false }) {
  const lite = rung === 'lite'; const nL = lite ? SMALL17.lamps.nLite : SMALL17.lamps.n;
  const o = {}; let N = 0; const take = (k, c) => { o[k] = N; N += c; };
  take('card', 2); take('lamp', nL * 3);
  const st = { count: N, mate: rareMate(now ?? new Date(), rich), scare: 0, away: 0, last: -1, notes: 0, pos: { x: 0, y: 0, z: 0, mx: 0, my: 0, mz: 0 }, nextNote: 9, shown: { card: 0, lamp: 0 } };
  if (dry) return { count: N, offsets: o, state: st };
  st.vis = new Uint8Array(N); const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  const C = SMALL17.card; const L = SMALL17.lamps;

  function step({ t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.28 * night : 1;
    // ---- the cardinal (and, on a rare day, its mate)
    const ci = o.card; const c = cardAt(T, motion); const dd = Math.hypot(cx - c.x, cz - c.z);
    if (motion) { if (dd < C.scare) { st.scare = ease(st.scare, 1, 7); st.away = 0; } else { st.away += dt; if (st.away > C.back / 3 && dd > C.scare + 3) st.scare = ease(st.scare, 0, 0.35); } }
    const sc = motion ? st.scare : 0; const gone = sc; const sy = P.snowY(c.x, c.z); const flew = sc > 0.08; const face = c.spot % 2 ? -1 : 1; const bird = rcol(RED, tone); const alive = 1 - sc;
    const pk = c.peck; const by = sy + 0.2 + c.lift + sc * 1.9 - 0.03 * pk;
    P_(ci, (flew ? CARDUP : CARD) * (c.spot % 2 ? -1 : 1), c.x - sc * 0.8 * face, by + 0.18, c.z, bird, alive, 0.78 * (1 - 0.06 * pk));
    let mateA = 0; if (st.mate && motion && !lite) { mateA = alive; const m = cardAt(T - 1.3, true); const my = P.snowY(m.x + 0.9, m.z); st.pos.mx = m.x + 0.9; st.pos.my = my + 0.38; st.pos.mz = m.z + 0.1; P_(ci + 1, CARD * (m.spot % 2 ? -1 : 1), m.x + 0.9, my + 0.38 + m.lift - 0.03 * m.peck, m.z + 0.1, rcol(MATE, tone), mateA, 0.7); } else P_(ci + 1, CARD, c.x, sy, c.z, SHADE, 0, 0.5);
    st.pos.x = c.x; st.pos.y = by + 0.18; st.pos.z = c.z; 
    if (motion && sc < 0.1 && night < 0.4 && T > st.nextNote && dd < 14) { st.nextNote = T + 11; st.notes++; try { cardinalNote(audio, st.notes, 1); } catch { /* optional */ } }
    cnt('card', ci, 2); void gone;
    // ---- the ice lanterns round the village hearth: a dome of ice, a candle inside, a shadow underneath
    const li = o.lamp; const glow = motion ? 0.6 + 0.4 * night : 0.8;
    for (let j = 0; j < nL; j++) {
      const [x, z] = lampSpot(j, nL); const y = P.snowY(x, z); const fl = motion ? 1 + 0.12 * Math.sin(T * 5.3 + j * 2.1) + 0.06 * Math.sin(T * 11 + j) : 1;
      P_(li + j * 3, DOT, x + 0.05, y + 0.05, z, SHADE, 0.55, 1.15);
      P_(li + j * 3 + 1, BALL, x, y + 0.45, z, rcol(ICE, tone), 0.95, 0.95);
      P_(li + j * 3 + 2, DOT, x, y + 0.42, z - 0.1, CANDLE, Math.min(1, glow * fl), 0.5 * fl);
    }
    cnt('lamp', li, nL * 3); void L;
    return 0;
  }
  return { step, state: st, count: N, offsets: o, dispose() { st.vis.fill(0); } };
}
