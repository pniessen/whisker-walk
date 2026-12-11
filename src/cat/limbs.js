/** @import { Fold, FoldSeam, FoldShape, FoldSpec } from '../types/catparts.js' */ import * as THREE from 'three';
import { LEGS, TORSO, PAW_HALF, PAW_Y, REF_RIG, seamNormals, keepFacing } from './torso.js';

// The smooth limb (body refinement, docs/superpowers/specs/2026-11-01-body-refinement-design.md):
// each leg is ONE tube along a smooth curve, from a shoulder (front) or a
// thigh (hind) tapering to a slim ankle over the paw. No seams at the joints,
// no thigh sphere, no cankles. The shapes are the approved sketch's
// (2026-11-01-body-refinement-sketch.html), with the ankles brought over the
// paw and the top points lowered so the dome stays inside the body.
//
// A limb's vertex order is fixed and regular, because the folds (Task 5)
// write baked shapes into this same geometry: tube vertex `ring * sides + j`
// for ring 0 (top) .. rings (bottom), then the dome ring, then the dome's apex.
// userData.t is each vertex's curve parameter (0 top .. 1 bottom; the dome 0).

// Leg-local control points (hip pivot at 0, -y down, -z forward) for a limb
// of length LEGS.LEN, and the tube radius at each.
export const LEG_SHAPE = Object.freeze({
  // shoulder blade -> elbow (a little back) -> slim wrist -> over the paw.
  // The shoulder's top sits low and back (y -0.045, z +0.06), inside the
  // chest: higher, it stood proud of the chest's front edge whenever the torso
  // pitched (the sit, backUp, flinch).
  front: Object.freeze({
    points: Object.freeze([[0, -0.045, 0.06], [0, -0.11, 0], [0, -0.195, -0.015], [0, -0.30, -0.01], [0, -0.335, -0.02]]),
    radii: Object.freeze([0.085, 0.062, 0.046, 0.038, 0.036]),
  }),
  // thigh -> knee forward -> hock back -> slim ankle -> over the paw. The
  // thigh's top sits 2 cm under the hip, so it stays inside Digit's narrow
  // torso when it turns side-on (cross).
  hind: Object.freeze({
    points: Object.freeze([[0, -0.02, 0.02], [0, -0.11, -0.02], [0, -0.21, 0.05], [0, -0.27, 0.062], [0, -0.335, 0.02]]),
    radii: Object.freeze([0.10, 0.092, 0.062, 0.043, 0.036]),
  }),
});

// R5: a tube of sides x rings costs 2·sides·rings triangles, its dome 3·sides:
// full 210, simple 168. Same rings, so the same shape.
export const LIMB_SEG = Object.freeze({
  full: Object.freeze({ sides: 10, rings: 9 }),
  simple: Object.freeze({ sides: 8, rings: 9 }),
});

// R7: the top LEG_BLEND of the curve blends from the torso's painted colour
// into the leg colour.
export const LEG_BLEND = 0.18;

// The dome's one ring, this far round from the tube's top ring toward its apex.
const DOME_RING = Math.PI / 4;

const smooth = (/** @type {number} */ k) => k * k * (3 - 2 * k);

// The radius at curve parameter t: each control point's radius, eased between
// neighbours with a smoothstep (so the taper has no kinks).
function radiusAt(/** @type {readonly number[]} */ radii, /** @type {number} */ t) {
  const f = t * (radii.length - 1);
  const i = Math.min(radii.length - 2, Math.floor(f));
  return radii[i] + (radii[i + 1] - radii[i]) * smooth(f - i);
}
// Its slope, dr/dt.
function radiusSlope(/** @type {readonly number[]} */ radii, /** @type {number} */ t) {
  const f = t * (radii.length - 1);
  const i = Math.min(radii.length - 2, Math.floor(f));
  const k = f - i;
  return (radii[i + 1] - radii[i]) * 6 * k * (1 - k) * (radii.length - 1);
}

// A tube along a Catmull-Rom curve through `points`, radius eased between
// `radii`, on rotation-minimising frames (no twist), welded around (no seam
// vertices), a 2-ring dome closing the top and the bottom left open (it ends
// inside the paw). Indexed; userData { t, sides, rings }. `bend` (the
// folds') presses the inside of a tight bend in (tubeArrays).
/** @param {readonly (readonly number[])[]} points @param {readonly number[]} radii @param {{ sides: number, rings: number }} seg */ export function tubeGeometry(points, radii, seg, bend = 0) {
  const { pos, nor, t, idx } = tubeArrays(points, radii, seg, bend);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  geo.userData.t = t;
  geo.userData.sides = seg.sides;
  geo.userData.rings = seg.rings;
  return geo;
}

