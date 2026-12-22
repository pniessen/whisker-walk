// GEYSER BASIN: THE BIG GEYSER'S PLUME (the beauty pass, second round). Two instanced meshes, two draw calls. THE WATER (kettle:jet, opaque): a tall, narrow jet of white water, a
// bundle of tapering strands that burst from the crater (the middle ones the longest, thickest and brightest), a crown of splash round the vent, and droplets that arc out of the
// column and fall back onto the mound. THE STEAM (kettle:plume, see-through): a few smooth, soft-edged puffs (their rim fades away, so no hard outline) that curl off the top and the
// side of the jet, thin out as they rise and drift down-wind, plus a soft wisp over each of the six small vents. How high the jet goes comes from the story's own eruption
// (kettleerupt.js: its timing, up, hang and settle, is untouched); with no eruption going the big one only breathes a low wisp. The steam lingers a few seconds after the jet falls.
// Every shape's place is a pure function of the plume's own clock (and hash01), never a random number or the wall clock; reduced motion holds one still frame; LOW draws about
// half of each; LITE (the bare rung) draws none. Nothing here is solid and nothing casts a shadow.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { erupt } from './kettleerupt.js';
import { CRATER_Y } from './kettlemound.js';
import * as P from './kettleplan.js';

export const TOP = 6.8; // metres the jet's top reaches over the crater at full height (the story's plume is 12 m of particles; this one is drawn to fit the view from the deck and the path)
export const IDLE = 0.14; // how high the big one breathes when nothing is going on (a low wisp)
export const STILL_T = 2.2; // the clock reduced motion holds
const COL = 10, DROP = 10, SPLASH = 4, CAP = 5, SIDE = 3;
const WIND = [0.96, 0.28]; // the way the steam drifts (east, a little south)
const WHITE = [1, 1, 1], MIST = [0.78, 0.85, 0.96];
const UP = new THREE.Vector3(0, 1, 0);

/** @typedef {{ kind: 'col' | 'drop' | 'splash' | 'cap' | 'side' | 'vent', k: number, v: number }} Slot */
const clamp01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (/** @type {number} */ x) => x - Math.floor(x);

/** The rung a tier asks for: 'lite' (none), 'low' (half) or 'high'. */
export function plumeRung(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare === true || (tier.rung ?? 0) >= 7 || tier.name === 'lite' || tier.shadows === false) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Deals groups round-robin, so that the first half is a fair half of every kind (LOW draws that half). */
function deal(/** @type {Slot[][]} */ groups) {
  /** @type {Slot[]} */ const out = [];
  for (let i = 0; groups.some((g) => i < g.length); i++) for (const g of groups) if (i < g.length) out.push(g[i]);
  return out;
}
const run = (/** @type {Slot['kind']} */ kind, /** @type {number} */ n) => Array.from({ length: n }, (_, k) => /** @type {Slot} */ ({ kind, k, v: 0 }));
/** The water's slots (strands, droplets, the splash crown) and the steam's (cap puffs, side puffs, vent wisps). */
export function plumeSlots() {
  return { jet: deal([run('col', COL), run('drop', DROP), run('splash', SPLASH)]), steam: deal([run('cap', CAP), run('side', SIDE), P.VENTS.map((_v, v) => /** @type {Slot} */ ({ kind: 'vent', k: 0, v }))]) };
}

/** One strand or droplet of water: a slim spindle, round at its foot (y 0, bluish white), fullest a fifth of the way up and tapering to a fine tip (y 1, pure white), smooth-shaded; no cone, no hard point at the foot. */
function strandGeometry() {
  const g = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(1, 0.15), new THREE.Vector2(0.62, 0.8), new THREE.Vector2(0, 1)], 6);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = p.getY(i); col[i * 3] = 0.86 + 0.14 * t; col[i * 3 + 1] = 0.92 + 0.08 * t; col[i * 3 + 2] = 1; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** One soft puff: a small sphere with a bright top and a blue-grey belly (vertex colours), smooth-shaded; `aFade` (per puff) and a fading rim (see steamMaterial) make it see-through and soft. */
