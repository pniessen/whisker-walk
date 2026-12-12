// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 25 (2026-11-29), a lantern-lit boat coming home, sparks of plankton in the night surf, a stray dog on the strand, and pass 24's tern splash as a ring. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail25 each frame; fixed slots, nothing made or grown while she walks):
//   THE BOAT    at dusk (1 walk in 3, not in a storm) a small fishing boat with a lantern at its mast glides in from the east, rides a while in the bay with its lantern doubled in the water, then eases out again.
//   THE PLANKTON on a calm night (1 in 3) six sparks of green-blue light flare one after another in the wash of the surf.
//   THE DOG     at dawn and dusk (1 in 5, calm) a stray dog trots down the strand, stops to sniff the tide line, trots on and is gone; three paw prints stay behind it for a while.
//   THE RING    pass 24's tern, as it plunges, now leaves a clear ring of six drops that widens and fades (the tern itself is drawn by pass 24).
// Reduced motion: the boat rides at its mooring with its lantern steady, the sparks glow evenly, the dog stands sniffing. Lite: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { heatHour } from './lighthousedetail23.js';

export const D25 = Object.freeze({ solid: 10, glow: 8, solidLite: 0, glowLite: 0, boatEvery: 3, planktonEvery: 3, dogEvery: 5, ring: 6, boatRound: 110, dogRound: 36, boatZ: -4, boatMoor: 60, boatFar: 90, sparks: 6, strandX: 33.2, strandZ: 30 });
/** Whether a walk in room `seed` sees the boat (1 in 3) / the plankton (1 in 3) / the dog (1 in 5). Pure. */
export const boatWalk = (/** @type {number} */ seed) => walk(seed, 89, 59, D25.boatEvery);
export const planktonWalk = (/** @type {number} */ seed) => walk(seed, 97, 61, D25.planktonEvery);
export const dogWalk = (/** @type {number} */ seed) => walk(seed, 101, 67, D25.dogEvery);
/** The hours of the boat's dusk, the dog's dawn and dusk (0..1). Pure. */
export const boatHour = (/** @type {number} */ h) => span(h, 17.2, 20.6, 0.9);
export const dogHour = (/** @type {number} */ h) => Math.max(span(h, 6, 8.5, 0.6), span(h, 17, 19.4, 0.6));
/** The boat at walk second t: { x, e (0..1 seen) }. Glides in, rides at its mooring, eases out; the rest of the round it is gone. Pure. */
export const boatAt = (/** @type {number} */ t) => { const r = (((t % D25.boatRound) + D25.boatRound) % D25.boatRound); const inK = sst(r / 40); const outK = sst((r - 75) / 30); return { x: D25.boatFar + (D25.boatMoor - D25.boatFar) * inK + (D25.boatFar - D25.boatMoor) * outK, e: sst(r / 5) * sst((D25.boatRound - 3 - r) / 5) }; };
/** The dog at walk second t: { z, sniff (0..1), e }. Trots in, stops to sniff for five seconds, trots on, gone by 30 s. Pure. */
export const dogAt = (/** @type {number} */ t) => { const r = (((t % D25.dogRound) + D25.dogRound) % D25.dogRound); const u = r < 12 ? 0.5 * r / 12 : r < 17 ? 0.5 : Math.min(1, 0.5 + 0.5 * (r - 17) / 13); return { z: D25.strandZ - 18 * u, sniff: r >= 12 && r < 17 ? 1 : 0, e: sst(r / 2) * sst((30 - r) / 2) }; };
/** Spark k's glow at walk second t, 0..1: they flare in turn along the wash. Pure. */
export const sparkAt = (/** @type {number} */ t, /** @type {number} */ k) => Math.max(0, Math.sin(t * 1.3 - k * 0.9)) ** 6;