// The tube's arrays alone (no three.js object, so no uuid is drawn): the
// folds below bake their shapes with the very same function, so a fold's
// vertex order and its analytic normals are the standing limb's.
/** @param {readonly (readonly number[])[]} points @param {readonly number[]} radii @param {{ sides: number, rings: number }} seg */ export function tubeArrays(points, radii, { sides, rings }, bend = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const centres = /** @type {THREE.Vector3[]} */ ([]), tangents = /** @type {THREE.Vector3[]} */ ([]), normals = [];
  for (let i = 0; i <= rings; i++) {
    centres.push(curve.getPointAt(i / rings));
    tangents.push(curve.getTangentAt(i / rings).normalize());
  }
  // First normal: the leg's sideways axis (+x) made perpendicular to the
  // tangent; then the double-reflection rotation-minimising frame down the curve.
  const n0 = new THREE.Vector3(1, 0, 0).addScaledVector(tangents[0], -tangents[0].x);
  if (n0.lengthSq() < 1e-12) n0.set(0, 0, 1).addScaledVector(tangents[0], -tangents[0].z);
  normals.push(n0.normalize());
  for (let i = 0; i < rings; i++) {
    const v1 = centres[i + 1].clone().sub(centres[i]);
    const c1 = v1.dot(v1);
    const rL = normals[i].clone().addScaledVector(v1, (-2 / c1) * v1.dot(normals[i]));
    const tL = tangents[i].clone().addScaledVector(v1, (-2 / c1) * v1.dot(tangents[i]));
    const v2 = tangents[i + 1].clone().sub(tL);
    const c2 = v2.dot(v2);
    if (c2 > 1e-12) rL.addScaledVector(v2, (-2 / c2) * v2.dot(rL));
    normals.push(rL.addScaledVector(tangents[i + 1], -rL.dot(tangents[i + 1])).normalize());
  }

  // Normals are the surface's own (the ring's outward direction, tipped back
  // along the curve by the taper's slope), not averaged from faces: where the
  // hind knee bends tighter than the thigh is thick, a few faces behind the
  // knee fold over, and face-averaged normals would shade that as a dark pit.
  const count = (rings + 1) * sides + sides + 1;
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const t = new Float32Array(count);
  const b = new THREE.Vector3(), d = new THREE.Vector3();
  /** @param {number} k @param {number} x @param {number} y @param {number} z */ const put = (k, x, y, z) => { pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; };
  const putN = (/** @type {number} */ k, /** @type {THREE.Vector3} */ v) => { nor[k * 3] = v.x; nor[k * 3 + 1] = v.y; nor[k * 3 + 2] = v.z; };
  // A ring of `sides` vertices about c, radius r, in the plane (n, bi); each
  // normal its radial direction tipped by `slope` along -tan.
  // `inward` / `reach` (a fold's tight bend, see `bend` below): on the inside
  // of the bend, toward `inward`, the ring reaches no further than `reach`.
  /** @param {number} k0 @param {THREE.Vector3} c @param {THREE.Vector3} n @param {THREE.Vector3} bi @param {number} r @param {THREE.Vector3} tan @param {number} slope */ const ring = (k0, c, n, bi, r, tan, slope, lift = 0, inward = /** @type {THREE.Vector3 | null} */ (null), reach = Infinity) => {
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      d.set(ca * n.x + sa * bi.x, ca * n.y + sa * bi.y, ca * n.z + sa * bi.z);
      const k = inward ? d.dot(inward) : 0;
      const rj = k > 0 ? Math.min(r, reach / k) : r;
      put(k0 + j, c.x + rj * d.x, c.y + rj * d.y, c.z + rj * d.z);
      putN(k0 + j, d.multiplyScalar(Math.cos(lift)).addScaledVector(tan, -slope).normalize());
    }
  };
  const length = curve.getLength();
  // `bend` (the folds only; the standing limb passes 0 and is unchanged): where
  // the curve turns tighter than the tube is thick, the inside of each ring is
  // held to `bend` x the curve's radius of curvature between it and each
  // neighbouring ring (their spacing over the angle between their tangents),
  // so the inside of a folded knee is pressed in rather than folding over itself.
  const inward = new THREE.Vector3();
  const bandRho = (/** @type {number} */ i) => {
    const turn = Math.acos(Math.min(1, Math.max(-1, tangents[i].dot(tangents[i + 1]))));
    return turn > 1e-6 ? centres[i].distanceTo(centres[i + 1]) / turn : Infinity;
  };
  for (let i = 0; i <= rings; i++) {
    b.crossVectors(tangents[i], normals[i]);
    let reach = Infinity;
    if (bend) {
      const a = tangents[Math.max(0, i - 1)], z = tangents[Math.min(rings, i + 1)];
      reach = bend * Math.min(i > 0 ? bandRho(i - 1) : Infinity, i < rings ? bandRho(i) : Infinity);
      inward.subVectors(z, a).addScaledVector(tangents[i], -inward.dot(tangents[i]));
      if (inward.lengthSq() < 1e-12) reach = Infinity; else inward.normalize();
    }
    ring(i * sides, centres[i], normals[i], b, radiusAt(radii, i / rings), tangents[i], radiusSlope(radii, i / rings) / length, 0, reach < Infinity ? inward : null, reach);
    t.fill(i / rings, i * sides, (i + 1) * sides);
  }
  // The dome: a sphere cap of the top ring's radius about the top centre,
  // reaching back up the curve (dome t stays 0).
  const r0 = radiusAt(radii, 0);
  b.crossVectors(tangents[0], normals[0]);
  const domeC = centres[0].clone().addScaledVector(tangents[0], -r0 * Math.sin(DOME_RING));
  const dome = (rings + 1) * sides;
  ring(dome, domeC, normals[0], b, r0 * Math.cos(DOME_RING), tangents[0], Math.sin(DOME_RING), DOME_RING);
  const apex = dome + sides;
  const top = centres[0].clone().addScaledVector(tangents[0], -r0);
  put(apex, top.x, top.y, top.z);
  putN(apex, tangents[0].clone().negate());

  const idx = [];
  const band = (/** @type {number} */ up, /** @type {number} */ down) => {
    for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides;
      idx.push(up + j, up + j1, down + j, up + j1, down + j1, down + j);
    }
  };
  for (let i = 0; i < rings; i++) band(i * sides, (i + 1) * sides);
  band(dome, 0);
  for (let j = 0; j < sides; j++) idx.push(apex, dome + (j + 1) % sides, dome + j);
  return { pos, nor, t, idx };
}

