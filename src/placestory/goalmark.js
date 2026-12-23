// The open story step's one mark in the world: a tall column of light standing on the goal itself, the same rule in every world
// (play-tests 2026-12-21 to 12-23: "ferns and roots hide the goal", "no ring on the target"; play-fix 17 had a short one in three worlds only).
// It rises far above the plants, roots and roofs beside it (BEACON_HEIGHT; test/storyfindable.contract.test.js), is not swallowed by fog,
// grows a little wider far off so it never shrinks to a hair, and thins out as she comes near, where the Call rings on the ground at the thing take over.
// Two tones, so that it stands out on any ground and sky (HQ's pictures 2026-12-23: a pale column was sand on sand in Canyon, lost in Redwood and
// Fjord): a bright core, and a deep amber rim at its edges. On a dark or green scene the core is what the eye finds, on sand, snow or a white sky
// the rim; both give it a clear edge, and its top and its outer edge still fade softly. One draw. The cue engine (cuestory.js) owns it.
import * as THREE from 'three';

export const BEACON_HEIGHT = 30; // metres: over every story world's ferns, roots, roofs and rocks beside a goal
export const BEACON_NEAR = 5; // metres: nearer than this the column is gone (the ring at the thing shows the spot)
const FADE = 5; // metres over which it comes up past BEACON_NEAR (it is thin and faint within BEACON_NEAR + FADE, never a wall of light)
const RIM = 0x7a2a06; // the deep amber edge

const lum = (/** @type {THREE.Color} */ c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * The column's core colour and strength for a scene (read every frame: rain greys the fog as it comes): a warm white core on a dark or misty
 * sky, a deeper gold on a bright one (a white core on a white sky is not seen), a little stronger where the fog is thick.
 * @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene
 */
export function beaconLook(scene) {
  const sky = scene?.fog?.color ?? (scene?.background instanceof THREE.Color ? scene.background : null);
  const bright = sky ? lum(sky) : 0.5;
  const thick = (scene?.fog?.far ?? 400) < 120;
  const color = bright > 0.62 ? 0xffb43c : 0xfff2cf;
  const opacity = Math.min(0.95, (bright > 0.62 ? 0.85 : 0.78) + (thick ? 0.08 : 0));
  return { color, opacity, rim: RIM };
}

const VERT = `varying vec3 vN; varying vec3 vV; varying float vH;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vH = position.y; gl_Position = projectionMatrix * mv; }`;
// f: 1 where the column faces her (its middle on screen), 0 at its outline
const FRAG = `uniform vec3 uCore; uniform vec3 uRim; uniform float uA;
varying vec3 vN; varying vec3 vV; varying float vH;
void main() {
  float f = abs(dot(normalize(vN), normalize(vV)));
  float core = smoothstep(0.62, 0.86, f);
  float edge = smoothstep(0.06, 0.26, f);
  float a = uA * edge * mix(0.92, 1.0, core) * (1.0 - smoothstep(0.5, 1.0, vH)) * smoothstep(0.0, 0.02, vH);
  gl_FragColor = vec4(mix(uRim, uCore, core), a);
}`;

/** @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene */
export function goalBeacon(scene) {
  const look = beaconLook(scene);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCore: { value: new THREE.Color(look.color) }, uRim: { value: new THREE.Color(look.rim) }, uA: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
  });
  mat.opacity = 0;
  const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1, 24, 1, true).translate(0, 0.5, 0), mat);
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
      if (now.color !== look.color || now.opacity !== look.opacity) { Object.assign(look, now); mat.uniforms.uCore.value.setHex(now.color); }
      mat.opacity = look.opacity * k;
      mat.uniforms.uA.value = mat.opacity;
      const w = Math.min(4.5, Math.max(0.8, d * 0.06)) * (0.4 + 0.6 * k); // (thin as she comes near)
      obj.position.set(at.x, y, at.z);
      obj.scale.set(w, BEACON_HEIGHT, w);
    },
    hide() { obj.visible = false; },
    dispose() { obj.removeFromParent(); obj.geometry.dispose(); mat.dispose(); },
  };
}
