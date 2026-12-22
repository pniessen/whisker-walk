// NATURE KIT, GROUND: makePaintedGround. Paints a world's whole floor from a recipe (naturegroundpaint.js) and shows it with one patched standard material:
//   the colour map (at most 1024 texels a side, mipmapped) read by world x and z, so it fits a flat plane, a slope or a rolling heightfield alike;
//   the ground's own pattern and bedded stones from a small repeating tile (naturegroundlooks.js), chosen per texel by the map's alpha (the path is calm);
//   the fine grain at the cat's feet, read at two scales so the repeat is not seen, faded out between 6 and 22 m from the eye (with the mipmaps), so it never shimmers far off.
// Two ways to use it: `onto` a world's own ground mesh (its material is swapped for the painted one, so there is no new draw and nothing to fight in depth; the old one comes back on dispose),
// or, without `onto`, its own surface laid on `heightAt` (one draw, polygon-offset over the world's ground, so it never flickers).
// The material survives a clone (the walk's dusk and rain tint per-walk clones of the ground's material, render/dusk.js), because the patch is part of its class.
// No light, no collider, no see-through layer, no motion (ground is still: update does nothing, and reduced motion is the same frame). Seeded only.
import * as THREE from 'three';
import { GROUNDS, patternBytes } from './naturegroundlooks.js';
import { paintBytes, tierName, MAX_MAP } from './naturegroundpaint.js';

/** @typedef {import('./naturegroundpaint.js').Recipe} Recipe */
/** @typedef {{ name?: string, label?: string, rung?: number, bare?: boolean } | string | null | undefined} TierLike */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {Recipe & { onto?: THREE.Mesh, grain?: number, angle?: number, tier?: TierLike, reducedMotion?: boolean, key?: string, cell?: number }} PaintedGroundOptions */
/** @typedef {{ object: THREE.Mesh, material: PaintedGroundMaterial, update: (t: number, cat?: CatSpot) => void, setTier: (tier: TierLike) => void, dispose: () => void, stats: { w: number, h: number, ms: number, bytes: number, draws: number, triangles: number } }} PaintedGround */

export const GRAIN_FADE = Object.freeze([6, 22]); // metres from the eye: the grain is whole nearer than the first and gone past the second

/** The shared uniform set of one painted ground (every clone of its material reads the same objects). */
function uniformsFor(/** @type {THREE.DataTexture} */ map, /** @type {THREE.DataTexture} */ pat, /** @type {import('./naturegroundpaint.js').Box} */ B, /** @type {number} */ tile, /** @type {number} */ angle, /** @type {number} */ contrast, /** @type {number} */ warmth, /** @type {number} */ grain) {
  return {
    ngMap: { value: map },
    ngPat: { value: pat },
    ngBox: { value: new THREE.Vector4(B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ) },
    ngRot: { value: new THREE.Vector4(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)) },
    ngTile: { value: new THREE.Vector2(tile, 0.9) }, // the pattern's tile and the grain's (metres)
    ngAmt: { value: new THREE.Vector4(contrast, 0.55, 1, warmth) }, // pattern, stones, detail on (1) or off (0, LITE), warm/cool shift
    ngGrain: { value: grain * 0.7 },
    ngFade: { value: new THREE.Vector2(GRAIN_FADE[0], GRAIN_FADE[1]) },
  };
}

const VERT_HEAD = 'varying vec2 vNgXZ;';
const FRAG_HEAD = `uniform sampler2D ngMap; uniform sampler2D ngPat; uniform vec4 ngBox; uniform vec4 ngRot; uniform vec2 ngTile; uniform vec4 ngAmt; uniform float ngGrain; uniform vec2 ngFade;
varying vec2 vNgXZ;`;
const FRAG_BODY = `{
  vec4 ngP = texture2D( ngMap, ( vNgXZ - ngBox.xy ) / ngBox.zw );
  vec3 ngC = ngP.rgb;
  if ( ngAmt.z > 0.5 ) {
    float ngFar = smoothstep( ngFade.x, ngFade.y, length( vViewPosition ) );
    float ngOwn = clamp( ( ngP.a - 0.12 ) / 0.38, 0.0, 1.0 ), ngStone = clamp( ngP.a * 2.0 - 1.0, 0.0, 1.0 );
    vec4 ngT = texture2D( ngPat, vec2( dot( vNgXZ, ngRot.xy ), dot( vNgXZ, ngRot.zw ) ) / ngTile.x );
    ngC *= 1.0 + ( ngT.r - 0.5 ) * 2.0 * ngAmt.x * ngOwn * ( 1.0 - ngStone ) * ( 1.0 - 0.5 * ngFar );
    ngC *= 1.0 + ( ngT.g - 0.5 ) * 2.0 * ngAmt.y * ngStone;
    ngC *= vec3( 1.0 + ( ngT.a - 0.5 ) * ngAmt.w, 1.0, 1.0 - ( ngT.a - 0.5 ) * ngAmt.w );
    if ( ngGrain > 0.0 && ngFar < 1.0 ) {
      float ngA = texture2D( ngPat, vNgXZ / ngTile.y ).b, ngB = texture2D( ngPat, vNgXZ / ( ngTile.y * 2.71 ) + 0.37 ).b;
      ngC *= 1.0 + ( ( ngA - 0.5 ) * 1.3 + ( ngB - 0.5 ) * 0.7 ) * ngGrain * ( 0.35 + 0.65 * ngOwn ) * ( 1.0 - ngFar );
    }
  }
  diffuseColor.rgb *= ngC;
}`;