// The standing limb for a leg of length `len`: the points below the hip
// stretch in y by len / LEGS.LEN (the top point and the radii stay).
export function limbGeometry(/** @type {number} */ len, /** @type {boolean} */ hind, simple = false) {
  const { points, radii } = LEG_SHAPE[hind ? 'hind' : 'front'];
  const k = len / LEGS.LEN;
  const pts = points.map(([x, y, z]) => [x, y < 0 ? y * k : y, z]);
  return tubeGeometry(pts, radii, LIMB_SEG[simple ? 'simple' : 'full']);
}

// ---------------------------------------------------------------------------
// THE FOLDS (body refinement Task 5, R1-R3). A leg folds at its joints by
// having a baked fold shape written into its limb's one geometry, never by
// squashing the leg group: sitting tucks the hind legs under the haunch with
// the foot flat in front, a nap (and being pinned) folds all four under the
// body with the forearms forward (the nap as a loaf, FOLDS.loaf), a stalk bends them low, a roll
// balls them up.
//
// R2: each fold is given in the GROUND frame on the reference rig, as
// [g, z]: height above the ground and z from the hip (-z forward), its top
// point at REF_RIG.HIP_Y - drop (the pose's own body drop), so the top stays
// inside the lowered torso while the hip pivot stays put, and a long-legged
// Digit folds to the same visible shape as a tabby. A fold marked `crouch`
// lowers the body by legLift with it (animator.js fitLongLegs), so its points
// go leg-local by y = g - hipY; one that is not (the ball) leaves the body at
// standing height, so its points ride with the hip: y = g - REF_RIG.HIP_Y.
// `paw` is the foot's centre [g, z] and `pawRotX` its tip. Every control point
// keeps g >= its radius + 0.002, so the tube stays out of the ground.
// `flat` (default 1, round): the upper leg's width across the body (leg-local
// x) at its top, as a share of its radius, easing back to round by the knee
// or elbow (the second control point): see the crouch below.
/** @param {number[][]} points @param {number[]} radii @param {number[]} paw */ const fold = (points, radii, paw, pawRotX = 0, flat = 1) => Object.freeze({
  points: Object.freeze(points.map((p) => Object.freeze(p))), radii: Object.freeze(radii), paw: Object.freeze(paw), pawRotX, flat,
});
export const FOLDS = Object.freeze({
  stand: Object.freeze({ crouch: false }),
  // Hind only: the haunch tucked under the rump, the knee forward, the foot
  // flat in front under the belly. polish-sit (2026-11-02): the sit's torso
  // now pitches nose-UP (torso.js SIT), lowered 4.5 cm more (drop 0.065), its
  // rump resting on the ground. The old thigh (top 0.28 at z -0.05, r 0.10)
  // then stood out of the lowered rump as a round lump on the back, seen from
  // the side. The top comes down to the lowered hip (0.235) and 13 cm forward
  // (z -0.18), slimmer (0.08), where the rump is deep and wide: the thigh is
  // inside the haunch, which the torso's own shape draws (still, its worst
  // vertex is 8.3-8.5 cm under the back on every build, Digit's too, its hips
  // brought in by animator.js; folds.test.js).
  // Three points with one gentle bend at the knee (0.13, -0.24), so no face
  // folds over; the heel (0.045, -0.22) ends inside the paw, which sits 25 cm
  // ahead of the hip, its front peeking out under the belly behind the forelegs.
  // Cat realism B11 (2026-11-16): the haunch. The thigh hidden inside the rump
  // left the sitting cat a tube standing on end. It is now a full thigh
  // (0.11) lying low against the flank, its top at 0.17 and 3 cm further
  // forward, running forward and down to the knee and on to a foot 8 cm
  // further forward, beside the forelegs; the animator stands the hips
  // SIT.hindOut further apart, so it shows out of the torso's side, and it
  // wears the coat (paintFold). Its top stays under the hip, so a hind scar
  // over the hip stays clear of it (scarmesh.test.js). `seamReach`: its
  // shading flows into the torso's only close to the surface (the default
  // reach flattened the whole thigh into the flank's shading), so it reads
  // as a rounded mass with a soft crease round it. A cat dressed on its body
  // has the same haunch (2026-11-16): its coat or cape is laid over it
  // (drape.js); until then it kept a slim thigh inside the cloth.
  sit: Object.freeze({
    crouch: true, drop: 0.065, seamReach: 0.025,
    hind: fold([[0.17, -0.15], [0.115, -0.26], [0.045, -0.3]], [0.11, 0.09, 0.036], [0.0415, -0.33], 0, 0.9),
  }),
  // All four under the body: forearms forward (paws peeking out in front),
  // the hind shin back to a hock on the ground and the foot flat forward
  // beside the belly. The limb ends at the hock (inside the foot's heel), so
  // nothing doubles back on itself.
  tuck: Object.freeze({
    crouch: true, drop: 0.10,
    front: fold([[0.20, 0], [0.07, 0.06], [0.04, -0.08]], [0.085, 0.05, 0.036], [0.0415, -0.13]),
    hind: fold([[0.20, 0], [0.085, -0.08], [0.042, 0.035]], [0.10, 0.077, 0.036], [0.0415, 0]),
  }),
  // The loaf (cat realism B11, 2026-11-16; the nap, torso.js NAP): the body
  // rests on the ground and the legs are packed against it. Front: the elbow
  // back on the ground beside the chest, a short forearm forward, the paws
  // just showing under the chin. Hind: a full thigh lying along the flank as
  // a haunch (the animator sets the hips NAP.hindOut further apart), the knee
  // forward and the foot flat under the belly's edge. `lie: 'front'` (round 4,
  // 2026-12-06): a tall boot or sock on a front paw lies back along the
  // forearm, as in the bow; standing up off the paw it read as a blob.
  loaf: Object.freeze({
    crouch: true, drop: 0.12, seamReach: 0.025, lie: 'front',
    front: fold([[0.14, 0.07], [0.06, 0.07], [0.04, -0.06]], [0.07, 0.05, 0.036], [0.0415, -0.11], 0, 0.7),
    hind: fold([[0.15, -0.02], [0.095, -0.15], [0.045, -0.19]], [0.115, 0.085, 0.036], [0.0415, -0.22], 0, 0.9),
  }),
  // The loaf's tuck (cat motion, look only; cat/loaftuck.js, the only user): the
  // fore paws drawn in under the chest, 13 cm back and 1.2 cm up from the
  // loaf's. The top is the loaf's, the elbow goes back and the forearm folds
  // in under it, so nothing slides through the chest or the ground.
  loafTuck: Object.freeze({
    crouch: true, drop: 0.12, seamReach: 0.025, lie: 'front',
    front: fold([[0.14, 0.07], [0.067, 0.105], [0.052, 0.065]], [0.07, 0.05, 0.036], [0.0535, 0.02], 0, 0.7),
  }),
  // Bent low, paws still under the shoulders and hips, ready to go.
  // polish-catlooks Task 6 (2026-11-02): the crouch reads as one low body.
  // The folded upper legs stood out of the flank as separate angular lumps,
  // 4-6 cm on the tabby and 6.5-9 cm on Digit (folds.test.js 'the stalk reads
  // as one body'): the hind thigh's 0.10 top and its dome ran back past the
  // hip into the narrowing rump, the shoulder's 0.085 top and dome forward
  // past the chest, and both stood their full round width out of the side.
  // The means chosen: a narrower upper leg that lies flat against the flank.
  // The tops are slimmer (front 0.085 -> 0.07, hind 0.10 -> 0.08), the
  // shoulder's top sits 3 cm further back and the thigh's 5 cm further
  // forward (its knee 2 cm, so the thigh keeps its slope), where the torso
  // is full, and each upper leg is flattened across the body to 0.6 of its
  // radius at the top, easing back to round just past the elbow or knee (`flat`), as
  // a crouching cat's thigh lies along its side. The top stays at the
  // lowered hip (R2); the knee, the shin and the paw are unchanged.
  // Digit's torso is 0.8 as wide on the same hips: the stalk also brings its
  // folded hips in (animator.js).
  crouch: Object.freeze({
    crouch: true, drop: 0.10,
    front: fold([[0.20, 0.03], [0.14, 0.07], [0.05, -0.005]], [0.07, 0.06, 0.038], [0.0415, -0.015], 0, 0.6),
    hind: fold([[0.20, -0.05], [0.135, -0.09], [0.095, 0.08], [0.04, 0]], [0.08, 0.075, 0.05, 0.036], [0.0415, -0.012], 0, 0.6),
  }),
  // A ball of fur: front paws drawn back under the chest, hind forward under
  // the belly, both tipped toward each other. Each limb's last stretch runs
  // along its tipped foot's own up axis into the heel, so its end lies inside
  // the foot as a standing leg's does.
  ball: Object.freeze({
    crouch: false, drop: 0,
    front: fold([[0.30, 0], [0.25, -0.02], [0.241, -0.069], [0.20, -0.041]], [0.085, 0.055, 0.045, 0.036], [0.18, -0.07], -0.6),
    hind: fold([[0.30, 0], [0.24, -0.05], [0.203, -0.029], [0.1615, -0.0576]], [0.10, 0.075, 0.05, 0.036], [0.17, -0.07], 0.6),
  }),
  // The play bow (cat realism A7, 2026-11-15; the stretch): front legs only.
  // The shoulder is down at BOW.shoulder (torso.js; the animator pitches the
  // torso nose-down onto it and moves the hip there), the elbow low behind
  // the paw and the forearm lies along the ground into the heel of a paw
  // that presses flat on it. `ground`: the points are in the ground frame
  // like a crouch's (y = g - hipY), but the body is not lowered by legLift
  // with them: the hind legs stand, the animator alone places the torso.
  // The raised grooming paw (cat realism 2026-11-15): one front leg only
  // (FOLD_LEG). It was the standing leg swung back under the belly, a stub
  // nobody saw. The upper leg comes down to an elbow just ahead of the chest
  // and the forearm rises forward to a paw held under the chin, its toes
  // curled back toward the mouth (pawRotX 2.5: the paw's own up axis points
  // down the forearm, so the limb's last stretch runs into its heel as a
  // standing leg's does). Not a crouch: the points ride with the hip, so a
  // long-legged cat lifts its paw as high under its chin as a tabby does.
  lick: Object.freeze({
    crouch: false, drop: 0.045,
    front: fold([[0.255, 0.06], [0.16, -0.03], [0.204, -0.1355], [0.252, -0.1715]], [0.085, 0.06, 0.042, 0.036], [0.27, -0.17], 2.5),
  }),
  bow: Object.freeze({
    crouch: false, ground: true, lie: true, drop: 0.115,
    front: fold([[0.185, 0.05], [0.085, 0.01], [0.05, -0.13], [0.04, -0.24]], [0.085, 0.06, 0.042, 0.036], [0.0415, -0.27]),
  }),
});

