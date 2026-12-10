// THE LEGS' GIVE ON A LANDING (cat landing round 1, 2026-12-07; docs/superpowers/specs/2026-12-07-cat-jump-design.md).
// A cat landing from a drop takes the load in its legs: the elbows bend back, the wrists give, the knees come forward
// and the hocks sink, so the shoulders and hips come down while the paws stay planted. Until now the landing lowered
// the torso over four straight legs (their tops sank into it). Here a planted leg bends instead: its limb is blended
// from standing toward a GIVE shape (the same tube, the joints flexed, the paw GIVE.lift higher in the leg's own frame)
// by `g`, 0 .. 1, while the caller lowers the hip by the same lift (cat/jumppose.js landGive), so the paw stays where
// it was. A walking leg's stride bend (stride.js) blends on top, so the absorb overlays the walk.
//
// LOOK ONLY, lazy (loaded with the jump's poses). No triangles: the limb's own vertices are rewritten, ~110 points a
// leg, and only while a landing gives (a few frames). stride.js rewrites the plain stride on the next frame after it.
// Allocates nothing after a shape's first bake.
import * as THREE from 'three';
import { LEG_SHAPE, LIMB_SEG, FOLD_BEND, tubeArrays, placePaw } from './limbs.js';
import { LEGS, PAW_Y } from './torso.js';

// The shapes on the reference leg (LEGS.LEN), [y, z] leg-local (-y down, -z forward), as LEG_SHAPE's points: the
// front's elbow back and its wrist forward of the paw, the hind's knee forward and its hock back and low. Each ends
// `lift` (m) higher than the standing leg (stretched with the leg, as the standing limb is); `paw` is the paw's move
// forward or back (z). `seat`: below this share of the limb's length the normals stay the standing leg's (the top,
// inside the torso, keeps its seam).
export const GIVE = Object.freeze({
  lift: 0.08,
  front: Object.freeze({ points: Object.freeze([[-0.045, 0.06], [-0.105, 0.085], [-0.175, 0.05], [-0.24, -0.005], [-0.255, -0.035]]), paw: -0.018 }),
  hind: Object.freeze({ points: Object.freeze([[-0.02, 0.02], [-0.09, -0.06], [-0.165, 0.045], [-0.205, 0.075], [-0.255, 0.035]]), paw: 0.015 }),
  seat: 0.15,
});

const cache = new Map();
// A leg's give: its arrays and its paw's move, by (hind, the limb's sides, its length). The limb's length is read off
// its standing paw (limbs.js attachFolds), its sides off its vertex count (tubeArrays: (rings + 2) sides + 1).
/** @param {import("three").Object3D} leg @param {boolean} hind */
function baked(leg, hind) {
  const st = leg.userData.folds.stand;
  const len = Math.round((PAW_Y - st.paw.y + LEGS.LEN) * 1e4) / 1e4, sides = (st.pos.length / 3 - 1) / (LIMB_SEG.full.rings + 2);
  const key = `${+hind}|${sides}|${len}`;
  let out = cache.get(key);
  if (out) return out;
  const k = len / LEGS.LEN, G = GIVE[hind ? 'hind' : 'front'];
  const { pos, nor, t } = tubeArrays(G.points.map(([y, z]) => [0, y * k, z]), LEG_SHAPE[hind ? 'hind' : 'front'].radii, { sides, rings: LIMB_SEG.full.rings }, FOLD_BEND);
  for (let i = 0; i < t.length; i++) if (t[i] < GIVE.seat) nor.set(st.nor.subarray(i * 3, i * 3 + 3), i * 3);
  const P = LEG_SHAPE[hind ? 'hind' : 'front'].points, end = P[P.length - 1][1], gEnd = G.points[G.points.length - 1][0];
  out = Object.freeze({ pos, nor, paw: new THREE.Vector3(0, (gEnd - end) * k, G.paw), lift: GIVE.lift * k });
  cache.set(key, out);
  return out;
}

/** How far (m, leg-local) this leg's paw rises at full give. @param {THREE.Object3D} leg @param {boolean} hind */
export const giveLift = (leg, hind) => baked(leg, hind).lift;

// Write the leg's limb: standing, plus its stride bend `w` (stride.js's swing shape), plus its give `g`. The paw (and
// anything hung after it) moves with both. stride.js's cache is cleared (w NaN), so its next frame writes afresh.
const _move = new THREE.Vector3();
/** @param {THREE.Object3D} leg @param {boolean} hind @param {number} g @param {number} w */
export function giveLeg(leg, hind, g, w) {
  const ud = leg.userData, s = ud.stride, st = ud.folds.stand, gv = baked(leg, hind);
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, a = st.pos, b = s.pos, c = gv.pos, na = st.nor, nb = s.nor, nc = gv.nor;
  for (let i = 0; i < P.length; i++) P[i] = a[i] + (b[i] - a[i]) * w + (c[i] - a[i]) * g;
  for (let i = 0; i < N.length; i += 3) {
    const x = na[i] + (nb[i] - na[i]) * w + (nc[i] - na[i]) * g, y = na[i + 1] + (nb[i + 1] - na[i + 1]) * w + (nc[i + 1] - na[i + 1]) * g;
    const z = na[i + 2] + (nb[i + 2] - na[i + 2]) * w + (nc[i + 2] - na[i + 2]) * g, L = Math.sqrt(x * x + y * y + z * z) || 1;
    N[i] = x / L; N[i + 1] = y / L; N[i + 2] = z / L;
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  if (geo.boundingBox) geo.computeBoundingBox(); // the blend's own (the box is the leg's, reused: no allocation)
  placePaw(leg, _move.subVectors(s.paw, st.paw).multiplyScalar(w).addScaledVector(gv.paw, g), s.pawRotX * w, false);
  s.w = NaN;
}
