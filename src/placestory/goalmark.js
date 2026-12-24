// The open story step's one mark in the world: a tall column of light standing on the goal itself, the same rule in every world
// (play-tests 2026-12-21 to 12-23: "ferns and roots hide the goal", "no ring on the target"; play-fix 17 had a short one in three worlds only).
// It rises far above the plants, roots and roofs beside it (BEACON_HEIGHT; test/storyfindable.contract.test.js), is not swallowed by fog,
// grows a little wider far off so it never shrinks to a hair, and thins out as she comes near, where the Call rings on the ground at the thing take over.
// It looks like light, not a bar (HQ 2026-12-23: the round-2 column was a hard, flat red-orange rectangle in Canyon and Redwood Fog): see-through,
// warm gold, and soft everywhere: it fades to nothing at both sides, at the top and at its foot. Where the world itself is bright or orange it stands
// out by a paler core and a soft darker rim, never by a loud colour; on a dark or green scene the rim is a gold glow. One draw. The cue engine
// (cuestory.js) owns it.
import * as THREE from 'three';

export const BEACON_HEIGHT = 30; // metres: over every story world's ferns, roots, roofs and rocks beside a goal
export const BEACON_NEAR = 5; // metres: nearer than this the column is gone (the ring at the thing shows the spot)
const FADE = 5; // metres over which it comes up past BEACON_NEAR (it is thin and faint within BEACON_NEAR + FADE, never a wall of light)
const RIM_DARK = 0x6b3d17; // the soft warm-brown rim on a bright scene (sand, snow, white mist)
const RIM_GLOW = 0xffbd5a; // the gold glow round the core on a dark or green scene
export const BEACON_MAX_OPACITY = 0.7; // see-through, always

const lum = (/** @type {THREE.Color} */ c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * The light's colours and strength for a scene (read every frame: rain greys the fog as it comes): a warm gold core with a gold glow on a dark
 * sky; on a bright one a paler core with a soft darker rim; a little stronger where the fog is thick.
 * @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene
 */
export function beaconLook(scene) {
  const sky = scene?.fog?.color ?? (scene?.background instanceof THREE.Color ? scene.background : null);
  const light = sky ? lum(sky) > 0.45 : false;
  const thick = (scene?.fog?.far ?? 400) < 120;
  const color = light ? 0xfff7e6 : 0xffe4a8;
  const opacity = Math.min(BEACON_MAX_OPACITY, (light ? 0.62 : 0.55) + (thick ? 0.06 : 0));
  return { color, opacity, rim: light ? RIM_DARK : RIM_GLOW, rimK: light ? 0.5 : 0.3 };
}

const VERT = `varying vec3 vN; varying vec3 vV; varying float vH;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vH = position.y; gl_Position = projectionMatrix * mv; }`;
// f: 1 where the column faces her (its middle on screen), 0 at its outline. The core is a soft bell across it, the rim a faint band outside the
// core; both reach 0 well before the outline, so no edge is ever hard. Up it: full at the foot (after a short fade in), gone by the top.
const FRAG = `uniform vec3 uCore; uniform vec3 uRim; uniform float uA; uniform float uRimK;
varying vec3 vN; varying vec3 vV; varying float vH;
void main() {
  float f = abs(dot(normalize(vN), normalize(vV)));
  float core = smoothstep(0.45, 1.0, f); core *= core;
  float rim = smoothstep(0.08, 0.5, f) * (1.0 - smoothstep(0.55, 0.9, f));
  float up = (1.0 - smoothstep(0.15, 1.0, vH)) * smoothstep(0.0, 0.03, vH);
  float w = core + uRimK * rim;
  gl_FragColor = vec4(mix(uRim, uCore, core / max(w, 0.0001)), clamp(uA * up * w, 0.0, 1.0));
}`;
export const BEACON_FRAG = FRAG; // (the contract test reads the fades)

/** @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene */
export function goalBeacon(scene) {
  const look = beaconLook(scene);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCore: { value: new THREE.Color(look.color) }, uRim: { value: new THREE.Color(look.rim) }, uA: { value: 0 }, uRimK: { value: look.rimK } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
  });
  mat.opacity = 0;
  const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1, 32, 1, true).translate(0, 0.5, 0), mat);
  obj.name = 'cue:story-goal-light'; // ('cue:' keeps it out of the camera beat's sight test)
  obj.castShadow = false; obj.userData.noCast = true;
  obj.renderOrder = 2;
  obj.visible = false;
  return {
    obj,
    look,
    /**
     * Stand it on `at` (ground height `y`) for her at `cat`; null hides it.
     * @param {{ x: number, z: number } | null} at @param {number} y @param {{ x: number, z: number }} cat
     */
    place(at, y, cat) {
      if (!at) { obj.visible = false; return; }
      const d = Math.hypot(cat.x - at.x, cat.z - at.z);
      const k = Math.min(1, Math.max(0, (d - BEACON_NEAR) / FADE));
      obj.visible = k > 0;
      if (!obj.visible) return;
      const now = beaconLook(scene);
      if (now.color !== look.color || now.opacity !== look.opacity) {
        Object.assign(look, now);
        mat.uniforms.uCore.value.setHex(now.color); mat.uniforms.uRim.value.setHex(now.rim); mat.uniforms.uRimK.value = now.rimK;
      }
      mat.opacity = look.opacity * k;
      mat.uniforms.uA.value = mat.opacity;
      const w = Math.min(6, Math.max(1.4, d * 0.09)) * (0.4 + 0.6 * k); // (a little wider than the old bar: its soft sides fade inside it; thin as she comes near)
      obj.position.set(at.x, y, at.z);
      obj.scale.set(w, BEACON_HEIGHT, w);
    },
    hide() { obj.visible = false; },
    dispose() { obj.removeFromParent(); obj.geometry.dispose(); mat.dispose(); },
  };
}
