// Bonebrook Valley: the soil. What the valley floor is made of, as a warm river-flat of the late Jurassic is: short, sun-bleached turf over sandy loam, bare tan earth worn along the paths, damp dark
// green and pale wet sand along the brook, dry ochre where the sun bakes it, a litter of fallen fronds under the tree ferns, grey scree and dust at the foot of the pale cliffs. Two things carry it:
//   1. a tiling GRAIN MAP (3 m a tile: blade strokes of turf, soil flecks, small pale pebbles; also its own bump, so the low sun rakes across it), on the lawn's own material;
//   2. a PATCH MAP laid over the whole valley by world position (one 256 px texture, 0.3 m a texel): the colour of the place, edge to edge, soft: ochre and green drifts, the trodden verge of every
//      path (frayed by noise, never a straight line), the brook's banks, the litter, the dust. Where its alpha is up it takes the lawn's colour over; where it is 0 the lawn shows as it was.
// No extra triangles and no extra draw call: it is the lawn's own material, changed. Pure and seeded (hash01 and fixed numbers): no random number, no clock, no canvas.
// bonebrookstageb.js calls dressGround(scene) when its chunk loads.
import * as THREE from 'three';
import * as P from './bonebrookplan.js';
import { hash01 } from './hashmath.js';

export const SOIL = Object.freeze({ tile: 3, size: 256, bump: 0.55, patch: 256, span: 80 }); // metres a grain tile covers, its pixels, the bump's strength, the patch map's pixels and metres

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const step = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

/** Smooth value noise at (x, z) over a lattice of `s` metres. */
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) {
  const u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), a = step(0, 1, u - i), b = step(0, 1, v - j);
  return mix(mix(hash01(i, j, salt), hash01(i + 1, j, salt), a), mix(hash01(i, j + 1, salt), hash01(i + 1, j + 1, salt), a), b);
}
/** Value noise that tiles over `n` cells (u and v in 0..1). */
function tileNoise(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n, /** @type {number} */ salt) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = step(0, 1, x - i), b = step(0, 1, y - j);
  const h = (/** @type {number} */ p, /** @type {number} */ q) => hash01(((p % n) + n) % n, ((q % n) + n) % n, salt);
  return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b);
}

// ---- the grain map ------------------------------------------------------------------------------------------------------------------
/** The grain map as a repeating colour texture and its height (for the bump): turf blade strokes, soil flecks and small pale pebbles. Same every time. */
export function createSoilTextures() {
  const n = SOIL.size, lum = new Float32Array(n * n), tint = new Float32Array(n * n), high = new Float32Array(n * n);
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const u = (px + 0.5) / n, v = (py + 0.5) / n, o = py * n + px;
      lum[o] = 0.95 + 0.14 * tileNoise(u, v, 6, 31) + 0.1 * tileNoise(u, v, 24, 32) - 0.12;
      high[o] = 0.35 + 0.3 * tileNoise(u, v, 12, 33) + 0.2 * tileNoise(u, v, 48, 34);
    }
  }
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ dl, /** @type {number} */ dt, /** @type {number} */ dh) => {
    const o = (((Math.round(y) % n) + n) % n) * n + (((Math.round(x) % n) + n) % n);
    lum[o] += dl; tint[o] += dt; high[o] += dh;
  };
  // blade strokes: short bright and dark streaks that lean the way their patch of turf does
  for (let k = 0; k < 1500; k++) {
    const x = hash01(k, 1, 41) * n, y = hash01(k, 2, 42) * n, lean = -1.57 + 2.2 * (tileNoise(x / n, y / n, 5, 43) - 0.5) + (hash01(k, 3, 44) - 0.5) * 1.8;
    const len = 4 + 6 * hash01(k, 4, 45), light = hash01(k, 5, 46) > 0.4;
    for (let s = 0; s < len; s++) {
      const f = s / len, taper = 1 - 0.6 * f;
      put(x + Math.cos(lean) * s, y + Math.sin(lean) * s, (light ? 0.13 : -0.1) * taper, light ? 0.5 * taper : -0.2 * taper, (light ? 0.22 : -0.1) * taper);
    }
  }
  // soil flecks
  for (let k = 0; k < 150; k++) { const x = hash01(k, 6, 47) * n, y = hash01(k, 7, 48) * n; put(x, y, -0.14, -0.3, -0.06); put(x + 1, y, -0.07, -0.1, 0); }
  // small pale pebbles with a shade on the lower side (a lit dome)
  for (let k = 0; k < 46; k++) {
    const cx = hash01(k, 8, 49) * n, cy = hash01(k, 9, 50) * n, r = 1.4 + 2.6 * hash01(k, 10, 51) ** 2, warm = hash01(k, 11, 52);
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy) / r;
      if (d >= 1) continue;
      const dome = Math.sqrt(1 - d * d), lit = 0.5 - (dx + dy) * 0.12 / r;
      put(cx + dx, cy + dy, (0.2 + 0.5 * dome * lit - 0.2) * 0.9 - 0.05, 0.3 + warm * 0.4, 0.55 * dome);
    }
  }
  const data = new Uint8Array(n * n * 4), hd = new Uint8Array(n * n * 4);
  for (let o = 0; o < n * n; o++) {
    const w = Math.max(0.3, lum[o]), t = tint[o];
    data[o * 4] = Math.round(255 * clamp01(w * (1 + 0.05 * t))); data[o * 4 + 1] = Math.round(255 * clamp01(w * (1 + 0.02 * t))); data[o * 4 + 2] = Math.round(255 * clamp01(w * (1 - 0.1 * t))); data[o * 4 + 3] = 255;
    hd[o * 4] = hd[o * 4 + 1] = hd[o * 4 + 2] = Math.round(255 * clamp01(high[o])); hd[o * 4 + 3] = 255;
  }
  const make = (/** @type {Uint8Array} */ px, /** @type {boolean} */ colour) => {
    const tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (colour) tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };
  return { map: make(data, true), height: make(hd, false) };
}

