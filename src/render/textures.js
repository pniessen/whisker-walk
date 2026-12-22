import * as THREE from 'three';
import { mulberry32, seedFromCode } from '../rng.js';
import { INK, paintBrick, paintSiding, paintShingle, paintPlank, paintCobble, paintSand, paintGravel, paintGrass, paintFlagstone } from './texturepaint.js';
/** @typedef {{ metres: number, repeat: number[] }} SurfaceSpec */ /** @typedef {(ctx: CanvasRenderingContext2D, S: number, rand: () => number) => void} Painter */
// Procedural, asset-free tiling surface textures.
//
// Everything here is painted onto a <canvas> at runtime. There are no image
// files and there never will be: this game ships as an offline PWA on GitHub
// Pages, so an asset fetch is a failure mode we simply do not have.
//
// The precedent is already in the codebase — world/builder.js paints the TV
// panel onto a canvas and nametag.js paints a tag per cat, both wrapping the
// result in a CanvasTexture with an explicit colorSpace. This module is the
// same trick applied to surfaces, with three things those two do not need:
// memoisation, seamless tiling, and a quality-tier gate.
//
// ---------------------------------------------------------------------------
// TWO NAMESPACES. READ THIS BEFORE CALLING ANYTHING HERE.
// ---------------------------------------------------------------------------
// There are two vocabularies in the surface system and they are NOT the same
// set of names:
//
//   TEXTURES (this file, SURFACE_NAMES) — 9 painted tiles:
//     brick, siding, shingle, plank, cobble, sand, gravel, grass, flagstone
//
//   SURFACE PRESETS (materials.js, SURFACE_PRESET_NAMES) — 18 light
//     responses, of which 10 carry a map, and they do NOT map one-to-one
//     (10 presets over 9 tiles, because two presets share one):
//     'wood' uses the plank texture; 'cobble' AND 'wetStone' both use the
//     cobble texture; 'glass', 'bark', 'paintedMetal' and five others carry
//     no texture at all.
//
// A world file speaks PRESET names, because that is what litMaterial takes.
// This file speaks TEXTURE names. Everything a call site should need is
// therefore exported from materials.js in the preset vocabulary —
// litMaterial, surfaceMaterial, repeatFor, tileMetres — and nothing in this
// file takes a preset name.
//
// This was not always true, and the way it went wrong is the reason for the
// warning: repeatFor used to live here, keyed on texture names, so
// `repeatFor('wetStone', w, h)` fell through to a plausible-looking [1, 1]
// and rendered cobbles at three times their intended size, with no error and
// no warning. If you are adding a lookup that a world file might call, put it
// in materials.js and make it speak presets.
//
// ---------------------------------------------------------------------------
// THE ART-DIRECTION RULE, which every number below obeys
// ---------------------------------------------------------------------------
// materials.js line 1 says the cozy low-poly look stays flat and matte, and
// that is deliberate. Texture is exactly how cozy-low-poly turns into
// muddy-low-poly, so these maps are a *hint of grain*, not a skin.
//
// The rule, stated as a property of the finished pixels:
//
//     NO TEXEL IN ANY SURFACE MAY FALL BELOW FLOOR_LUM (0.87) LUMINANCE.
//
// Since every painter's ground is pure white, that also caps the total value
// range inside a tile at 13%. A brick reads as brick-ish at 3m and as flat
// colour at 20m; it never becomes a pattern competing with the silhouettes.
//
// Three mechanisms hold that property, in increasing order of how much they
// can be trusted:
//
//  1. DARKEN ONLY. Every painter starts from an opaque white ground and only
//     lays ink over it. A colour map multiplies the material's `color`, so a
//     white texel is a no-op — the flat colour the call site chose is still
//     the colour you see.
//
//  2. A STACKED-ALPHA BUDGET (see STACK_MAX). This is the part that was got
//     wrong the first time and is worth spelling out, because it is easy to
//     get wrong again: capping each individual stroke does NOT cap the
//     result. Overlapping source-over strokes composite multiplicatively —
//     three 0.14 passes over one texel give 1 - 0.86³ = 0.33, which is more
//     than twice the budget. So the alphas below are chosen so that the
//     WORST-CASE STACK at any texel stays under STACK_MAX, and each painter
//     states its own worst case explicitly. Where two strong marks would
//     otherwise cross (a shingle's split line and its course shadow, a
//     siding lap's shadow and its board curve) the painter is arranged so
//     they abut instead of overlapping, rather than being made weaker.
//
//  3. A HARD CLAMP, applied to the finished pixels (see clampToFloor). The
//     canvas is read back once, flattened onto opaque white, and if its
//     darkest texel is still under the floor, every texel is lerped toward
//     white until it isn't.
//
// (3) is the one that actually GUARANTEES the property. (1) and (2) are
// discipline, and discipline is what produced a near-black cobble grid the
// first time round: the painter laid its grout on a canvas it had forgotten
// to whiten, so the grout's raw RGB stayed the near-black ink itself. The
// clamp's flatten-onto-white step would have caught exactly that. Treat (3)
// as the invariant and (1)/(2) as how the surface gets to look deliberate on
// the way there — a painter that leans on the clamp will find its contrast
// silently scaled down and will just look washed out.
//
// What that costs a call site: a textured material reads slightly darker on
// average than the same colour untextured, because a tile's mean is below 1.
// Measured on the finished pixels, post-clamp:
//     min texel / mean / pixel sigma, per surface
//     brick   236  0.947  4.3      siding  222  0.980  6.9
//     shingle 225  0.963  5.9      plank   223  0.979  6.0
//     cobble  228  0.954 12.9      sand    228  0.969  6.2
//     gravel  225  0.961  7.9      grass   237  0.988  2.4
// Brick is the one worth compensating for — lighten the base colour by about
// 5% if a wall needs to land on exactly the colour it ships today; cobble,
// shingle and sand are 3-4% and only matter if a prop is colour-matched to a
// neighbour that is untextured.
//
// Sigma is in 8-bit steps and is the number to look at when asking "will
// anyone see this". Anything at or above ~2 reads on a real screen. Sand
// originally shipped at sigma 0.5 — under one value step — and was measured
// on the real renderer as literally invisible across three areas; see
// paintSand for the reasoning error that produced it.
//
// The fourth mechanism is free: mipmapping. At 20m a tile is under a pixel
// and trilinear filtering resolves it to its mean — flat colour, which is
// what the silhouette-driven look wants at that distance. So do NOT disable
// generateMipmaps here to "keep it crisp"; the blur at distance is the point.
//
// ---------------------------------------------------------------------------
// THE SECOND CHANNEL: derived normal maps (VISUAL-PASS.md 5.1)
// ---------------------------------------------------------------------------
// Everything above is about the COLOUR map and none of it has changed. The
// normal map is a second, derived channel over the same finished pixels:
// luminance is read back as a height field, Sobel gives its gradient, and the
// gradient is packed as a tangent-space normal. See deriveNormalPixels.
//
// Three properties of that arrangement are the whole reason it is allowed to
// exist next to the rules above:
//
//   * IT ADDS NOTHING TO THE COLOUR TILE. The painters are untouched, the
//     floor is untouched, the clamp is untouched and the stacked-alpha budget
//     is untouched. The derivation runs AFTER clampToFloor, on a separate
//     canvas, and never writes to the colour one. If you are here to make a
//     surface louder, this is not the lever — see VISUAL-PASS.md section 2.
//
//   * THE PAINTERS ARE ALREADY HEIGHT FIELDS, for free, because they are
//     darken-only over white. Ink depth IS depth: a mortar joint at 0.065
//     alpha is literally deeper than a brick face at 0.075 minus its jitter,
//     and a cobble grout channel at 0.12 is the deepest thing in the
//     vocabulary. So the RELATIVE relief across all eight surfaces is already
//     art-directed and a single shared gain preserves it. What the per-surface
//     `normalScale` in materials.js then dials is not "how bumpy is this
//     material" — the painter answered that — but "how much does the LIGHT
//     amplify it", which is a property of viewing geometry, not of the tile.
//
//   * IT IS HIGH-TIER ONLY, gated on the same switch the colour tiles use.
//
// One warning that is easy to miss and expensive to learn. The luminance floor
// caps the colour map's total contrast at 13%, and the eye reads that as a
// hint. It does NOT cap the normal map's effect, because a normal map does not
// multiply the surface — it steers a nonlinear lighting term. Under the 19.1
// degree sun this game now has, a ground plane's diffuse response is
// sin(19.1 deg) = 0.33, and tilting a facet by theta changes it to
// sin(19.1 + theta): +67% at 14 degrees of tilt. The same 14 degrees on a
// VERTICAL wall, where the sun is nearly perpendicular, changes N.L by about
// 0.33 * theta — five percent. That factor of roughly ten between a ground
// surface and a wall surface under this specific sun is why the normalScale
// table in materials.js is not one number, and why it is not the number your
// intuition from a noon sun would give you.

