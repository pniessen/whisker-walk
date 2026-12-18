// The Pines chapter's ground: where the flood, the dry rock, the logs and the inlet are, and how they are drawn. All of it is a
// LOOK only (spec 5): no water footprint, collider or perch changes, so everything here can be walked on or through. Lazy.
import * as THREE from 'three';
import { cuesOn } from '../../cues.js';
import { pawDecal } from '../../cuemarks.js';
import { litMaterial } from '../../render/materials.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// The camp (rivalclans.js DISCS.pines, round (-38, 41)): the flood over the kits' nests, the rock they wait on, and the logs
// from the rock out to dry ground by the gap in the camp's bramble ring (its north side), so nothing here looks walled off.
export const FLOOD = Object.freeze({ x: -37.7, z: 40.9, r: 3.2 });
export const ROCK = Object.freeze({ x: -37.8, z: 40.9, r: 0.9 });
/** the rock's top: over the camp's moss nests under it (camp.js NEST, fronds to 0.15) */
export const ROCK_TOP = 0.155;
export const LOGS = Object.freeze([{ x: -37.5, z: 40.4 }, { x: -36.4, z: 39.3 }, { x: -37.5, z: 37.4 }]);
export const DRY_END = Object.freeze({ x: -37.6, z: 36.7 });
/** just outside the gap in the brambles: the way in */
export const GATE = Object.freeze({ x: -37.9, z: 35 });
const WAY = [ROCK, ...LOGS, DRY_END];

// The swamp inlet: water running in from the north-east to the bog beside the camp (bog-2), and the spot she looks from. It
// lies beyond the gap in the brambles, clear of the way in from the sandy path.
const STREAM = Object.freeze([
  { x: -31.5, z: 23.5 }, { x: -33.2, z: 25.6 }, { x: -34.6, z: 26.6 }, { x: -36.2, z: 28.6 }, { x: -38.2, z: 29.4 },
  { x: -39.6, z: 30.6 }, { x: -41.8, z: 30.2 },
]);
export const INLET = Object.freeze({ at: STREAM[4], reach: 1.3 });

// How far off the middle of a log still counts as on it. The wood is LOG_R to each side, and a child's thumb on a touch screen
// is given a paw or two past it; Stealth and Agility forgive more.
const LOG_R = 0.65;
export const logMargin = (/** @type {{ stealth?: number, agility?: number } | null | undefined} */ stars) => 1 + 0.06 * (((stars?.stealth ?? 1) - 1) + ((stars?.agility ?? 1) - 1));

