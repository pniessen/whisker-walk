// SHARED NATURE KIT, water: makeRipples. Rings that spread and fade where something touches the water: a leading ring and a fainter one behind it, each a soft ribbon (alpha on its own
// edges, never a hard line), a little uneven. A fixed pool of slots in one mesh. Two ways to start one: `touch(x, z, t)` from the world (a frog, a dropped leaf, the paddle), and `ambient`
// spots where the water is touched now and then (a fish rising, an insect landing) at seeded times. Reduced motion: no new rings; a few frozen at a pleasing size at the ambient spots.
import { tierOf, countFor, nothing, bin, paintMaterial, liveMesh, streamOf, rgbOf, gridIndex, clamp01 } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

const SEG = 30; // points round a ring
const ROWS = 3; // inner edge (clear), crest, outer edge (clear)
const LIFE = 2.7; // seconds a ring lives
const AMBIENT = 2; // slots the ambient touches own (they are drawn from the clock alone: no state)

/**
 * makeRipples({ max, ambient, every, y, color, seed, tier, reducedMotion })
 * `max` slots (default 8, LOW half); `ambient` an array of { x, z } where the water is touched now and then, one every `every` seconds (default 4.5) somewhere among them; `y` the water's height.
 * Unlit (the foam colour is the world's to choose: tint it for dusk). Returns the usual { object, update, dispose } and `touch(x, z, t, strength?)`. 160 triangles a slot, one draw call. LITE nothing (touch does nothing).
 * @param {KitBase & { max?: number, ambient?: XZ[], every?: number, y?: number, color?: number }} o
 * @returns {Built & { touch: (x: number, z: number, t: number, strength?: number) => void, active: () => number }}
 */
export function makeRipples(o = {}) {
  const tier = tierOf(o), still = !!o.reducedMotion;
  const slots = countFor(Math.max(4, o.max ?? 8), tier);
  if (!slots) return Object.assign(nothing('naturewater:ripples'), { touch() {}, active: () => 0 });
  const rnd = streamOf(o.seed, 31), y = (o.y ?? 0.03) + 0.007, every = o.every ?? 4.5, spots = o.ambient ?? [];
  const rgb = rgbOf(o.color ?? 0xe6f1f4), bins = bin();
  const idx = new Uint32Array(slots * 2 * (ROWS - 1) * SEG * 6);
  let n = 0;
  for (let s = 0; s < slots * 2; s++) {
    const g = gridIndex(SEG + 1, ROWS); // a closed ribbon: SEG + 1 columns, the last column repeats the first
    for (let k = 0; k < g.length; k++) idx[n++] = g[k] + s * ROWS * (SEG + 1);
  }
  const V = slots * 2 * ROWS * (SEG + 1);
  const live = liveMesh(V, idx, bins.mat(paintMaterial({ transparent: true, unlit: true })), true, 'naturewater:ripples');
  bins.geo(live.geometry);
  const P = live.positions, C = live.colors;
  const cx = new Float32Array(slots), cz = new Float32Array(slots), born = new Float32Array(slots).fill(-1e9), power = new Float32Array(slots), phase = new Float32Array(slots);
  let next = AMBIENT, shown = 0;

  function touch(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ t, strength = 1) {
    if (still) return;
    cx[next] = x; cz[next] = z; born[next] = t; power[next] = strength; phase[next] = rnd() * 6.2832;
    next = next + 1 >= slots ? AMBIENT : next + 1;
  }
  function draw(/** @type {number} */ t) {
    shown = 0;
    if (spots.length && !still) { // the ambient touches: slot a holds the touch of period (now - a), worked out from the clock alone
      const period = Math.floor(t / every);
      for (let a = 0; a < AMBIENT; a++) {
        const kk = period - a, h = Math.sin(kk * 12.9898 + (o.seed ?? 1) * 78.233) * 43758.5453, f = h - Math.floor(h), sp = spots[Math.floor(f * spots.length)];
        cx[a] = sp.x + (((f * 7) % 1) - 0.5) * 0.4; cz[a] = sp.z + (((f * 13) % 1) - 0.5) * 0.4; born[a] = kk * every + f * every * 0.5; power[a] = 0.6 + 0.4 * ((f * 5) % 1); phase[a] = f * 6.2832;
      }
    }
    for (let s = 0; s < slots; s++) {
      const age = t - born[s], live1 = age >= 0 && age < LIFE;
      if (live1) shown++;
      for (let ring = 0; ring < 2; ring++) {
        const a = ring ? age - 0.3 : age, u = clamp01(a / LIFE), on = live1 && a > 0;
        const rad = 0.12 + (ring ? 0.78 : 1.1) * Math.pow(Math.max(a, 0), 0.82), half = 0.05 + 0.07 * u + (ring ? 0.015 : 0);
        const alpha = on ? power[s] * (ring ? 0.55 : 0.95) * Math.min(1, a * 6) * (1 - u) ** 1.3 : 0;
        const v0 = (s * 2 + ring) * ROWS * (SEG + 1);
        for (let i = 0; i <= SEG; i++) {
          const ang = (i % SEG) / SEG * 6.2832, wob = 1 + 0.045 * Math.sin(ang * 3 + phase[s]) + 0.025 * Math.sin(ang * 5 + phase[s] * 2);
          const cs = Math.cos(ang), sn = Math.sin(ang), r = rad * wob;
          for (let row = 0; row < ROWS; row++) {
            const rr = on ? r + (row - 1) * half : 0, vi = v0 + row * (SEG + 1) + i;
            P[vi * 3] = cx[s] + cs * rr; P[vi * 3 + 1] = y; P[vi * 3 + 2] = cz[s] + sn * rr;
            C[vi * 4] = rgb[0]; C[vi * 4 + 1] = rgb[1]; C[vi * 4 + 2] = rgb[2]; C[vi * 4 + 3] = row === 1 ? alpha : 0;
          }
        }
      }
    }
    live.touch();
  }
  // the still frame (and the first one): a few rings frozen mid-spread at the ambient spots
  if (still) {
    const k = Math.min(spots.length, slots, 3);
    for (let i = 0; i < k; i++) { cx[i] = spots[i].x; cz[i] = spots[i].z; born[i] = 0; power[i] = 0.9; phase[i] = i * 1.7; }
    draw(0.9 + 0.2 * k);
  } else draw(0);
  return {
    object: live.mesh,
    touch,
    active: () => shown,
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) {
      if (still) return;
      draw(t);
    },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}
