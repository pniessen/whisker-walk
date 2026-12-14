// The post-processing rig and the per-frame draw, lifted out of main.js's
// init() closure. Keeping composer/renderPass/bloomPass private here is what
// lets the lazy allocation rule hold: nothing outside can reach them except
// through ensure()/attachScene()/renderFrame()/resize().

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// A turn for the draw alone (cat/tailchase.js's spin, userData.drawYaw): her heading is put back exactly, and the
// matrices with it, so nothing that reads her between frames ever sees the turn.
export function withDrawYaw(/** @type {import('three').Object3D | null | undefined} */ cat, /** @type {() => void} */ draw) {
  const yaw = cat?.userData?.drawYaw;
  if (!cat || !yaw) return draw();
  const was = cat.rotation.y;
  cat.rotation.y = was + yaw;
  try { draw(); } finally { cat.rotation.y = was; cat.updateMatrixWorld(true); }
}

// ---------------------------------------------------------------------------
// v18 Night Eyes ('night-eyes') — dusk walks brighten.
//
// The two levers are renderer.toneMappingExposure and
// scene.environmentIntensity, both calibrated in v12 (exposure 1.1;
// envIntensity 0.45 high-tier / 0.32 low-tier) and both owned by this module,
// which is why the ability lives here rather than in the walk builder.
//
// weather.js is explicitly NOT the lever. It is the wrong one twice over: it
// is skipped entirely on a dusk walk (startWalk only builds weather when
// !duskActive), and it drives fog/particles/sun colour, so "brightening" via
// it would mean editing what the weather IS rather than how the frame is
// exposed. The dusk sky, fog and sun.intensity stay exactly as authored —
// Night Eyes changes how well the cat's eyes cope with that scene, not what
// the scene is. That is what keeps dusk atmospheric instead of flattening it
// into daylight.
//
// Gains are multiplicative on whatever base the tier supplies, so the low
// tier's dimmer envIntensity stays proportionally dimmer, and a future
// re-calibration of the base numbers carries through without touching these.
export const NIGHT_EYES_EXPOSURE_GAIN = 1.35;
export const NIGHT_EYES_ENV_GAIN = 1.6;

// Pure: the exposure/envIntensity a walk should render at. Night Eyes only
// applies on a walk that is ACTUALLY dusk (duskActive, i.e. the glow collar
// check has already passed for a solo walk) — a daytime walk renders
// identically with or without the ability, which is the spec's "dusk walks
// brighten", not "everything brightens".
/** @param {{ dusk?: boolean, nightEyes?: boolean, baseExposure: number, baseEnvIntensity: number }} levels */
export function nightEyesLighting({ dusk = false, nightEyes = false, baseExposure, baseEnvIntensity }) {
  const on = !!dusk && !!nightEyes;
  return {
    exposure: on ? baseExposure * NIGHT_EYES_EXPOSURE_GAIN : baseExposure,
    envIntensity: on ? baseEnvIntensity * NIGHT_EYES_ENV_GAIN : baseEnvIntensity,
  };
}

// Bloom's built strength, and what the adaptive adapter (game/adaptquality.js)
// fades from and resets to.
export const BLOOM_STRENGTH = 0.35;

