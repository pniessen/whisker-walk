// The Pines chapter's ground: where the flood, the dry rock, the logs and the inlet are, and how they are drawn. All of it is a
// LOOK only (spec 5): no water footprint, collider or perch changes, so everything here can be walked on or through. Lazy.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// The camp (rivalclans.js DISCS.pines, round (-38, 41)): the flood over the kits' nests, the rock they wait on, and the logs
// from the rock out to dry ground on the east side, the side she comes from.
export const FLOOD = Object.freeze({ x: -37.6, z: 40.9, r: 3.3 });
export const ROCK = Object.freeze({ x: -37.8, z: 40.6, r: 0.9 });
export const LOGS = Object.freeze([{ x: -37.2, z: 40.3 }, { x: -35.9, z: 39.5 }, { x: -34, z: 40.2 }]);
export const DRY_END = Object.freeze({ x: -33.4, z: 40.5 });
const WAY = [ROCK, ...LOGS, DRY_END];

// The swamp inlet: water running in from the north-east to the bog beside the camp (bog-2), and the spot she looks from.
const STREAM = Object.freeze([{ x: -30.5, z: 32 }, { x: -34.5, z: 33.8 }, { x: -38.6, z: 32.4 }, { x: -42, z: 31 }]);
export const INLET = Object.freeze({ at: STREAM[2], reach: 1.3 });

// How far off the middle of a log still counts as on it. The wood is 0.45 m to each side; Stealth and Agility forgive more.
export const logMargin = (/** @type {{ stealth?: number, agility?: number } | null | undefined} */ stars) => 0.75 + 0.06 * (((stars?.stealth ?? 1) - 1) + ((stars?.agility ?? 1) - 1));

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
  const parts = STREAM.slice(1).map((b, i) => ({ a: STREAM[i], b, d: Math.hypot(b.x - STREAM[i].x, b.z - STREAM[i].z) }));
  for (const { a, b, d } of parts) {
    const sx = (-(b.z - a.z) / d) * 0.55, sz = ((b.x - a.x) / d) * 0.55;
    const corner = (/** @type {Point} */ p, /** @type {number} */ s) => [p.x + sx * s, 0.055, p.z + sz * s];
    bed.push(...corner(a, -1), ...corner(a, 1), ...corner(b, 1), ...corner(a, -1), ...corner(b, 1), ...corner(b, -1));
    ring(bed, b, 0, 0.62, 0.054, 10); // (round off the bends)
  }
  inlet.add(mesh(bed, flat(0x4f9fc0, 0.85)));
  // white flecks running down it, so it reads as water on the move
  const fleck = new THREE.BoxGeometry(0.3, 0.02, 0.07);
  const white = litMaterial(0xf2fbff, { emissive: 0x6a8890 });
  const flecks = Array.from({ length: 14 }, () => { const f = new THREE.Mesh(fleck, white); f.userData.noCast = true; inlet.add(f); return f; });
  const total = parts.reduce((n, p) => n + p.d, 0);
  const run = (/** @type {number} */ t) => flecks.forEach((f, i) => {
    let along = (i / flecks.length * total + t) % total;
    const part = parts.find((p) => { if (along <= p.d) return true; along -= p.d; return false; }) ?? parts[0];
    const k = along / part.d;
    const off = (wobble(i) - 0.5) * 0.6;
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
  const bark = litMaterial(0x9a6e42, { emissive: 0x241708 });
  const cut = litMaterial(0xe3c592, { emissive: 0x3a2c14 });
  for (let i = 1; i < WAY.length; i++) {
    const a = WAY[i - 1], b = WAY[i];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, d + 0.3, 12), [bark, cut, cut]);
    // laid along z, pressed flat: the top stands just proud of the water
    log.geometry.rotateX(Math.PI / 2).scale(1, 0.17 + (i % 2) * 0.012, 1);
    log.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    log.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    log.userData.noCast = true;
    logs.add(log);
  }
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(ROCK.r, ROCK.r + 0.15, 0.18, 11), litMaterial(0xc4bfb2, { emissive: 0x26241e }));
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
  cat.position.y -= 0.13;
  cat.rotation.y = Math.PI / 2; // (across her mouth)
  cat.scale.multiplyScalar(0.42);
  group.add(cat);
  group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
  return group;
}

// Bubbles where the water pours in: the mark she walks to.
export function splash() {
  const group = new THREE.Group();
  group.name = 'longdry:splash';
  const white = litMaterial(0xffffff, { emissive: 0x7fa6b0 });
  const drop = new THREE.SphereGeometry(0.09, 7, 5);
  for (let i = 0; i < 7; i++) {
    const d = new THREE.Mesh(drop, white);
    d.position.set(Math.cos(i * 0.9) * (0.15 + 0.05 * i), 0.1 + 0.06 * wobble(i), Math.sin(i * 0.9) * (0.15 + 0.04 * i));
    d.userData.noCast = true;
    group.add(d);
  }
  return group;
}
