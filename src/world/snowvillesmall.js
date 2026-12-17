// SNOWVILLE, BEAUTY PASS 16: SMALL LIVING THINGS AND A RARE VISITOR. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night"); the atlas gains them
// (five new silhouette cells: dog asleep, dog head-up, mouse, reindeer in two strides, drawn by drawSmallCells below). Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 15 did not do (they gave her the snowman, the lamplighter, the skaters, the sledding kids, the fort,
// the feeder, the mitten and the fox's tracks):
//   (a) A SLEEPING DOG by the court's brazier, curled by its bowl: it breathes, an ear flicks, three sleepy z's float up; when she comes close it lifts its head, wags and gives one soft huff (once per approach), then settles again.
//   (b) A MOUSE UNDER THE SNOW: a little ridge of snow runs along a line and ends at a hole; a mouse pops its head up, looks about with twitching ears, squeaks once (tiny) and ducks; it ducks at once if she is near. Every ~26 s.
//   (c) A SNOW BUNNY the kids sculpted near the village hearth: long ears, coal eyes, a carrot nose, a red scarf (a still picture; it stands the same at every hour).
//   (d) A RARE VISITOR: on some days (the date's own draw, the same at every hour) a reindeer walks the east treeline once a walk, breathing little clouds, with one far soft bell. None in reduced motion.
// Reduced motion = still (the dog asleep, the mouse peeking, the bunny, no ridge, no z drift, no reindeer); identical at every hour and date. Lite = fewer slots. Draws no random number and reads no clock (the date comes in
// as `now`, time as `t`). Everything is pooled: nothing grows; dispose has nothing left running (the sounds are one-shots under the chime voice cap). Colours are darker and bluer than they look (the layer blends normally).
import * as P from './snowvilleplan.js';
import { sm, hash, cellPen, slotKit, count, blip, ping, SHADE } from './snowvillesmallkit.js';
import { sleighBells, takeVoice, soundCtx, noiseBuffer } from './snowvillesound.js';
import { DOT, STAR, BALL } from './snowvilletales.js';
import { EAR } from './snowvillesmall18.js';
export const DOGZ = 9; export const DOGUP = 10; export const MOUSEC = 11; export const DEERA = 12; export const DEERB = 13; export const CELLS = 14; // (pass 16's atlas cells: a curled dog, a dog with its head up, a mouse's face, a reindeer in two strides; drawn facing screen-right, a NEGATIVE cell number mirrors it)

