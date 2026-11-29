// SNOWVILLE, BEAUTY PASS 16: SMALL LIVING THINGS AND A RARE VISITOR. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night"); the atlas is unchanged
// (soft dot, star, bar, snow-ball and paw cells only). Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 15 did not do (they gave her the snowman, the lamplighter, the skaters, the sledding kids, the fort,
// the feeder, the mitten and the fox's tracks):
//   (a) A SLEEPING DOG by the court's brazier, curled by its bowl: it breathes, an ear flicks, three sleepy z's float up; when she comes close it lifts its head, wags and gives one soft huff (once per approach), then settles again.
//   (b) A MOUSE UNDER THE SNOW: a little ridge of snow runs along a line and ends at a hole; a mouse pops its head up, looks about with twitching ears, squeaks once (tiny) and ducks; it ducks at once if she is near. Every ~26 s.
//   (c) A SNOW BUNNY the kids sculpted near the village hearth: long ears, coal eyes, a carrot nose, a red scarf (a still picture; it stands the same at every hour).
//   (d) A RARE VISITOR: on some days (the date's own draw, the same at every hour) a reindeer walks the east treeline once a walk, breathing little clouds, with one far soft bell. None in reduced motion.
// Reduced motion = still (the dog asleep, the mouse peeking, the bunny, no ridge, no z drift, no reindeer); identical at every hour and date. Lite = fewer slots. Draws no random number and reads no clock (the date comes in
// as `now`, time as `t`). Everything is pooled: nothing grows; dispose has nothing left running (the sounds are one-shots under the chime voice cap). Colours are darker and bluer than they look (the layer blends normally).
import * as P from './snowvilleplan.js';
import { sleighBells, takeVoice, soundCtx, noiseBuffer } from './snowvillesound.js';
import { DOT, STAR, BAR, BALL } from './snowvilletales.js';

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const SMALL = Object.freeze({
  scale: Object.freeze({ high: 1, low: 0.7, lite: 0.4 }),
  dog: Object.freeze({ x: 7.5, z: 33, wake: 4, calm: 7 }),
  mouse: Object.freeze({ ax: -14, az: 19, bx: -10.2, bz: 17.2, period: 26, ridgeSecs: 5, popAt: 5.8, duckAt: 13, scare: 3.4, hear: 14 }),
  bunny: Object.freeze({ x: -6, z: 0 }),
  deer: Object.freeze({ x0: 34, z0: 8, x1: 33, z1: -12, from: 28, secs: 22, plain: 0.22, rich: 0.4, last: 500 }),
});
const TAN = [0.38, 0.2, 0.06]; const TAN2 = [0.3, 0.15, 0.05]; const BROWN = [0.12, 0.06, 0.03]; const CREAM = [0.74, 0.6, 0.4]; const BOWL = [0.18, 0.34, 0.7]; const NOSE = [0.03, 0.03, 0.05]; const ZZ = [0.36, 0.5, 0.9];
const EARC = [0.6, 0.7, 1]; const GREY = [0.22, 0.21, 0.27]; const EARP = [0.95, 0.55, 0.62]; const HOLE = [0.04, 0.05, 0.1]; const WH = [0.88, 0.92, 1]; const SHADE = [0.36, 0.48, 0.82]; const RED = [0.78, 0.1, 0.14]; const CARROT = [0.95, 0.45, 0.08];
const DEER = [0.3, 0.17, 0.08]; const DEERL = [0.22, 0.13, 0.07]; const ANT = [0.2, 0.13, 0.08]; const BREATH = [0.8, 0.86, 1];

/** Is this a day the reindeer walks? The date's own draw (the same at every hour). Pure. */
export function rareDeer(now, rich = false) {
  const key = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate();
  return hash(key + 77) < (rich ? SMALL.deer.rich : SMALL.deer.plain);
}
/** The mouse's cycle at `u` seconds into its period: { ridge (head 0 .. 1 along the line, 0 when none), up (0 .. 1 how far out of the hole), cycle seconds }. Pure. */
export function mouseAt(u, motion = true) {
  const M = SMALL.mouse; if (!motion) return { head: 0, up: 1 };
  const w = ((u % M.period) + M.period) % M.period;
  return { head: w < M.ridgeSecs + 0.2 ? clamp01(w / M.ridgeSecs) : 0, up: sm((w - M.popAt) / 0.9) * (1 - sm((w - M.duckAt) / 0.7)) };
}
/** The reindeer at `u` seconds after it starts: { f 0 .. 1 along the path, a 0 .. 1 seen }. Pure. */
export function deerAt(u) { const D = SMALL.deer; if (u < 0 || u > D.secs) return { f: 0, a: 0 }; return { f: u / D.secs, a: sm(u / 2) * sm((D.secs - u) / 2) }; }
/** Nearness of the dog: 1 close, 0 far (eased edge). Pure. */
export const dogWake = (d) => sm(1 - (d - 1.5) / (SMALL.dog.wake - 1.5));