// ---- the patch map ------------------------------------------------------------------------------------------------------------------
const hex3 = (/** @type {number} */ h) => /** @type {[number, number, number]} */ ([(h >> 16) & 255, (h >> 8) & 255, h & 255]);
const TAN = hex3(0xb59a66), TRODDEN = hex3(0xa6895a), OCHRE = hex3(0xb4a860), LUSH = hex3(0x5f8f3e), DAMP = hex3(0x5c7a40), WETSAND = hex3(0xcdb98a), DRYTURF = hex3(0x9ab258);
const LITTER = hex3(0x8e7a4a), LITTER_DARK = hex3(0x6c5a38), DUST = hex3(0xb8a070), SCREE = hex3(0x9a8e78), CLIFFGREEN = hex3(0x72964a);
const _out = /** @type {[number, number, number, number]} */ ([0, 0, 0, 0]);
const TREES = P.treeFerns();

/** The patch map's colour (0-255 r, g, b) and how strongly it takes over from the lawn (0 to 1) at (x, z). Soft everywhere: every edge is a smoothstep, frayed by noise. */
export function patchAt(/** @type {number} */ x, /** @type {number} */ z) {
  const n1 = vnoise(x, z, 9, 61), n2 = vnoise(x + 13, z - 7, 3.2, 62), n3 = vnoise(x - 5, z + 9, 1.1, 63), n4 = vnoise(x + 31, z + 17, 5.5, 64);
  let r = 0, g = 0, b = 0, a = 0;
  const lay = (/** @type {number[]} */ c, /** @type {number} */ t) => { if (t <= 0) return; const k = clamp01(t); r = mix(r, c[0], a < 1e-4 ? 1 : k); g = mix(g, c[1], a < 1e-4 ? 1 : k); b = mix(b, c[2], a < 1e-4 ? 1 : k); a = a + (1 - a) * k; };
  // sun-bleached turf and baked ochre drifting over the open ground, the lush green where it stays damp
  lay(DRYTURF, step(0.5, 0.8, n1) * 0.5 * (0.6 + 0.6 * n2));
  lay(OCHRE, step(0.55, 0.8, n4) * 0.62);
  lay(LUSH, step(0.45, 0.68, vnoise(x - 20, z + 4, 7, 65)) * 0.55);
  // the brook: damp, dark, lush ground on both banks, then a strip of pale wet sand at the water's edge
  const bg = P.brookGap(x, z), edge = 0.5 + 0.7 * n3;
  lay(DAMP, (1 - step(0.1, 2.6 + 1.2 * n2, bg)) * 0.7);
  lay(LUSH, (1 - step(0.8, 3.2, bg)) * step(0.5, 0.7, n2) * 0.45);
  lay(WETSAND, (1 - step(0.15, edge + 0.4, bg)) * 0.9);
  // the cliffs' feet: dust and grey scree in drifts, with a green fringe of grass above it
  const north = 1 - step(-27.5, -22, z); // (the north wall is the tall one)
  lay(CLIFFGREEN, (1 - step(-23.5, -20, z)) * step(0.4, 0.7, n2) * 0.3);
  lay(DUST, north * (0.35 + 0.5 * step(0.35, 0.65, n2)));
  lay(SCREE, north * step(-26.4, -25.2, z) * (0.35 + 0.5 * n3));
  lay(DUST, Math.max(0, 1 - step(2.5, 6.5, Math.hypot(x - P.TENT.x + 1, z - P.TENT.z))) * 0.75); // the dig tent's trodden dust
  // fallen fronds under the tree ferns: brown and olive, broken into flecks
  for (const t of TREES) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < 3.4 * t.s + 1) lay(n3 > 0.5 ? LITTER : LITTER_DARK, (1 - step(0.6, 2.7 * t.s * (0.8 + 0.4 * n2), d)) * (0.55 + 0.4 * step(0.3, 0.6, n3)));
  }
  // the worn verge of every path: trodden tan earth that frays out into the turf (never a straight edge), the middle of the walk left to the path's own sand
  const pg = P.pathGap(x, z);
  lay(TRODDEN, (1 - step(-0.4, 0.55 + 0.9 * n2 + 0.5 * n3, pg)) * 0.8);
  lay(TAN, (1 - step(0.35, 1.5 + 1.1 * n2, pg)) * 0.35 * (0.4 + n3));
  _out[0] = r / 255; _out[1] = g / 255; _out[2] = b / 255; _out[3] = clamp01(a);
  return _out;
}

