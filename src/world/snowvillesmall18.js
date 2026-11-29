// SNOWVILLE, BEAUTY PASS 18: A SQUIRREL, A FALLING CLUMP OF SNOW AND PROPER BUNNY EARS. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night");
// the atlas gains three silhouette cells (an ear, a squirrel sitting up with its tail curled over its back), drawn by drawSmall18Cells below. Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 17 did not do:
//   (a) A RED SQUIRREL at the foot of the west fir by day: it sits up with a nut, nibbles, now and then turns to look the other way; when she comes close it chitters (a few tiny ticks, one chime voice, no tune) and runs
//       up the trunk; it comes back when she has walked away. It sleeps at night (not seen).
//   (b) A CLUMP OF SNOW on a branch of the village fir: it rests there, slips off now and then (sooner if she is near), falls and bursts into a small puff of snow on the ground; later the branch gathers another.
//   (c) POLISH: the snow bunny's ears are a real ear shape now (a dark rim, a lighter inside), mirrored for the other ear (done in snowvillesmall.js with this file's EAR cell).
// Reduced motion = still (the squirrel sits by the fir, the clump rests on its branch; no turn, no run, no fall, no puff, no tick); identical at every hour and date. Lite = a smaller puff. Draws no random number, reads no clock
// (time as `t`). Pooled: nothing grows; the chitter is a one-shot under the chime voice cap. Colours are darker and bluer than they look (the layer blends normally).
import * as P from './snowvilleplan.js';
import { takeVoice, soundCtx } from './snowvillesound.js';
import { DOT, BALL } from './snowvilletales.js';
export const EAR = 16; export const SQUIRREL = 17; export const CELLS = 18; // (pass 18's atlas cells: a bunny's ear, a squirrel sitting up; drawn facing screen-right, a negative number mirrors)

const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const SMALL18 = Object.freeze({
  squirrel: Object.freeze({ x: -10.6, z: 21.4, tx: -11.5, tz: 22.35, scare: 3.2, back: 6, look: 6.5, up: 0.5 }), // (it sits out on the open snow by the scatter fir at the west cottages; its run ends at the edge of the fir's skirt, in plain view, and the fade is there; pass 19 moved it out from under the boughs)
  clump: Object.freeze({ dx: 0.9, dz: 1.4, out: 0.9, at: 0.31, gap: 34, first: 14, near: 6, fall: 0.8, burst: 2.2, puffs: 5, puffsLite: 3 }), // (a branch of the village fir, SQUARE_FIR; offsets from its trunk)
});
const RUST = [0.46, 0.2, 0.06]; const SNOW = [0.55, 0.66, 0.97]; const WH = [0.88, 0.92, 1]; const SHADE = [0.36, 0.48, 0.82];

/** The clump `u` seconds after it left its branch: { y (0 = on the branch .. 1 = on the ground), puff (0 .. 1 over the burst), back (0 .. 1 the branch gathers snow again) }. Pure. */
export function clumpAt(u) {
  const C = SMALL18.clump; if (u < 0) return { y: 0, puff: 0, back: 1 };
  const f = Math.min(1, u / C.fall); return { y: u < C.fall ? f * f : 1, puff: u < C.fall ? 0 : Math.min(1, (u - C.fall) / C.burst), back: sm((u - C.fall - C.burst - 1.5) / 2.5) };
}
/** Where the village fir's clump rests and lands (x, z of the branch, ground there is read by the caller). Pure. */
export function clumpSpot() { const F = P.SQUARE_FIR; const C = SMALL18.clump; const l = Math.hypot(C.dx, C.dz); return { x: F.x + C.dx, z: F.z + C.dz, h: F.h, ox: (C.dx / l) * C.out, oz: (C.dz / l) * C.out }; } // (ox, oz: how far outward it lands, beyond the skirt of the branches)

/** Draw pass 18's cells (64 px each, from x = 16 * 64): grey levels tint the colour (white = full, darker = shade, black = rim and eye); the shapes face screen-right. */
export function drawSmall18Cells(g) {
  const gr = (v) => `rgb(${v},${v},${v})`; const E = (x, y, rx, ry, v, rot = 0) => { g.fillStyle = gr(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const T = (pts, v) => { g.fillStyle = gr(v); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const at = (c, f) => { g.save(); g.translate(c * 64, 0); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); };
  at(EAR, () => { E(30, 33, 11.5, 30, 60, 0.16); E(30, 34, 8.8, 27, 255, 0.16); E(31, 38, 4.2, 19, 150, 0.16); }); // (a tall ear: a dark rim, a pale body, a darker inside; leaning a little to the right)
  at(SQUIRREL, () => { // sitting up on its haunches, a big tail curled up behind its back, a nut in its paws
    E(15, 30, 9.5, 21, 175, -0.25); E(13, 28, 4.5, 15, 130, -0.25); E(22, 46, 9, 8, 215);
    E(32, 42, 11, 15, 235); E(36, 44, 6, 9, 255); E(37, 22, 8.5, 8, 240); T([32, 17, 30, 6, 38, 14], 230); T([39, 15, 44, 5, 44, 17], 230);
    E(41, 20.5, 1.7, 1.7, 15); E(44.5, 25, 2, 1.7, 40); E(42, 36, 3.6, 2.8, 70); E(28, 55, 4, 2.4, 210); E(40, 56, 5, 2.4, 210);
  });
}

// ---- sound (optional: nothing without a real, unmuted audio object; one chime voice under the cap) ----------------------------------------------------------------------------------------------------
export function squirrelChitter(audio, k = 0, gain = 1) { // four tiny dry ticks, quick
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.45)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'triangle';
  for (let i = 0; i < 4; i++) { const s = now + i * 0.07; o.frequency.setValueAtTime(2300 + 140 * ((k + i) % 3), s); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.004 * gain + 0.0001, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.05); }
  o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(now); o.stop(now + 0.4); return true;
}