function puffGeometry(/** @type {number} */ count) {
  const g = new THREE.SphereGeometry(1, 7, 4);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = clamp01((p.getY(i) + 1) / 2), k = 0.62 + 0.38 * smooth(0.1, 0.9, t);
    col[i * 3] = k * 0.95; col[i * 3 + 1] = k * 0.98; col[i * 3 + 2] = Math.min(1, k + 0.1 * (1 - t));
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFade', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
  return g;
}

/** The steam's material: lit and smooth, see-through, its alpha fading to nothing at the rim (so a puff has no edge) and with `aFade` (how thin it has grown). */
function steamMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x6c7a92, emissiveIntensity: 0.7, transparent: true, depthWrite: false });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vFade * pow(clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 1.1);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'kettle-steam';
  return m;
}

const NONE = () => /** @type {{ update(dt: number): void, mesh: THREE.InstancedMesh | null, jet: THREE.InstancedMesh | null, count: number, dispose(): void, pose(): number[][], state(): { frames: number, time: number, fume: number } }} */ ({ update() {}, mesh: null, jet: null, count: 0, dispose() {}, pose: () => [], state: () => ({ frames: 0, time: 0, fume: 0 }) });

/** The plume, put into `group`. Returns { update(dt), mesh (the steam), jet (the water), count, dispose() }; with LITE it draws nothing at all (mesh null). */
export function createPlume(/** @type {THREE.Group} */ group, /** @type {{ still?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ o = {}) {
  const rung = plumeRung(o.tier), still = !!o.still;
  if (rung === 'lite') return NONE();
  const all = plumeSlots(), half = (/** @type {Slot[]} */ s) => (rung === 'low' ? s.slice(0, Math.ceil(s.length / 2)) : s);
  const jetSlots = half(all.jet), steamSlots = half(all.steam), nJet = jetSlots.length, count = nJet + steamSlots.length;
  const strand = strandGeometry(), puff = puffGeometry(steamSlots.length);
  const jetMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0xc4d2f0, emissiveIntensity: 0.55 }), steamMat = steamMaterial();
  /** @param {THREE.BufferGeometry} g @param {THREE.Material} m @param {number} n @param {string} name */
  const make = (g, m, n, name) => {
    const mesh = new THREE.InstancedMesh(g, m, n);
    mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  };
  const jet = make(strand, jetMat, nJet, 'kettle:jet'), mesh = make(puff, steamMat, steamSlots.length, 'kettle:plume');
  mesh.renderOrder = 2;

  const gx = P.GEYSER.x, gz = P.GEYSER.z, thin = rung === 'low' ? 1.25 : 1; // (LOW has half the puffs, each a little fatter)
  const dummy = new THREE.Object3D(), tint = new THREE.Color(), dir = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  let time = still ? STILL_T : 0, fume = 0, frames = 0;
  /** @type {number[][]} */ const posed = [];
  const mix = (/** @type {number} */ t) => [WHITE[0] + (MIST[0] - WHITE[0]) * t, WHITE[1] + (MIST[1] - WHITE[1]) * t, WHITE[2] + (MIST[2] - WHITE[2]) * t];
  /** A strand or droplet: its foot at (x,y,z), pointing along `dir`, `len` long and `r` thick; `slot` is its place in the pose list. */
  const putStrand = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Vector3} */ d, /** @type {number} */ len, /** @type {number} */ r, /** @type {number[]} */ c) => {
    dummy.position.set(x, y, z); dummy.quaternion.setFromUnitVectors(UP, d.normalize()); dummy.scale.set(r, Math.max(len, 0.0001), r); dummy.updateMatrix();
    jet.setMatrixAt(i, dummy.matrix); jet.setColorAt(i, tint.setRGB(c[0], c[1], c[2]));
    posed[i] = [x + d.x * len * 0.5, y + d.y * len * 0.5, z + d.z * len * 0.5, len];
  };
  const putPuff = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ fade, /** @type {number[]} */ c) => {
    const sz = fade > 0.01 ? s : 0.0001;
    dummy.position.set(x, y, z); dummy.scale.set(sz, sz * 0.8, sz); dummy.rotation.set((hash01(i, 1, 95) - 0.5) * 0.9, i * 1.3, (hash01(i, 2, 95) - 0.5) * 0.9); dummy.quaternion.setFromEuler(dummy.rotation); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, tint.setRGB(c[0], c[1], c[2]));
    puff.attributes.aFade.setX(i, Math.min(1, fade) * 0.85);
    posed[nJet + i] = [x, y, z, sz];
  };

  /** Where a droplet that left the column at height `h0` is at its fraction `s` of the way down to the crater, landing `rl` from the middle at angle `a`. */
  const arc = (/** @type {THREE.Vector3} */ out, /** @type {number} */ s, /** @type {number} */ h0, /** @type {number} */ rl, /** @type {number} */ a) => {
    const rad = 0.2 + (rl - 0.2) * s;
    return out.set(gx + Math.cos(a) * rad + WIND[0] * s * s * 0.9, CRATER_Y + h0 * (1 - s * s) + 0.5 * Math.sin(Math.PI * s), gz + Math.sin(a) * rad + WIND[1] * s * s * 0.9);
  };

  function draw() {
    const lvl = Math.max(IDLE, erupt.level), t = time;
    const pulse = 0.9 + 0.1 * Math.sin(t * 2.4) + 0.05 * Math.sin(t * 5.1 + 1.3); // the surges: the jet swells and sinks
    const H = TOP * lvl * pulse, y0 = CRATER_Y, on = smooth(0.2, 0.45, lvl), spout = smooth(0.25, 0.6, lvl), fumeOn = smooth(0.2, 0.7, fume);
    for (let i = 0; i < nJet; i++) {
      const { kind, k } = jetSlots[i];
      if (kind === 'col') { // the bundle: the first four are the thick bright middle, the rest ring it, shorter and thinner
        const mid = k < 4, a = k * 2.399, off = mid ? 0.04 + 0.05 * k : 0.2 + 0.26 * hash01(k, 3, 90), frac = mid ? 1 - 0.04 * k : 0.5 + 0.42 * hash01(k, 4, 90);
        const len = H * frac * (0.88 + 0.12 * Math.sin(t * 2.7 + k * 1.9)) * on, r = (mid ? 0.55 - 0.05 * k : 0.22 + 0.12 * hash01(k, 5, 90)) * (0.55 + 0.45 * lvl) * thin;
        dir.set(Math.cos(a) * off * 0.2 + WIND[0] * 0.1 * frac, 1, Math.sin(a) * off * 0.2 + WIND[1] * 0.1 * frac);
        putStrand(i, gx + Math.cos(a) * off, y0 + 0.05, gz + Math.sin(a) * off, dir, len, r, mix(mid ? 0 : 0.12 + 0.2 * hash01(k, 6, 90)));
      } else if (kind === 'splash') { // a crown of short strands thrown out round the vent and falling back
        const a = k * (Math.PI * 2 / SPLASH) + 0.4, tilt = 0.75 + 0.25 * hash01(k, 7, 90), len = (0.7 + 0.4 * hash01(k, 8, 90)) * (0.85 + 0.15 * Math.sin(t * 3.1 + k * 2.2)) * spout;
        dir.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
        putStrand(i, gx + Math.cos(a) * 0.3, y0 + 0.05, gz + Math.sin(a) * 0.3, dir, len, 0.14 * thin, mix(0.08));
      } else { // a droplet leaves the column high up, arcs out and falls back to the crater: the fat end leads
        const s = fract(t * 0.5 * (0.8 + 0.4 * hash01(k, 9, 90)) + hash01(k, 10, 90)), a = k * 2.399 + 0.5, h0 = H * (0.45 + 0.45 * hash01(k, 11, 90)), rl = 0.9 + 1.9 * hash01(k, 12, 90);
        arc(a3, s, h0, rl, a); arc(b3, Math.min(1, s + 0.03), h0, rl, a);
        dir.copy(a3).sub(b3);
        const fade = smooth(0, 0.1, s) * (1 - smooth(0.9, 1, s)) * spout;
        putStrand(i, a3.x, a3.y, a3.z, dir, (0.35 + 0.35 * hash01(k, 13, 90)) * fade, 0.15 * fade * thin, mix(0.05 + 0.2 * s));
      }
    }
    for (let i = 0; i < steamSlots.length; i++) {
      const { kind, k, v } = steamSlots[i];
      if (kind === 'cap') { // steam off the top of the jet: born small and dense at the head, it swells, drifts down-wind and thins to nothing
        const u = fract(t * 0.1 + k / CAP), fade = smooth(0, 0.18, u) * (1 - smooth(0.5, 1, u)) * Math.max(fumeOn, k === 0 ? 0.3 : 0);
        const topY = y0 + Math.max(H * 0.92, TOP * 0.6 * fume * pulse), drift = u * 6 * (0.6 + 0.4 * fume), lat = (hash01(k, 14, 90) - 0.5) * 1.6;
        putPuff(i, gx + WIND[0] * (0.4 + drift) - WIND[1] * lat * 0.4, topY + u * 2.4 + 0.3 * hash01(k, 15, 90), gz + WIND[1] * (0.4 + drift) + WIND[0] * lat * 0.4, (0.9 + 1.7 * u) * thin * (k === 0 && fumeOn < 0.3 ? 0.5 : 1), fade, mix(0.25 + 0.45 * u));
      } else if (kind === 'side') { // a little steam off the side of the column, lower down
        const u = fract(t * 0.13 + k / SIDE + 0.2), a = k * 1.9 + 0.6, fade = smooth(0, 0.2, u) * (1 - smooth(0.45, 1, u)) * spout;
        putPuff(i, gx + Math.cos(a) * (0.5 + u * 1.6) + WIND[0] * u * 3, y0 + H * (0.3 + 0.12 * k) + u * 1.4, gz + Math.sin(a) * (0.5 + u * 1.6) + WIND[1] * u * 3, (0.7 + 1.1 * u) * thin, fade, mix(0.3 + 0.3 * u));
      } else {
        const vent = P.VENTS[v], u = fract(t * 0.3 + hash01(v, 7, 90) + 0.5 * v), fade = smooth(0, 0.14, u) * (1 - smooth(0.4, 1, u));
        putPuff(i, vent.x + WIND[0] * u * u * 1.2, 0.8 + u * 2.3, vent.z + WIND[1] * u * u * 1.2, (0.22 + 0.55 * u) * thin, fade, mix(0.2 + 0.5 * u));
      }
    }
    jet.instanceMatrix.needsUpdate = true; mesh.instanceMatrix.needsUpdate = true;
    if (jet.instanceColor) jet.instanceColor.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    puff.attributes.aFade.needsUpdate = true;
  }

  function update(/** @type {number} */ dt) {
    frames++;
    const step = Math.min(Math.max(dt, 0), 0.1), want = Math.max(IDLE, erupt.level);
    if (still) fume = want >= 0.5 ? want : 0;
    else { time += step; fume += (want >= 0.5 ? want - fume : -fume) * (1 - Math.exp(-step * (want > fume ? 1.8 : 0.3))); } // the steam builds quickly and lingers
    draw();
  }
  update(0);
  frames = 0;
  return {
    update, mesh, jet, count,
    /** Where every shape is now: [x, y, z, size] (a test reads it): a strand's middle and length, a puff's middle and size. */
    pose: () => posed.slice(0, count).map((p) => p.slice()),
    state: () => ({ frames, time, fume }),
    dispose() { group.remove(jet); group.remove(mesh); strand.dispose(); puff.dispose(); jetMat.dispose(); steamMat.dispose(); jet.dispose(); mesh.dispose(); },
  };
}