function segGap(/** @type {Point} */ p, /** @type {Point} */ a, /** @type {Point} */ b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
export const logGap = (/** @type {Point} */ p) => Math.min(...WAY.slice(1).map((b, i) => segGap(p, WAY[i], b)));
export const inFlood = (/** @type {Point} */ p) => Math.hypot(p.x - FLOOD.x, p.z - FLOOD.z) < FLOOD.r;

const wobble = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
const flat = (/** @type {number} */ color, opacity = 1) => litMaterial(color, { transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, emissive: 0x101c1a });

function mesh(/** @type {number[]} */ position, /** @type {THREE.Material} */ material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(geometry, material);
  m.userData.noCast = true;
  return m;
}

// A ragged flat ring of water (inner 0: a pool), pushed as triangles.
function ring(/** @type {number[]} */ into, /** @type {Point} */ at, /** @type {number} */ inner, /** @type {number} */ outer, /** @type {number} */ y, n = 28) {
  const p = (/** @type {number} */ i, /** @type {number} */ r) => [at.x + Math.cos((i / n) * Math.PI * 2) * r, y, at.z + Math.sin((i / n) * Math.PI * 2) * r];
  const edge = (/** @type {number} */ i) => outer * (0.9 + 0.1 * wobble((i % n) + outer * 7));
  for (let i = 0; i < n; i++) {
    into.push(...p(i, inner), ...p(i + 1, edge(i + 1)), ...p(i, edge(i)));
    if (inner > 0) into.push(...p(i, inner), ...p(i + 1, inner), ...p(i + 1, edge(i + 1)));
  }
}

// The high swamp, on every walk while the water is low everywhere else: the bogs over their banks and the inlet running in.
/** @param {StoryHost} host */
export function createHighWater(host) {
  const waters = /** @type {{ id: string, kind: string, x: number, z: number, r: number }[]} */ (/** @type {{ waters?: unknown[] }} */ (/** @type {unknown} */ (host.areaData)).waters ?? []);
  const group = new THREE.Group();
  group.name = 'longdry:flood';
  const spill = /** @type {number[]} */ ([]);
  for (const w of waters) if (w.kind === 'circle' && w.id.startsWith('bog-')) ring(spill, w, w.r - 0.15, w.r + 1.4, 0.045);
  group.add(mesh(spill, flat(0x6f7a52, 0.72)));

  const inlet = new THREE.Group();
  inlet.name = 'longdry:inlet';
  const bed = /** @type {number[]} */ ([]);
  const bank = /** @type {number[]} */ ([]);
  const parts = STREAM.slice(1).map((b, i) => ({ a: STREAM[i], b, d: Math.hypot(b.x - STREAM[i].x, b.z - STREAM[i].z) }));
  // its width wanders, with wet earth along both sides, so it reads as a stream and not a painted strip
  const half = (/** @type {number} */ i) => 0.26 + 0.18 * wobble(i + 3);
  STREAM.slice(1).forEach((b, i) => {
    const a = STREAM[i], d = parts[i].d;
    const side = (/** @type {Point} */ p, /** @type {number} */ w, /** @type {number} */ y) => [p.x + (-(b.z - a.z) / d) * w, y, p.z + ((b.x - a.x) / d) * w];
    for (const [into, extra, y] of /** @type {[number[], number, number][]} */ ([[bank, 0.22, 0.045], [bed, 0, 0.056]])) {
      const wa = half(i) + extra, wb = half(i + 1) + extra;
      into.push(...side(a, -wa, y), ...side(a, wa, y), ...side(b, wb, y), ...side(a, -wa, y), ...side(b, wb, y), ...side(b, -wb, y));
      ring(into, b, 0, wb + 0.06, y - 0.001, 12); // (round off the bends)
    }
  });
  inlet.add(mesh(bank, flat(0x4a4028)), mesh(bed, flat(0x4f93a8)));
  // white flecks running down it, so it reads as water on the move
  const fleck = new THREE.BoxGeometry(0.16, 0.02, 0.045);
  const white = litMaterial(0xf2fbff, { emissive: 0x6a8890 });
  const flecks = Array.from({ length: 14 }, () => { const f = new THREE.Mesh(fleck, white); f.userData.noCast = true; inlet.add(f); return f; });
  const total = parts.reduce((n, p) => n + p.d, 0);
  const run = (/** @type {number} */ t) => flecks.forEach((f, i) => {
    let along = (i / flecks.length * total + t) % total;
    const part = parts.find((p) => { if (along <= p.d) return true; along -= p.d; return false; }) ?? parts[0];
    const k = along / part.d;
    const off = (wobble(i) - 0.5) * 0.35;
    f.position.set(part.a.x + (part.b.x - part.a.x) * k, 0.07, part.a.z + (part.b.z - part.a.z) * k + off);
    f.rotation.y = Math.atan2(-(part.b.z - part.a.z), part.b.x - part.a.x);
  });
  run(0);
  group.add(inlet);
  host.add(group);
  let t = 0;
  return { show(/** @type {boolean} */ on) { group.visible = on; if (on && !host.reducedMotion) run((t += 0.025)); } };
}

// The flooded camp of the chapter: the pool, the pale dry rock and the half-sunk logs.
export function campFlood() {
  const pool = /** @type {number[]} */ ([]);
  ring(pool, FLOOD, 0, FLOOD.r + 0.15, 0.03, 36);
  const water = mesh(pool, flat(0x5b8f9c, 0.78));
  water.name = 'longdry:camppool';

  const logs = new THREE.Group();
  logs.name = 'longdry:logs';
  const bark = litMaterial(0x62472c, { emissive: 0x120b04 });
  const cut = litMaterial(0xd8b884, { emissive: 0x2c200e });
  for (let i = 1; i < WAY.length; i++) {
    const a = WAY[i - 1], b = WAY[i];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(LOG_R, LOG_R, d + 0.3, 12), [bark, cut, cut]);
    // laid along z, pressed flat: the top stands just proud of the water
    log.geometry.rotateX(Math.PI / 2).scale(1, 0.12 + (i % 2) * 0.008, 1);
    log.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    log.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    log.userData.noCast = true;
    logs.add(log);
    for (let k = 0.2; k < 1; k += 0.2) {
      const knot = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.012, 0.05), cut);
      knot.position.set(a.x + (b.x - a.x) * k + (wobble(k * 40 + i) - 0.5) * 0.2, 0.084, a.z + (b.z - a.z) * k);
      knot.rotation.y = log.rotation.y + (wobble(k * 17 + i) - 0.5) * 0.5;
      knot.scale.x = 0.4 + 0.6 * wobble(k * 9 + i);
      knot.userData.noCast = true;
      logs.add(knot);
    }
  }
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(ROCK.r, ROCK.r + 0.15, ROCK_TOP * 2, 11), litMaterial(0x9d9a92, { emissive: 0x1a1916 }));
  rock.name = 'longdry:rock';
  rock.position.x = ROCK.x; // (the camp is flat ground)
  rock.position.z = ROCK.z;
  rock.userData.noCast = true;
  return { water, rock, logs };
}

