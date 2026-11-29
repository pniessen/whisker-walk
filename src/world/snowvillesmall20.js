// SNOWVILLE, BEAUTY PASS 20: CATS AT THE WINDOWS AND A CAT ON THE STEP. NET ZERO triangles, meshes and casters: no new object. Every picture is one more slot of pass 12's pooled Points ("snowville:night"); the atlas gains
// two silhouette cells (a cat sitting, a cat in a loaf), drawn by drawSmall20Cells below. Part of the lazy story stage; nothing here runs at start-up. What passes 11 to 19 did not do (they gave her outdoor animals, a kite,
// the baker's tray and the family walking past the windows; nobody sat IN a window and nothing slept on a doorstep):
//   (a) CATS IN THE WINDOWS: a dark cat sits on the sill of the baker's right-hand window (beside the loaves) and of the west cottage's, a black shape on the warm glass. It breathes, blinks (two pale eyes), now and then
//       turns its head the other way; when she walks up to the window it stands up taller and gives one tiny mew (one chime voice, no tune), then settles. At dusk the eyes catch the lamplight.
//   (b) A CAT ON THE STEP: a dark cat curled in a loaf on the north cottage's doorstep by day, a black shape on the white; its tail tip twitches, its ear flicks, a breath of warm air rises. When she comes close it sits
//       up and mews once; when she has walked away it curls up again. Gone indoors at night.
// Reduced motion = still (the window cats sit, the step cat sleeps; no breath, blink, turn, twitch, mew); identical at every hour and date. Lite = one window cat and no breath. Draws no random number, reads no clock
// (time as `t`, the hour's dusk as `night`). Pooled: nothing grows; the mew is a one-shot under the chime voice cap. Colours are darker and bluer than they look (the layer blends normally, so the black reads on the snow).
import * as P from './snowvilleplan.js';
import { takeVoice, soundCtx } from './snowvillesound.js';
import { DOT } from './snowvilletales.js';
export const CATSIT = 21; export const CATLOAF = 22; export const CELLS = 23; // (pass 20's atlas cells: a cat sitting, a cat in a loaf; drawn facing screen-right, a negative number mirrors)

const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const SMALL20 = Object.freeze({
  windows: Object.freeze([Object.freeze({ id: 'baker', side: 1, size: 0.85, per: 11, ph: 2 }), Object.freeze({ id: 'west2', side: -1, size: 0.85, per: 14, ph: 7 })]), // (side: -1 left, 1 right window as seen from the front)
  step: Object.freeze({ id: 'north1', side: 1.15, out: 0.8, size: 0.74, near: 3.2, back: 5 }), // (the doorstep: a metre to the right of the door, just off the wall)
  look: 5.2, mew: 0.5,
});
const BLACK = [0.03, 0.035, 0.08]; const SLATE = [0.07, 0.08, 0.16]; const EYE = [0.9, 0.85, 0.2]; const BREATH = [0.8, 0.88, 1]; const SHADE = [0.36, 0.48, 0.82];

const toWorld = (c, lx, lz) => { const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); return { x: c.x + lx * co + lz * s, z: c.z - lx * s + lz * co, rx: co, rz: -s, nx: s, nz: co }; };
const cott = (id) => P.COTTAGES.find((k) => k.id === id);
/** Where a window cat sits (world x, z, the sill's height above the ground, the sideways step and the outward normal). Pure. */
export function windowSpot(i) { const W = SMALL20.windows[i]; const c = cott(W.id); const w = toWorld(c, W.side * c.w * 0.32, c.d / 2 + 0.26); return { ...w, y: P.snowY(c.x, c.z) - 0.08 + c.h * 0.55 - 0.12 }; }
/** Where the step cat lies (world x, z, the ground there) and the way the doorway faces. Pure. */
export function stepSpot() { const S = SMALL20.step; const c = cott(S.id); const w = toWorld(c, S.side, c.d / 2 + S.out); return { ...w, y: P.snowY(w.x, w.z) }; }