export function small18Count(rung = 'high') { return createSmall18({ put: () => {}, rung, dry: true }).count; }
export function createSmall18({ put, audio = null, rung = 'high', motion = true, rich = false, dry = false }) {
  const lite = rung === 'lite'; const nP = lite ? SMALL18.clump.puffsLite : SMALL18.clump.puffs;
  const o = {}; let N = 0; const take = (k, c) => { o[k] = N; N += c; }; take('sq', 1); take('clump', 2 + nP);
  const st = { count: N, scare: 0, away: 0, last: -1, chits: 0, fled: 0, dropAt: -1, next: SMALL18.clump.first, drops: 0, shown: { sq: 0, clump: 0 }, pos: { sx: 0, sy: 0, sz: 0, cx: 0, cy: 0, cz: 0 } };
  void rich; if (dry) return { count: N, offsets: o, state: st };
  st.vis = new Uint8Array(N); const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  const Q = SMALL18.squirrel; const C = SMALL18.clump; const F = clumpSpot();

  function step({ t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.28 * night : 1;
    // ---- the squirrel at the foot of the fir
    const si = o.sq; const dd = Math.hypot(cx - Q.x, cz - Q.z);
    if (motion) { if (dd < Q.scare) { st.scare = ease(st.scare, 1, 8); st.away = 0; } else { st.away += dt; if (st.away > Q.back && dd > Q.scare + 3) st.scare = ease(st.scare, 0, 0.4); } }
    const sc = motion ? st.scare : 0; const asleep = motion ? sm((night - 0.55) / 0.2) : 0; const alive = (1 - sm((sc - 0.55) / 0.4)) * (1 - asleep);
    const k = sc < 0.5 ? sc * 2 : 1; const sx = Q.x + (Q.tx - Q.x) * k; const sz = Q.z + (Q.tz - Q.z) * k; const climb = sc > 0.5 ? (sc - 0.5) * 2 : 0; const sy = P.snowY(sx, sz);
    const face = motion && Math.floor(T / Q.look) % 2 ? -1 : 1; const nib = motion && sc < 0.05 && (T % 7) < 3.5 ? Math.sin(T * 15) * 0.04 : 0;
    P_(si, SQUIRREL * face, sx, sy + 0.55 + Q.up * climb, sz, rcol(RUST, tone), alive, 1.15 * (1 - 0.25 * climb) * (1 + nib));
    if (motion && sc > 0.5 && !st.fled && night < 0.5) { st.fled = 1; st.chits++; try { squirrelChitter(audio, st.chits, 1); } catch { /* optional */ } } else if (sc < 0.1) st.fled = 0;
    cnt('sq', si, 1); st.pos.sx = sx; st.pos.sy = sy + 0.55 + Q.up * climb; st.pos.sz = sz;
    // ---- the clump of snow on the village fir: it rests, slips, falls and bursts, and the branch gathers more
    const ci = o.clump; const fy = P.snowY(F.x, F.z); const bh = fy + F.h * C.at; const near = Math.hypot(cx - F.x, cz - F.z) < C.near;
    if (motion) { if (st.dropAt < 0 && (T > st.next || (near && T > st.next - C.gap + 12))) { st.dropAt = T; st.drops++; st.next = T + C.gap; } else if (st.dropAt >= 0 && T - st.dropAt > C.fall + C.burst + 4.5) st.dropAt = -1; }
    const cl = motion && st.dropAt >= 0 ? clumpAt(T - st.dropAt) : { y: 0, puff: 0, back: 1 }; const rest = cl.back; const falling = cl.y > 0 && cl.puff === 0 ? 1 : 0;
    const cy = bh + (fy - bh) * cl.y; P_(ci, BALL, F.x + F.ox * cl.y, cy + 0.1, F.z + F.oz * cl.y, rcol(WH, tone), cl.y > 0 ? (cl.puff === 0 ? 1 : 0) : rest, 0.8 * (cl.y > 0 ? 1 - 0.25 * cl.y : 0.55 + 0.45 * rest));
    P_(ci + 1, DOT, F.x + F.ox, fy + 0.05, F.z + F.oz, SHADE, 0.25 * cl.y * (cl.puff > 0 ? 1 - cl.puff : 1), 0.9);
    for (let j = 0; j < nP; j++) { const ang = (j / nP) * Math.PI * 2 + 0.6; const r = 0.2 + 1.0 * cl.puff; P_(ci + 2 + j, DOT, F.x + F.ox + Math.cos(ang) * r, fy + 0.15 + 0.4 * Math.sin(cl.puff * Math.PI), F.z + F.oz + Math.sin(ang) * r, rcol(SNOW, tone), cl.puff > 0 && cl.puff < 1 ? 0.6 * (1 - cl.puff) : 0, 0.5 * (0.6 + cl.puff)); }
    cnt('clump', ci, 2 + nP); void falling; st.pos.cx = F.x + F.ox * cl.y; st.pos.cy = cy; st.pos.cz = F.z + F.oz * cl.y;
    return 0;
  }
  return { step, state: st, count: N, offsets: o, dispose() { st.vis.fill(0); } };
}