// R3: which states fold, as [front, hind]. Every other state stands (the
// stretch keeps lengthening its legs by scale; pinning keeps standing legs on
// the other cat's back).
export const FOLD_BY_STATE = Object.freeze({
  nap: Object.freeze(['loaf', 'loaf']),
  pinned: Object.freeze(['tuck', 'tuck']),
  stalk: Object.freeze(['crouch', 'crouch']),
  requestPet: Object.freeze(['stand', 'sit']),
  perch: Object.freeze(['stand', 'sit']),
  roll: Object.freeze(['ball', 'ball']),
  stretch: Object.freeze(['bow', 'stand']),
});

// One leg's own fold in a state, by leg index (0 front left, 1 front right):
// grooming raises the front right paw to the mouth.
export const FOLD_LEG = Object.freeze({ groom: Object.freeze({ 1: 'lick' }) });

// A fold's tube keeps the inside of each bend within FOLD_BEND x its radius
// of curvature (tubeArrays' `bend`), so a tight knee presses in, not over
// (0.8: at 0.9 a few faces still folded over at the nap's hind knee).
export const FOLD_BEND = 0.8;
// Baked fold arrays, shared read-only by every leg of the same kind (they
// are only ever copied FROM): by (hind, simple, hipY, kind).
/** @type {Map<string, Fold>} */ const foldCache = new Map();
function bakedFold(/** @type {string} */ kind, /** @type {boolean} */ hind, /** @type {boolean} */ simple, /** @type {number} */ hipY) {
  const key = `${kind}|${+hind}|${+simple}|${hipY}`;
  let baked = foldCache.get(key);
  if (baked) return baked;
  const f = /** @type {Record<string, FoldSpec>} */ (FOLDS)[kind];
  const shape = /** @type {FoldShape} */ (f[hind ? 'hind' : 'front']);
  const y0 = f.crouch || f.ground ? hipY : REF_RIG.HIP_Y;
  const { pos, nor, t } = tubeArrays(shape.points.map(([g, z]) => [0, g - y0, z]), shape.radii, LIMB_SEG[simple ? 'simple' : 'full'], FOLD_BEND);
  if (shape.flat !== 1) flatten(pos, nor, t, shape.flat, FLAT_SPAN / (shape.points.length - 1));
  baked = Object.freeze({
    pos, nor, box: new THREE.Box3().setFromArray(pos),
    paw: new THREE.Vector3(0, shape.paw[0] - y0, shape.paw[1]), pawRotX: shape.pawRotX,
    lie: f.lie === true || (f.lie === 'front' && !hind), // a tall shell lies along the forearm (placePaw)
  });
  foldCache.set(key, baked);
  return baked;
}