// ---------------------------------------------------------------------------
// Tile resolution
// ---------------------------------------------------------------------------
// 256x256, power-of-two. 256 rather than 128 because the structured surfaces
// (brick courses, shingle splits, plank seams) carry 1-2px lines, and at 128
// those lines land on half-pixels and alias into a shimmer as the camera
// moves — the single most un-cozy artefact available to us. 256 rather than
// 512 because the budget is texture memory on a phone: 256x256 RGBA is 256KB,
// ~350KB with the mip chain, and the full vocabulary of eight surfaces is
// therefore about 2.8MB *if every one of them is used*. They are built lazily,
// so a walk that never sees a brick never pays for brick. 512 would put the
// same vocabulary at 11MB, which is real money on a mid-range Android.
const TILE_PX = 256;

// Rec.709 luminance, 0..1 from 0..255 channels.
const lum = (/** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

// The floor, and the stroke budget derived from it.
//
// Compositing alpha `a` of INK over white gives luminance 1 - 0.863a, so the
// floor of 0.87 is reached at a = 0.151. STACK_MAX is set at 0.14 — the
// worst-case stack any painter is allowed to produce — which lands at
// luminance 0.879 and leaves a little margin for the rounding that a
// Uint8ClampedArray does on the way through the clamp.
export const FLOOR_LUM = 0.87;
const STACK_MAX = 0.14;

// ---------------------------------------------------------------------------
// The surface vocabulary
// ---------------------------------------------------------------------------
// Deliberately small and closed. Each entry declares:
//   metres      — how much WORLD SIZE one tile is meant to cover, so callers
//                 can derive a repeat from a face's real dimensions rather
//                 than guessing (see repeatFor).
//   repeat      — the fallback repeat when a caller asks for no specific one.
//                 Sized for a roughly 2m face, the commonest prop in the game.
//
// `metres` is ART scale, not survey scale. Real brick courses are 75mm; at
// that scale a 3.6m house wall carries 48 courses and reads as noise from any
// distance a player actually stands at. Every figure below is roughly 2-3x
// life size, which is the same exaggeration the low-poly geometry already
// applies to doors, windows and cats.
const SURFACES = /** @type {Record<string, SurfaceSpec>} */ ({
  // Running-bond brick. 4 courses, 2 stretchers per course.
  brick: { metres: 0.9, repeat: [2, 2] },
  // Horizontal lap siding / clapboard. 6 laps per tile ~= 0.2m exposure,
  // against a real 0.15m — the closest to life-size in the set, because lap
  // siding is the one surface whose whole read is the rhythm of its shadow
  // lines and stretching it loses that.
  siding: { metres: 1.2, repeat: [2, 2] },
  // Roof shingle. 4 courses, 4 tabs each.
  shingle: { metres: 1.0, repeat: [3, 3] },
  // Sawn planking with grain — decking, fences, crates, dock boards.
  // 4 planks per tile ~= 0.25m boards against a real 0.14m.
  plank: { metres: 1.0, repeat: [2, 2] },
  // Cobble setts. 4x4 stones ~= 0.3m each against real setts of 0.1-0.2m.
  // Chunky on purpose: a cobble you cannot pick out individually is just
  // noise, and noise is the thing this module exists not to add.
  cobble: { metres: 1.2, repeat: [3, 3] },
  // Beach sand. Fine speckle, so the tile has to stay small in world terms
  // or the grain stops being grain and becomes blotches.
  sand: { metres: 0.8, repeat: [6, 6] },
  // Road aggregate — an unmetalled lane, a park's gravel walk, a chip-sealed
  // street. Sand's coarser, angrier cousin, and it exists because two areas
  // were borrowing `sand` for roads and inheriting the wrong SCALE: sand's
  // grains are ~6mm at its 0.8m tile, where road aggregate is 10-40mm.
  //
  // 1.4m per tile is what makes those millimetres come out right. At 256px
  // that is 5.5mm of world per texel, so the 2px grain octave is an 11mm
  // fine, the 8px clump octave is a 44mm patch, and the scattered chips at
  // 4-7px are 22-38mm stones. That is the real grading of a crushed
  // aggregate, not an adjective.
  gravel: { metres: 1.4, repeat: [2, 2] },
  // Quay flagstones — the big dressed slabs a harbour edge is paved with.
  // 2 courses of slabs per tile, so at 2.4m a slab is 1.2m deep and 0.8-1.6m
  // long: the one paving surface in the set meant to read as a FEW large
  // stones rather than many small ones, which is what tells a quay apart from
  // the wet cobbled street beside it at a glance.
  flagstone: { metres: 2.4, repeat: [2, 2] },
  // Lawn mottle. The largest tile in the set by a wide margin: grass is
  // applied to the biggest single surfaces in the game, and a small repeat
  // on a 40m lawn produces a visible plaid that no amount of subtlety saves.
  grass: { metres: 3.0, repeat: [8, 8] },
});

export const SURFACE_NAMES = Object.freeze(Object.keys(SURFACES));

// ---------------------------------------------------------------------------
// Quality tier
// ---------------------------------------------------------------------------
// render/quality.js resolves a tier per walk; the low tier is what a phone
// and a reduced-motion desktop get, and it is where texture memory actually
// hurts. On 'low' this module builds nothing at all and hands back null, so a
// low-tier walk pays zero bytes — the materials still get their preset
// roughness/metalness (those are free, they are two floats in a uniform
// block), they simply render as flat colour.
//
// HOW A CALLER OPTS IN: call setTextureTier(tier) once in startWalk, on the
// line after resolveQuality(...) and BEFORE the world is built. Anything
// built before that call uses whatever tier was set last.
//
// The default is 'high' because that is the correct answer for the machine
// that never calls this at all (a desktop dev session, a test harness poking
// at one prop). A phone always goes through startWalk, so it always gets its
// gate set before geometry exists.
let tierName = 'high'; export let tierRung = 0; // the rung that set it (0 high, 3 low, 5 lite): read live by places that thin their own small extras (silverleafgroundtex.js)

// The normal-map half of the same gate, tracked separately because
// quality.js tracks it separately (`tier.normalMaps`). Two flags rather than
// one because they answer two different questions — "does this device get
// painted tiles at all" and "does it get the second, derived channel" — and
// the plan's per-tier budget table lists them as two rows. A future tier that
// wants colour tiles without normals has somewhere to say so.
let normalMapsEnabled = true;

// Accepts either a tier object from resolveQuality ({ name, normalMaps, … })
// or the bare string. Anything unrecognised leaves the tier alone rather than
// silently disabling textures — a typo should not quietly cost the look.
//
// A bare string carries no `normalMaps`, so it falls back to the answer the
// named tier would have given ('high' yes, 'low' no). That keeps
// setTextureTier('high') meaning the same thing it means in every test and
// harness that already says it, while a real resolveQuality tier stays the
// authority when one is passed.
export function setTextureTier(/** @type {string | { name?: string, normalMaps?: unknown, rung?: number } | null | undefined} */ tier) {
  const name = typeof tier === 'string' ? tier : tier && tier.name;
  if (name !== 'high' && name !== 'low') return tierName;
  tierName = name; tierRung = tier && typeof tier === 'object' && typeof tier.rung === 'number' ? tier.rung : name === 'low' ? 3 : 0;
  normalMapsEnabled =
    tier && typeof tier === 'object' && typeof tier.normalMaps === 'boolean'
      ? tier.normalMaps
      : name === 'high';
  return tierName;
}

export function getTextureTier() {
  return tierName;
}

export function getNormalMapsEnabled() {
  return normalMapsEnabled;
}

// --- Anisotropy -------------------------------------------------------
// Sharpness of a tile viewed at a grazing angle. Trilinear mipmapping alone
// picks a blurry level for a surface raked away from the camera, and on a
// large tiled ground plane that reads as a crawling shimmer as the cat walks.
//
// The Docks ground is the case that forced this: a 120m plane at 100x100
// cobble tiles, seen from a 2.2m-high camera, is almost entirely grazing
// angle. Static frames looked clean; the risk is only visible in motion.
//
// It lives HERE and not in a world file for the reason the two-namespace note
// above gives about shared state: the base tiles are memoised for the app's
// lifetime and shared by every area, so a world file setting `map.anisotropy`
// would silently mutate every other area's tiles too.
//
// The cap is the renderer's (`renderer.capabilities.getMaxAnisotropy()`), and
// this module has no renderer — so main.js passes it in, once, next to
// setTextureTier. Until it does, 1 is three.js's own default and nothing
// changes. Applied to already-built textures as well as future ones, so the
// call order between this and the first walk does not matter.
let anisotropy = 1;

export function setTextureAnisotropy(/** @type {unknown} */ max) {
  const n = Math.floor(Number(max));
  if (!Number.isFinite(n) || n < 1) return anisotropy;
  anisotropy = n;
  for (const tex of bases.values()) applyAnisotropy(tex);
  for (const tex of variants.values()) applyAnisotropy(tex);
  // The normal maps too, and for exactly the argument above rather than as a
  // formality: the Docks ground is the case that forced anisotropy, and a
  // normal map raked to the horizon aliases harder than the colour map does,
  // because it drives a nonlinear lighting term rather than a multiply.
  for (const tex of normals.values()) applyAnisotropy(tex);
  for (const tex of normalVariants.values()) applyAnisotropy(tex);
  return anisotropy;
}

export function getTextureAnisotropy() {
  return anisotropy;
}

function applyAnisotropy(/** @type {THREE.Texture | null | undefined} */ tex) {
  if (!tex || tex.anisotropy === anisotropy) return;
  tex.anisotropy = anisotropy;
  // Anisotropy is a sampler parameter, so the GPU-side texture has to be told
  // to re-read its parameters. Clones share one Source, and every clone
  // carries the same value, so they cannot disagree about it.
  tex.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Memoisation
// ---------------------------------------------------------------------------
// Same lifecycle buildEnvMap documents: built lazily on first use, then kept
// for the app's lifetime and reused across every walk. It is never disposed
// per-walk, and endWalk's scene traversal must not dispose it either — these
// textures outlive the scene that first asked for them on purpose. Rebuilding
// per walk would repaint eight canvases and strand eight GPU uploads every
// time the player steps outside, which is a leak with extra steps.
//
// Two caches, and the split matters:
//   `bases`    name -> the master Texture, at the surface's default repeat.
//   `variants` "name|rx|ry" -> a clone of the master with its own repeat.
//
// The clone is what makes per-prop tiling density affordable. THREE.Texture
// clones share their `Source`, and WebGLTextures keys its GPU allocation on
// (Source, sampler-parameters) — repeat is a uniform, not a sampler
// parameter, so N clones differing only in repeat are ONE texture on the GPU.
// Verified against the bundled three (WebGLTextures.initTexture /
// getTextureCacheKey), not assumed. The variant cache exists so that call
// sites asking for the same density also share one JS object, which keeps
// three's material/uniform bookkeeping happy.
const bases = new Map();
const variants = new Map();

// The normal channel, cached the same way and for the same reasons:
//   `normals`        name -> the master normal Texture, at the default repeat.
//   `normalVariants` "name|rx|ry" -> a clone with its own repeat.
//
// The one extra cache is `sourceCtx`: name -> the 2D context of the COLOUR
// tile's canvas, kept so the derivation can read the finished pixels back
// without repainting. It holds nothing the `bases` texture is not already
// holding — a CanvasTexture keeps its canvas alive as `tex.image` — so this
// is a reference, not a second allocation.
//
// Populated by baseTexture, never by the normal path, which is what makes the
// dependency one-directional: a normal map cannot exist without its colour
// tile, and a colour tile never triggers a normal build.
const normals = new Map();
const normalVariants = new Map();
const sourceCtx = new Map();

// Test-only. The caches are app-lifetime by design, so nothing in the game
// should ever call this; it exists so a test file can assert memoisation from
// a known-empty state without depending on which test ran first.
export function __resetSurfaceTextures() {
  bases.clear();
  variants.clear();
  normals.clear();
  normalVariants.clear();
  sourceCtx.clear();
  tierName = 'high'; tierRung = 0;
  normalMapsEnabled = true;
}

// Returns the tiling texture for a surface, or null when there isn't one to
// give. Null is a normal, expected answer in three cases and every caller
// must treat it as "no map, just use the flat colour":
//   * no `document` — headless Vitest and any SSR-ish context. Same guard,
//     same contract as makeNameTag.
//   * the low quality tier (see above).
//   * an unknown surface name.
//
// opts.repeat is [x, y]; omit it to get the surface's default density.
export function surfaceTexture(/** @type {string} */ name, /** @type {{ repeat?: number[] }} */ { repeat } = {}) {
  const spec = SURFACES[name];
  if (!spec) return null;
  if (tierName === 'low') return null;
  if (typeof document === 'undefined') return null;

  const base = baseTexture(name, spec);
  if (!base) return null;
  if (!repeat) return base;

  const rx = repeat[0];
  const ry = repeat[1];
  if (rx === spec.repeat[0] && ry === spec.repeat[1]) return base;

  const key = `${name}|${rx}|${ry}`;
  let variant = variants.get(key);
  if (!variant) {
    variant = base.clone();
    variant.repeat.set(rx, ry);
    applyAnisotropy(variant);
    // A clone starts life with needsUpdate already set by the CanvasTexture
    // constructor, so the shared Source uploads once and the clone binds it.
    variants.set(key, variant);
  }
  return variant;
}

// ---------------------------------------------------------------------------
// surfaceMaps — the ONLY way to get a normal map, and why
// ---------------------------------------------------------------------------
// Returns { map, normalMap } for a surface. Both may be null (headless, low
// tier, unknown name); normalMap alone may be null (normal maps off for the
// tier, or a context with no readback).
//
// THIS IS THE ONLY EXPORTED PATH TO A NORMAL MAP, deliberately. A colour map
// and a normal map that disagree about `repeat` do not fail — they render, and
// the relief slides across the colour it is supposed to belong to, at a beat
// frequency set by the ratio of the two repeats. On a 120m ground plane at
// 100x100 tiles that is a slow crawling moire that looks like a shader bug and
// is very hard to trace back to a number in a world file.
//
// So the caller never gets to state the normal map's repeat at all. The
// normal's density is read off the COLOUR TEXTURE THAT WAS ACTUALLY RESOLVED,
// after the surface default, the variant cache and the "asked for the default,
// got the base" shortcut have all had their say. There is no argument to pass
// wrongly and nothing for a call site to remember.
export function surfaceMaps(/** @type {string} */ name, /** @type {{ repeat?: number[] } | undefined} */ opts) {
  const map = surfaceTexture(name, opts);
  if (!map) return { map: null, normalMap: null };
  return { map, normalMap: normalFor(name, map.repeat.x, map.repeat.y) };
}

function normalFor(/** @type {string} */ name, /** @type {number} */ rx, /** @type {number} */ ry) {
  if (!normalMapsEnabled) return null;
  const spec = SURFACES[name];
  if (!spec) return null;
  const base = normalBase(name, spec);
  if (!base) return null;
  if (rx === spec.repeat[0] && ry === spec.repeat[1]) return base;

  const key = `${name}|${rx}|${ry}`;
  let variant = normalVariants.get(key);
  if (!variant) {
    // Same clone-shares-one-Source economics as the colour variants: N
    // densities of one surface are one texture in VRAM.
    variant = base.clone();
    variant.repeat.set(rx, ry);
    applyAnisotropy(variant);
    normalVariants.set(key, variant);
  }
  return variant;
}

function normalBase(/** @type {string} */ name, /** @type {SurfaceSpec} */ spec) {
  // `has`, not a truthy check: a FAILED derivation is cached as null too.
  // Every reason it can fail — no readback on the context, no createImageData
  // — is a property of the environment and will not change during the app's
  // life, so re-attempting means allocating a fresh canvas for every material
  // built from that surface. That is the cheapest possible leak and the
  // hardest to notice.
  if (normals.has(name)) return normals.get(name);

  // The colour tile is built first, unconditionally — the height field IS the
  // finished colour tile, post-clamp. Ordering matters: derived before the
  // clamp, a surface that the clamp scales down would carry relief that
  // disagrees with the colour it ships with.
  const ctx = sourceCtx.get(name);
  if (!ctx || typeof ctx.getImageData !== 'function') return fail(name);
  const src = ctx.getImageData(0, 0, TILE_PX, TILE_PX);
  const sd = src?.data;
  if (!sd || sd.length < TILE_PX * TILE_PX * 4) return fail(name);

  const canvas = document.createElement('canvas');
  canvas.width = TILE_PX;
  canvas.height = TILE_PX;
  const nctx = canvas.getContext('2d');
  // createImageData/putImageData rather than any drawing call: the packed
  // normal bytes are DATA, and anything that goes through the 2D paint path
  // (a fillRect per texel, drawImage of a scaled canvas) would be resampled,
  // premultiplied or colour-managed on the way. The same guard the clamp uses,
  // for the same headless contexts.
  if (!nctx || typeof nctx.createImageData !== 'function' || typeof nctx.putImageData !== 'function') {
    return fail(name);
  }
  const img = nctx.createImageData(TILE_PX, TILE_PX);
  if (!img?.data || img.data.length < TILE_PX * TILE_PX * 4) return fail(name);
  img.data.set(deriveNormalPixels(sd, TILE_PX));
  nctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  // NOT sRGB, and this is the one line in the file where getting the colour
  // space wrong is silent rather than obvious. A normal map is data: three
  // would de-gamma an sRGB-tagged one before unpacking, which pulls every
  // channel toward zero and tilts the whole surface toward (-1, -1, +) — a
  // uniform lighting bias that reads as "the material got darker on one side"
  // rather than as a broken texture. NoColorSpace is already Texture's
  // default; it is stated because the line above it states the opposite.
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(spec.repeat[0], spec.repeat[1]);
  // The `surface:` prefix is load-bearing: endWalk's teardown traversal skips
  // disposing maps whose name starts with it, and these are memoised for the
  // app's lifetime exactly as the colour tiles are. Today that traversal only
  // reaches `m.map`, so a normal map is safe either way — the prefix is what
  // keeps it safe on the day someone extends the traversal to `m.normalMap`,
  // which is the obvious next thing to do and would otherwise strand a GPU
  // upload per surface per walk.
  tex.name = `surface:${name}:normal`;
  applyAnisotropy(tex);
  normals.set(name, tex);
  return tex;
}

function fail(/** @type {string} */ name) {
  normals.set(name, null);
  return null;
}

// ---------------------------------------------------------------------------
// The derivation
// ---------------------------------------------------------------------------
// How steep the map is allowed to get, expressed as tangent-space slope
// (dh/du) before normalisation and before materials.js's per-surface
// normalScale.
//
// NORMAL_GAIN converts "luminance units per texel" into that slope. The Sobel
// below is scaled to approximate a central difference, so a clean one-texel
// cliff of depth dL comes out at dL/2 per texel. The deepest mark any painter
// is allowed to lay is STACK_MAX = 0.14 of ink, which over white is a 12.1%
// drop in luminance, so the steepest edge the vocabulary can contain is
// g = 0.0604. At gain 8 that is a slope of 0.484, a 25.8-degree face.
//
// So: GAIN 8 MEANS "THE DEEPEST MARK THE BUDGET ALLOWS BECOMES A 26-DEGREE
// FACE AT normalScale 1". That is the sentence the number exists to make true,
// and it is what lets the normalScale table in materials.js be read as a
// fraction of a known maximum rather than as eight unrelated magic numbers.
//
// One shared gain across all eight surfaces, NOT a per-surface
// self-normalisation like waterramp.js's buildRippleTexture. That normalises
// because its one field's peak is an accident of which wave trains happen to
// be summed. Here the peaks are not accidents: the painters are argued
// darken-only height fields, so cobble grout really is deeper than a plank
// seam and grass's mottle really is almost flat. Self-normalising would
// throw that away and amplify grass — the flattest surface in the set, on the
// largest and most grazing-angle geometry in the game — to the same peak as
// cobble.
const NORMAL_GAIN = 8;

// A guard, not a tuning knob: no texel may encode a face steeper than this
// (0.75 slope = 36.9 degrees). Nothing in the current vocabulary comes near —
// the budget caps the honest maximum at 0.484 — so this never fires today. It
// exists because the failure it prevents is nasty and silent: a single
// pathological texel (a future painter's hard 1px line, or a clamp interacting
// badly with a new stroke) would encode a near-vertical face, and a
// near-vertical tangent normal on a surface lit by a 19-degree sun flips
// between fully lit and fully dark across one texel, which is a hard white
// speck that crawls.
const MAX_SLOPE = 0.75;

// deriveNormalPixels(rgba, size) -> Uint8ClampedArray of packed RGBA normals.
//
// Pure: no canvas, no THREE, no module state. That is what lets the seam-wrap
// property be asserted directly in a unit test rather than inferred from a
// screenshot, and it is the property most likely to be subtly wrong while
// looking perfect in the middle of a tile.
//
// HEIGHT = LUMINANCE, sRGB-ENCODED, NOT LINEARISED. This looks like the
// classic colour-space mistake and is the opposite of one. What the height
// field is meant to represent is INK DEPTH: every painter composites ink over
// white through the canvas 2D pipeline, which composites in the encoded space,
// so encoded luminance is exactly linear in the alpha the painter laid
// (L = 1 - 0.863a). Linearising would bend that relationship and make the
// deeper marks disproportionately deeper for no reason anyone chose.
//
// ONE CONSEQUENCE OF "DARKER IS LOWER" WORTH KNOWING ABOUT, because it is a
// deliberate choice rather than an oversight. For seven of the eight surfaces
// the rule is simply true: cobble grout, plank seams, shingle course shadows,
// siding lap shadows, gravel's inter-chip shade and sand's grain are all both
// darker AND lower, so the derivation gets the direction of relief right for
// free. BRICK is the exception, because mortar is the one recessed element in
// the vocabulary that is LIGHTER than what surrounds it. Its joints therefore
// come out proud rather than raked. It was left that way on purpose:
//   * At the ~9 degrees of tilt brick actually ships with, what the eye reads
//     at 2-4m is "there is a step at the course line", and both signs deliver
//     that. Measured on the real renderer the difference between the two is
//     about 11 of 255 at the joint, on a mark that is 4 texels wide.
//   * The alternative is a per-surface height inversion, which is a knob only
//     brick would ever set, justified by a fact about brick's COLOUR rather
//     than by anything in the derivation. That is a worse thing to own than a
//     documented quirk.
// If Wave 5.2 revisits this, inverting brick means negating BOTH gradients
// (h -> 1 - h), not flipping the green channel — flipping green inverts the
// vertical relief and leaves the perpends pointing the old way, which looks
// like a bug rather than like a decision.
//
// SEAMLESS BY CONSTRUCTION. Every neighbour fetch below wraps with modulo, so
// the kernel at column 0 reads column size-1 exactly as the tile's own
// repetition will present it. This is not a nicety: the colour tiles are
// seamless, so an edge column whose gradient was computed against a clamped
// (repeated or zeroed) neighbour would put a one-texel line of wrong normals
// down every tile boundary — on a 100x100-tile ground plane that is 200 hard
// lines ruled across the road, which is worse than shipping no normal map at
// all. The unit test asserts it as translation equivariance (deriving from a
// rolled tile equals rolling the derived tile), which is the strongest
// available statement of "the edges are not special".
export function deriveNormalPixels(/** @type {ArrayLike<number>} */ rgba, /** @type {number} */ size, gain = NORMAL_GAIN) {
  const S = size;
  const h = new Float32Array(S * S);
  for (let i = 0, p = 0; i < h.length; i++, p += 4) {
    h[i] = lum(rgba[p], rgba[p + 1], rgba[p + 2]);
  }

  const out = new Uint8ClampedArray(S * S * 4);
  for (let y = 0; y < S; y++) {
    const rowUp = ((y - 1 + S) % S) * S;
    const row = y * S;
    const rowDn = ((y + 1) % S) * S;
    for (let x = 0; x < S; x++) {
      const xl = (x - 1 + S) % S;
      const xr = (x + 1) % S;
      const tl = h[rowUp + xl];
      const tm = h[rowUp + x];
      const tr = h[rowUp + xr];
      const ml = h[row + xl];
      const mr = h[row + xr];
      const bl = h[rowDn + xl];
      const bm = h[rowDn + x];
      const br = h[rowDn + xr];
      // Sobel, divided by 8 so it approximates dh per texel rather than the
      // raw kernel sum. 3x3 Sobel rather than a bare central difference
      // because the two-texel vertical/horizontal smoothing is what stops a
      // single-texel grain (sand, gravel fines, grass flecks) from encoding a
      // face as steep as a structural edge — the surfaces that are noise get
      // damped relative to the surfaces that are structure, which is the
      // whole art-direction problem, solved by the operator rather than by a
      // per-surface fudge.
      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) / 8;
      const gy = (bl + 2 * bm + br - (tl + 2 * tm + tr)) / 8;
      // Tangent-space normal of a height field: (-dh/du, -dh/dv, 1).
      //
      // THE GREEN CHANNEL'S SIGN, which is the one thing here that cannot be
      // reasoned out from the maths alone. A CanvasTexture has flipY = true,
      // so texture v runs UP the canvas while the pixel row index y runs DOWN
      // it: dh/dv = -gy. Therefore n.y = -dh/dv = +gy, where n.x = -gx keeps
      // its minus because u and x agree. Getting this backwards does not look
      // broken, it looks INVERTED — mortar courses read as raised ribs and
      // cobbles read as dimples — which is exactly the class of bug that ships.
      // Verified on the real renderer against a raking sun, not derived and
      // hoped for. (waterramp.js's ripple map uses -gv for the same slot because a
      // DataTexture sets flipY = false; the two are consistent, not in
      // conflict.)
      let nx = -gain * gx;
      let ny = gain * gy;
      const slope = Math.hypot(nx, ny);
      if (slope > MAX_SLOPE) {
        nx = (nx / slope) * MAX_SLOPE;
        ny = (ny / slope) * MAX_SLOPE;
      }
      const len = Math.hypot(nx, ny, 1);
      const o = (row + x) * 4;
      out[o] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      out[o + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      out[o + 2] = Math.round((1 / len) * 0.5 * 255 + 0.5 * 255);
      out[o + 3] = 255;
    }
  }
  return out;
}

function baseTexture(/** @type {string} */ name, /** @type {SurfaceSpec} */ spec) {
  let tex = bases.get(name);
  if (tex) return tex;

  const canvas = document.createElement('canvas');
  canvas.width = TILE_PX;
  canvas.height = TILE_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Seeded from the surface name, so a given surface is byte-identical on
  // every boot, on every machine, in every walk. No bare Math.random anywhere
  // in this module: a texture that differs between two co-walkers' clients is
  // a difference they can see, and "the cobbles look different on your
  // screen" is not a bug anyone wants to chase.
  PAINTERS[name](ctx, TILE_PX, mulberry32(seedFromCode(name)));
  clampToFloor(ctx, TILE_PX);

  tex = new THREE.CanvasTexture(canvas);
  // sRGB because these are colour maps multiplied against sRGB material
  // colours. Getting this wrong is the classic washed-out-texture bug; both
  // existing canvas-texture call sites in this repo set it, and so does this.
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(spec.repeat[0], spec.repeat[1]);
  tex.name = `surface:${name}`;
  // Load-bearing beyond identification: endWalk's teardown traversal disposes
  // `m.map` on every material it finds, and these tiles are memoised for the
  // app's lifetime and shared by every later walk. walk.js keys its skip on
  // this `surface:` prefix, and THREE.Texture.copy carries the name onto the
  // repeat-variant clones, so one check covers bases and variants alike.
  applyAnisotropy(tex);
  bases.set(name, tex);
  // Kept so the normal derivation can read these finished pixels back later
  // without repainting, and stored HERE rather than in the normal path so the
  // normal path can never build a height field from anything but the exact
  // tile that shipped — post-painter, post-clamp, no second rng draw.
  sourceCtx.set(name, ctx);
  return tex;
}

// ---------------------------------------------------------------------------
// The clamp — where the pixel-level guarantee actually lives
// ---------------------------------------------------------------------------
// One readback pass over 256x256 at first use of a surface, so eight passes
// across the whole app's lifetime. Two steps, and both matter:
//
//   1. FLATTEN ONTO OPAQUE WHITE. A material map is sampled for its RGB and
//      (unless the material is transparent) its alpha is ignored entirely.
//      So a painter that leaves a texel at alpha 0.14 has NOT painted a light
//      grey — it has painted the raw ink, and the shader will read it as
//      near-black. That is not hypothetical: it is exactly how the first cut
//      of paintCobble shipped a black grid. Compositing over white here makes
//      the canvas mean what the painter meant, and makes the whole class of
//      forgotten-ground bug impossible rather than merely tested-for.
//
//   2. LERP TO THE FLOOR. If the darkest texel is still below FLOOR_LUM,
//      every texel's *distance from white* is scaled by one shared factor.
//      One factor, applied per channel, so the structure the painter drew and
//      the ink's warm hue both survive exactly — the tile gets quieter, never
//      flatter in some places than others.
//
// Guarded for the headless path: with no real 2D context there is no
// getImageData, and the painters were drawing into a stub anyway.
//
// Returns true when it actually ran, so a test can tell the difference
// between "clamped" and "silently skipped".
export function clampToFloor(/** @type {CanvasRenderingContext2D | null | undefined} */ ctx, /** @type {number} */ size) {
  if (!ctx || typeof ctx.getImageData !== 'function' || typeof ctx.putImageData !== 'function') {
    return false;
  }
  // `img` is dereferenced before `d` is checked, so it has to be guarded on
  // its own. A blanket Proxy stub — which six world test files use as their
  // fake canvas — answers `typeof ctx.getImageData === 'function'` with true
  // and then returns undefined, so the typeof guard above passes and
  // `img.data` throws. That crashed every world test the moment an area
  // builder asked for a texture, and the first integrator hit it immediately.
  // Guarding here rather than in each test's stub is what stops the next four
  // area integrators from each rediscovering it and patching it their own way.
  const img = ctx.getImageData(0, 0, size, size);
  const d = img?.data;
  if (!d || d.length < size * size * 4) return false;

  let minL = 1;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    const r = d[i] * a + 255 * (1 - a);
    const g = d[i + 1] * a + 255 * (1 - a);
    const b = d[i + 2] * a + 255 * (1 - a);
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
    const L = lum(r, g, b);
    if (L < minL) minL = L;
  }

  if (minL < FLOOR_LUM) {
    const scale = (1 - FLOOR_LUM) / (1 - minL);
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - (255 - d[i]) * scale;
      d[i + 1] = 255 - (255 - d[i + 1]) * scale;
      d[i + 2] = 255 - (255 - d[i + 2]) * scale;
    }
  }

  ctx.putImageData(img, 0, 0);
  return true;
}

