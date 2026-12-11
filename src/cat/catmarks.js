/** @import { Patch, MorePatch, PatchAt } from '../types/catmodel.js' */
/** @typedef {import('./model.js').CatBase} CatBase */
/** @typedef {import('./cathead.js').HeadParts} HeadParts */
/** @typedef {import('./catlegs.js').LegParts} LegParts */
/** @typedef {import('./cattail.js').TailParts} TailParts */
import * as THREE from 'three';
import { withLocalUuids } from '../world/localuuids.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WHITE_FUR } from './coat.js';
import { FACE, shapeSkull } from './face.js';
import { mat } from './catball.js';

// The tabby "M" runs back over the crown (headStripes): for a bar at lateral
// direction x on the skull (unit sphere, 0 = the midline), its continuation
// over the top (centred straight up) and down the back of the head (centred
// 60 degrees past the top), each reaching ~32 degrees either way, so the bar
// runs unbroken from the brow to the back of the head. Coarser in a simple build.
export const CROWN_STRIPE_X = 0.26;
export const CROWN_STRIPE_AT = [Math.PI / 2, (5 * Math.PI) / 6];
export const CROWN_STRIPE_HALF = 0.62;
/** @param {number} x @param {number} halfX @param {boolean | undefined} simple @returns {MorePatch[]} */ export function crownStripe(x, halfX, simple) {
  const k = Math.sqrt(1 - x * x);
  return CROWN_STRIPE_AT.map((a) => ({
    dir: [x, k * Math.sin(a), -k * Math.cos(a)], halfX, halfZ: CROWN_STRIPE_HALF,
    rings: simple ? 2 : 3, seg: simple ? 8 : 12,
  }));
}
// The letter M (headStripes: 'M'): the legs' and the V strokes' centres
// across the brow (head space), the V's height and half-length, and each
// stroke's slant in radians (positive leans a left stroke's top outward).
export const M_LEG_X = 0.068;
export const M_LEG_TWIST = 0;
export const M_V_X = 0.031;
export const M_V_Y = 0.116;
export const M_V_LEN = 0.23;
export const M_V_TWIST = -0.68;
export const M_RINGS = 3;
// The tabby's mascara line and cheek bar (cat-beauty A3), head space: centre
// past the eye's outer corner, the stroke's half-width and half-length (patch
// units) and its slant, and how far below it the cheek bar runs.
export const MASCARA = Object.freeze({ x: 0.15, y: 0.025, z: -0.105, w: 0.045, len: 0.2, twist: 1.1, cheekDy: 0.05 });
export const M_SEG = 14;
// -----------------------------------------------------------------------------
// MARKINGS — Wave 6.
//
// A stripe or a patch is a region of FUR, so the one thing it must never do is
// leave the animal's surface. Before this, each marking was a separate squashed
// ellipsoid parked at a point on the body and sized by eye: a tabby's three
// stripes were `ball(0.16, accent, 1.4, 0.16, 0.32)` sitting at y 0.55 on a body
// whose top is at y 0.58 — so at the spine they were just buried, and 20cm out
// to either side, where the body has already curved away to y 0.50, they stood
// 6cm PROUD of it. Measured, not guessed; the same arithmetic explains the cow
// cat's patches reading as flat black polygons lying on the back.
//
// Waves 1 and 2 made this worse rather than better, which is why it is the
// headline item of this wave. Under the old 54-degree sun a marking that stuck
// out 6cm was flat-lit and merely looked slightly wrong. Under the current
// 19.1-degree raking sun it catches a rim of light on its upper edge AND casts
// its own hard shadow onto the fur underneath, so a tabby reads as a stegosaur
// with three dorsal plates. The defect is geometric; the lighting only stopped
// hiding it.
//
// The fix builds each marking as a PATCH OF THE HOST SPHERE — the same sphere
// the body or skull mesh is made of, at the same radius plus a hair — and
// parents it to that mesh. Two consequences fall out for free:
//
//   * The host's non-uniform scale (the torso's TORSO.SCALE, or the cat's own
//     STYLE.body narrowing of it, on the body; the head's uniform HEAD.SCALE)
//     is applied to the patch by the scene graph, so the patch deforms exactly
//     as the surface under it deforms. It cannot lift off, at any point, on any
//     breed, because it is generated from the surface rather than fitted to it.
//   * The ANIMATOR's squash and stretch comes along too. `animateCat` writes
//     body.scale (nap 1.12/0.73/0.89, pounce 0.94/0.83/1.15, land 1.14/0.78/1.05)
//     and body.rotation.y (the 'cross' torso yaw). Markings used to be siblings
//     of the body under the cat group and stayed put while the torso squashed
//     under them; as children of the body they now move with it.
//
// The 0.8% radial lift is deliberately tiny. It is far larger than the depth
// buffer's precision at chase range (~0.01mm at 4.4m against this near/far
// pair) so it never z-fights, and far SMALLER than the shadow rig's depth bias
// (sun.shadow.bias -0.00015 over the fitted frustum is centimetres) so a patch
// can never cast the self-shadow that gave the old blobs their stuck-on rim.
export const PATCH_LIFT = 1.008;
export const PATCH_UP = new THREE.Vector3(0, 1, 0);