// A4: a baked fold with its normals flowed into the torso as that fold's pose
// carries it (`seam.pose(kind)`: the matrix from the leg's frame into the
// posed torso's, and the posed body's scale). The positions, box and paw are
// the shared fold's own; only the normals are this copy's. Shared by every
// leg with the same fold and the same `seam.key` (same torso, same hip).
const seamCache = new Map();
/** @param {Fold} baked @param {string} kind @param {string} foldKey @param {FoldSeam | null} seam @param {ArrayLike<number>} idx */ function seamedFold(baked, kind, foldKey, seam, idx) {
  if (!seam) return baked;
  const key = `${foldKey}|${seam.key}`;
  let out = seamCache.get(key);
  if (out) return out;
  const m = seam.pose(kind);
  out = Object.freeze({ ...baked, nor: keepFacing(baked.pos, seamNormals(baked.pos, baked.nor.slice(), m.matrix, m.scale, /** @type {Record<string, FoldSpec>} */ (FOLDS)[kind].seamReach), baked.nor, idx) });
  seamCache.set(key, out);
  return out;
}

// A fold's `flat`: each vertex's leg-local x scaled by flat at the top (t 0,
// the dome too) easing (smoothstep) to 1 at FLAT_SPAN x the knee's (or the
// elbow's) t and below; its normal carried through the same scale (x divided
// by it, renormalised). 1.5: eased out by the knee itself, the ring just above
// a walking Digit's elbow still stood 1.3-1.5 cm out of its narrow chest.
const FLAT_SPAN = 1.5;
/** @param {Float32Array} pos @param {Float32Array} nor @param {Float32Array} t @param {number} flat @param {number} knee */ function flatten(pos, nor, t, flat, knee) {
  for (let k = 0; k < t.length; k++) {
    const sx = flat + (1 - flat) * smooth(Math.min(1, t[k] / knee));
    pos[k * 3] *= sx;
    const nx = nor[k * 3] / sx, ny = nor[k * 3 + 1], nz = nor[k * 3 + 2];
    const L = Math.hypot(nx, ny, nz);
    nor[k * 3] = nx / L; nor[k * 3 + 1] = ny / L; nor[k * 3 + 2] = nz / L;
  }
}

