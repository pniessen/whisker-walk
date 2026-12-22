// THE GREAT WALL: THE COURT POND (a beauty pass, water and weather). Before, the pond was a flat disc set into a court that slopes with the ridge (a tenth of a metre a metre), so its
// eastern half sank under the paving, the western half stood proud like a slab, and a ring of loose boxes lay round it. Now it is a LEVEL garden pond, as a hillside court in a Chinese
// garden has one: a low retaining wall of coursed fieldstone, each stone a little swollen in the face, that is flush with the paving on the uphill (east) side and a knee-high
// raised rim on the downhill (west) side, a lighter coping of slabs on top, water that darkens under the wall's lip, a damp stain on the paving that fades into dry stone, and a green
// shadow of damp at the wall's foot. All of it is drawn into the court's own merged meshes (no new draw call), one colour a vertex, from hash01 of the stone's own place (no random draw).
// The pond stays inside the plan's own collider (r 2.1 plus the cat's body: nothing here reaches past r 2.34), and nothing is added to the walk.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';

/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */
const TAU = Math.PI * 2;
/** The pond's numbers: the water's radius, the wall's outer radius (inside the plan's collider with the cat's body), the coping's lift over the water. */
export const POND = Object.freeze({ water: 1.95, wall: P.POND_WALL, coping: 0.07, slab: 22, block: 40, course: 0.2 });
/** The court's paving height at x (greatwallparts.js court()): the shoulder plus 4 cm, sloping with the ridge. */
export const courtY = P.courtY;
/** The pond's one level: just over the paving at the uphill rim, so the water is whole and the rim is flush there. */
export const pondLevel = P.pondLevel;

const COLOURS = { stone: 0xb7a88b, rock: 0x8a8576, dark: 0x8d8068, light: 0xcfc2a4, moss: 0x5f7048, water: 0x7fb3b0, sky: 0xcfe3e4 };
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const UP = [0, 1, 0];

/** A flat-shaded triangle soup with a colour a vertex: `tri(a, b, c, ca, cb, cc)` takes [x, y, z] corners and THREE.Colors. */
function soup() {
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), rgb = /** @type {number[]} */ ([]);
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  return {
    tri(/** @type {number[]} */ want, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb = ca, /** @type {THREE.Color} */ cc = ca) {
      ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); ac.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const n = ab.cross(ac).normalize();
      if (n.x * want[0] + n.y * want[1] + n.z * want[2] < 0) { n.negate(); [b, c, cb, cc] = [c, b, cc, cb]; } // wound to face `want`, whatever order the corners came in
      pos.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) nor.push(n.x, n.y, n.z);
      rgb.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    },
    /** The soup as a geometry with every attribute the kit's merge wants. */
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      return g;
    },
  };
}

/** Where the wall's outer face stands at angle `a`: the wall radius with a stone's own little give. */
const outerAt = (/** @type {number} */ k, /** @type {number} */ m) => POND.wall - 0.03 * hash01(k, m, 11);