export function createComposerRig(/** @type {import('three').WebGLRenderer} */ renderer, /** @type {import('three').Camera} */ camera) {
  // The app's calibrated base exposure, read off the renderer main.js already
  // configured (main.js sets toneMappingExposure before constructing the rig)
  // rather than re-declared here — one number, one owner, no way for the two
  // to drift apart.
  const baseExposure = Number.isFinite(renderer.toneMappingExposure) ? renderer.toneMappingExposure : 1;

  // Post-processing: EffectComposer with a subtle bloom pass, built lazily —
  // only high-tier walks (see resolveQuality) ever call ensure(), so
  // a device that only ever runs low tier never allocates the composer or
  // its render targets.
  let composer = /** @type {EffectComposer | null} */ (null), renderPass = /** @type {RenderPass} */ (/** @type {unknown} */ (null)), bloomPass = /** @type {UnrealBloomPass} */ (/** @type {unknown} */ (null));
  // samples: the walk's tier.msaaSamples (quality.js), 4 on high / 0 on low.
  // Defaulted to 0 — the low tier's own value — so an argument-less ensure()
  // (several tests call it that way, and postFx-less low-tier code paths
  // never call it at all) still constructs a valid target.
  //
  // ensure() is memoised (the guard right below), so whichever value the
  // FIRST high-tier walk of the session passes in is the value every later
  // walk's composer keeps — the same "first walk wins" rule setTextureTier
  // already lives by (see the comment at walk.js's startWalk, on
  // setTextureTier). A mid-session quality-setting change takes effect on
  // shadow map size and pixel ratio immediately but not on MSAA; that is an
  // existing, accepted asymmetry, not a new one introduced here.
  function ensure(samples = 0) {
    if (composer) return;
    renderPass = new RenderPass(new THREE.Scene(), camera); // scene swapped per walk in startWalk
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      BLOOM_STRENGTH,  // gentle
      0.6,   // radius
      // threshold sits above 1.0 so plain whites (fur, whiskers, clouds —
      // which top out at ~1.0 in the HDR buffer) never bloom; only surfaces
      // pushed past 1.0 by an emissive term (dusk windows, glow collar,
      // fireflies) glow. At 0.85 white cats read as light sources.
      1.1
    );
    // Explicit render target: three r185's EffectComposer, left to build its
    // own target, allocates `new WebGLRenderTarget(w, h, { type:
    // HalfFloatType })` with no `samples` — the canvas's own multisampled
    // buffer (main.js constructs it with antialias:true) never gets drawn
    // into on this path, so a high-tier walk rendered with zero AA (see
    // docs/VISUAL-PASS.md 1.1). Passing our own target with `samples` set
    // fixes that; HalfFloatType matches what EffectComposer would have
    // picked itself, so the HDR bloom pass keeps the headroom it needs.
    const renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples,
    });
    composer = new EffectComposer(renderer, renderTarget);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass()); // applies renderer.toneMapping + sRGB at the end
    composer.setSize(window.innerWidth, window.innerHeight);
  }
  // The render loop's per-frame draw. `session` is passed in rather than
  // closed over; the expression is otherwise exactly what main.js's
  // renderFrame always evaluated, including the deliberate asymmetry (the
  // fallback dereferences session.scene, so it is only ever reached with a
  // live session — the render loop returns early without one).
  function renderFrame(/** @type {{ drawOff?: unknown, cat?: import('three').Object3D | null, useComposer?: boolean, scene: import('three').Scene } | null} */ session) {
    // A perch climb drawn as a jump: the cat model is moved for the draw only, then put back on its logical spot.
    const o = /** @type {{ x: number, y: number, z: number }} */ (session?.drawOff);
    const pos = o && (o.x || o.y || o.z) ? /** @type {{ cat?: import('three').Object3D | null }} */ (session).cat?.position : null;
    if (pos) pos.set(pos.x + o.x, pos.y + o.y, pos.z + o.z);
    try {
      withDrawYaw(session?.cat, () => {
        if (session?.useComposer && composer) composer.render();
        else renderer.render(/** @type {{ scene: import('three').Scene }} */ (session).scene, camera);
      });
    } finally {
      if (pos) pos.set(pos.x - o.x, pos.y - o.y, pos.z - o.z);
    }
  }

  // startWalk points the composer's RenderPass at the new walk's scene.
  function attachScene(/** @type {import('three').Scene} */ scene) {
    renderPass.scene = scene;
    renderPass.camera = camera;
  }

  // window resize: only meaningful once the composer actually exists, which
  // is the same `if (composer)` guard main.js's resize handler applied.
  //
  // No extra resize call is needed for the explicit target `ensure()` now
  // constructs. Read from three's source (core/RenderTarget.js,
  // postprocessing/EffectComposer.js in node_modules/three): EffectComposer
  // keeps our target as renderTarget1 and a `.clone()` of it as
  // renderTarget2; RenderTarget.clone() copies `this.samples` from the
  // source, and RenderTarget.setSize() only ever touches width/height/depth,
  // never `samples`. So composer.setSize() below — which just calls
  // renderTarget1.setSize()/renderTarget2.setSize() — resizes both buffers
  // without ever touching the sample count we set at construction.
  function resize(/** @type {number} */ width, /** @type {number} */ height) {
    if (composer) {
      composer.setSize(width, height);
      bloomPass.setSize(width, height);
    }
  }

  // Adaptive quality hooks (game/adaptquality.js). EffectComposer caches the
  // renderer's pixel ratio when it is built, so a mid-walk or next-walk change
  // to renderer.setPixelRatio has to be forwarded here too. Both are no-ops
  // until ensure() has built the composer.
  function setPixelRatio(/** @type {number} */ pr) {
    if (composer) composer.setPixelRatio(pr);
  }

  function setBloomStrength(/** @type {number} */ s) {
    if (bloomPass) bloomPass.strength = s;
  }

  // applyLighting(scene, …) — called once per walk from startWalk, after
  // duskActive is known. Sets BOTH levers unconditionally (not only when the
  // ability is on), because toneMappingExposure is renderer-global state that
  // outlives the walk that raised it: a Night Eyes dusk walk followed by an
  // ordinary daytime walk has to be handed the base exposure back, or the
  // second walk renders blown out. Returns the applied values for the caller
  // (and tests) to assert on.
  function applyLighting(/** @type {import('three').Scene} */ scene, { dusk = false, nightEyes = false, envIntensity } = /** @type {any} */ ({})) {
    const lighting = nightEyesLighting({
      dusk, nightEyes, baseExposure, baseEnvIntensity: envIntensity,
    });
    renderer.toneMappingExposure = lighting.exposure;
    scene.environmentIntensity = lighting.envIntensity;
    return lighting;
  }

  // polish-daylight: a clear day's grade (weather.js CLEAR_DAY_LOOK.exposure)
  // scales the exposure applyLighting just set. Called after applyLighting on
  // the same walk; a clear walk is never a dusk walk, so Night Eyes never meets
  // it. The next walk's applyLighting (and resetLighting) set the base back.
  function applyDayGrade(exposureScale = 1) {
    renderer.toneMappingExposure = baseExposure * exposureScale;
    return renderer.toneMappingExposure;
  }

  // endWalk hygiene: put the renderer back on its calibrated base exposure so
  // nothing rendered outside a walk inherits a walk's Night Eyes boost.
  function resetLighting() {
    renderer.toneMappingExposure = baseExposure;
  }

  return {
    ensure, attachScene, renderFrame, resize, applyLighting, applyDayGrade, resetLighting, baseExposure,
    setPixelRatio, setBloomStrength,
  };
}
