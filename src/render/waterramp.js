// The water's baked textures: the tileable ripple normal map, and the depth
// colour ramp with its roughness map. Split out of water.js (which re-exports
// rippleHeight and waterRamp); createWater is the only caller of the builders.
import * as THREE from 'three';
import { wadeLine } from './wadeline.js';
import { mulberry32 } from '../rng.js';
import { ALL_SHORES, clamp01, waterBox, shoreDepth, realShoreOf, distToPieces } from './watershore.js';
/** @import * as W from '../types/water.js' */

// --- ripple (normal map) -----------------------------------------------------

// 128 is the whole budget: the map tiles every RIPPLE_TILE_M metres, so a
// texel is under 3cm of world at the surface and mipmaps carry everything past
// a few metres out. 256 would double the upload to buy detail that the scroll
// speed smears away anyway.
export const RIPPLE_TEX = 128;

// Six sine trains, as [cyclesU, cyclesV, amplitude]. Integer cycle counts are
// what make the field exactly tileable, so any non-integer texture.repeat
// still wraps seamlessly and we never have to round a footprint's extent up to
// a whole tile. Amplitude falls roughly as 1/|k| (pink-ish), which puts about
// the same slope energy in every train: one long swell with progressively
// finer chop riding on it, and no single direction to follow.
const WAVE_TRAINS = [
  [1, 0, 1.00],
  [0, 1, 0.78],
  [2, 1, 0.44],
  [1, -2, 0.36],
  [3, 2, 0.21],
  [-2, 3, 0.17],
];

// Peak tangent-space slope baked into the map, before normalScale. 0.5 is a
// ~27-degree face at the very steepest texel of the field and much less
// everywhere else; the artistic dial the integration pass would actually turn
// is NORMAL_SCALE (water.js), and this only sets the headroom it works within.
export const SLOPE = 0.5;

// --- depth ramp + shoreline (colour and roughness maps) ----------------------

// Target world size of one texel in the ramp map. 0.35m keeps the foam band
// (0.9m) about three texels wide, which is the minimum that still reads as a
// LINE at the water's edge rather than as a smear, without paying for a
// resolution the ramp's smooth gradients cannot use.
export const RAMP_TEXEL_M = 0.35;
export const RAMP_MIN = 16;
export const RAMP_MAX = 256; // caps the seaside's 140m axis at ~0.55m/texel

// Roughness at the rim and out in the deep, baked into the roughness map, plus
// what the foam band pushes toward.
//
// 0.22 sits deliberately ABOVE the floor materials.js's SURFACE_PRESETS note
// establishes: below about 0.15 the baked RoomEnvironment probe is too
// low-resolution to blur, and its texel structure shows through as hard bright
// blobs. That table's own `water` preset is 0.12 — a hair under that floor,
// and its comment says why it accepts the risk: "the plane has no ripple
// geometry at all, so this small roughness is standing in for the fine surface
// chop that the mesh does not have". This module supplies that chop, as a
// normal map, so it does not need to borrow gloss to fake it and can stay on
// the safe side of the probe's limit.
//
// THE TWO OVERLAP, and the integration pass has to be told which wins where.
// The preset's own line is "Still water — ponds, the harbour, puddles", and
// the first two of those are exactly the three bodies this module takes over.
// The split is the footprint record: a body with a `waters` entry is drawn by
// createWater and does not want the preset; water WITHOUT a footprint record —
// the park fountain's disc (park.js, a r-2.2 cylinder inside the fountain's
// own collider, which is why v19 deliberately did not declare it), puddles —
// is small, still, unreachable or both, and the preset is exactly right for
// it. Neither should be applied twice.
//
// It is 0.22 rather than 0.15 for a second reason found by looking at it: the
// world's lighting (a 2.2-intensity sun plus a 0.9 ambient) already drives the
// diffuse term near clipping, and a tighter specular lobe on top of that turns
// the whole near half of a pond into an undifferentiated white wash under ACES.
// The ripple, not the gloss, is what carries the read; the gloss only has to be
// enough to let the ripple catch something.
//
// The rim is far rougher because shallow, broken, sand-stirred water genuinely
// is, and because a uniform mirror across 80x140m of sea would be the exact
// tech-demo look we are avoiding. Foam is rougher still: froth has no specular.
export const ROUGH_DEEP = 0.22;
export const ROUGH_SHORE = 0.62;
export const ROUGH_FOAM = 0.85;