// Give a built leg its folds: leg.userData.folds (per kind { pos, nor, box,
// paw, pawRotX }; `stand` a copy of the limb's own standing arrays, the rest
// baked with the same LIMB_SEG so the vertex order matches), leg.userData.rest
// (every child's built position and x-turn: the paw's, and each part hung
// after it, such as a cuff or a sneaker stripe), fold 'stand'. The limb's
// bounding box becomes its own Box3 (applyFold copies into it) and its
// bounding sphere, set once, holds every fold. `len` is the limb's length
// (LEGS.LEN * legLen), the one the standing limb was built from.
/** @param {THREE.Object3D} leg @param {{ hind: boolean, simple: boolean, hipY: number, len: number, seam?: FoldSeam | null }} opts */ export function attachFolds(leg, { hind, simple, hipY, len, seam = /** @type {{ key: string, pose: (kind: string) => { matrix: ArrayLike<number>, scale: number[] } } | null} */ (null) }) {
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  // The seams (cat realism A4): the standing limb's normals flow into the
  // torso's where they meet, written into the limb before `stand` copies it.
  if (seam) {
    const key = `stand|${+hind}|${+simple}|${len}|${hipY}|${seam.key}`;
    let seamed = seamCache.get(key);
    if (!seamed) {
      const m = seam.pose('stand');
      const own = geo.attributes.normal.array.slice();
      seamed = keepFacing(geo.attributes.position.array, seamNormals(geo.attributes.position.array, own.slice(), m.matrix, m.scale), own, /** @type {THREE.BufferAttribute} */ (geo.index).array);
      seamCache.set(key, seamed);
    }
    geo.attributes.normal.array.set(seamed);
  }
  const pos = geo.attributes.position.array.slice();
  const nor = geo.attributes.normal.array.slice();
  // The standing paw's centre, leg-local: where the limb of length `len` ends.
  const stand = { pos, nor, box: new THREE.Box3().setFromArray(pos), paw: new THREE.Vector3(0, PAW_Y - (len - LEGS.LEN), -0.012), pawRotX: 0 };
  const folds = /** @type {Record<string, Fold>} */ ({ stand });
  for (const kind of Object.keys(FOLDS)) {
    if (/** @type {Record<string, FoldSpec>} */ (FOLDS)[kind][hind ? 'hind' : 'front']) folds[kind] = seamedFold(bakedFold(kind, hind, simple, hipY), kind, `${kind}|${+hind}|${+simple}|${hipY}`, seam, /** @type {THREE.BufferAttribute} */ (geo.index).array);
  }
  const sphere = new THREE.Sphere();
  const s = new THREE.Sphere(), v = new THREE.Vector3();
  for (const f of Object.values(folds)) {
    f.box.getCenter(s.center);
    s.radius = 0;
    for (let i = 0; i < f.pos.length; i += 3) s.radius = Math.max(s.radius, s.center.distanceTo(v.fromArray(f.pos, i)));
    sphere.union(s); // an empty sphere takes the first as it is
  }
  geo.boundingSphere = sphere;
  geo.boundingBox = stand.box.clone();
  leg.userData.folds = folds;
  leg.userData.rest = { pos: leg.children.map((c) => c.position.clone()), rotX: leg.children.map((c) => c.rotation.x), paw: leg.children.indexOf(leg.userData.paw), pawScale: leg.userData.paw.scale.clone() };
  leg.userData.fold = 'stand';
}

// Fold a leg (R1): write the fold's shape into the limb's own position and
// normal arrays, its box into the geometry's own boundingBox, and move the
// paw to the fold's foot spot (its built place plus the fold's move from the
// standing foot), tipped by pawRotX, with every part hung after it carried
// along, turned about the paw's centre. A kind this leg has no shape for (the
// sit on a front leg) is standing. A no-op on a leg without folds (Hagrid) or
// already in that fold. Allocates nothing.
const _move = new THREE.Vector3();
const _off = new THREE.Vector3();
const _X = new THREE.Vector3(1, 0, 0);
export function applyFold(/** @type {THREE.Object3D} */ leg, /** @type {string} */ kind) {
  const ud = leg.userData;
  const folds = ud.folds;
  if (!folds) return;
  const k = folds[kind] ? kind : 'stand';
  if (ud.fold === k) return;
  const f = folds[k];
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  const p = geo.attributes.position, n = geo.attributes.normal;
  p.array.set(f.pos);
  p.needsUpdate = true;
  n.array.set(f.nor);
  n.needsUpdate = true;
  /** @type {THREE.Box3} */ (geo.boundingBox).copy(f.box);
  // A fold with colours of its own (paintFold: the sit's haunch); every other
  // fold wears the limb's. Written only when the colours change.
  const col = f.col ?? folds.stand.col;
  if (col && col !== ud.col) {
    const c = geo.attributes.color;
    c.array.set(col);
    c.needsUpdate = true;
    ud.col = col;
  }
  placePaw(leg, _move.subVectors(f.paw, folds.stand.paw), f.pawRotX, !!f.lie);
  ud.fold = k;
  if (ud.stride) ud.stride.w = 0; // the fold's shape replaced a bent stride (stride.js)
}

// The paw at its built place moved by `move` and tipped by `rotX`, every part
// hung after it carried along, turned about the paw's centre (applyFold,
// applyStride). `lie`: a fold whose forearm lies along the ground (below).
/** @param {THREE.Object3D} leg @param {THREE.Vector3} move @param {number} rotX @param {boolean} lie */ export function placePaw(leg, move, rotX, lie) {
  const ud = leg.userData;
  const { pos: rest, rotX: restX, paw: at } = ud.rest;
  const paw = leg.children[at];
  paw.position.copy(rest[at]).add(move);
  paw.rotation.x = restX[at] + rotX;
  // A tall shell (a rain boot, a sock: paw.scale.y over its x) on a paw that
  // lies at the end of a forearm along the ground (a fold marked `lie`, the
  // bow): standing, the leg comes down into the shell's top; here the shell
  // stood up off the end of the forearm as an egg. Its extra height is laid
  // back along the forearm instead (the boot's shaft over the wrist): as low
  // as it is wide, that much longer, the toe and the sole where they were.
  // Put back exactly (the built scale, kept by attachFolds) in any other fold.
  const built = ud.rest.pawScale;
  if (built.y > built.x) {
    if (lie) {
      const long = built.z * built.y / built.x;
      paw.scale.set(built.x, built.x, long);
      paw.position.y -= PAW_HALF * (built.y - built.x);
      paw.position.z += PAW_LONG * (long - built.z);
    } else paw.scale.copy(built);
  }
  for (let i = at + 1; i < leg.children.length; i++) {
    const part = leg.children[i];
    _off.subVectors(rest[i], rest[at]).applyAxisAngle(_X, rotX);
    part.position.copy(paw.position).add(_off);
    part.rotation.x = restX[i] + rotX;
  }
}

