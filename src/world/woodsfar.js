// THE WOODS: THE FAR VIEW (a beauty pass). Past the Woods' own low horizon hills stand three soft ridges of the same oak and beech country (rolling wooded hills with pasture on their lower flanks, the kind
// that lie behind any English or Low-Countries wood), each paler and bluer than the one in front and every one faded into the sky's own horizon colour at its foot. Their colours are painted as a RATIO of that
// horizon colour and the material takes the scene's fog colour each frame (the fog and the sky's horizon are one value, render/sky.js), so the ridges melt into the sky by day, at dusk and in weather alike.
// Each side wears its neighbour's tint, as the band does (heather north for the Moor, reed green west, deep green south, garden green east). The lake side (north-west, where the island and its tree stand) and the
// cottage side (east) are kept low, so the island and the rooftops keep their sky. Look only: ONE merged non-casting mesh, no collider, no light, no texture, no words; every ridge lies more than 45 m beyond
// the 100 x 140 m walk (the grown strip too), so none sits on a path, a job spot or a story point. Seeded by hash01 only (no random draw, no clock). It never moves, so reduced motion holds the same frame.
// LOW keeps the middle ridge, LITE (bare, rung 7 or more) none of it. Called from the Woods' build (this file is part of its lazy chunk).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {{ name?: string, rung?: number, bare?: boolean, shadows?: boolean } | string | null | undefined} Tier */

/** The sky's horizon colour on a clear day (the ratio's reference); at any other hour the material takes the scene's fog colour instead. */
export const DAY_HAZE = 0xcfdccf;
/** The three ridges, nearest first: ring radius (m) about the walk's centre, crest range above the ground (m), how far toward the haze each is painted, its colour and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 135, lo: 9.5, hi: 13, haze: 0.04, hex: 0x58823f, seed: 41 }),
  Object.freeze({ r: 160, lo: 14, hi: 18, haze: 0.26, hex: 0x6a9577, seed: 43 }),
  Object.freeze({ r: 185, lo: 18.5, hi: 22.5, haze: 0.46, hex: 0x86a3aa, seed: 47 }),
]);
export const SEGS = 96; // 3.75 degrees a step round the ring
export const FOOT = -2; // each ridge's foot sits this far below the ground (the band and the ground hide it)
export const CENTRE = Object.freeze({ x: 0, z: 20 }); // the middle of the walk (north strip and south strip together)
const TAU = Math.PI * 2;
const SUN = Object.freeze({ x: -36, z: -24 }); // the walk's sun (render/rig.js): ridges toward it catch a warmer rim
/** The tint each side lends (the horizon band's own sideTints), as an angle from north (0, -z) going east, and its colour. */
const SIDES = Object.freeze([[0, 0x9a8a9c], [90, 0x7e9a6e], [180, 0x4f7a48], [270, 0x8fa070]].map(([deg, hex]) => Object.freeze({ a: /** @type {number} */ (deg) * Math.PI / 180, hex: /** @type {number} */ (hex) })));

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): the middle ridge; else 'high'. The Woods passes its water.quality: a name or a tier. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  const t = typeof tier === 'string' ? { name: tier } : tier;
  if (t.bare || t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 7) return 'lite';
  return t.name === 'low' || t.shadows === false || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all three on high, the middle one on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i === 1) : [...RIDGES]);

/** A ridge's ring point at an angle (0 = north, -z; going east): x east, z south. */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: CENTRE.x + Math.sin(a) * h.r, z: CENTRE.z - Math.cos(a) * h.r });

const wrapDiff = (/** @type {number} */ a, /** @type {number} */ b) => { const d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };
const smooth = (/** @type {number} */ e0, /** @type {number} */ e1, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** 0..1: how much of the ridge's height each direction keeps. The lake side (north-west, about 315 degrees: the island and its tree) keeps 0.3; the cottage side (east, about 100 degrees) 0.5. */
export function keepAt(/** @type {number} */ a) {
  const lake = 1 - 0.7 * (1 - smooth(0.35, 1.05, wrapDiff(a, 315 * Math.PI / 180)));
  const cottages = 1 - 0.5 * (1 - smooth(0.3, 0.85, wrapDiff(a, 100 * Math.PI / 180)));
  return Math.min(lake, cottages);
}

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell, a rounder one and a quick one, so the line rolls and never repeats; softly low toward the lake and the cottages. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.58 * Math.sin(a * 2 + p1) + 0.3 * Math.sin(a * 5 + p2) + 0.12 * Math.sin(a * 9 + p3)); // soft: no quick spikes
  const full = h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w));
  return full * keepAt(a);
}

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color(), _tint = new THREE.Color(), _wood = new THREE.Color(), _pasture = new THREE.Color();

