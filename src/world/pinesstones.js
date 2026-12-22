// The Pines' two truce stones, rebuilt (landmark and walls pass). The old stone was one smooth lumpy cone
// of nine facets. A real standing stone of this kind of country (an old glacial greywacke or sandstone slab
// in a pine-and-bog valley) is made of layers: uneven courses with ledges where a hard bed sticks out,
// a vertical crack, damp dark feet, moss on the ledges and the shaded north side, pale lichen, and a few
// fallen chips at its foot. Same promises as pineslandmarks.js standingStoneData (the foot stays inside the
// collider radius, about 1.25 m tall, a small lean), checked by the rows in test/pines.contract.test.js.
// PURE: arrays only, no Three object (see pineskit.js).
import { mulberry32, seedFromCode } from '../rng.js';
import { kit, rgbLin, mixc, shade, clamp01, hash3, pebble } from './pineskit.js';

const TAU = Math.PI * 2;
// the beds of the stone, from a dark damp one to a pale dry one (sRGB, matched to the old stone's grey-green)
const BEDS = [0x7a8270, 0x82857a, 0x727a6c].map(rgbLin);
const DAMP = rgbLin(0x464c3e);
const MOSS = rgbLin(0x5f7a3e);
const MOSS_DARK = rgbLin(0x47602f);
const LICHEN = rgbLin(0xb9bf8c);
const RUST = rgbLin(0xb08a4c);
const CRACK = rgbLin(0x2c3028);

const FY = [0, 0.1, 0.22, 0.34, 0.47, 0.6, 0.72, 0.83, 0.93]; // heights of the nine rings, as a fraction of h
const FR = [0.72, 0.74, 0.74, 0.72, 0.69, 0.64, 0.57, 0.48, 0.35]; // their radii, as a fraction of r

/**
 * @param {string} seedKey @param {number} r the collider radius @param {number} h how tall it stands
 */
export function truceStoneData(seedKey, r, h) {
  const rnd = mulberry32(seedFromCode(`truce-layers:${seedKey}`));
  const salt = seedFromCode(seedKey) % 997;
  const sides = 11;
  const phase = rnd() * TAU;
  const leanDir = rnd() * TAU;
  const lean = Math.tan((2.5 + rnd() * 3) * Math.PI / 180);
  const lx = Math.cos(leanDir) * lean, lz = Math.sin(leanDir) * lean;
  const lump = Array.from({ length: sides }, () => 1 + (rnd() * 2 - 1) * 0.1);
  // each bed sticks out or sits back: ledges where a hard bed stands proud
  const bulge = FY.map((_, i) => (i === 0 ? 1 : (i % 2 ? 0.965 : 1.02) + (rnd() - 0.5) * 0.03));
  const tone = FR.map((_, i) => BEDS[Math.floor(rnd() * BEDS.length) % BEDS.length] || BEDS[i % BEDS.length]);
  const crack = Math.floor(rnd() * sides);
  const rings = FY.map((fy, ri) => {
    const y0 = fy * h;
    return Array.from({ length: sides }, (_, k) => {
      const a = phase + (k / sides) * TAU;
      let rr = r * FR[ri] * bulge[ri] * (ri === 0 ? Math.min(lump[k], 1.1) : lump[k] * (1 + (rnd() * 2 - 1) * 0.04));
      if (k === crack && ri >= 2) rr *= 0.9;
      return [Math.cos(a) * rr + lx * y0, y0 + (ri === FY.length - 1 ? Math.cos(a - leanDir - 1.3) * 0.04 * h : 0), Math.sin(a) * rr + lz * y0];
    });
  });
  const top = rings[rings.length - 1];
  const apex = [lx * h * 0.97, h * (0.975 + rnd() * 0.02), lz * h * 0.97];
  const K = kit(true);
  // the colour of one patch of face between rings band and band+1, at side k
  /** @param {number} band @param {number} k */
  const faceColour = (band, k) => {
    const a = phase + ((k + 0.5) / sides) * TAU;
    const north = clamp01(-Math.sin(a));
    const y = (FY[band] + FY[band + 1]) / 2 * h;
    let c = mixc(tone[band], tone[Math.min(band + 1, tone.length - 1)], 0.4 + 0.15 * hash3(k, band, salt));
    c = mixc(c, DAMP, clamp01(1 - y / 0.42) * 0.8); // damp, dark feet
    // moss: the ledges (the hollow of a bed) and the shaded side, thickest low down
    const ledge = band % 2 === 1 ? 0.3 : 0.05;
    const moss = clamp01(north * 0.7 * (1 - FY[band]) + ledge * hash3(k * 3, band, salt + 1) - 0.12);
    c = mixc(c, hash3(k, band, salt + 2) < 0.5 ? MOSS : MOSS_DARK, clamp01(moss * 1.2) * 0.8);
    const f = hash3(k * 7, band * 5, salt + 3);
    if (f < 0.07 && band >= 2) c = mixc(c, LICHEN, 0.5); // pale lichen patches
    else if (f > 0.96 && band >= 2) c = mixc(c, RUST, 0.55); // an iron stain
    if (k === crack && band >= 2) c = mixc(c, CRACK, 0.7); // the crack
    return shade(c, (0.9 + 0.18 * hash3(band, 17, salt + 5)) * (0.97 + hash3(band, k, salt + 4) * 0.05));
  };
  for (let b = 0; b + 1 < rings.length; b++) {
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      const inside = [lx * (FY[b] * h), (FY[b] + FY[b + 1]) / 2 * h, lz * (FY[b] * h)];
      K.quad(rings[b][k], rings[b + 1][k], rings[b + 1][k1], rings[b][k1], faceColour(b, k), inside);
    }
  }
  // the top: mossy, with a pale lichen crown
  for (let k = 0; k < sides; k++) {
    const k1 = (k + 1) % sides;
    const c = mixc(mixc(MOSS, MOSS_DARK, hash3(k, 9, salt)), LICHEN, hash3(k, 11, salt) < 0.25 ? 0.5 : 0);
    K.tri(top[k], apex, top[k1], shade(c, 0.95 + hash3(k, 13, salt) * 0.1), [apex[0], apex[1] - 0.3, apex[2]]);
  }
  // fallen chips at the foot, half in the ground (inside the collider radius)
  const chips = 5;
  for (let i = 0; i < chips; i++) {
    const a = phase + (i / chips) * TAU + rnd() * 0.5;
    const rad = r * (0.7 + rnd() * 0.06), cr = r * (0.15 + rnd() * 0.06), ch = cr * (0.6 + rnd() * 0.4);
    const wet = mixc(tone[i % tone.length], DAMP, 0.45);
    pebble(K, Math.cos(a) * rad, 0, Math.sin(a) * rad, cr, ch, a, (_i, topSide) => shade(topSide ? mixc(wet, MOSS, 0.4) : wet, 0.9 + rnd() * 0.15));
  }
  return K.done();
}