/** A standard material that reads the painted ground. Its patch is part of the class, so a clone (dusk, rain) keeps it and shares the textures and the uniforms. */
export class PaintedGroundMaterial extends THREE.MeshStandardMaterial {
  /** @param {THREE.MeshStandardMaterialParameters} [params] @param {Record<string, THREE.IUniform>} [uniforms] */
  constructor(params, uniforms) {
    super(params);
    /** @type {Record<string, THREE.IUniform>} */ this.ngUniforms = uniforms ?? {};
    this.isPaintedGround = true;
  }
  /** @param {THREE.WebGLProgramParametersWithUniforms} shader */
  onBeforeCompile(shader) {
    Object.assign(shader.uniforms, this.ngUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNgXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${FRAG_BODY}`);
  }
  customProgramCacheKey() { return 'natureground-v1'; }
  /** @param {PaintedGroundMaterial} source */
  copy(source) {
    super.copy(source);
    this.ngUniforms = source.ngUniforms ?? {};
    return this;
  }
}

/** A DataTexture from bytes: mipmapped, anisotropic; `colour` maps are sRGB, the pattern tile is data. */
function texture(/** @type {Uint8Array} */ data, /** @type {number} */ w, /** @type {number} */ h, /** @type {boolean} */ colour) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = colour ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const patterns = /** @type {Map<string, ReturnType<typeof patternBytes>>} */ (new Map());
const painted = /** @type {Map<string, ReturnType<typeof paintBytes>>} */ (new Map());

/** The surface the kit lays itself when there is no `onto` mesh: a grid of `cell` metres on `heightAt` (flat without it), a hair above the world's ground. */
function surface(/** @type {import('./naturegroundpaint.js').Box} */ B, /** @type {((x: number, z: number) => number) | undefined} */ heightAt, /** @type {number} */ cell) {
  const nx = Math.max(1, Math.round((B.maxX - B.minX) / cell)), nz = Math.max(1, Math.round((B.maxZ - B.minZ) / cell));
  const g = new THREE.PlaneGeometry(B.maxX - B.minX, B.maxZ - B.minZ, nx, nz);
  g.rotateX(-Math.PI / 2);
  g.translate((B.minX + B.maxX) / 2, 0, (B.minZ + B.maxZ) / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, (heightAt ? heightAt(pos.getX(i), pos.getZ(i)) : 0) + 0.004);
  g.computeVertexNormals();
  return g;
}

/**
 * Paints a whole floor. Needs `ground` (a kind from GROUNDS) and `box` (the floor's extent: the whole ground mesh, edge to edge). See docs/nature-kit/ground.md.
 * @param {PaintedGroundOptions} o @returns {PaintedGround}
 */
export function makePaintedGround(o) {
  const look = GROUNDS[o.ground];
  if (!look) throw new Error(`natureground: no ground called ${o.ground}`);
  const tier = tierName(o.tier), size = Math.min(MAX_MAP, o.size ?? 512);
  const key = o.key ? `${o.key}:${size}` : null;
  const bytes = (key && painted.get(key)) || paintBytes({ ...o, size });
  if (key && !painted.has(key)) painted.set(key, bytes);
  const pb = patterns.get(o.ground) ?? patternBytes(o.ground);
  patterns.set(o.ground, pb);
  const map = texture(bytes.data, bytes.w, bytes.h, true), pat = texture(pb.data, pb.n, pb.n, false);
  const uniforms = uniformsFor(map, pat, o.box, look.tile, o.angle ?? 0, look.contrast, look.warmth, Math.max(0, Math.min(1, o.grain ?? 0.5)));
  const material = new PaintedGroundMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }, uniforms);
  material.name = `natureground:${o.ground}`;
  /** @param {TierLike} t */
  const setTier = (t) => { const n = tierName(t); uniforms.ngAmt.value.z = n === 'lite' ? 0 : 1; uniforms.ngGrain.value = n === 'high' ? Math.max(0, Math.min(1, o.grain ?? 0.5)) * 0.7 : n === 'low' ? Math.max(0, Math.min(1, o.grain ?? 0.5)) * 0.5 : 0; };
  setTier(tier);
  /** @type {THREE.Mesh} */ let mesh;
  /** @type {THREE.Material | THREE.Material[] | null} */ let before = null;
  if (o.onto) {
    mesh = o.onto;
    before = mesh.material;
    mesh.material = material;
  } else {
    mesh = new THREE.Mesh(surface(o.box, o.heightAt, o.cell ?? 1), material);
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -2;
    mesh.name = 'natureground:floor';
    mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  }
  const tris = mesh.geometry.index ? mesh.geometry.index.count / 3 : mesh.geometry.attributes.position.count / 3;
  let done = false;
  return {
    object: mesh,
    material,
    update() {}, // the ground does not move
    setTier,
    dispose() {
      if (done) return;
      done = true;
      if (before && mesh.material === material) mesh.material = before;
      else if (!o.onto) { mesh.removeFromParent(); mesh.geometry.dispose(); }
      material.dispose(); map.dispose(); pat.dispose();
    },
    stats: { w: bytes.w, h: bytes.h, ms: Math.round(bytes.ms), bytes: bytes.data.length + pb.data.length, draws: o.onto ? 0 : 1, triangles: o.onto ? 0 : tris },
  };
}