// A fold's own colours (cat realism B11, 2026-11-16: the sitting haunch). The
// folded limb's upper part lies against the torso as a haunch, and in the
// limb's plain leg colour it read as a pale patch stuck on a striped flank.
// Fold `kind` of this leg gets a colour array of its own: `colourAt(i, out)`
// (the coat painted on the torso under point i of the fold) down to curve
// parameter `from`, easing (smoothstep) into the limb's
// own colours by `to`. applyFold swaps it in with the fold's shape. The leg's
// fold entry becomes this leg's own copy (the baked arrays stay shared).
/** @param {THREE.Object3D} leg @param {string} kind @param {(i: number, out: THREE.Color) => unknown} colourAt @param {number} from @param {number} to */ export function paintFold(leg, kind, colourAt, from, to) {
  const { folds } = leg.userData;
  const f = folds?.[kind];
  const geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry, own = geo.attributes.color?.array;
  if (!f || !own) return;
  folds.stand.col ??= own.slice();
  const { t } = geo.userData;
  const col = new Float32Array(own.length), c = new THREE.Color();
  for (let i = 0; i < t.length; i++) {
    const k = smooth(Math.min(1, Math.max(0, (t[i] - from) / (to - from))));
    if (k >= 1) { col[i * 3] = own[i * 3]; col[i * 3 + 1] = own[i * 3 + 1]; col[i * 3 + 2] = own[i * 3 + 2]; continue; }
    colourAt(i, c);
    col[i * 3] = c.r + (own[i * 3] - c.r) * k;
    col[i * 3 + 1] = c.g + (own[i * 3 + 1] - c.g) * k;
    col[i * 3 + 2] = c.b + (own[i * 3 + 2] - c.b) * k;
  }
  folds[kind] = Object.freeze({ ...f, col });
}