/** The pond's pieces as geometries, one per kit bucket: stone (wall and coping), water, damp (the wet paving). Plain numbers in, geometry out. */
export function pondGeometry() {
  const C = P.COURT.pond, L = pondLevel(), top = L + POND.coping;
  const stone = soup(), water = soup(), damp = soup();
  const at = (/** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ y) => [C.x + Math.cos(a) * r, y, C.z + Math.sin(a) * r];
  const groundAt = (/** @type {number} */ r, /** @type {number} */ a) => courtY(C.x + Math.cos(a) * r);
  const body = [COLOURS.stone, COLOURS.rock, COLOURS.dark, COLOURS.stone].map(col);

  // the wall: horizontal courses of blocks (their joints staggered, the lowest running into the ground); each face a four-sided pillow so every stone catches the light on its own
  const N = POND.block, nCourses = Math.ceil((L - courtY(C.x - POND.wall) + 0.14) / POND.course);
  for (let k = 0; k < nCourses; k++) {
    const yTop = L - k * POND.course, yBot = yTop - POND.course;
    for (let m = 0; m < N; m++) {
      const j = (/** @type {number} */ q) => ((q + 0.5 * (k % 2) + 0.18 * (hash01(q % N, k, 12) - 0.5)) / N) * TAU;
      const a0 = j(m), a1 = j(m + 1), am = (a0 + a1) / 2, g = groundAt(POND.wall, am);
      const rad = [Math.cos(am), 0, Math.sin(am)];
      if (yTop < g + 0.02) continue; // this course is under the paving here
      const bottom = yTop - POND.course < g + 0.02 + POND.course * 0.2 ? Math.min(yBot, g - 0.12) : yBot; // the lowest stone runs into the ground: nothing hovers
      const r0 = outerAt(k, m), r1 = outerAt(k, (m + 1) % N), tone = body[Math.floor(hash01(m, k, 13) * body.length)].clone().offsetHSL(0, 0, (hash01(k, m, 14) - 0.5) * 0.07);
      const lowTone = tone.clone().multiplyScalar(0.78), mossy = tone.clone().lerp(col(COLOURS.moss), 0.38);
      const foot = bottom < g + 0.05 ? mossy : lowTone; // the stone that meets the paving is damp and green at its foot
      const p00 = at(r0, a0, yTop), p01 = at(r1, a1, yTop), p10 = at(r0, a0, bottom), p11 = at(r1, a1, bottom);
      const mid = at((r0 + r1) / 2 + 0.022, am, (yTop + bottom) / 2);
      stone.tri(rad, p00, mid, p01, tone); // a four-faced pillow: top, right, bottom, left
      stone.tri(rad, p01, mid, p11, tone.clone().multiplyScalar(0.93), tone, foot);
      stone.tri(rad, p11, mid, p10, foot, tone, foot);
      stone.tri(rad, p10, mid, p00, tone.clone().multiplyScalar(0.93), tone, tone);
    }
  }

  // the coping: slabs of lighter stone on the wall's top, overhanging a hair, each a low box with a lifted middle
  const S = POND.slab, cop = col(COLOURS.light);
  for (let m = 0; m < S; m++) {
    const a0 = ((m + 0.12 * (hash01(m, 1, 15) - 0.5)) / S) * TAU, a1 = ((m + 1 + 0.12 * (hash01(m + 1, 1, 15) - 0.5)) / S) * TAU - 0.012, am = (a0 + a1) / 2;
    const ri = POND.water - 0.04, ro = POND.wall + 0.05 + 0.02 * hash01(m, 2, 16), t = cop.clone().offsetHSL(0, 0, (hash01(m, 3, 17) - 0.5) * 0.08), side = t.clone().multiplyScalar(0.84), lift = 0.012 + 0.012 * hash01(m, 4, 18);
    const a = at(ri, a0, top), b = at(ri, a1, top), c = at(ro, a1, top), d = at(ro, a0, top), mid = at((ri + ro) / 2, am, top + lift);
    const rad = [Math.cos(am), 0, Math.sin(am)], inn = rad.map((v) => -v), endA = [Math.sin(a0), 0, -Math.cos(a0)], endB = [-Math.sin(a1), 0, Math.cos(a1)];
    stone.tri(UP, a, mid, b, t); stone.tri(UP, b, mid, c, t); stone.tri(UP, c, mid, d, t); stone.tri(UP, d, mid, a, t); // the top: four facets round a lifted middle
    const lo = top - POND.coping - 0.01;
    stone.tri(rad, d, c, at(ro, a1, lo), t, t, side); stone.tri(rad, d, at(ro, a1, lo), at(ro, a0, lo), t, side, side); // the outer face
    stone.tri(inn, b, a, at(ri, a0, lo), t, t, side); stone.tri(inn, b, at(ri, a0, lo), at(ri, a1, lo), t, side, side); // the inner face, over the water
    stone.tri(endA, a, d, at(ro, a0, lo), t, t, side); stone.tri(endA, a, at(ro, a0, lo), at(ri, a0, lo), t, side, side); // the ends (a joint is never a hole)
    stone.tri(endB, c, b, at(ri, a1, lo), t, t, side); stone.tri(endB, c, at(ri, a1, lo), at(ro, a1, lo), t, side, side);
  }

  // the water: level, dark under the coping's lip, lifting to the sky's pale at the middle (opaque, as all the game's water)
  const w = col(COLOURS.water), deep = w.clone().multiplyScalar(0.55), mid = w.clone().multiplyScalar(0.92), sky = w.clone().lerp(col(COLOURS.sky), 0.45);
  const WS = 32, rings = /** @type {[number, THREE.Color][]} */ ([[POND.water, deep], [POND.water * 0.82, mid], [0, sky]]);
  for (let s = 0; s < WS; s++) {
    const a0 = (s / WS) * TAU, a1 = ((s + 1) / WS) * TAU;
    for (let i = 0; i < rings.length - 1; i++) {
      const [r0, c0] = rings[i], [r1, c1] = rings[i + 1];
      const p0 = at(r0, a0, L), p1 = at(r0, a1, L), q0 = at(r1, a0, L), q1 = at(r1, a1, L);
      if (r1 === 0) water.tri(UP, p0, p1, q0, c0, c0, c1);
      else { water.tri(UP, p0, p1, q0, c0, c0, c1); water.tri(UP, p1, q1, q0, c0, c1, c1); }
    }
  }

  // the damp: the paving round the wall is darker where the splash and the wall's cool shade reach, and grades out to dry stone (an uneven edge, no line)
  const dry = col(COLOURS.light), wet = dry.clone().multiplyScalar(0.58).lerp(col(0x6f8a86), 0.2), half = dry.clone().lerp(wet, 0.5);
  const DS = 40;
  for (let s = 0; s < DS; s++) {
    const a0 = (s / DS) * TAU, a1 = ((s + 1) / DS) * TAU, reach = (/** @type {number} */ a) => 0.85 + 0.7 * hash01(Math.round((a / TAU) * DS) % DS, 5, 19);
    const ring = (/** @type {number} */ f, /** @type {number} */ a) => at(POND.wall - 0.02 + f * reach(a), a, groundAt(POND.wall + f * reach(a), a) + 0.012);
    damp.tri(UP, ring(0, a0), ring(0, a1), ring(0.45, a0), wet, wet, half); damp.tri(UP, ring(0, a1), ring(0.45, a1), ring(0.45, a0), wet, half, half);
    damp.tri(UP, ring(0.45, a0), ring(0.45, a1), ring(1, a0), half, half, dry); damp.tri(UP, ring(0.45, a1), ring(1, a1), ring(1, a0), half, dry, dry);
  }
  return { stone: stone.geometry(), water: water.geometry(), damp: damp.geometry() };
}

/** Draws the pond into the court's kit buckets (stone, the old water mesh, and the court's own paving), in place of the flat disc and the ring of boxes. */
export function pond(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const g = pondGeometry();
  kit.put('stone', M.paint, g.stone);
  kit.put('water', M.paint, g.water, { noCast: true });
  kit.put('court', M.paint, g.damp, { noCast: true });
}