// One elliptical patch on a sphere of radius `r`, centred on direction `dir`.
// halfX/halfZ are TANGENT half-extents at the pole, in units of the sphere
// radius, so 1.0 is a patch that reaches 45 degrees from its centre — a stripe
// wrapping well down the flank — and 0.2 is a small spot.
//
// `more` (polish 1a, Task 5): further patches, each { dir, halfX, halfZ,
// rings, seg } with `dir` already a direction on the sphere, built into the
// SAME geometry. A tabby's "M" bar runs on back over the crown this way: one
// geometry per bar, as before, so the build creates exactly the objects it did
// (three.js draws Math.random for every geometry's uuid, and the flat trace's
// seeded stream runs through the cat builds).
//
// `twist` (polish-faces): turns the first patch about its own centre, in the
// tangent plane, before it is swung onto `dir`, so a bar can run on a slant
// (the tabby M's inner V). 0, the default, leaves the geometry as it was.
/** @param {number} r @param {readonly number[]} dir @param {number} halfX @param {number} halfZ @param {number} [rings] @param {number} [seg] @param {MorePatch[]} [more] */ export function patchGeometry(r, dir, halfX, halfZ, rings = 4, seg = 18, more = [], twist = 0) {
  const pos = [0, r * PATCH_LIFT, 0]; // centre vertex at the pole
  const nor = [0, 1, 0];
  const idx = /** @type {number[]} */ ([]);
  const v = new THREE.Vector3();
  addPatch(pos, nor, idx, r, halfX, halfZ, rings, seg, true);
  if (twist) {
    const c = Math.cos(twist), sn = Math.sin(twist);
    for (let i = 0; i < pos.length; i += 3) {
      for (const a of [pos, nor]) { const x = a[i], z = a[i + 2]; a[i] = c * x + sn * z; a[i + 2] = -sn * x + c * z; }
    }
  }
  const toDir = new THREE.Quaternion().setFromUnitVectors(PATCH_UP, new THREE.Vector3(...dir).normalize());
  if (more.length) {
    // Each extra patch is built at the pole like the first, then turned onto its
    // own direction ahead of the whole geometry's turn onto `dir` below: by
    // toDir⁻¹ · (its own turn), so the final turn lands it on its own direction.
    const back = toDir.clone().invert();
    for (const m of more) {
      const from = pos.length / 3;
      addPatch(pos, nor, idx, r, m.halfX, m.halfZ, m.rings, m.seg, false);
      const q = back.clone().multiply(new THREE.Quaternion().setFromUnitVectors(PATCH_UP, new THREE.Vector3(...m.dir).normalize()));
      for (let i = from * 3; i < pos.length; i += 3) {
        v.set(pos[i], pos[i + 1], pos[i + 2]).applyQuaternion(q); pos[i] = v.x; pos[i + 1] = v.y; pos[i + 2] = v.z;
        v.set(nor[i], nor[i + 1], nor[i + 2]).applyQuaternion(q); nor[i] = v.x; nor[i + 1] = v.y; nor[i + 2] = v.z;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  // Built centred on +Y so halfX/halfZ mean what they say; swung onto `dir`
  // afterwards. applyQuaternion goes through applyMatrix4, which carries the
  // normal attribute with it.
  geo.applyQuaternion(toDir);
  return geo;
}

// One patch's rings and triangles at the pole, appended to pos/nor/idx. The
// first patch's centre vertex is already in place (`first`); a further patch
// adds its own.
/** @param {number[]} pos @param {number[]} nor @param {number[]} idx @param {number} r @param {number} halfX @param {number} halfZ @param {number} rings @param {number} seg @param {boolean} first */ export function addPatch(pos, nor, idx, r, halfX, halfZ, rings, seg, first) {
  const v = new THREE.Vector3();
  if (!first) { pos.push(0, r * PATCH_LIFT, 0); nor.push(0, 1, 0); }
  const c = pos.length / 3 - 1; // the centre vertex
  for (let i = 1; i <= rings; i++) {
    const f = i / rings;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      // Offset in the pole's tangent plane, then re-normalised: the patch is a
      // spherical cap section, so it follows the curvature instead of chording
      // across it.
      v.set(Math.cos(a) * f * halfX, 1, Math.sin(a) * f * halfZ).normalize();
      nor.push(v.x, v.y, v.z);
      pos.push(v.x * r * PATCH_LIFT, v.y * r * PATCH_LIFT, v.z * r * PATCH_LIFT);
    }
  }
  for (let j = 0; j < seg; j++) idx.push(c, c + 1 + ((j + 1) % seg), c + 1 + j); // centre fan
  for (let i = 1; i < rings; i++) {
    const a0 = c + 1 + (i - 1) * seg;
    const b0 = c + 1 + i * seg;
    for (let j = 0; j < seg; j++) {
      const jn = (j + 1) % seg;
      idx.push(a0 + j, b0 + jn, b0 + j, a0 + j, a0 + jn, b0 + jn);
    }
  }
}

// Every patch of one colour on one host, as ONE mesh. This is the reason the
// wave's mesh delta is negative rather than zero: a tabby's stripes were three
// meshes and are now one, and the cow cat's two body patches are now one.
// Draw calls are the budget (VISUAL-PASS.md section 0); triangles are not.
//
// A patch may set its own `rings`/`seg` (default 4 x 18). A marking with a
// `uuidKey` patch (the letter M) is built under withLocalUuids: its mesh,
// geometry and material take their uuids from a local stream, so adding it
// to a cat does not move the Math.random draws of whatever builds the cat
// (the flat trace builds a tabby).
/** @param {THREE.Object3D} host @param {number} r @param {THREE.ColorRepresentation} color @param {Patch[]} patches */ export function addMarking(host, r, color, patches) {
  const build = () => {
    const geos = patches.map((p) => patchGeometry(r, p.dir, p.halfX, p.halfZ, p.rings ?? 4, p.seg ?? 18, p.more, p.twist));
    const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos);
    host.add(new THREE.Mesh(geo, mat(color)));
  };
  const key = patches.find((p) => p.uuidKey)?.uuidKey;
  if (key) withLocalUuids(key, build);
  else build();
}

// A patch's centre is authored the way the old blobs were — as a point in the
// PARENT's space — and converted here into a direction on the host sphere.
// Dividing out the host's own scale first is what makes (0.12, 0.54, -0.08) on
// the body land in the same visual place it used to.
/** @param {readonly number[]} point @param {readonly number[]} centre @param {readonly number[]} scale */ export function dirOn(point, centre, scale) {
  return [
    (point[0] - centre[0]) / scale[0],
    (point[1] - centre[1]) / scale[1],
    (point[2] - centre[2]) / scale[2],
  ];
}

/** @param {CatBase & HeadParts & LegParts & TailParts} c */ export function buildMarkings(c) {
  const { opts, s, coat, body, SKULL_R, SKULL_SCALE, head, skull, MUZZLE_R, MUZZLE_SCALE, MUZZLE_CENTRE, muzzle, nose, eyes, cheeks, legs, family } = c;
  // -------------------------------------------------------------------------
  // BREED MARKINGS. Every one of these is now a patch of the surface it sits on
  // — see the block comment on patchGeometry() for what was wrong before and
  // why the raking sun of Wave 1 made it the loudest defect on the cat. The
  // centres below are the SAME authored points the old blobs used, converted to
  // directions on the host sphere by dirOn(), so nothing moves; only the
  // geometry stops floating.
  //
  // `onSkull` / `onMuzzle` parent to the mesh, not to the group,
  // which is what makes a marking follow the animator's squash and stretch.
  //
  // They QUEUE rather than build: every patch of one colour on one host is
  // collected first and emitted as one addMarking call at the end, so two
  // flags that paint one colour on one host still cost one mesh, not two.
  // Map keeps insertion order, so the build stays deterministic.
  const queued = new Map(); // host mesh -> { r, byColour: Map(colour -> patches) }
  /** @param {THREE.Object3D} host @param {number} r @param {readonly number[]} centre @param {readonly number[]} scale */ const queue = (host, r, centre, scale) => (/** @type {THREE.ColorRepresentation} */ colour, /** @type {PatchAt[]} */ pts) => {
    if (!queued.has(host)) queued.set(host, { r, byColour: new Map() });
    const { byColour } = queued.get(host);
    if (!byColour.has(colour)) byColour.set(colour, []);
    byColour.get(colour).push(...pts.map((p) => ({ ...p, dir: dirOn(p.at, centre, scale) })));
  };
  const onSkull = queue(skull, SKULL_R, [0, 0, 0], SKULL_SCALE);
  const onMuzzle = queue(muzzle, MUZZLE_R, MUZZLE_CENTRE, MUZZLE_SCALE);

  // The body's own markings (stripes, band, calico and cow patches) are
  // painted into the torso instead — see coat.js. Only the head's remain here.
  if (s.headStripes === 'M') {
    // The tabby "M" drawn as the letter (polish-faces, 2026-11-06), for the
    // tabby, zeetoo and a custom striped cat. Three straight bars read as
    // stripes, not as an M, from the front. Two outer legs rise from over the
    // inner corners of the eyes, and between them a V dips to the bridge of the
    // nose: two slanted strokes (twist) meeting low in the middle. Each leg and
    // the V's left stroke run on back over the crown like the bars below, so
    // from behind it is the same three crown stripes. Still ONE mesh, in the
    // coat's own stripe colour (accent), as thin as D2's bars so it never
    // reads as one heavy mark (a scar).
    // Thin strokes need fewer rings than a round patch (M_RINGS x M_SEG), so
    // the whole M costs fewer triangles than D2's three bars.
    const m = { rings: M_RINGS, seg: M_SEG, uuidKey: 'cat-face-M' };
    onSkull(s.accent, [
      { ...m, at: [-M_LEG_X, 0.12, -0.148], halfX: 0.055, halfZ: 0.26, twist: M_LEG_TWIST, more: crownStripe(-CROWN_STRIPE_X, 0.06, opts.simple) },
      { ...m, at: [M_LEG_X, 0.12, -0.148], halfX: 0.055, halfZ: 0.26, twist: -M_LEG_TWIST },
      { ...m, at: [-M_V_X, M_V_Y, -0.155], halfX: 0.05, halfZ: M_V_LEN, twist: M_V_TWIST, more: crownStripe(0, 0.07, opts.simple) },
      { ...m, at: [M_V_X, M_V_Y, -0.155], halfX: 0.05, halfZ: M_V_LEN, twist: -M_V_TWIST, more: crownStripe(CROWN_STRIPE_X, 0.06, opts.simple) },
      // cat-beauty A3: the "mascara" — a thin line sweeping back from each
      // eye's outer corner toward the ear — and a softer cheek bar under it.
      // In the M's own mesh and colour: no new object (full builds only).
      ...(opts.simple || family ? [] : [-1, 1].flatMap((side) => [
        { ...m, rings: 2, seg: 10, at: [side * MASCARA.x, MASCARA.y, MASCARA.z], halfX: MASCARA.w, halfZ: MASCARA.len, twist: side * MASCARA.twist },
        // the cheek bar only on short fur: a fluffy cat's cheeks are its ruff's
        ...(s.fluffy ? [] : [{ ...m, rings: 2, seg: 10, at: [side * MASCARA.x, MASCARA.y - MASCARA.cheekDy, MASCARA.z + 0.01], halfX: MASCARA.w * 0.85, halfZ: MASCARA.len * 0.8, twist: side * (MASCARA.twist + 0.25) }]),
      ])),
    ]);
  } else if (s.headStripes) {
    // The tabby "M": three thin bars running up the forehead from between the
    // eyes. On a patch swung onto a direction in the skull's YZ plane, halfX
    // stays across the face and halfZ runs up the slope of the brow, so these
    // are narrow (0.07) and long (0.34). The side bars sit ~15 degrees off the
    // midline — far enough apart that no two overlap.
    //
    // Polish 1a, Task 5: each bar runs on back over the crown and down the back
    // of the head (from behind, the head was a plain ball), as two more patches
    // built into the bar's own geometry: no extra mesh, no extra object.
    onSkull(s.accent, [
      { at: [0, 0.13, -0.15], halfX: 0.07, halfZ: 0.34, more: crownStripe(0, 0.07, opts.simple) },
      { at: [-0.055, 0.12, -0.145], halfX: 0.06, halfZ: 0.28, more: crownStripe(-CROWN_STRIPE_X, 0.06, opts.simple) },
      { at: [0.055, 0.12, -0.145], halfX: 0.06, halfZ: 0.28, more: crownStripe(CROWN_STRIPE_X, 0.06, opts.simple) },
    ]);
  }
  if (s.chin) {
    // Under the muzzle and a little forward, so it shows from the chase camera
    // as a pale throat-line rather than only from below. The point is on the
    // muzzle's own surface, 37 degrees forward of straight down.
    onMuzzle(WHITE_FUR, [{ at: [0, -0.114, -0.209], halfX: 0.45, halfZ: 0.35 }]);
  }
  if (s.patches) {
    onSkull(s.headPatch ?? 0xd88030, [{ at: [0.09, 0.14, -0.05], halfX: 0.50, halfZ: 0.56 }]);
  }
  if (s.cow) {
    // Robbie's coat, from the photo: black on top with white flanks and bib
    // (painted, coat.js) and a narrow white blaze up between the eyes.
    // The blaze: ~4cm wide, so it fits in the gap between the eyes, and long
    // enough to run from the muzzle up onto the forehead.
    onSkull(s.belly, [{ at: [0, 0.09, -0.17], halfX: 0.10, halfZ: 0.45 }]);
  }

  for (const [host, { r, byColour }] of queued) {
    for (const [colour, patches] of byColour) addMarking(host, r, colour, patches);
  }
  // B5: the skull's markings lie on its shaped front (nothing unless picked)
  if (FACE.profile !== 'today') for (const m of skull.children) if (m.isMesh) shapeSkull(m.geometry, SKULL_SCALE, false);
}
