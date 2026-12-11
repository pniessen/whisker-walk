// SNOWVILLE: NOTHING SOFT AND HUGE AGAINST THE LENS. A flake or a puff that comes near the camera shrinks and fades away (the owner: big white circles covered people's faces and the view).
// One patch for a PointsMaterial, on top of whatever onBeforeCompile it already has. Used by the walk's flake layer and the weather's soft layer.

/** Gone nearer than NEAR.from metres from the camera, whole from NEAR.to on. */
export const NEAR = Object.freeze({ from: 2.5, to: 6.5 });
/** 0 .. 1: how much of a flake `depth` metres in front of the camera is left. Pure (the shader does the same). */
export const nearLeft = (/** @type {number} */ depth) => { const u = Math.min(1, Math.max(0, (depth - NEAR.from) / (NEAR.to - NEAR.from))); return u * u * (3 - 2 * u); };

/** @template {import('three').Material} M @param {M} material @returns {M} */
export function fadeNear(material) {
  const before = material.onBeforeCompile; const was = material.customProgramCacheKey(); // (read before the patch: three keys a program by this source, and every patched one would look alike)
  const step = `smoothstep( ${NEAR.from.toFixed(2)}, ${NEAR.to.toFixed(2)}, -mvPosition.z )`;
  material.onBeforeCompile = (sh, renderer) => {
    before.call(material, sh, renderer);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vNear;\nvoid main() {').replace('#include <fog_vertex>', `#include <fog_vertex>\n\tvNear = ${step};\n\tgl_PointSize *= 0.35 + 0.65 * vNear;`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vNear;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a *= vNear;\n\t#include <opaque_fragment>');
  };
  material.customProgramCacheKey = () => `${was}|near`;
  return material;
}

/** Is a friend at `her` in the way: between the camera and the cat and near the line to it, or right against the lens? Pure. */
export function inTheWay(/** @type {{ x: number, z: number }} */ cam, /** @type {{ x: number, z: number }} */ cat, /** @type {{ x: number, z: number }} */ her) {
  const dx = cat.x - cam.x; const dz = cat.z - cam.z; const L = Math.hypot(dx, dz) || 1; const hx = her.x - cam.x; const hz = her.z - cam.z;
  const along = (hx * dx + hz * dz) / L; const off = Math.abs(hx * dz - hz * dx) / L;
  return Math.hypot(hx, hz) < 2.5 || (along > 0 && along < L - 0.2 && off < 0.5 + 0.35 * along);
}
export const SEE_THROUGH = 0.18;
/** Ease a friend's material toward see-through while she is in the way, and back to solid after. */
export function clearView(/** @type {import('three').Material} */ material, /** @type {boolean} */ blocked, /** @type {number} */ dt) {
  const want = blocked ? SEE_THROUGH : 1;
  const o = material.opacity + (want - material.opacity) * Math.min(1, dt * 8);
  material.opacity = Math.abs(o - want) < 0.01 ? want : o;
  const clear = material.opacity < 1;
  if (material.transparent !== clear) { material.transparent = clear; material.depthWrite = !clear; material.needsUpdate = true; }
}