/** The patch map as a texture over the valley (SOIL.span metres square, centred on the valley's middle). Same every time. */
export function createPatchTexture() {
  const n = SOIL.patch, data = new Uint8Array(n * n * 4), s = SOIL.span;
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const x = ((px + 0.5) / n - 0.5) * s, z = ((py + 0.5) / n - 0.5) * s, p = patchAt(x, z), o = (py * n + px) * 4;
      data[o] = Math.round(255 * p[0]); data[o + 1] = Math.round(255 * p[1]); data[o + 2] = Math.round(255 * p[2]); data[o + 3] = Math.round(255 * p[3]);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Puts the grain map, its bump and the patch map on a lawn mesh's own material (a standard material: its shader is edited, so rain and dusk still colour it). Returns what to dispose. */
export function dressLawn(/** @type {THREE.Mesh} */ lawn) {
  const old = /** @type {THREE.MeshStandardMaterial} */ (lawn.material);
  const { map, height } = createSoilTextures(), patch = createPatchTexture();
  const rep = /** @type {THREE.PlaneGeometry} */ (lawn.geometry).parameters.width / SOIL.tile;
  map.repeat.set(rep, rep); height.repeat.set(rep, rep);
  const mat = new THREE.MeshStandardMaterial({ color: old.color, roughness: 0.96, metalness: 0, vertexColors: true, map, bumpMap: height, bumpScale: SOIL.bump });
  const uniforms = { uPatch: { value: patch }, uSpan: { value: SOIL.span } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBbXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBbXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBbXZ;\nuniform sampler2D uPatch;\nuniform float uSpan;')
      .replace('#include <color_fragment>', [
        '#include <color_fragment>', // (the vertex colours first: the patch map then takes over from them, so its colours are the colours seen)
        'vec4 bbPatch = texture2D(uPatch, vBbXZ / uSpan + 0.5);',
        'diffuseColor.rgb = mix(diffuseColor.rgb, bbPatch.rgb * texture2D(map, vMapUv).rgb, bbPatch.a);',
      ].join('\n'));
  };
  mat.customProgramCacheKey = () => 'bonebrook-lawn';
  lawn.material = mat;
  old.dispose();
  return { mat, textures: [map, height, patch] };
}

/** The lawn of a built scene (the big ground plane the world tagged), or null. */
export function findLawn(/** @type {THREE.Object3D} */ scene) {
  return /** @type {THREE.Mesh | null} */ (scene.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && c.userData.ground && /** @type {THREE.Mesh} */ (c).geometry.type === 'PlaneGeometry') ?? null);
}