// ---- sounds (all optional: nothing without a real, unmuted audio object; each takes one chime voice under the cap) -----------------------------------------------------------------------------
const outOf = (audio, ac) => audio.getMaster?.() ?? ac.destination;
export function dogHuff(audio, k = 0, gain = 1) { // one soft sleepy huff: a short low band of noise
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.5)) return false;
  const now = ac.currentTime; const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(420 * (1 + 0.1 * hash(k + 2)), now); f.frequency.linearRampToValueAtTime(260, now + 0.4);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.016 * gain + 0.0001, now + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  src.connect(f); f.connect(g); g.connect(outOf(audio, ac)); src.start(now); src.stop(now + 0.5); return true;
}
export function mouseSqueak(audio, k = 0, gain = 1) { // a tiny high squeak: a sine that jumps up
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.3)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); const f0 = 4200 * (1 + 0.06 * hash(k + 6));
  o.type = 'sine'; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f0 * 1.3, now + 0.09); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.004 * gain + 0.0001, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  o.connect(g); g.connect(outOf(audio, ac)); o.start(now); o.stop(now + 0.2); return true;
}

export function smallCount(rung = 'high') { return createSmall({ put: () => {}, rung, dry: true }).count; }
export function createSmall({ put, audio = null, rung = 'high', motion = true, now = null, rich = false, dry = false }) {
  const K = SMALL.scale[rung]; const date = now ?? new Date(); const lite = K < 0.5; const nRidge = lite ? 3 : 5; const nZ = lite ? 1 : 3; const nDeer = lite ? 10 : 17;
  const o = {}; let N = 0; const take = (k, c) => { o[k] = N; N += c; };
  take('dog', 10 + nZ); take('mouse', 1 + nRidge + 7); take('bunny', 9); take('deer', nDeer);
  const st = { count: N, rare: rareDeer(date, rich), wake: 0, armed: true, huffs: 0, last: -1, scare: 0, cycle: -1, squeaks: 0, deerAt: -1, deers: 0, shown: { dog: 0, mouse: 0, bunny: 0, deer: 0 } };
  if (dry) return { count: N, offsets: o, state: st };
  const D = SMALL.dog; const dy = P.snowY(D.x, D.z); const M = SMALL.mouse; const hy = P.snowY(M.bx, M.bz); const B = SMALL.bunny; const by = P.snowY(B.x, B.z); const R = SMALL.deer;
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  st.vis = new Uint8Array(N); // (which slot is drawn, for the test and the picture page; bounded)
  const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };

  function step({ t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.28 * night : 1;
    // ---- the sleeping dog
    const dd = Math.hypot(cx - D.x, cz - D.z); const near = motion ? dogWake(dd) : 0; st.wake = motion ? ease(st.wake, near, 2.5) : 0; const wk = st.wake;
    if (motion) { if (dd < D.wake && st.armed) { st.armed = false; st.huffs++; try { dogHuff(audio, st.huffs, 1); } catch { /* optional */ } } else if (dd > D.calm) st.armed = true; }
    const br = motion ? Math.sin(T * 1.6) : 0; const lift = 0.24 * wk; const wag = motion ? Math.sin(T * 13) * wk : 0; const flick = motion && Math.sin(T * 0.37) > 0.97 ? 0.05 : 0; const di = o.dog;
    P_(di, BALL, D.x, dy + 0.5 + 0.025 * br, D.z, rcol(TAN, tone), 1, 1.3 + 0.04 * br);
    P_(di + 1, BALL, D.x - 0.65, dy + 0.42, D.z + 0.06, rcol(TAN2, tone), 1, 1.0);
    P_(di + 2, BALL, D.x + 0.66, dy + 0.4 + lift, D.z, rcol(TAN, tone), 1, 0.72);
    P_(di + 3, DOT, D.x + 0.5, dy + 0.56 + lift - flick, D.z + 0.12, rcol(BROWN, tone), 1, 0.36);
    P_(di + 4, DOT, D.x + 0.76, dy + 0.55 + lift, D.z - 0.12, rcol(BROWN, tone), 1, 0.33);
    P_(di + 5, DOT, D.x + 0.98, dy + 0.3 + lift * 0.9, D.z, rcol(CREAM, tone), 1, 0.36);
    P_(di + 6, DOT, D.x + 1.12, dy + 0.36 + lift * 0.9, D.z, NOSE, 1, 0.14);
    P_(di + 7, DOT, D.x - 1.25, dy + 0.38 + 0.14 * wk + 0.06 * wag, D.z + 0.06 * wag, rcol(TAN2, tone), 1, 0.4);
    P_(di + 8, DOT, D.x + 0.8, dy + 0.14, D.z + 0.18, rcol(CREAM, tone), 1, 0.3);
    P_(di + 9, DOT, D.x + 2.1, dy + 0.15, D.z + 0.35, BOWL, 1, 0.42); // (its bowl)
    for (let j = 0; j < nZ; j++) { const u = motion ? (((T * 0.22 + j / nZ) % 1) + 1) % 1 : 0.5 + 0.12 * j; const a = (1 - wk) * Math.sin(u * Math.PI) * 0.85; P_(di + 10 + j, STAR, D.x + 1.1 + 0.35 * u + 0.1 * Math.sin(u * 6 + j), dy + 1.2 + 0.9 * u, D.z - 0.05, ZZ, a, 0.22 + 0.1 * u); }
    cnt('dog', di, 10 + nZ);
    // ---- the mouse under the snow: a ridge runs to the hole, a head pops up, looks about, squeaks, ducks (at once if she is near)
    const mu = mouseAt(T - 1.5, motion); const md = Math.hypot(cx - M.bx, cz - M.bz); st.scare = motion ? ease(st.scare, md < M.scare ? 1 : 0, md < M.scare ? 8 : 0.7) : 0; const up = mu.up * (1 - st.scare); const mi = o.mouse;
    P_(mi, DOT, M.bx, hy + 0.04, M.bz, HOLE, 0.9, 0.5);
    for (let j = 0; j < nRidge; j++) { const f = clamp01(mu.head - j * 0.09); const on = mu.head > 0 && f > 0.01 && f < 0.99 ? 1 : 0; const x = M.ax + (M.bx - M.ax) * f; const z = M.az + (M.bz - M.az) * f; P_(mi + 1 + j, BALL, x, P.snowY(x, z) + 0.06 + 0.04 * Math.sin(f * Math.PI), z, rcol(WH, tone), on * 0.95, 0.42 - 0.04 * j); }
    const look = motion ? Math.sin(T * 1.9) * 0.05 : 0.02; const hh = hy + 0.05 + 0.2 * up; const a = up > 0.03 ? 1 : 0; const mm = mi + 1 + nRidge; const tw = motion && Math.sin(T * 5.5) > 0.8 ? 0.02 : 0;
    P_(mm, DOT, M.bx + look, hh, M.bz, rcol(GREY, tone), a, 0.36); P_(mm + 1, DOT, M.bx + look - 0.1, hh + 0.18 + tw, M.bz, rcol(GREY, tone), a, 0.2); P_(mm + 2, DOT, M.bx + look + 0.07, hh + 0.18 - tw, M.bz, rcol(GREY, tone), a, 0.2);
    P_(mm + 3, DOT, M.bx + look - 0.1, hh + 0.18 + tw, M.bz - 0.02, EARP, a * 0.9, 0.11); P_(mm + 4, DOT, M.bx + look + 0.04, hh + 0.05, M.bz - 0.03, NOSE, a, 0.06); P_(mm + 5, DOT, M.bx + look + 0.17, hh - 0.02, M.bz - 0.02, EARP, a, 0.07);
    P_(mm + 6, DOT, M.bx + look, hy + 0.1, M.bz + 0.02, rcol(WH, tone), a * 0.9, 0.3); // (the lip of snow it looks over)
    cnt('mouse', mi, 1 + nRidge + 7);
    if (motion) { const cyc = Math.floor((T - 1.5) / M.period); if (cyc !== st.cycle) st.cycle = cyc; if (st.squeaks <= cyc && (T - 1.5) - cyc * M.period > M.popAt + 0.4 && md < M.hear && st.scare < 0.5) { st.squeaks = cyc + 1; try { mouseSqueak(audio, st.squeaks, 1); } catch { /* optional */ } } }
    // ---- the snow bunny the kids made: a still picture
    const bi = o.bunny; const bc = rcol(WH, tone);
    P_(bi, BALL, B.x, by + 0.45, B.z, bc, 1, 0.95); P_(bi + 1, BALL, B.x + 0.05, by + 0.98, B.z, bc, 1, 0.6); P_(bi + 2, BAR, B.x - 0.12, by + 1.62, B.z, rcol(EARC, tone), 1, 0.95); P_(bi + 3, BAR, B.x + 0.24, by + 1.62, B.z, rcol(EARC, tone), 1, 0.95);
    P_(bi + 4, DOT, B.x - 0.06, by + 1.02, B.z - 0.2, NOSE, 1, 0.1); P_(bi + 5, DOT, B.x + 0.16, by + 1.02, B.z - 0.2, NOSE, 1, 0.1); P_(bi + 6, DOT, B.x + 0.05, by + 0.93, B.z - 0.3, CARROT, 1, 0.16);
    P_(bi + 7, DOT, B.x + 0.04, by + 0.74, B.z - 0.14, RED, 1, 0.34); P_(bi + 8, DOT, B.x, by + 0.05, B.z, SHADE, 0.3, 2.0);
    cnt('bunny', bi, 9);
    // ---- the rare reindeer along the east treeline, once a walk (not in reduced motion)
    if (motion && st.rare && st.deers === 0 && t >= R.from && t < R.last) { st.deers = 1; st.deerAt = t; try { sleighBells(audio, 90, 0.1); } catch { /* optional */ } }
    const dr = st.deerAt >= 0 ? deerAt(t - st.deerAt) : { f: 0, a: 0 }; const f = dr.f; const x = R.x0 + (R.x1 - R.x0) * f; const z = R.z0 + (R.z1 - R.z0) * f; const gy = P.snowY(x, z); const ea = dr.a; const di2 = o.deer; const stride = Math.sin(f * 60);
    const bob = 0.03 * Math.abs(stride); const dc = rcol(DEER, tone);
    P_(di2, BALL, x, gy + 1.15 + bob, z, dc, ea, 1.1); P_(di2 + 1, BALL, x, gy + 1.2 + bob, z - 0.5, dc, ea, 0.95); P_(di2 + 2, BALL, x, gy + 1.12 + bob, z + 0.5, dc, ea, 1.0);
    P_(di2 + 3, BAR, x, gy + 1.55 + bob, z - 0.95, dc, ea, 0.9); P_(di2 + 4, BALL, x, gy + 1.85 + bob, z - 1.25, dc, ea, 0.5); P_(di2 + 5, DOT, x, gy + 1.78 + bob, z - 1.5, RED, ea, 0.12);
    P_(di2 + 6, BAR, x - 0.12, gy + 2.3 + bob, z - 1.2, ANT, ea, 0.8); P_(di2 + 7, BAR, x + 0.12, gy + 2.3 + bob, z - 1.2, ANT, ea, 0.8);
    P_(di2 + 8, BAR, x, gy + 0.5, z - 0.55 + 0.25 * stride, rcol(DEERL, tone), ea, 1.0); P_(di2 + 9, BAR, x, gy + 0.5, z + 0.6 - 0.25 * stride, rcol(DEERL, tone), ea, 1.0);
    if (!lite) {
      P_(di2 + 10, BAR, x, gy + 0.5, z - 0.4 - 0.25 * stride, rcol(DEERL, tone), ea, 1.0); P_(di2 + 11, BAR, x, gy + 0.5, z + 0.45 + 0.25 * stride, rcol(DEERL, tone), ea, 1.0);
      P_(di2 + 12, BAR, x - 0.3, gy + 2.2 + bob, z - 1.15, ANT, ea, 0.45); P_(di2 + 13, BAR, x + 0.3, gy + 2.2 + bob, z - 1.15, ANT, ea, 0.45);
      for (let j = 0; j < 3; j++) { const u = (((T * 0.5 + j / 3) % 1) + 1) % 1; P_(di2 + 14 + j, DOT, x, gy + 1.8 + bob + 0.5 * u, z - 1.55 - 0.5 * u, BREATH, ea * (1 - u) * 0.55, 0.18 + 0.3 * u); }
    }
    cnt('deer', di2, nDeer);
    return 0; // (it asks nothing of the night's glow)
  }
  return { step, state: st, count: N, offsets: o, dispose() { st.vis.fill(0); } };
}