/** The ridges as one geometry (vertex colours as a RATIO of the sky's horizon colour: 1 is the horizon itself): per ring a crest row and a foot row just under the ground, and the colour fades from the wood on the crest to the haze at the foot (the foot is the horizon colour, so no edge shows). */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  _haze.setHex(DAY_HAZE);
  _warm.setHex(0xfff0d8);
  _pasture.setHex(0xa9b86c);
  _wood.setHex(0x4e7448);
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  /** Paints one colour as its ratio of the horizon colour, into the colour list. */
  const paint = (/** @type {THREE.Color} */ c) => col.push(c.r / _haze.r, c.g / _haze.g, c.b / _haze.b);
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      // soft patches of darker and lighter woodland, about three steps wide, blended between neighbours so they never step
      const k = Math.floor(i / 3), f = (i % 3) / 3, n0 = hash01(h.seed, k % (SEGS / 3), 7), n1 = hash01(h.seed, (k + 1) % (SEGS / 3), 7);
      const patch = 0.86 + (n0 + (n1 - n0) * f) * 0.26;
      // the side's own tint (the neighbour's colour), a share of each side in step with how near the angle is to it
      let wsum = 0; _tint.setRGB(0, 0, 0);
      for (const s of SIDES) { const wt = Math.max(0, Math.cos(wrapDiff(a, s.a))) ** 2 + 0.03; _a.setHex(s.hex); _tint.r += _a.r * wt; _tint.g += _a.g * wt; _tint.b += _a.b * wt; wsum += wt; }
      _tint.multiplyScalar(1 / wsum);
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z)));
      _a.setHex(h.hex).lerp(_tint, 0.22).multiplyScalar(patch); // the wood
      const open = hash01(h.seed, k % (SEGS / 3), 9) > 0.45 ? 0.5 + 0.5 * Math.sin(f * Math.PI) : 0.12; // pasture shows in some patches, soft at both ends
      _a.lerp(_pasture, 0.3 * open);
      _c.copy(_a).lerp(_wood, 0.15).lerp(_haze, h.haze).lerp(_warm, sunward * 0.16); // the crest: woods and pasture, the haze, then the low sun's rim
      pos.push(x, crest, z, x, FOOT, z);
      paint(_c); paint(_haze);
    }
    for (let i = 0; i < SEGS; i++) {
      const c = first + i * 2, n = c + 2;
      idx.push(c, n, c + 1, n, n + 1, c + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** @param {THREE.Mesh | null} mesh */
const trianglesOf = (mesh) => (mesh ? (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3 : 0);

/** Adds the far view to the Woods' scene (one merged mesh) and returns a small handle. Built under local uuids, so the build's pinned Math.random draw count is unchanged. */
export function addWoodsFar(/** @type {THREE.Scene} */ scene, /** @type {{ quality?: Tier, reducedMotion?: boolean }} */ opts = {}) {
  const level = farLevel(opts.quality);
  const state = { level, ridges: 0, triangles: 0, still: !!opts.reducedMotion };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  if (level !== 'lite') {
    const ridges = ridgesFor(level);
    mesh = withLocalUuids('woods-far-uuids', () => {
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(ridgeGeometry(ridges), mat);
      m.name = 'woods:far-ridges';
      m.frustumCulled = false; // a ring round the whole walk
      m.castShadow = false; m.receiveShadow = false;
      m.renderOrder = -2; // behind everything, with the sky
      Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
      // the ridges' colours are ratios of the horizon colour: whatever the sky is now (dusk, rain), the ridges are that, shaded
      m.onBeforeRender = (_r, sc) => { if (sc.fog) mat.color.copy(sc.fog.color); else mat.color.setHex(DAY_HAZE); };
      return m;
    });
    scene.add(/** @type {THREE.Mesh} */ (mesh));
    state.ridges = ridges.length;
    state.triangles = trianglesOf(mesh);
  }
  return {
    ...state,
    mesh,
    dispose() { if (!mesh) return; scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; },
  };
}