/** One frame of pass 25. `put` is the tide module's; `st` its state. Returns the glow weight. */
export function drawDetail25(/** @type {{ put: (...a: number[]) => void, t: number, hour: number, motion: boolean, lite: boolean, wx?: { storm: number } | null, seed: number, gy: (x: number, z: number) => number, boat?: unknown, plankton?: unknown, dog?: unknown, ring?: { s: number, x: number, z: number, k: number } | null, frozen?: boolean }} */ { put, t, hour, motion, lite, wx, seed, gy, boat, plankton, dog, ring, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (/** @type {unknown} */ on, /** @type {(s: number) => boolean} */ w) => on === 'now' || (!frozen && w(seed));
  // ---- THE BOAT home at dusk, a lantern at its mast doubled in the water
  const bk = boatHour(h24) * calm;
  if (q(boat, boatWalk) && bk > 0.05) {
    const a = motion ? boatAt(t + 20) : { x: D25.boatMoor, e: 1 }; const bob = motion ? 0.07 * Math.sin(t * 0.9) : 0; const e = a.e * bk; const y = 1.4 + bob;
    if (e > 0.02) { put(0, a.x, y, D25.boatZ + 0, 6 * e, 0.13, 0.12, 0.15, KIND.trawler); const wink = motion ? 0.85 + 0.15 * Math.sin(t * 3.1) : 1; put(1, a.x, y + 0.6, D25.boatZ, 1.6 * e * wink, 1, 0.72, 0.3); put(1, a.x, 0.2, D25.boatZ, 2.2 * e * wink, 0.85, 0.55, 0.22); gw += 0.02 * e; }
  }
  // ---- THE PLANKTON sparking in the night surf
  const pk = heatHour(h24) * calm;
  if (q(plankton, planktonWalk) && pk > 0.05) {
    for (let k = 0; k < D25.sparks; k++) { const i = (motion ? sparkAt(t, k) : 0.4) * pk; if (i > 0.02) { put(1, 35.6 + 0.6 * Math.sin(k * 1.7), 0.3, 12 + k * 2.1, 0.9 * (0.5 + i), 0, 0.7, 0.6); gw += 0.003 * i; } }
  }
  // ---- THE DOG on the strand: trots down, sniffs the tide line, trots on; paw prints stay behind it
  const dk = dogHour(h24) * calm;
  if (q(dog, dogWalk) && dk > 0.1) {
    const a = motion ? dogAt(t + 14) : { z: D25.strandZ - 9, sniff: 1, e: 1 }; const e = a.e * dk; const x = D25.strandX + 0.4 * Math.sin(a.z * 0.5); const bob = motion ? (a.sniff ? 0.05 * Math.sin(t * 9) : 0.08 * Math.abs(Math.sin(t * 6))) : 0;
    if (e > 0.02) { put(0, x, gy(x, a.z) + 0.55 + bob, a.z, 2.2 * e, 0.3, 0.22, 0.14, KIND.dog); for (let k = 1; k <= 3; k++) { const z = a.z + 1.5 * k; if (z < D25.strandZ + 0.5) put(0, D25.strandX + 0.4 * Math.sin(z * 0.5) + (k % 2 ? 0.2 : -0.2), gy(x, z) + 0.13, z, 0.6 * e, 0.27, 0.23, 0.2, KIND.print); } }
  }
  // ---- THE RING: pass 24's tern splash, six drops spreading and fading (its plunge is ternAt in pass 24)
  if (ring && ring.s > 0) { const s = ring.s; const w = Math.sin(s * Math.PI); for (let k = 0; k < D25.ring; k++) { const an = (k / D25.ring) * 6.283 + 0.3; put(0, ring.x + Math.cos(an) * (0.3 + 1.7 * s), 0.3 + 0.35 * w * (1 - s), ring.z + Math.sin(an) * (0.3 + 1.7 * s) * 0.8, 0.6 * w * ring.k, 0.88, 0.93, 0.95, KIND.dot); } }
  return gw;
}