// --- small pure helpers ------------------------------------------------------

function smoothstep(/** @type {number} */ edge0, /** @type {number} */ edge1, /** @type {number} */ x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

// Nearest power of two at or above `v`, clamped. Powers of two are not
// required by WebGL2, but they keep mipmap chains exact and the memory
// arithmetic obvious.
function pow2Ceil(/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) {
  const p = 2 ** Math.ceil(Math.log2(Math.max(1, v)));
  return Math.min(hi, Math.max(lo, p));
}

/**
 * The ripple height field, in tile-normalised UV. Exported because its ONE
 * load-bearing property — exact periodicity, so the scrolled map has no seam —
 * is a property of this function and is far easier to assert here than by
 * staring at the encoded bytes. h(u, v) === h(u + 1, v) === h(u, v + 1).
 */
export function rippleHeight(/** @type {number} */ u, /** @type {number} */ v, /** @type {readonly number[]} */ phases) {
  let h = 0;
  for (let k = 0; k < WAVE_TRAINS.length; k++) {
    const [nu, nv, amp] = WAVE_TRAINS[k];
    h += amp * Math.sin(Math.PI * 2 * (nu * u + nv * v) + phases[k]);
  }
  return h;
}

// --- texture builders --------------------------------------------------------

function dataTexture(/** @type {Uint8Array} */ buf, /** @type {number} */ width, /** @type {number} */ height, /** @type {{ srgb?: boolean, repeat?: boolean }} */ { srgb = false, repeat = false } = {}) {
  const tex = new THREE.DataTexture(buf, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  // DataTexture defaults to NearestFilter and no mipmaps, which on a surface
  // this large would alias into a shimmering mess at any distance. Everything
  // here is a smooth gradient, so trilinear is both correct and free.
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  // Only the albedo ramp is a colour; the normal and roughness maps are data
  // and must stay in linear space or three will de-gamma them into nonsense.
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * The tileable ripple normal map. Two passes over 128x128: one to find the
 * field's actual peak gradient, one to encode against it. Self-normalising
 * rather than divided by a hand-tuned constant, so retuning WAVE_TRAINS cannot
 * silently make the surface flat or spiky — SLOPE stays exactly the steepest
 * face in the map whatever the trains are.
 */
export function buildRippleTexture(/** @type {number} */ seed) {
  const n = RIPPLE_TEX;
  const rng = mulberry32(seed);
  const phases = WAVE_TRAINS.map(() => rng() * Math.PI * 2);
  const gu = new Float32Array(n * n);
  const gv = new Float32Array(n * n);
  let peak = 1e-6;
  for (let j = 0; j < n; j++) {
    const v = (j + 0.5) / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      // Analytic gradient of rippleHeight — no finite differences, so the
      // encoded normals stay exact at any texture resolution.
      let du = 0;
      let dv = 0;
      for (let k = 0; k < WAVE_TRAINS.length; k++) {
        const [nu, nv, amp] = WAVE_TRAINS[k];
        const c = Math.cos(Math.PI * 2 * (nu * u + nv * v) + phases[k]) * amp * Math.PI * 2;
        du += c * nu;
        dv += c * nv;
      }
      const idx = j * n + i;
      gu[idx] = du;
      gv[idx] = dv;
      const m = Math.hypot(du, dv);
      if (m > peak) peak = m;
    }
  }
  const buf = new Uint8Array(n * n * 4);
  const k = SLOPE / peak;
  for (let idx = 0; idx < n * n; idx++) {
    // Tangent-space normal of a heightfield: (-dh/du, -dh/dv, 1), normalised.
    let nx = -gu[idx] * k;
    let ny = -gv[idx] * k;
    const nz = 1;
    const len = Math.hypot(nx, ny, nz);
    nx /= len;
    ny /= len;
    const o = idx * 4;
    buf[o] = Math.round((nx * 0.5 + 0.5) * 255);
    buf[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    buf[o + 2] = Math.round((nz / len * 0.5 + 0.5) * 255);
    buf[o + 3] = 255;
  }
  return { texture: dataTexture(buf, n, n, { repeat: true }), phases };
}

/**
 * Shallow / deep / foam, derived from the ONE colour a call site already has —
 * the tint its water plane is painted today (pond 0x7ab0d8, sea 0x4a90c0,
 * canal 0x24445e). Deriving rather than asking for three colours is what keeps
 * the integration a one-line change per area and keeps the three bodies
 * recognisably themselves: the Docks canal stays the dour dark-slate water the
 * area's overcast palette needs, the park pond stays a friendly cyan.
 *
 * BOTH ENDS ARE DARKER THAN THE AUTHORED COLOUR, which looks wrong written
 * down and is the single most important thing here. The scene runs a
 * 2.2-intensity sun over a 0.9 ambient, roughly a 2.7x gain on the diffuse
 * term, so any albedo much above mid-grey clips and ACES desaturates it toward
 * white. The pond's authored 0x7ab0d8 is already at lightness 0.66 — i.e. the
 * flat plane that ships today is ALREADY rendering as a near-white disc, which
 * is a good part of why it does not read as water. Lifting a "shallow" tint
 * above it, as the first pass here did, only made that worse. So the authored
 * hex is treated as the body's IDENTITY, not as one of its two ends, and both
 * ends are placed below it.
 *
 * All of this is done explicitly in SRGBColorSpace. THREE.ColorManagement is
 * on by default, so getHSL/setHSL without a colour space argument would work
 * in linear-sRGB, where "lightness * 0.55" is a visibly different (and much
 * darker) operation than the one these numbers were picked against.
 */
export function waterRamp(/** @type {THREE.ColorRepresentation} */ base, style = 'clear') {
  const hsl = /** @type {THREE.HSL} */ ({});
  new THREE.Color(base).getHSL(hsl, THREE.SRGBColorSpace);
  const rgb = (/** @type {THREE.Color} */ c) => {
    const t = /** @type {THREE.RGB} */ ({});
    c.getRGB(t, THREE.SRGBColorSpace);
    return [t.r * 255, t.g * 255, t.b * 255];
  };
  if (style === 'bog') {
    // A bog is peat-stained and still: no bluing with depth, no white rim.
    // The deep end keeps 90% of the authored lightness (the authored hex IS
    // the murk, so darkening it to 55% would turn a small bog into a black
    // hole), and the edge is a dull green-brown, never foam-white.
    const at = (/** @type {number} */ h, /** @type {number} */ sat, /** @type {number} */ l) => rgb(new THREE.Color().setHSL(h, Math.min(1, sat), l, THREE.SRGBColorSpace));
    return {
      deep: at(hsl.h, hsl.s, hsl.l * 0.9),
      shallow: at((hsl.h + 0.01) % 1, hsl.s * 0.85, Math.min(0.42, hsl.l * 1.12)),
      foam: at(hsl.h, hsl.s * 0.6, Math.min(0.42, hsl.l + 0.12)),
    };
  }
  return {
    // Deep: 55% of the authored lightness, a touch more saturated. Depth eats
    // the long wavelengths, so real deep water is both darker and bluer.
    deep: rgb(new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.10), hsl.l * 0.55, THREE.SRGBColorSpace)),
    // Shallow: 85% of the authored lightness — a step DOWN from it, not up
    // (see above) — desaturated, and nudged a hair around the wheel toward
    // green, because shallow water is tinted by the sand and silt it is
    // standing on and not merely by less of the same blue. The rim still reads
    // as the pale end of the ramp: the gap to `deep` is what makes it pale,
    // and the foam band above supplies the actual highlight.
    shallow: rgb(new THREE.Color().setHSL((hsl.h + 0.012) % 1, hsl.s * 0.75, hsl.l * 0.85, THREE.SRGBColorSpace)),
    // Foam: not white. Keeping a quarter of the hue's saturation stops the
    // rim reading as a hard graphic outline against the water.
    foam: rgb(new THREE.Color().setHSL(hsl.h, hsl.s * 0.25, 0.93, THREE.SRGBColorSpace)),
  };
}

/**
 * The depth ramp (albedo) and the matching roughness map, generated in one
 * pass because both are functions of the same shore distance.
 *
 * TEXEL -> WORLD, and why the orientation cannot bite us. Every water mesh
 * here is rotated -PI/2 about x, which sends local +y to world -z. PlaneGeometry
 * and CircleGeometry both run u along local +x and v along local +y, so
 * u = 0..1 is world minX..maxX and v = 0..1 is world maxZ..minZ. DataTexture
 * (unlike CanvasTexture) has flipY false, so data row 0 is v = 0. Hence row j
 * walks SOUTH from maxZ. Getting this backwards would be invisible on the pond
 * and the canal, whose ramps are symmetric in z — but not on the seaside,
 * whose only shore is minX and whose ramp is not symmetric in anything.
 */
export function buildRampTextures(/** @type {W.WaterShape} */ w, /** @type {{ shelf: number, foamWidth: number, foamStrength: number, colors: W.RampColors, withRoughness: boolean, waters?: readonly W.WaterShape[] }} */ { shelf, foamWidth, foamStrength, colors, withRoughness, waters }) {
  const box = waterBox(w);
  const width = box.maxX - box.minX;
  const depth = box.maxZ - box.minZ;
  const nx = pow2Ceil(width / RAMP_TEXEL_M, RAMP_MIN, RAMP_MAX);
  const nz = pow2Ceil(depth / RAMP_TEXEL_M, RAMP_MIN, RAMP_MAX);
  const shores = w.kind === 'circle' ? ALL_SHORES : (w.shores ?? ALL_SHORES);
  const real = realShoreOf(w, waters, shores);
  const wade = Math.max(0, w.shallow ?? 0);
  const col = new Uint8Array(nx * nz * 4);
  const rough = withRoughness ? new Uint8Array(nx * nz * 4) : null;
  const { deep, shallow, foam } = colors;
  for (let j = 0; j < nz; j++) {
    const z = box.maxZ - ((j + 0.5) / nz) * depth;
    for (let i = 0; i < nx; i++) {
      const x = box.minX + ((i + 0.5) / nx) * width;
      let d = shoreDepth(w, x, z, shores);
      // Near the outline, partly under another water: distance to real shore (realShoreOf).
      if (real && d < shelf) d = Math.max(d, distToPieces(real, x, z));
      // t: 0 at the rim, 1 once `shelf` metres in (no facing shore: Infinity, open deep water).
      const wl = wadeLine(smoothstep(0, shelf, d), d, wade);
      const t = wl.t;
      // f: 1 right at the rim, 0 by `foamWidth` in (negative d, a circle's bounding-box corners, clamps to 1, harmless).
      const f = Math.min(1, (1 - smoothstep(0, foamWidth, d)) * foamStrength + wl.line);
      const o = (j * nx + i) * 4;
      for (let c = 0; c < 3; c++) {
        col[o + c] = Math.round(mix(mix(shallow[c], deep[c], t), foam[c], f));
      }
      col[o + 3] = 255;
      if (rough) {
        const r = mix(mix(ROUGH_SHORE, ROUGH_DEEP, t), ROUGH_FOAM, f);
        // roughnessMap is sampled from .g, but every channel is filled: a
        // single-channel format would leave .g at 0 and mirror-finish the
        // whole surface, which is a genuinely spectacular way to fail.
        const b = Math.round(clamp01(r) * 255);
        rough[o] = b;
        rough[o + 1] = b;
        rough[o + 2] = b;
        rough[o + 3] = 255;
      }
    }
  }
  return {
    color: dataTexture(col, nx, nz, { srgb: true }),
    roughness: rough ? dataTexture(rough, nx, nz) : null,
    size: [nx, nz],
  };
}