// A kit small enough to carry: its middle is its scruff, so it hangs from her mouth and sits on the ground.
export function kitShape(/** @type {THREE.Object3D} */ cat, /** @type {string} */ name) {
  const group = new THREE.Group();
  group.name = name;
  cat.position.y -= 0.18;
  cat.rotation.y = Math.PI / 2; // (across her mouth)
  cat.scale.multiplyScalar(0.58);
  group.add(cat);
  group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
  return group;
}

// The pale spots over the swamp: the walk's own scent prints lie under the flood and vanish on the dark water, so these are the
// story's own, bigger, ringed in black and drawn over the water. They lead from her paws toward `to`.
export const SPOT_Y = 0.09;
export function brightSpots(n = 7) {
  const group = new THREE.Group();
  group.name = 'longdry:spots';
  const cue = cuesOn();
  const pale = new THREE.MeshBasicMaterial({ color: 0xeafff4 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x10201a });
  const disc = new THREE.CircleGeometry(0.2, 14).rotateX(-Math.PI / 2).translate(0, 0.006, 0); // (over its black ring)
  const rim = new THREE.CircleGeometry(0.27, 14).rotateX(-Math.PI / 2);
  const spots = Array.from({ length: n }, () => {
    const spot = new THREE.Group();
    if (cue) spot.add(pawDecal()); // ?cues=1: the one paw print, in the one trail colour
    else spot.add(new THREE.Mesh(rim, dark), new THREE.Mesh(disc, pale));
    spot.traverse((o) => { o.userData.noCast = true; });
    spot.visible = false;
    group.add(spot);
    return spot;
  });
  return {
    group,
    /** @param {Point} from @param {Point} to @param {(x: number, z: number) => number} ground @param {number} t */
    aim(from, to, ground, t) {
      const d = Math.hypot(to.x - from.x, to.z - from.z) || 1;
      spots.forEach((spot, i) => {
        const along = 0.8 + i * 0.9;
        spot.visible = along < d;
        const x = from.x + ((to.x - from.x) / d) * along, z = from.z + ((to.z - from.z) / d) * along;
        spot.position.set(x, ground(x, z) + SPOT_Y, z);
        if (cue) spot.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); // (a print is not resized: it points the way)
        else spot.scale.setScalar(1 + 0.22 * Math.max(0, Math.sin(t * 5 - i * 0.9))); // (a pulse running the way to go)
      });
    },
  };
}

// Bubbles where the water pours in: the mark she walks to.
export function splash() {
  const group = new THREE.Group();
  group.name = 'longdry:splash';
  const white = litMaterial(0xd4f0fa, { emissive: 0x4f7f90, transparent: true, opacity: 0.8 });
  const drop = new THREE.SphereGeometry(0.05, 7, 5);
  for (let i = 0; i < 7; i++) {
    const d = new THREE.Mesh(drop, white);
    d.position.set(Math.cos(i * 0.9) * (0.15 + 0.05 * i), 0.1 + 0.06 * wobble(i), Math.sin(i * 0.9) * (0.15 + 0.04 * i));
    d.userData.noCast = true;
    group.add(d);
  }
  return group;
}
