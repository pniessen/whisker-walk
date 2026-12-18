// A cap on the soft sprites (THREE.PointsMaterial) in every place, in one patch (owner 2026-12-10: "Orchid Room - orchid is
// hazy?", the same in Snowville and the Treehouse). A sprite's size is world metres over its distance, so one drifting close
// to the camera, or one authored big, grew to cover a face or the floor, and additive ones stacked to white over pale ground.
// Now, whatever a module asks for: a sprite is never wider than SOFT.cap of half the screen height, it dims as it asks for
// more than that (a big soft puff is a faint one), and one nearer the camera than SOFT.near..far fades out (sizeAttenuation
// only). A leaf, like baregate.js: the PointsMaterial class is handed in, so it adds no three.js symbol to start-up.
//
// How: PointsMaterial.prototype gets an onBeforeCompile accessor. A module's own `mat.onBeforeCompile = fn` (they all add an
// aSize attribute) lands in the setter and runs first; the cap and fade are added to the finished shader after it. The pure
// softLook() below is the same arithmetic as the GLSL, for the test that bounds it.

export const SOFT = Object.freeze({
  cap: 0.2, // widest a sprite is drawn, as a share of HALF the screen height (so 10% of the height)
  dimFrom: 0.06, // asked-for size (same unit) where the dimming starts ...
  dimTo: 0.4, // ... and where it is whole
  dimMin: 0.4, // the strength left of a sprite asked to be that big or bigger
  near: 0.9, // m from the camera: nothing drawn nearer than this ...
  far: 3.2, // ... and all of it from here (sizeAttenuation sprites only)
});

const sm = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// px: the drawn size, strength: the share of the sprite's own alpha kept. `want` is the size the module asked for, in px;
// `half` is half the viewport height, in px; `dist` is the sprite's distance from the camera, in m.
export function softLook(/** @type {number} */ want, /** @type {number} */ half, /** @type {number} */ dist, attenuated = true) {
  const px = Math.min(want, SOFT.cap * half);
  const big = sm(SOFT.dimFrom, SOFT.dimTo, want / half);
  const near = attenuated ? sm(SOFT.near, SOFT.far, dist) : 1;
  return { px, strength: near * (1 - (1 - SOFT.dimMin) * big) };
}

// `pr`: the renderer's pixel ratio (gl_PointSize is in device pixels, three's `scale` in CSS ones); read each draw.
/** @typedef {{ vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: number }> }} SoftShader */
/** @param {SoftShader} shader @param {{ getPixelRatio(): number }} pr */
export function softShader(shader, pr) {
  if (!shader.uniforms) shader.uniforms = {};
  shader.uniforms.uSoftPr = { get value() { return pr.getPixelRatio(); } };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vSoft;uniform float uSoftPr;')
    .replace('#include <logdepthbuf_vertex>', `{float h=scale*uSoftPr;vSoft=1.-${1 - SOFT.dimMin}*smoothstep(${SOFT.dimFrom},${SOFT.dimTo},gl_PointSize/h);gl_PointSize=min(gl_PointSize,${SOFT.cap}*h);
#ifdef USE_SIZEATTENUATION
vSoft*=smoothstep(${SOFT.near},${SOFT.far},-mvPosition.z);
#endif
}
#include <logdepthbuf_vertex>`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vSoft;')
    .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.a*=vSoft;');
}

let installed = false;

// `PointsMaterial`: THREE.PointsMaterial. Once per page, before a place builds (game/walkbuild.js).
export function installSoftPoints(/** @type {{ prototype: object } | null | undefined} */ PointsMaterial) {
  if (installed || !PointsMaterial) return;
  installed = true;
  Object.defineProperty(PointsMaterial.prototype, 'onBeforeCompile', {
    configurable: true,
    get() {
      const own = this._ownCompile;
      return (/** @type {SoftShader} */ shader, /** @type {{ getPixelRatio(): number }} */ renderer) => { own?.call(this, shader, renderer); softShader(shader, renderer); };
    },
    set(fn) { this._ownCompile = fn; },
  });
}