// The world size one tile of a TEXTURE covers, or null if there is no such
// texture. Texture namespace only — see the note at the top of this file.
//
// This is the raw table lookup that materials.js's repeatFor() and
// tileMetres() are built on. It is exported for that one caller. If you are
// in a world file and want a repeat for a prop, you want THEIR versions, not
// this: they speak the surface-preset vocabulary that litMaterial takes, and
// this does not.
export function textureTileMetres(/** @type {string} */ textureName) {
  const spec = SURFACES[textureName];
  return spec ? spec.metres : null;
}

export function isTextureName(/** @type {string} */ name) {
  return Object.prototype.hasOwnProperty.call(SURFACES, name);
}

const PAINTERS = /** @type {Record<string, Painter>} */ ({
  brick: paintBrick,
  siding: paintSiding,
  shingle: paintShingle,
  plank: paintPlank,
  cobble: paintCobble,
  sand: paintSand,
  gravel: paintGravel,
  grass: paintGrass,
  flagstone: paintFlagstone,
});

// Exposed for the pixel-level test, which needs to know what "in budget"
// means without re-deriving it. Not used by the game.
export const __BUDGET = Object.freeze({
  FLOOR_LUM,
  STACK_MAX,
  INK: Object.freeze([...INK]),
  // The normal channel's two constants, exposed on the same terms: a test
  // asserting "the steepest face the budget can produce" should not have to
  // restate the arithmetic that produced them.
  NORMAL_GAIN,
  MAX_SLOPE,
  TILE_PX,
});