const clamp01 = (/** @type {number} */ u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const SMALL = Object.freeze({
  scale: Object.freeze({ high: 1, low: 0.7, lite: 0.4 }),
  dog: Object.freeze({ x: 7.5, z: 33, wake: 4, calm: 7 }),
  mouse: Object.freeze({ ax: -14, az: 19, bx: -10.2, bz: 17.2, period: 26, ridgeSecs: 5, popAt: 5.8, duckAt: 13, scare: 3.4, hear: 14 }),
  bunny: Object.freeze({ x: -6, z: 0 }),
  deer: Object.freeze({ x0: 34, z0: 8, x1: 33, z1: -12, from: 28, secs: 22, plain: 0.22, rich: 0.4, last: 500 }),
});
const TAN = [0.72, 0.17, 0.02]; const BROWN = [0.12, 0.06, 0.03]; const CREAM = [0.74, 0.6, 0.4]; const BOWL = [0.18, 0.34, 0.7]; const NOSE = [0.03, 0.03, 0.05]; const ZZ = [0.36, 0.5, 0.9];
const RIDGE = [0.6, 0.7, 0.95]; const EARC = [0.34, 0.42, 0.78]; const GREY = [0.22, 0.21, 0.27]; const EARP = [0.95, 0.55, 0.62]; const HOLE = [0.04, 0.05, 0.1]; const WH = [0.88, 0.92, 1]; const RED = [0.78, 0.1, 0.14]; const CARROT = [0.95, 0.45, 0.08];
const DEER = [0.3, 0.17, 0.08]; const DEERL = [0.22, 0.13, 0.07]; const ANT = [0.2, 0.13, 0.08]; const BREATH = [0.8, 0.86, 1];

/** Is this a day the reindeer walks? The date's own draw (the same at every hour). Pure. */
export function rareDeer(/** @type {Date} */ now, rich = false) {
  const key = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate();
  return hash(key + 77) < (rich ? SMALL.deer.rich : SMALL.deer.plain);
}
/** The mouse's cycle at `u` seconds into its period: { ridge (head 0 .. 1 along the line, 0 when none), up (0 .. 1 how far out of the hole), cycle seconds }. Pure. */
export function mouseAt(/** @type {number} */ u, motion = true) {
  const M = SMALL.mouse; if (!motion) return { head: 0, up: 1 };
  const w = ((u % M.period) + M.period) % M.period;
  return { head: w < M.ridgeSecs + 0.2 ? clamp01(w / M.ridgeSecs) : 0, up: sm((w - M.popAt) / 0.9) * (1 - sm((w - M.duckAt) / 0.7)) };
}
/** The reindeer at `u` seconds after it starts: { f 0 .. 1 along the path, a 0 .. 1 seen }. Pure. */
export function deerAt(/** @type {number} */ u) { const D = SMALL.deer; if (u < 0 || u > D.secs) return { f: 0, a: 0 }; return { f: u / D.secs, a: sm(u / 2) * sm((D.secs - u) / 2) }; }
/** Nearness of the dog: 1 close, 0 far (eased edge). Pure. */
export const dogWake = (/** @type {number} */ d) => sm(1 - (d - 1.5) / (SMALL.dog.wake - 1.5));


/** Draw pass 16's five silhouette cells into the night atlas (64 px each, from x = 9 * 64). Grey levels tint the colour (white = full, darker = shade, black = eyes and nose); the shapes face screen-right. */
export function drawSmallCells(/** @type {CanvasRenderingContext2D} */ g) {
  const { gr, E, L, T, at } = cellPen(g);
  const Q = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ w, /** @type {number} */ v) => { g.strokeStyle = gr(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
  at(DOGZ, () => { // a fox curled asleep: the brush round to the front with its white tip, the head down, two pointed ears
    E(30, 45, 21, 14, 235); Q(10, 44, 6, 62, 34, 57, 11, 235); E(36, 57, 7, 5, 255); E(46, 46, 11, 9, 245); T([39, 41, 40, 27, 47, 38], 225); T([48, 38, 56, 27, 56, 42], 235); T([52, 44, 63, 51, 51, 53], 255); E(62, 51, 2.2, 2, 10); L(49, 45, 54, 46, 1.8, 20);
  });
  at(DOGUP, () => { // the same fox sitting up: tall ears, a pointed muzzle, a white bib, the brush with its white tip
    Q(22, 56, -4, 54, 8, 30, 11, 225); E(8, 29, 5, 7, 255); E(26, 48, 13, 13, 220); E(35, 40, 10, 18, 245); E(41, 40, 5, 11, 255); L(40, 46, 41, 60, 5, 130); L(33, 48, 33, 60, 5, 120); E(41, 20, 9.5, 9, 245); T([46, 19, 63, 25, 45, 28], 255); E(62, 25, 2.4, 2.2, 10);
    T([33, 15, 33, 0, 42, 12], 220); T([42, 12, 49, 1, 50, 16], 235); E(44, 18, 2, 2, 10);
  });
  at(MOUSEC, () => { // a mouse's face over the lip of its hole: big round ears, bright eyes, a pink-dark nose
    E(32, 60, 14, 10, 225); E(19, 24, 10, 10, 235); E(45, 24, 10, 10, 235); E(19, 24, 5.4, 5.4, 120); E(45, 24, 5.4, 5.4, 120); E(32, 40, 15, 14, 245);
    E(26, 37, 2.8, 3.2, 8); E(38, 37, 2.8, 3.2, 8); E(27, 36, 1, 1, 255); E(39, 36, 1, 1, 255); E(32, 46, 3, 2.4, 90); L(24, 46, 10, 43, 1.2, 150); L(24, 48, 10, 50, 1.2, 150); L(40, 46, 54, 43, 1.2, 150); L(40, 48, 54, 50, 1.2, 150);
  });
  const deer = (/** @type {[number, number][]} */ legs) => { // a reindeer in side view: body, neck, head, antlers and four legs (two strides)
    E(30, 33, 18, 9.5, 240); E(40, 29, 8, 8, 235); T([39, 27, 45, 12, 52, 15, 47, 31], 238); E(53, 12, 6.5, 4.4, 245, 0.3); E(58, 14, 2.4, 2, 12); E(48, 7, 2.2, 4, 80, -0.5); E(49, 12, 1.6, 1.4, 8);
    L(50, 7, 47, 0, 2.2, 55); L(48, 3, 43, 3, 1.8, 55); L(54, 7, 58, 1, 2.2, 55); L(56, 3, 61, 3.5, 1.8, 55); T([13, 28, 8, 27, 12, 35], 255);
    for (const [x, dx] of legs) L(x, 40, x + dx, 61, 3.2, 150);
  };
  at(DEERA, () => deer([[17, -2], [22, 3], [38, -3], [43, 2]]));
  at(DEERB, () => deer([[17, 3], [22, -2], [38, 3], [43, -3]]));
}
/** Which way a sprite that faces `h` shows to someone at (cx, cz): 1 = as drawn (toward screen-right), -1 = mirrored (the play camera sits behind her, looking at it). Pure. */
export function faceOf(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ sx, /** @type {number} */ sz, /** @type {number} */ hx, /** @type {number} */ hz) { const vx = sx - cx; const vz = sz - cz; return hx * -vz + hz * vx < 0 ? -1 : 1; }

// ---- sounds (all optional: nothing without a real, unmuted audio object; each takes one chime voice under the cap) -----------------------------------------------------------------------------
/** @typedef {{ getMaster?: () => AudioNode, getContext?: () => AudioContext | null, isMuted?: () => boolean }} SmallAudio */
const outOf = (/** @type {SmallAudio} */ audio, /** @type {AudioContext} */ ac) => audio.getMaster?.() ?? ac.destination;
export function dogHuff(/** @type {SmallAudio | null} */ audio, k = 0, gain = 1) { // one soft sleepy huff: a short low band of noise
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.5)) return false;
  const now = ac.currentTime; const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(420 * (1 + 0.1 * hash(k + 2)), now); f.frequency.linearRampToValueAtTime(260, now + 0.4);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.016 * gain + 0.0001, now + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  src.connect(f); f.connect(g); g.connect(outOf(/** @type {SmallAudio} */ (audio), ac)); src.start(now); src.stop(now + 0.5); return true;
}
export function mouseSqueak(/** @type {SmallAudio | null} */ audio, k = 0, gain = 1) { // a tiny high squeak: a sine that jumps up
  const f0 = 4200 * (1 + 0.06 * hash(k + 6));
  return blip(audio, 0.3, 'sine', 0.2, (/** @type {AudioParam} */ fr, /** @type {AudioParam} */ gp, /** @type {number} */ now) => { fr.setValueAtTime(f0, now); fr.exponentialRampToValueAtTime(f0 * 1.3, now + 0.09); ping(gp, now, 0.004 * gain, 0.02, 0.16); });
}

