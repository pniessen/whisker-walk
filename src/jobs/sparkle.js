// The job sparkle: small four-point twinkles drifting up from a target. It is the
// ONE visual mark for "this belongs to today's job", in a colour used for nothing
// else in the game. Lazy jobs chunk only: never import this from start-up code.
//
// COLOUR (picked from tools/verify/jobs-sparkle-pics/): see JOB_SPARKLE_COLOR.
//
// One THREE.Points pool of SPARKLE_POOL points, handed out in slots of 8 per
// shown id. Normal blending (the game avoids additive on bright surfaces), no
// depth write, no shadow, userData.noMerge so nothing folds it into a static mesh.
// Size is in world units and attenuates with distance. Brightness is the per-point
// alpha of a 4-component vertex colour, so each id can pulse on its own; the
// material has a single size, which follows the strongest live pulse.
import { THREE } from './tools.js';
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */

// Warm white (0xfff2c8) beat mint (0x7cf2c8) and sky cyan (0x8ee6ff) on the picture
// sheet (tools/verify/jobs-sparkle-pics/): it is by far the lightest mark on all
// three grounds, so it reads on the dark grey Docks quay, the blue Reef water and
// the green Woods floor alike. Cyan sinks into the Reef water; mint sinks into the
// green Woods floor and the teal Reef. Against the saturated yellow nose trail and
// golden mice it differs by lightness and by shape (tiny four-point stars, drifting,
// never a flat patch or a mouse), and it is far from the violet trail and pink orbs.
export const JOB_SPARKLE_COLOR = 0xfff2c8;

export const SPARKLE_POOL = 48;
const PER_ID = 8;
const SLOTS = SPARKLE_POOL / PER_ID;
const RISE = 1.0; // metres a twinkle drifts before it respawns
const SPREAD = 0.45; // radius of the scatter round the target
const BASE_SIZE = 0.8; // world units
const PULSE_SIZE = 0.55; // extra size fraction at pulse 1

const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));

// A soft four-point star: long thin points up/down/left/right, a bright core.
function makeTexture() {
  const doc = globalThis.document;
  const c = doc.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff';
  g.beginPath();
  const R = 31; const r = 8;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    const x = 32 + Math.cos(a) * rad;
    const y = 32 + Math.sin(a) * rad;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 14);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(32, 32, 14, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSparkle(/** @type {import('three').Scene} */ scene, { reduced = false, color = JOB_SPARKLE_COLOR } = {}) {
  const positions = new Float32Array(SPARKLE_POOL * 3);
  const colors = new Float32Array(SPARKLE_POOL * 4);
  const base = new Float32Array(SPARKLE_POOL * 3); // where each twinkle starts
  const phase = new Float32Array(SPARKLE_POOL); // 0..1 along its life
  const speed = new Float32Array(SPARKLE_POOL); // phase per second
  const rgb = new THREE.Color(color);
  for (let i = 0; i < SPARKLE_POOL; i++) { colors[i * 4] = rgb.r; colors[i * 4 + 1] = rgb.g; colors[i * 4 + 2] = rgb.b; }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  // The pool sits wherever its targets are, so a bounding sphere would be wrong.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const material = new THREE.PointsMaterial({
    size: BASE_SIZE, sizeAttenuation: true, map: makeTexture(), vertexColors: true,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, alphaTest: 0.01,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'job-sparkle';
  points.castShadow = false; points.receiveShadow = false;
  points.frustumCulled = false;
  points.userData.noMerge = true;
  scene.add(points);

  const owner = new Array(SLOTS).fill(null); // slot -> id
  const pulses = new Array(SLOTS).fill(0);
  let disposed = false;
  let dirty = true;

  const respawn = (/** @type {number} */ i, /** @type {number} */ slot, /** @type {JobPoint} */ at, /** @type {number} */ startPhase) => {
    const a = Math.random() * Math.PI * 2;
    const r = SPREAD * Math.sqrt(Math.random());
    base[i * 3] = at.x + Math.cos(a) * r;
    base[i * 3 + 1] = (at.y ?? 0) + 0.1 + Math.random() * 0.25;
    base[i * 3 + 2] = at.z + Math.sin(a) * r;
    phase[i] = startPhase;
    speed[i] = 0.35 + Math.random() * 0.25; // 1.7 to 2.9 s a rise
  };
  const targets = new Array(SLOTS).fill(null);

  const slotOf = (/** @type {string | undefined} */ id) => owner.indexOf(id);

  function writePoint(/** @type {number} */ i, /** @type {number} */ slot) {
    const p = phase[i];
    positions[i * 3] = base[i * 3];
    positions[i * 3 + 1] = base[i * 3 + 1] + p * RISE;
    positions[i * 3 + 2] = base[i * 3 + 2];
    // fade in and out over the rise; reduced motion holds a steady, gentle glow
    const env = reduced ? 0.7 : Math.sqrt(Math.sin(Math.PI * p));
    colors[i * 4 + 3] = clamp01(env * (0.7 + 0.3 * pulses[slot]) + 0.25 * pulses[slot] * (reduced ? 1 : env));
  }

  function clearSlot(/** @type {number} */ slot) {
    for (let k = 0; k < PER_ID; k++) colors[(slot * PER_ID + k) * 4 + 3] = 0;
  }

  function show(/** @type {string} */ id, /** @type {JobPoint} */ at) {
    if (disposed || id == null || !at) return;
    let slot = slotOf(id);
    if (slot < 0) slot = owner.indexOf(null);
    if (slot < 0) return; // no room: the target just goes without, never throws
    owner[slot] = id; pulses[slot] = 0; targets[slot] = { x: at.x, y: at.y ?? 0, z: at.z };
    for (let k = 0; k < PER_ID; k++) {
      const i = slot * PER_ID + k;
      respawn(i, slot, targets[slot], reduced ? (k + 0.5) / PER_ID : k / PER_ID);
      writePoint(i, slot);
    }
    dirty = true;
  }

  function hide(/** @type {string | undefined} */ id) {
    if (disposed) return;
    const slot = slotOf(id);
    if (slot < 0) return;
    owner[slot] = null; targets[slot] = null; pulses[slot] = 0;
    clearSlot(slot);
    dirty = true;
  }

  function pulse(/** @type {string} */ id, /** @type {number} */ k) {
    if (disposed) return;
    const slot = slotOf(id);
    if (slot < 0) return;
    pulses[slot] = clamp01(k);
    dirty = true;
  }

  function update(/** @type {number} */ dt) {
    if (disposed) return;
    if (reduced) {
      if (!dirty) return;
    } else if (owner.every((o) => o == null) && !dirty) return;
    for (let slot = 0; slot < SLOTS; slot++) {
      if (owner[slot] == null) continue;
      for (let k = 0; k < PER_ID; k++) {
        const i = slot * PER_ID + k;
        if (!reduced) {
          phase[i] += speed[i] * dt;
          if (phase[i] >= 1) respawn(i, slot, targets[slot], phase[i] - 1);
        }
        writePoint(i, slot);
      }
    }
    material.size = BASE_SIZE * (1 + PULSE_SIZE * Math.max(0, ...pulses));
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    dirty = false;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(points);
    geometry.dispose();
    material.map?.dispose();
    material.dispose();
  }

  return { show, hide, pulse, update, dispose };
}
