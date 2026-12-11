// =============================================================================
// THE FAIRGROUND: THE BALLOON BUNCHES BOB AND LEAN. Drawn only, in the vertex shader of the meshes that are already there ('fairBalloons', and the
// strings, which are on 'fairBunting'): no mesh, no triangle, no collider, no sound, no random draw. Each vertex of a bunch carries `fairBunch`:
// (height above the knot, the bunch's own phase). The knot has height 0 and never moves; the lean grows with the height and the bob comes up to full
// below the lowest balloon, so balloons move whole and their strings stretch between them and the knot. The fair's gusts (src/fairwx.js) already
// scale `fairFlutterOn`, so they scale this too; with reduced motion it is 0 and everything is still. Both meshes use the same GLSL, so a string
// stays tied to its balloon.
// =============================================================================
import * as THREE from 'three';

// bob in metres, lean in radians; periods in seconds; `ramp` the height at which the bob is full; the `gust` numbers are how much each grows per
// unit of flutter above 1, and `Cap` the most it may grow.
export const BALLOON_SWAY = Object.freeze({
  bob: 0.03, bobGust: 0.45, bobCap: 1.8, lean: (2.2 * Math.PI) / 180, leanGust: 0.8, leanCap: 2.2, cross: 0.5, ramp: 0.7,
  bobPeriod: 4.3, leanPeriod: 5.9, crossPeriod: 3.7,
  wind: Object.freeze([0.8, 0.6]), // which way a bunch leans most (fairpals.js WIND's heading)
});

// the three phases (0..2pi), set once a frame with the fair's clock
export const BALLOON_CLOCK = Object.freeze({ bob: { value: 0 }, lean: { value: 0 }, cross: { value: 0 } });
const turn = (/** @type {number} */ T, /** @type {number} */ period) => (T / period - Math.floor(T / period)) * Math.PI * 2;
export function setBalloonClock(/** @type {number} */ T) {
  BALLOON_CLOCK.bob.value = turn(T, BALLOON_SWAY.bobPeriod);
  BALLOON_CLOCK.lean.value = turn(T, BALLOON_SWAY.leanPeriod);
  BALLOON_CLOCK.cross.value = turn(T, BALLOON_SWAY.crossPeriod);
}

/** A bunch's own phase, 0..2pi. The step spreads the fair's six salts (2, 4, 11, 17, 23, 31) at least 40 degrees apart. */
export const bunchPhase = (/** @type {number} */ salt) => ((salt * 0.059) % 1) * Math.PI * 2;

/** Tags a bunch's piece (a balloon or a string) tied at height `knotY`. */
export function tieOn(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ knotY, /** @type {number} */ salt) {
  const p = g.attributes.position;
  const a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { a[i * 2] = Math.max(0, p.getY(i) - knotY); a[i * 2 + 1] = bunchPhase(salt); }
  g.setAttribute('fairBunch', new THREE.BufferAttribute(a, 2));
  return g;
}
/** Canvas pieces that are not on a bunch get zeros, so every canvas geometry still has the same attributes (they merge). */
export function untied(/** @type {THREE.BufferGeometry} */ g) {
  if (!g.attributes.fairBunch) g.setAttribute('fairBunch', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
}

/** What the shader does, in JS: the offset [x, y, z] of a vertex `h` above its knot. `on` is fairFlutterOn (0 still, 1 calm, more in a gust). */
export function balloonOffset(/** @type {number} */ h, /** @type {number} */ phase, /** @type {number} */ T, /** @type {number} */ on) {
  if (!(h > 0) || !(on > 0)) return [0, 0, 0];
  const S = BALLOON_SWAY;
  const more = Math.max(on - 1, 0);
  const still = Math.min(on, 1);
  const lean = S.lean * Math.min(1 + S.leanGust * more, S.leanCap) * still;
  const bob = S.bob * Math.min(1 + S.bobGust * more, S.bobCap) * still;
  const along = Math.sin(turn(T, S.leanPeriod) + phase);
  const across = S.cross * Math.sin(turn(T, S.crossPeriod) + phase * 1.7);
  const t = h * Math.tan(lean);
  const ramp = Math.min(h / S.ramp, 1);
  return [t * (S.wind[0] * along - S.wind[1] * across), bob * ramp * Math.sin(turn(T, S.bobPeriod) + phase), t * (S.wind[1] * along + S.wind[0] * across)];
}

const glsl = (/** @type {number} */ x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const S = BALLOON_SWAY;
const DECL = `attribute vec2 fairBunch;
uniform float fairBobA;
uniform float fairLeanA;
uniform float fairCrossA;`;
const MOVE = `if (fairBunch.x > 0.0 && fairFlutterOn > 0.0) {
  float balMore = max(fairFlutterOn - 1.0, 0.0);
  float balStill = min(fairFlutterOn, 1.0);
  float balT = fairBunch.x * tan(${glsl(S.lean)} * min(1.0 + ${glsl(S.leanGust)} * balMore, ${glsl(S.leanCap)}) * balStill);
  float balAlong = sin(fairLeanA + fairBunch.y);
  float balAcross = ${glsl(S.cross)} * sin(fairCrossA + fairBunch.y * 1.7);
  transformed.x += balT * (${glsl(S.wind[0])} * balAlong - ${glsl(S.wind[1])} * balAcross);
  transformed.z += balT * (${glsl(S.wind[1])} * balAlong + ${glsl(S.wind[0])} * balAcross);
  transformed.y += ${glsl(S.bob)} * min(1.0 + ${glsl(S.bobGust)} * balMore, ${glsl(S.bobCap)}) * balStill * min(fairBunch.x / ${glsl(S.ramp)}, 1.0) * sin(fairBobA + fairBunch.y);
}`;

/**
 * Adds the sway to a shader. `fairFlutterOn` must already be declared and bound there, unless `flutterOn` is given (the balloons' own material).
 * It goes in just before the projection, after anything else hung on `transformed`.
 */
export function swayShader(/** @type {{ uniforms: Record<string, { value: unknown }>, vertexShader: string }} */ shader, /** @type {{ value: number } | null} */ flutterOn = null) {
  shader.uniforms.fairBobA = BALLOON_CLOCK.bob;
  shader.uniforms.fairLeanA = BALLOON_CLOCK.lean;
  shader.uniforms.fairCrossA = BALLOON_CLOCK.cross;
  if (flutterOn) shader.uniforms.fairFlutterOn = flutterOn;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${DECL}${flutterOn ? '\nuniform float fairFlutterOn;' : ''}`)
    .replace('#include <project_vertex>', `${MOVE}\n#include <project_vertex>`);
}

/** The material hook for the balloons' mesh. */
export function balloonSway(/** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>} */ mesh, /** @type {{ value: number }} */ flutterOn) {
  mesh.material.onBeforeCompile = (shader) => swayShader(shader, flutterOn);
  mesh.material.customProgramCacheKey = () => 'fair-balloons-v1';
  return mesh;
}