export const smallCount = count(/** @type {Parameters<typeof count>[0]} */ (/** @type {unknown} */ (createSmall)));
export function createSmall(/** @type {{ put: (i: number, cell: number, x: number, y: number, z: number, rgb: number[], a: number, s: number) => void, audio?: SmallAudio | null, rung?: string, motion?: boolean, now?: Date | null, rich?: boolean, dry?: boolean }} */ { put, audio = null, rung = 'high', motion = true, now = null, rich = false, dry = false }) {
  const K = SMALL.scale[/** @type {keyof typeof SMALL.scale} */ (rung)]; const date = now ?? new Date(); const lite = K < 0.5; const nRidge = lite ? 3 : 5; const nZ = lite ? 1 : 3; const nDeer = lite ? 2 : 5;
  const o = /** @type {Record<string, number>} */ ({}); let N = 0; const take = (/** @type {string} */ k, /** @type {number} */ c) => { o[k] = N; N += c; };
  take('dog', 4 + nZ); take('mouse', 1 + nRidge + 2); take('bunny', 9); take('deer', nDeer);
  const st = /** @type {{ count: number, rare: boolean, wake: number, armed: boolean, huffs: number, last: number, scare: number, cycle: number, squeaks: number, deerAt: number, deers: number, shown: Record<string, number>, vis?: Uint8Array }} */ ({ count: N, rare: rareDeer(date, rich), wake: 0, armed: true, huffs: 0, last: -1, scare: 0, cycle: -1, squeaks: 0, deerAt: -1, deers: 0, shown: { dog: 0, mouse: 0, bunny: 0, deer: 0 } });
  if (dry) return { count: N, offsets: o, state: st };
  const D = SMALL.dog; const dy = P.snowY(D.x, D.z); const M = SMALL.mouse; const hy = P.snowY(M.bx, M.bz); const B = SMALL.bunny; const by = P.snowY(B.x, B.z); const R = SMALL.deer;
  const { P_, rcol, cnt } = slotKit(st, put);

  function step(/** @type {{ t: number, cat?: { x: number, z: number } | null, night?: number }} */ { t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (/** @type {number} */ v, /** @type {number} */ to, /** @type {number} */ r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.28 * night : 1;
    // ---- the sleeping dog
    const dd = Math.hypot(cx - D.x, cz - D.z); const near = motion ? dogWake(dd) : 0; st.wake = motion ? ease(st.wake, near, 2.5) : 0; const wk = st.wake;
    if (motion) { if (dd < D.wake && st.armed) { st.armed = false; st.huffs++; try { dogHuff(audio, st.huffs, 1); } catch { /* optional */ } } else if (dd > D.calm) st.armed = true; }
    const br = motion ? Math.sin(T * 1.6) : 0; const wag = motion ? Math.sin(T * 13) * wk : 0; const di = o.dog; const fl = faceOf(cx, cz, D.x, D.z, 1, 0); const dc = rcol(TAN, tone);
    P_(di, DOT, D.x, dy + 0.06, D.z, SHADE, 0, 2.6); // (a spare slot: a soft blob here showed a pale square)
    P_(di + 1, DOGZ * fl, D.x, dy + 0.95 * (1 + 0.012 * br), D.z, dc, 1 - wk, 1.9 + 0.03 * br);
    P_(di + 2, DOGUP * fl, D.x, dy + 1.0 + 0.03 * wag, D.z, dc, wk, 2.0 + 0.04 * wag);
    P_(di + 3, DOT, D.x + 2.3 * fl, dy + 0.15, D.z + 0.35, BOWL, 1, 0.62); // (its bowl)
    for (let j = 0; j < nZ; j++) { const u = motion ? (((T * 0.22 + j / nZ) % 1) + 1) % 1 : 0.5 + 0.12 * j; const a = (1 - wk) * Math.sin(u * Math.PI) * 0.9; P_(di + 4 + j, STAR, D.x + (0.4 + 0.3 * u + 0.1 * Math.sin(u * 6 + j)) * fl, dy + 0.75 + 0.8 * u, D.z - 0.05, ZZ, a, 0.3 + 0.12 * u); }
    cnt('dog', di, 4 + nZ);
    // ---- the mouse under the snow: a ridge runs to the hole, a head pops up, looks about, squeaks, ducks (at once if she is near)
    const mu = mouseAt(T - 1.5, motion); const md = Math.hypot(cx - M.bx, cz - M.bz); st.scare = motion ? ease(st.scare, md < M.scare ? 1 : 0, md < M.scare ? 8 : 0.7) : 0; const up = mu.up * (1 - st.scare); const mi = o.mouse;
    P_(mi, DOT, M.bx, hy + 0.04, M.bz, HOLE, 0.9, 0.8);
    for (let j = 0; j < nRidge; j++) { const f = clamp01(mu.head - j * 0.09); const on = mu.head > 0 && f > 0.01 && f < 0.99 ? 1 : 0; const x = M.ax + (M.bx - M.ax) * f; const z = M.az + (M.bz - M.az) * f; P_(mi + 1 + j, BALL, x, P.snowY(x, z) + 0.06 + 0.04 * Math.sin(f * Math.PI), z, rcol(RIDGE, tone), on * 0.95, 0.55 - 0.05 * j); }
    const look = motion ? Math.sin(T * 1.9) * 0.04 : 0.02; const a = up > 0.03 ? 1 : 0; const mm = mi + 1 + nRidge;
    P_(mm, MOUSEC, M.bx + look, hy + 0.2 + 0.28 * up, M.bz, rcol(GREY, tone), a, 1.2 + 0.05 * (motion ? Math.sin(T * 5.5) : 0)); // (it rises out of the hole behind the lip of snow)
    P_(mm + 1, BALL, M.bx, hy + 0.12, M.bz - 0.03, rcol(WH, tone), a, 0.82); // (the lip of snow it looks over)
    cnt('mouse', mi, 1 + nRidge + 2);
    if (motion) { const cyc = Math.floor((T - 1.5) / M.period); if (cyc !== st.cycle) st.cycle = cyc; if (st.squeaks <= cyc && (T - 1.5) - cyc * M.period > M.popAt + 0.4 && md < M.hear && st.scare < 0.5) { st.squeaks = cyc + 1; try { mouseSqueak(audio, st.squeaks, 1); } catch { /* optional */ } } }
    // ---- the snow bunny the kids made: a still picture
    const bi = o.bunny; const bc = rcol(WH, tone);
    const q = 1.3; // (pass 17: the bunny drawn 1.3x larger)
    P_(bi, BALL, B.x, by + 0.45 * q, B.z, bc, 1, 0.95 * q); P_(bi + 1, BALL, B.x + 0.05 * q, by + 0.98 * q, B.z, bc, 1, 0.6 * q); P_(bi + 2, -EAR, B.x - 0.1 * q, by + 1.4 * q, B.z - 0.02, rcol(EARC, tone), 1, 0.66 * q); P_(bi + 3, EAR, B.x + 0.2 * q, by + 1.4 * q, B.z - 0.02, rcol(EARC, tone), 1, 0.66 * q); // (pass 18: a real ear, mirrored for the other)
    P_(bi + 4, DOT, B.x - 0.06 * q, by + 1.02 * q, B.z - 0.2, NOSE, 1, 0.1 * q); P_(bi + 5, DOT, B.x + 0.16 * q, by + 1.02 * q, B.z - 0.2, NOSE, 1, 0.1 * q); P_(bi + 6, DOT, B.x + 0.05 * q, by + 0.93 * q, B.z - 0.3, CARROT, 1, 0.16 * q);
    P_(bi + 7, DOT, B.x + 0.04 * q, by + 0.74 * q, B.z - 0.14, RED, 1, 0.34 * q); P_(bi + 8, DOT, B.x, by + 0.05, B.z, SHADE, 0.3, 2.0 * q);
    cnt('bunny', bi, 9);
    // ---- the rare reindeer along the east treeline, once a walk (not in reduced motion)
    if (motion && st.rare && st.deers === 0 && t >= R.from && t < R.last) { st.deers = 1; st.deerAt = t; try { sleighBells(audio, 90, 0.1); } catch { /* optional */ } }
    const dr = st.deerAt >= 0 ? deerAt(t - st.deerAt) : { f: 0, a: 0 }; const f = dr.f; const x = R.x0 + (R.x1 - R.x0) * f; const z = R.z0 + (R.z1 - R.z0) * f; const gy = P.snowY(x, z); const ea = dr.a; const di2 = o.deer; const stride = Math.sin(f * 60);
    const bob = 0.03 * Math.abs(stride); const dcol = rcol(DEER, tone); const fd = faceOf(cx, cz, x, z, R.x1 - R.x0, R.z1 - R.z0);
    P_(di2, DOT, x, gy + 0.07, z, SHADE, 0, 3.2); // (a spare slot: a soft blob here showed a pale square)
    P_(di2 + 1, (stride > 0 ? DEERA : DEERB) * fd, x, gy + 1.3 + bob, z, dcol, ea, 2.7);
    if (!lite) for (let j = 0; j < 3; j++) { const u = (((T * 0.5 + j / 3) % 1) + 1) % 1; const dz = -1.2 - 0.5 * u; P_(di2 + 2 + j, DOT, x, gy + 2.15 + bob + 0.4 * u, z + dz, BREATH, ea * (1 - u) * 0.6, 0.2 + 0.3 * u); }
    cnt('deer', di2, nDeer);
    return 0; // (it asks nothing of the night's glow)
  }
  return { step, state: st, count: N, offsets: o, dispose() { /** @type {Uint8Array} */ (st.vis).fill(0); } };
}
