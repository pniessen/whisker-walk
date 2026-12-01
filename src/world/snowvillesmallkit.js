// SNOWVILLE SMALL-LIFE KIT: the helpers passes 16 to 20 each carried a copy of (one smoothstep, the grey-level pen for the 64 px atlas cells, the pooled-slot writer with its tint and count). Pure; no state of its own.
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const BLACK = [0.03, 0.035, 0.08]; // (the crow's and the cats' near-black)
import * as P from './snowvilleplan.js';
import { takeVoice, soundCtx } from './snowvillesound.js';
export const SHADE = [0.36, 0.48, 0.82]; // (the soft blue blob under a small creature)
export const count = (create) => (rung = 'high') => create({ put: () => {}, rung, dry: true }).count; // (a pass's slot count, without making it)
/** One tiny oscillator sound under the chime voice cap: shape(freq, gain, now) draws its curves; each ping starts it silent; stops stop seconds on. Without a real audio object: nothing. */
export function blip(audio, cost, type, stop, shape) {
  const ac = soundCtx(audio); if (!ac || !takeVoice(ac, cost)) return false;
  const now = ac.currentTime; const o = ac.createOscillator(); const g = ac.createGain(); o.type = type;
  shape(o.frequency, g.gain, now); o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(now); o.stop(now + stop); return true;
}
/** One soft peak on a gain: silent at s, up to peak by s + a, silent again by s + d. */
export const ping = (gp, s, peak, a, d) => { gp.setValueAtTime(0.0001, s); gp.exponentialRampToValueAtTime(peak + 0.0001, s + a); gp.exponentialRampToValueAtTime(0.0001, s + d); };
/** A cottage by id, and a point in its own frame (lx along its front, lz out from it) in the world, with its right and outward unit vectors. */
export const cott = (id) => /** @type {(typeof P.COTTAGES)[number]} */ (P.COTTAGES.find((k) => k.id === id));
export const toWorld = (c, lx, lz) => { const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); return { x: c.x + lx * co + lz * s, z: c.z - lx * s + lz * co, rx: co, rz: -s, nx: s, nz: co }; };
export const sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** The pen for one atlas drawing: grey levels tint the colour. E ellipse, L round line, T polygon, at(cell, draw) clips draw to the 64 px cell. */
export function cellPen(g) {
  const gr = (v) => `rgb(${v},${v},${v})`;
  const E = (x, y, rx, ry, v, rot = 0) => { g.fillStyle = gr(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const L = (x0, y0, x1, y1, w, v) => { g.strokeStyle = gr(v); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const T = (pts, v) => { g.fillStyle = gr(v); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const at = (c, f) => { g.save(); g.translate(c * 64, 0); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); };
  return { gr, E, L, T, at };
}
/** The slot writer of one voice: P_ puts a slot and notes whether it shows (st.vis), rcol tints a colour (one reused array), cnt counts the shown slots of a group into st.shown[k]. Gives st.vis its one bounded array. */
export function slotKit(st, put) {
  st.vis = new Uint8Array(st.count);
  const P_ = (i, cell, x, y, z, rgb, a, s) => { st.vis[i] = a > 0.01 ? 1 : 0; put(i, cell, x, y, z, rgb, a, s); };
  const tmp = [0, 0, 0]; const rcol = (a, g) => { tmp[0] = a[0] * g; tmp[1] = a[1] * g; tmp[2] = a[2] * Math.min(1, g * 1.06); return tmp; };
  const cnt = (k, from, c) => { let s = 0; for (let i = 0; i < c; i++) if (st.vis[from + i]) s++; st.shown[k] = s; };
  return { P_, rcol, cnt };
}