/** Draw pass 20's two cells (64 px each, from x = 21 * 64): grey levels tint the colour (white = full, darker = shade); the shapes face screen-right. */
export function drawSmall20Cells(g) {
  const gr = (v) => `rgb(${v},${v},${v})`; const E = (x, y, rx, ry, v, rot = 0) => { g.fillStyle = gr(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const L = (x0, y0, x1, y1, w, v) => { g.strokeStyle = gr(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const T = (pts, v) => { g.fillStyle = gr(v); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const at = (c, f) => { g.save(); g.translate(c * 64, 0); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); };
  at(CATSIT, () => { // sitting, seen a little from the side: pointed ears, a round head, a pear body, the tail curled round the front
    L(40, 58, 54, 57, 5, 225); L(54, 57, 58, 46, 5, 225); L(58, 46, 54, 38, 4.4, 225);
    E(28, 44, 14, 17, 245, 0.08); E(30, 22, 10.5, 9.5, 255); T([20, 19, 21, 3, 29, 14], 255); T([40, 19, 38, 3, 31, 14], 255); E(24, 59, 7, 3, 215); E(35, 59, 7, 3, 215);
  });
  at(CATLOAF, () => { // a loaf: the body a low dome, the head laid on the front paws, the tail tip out behind
    L(9, 55, 3, 51, 5, 225); E(30, 47, 25, 14, 245); E(48, 39, 9.5, 8.5, 255); T([41, 35, 42, 22, 49, 31], 255); T([53, 33, 57, 21, 60, 35], 255); E(46, 56, 10, 3, 210);
  });
}

// ---- sound (optional: nothing without a real, unmuted audio object; one chime voice under the cap) ----------------------------------------------------------------------------------------------------
export function catMew(audio, k = 0, gain = 1) { // one tiny "mew": a short rising then falling note
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, 0.45)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'triangle'; const f0 = 640 + 40 * (k % 3);
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f0 * 1.5, now + 0.1); o.frequency.exponentialRampToValueAtTime(f0 * 0.9, now + 0.3); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.004 * gain + 0.0001, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
  o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(now); o.stop(now + 0.4); return true;
}

export function small20Count(rung = 'high') { return createSmall20({ put: () => {}, rung, dry: true }).count; }
export function createSmall20({ put, audio = null, rung = 'high', motion = true, dry = false }) {
  const lite = rung === 'lite'; const nW = lite ? 1 : SMALL20.windows.length; const nB = lite ? 0 : 2;
  const o = {}; let N = 0; const take = (k, c) => { o[k] = N; N += c; }; take('win', nW * 3); take('step', 3 + nB);
  const st = { count: N, last: -1, mews: 0, near: new Array(nW).fill(0), up: new Array(nW).fill(0), stepUp: 0, stepAway: 0, stepFled: 0, shown: { win: 0, step: 0 }, pos: { wx: 0, wy: 0, wz: 0, sx: 0, sy: 0, sz: 0 } };
  if (dry) return { count: N, offsets: o, state: st };
  st.vis = new Uint8Array(N); const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  const spots = []; for (let i = 0; i < nW; i++) spots.push(windowSpot(i)); const SS = stepSpot(); const SP = SMALL20;

  function step({ t, cat, night = 0 }) {
    const T = motion ? t : 0; const cx = cat?.x ?? 0; const cz = cat?.z ?? 0; const dt = st.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - st.last)); st.last = t; const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt));
    const tone = motion ? 1 - 0.2 * night : 1; const day = motion ? 1 - sm((night - 0.55) / 0.2) : 1; const dusk = motion ? night : 0;
    // ---- the cats in the windows
    for (let i = 0; i < nW; i++) {
      const W = SP.windows[i]; const w = spots[i]; const k = o.win + i * 3; const dd = Math.hypot(cx - w.x - w.nx * 2.2, cz - w.z - w.nz * 2.2);
      if (motion) { const near = dd < 3.4; if (near && !st.near[i]) { st.mews++; try { catMew(audio, st.mews, 1); } catch { /* optional */ } } st.near[i] = near ? 1 : 0; st.up[i] = ease(st.up[i], near ? 1 : 0, 3); }
      const u = st.up[i]; const breath = motion ? 0.025 * Math.sin(T * 1.9 + i * 2) : 0; const turn = motion && Math.floor((T + W.ph) / W.per) % 2 ? -1 : 1;
      const blink = motion && ((T + W.ph * 1.7) % 5.3) < 0.18; const S = W.size * (1 + breath + 0.16 * u);
      const x = w.x + w.nx * 0.02; const z = w.z + w.nz * 0.02; const y = w.y + 0.42 * S - 0.1; // (the sill is at the cell's foot; the cell's centre is half its height above it)
      P_(k, CATSIT * turn, x, y, z, rcol(i ? SLATE : BLACK, tone), 1, S);
      const ea = blink ? 0 : motion ? 0.55 + 0.4 * dusk : 0.55; const hy = y + S * (10 / 64); const hx = (turn > 0 ? -2 : 2) / 64 * S; // (the head sits left of the cell's middle when it faces right)
      P_(k + 1, DOT, x + w.rx * (hx - 4.2 / 64 * S) + w.nx * 0.03, hy, z + w.rz * (hx - 4.2 / 64 * S) + w.nz * 0.03, EYE, ea, 0.065);
      P_(k + 2, DOT, x + w.rx * (hx + 4.2 / 64 * S) + w.nx * 0.03, hy, z + w.rz * (hx + 4.2 / 64 * S) + w.nz * 0.03, EYE, ea, 0.065);
      st.pos.wx = x; st.pos.wy = y; st.pos.wz = z;
    }
    cnt('win', o.win, nW * 3);
    // ---- the cat on the step
    const si = o.step; const dd = Math.hypot(cx - SS.x, cz - SS.z);
    if (motion) {
      if (dd < SP.step.near) { if (st.stepUp < 0.05 && !st.stepFled) { st.stepFled = 1; st.mews++; try { catMew(audio, st.mews, 1); } catch { /* optional */ } } st.stepUp = ease(st.stepUp, 1, 4); st.stepAway = 0; }
      else { st.stepAway += dt; if (st.stepAway > SP.step.back && dd > SP.step.near + 2) st.stepUp = ease(st.stepUp, 0, 0.6); }
      if (st.stepUp < 0.1) st.stepFled = 0;
    }
    const up = motion ? st.stepUp : 0; const awake = up > 0.5; const here = day; const bre = motion ? 0.03 * Math.sin(T * 1.5) : 0; const sz = SP.step.size * (1 + (awake ? 0.18 : bre));
    const sit = awake ? CATSIT : CATLOAF; const hy = SS.y + (awake ? 0.5 : 0.38) * sz;
    P_(si, sit * (SS.rx >= 0 ? 1 : -1), SS.x, hy, SS.z, rcol(BLACK, tone), here, sz);
    const flick = motion && !awake ? Math.max(0, Math.sin(T * 6)) * (Math.sin(T * 0.7) > 0.55 ? 1 : 0) : 0;
    P_(si + 1, DOT, SS.x - SS.rx * 0.5 * sz, SS.y + 0.1 * sz + 0.07 * flick, SS.z - SS.rz * 0.5 * sz, rcol(BLACK, tone), awake ? 0 : here, 0.12); // (the tail tip, twitching)
    P_(si + 2, DOT, SS.x, SS.y + 0.02, SS.z, SHADE, 0.3 * here, 0.55 * sz); // (its shadow on the step)
    for (let j = 0; j < nB; j++) { const v = motion ? ((T * 0.3 + j * 0.5) % 1 + 1) % 1 : 0; const b = motion && !awake ? Math.min(1, v / 0.2) * (1 - v) : 0; P_(si + 3 + j, DOT, SS.x + SS.rx * 0.22 * sz + SS.nx * (0.05 + 0.1 * v), SS.y + 0.55 * sz + 0.45 * v, SS.z + SS.rz * 0.22 * sz + SS.nz * (0.05 + 0.1 * v), BREATH, 0.5 * b * here, 0.14 + 0.2 * v); }
    cnt('step', si, 3 + nB); st.pos.sx = SS.x; st.pos.sy = hy; st.pos.sz = SS.z;
    return 0;
  }
  return { step, state: st, count: N, offsets: o, dispose() { st.vis.fill(0); } };
}