// The limb's vertex colours: `topHex` (a hex or a THREE.Color, the torso's
// painted colour at the hip) at t 0, easing (smoothstep) into `legHex` by
// t = LEG_BLEND, `legHex` exactly below that.
// `barHex` (cat realism A5; a striped coat's leg bars, coat.js COAT_DETAIL):
// soft bars of that colour across the leg, `barMix(t)` of the way to it.
/** @param {THREE.BufferGeometry} geo @param {THREE.ColorRepresentation} legHex @param {THREE.ColorRepresentation} topHex @param {THREE.ColorRepresentation | null} [barHex] */ export function paintLimb(geo, legHex, topHex, barHex = null, barMix = /** @type {((t: number) => number) | null} */ (null)) {
  const leg = new THREE.Color(legHex), top = new THREE.Color(topHex), c = new THREE.Color();
  const bar = barHex === null ? null : new THREE.Color(barHex);
  const { t } = geo.userData;
  const col = new Float32Array(t.length * 3);
  for (let i = 0; i < t.length; i++) {
    const k = Math.min(1, Math.max(0, t[i] / LEG_BLEND));
    if (k >= 1) c.copy(leg);
    else if (k <= 0) c.copy(top);
    else c.copy(top).lerp(leg, smooth(k));
    if (bar) { const m = /** @type {(t: number) => number} */ (barMix)(t[i]); if (m > 0) c.lerp(bar, m); }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// R7: the torso's undeformed unit direction toward the point just under a
// hip at (x, z) in the cat's frame, (x, LEGS.HIP_Y - 0.04, z), for a torso
// with body factors `f`: where a limb's top colour is sampled (coatColourAt).
export function legTopDir(/** @type {number} */ x, /** @type {number} */ z, f = [1, 1, 1]) {
  const d = [
    x / (TORSO.SCALE[0] * f[0]),
    (LEGS.HIP_Y - 0.04 - TORSO.CENTRE_Y) / (TORSO.SCALE[1] * f[1]),
    z / (TORSO.SCALE[2] * f[2]),
  ];
  const L = Math.hypot(...d);
  return d.map((v) => v / L);
}

// ---------------------------------------------------------------------------
// THE FOOT (body refinement Task 4; the sketch's smoothFoot): one soft oval
// with a flat sole and a low rounded top, four toes scalloped into its front
// edge, and four small claws just showing at the toe tips (R6), all one
// vertex-coloured geometry on the shared white material. Its origin is where
// today's paw's centre was, so the sole is PAW_HALF below it and the heel
// where today's was.

// The claws' colour (the sketch's).
export const CLAW_HEX = 0xd9d4c8;
// R: the paw radius the oval is built from; TOES: each toe's centre across
// the foot, as a fraction of its half-width (the sketch's).
export const FOOT = Object.freeze({ R: 0.062, TOES: Object.freeze([-0.62, -0.21, 0.21, 0.62]) });

// The oval: half-width 0.82 R, only a little wider than the ankle, reaching
// 0.95 R forward to the toes' base line and 1.4 R back to the heel (today's
// paw's 1.42, so the heel stays where it was). Its top is 0.75 R up (the
// sketch's). The sketch's 0.95 R wide and 1.3 R forward read as slippers at
// normal camera distance (controller's ruling (2026-11-02), shown to the owner in the before/after sheet; Task 4 fix round 2), so the foot is
// ~14% narrower and ~13% shorter, all of it off the front.
const FOOT_W = 0.82 * FOOT.R;
const FOOT_FRONT = 0.95 * FOOT.R;
const FOOT_BACK = 1.4 * FOOT.R;
const FOOT_TOP = 0.75 * FOOT.R;
// The front edge in the oval's unit outline: u across (-1 left .. 1 right),
// v forward (1 is the toes' base line), as [u, v scalloped, v plain]. Each
// toe is a soft lobe and between neighbouring toes is a scallop; the middle
// toes reach furthest, the outer two sit a little back, as on a real paw. The
// plain v is the smooth oval the toes sit on (a superellipse through the
// shoulders), which the rings above the toes ease back to, so the scallops
// live low at the front and the top stays smooth (the sketch's lobe · front²).
// Left to right, from the side of the foot round the front to the other side.
const TOE_V = [1.0, 1.1, 1.1, 1.0]; // each toe's tip
const SCALLOP_V = [0.76, 0.9, 0.76]; // between toes 1|2, 2|3, 3|4
const ovalV = (/** @type {number} */ u) => 1.06 * Math.pow(1 - Math.pow(Math.abs(u), 2.5), 1 / 2.5);
const FRONT_EDGE = (() => {
  const pts = [[-1, 0], [-0.86, 0.66]];
  FOOT.TOES.forEach((u, i) => {
    pts.push([u, TOE_V[i]]);
    if (i < 3) pts.push([(u + FOOT.TOES[i + 1]) / 2, SCALLOP_V[i]]);
  });
  pts.push([0.86, 0.66], [1, 0]);
  return pts.map(([u, v]) => [u, v, Math.abs(u) > 0.8 ? v : ovalV(u)]);
})();
// Points round the heel, between the two sides (full / simple): the only
// difference between the two feet, so both have the same toes. An odd count
// puts a point on the heel's centre line.
const HEEL_PTS = { full: 9, simple: 7 };
// The rings up the side, as [outline scale, height, toes]: the flat sole's
// edge, the widest ring low down where the toes are, a ring above the middle
// and a shoulder under the low top, rounding the side like an egg on its side.
// `toes` is how much of the scallop each ring carries (0 is the plain oval).
// The sole's centre and the top's apex close it.
const FOOT_RINGS = [
  [0.72, -PAW_HALF, 0.9],
  [1, -0.45 * PAW_HALF, 1],
  [0.92, 0.35 * FOOT_TOP, 0.35],
  [0.56, 0.85 * FOOT_TOP, 0],
];
// R6: a claw is a 3-sided open cone, radius 0.0045 and 0.018 long, angled
// forward and down 0.5 rad, its tip CLAW_OUT beyond the toe's front point:
// the rest is inside the toe.
const CLAW = { R: 0.0045, LEN: 0.018, DIP: 0.5, OUT: 0.008 };

// The unit outline, closed, anticlockwise seen from above: the front edge
// left to right, then round the heel right to left.
function footOutline(/** @type {boolean} */ simple) {
  const pts = FRONT_EDGE.slice();
  const n = HEEL_PTS[simple ? 'simple' : 'full'];
  for (let k = 1; k <= n; k++) {
    const a = (k / (n + 1)) * Math.PI;
    pts.push([Math.cos(a), -Math.sin(a), -Math.sin(a)]);
  }
  return pts;
}
const outlineX = (/** @type {number} */ u) => u * FOOT_W;
const outlineZ = (/** @type {number} */ v) => -v * (v > 0 ? FOOT_FRONT : FOOT_BACK);

export function footGeometry(/** @type {THREE.ColorRepresentation} */ pawHex, simple = false) {
  const outline = footOutline(simple);
  const n = outline.length;
  const pos = /** @type {number[]} */ ([]);
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  const sole = put(0, -PAW_HALF, 0);
  const ring0 = pos.length / 3;
  for (const [s, y, toes] of FOOT_RINGS) {
    for (const [u, v, plain] of outline) put(outlineX(u) * s, y, outlineZ(plain + (v - plain) * toes) * s);
  }
  const apex = put(0, FOOT_TOP, 0);
  const idx = [];
  const at = (/** @type {number} */ k, /** @type {number} */ j) => ring0 + k * n + (j % n);
  // The outline runs anticlockwise from above (-z forward, +x right), so each
  // face is wound to face out.
  for (let j = 0; j < n; j++) idx.push(sole, at(0, j), at(0, j + 1));
  for (let k = 0; k < FOOT_RINGS.length - 1; k++) {
    for (let j = 0; j < n; j++) idx.push(at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j), at(k + 1, j + 1), at(k, j + 1));
  }
  const top = FOOT_RINGS.length - 1;
  for (let j = 0; j < n; j++) idx.push(apex, at(top, j + 1), at(top, j));
  const footCount = pos.length / 3;

  // The claws, one at each toe's tip on the widest ring.
  const [, tipY] = FOOT_RINGS[1];
  const d = new THREE.Vector3(0, -Math.sin(CLAW.DIP), -Math.cos(CLAW.DIP));
  const a = new THREE.Vector3(1, 0, 0);
  const b = new THREE.Vector3().crossVectors(d, a);
  FOOT.TOES.forEach((u, i) => {
    const tip = new THREE.Vector3(outlineX(u), tipY, outlineZ(TOE_V[i])).addScaledVector(d, CLAW.OUT);
    const base = tip.clone().addScaledVector(d, -CLAW.LEN);
    const k0 = pos.length / 3;
    for (let j = 0; j < 3; j++) {
      const ang = (j / 3) * Math.PI * 2;
      const c = Math.cos(ang) * CLAW.R, sn = Math.sin(ang) * CLAW.R;
      put(base.x + a.x * c + b.x * sn, base.y + a.y * c + b.y * sn, base.z + a.z * c + b.z * sn);
    }
    const t = put(tip.x, tip.y, tip.z);
    for (let j = 0; j < 3; j++) idx.push(k0 + j, k0 + (j + 1) % 3, t);
  });

  const count = pos.length / 3;
  const col = new Float32Array(count * 3);
  const paw = new THREE.Color(pawHex), claw = new THREE.Color(CLAW_HEX);
  for (let i = 0; i < count; i++) (i < footCount ? paw : claw).toArray(col, i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// R8: today's plain paw (radius 0.062, flattened 0.62, long 1.42; no toes,
// no claws, no vertex colours), for feet items to sit on exactly as before.
const PAW_LONG = 0.062 * 1.42; // the plain paw's half length (applyFold lays a tall shell back by it)
export function plainPawGeometry() {
  const geo = new THREE.SphereGeometry(FOOT.R, 12, 9);
  geo.scale(1.02, 0.62, 1.42);
  return geo;
}
