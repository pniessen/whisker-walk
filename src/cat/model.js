/** @import { StyleRow, Patch, MorePatch, PatchAt, SeamPose, CatNode, ClothFit } from '../types/catmodel.js' */ import { withLocalUuids } from '../world/localuuids.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { addCatRim, RIM } from './rimlight.js';
import { WHITE_FUR, coatFromStyle, paintCoat, coatColourAt, undersideColourAt, UNDER_BLEND, BELLY_BLEND, UNDER_FRONT } from './coat.js';
import { lookToStyle, sanitizeLook, COATS } from '../customcats.js';
import { animateCat } from './animator.js';
import { henFightState, HEN_POSE_TOP } from './henfight.js';
import { setCatScars } from './scarmesh.js';
import { ruffGeometry, RUFF } from './ruff.js';
import { GLASSES, GLASSES_FRAME, buildGlasses } from './glasses.js';
import { HAT_BLACK, BEANIE_COLOR, WIZARD_COLOR } from './hats.js';
import { suitPiece, suitKit } from '../suithook.js';
import { addFoundHenHead } from './foundhead.js';
import { addFoundFace } from './foundface.js';
import { addFoundNeck } from './foundneck.js';
import { CAPE, CAPE_SIT, CAPE_TIE, capePoint, capeGeometry, layCapeTie } from './cape.js';
import { HEN, HEN_BODY, HEN_SKULL, HEN_COMB, HEN_LEG, henBodyGeometry, henSkullNeckGeometry, henBeakGeometry, henWattlesGeometry, henCombHalves, henEyeGeometry, henTailGeometries, henShankGeometry, henFootGeometry, henNeckAt, henNeckFrontZ } from './hen.js';
import { TORSO, torsoGeometry, LEGS, PAW_HALF, HEAD, SKULL, torsoRetarget, NECK_FORWARD, NECK_FLUFFY, CHEST, REF_RIG, POSE_FIT, TAIL, SIT_TAIL, NAP_TAIL, SIT_TAIL_PLUME, NAP_TAIL_PLUME, lyingTail, torsoUnitAt, SEAM, seamNormals, PROPORTION, NECK, CHEST_BLEND, blendIntoTorso, weldedNormals } from './torso.js';
import { NECK_RINGS, neckLoops, addNeck, layNeck } from './neck.js';
import { tuftSeed, tuftPlan, torsoTufts, chestTufts, appendTufts } from './tufts.js';

import { mat, BALL_W, BALL_H, ball } from './catball.js';
import { EYE_COLORS, DARK_FACE, darkFace, FAMILY_NOSE, pointMaskAt, paintPointMask } from './catface.js';
import { NECKTIE_COLOR, BOWTIE_COLOR, SCARF_COLOR, NECK_RING_TILT, buildCollar, tagFound, addSuit, addPrizeHead, addPrizeFace, addPrizeNeck } from './catwearbits.js';
import { posedBody } from './catlegs.js';
import { buildHead } from './cathead.js';
import { buildLegs, fitLegs } from './catlegs.js';
import { buildTail } from './cattail.js';
import { buildMarkings } from './catmarks.js';
import { wearHead, wearBody, wearFeet } from './catwear.js'; import { tintWorn } from '../shoptints.js';

const STYLE = {
  // The tabby and zeetoo wear the tabby "M" on the forehead (polish-faces):
  // from the front a striped cat without it read as a plain brown cat.
  tabby:     { base: 0x9c7a4f, belly: 0xd8c39a, accent: 0x6f5636, scale: 1.0, stripes: true, headStripes: 'M' },
  // cat-beauty B4: breeds that differ in silhouette, not only in colour. The
  // Siamese is the slim oriental: big ears, a narrower body and longer legs.
  // The Persian has small, wide-set-looking ears in her round fluffy head.
  siamese:   { base: 0xe8dcc8, belly: 0xf2ead9, accent: 0x4a3b32, scale: 0.95, points: true, ears: 1.2, body: [0.86, 1, 1], legLen: 1.1 },
  persian:   { base: 0xcfcfd4, belly: 0xe8e8ec, accent: 0xb5b5bc, scale: 1.05, fluffy: true, tailPlume: 1, ears: 0.85, earSet: { at: [0.155, 0.18, 0.005], lean: 0.2 } }, // small ears set low and wide, base ON the skull (cathead.js)
  black:     { base: 0x2a2a30, belly: 0x3a3a42, accent: 0x1c1c22, scale: 1.0 },
  calico:    { base: 0xf0ead8, belly: 0xf8f4e8, accent: 0xd88030, scale: 1.0, patches: true, calicoMore: true, patch2: 0x2e2a2a },
  mainecoon: { base: 0x7a5b3a, belly: 0xb99a72, accent: 0x5a4028, scale: 1.3, fluffy: true, tufts: true, tailPlume: 1 },
  // the family pets
  zeetoo:    { base: 0xa8825a, belly: 0xe0ccA0, accent: 0x74582f, scale: 1.0, stripes: true, headStripes: 'M' },
  // Robbie is a black cat with white socks and flanks — he used to be drawn as
  // the reverse. Black cap, ears and back come from `base`; muzzle, chest and
  // paws from `belly`; the `cow` markings below add the white flanks and blaze.
  robbie:    { base: 0x1a1a1e, belly: 0xf5f5f5, accent: 0xf5f5f5, scale: 1.05, cow: true, whiteLegs: true },
  // D2 is a large tabby-and-white: tabby cap with the "M", white muzzle, chest,
  // belly and legs, a white band over the shoulders, dark tabby back and tail.
  d2:        { base: 0x5a4a3a, belly: 0xf5f5f2, accent: 0x2e261e, scale: 1.15, stripes: true, headStripes: true, whiteLegs: true, band: true, fluffy: true, tailPlume: 0 },
  // Digit is young and slender — all legs and ears — with bold stripes, four
  // white socks, a small white chin and a black collar with a round tag. At
  // scale 0.82 on the standard torso he read as a small STOCKY cat in the eye
  // check, so the torso itself is narrower (0.8 of the width) and the legs are
  // longer again (1.35). The tail and the body's LENGTH are left alone, so the
  // tail stays long for him. The DEPTH is left alone too, on purpose: in the
  // stalk and the sit a standard cat's belly and rump are what touch the
  // ground, and a shallower torso would rest 2.4cm above it there — a hover.
  // The birthday kitten: a calico kit on Digit's young frame,
  // smaller again (scale 0.7 of a grown cat since 2026-11-28: Digit is 0.82, a role kit 0.6; a bare model NOT lower: below about 0.697 her head's lowest point falls under houseplan.js HEAD_CLEAR 0.33 and the Old House ledge guards, houseguards.test.js, stop being right for her; the role kit goes lower and houseplan.js faceReach scales the head's clearance for her), her head bigger and her tail shorter for her body as the
  // lost kitten's are (kitten.js KITTEN_LOOK, gentler: `kit` [head, tail]),
  // with a red ribbon bow on her head (bow: off under a hat).
  ribbonkit: { base: 0xf0ead8, belly: 0xf8f4e8, accent: 0xd88030, scale: 0.7, patches: true, calicoMore: true, patch2: 0x2e2a2a, ears: 1.25, legLen: 1.1, body: [0.82, 1, 1], bow: true, kit: [1.15, 0.8] },
  digit:     { base: 0x7a6248, belly: 0xc8b090, accent: 0x2a2018, scale: 0.82, stripes: true, headStripes: true, socks: true, chin: true, ears: 1.25, legLen: 1.35, body: [0.8, 1, 1], tagCollar: true },
};
// Optional coat flags, all off unless a row sets them. They exist for the
// family cats, who are drawn from photos rather than from a breed:
//   whiteLegs   — limbs take `belly`, not the point colour (a cat in
//                 white stockings rather than white feet).
//   socks       — paws are WHITE_FUR whatever `belly` is: four white socks on
//                 a cat whose underside is not white.
//   band        — a `belly` band across the shoulders, painted over the
//                 stripes (see coat.js).
//   headStripes — three thin `accent` stripes up the forehead: the tabby "M"
//                 as D2 and Digit wear it (true), or 'M': the letter itself,
//                 two legs and a V (the tabby, zeetoo, a custom striped cat).
//   chin        — a small WHITE_FUR patch under the muzzle.
//   ears        — ear-cone scale, default 1. Baked into the cone, not the mesh,
//                 because the animator owns the ears' rotation.
//   legLen      — leg length factor, default 1. The cat is lifted to keep its
//                 paws on the ground; see the block at the end of buildCat.
//   body        — [x, y, z] factors on the torso ellipsoid, default [1, 1, 1].
//                 Width, depth, length. Everything shaped by the torso follows
//                 it — markings, the belly, the animator's base body scale and
//                 the body- and back-slot accessories; see BODY_SCALE. A y
//                 below 1 lifts the belly off the ground in the stalk and the
//                 sit (the poses where a standard cat's torso is the low point)
//                 — catmodel.test.js's grounding tests will say so.
//   eyeColor    — eye hex; default EYE_COLORS[breed] (a look's row sets it).
//   headPatch   — hex of the skull patch when `patches` is set, default the
//                 calico orange 0xd88030.
//   tailFluff   — factor on every tail link and joint radius, default 1 (the
//                 root ball is unchanged). Long fur thickens the tail with it;
//                 a plumed tail (below) ignores it, so long fur's 1.3 now
//                 only selects the full plume (tailFluff > 1).
//   tailPlume   — 0..1, how much of the plume (torso.js PLUME) the tail has:
//                 fuller all along, widest at 40%, a soft tip. Default derived
//                 from the row: tailFluff > 1 (the builder's long fur) 1,
//                 fluffy 0.5, else 0. 0 is today's taper exactly. D2 sets 0:
//                 her tail is drawn from photos and signed off.
//   bib         — a belly-coloured chest bib (see coat.js).
//   tagCollar   — a built-in black collar with a round silver tag, drawn only
//                 when no collar accessory is worn (never two collars).
//   faceSheen   — face definition for a black cat (see DARK_FACE): a lit sheen
//                 on the muzzle and cheeks, glossy fur on the skull, eyes with
//                 a little glow and a bigger catchlight. Default: on when the
//                 head and the muzzle are both near-black (darkFace()), so the
//                 black cat, a custom black cat and a black clan coat get it
//                 and Robbie (white muzzle) does not.
// The cape's cloth lives in cape.js (a leaf module, so backitems.js can read
// it without importing this file); re-exported for existing imports.
export { CAPE, CAPE_SIT, CAPE_TIE, capePoint, capeGeometry };
// For the lazy suit kit (src/cat/suitkit.js): it takes the cat's own pieces from here, so the build keeps them in this chunk
// and does not split them out for the kit to share (teleport gates M2: that split cost the start-up download 1.7 kB).
export { SKULL, PAW_HALF, TORSO } from './torso.js';
export { backAnchor, placeOnBack, seatedAnchor } from './backitems.js';
export { DARK_FACE, darkFace, EAR_SHAPE, TAIL_ROOT_EASE, NOSE, MOUTH, noseHex, POINT_MASK, faceHex, CAT_MUZZLE } from './catface.js';
export { registerSuitKit, suitKit, effectiveWear } from '../suithook.js';

// Hagrid's russet feathers, shared with coatColor so his map dot matches.
const HAGRID_FEATHER = HEN.FEATHER;

// Hagrid's neck items (Task 8, R12). Today's neck items hung round an
// imaginary upright neck; the new neck leans back from under the skull into
// the breast (about 48° at the collar), so the rings (collar, scarf, the
// streamer scarf's band) go round it at HEN_*_U along it, and the front pieces
// (bow tie, necktie, bandana, the scarf's tail, the streamers) sit on its
// front surface at their own height. A ring square to the neck stands up
// behind his head like a sash, so each is leaned HEN_RING_LEAN back toward
// level; leaned, a ring needs R/cos(lean) to clear a neck of radius R, so
// each is a size up (collar 0.135, scarf ×1.3, streamer band 0.155).
const HEN_COLLAR_U = 0.5;
const HEN_SCARF_U = 0.45;
const HEN_RING_LEAN = 0.4;
const HEN_SCARF_LEAN = 0.25; // higher up, a leaned scarf's front would rise into his throat
const _Z = new THREE.Vector3(0, 0, 1);
const _X = new THREE.Vector3(1, 0, 0);

// The ring round the neck at u: its centre, its axis (the neck's downward
// tangent leaned toward straight down) and its front (perpendicular to the
// axis, forward and down).
function neckRing(/** @type {number} */ u, lean = HEN_RING_LEAN) {
  const { centre, tangent } = henNeckAt(u);
  const axis = tangent.clone().applyAxisAngle(_X, lean);
  const front = new THREE.Vector3(0, -axis.z, axis.y);
  if (front.z > 0) front.negate();
  return { centre, axis, front };
}

// Turn `obj` so its local +z (a torus's axis) is the ring's axis at u, and
// centre it there.
function ringTheNeck(/** @type {THREE.Object3D} */ obj, /** @type {number} */ u, lean = HEN_RING_LEAN) {
  const { centre, axis } = neckRing(u, lean);
  obj.rotation.set(0, 0, 0);
  obj.quaternion.setFromUnitVectors(_Z, axis);
  obj.position.copy(centre);
  return obj;
}

// Hagrid the chicken honors the cat parts contract so the animator, camera,
// and every interaction work unchanged: legs[0]/legs[1] are the real legs
// (the 4-beat gait's front pair is exactly a bipedal alternating step),
// legs[2]/legs[3] are hidden dummies, and the comb stands in for the ears.
//
// Body refinement, Task 8 (R10): a hen built from src/cat/hen.js's parts at
// today's size: the body (breast, hackles and both folded wings in one
// vertex-coloured mesh, so the animator's squash, nap and fluff carry them);
// in the head group the skull and neck (one mesh, first child), the beak, the
// wattles, the comb's front and back halves (earL/earR) and two eyes; seven
// tail feathers in three meshes, all on tailPivots[0] (nap turns each nested
// pivot by 0.55, so feathers on pivots 1 and 2 would fan apart); per leg a
// feathery thigh with a scaly shank (first child) and a foot (userData.paw).
// 15 meshes bare, one shared vertex-coloured material plus the plain beak.
function buildChicken(accessories = /** @type {Partial<Record<'collar' | 'head' | 'face' | 'neck' | 'body' | 'back' | 'feet', string | null>>} */ ({ collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null })) {
  const g = new THREE.Group();
  const painted = litMaterial(0xffffff, { vertexColors: true });

  const body = new THREE.Mesh(henBodyGeometry(), painted);
  body.position.y = HEN_BODY.Y;
  body.scale.set(.../** @type {[number, number, number]} */ (HEN_BODY.SCALE));
  g.add(body);

  const head = new THREE.Group();
  const skullNeck = new THREE.Mesh(henSkullNeckGeometry(), painted);
  head.add(skullNeck);
  head.userData.neckBase = [...skullNeck.geometry.userData.neckBase];
  const beak = new THREE.Mesh(henBeakGeometry(), mat(HEN.BEAK));
  head.add(beak);
  const wattles = new THREE.Mesh(henWattlesGeometry(), painted);
  wattles.name = 'wattles';
  head.add(wattles);
  // the comb's halves stand in for the ears; their geometry is counter-rolled
  // by the resting ear roll, so at rest (±REST) the crest stands upright
  const [combFront, combBack] = henCombHalves();
  const earL = new THREE.Mesh(combFront, painted);
  const earR = new THREE.Mesh(combBack, painted);
  for (const [ear, s] of /** @type {[any, number][]} */ ([[earL, 1], [earR, -1]])) {
    ear.position.set(.../** @type {[number, number, number]} */ (HEN_COMB.PIVOT));
    ear.rotation.z = s * HEN_COMB.REST;
    head.add(ear);
  }
  for (const side of [-1, 1]) {
    // today's eye spots, so face items are untouched; turned to look out of
    // the skull along its surface normal there
    const eye = new THREE.Mesh(henEyeGeometry(), painted);
    eye.position.set(side * 0.09, 0.03, -0.1);
    const [ax, ay, az] = HEN_SKULL;
    const n = new THREE.Vector3(eye.position.x / (ax * ax), eye.position.y / (ay * ay), eye.position.z / (az * az)).normalize();
    eye.quaternion.setFromUnitVectors(_Z, n);
    head.add(eye);
  }
  head.position.set(0, 0.78, -0.28);
  g.add(head);

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(new THREE.Mesh(henShankGeometry(), painted));
    const foot = new THREE.Mesh(henFootGeometry(), painted);
    foot.position.set(0, HEN_LEG.FOOT_Y, 0);
    leg.add(foot);
    leg.userData.paw = foot;
    leg.position.set(side * 0.1, 0.3, 0.02);
    g.add(leg);
    legs.push(leg);
  }
  for (let i = 0; i < 2; i++) legs.push(new THREE.Group()); // hidden gait dummies

  // tail: the standard pivot chain (3 live pivots + 2 dummies); all seven
  // feathers hang on the first, so nap's per-pivot wrap turns the fan whole
  const tail = new THREE.Group();
  const tailPivots = [];
  let parent = tail;
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.position.z = i === 0 ? 0 : 0.05;
    parent.add(pivot);
    tailPivots.push(pivot);
    parent = pivot;
  }
  for (const geo of henTailGeometries()) tailPivots[0].add(new THREE.Mesh(geo, painted));
  for (let i = 0; i < 2; i++) tailPivots.push(new THREE.Group()); // pivot-count dummies
  tail.position.set(0, 0.51, 0.32); // = base.tailAnchor: the animator carries it with the body
  tail.rotation.x = -0.6;
  g.add(tail);

  // accessories fit a chicken just fine (a chicken in a bell collar, especially) —
  // but only head/face/neck items: a chicken has no torso, shoulders, or paws
  // worth dressing, so body/back/feet items are skipped outright below rather
  // than crammed onto a bird frame.
  if (accessories.collar) {
    // the ring goes square round the neck; the charm hangs at its front
    const { axis, front } = neckRing(HEN_COLLAR_U);
    const q = new THREE.Quaternion().setFromUnitVectors(_Z, axis);
    const charm = front.clone().multiplyScalar(0.17).addScaledVector(axis, 0.01).applyQuaternion(q.clone().invert());
    const collar = buildCollar(accessories.collar, 0.135, 0.024, charm);
    /** @type {THREE.Object3D} */ (collar.getObjectByName('collarRing')).rotation.set(0, 0, 0);
    // the charms are built facing forward (-z) in the head's frame: undo the
    // ring's turn on each, about the charm's spot, so the tag, star and heart
    // still face forward rather than down the neck
    const qInv = q.clone().invert();
    for (const piece of collar.children) {
      if (piece.name === 'collarRing') continue;
      piece.position.sub(charm).applyQuaternion(qInv).add(charm);
      piece.quaternion.premultiply(qInv);
    }
    head.add(ringTheNeck(collar, HEN_COLLAR_U));
  }

  // head: hats sit between the comb and the beak, scaled down for a chicken skull
  if (accessories.head === 'crown') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = ball(0.024, [0xf2a0c0, 0xf2e04e, 0xffffff][i % 3], 1, 1, 1, 5, 4);
      petal.position.set(Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.06);
      head.add(petal);
    }
  } else if (accessories.head === 'tophat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 10), mat(HAT_BLACK));
    brim.position.set(0, 0.19, 0);
    head.add(brim);
    const crownPart = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 10), mat(HAT_BLACK));
    crownPart.position.set(0, 0.24, 0);
    head.add(crownPart);
  } else if (accessories.head === 'beanie') {
    // low enough that the cap's faceted underside meets the skull all round
    // the comb's base, so no red shows in a gap between them
    const cap = ball(0.11, BEANIE_COLOR, 1, 0.65, 1, 8, 6);
    cap.position.set(0, 0.19, 0);
    head.add(cap);
    const pompom = ball(0.026, 0xf5f5f5, 1, 1, 1, 6, 5);
    pompom.position.set(0, 0.27, 0);
    head.add(pompom);
  } else if (accessories.head === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 10), mat(WIZARD_COLOR));
    brim.position.set(0, 0.19, 0);
    head.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 10), mat(WIZARD_COLOR));
    cone.position.set(0, 0.28, 0);
    cone.rotation.z = 0.12;
    head.add(cone);
    const star = ball(0.016, 0xf2c14e, 1, 1, 0.5, 5, 4);
    star.position.set(0.04, 0.25, -0.05);
    head.add(star);
  }

  // face: glasses fitted to his side-set eyes, each rim facing out of the
  // skull over its eye, the bridge arcing over the beak's root (glasses.js;
  // polish-catlooks 2026-11-02: the old forward-facing rings were edge-on to
  // anyone looking at his eyes, so they never showed)
  if (accessories.face === 'glasses' || accessories.face === 'sunglasses') {
    for (const m of /** @type {any[]} */ (buildGlasses(accessories.face, GLASSES.hen))) head.add(m);
  } else if (accessories.face === 'monocle') {
    // polish-catlooks (2026-11-02): the rim as thick as the glasses' frames
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, GLASSES.hen.tube, 6, 10), mat(GLASSES_FRAME));
    rim.position.set(0.09, 0.03, -0.1);
    head.add(rim);
    for (let i = 0; i < 2; i++) {
      const link = ball(0.006, GLASSES_FRAME, 1, 1, 1, 4, 3);
      link.position.set(0.105 + i * 0.01, 0 - i * 0.024, -0.09);
      head.add(link);
    }
  } else if (accessories.face === 'eyepatch') {
    const patch = ball(0.032, HAT_BLACK, 1, 1, 0.4, 8, 6);
    patch.position.set(0.09, 0.03, -0.105);
    head.add(patch);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.006, 6, 14), mat(HAT_BLACK));
    band.rotation.x = Math.PI / 2 - 0.25;
    band.rotation.z = 0.2;
    band.position.set(0, 0.05, 0);
    head.add(band);
  }

  // neck: on the new neck's front, just below the wattles — a chicken in a
  // bowtie is the joke. Each front piece sits at its own height against the
  // neck's front surface (henNeckFrontZ); the scarf's band rings the neck.
  const KNOT_Y = -0.16;
  const knotZ = henNeckFrontZ(KNOT_Y);
  if (accessories.neck === 'bandana') {
    // the triangle's top face spans z -0.12..+0.06 about its centre: its back
    // edge goes just in front of the neck
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.15, 3), mat(0x3a6ea5));
    tri.rotation.x = Math.PI;
    tri.position.set(0, -0.21, henNeckFrontZ(-0.135) - 0.066);
    head.add(tri);
  } else if (accessories.neck === 'necktie') {
    const knot = ball(0.022, NECKTIE_COLOR, 1, 0.8, 0.8, 6, 5);
    knot.position.set(0, KNOT_Y, knotZ - 0.03);
    head.add(knot);
    // the blade lies down the breast, which slopes forward under the neck
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 4), mat(NECKTIE_COLOR));
    blade.rotation.x = Math.PI + 0.5;
    blade.position.set(0, KNOT_Y - 0.085, knotZ - 0.06);
    head.add(blade);
  } else if (accessories.neck === 'bowtie') {
    // each wing's base reaches 0.04 behind its centre: they stand clear of
    // the neck, the knot between them
    const knot = ball(0.02, BOWTIE_COLOR, 1, 1, 1, 6, 5);
    knot.position.set(0, KNOT_Y, knotZ - 0.037);
    head.add(knot);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.04, 3), mat(BOWTIE_COLOR));
      wing.rotation.z = -side * (Math.PI / 2);
      wing.position.set(side * 0.04, KNOT_Y, knotZ - 0.045);
      head.add(wing);
    }
  } else if (accessories.neck === 'scarf') {
    // today's band, a size up so it clears the neck, round it
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.024, 6, 12), mat(SCARF_COLOR));
    band.scale.setScalar(1.3);
    head.add(ringTheNeck(band, HEN_SCARF_U, HEN_SCARF_LEAN));
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.015), mat(SCARF_COLOR));
    // the loose end hangs from the ring's front down onto the breast
    tail.position.set(0.04, -0.22, -0.045);
    tail.rotation.set(0.5, 0, 0.15);
    head.add(tail);
  }

  // visit prizes (collar prizes go through buildCollar above)
  // The rings sit ON his head (skull top ~0.137, ~0.10-0.12 under the ring),
  // round the comb, which pokes up through the middle like a real crown's.
  addPrizeHead(head, accessories.head, { k: 0.82, y: 0.2, rx: 0.09, rz: 0.06, ringY: 0.115 });
  // found outfits (foundhead.js, foundface.js, foundneck.js), at the same anchors
  let foundFrom = head.children.length;
  addFoundHenHead(head, accessories.head, { k: 0.82, y: 0.2, rx: 0.09, rz: 0.06, ringY: 0.115 });
  tagFound(head.children.slice(foundFrom), accessories.head);
  addSuit(accessories.head, 'helmet', (kit, look) => kit.henHelmet(head, { look }));
  addPrizeFace(head, accessories.face, { k: 0.75, x: 0.09, y: 0.03, z: -0.1, starZ: -0.112, skull: [0.13, 0.13, 0.13] });
  foundFrom = head.children.length;
  addFoundFace(head, accessories.face, { k: 0.75, x: 0.09, y: 0.03, z: -0.1, starZ: -0.112, skull: [0.13, 0.13, 0.13] });
  tagFound(head.children.slice(foundFrom), accessories.face);
  // the streamer scarf: its band and stripe ring the neck like the scarf; its
  // streamers hang in front of the breast. A found neck piece goes in with
  // them, so its tori are re-rung the same way.
  const prizeNeck = new THREE.Group();
  addPrizeNeck(prizeNeck, accessories.neck, { k: 0.67, y: -0.11, z: -0.03, ringR: 0.155 });
  foundFrom = prizeNeck.children.length;
  addFoundNeck(prizeNeck, accessories.neck, { k: 0.67, y: -0.11, z: -0.03, ringR: 0.155, tilt: NECK_RING_TILT });
  tagFound(prizeNeck.children.slice(foundFrom), accessories.neck);
  let rings = 0;
  for (const piece of [...prizeNeck.children]) {
    if (piece.geometry.type === 'TorusGeometry') {
      ringTheNeck(piece, HEN_SCARF_U - 0.06 * rings++, HEN_SCARF_LEAN);
    }
    head.add(piece);
  }

  // body/back/feet: no torso, shoulders, or paw-shells worth dressing on a
  // bird frame — every item in those slots is skipped here rather than
  // rendered floating or mis-anchored.

  // Never merged. render/mergeprops.js welds a top-level child's leaves into
  // one mesh per material, and animator.js drives THIS rig by the references
  // in userData.parts — a merged leg is a leg the animator still holds a
  // pointer to and the scene no longer contains. walk.js already runs the
  // merge before any cat exists, so this flag is belt-and-braces for a harness
  // or a future caller that does not.
  g.userData.noMerge = true;
  addCatRim([painted]); // polish-catlight: his feathers share the light sky rim
  g.userData.breed = 'hagrid';
  g.userData.parts = { body, head, tail, tailPivots, legs, earL, earR, whiskers: [] };
  // combGive (R11): the animator damps his comb's ear writes about the rest to
  // a quarter, so a twitch is a wobble and the fight's ear-pin never splits it.
  // tailAnchor: the tail's resting spot, which the animator carries with the
  // posed body so the fan's root stays in his back (nap drops and squashes it).
  g.userData.base = { bodyY: HEN_BODY.Y, bodyScale: [...HEN_BODY.SCALE], headPos: [0, 0.78, -0.28], tailRotX: -0.6, combGive: 0.25, tailAnchor: [0, 0.51, 0.32] };
  return tintWorn(g, accessories); // his shop hat's chosen colour (src/shoptints.js)
}

// Where the camera looks on a cat: the head, plus the 4 cm the old 0.6 sat above
// the old head (0.56). Follows the head if the body is reshaped again.
export const CAT_LOOK_Y = HEAD.POS[1] + 0.04;

// -----------------------------------------------------------------------------
// THE UNDERSIDE (Task 6): belly, chest and, on a fluffy cat, the ruff (ruff.js), merged
// into one vertex-coloured geometry in TORSO-LOCAL space (the body mesh's own
// frame: less (0, CENTRE_Y, 0), divided by the body scale), so it is hung on
// the torso and posed with it. Each part is authored in the cat's frame
// exactly as the separate meshes were, then carried into the torso's.
// `f` is STYLE.body (Digit's narrow frame). userData.ranges gives each part's
// vertex range; userData.chestCentre the chest's centre, torso-local.
// A simple build rounds the belly and chest at 12×8 (the triangle cap).
const underSeams = new Map();
const chestBlends = new Map();
const IDENTITY16 = Object.freeze([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** @param {StyleRow} s @param {ReturnType<typeof coatFromStyle>} coat @param {{ simple?: boolean, tufts?: { plan: ReturnType<typeof tuftPlan>, seed: number }, neck?: { skullColourAt: (x: number, y: number, z: number, out: THREE.Color) => unknown, bare: boolean } }} [opts] */ export function undersideGeometry(s, coat, f = [1, 1, 1], opts = {}) {
  const [fx, fy, fz] = f;
  const BS = [TORSO.SCALE[0] * fx, TORSO.SCALE[1] * fy, TORSO.SCALE[2] * fz];
  const [w, h] = opts.simple ? [12, 8] : [BALL_W, BALL_H];
  const toTorso = (/** @type {THREE.BufferGeometry} */ geo) => geo.translate(0, -TORSO.CENTRE_Y, 0).scale(1 / BS[0], 1 / BS[1], 1 / BS[2]);
  // The chest and belly ease from their pale front into the coat painted under
  // them (polish-catlooks, 2026-11-02; coat.js undersideColourAt), instead of
  // one solid colour with a hard disc edge. Per vertex: its direction from the
  // part's centre (cat frame) against the part's front axis, and the coat under
  // it. The coat is painted by UNDEFORMED torso direction, so the vertex's
  // torso-local direction is carried back through the deformation exactly
  // (torsoUnitAt), not just normalised: the deformation bends directions by up
  // to ~6° under the chest and belly, enough to shift a tabby band under the
  // rim (a band is ~25° wide, its edge ~4°).
  /** @param {THREE.BufferGeometry} geo @param {THREE.ColorRepresentation} hex @param {readonly number[]} centre @param {ArrayLike<number>} front @param {{ inner: number, outer: number }} band */ const eased = (geo, hex, centre, front, band) => {
    geo.deleteAttribute('uv');
    const p = geo.attributes.position;
    const c = new THREE.Color();
    const col = new Float32Array(p.count * 3);
    const local = [0, 0, 0], unit = [0, 0, 0], dir = [0, 0, 0], fromCentre = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      local[0] = p.getX(i); local[1] = p.getY(i); local[2] = p.getZ(i);
      fromCentre.set(local[0] * BS[0] - centre[0], local[1] * BS[1] + TORSO.CENTRE_Y - centre[1], local[2] * BS[2] - centre[2]).normalize();
      undersideColourAt(coat, hex, fromCentre.toArray(dir), torsoUnitAt(local, unit), c, front, band);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };
  const bellyAt = /** @type {[number, number, number]} */ ([0, TORSO.CENTRE_Y - 0.08 * fy, -0.06 * fz]);
  const chestAt = /** @type {[number, number, number]} */ ([0, TORSO.CENTRE_Y + CHEST.DY, CHEST.Z * fz]);
  const parts = {
    belly: eased(toTorso(new THREE.SphereGeometry(0.26, w, h).scale(0.74 * fx, 0.58 * fy, 0.95 * fz)
      .translate(...bellyAt)), s.belly, bellyAt, UNDER_FRONT.belly, BELLY_BLEND),
    chest: eased(toTorso(new THREE.SphereGeometry(CHEST.R, w, h).scale(CHEST.SCALE[0] * fx, CHEST.SCALE[1], CHEST.SCALE[2])
      .translate(...chestAt)), coat.chest, chestAt, UNDER_FRONT.chest, UNDER_BLEND),
  };
  if (s.fluffy) {
    // a small bib under the chin, jaw fluff and a fringe (ruff.js), already
    // vertex-coloured and without uv
    /** @type {Record<string, THREE.BufferGeometry>} */ (parts).ruff = toTorso(ruffGeometry(s, opts.simple));
  }
  // The neck (cat realism B1, neck.js): full builds only. Its points are laid
  // by layNeck (buildCat, then the animator every frame); here it gets its
  // colours: ring 0 the coat (the chest's colour under the throat), ring 4
  // the skull's, the rings between eased from one to the other.
  let loops = /** @type {ReturnType<typeof neckLoops> | null} */ (null), neckCol = /** @type {Float32Array | null} */ (null);
  if (!opts.simple && opts.neck) {
    loops = neckLoops(!!opts.neck.bare);
    const N = NECK.AROUND;
    neckCol = new Float32Array(NECK_RINGS * N * 3);
    const from = new THREE.Color(), to = new THREE.Color(), chest = new THREE.Color(coat.chest), c = new THREE.Color();
    for (let j = 0; j < N; j++) {
      const up = Math.cos((j / N) * Math.PI * 2); // 1 at the nape, -1 at the throat; the pale bib on the throat only (NECK.BIB)
      const k = Math.min(1, Math.max(0, (-up - NECK.BIB[0]) / NECK.BIB[1]));
      coatColourAt(coat, [loops.bu[j * 3], loops.bu[j * 3 + 1], loops.bu[j * 3 + 2]], from).lerp(chest, k * k * (3 - 2 * k));
      opts.neck.skullColourAt(loops.h[j * 3], loops.h[j * 3 + 1], loops.h[j * 3 + 2], to);
      for (let i = 0; i < NECK_RINGS; i++) c.lerpColors(from, to, i / (NECK_RINGS - 1)).toArray(neckCol, (i * N + j) * 3);
    }
  }
  const ranges = /** @type {Record<string, number[]>} */ ({});
  let at = 0;
  for (const [k, geo] of Object.entries(parts)) {
    const n = geo.attributes.position.count;
    ranges[k] = [at, at + n];
    at += n;
  }
  const geo = mergeGeometries(Object.values(parts));
  for (const p of Object.values(parts)) p.dispose();
  // The chest is drawn into the torso round its rim (cat realism B11, torso.js
  // CHEST_BLEND). The points that now lie within CHEST_BLEND.rim[0] of the
  // torso wear the coat painted under them, easing back to their own colour
  // by rim[1] out: more of the chest lies flush with the torso than did, and
  // a pale point lying flush would be a pale edge. The shape is worked out
  // once for each body shape and build, then copied; the colours are each coat's.
  const seamKey = `${f}|${+!!opts.simple}`;
  {
    const [c0, c1] = ranges.chest, col = geo.attributes.color.array, c = new THREE.Color();
    const [r0, r1] = CHEST_BLEND.rim;
    let blend = chestBlends.get(seamKey);
    if (!blend) {
      const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, rim = /** @type {number[]} */ ([]);
      blendIntoTorso(pos, c0, c1, BS, undefined, undefined, (i, out, unit) => { if (out > 0 && out < r1) rim.push(i, out, unit[0], unit[1], unit[2]); }, undefined, CHEST_BLEND.floor[+!!opts.simple]);
      weldedNormals(pos, nor, /** @type {THREE.BufferAttribute} */ (geo.index).array, c0, c1);
      blend = { pos: pos.slice(c0 * 3, c1 * 3), nor: nor.slice(c0 * 3, c1 * 3), rim };
      chestBlends.set(seamKey, blend);
    } else {
      geo.attributes.position.array.set(blend.pos, c0 * 3);
      geo.attributes.normal.array.set(blend.nor, c0 * 3);
    }
    const { rim } = blend, unit = [0, 0, 0];
    for (let k = 0; k < rim.length; k += 5) {
      const i = rim[k], x = Math.max(0, (rim[k + 1] - r0) / (r1 - r0)), t = x * x * (3 - 2 * x);
      unit[0] = rim[k + 2]; unit[1] = rim[k + 3]; unit[2] = rim[k + 4];
      coatColourAt(coat, unit, c);
      col[i * 3] = c.r + (col[i * 3] - c.r) * t; col[i * 3 + 1] = c.g + (col[i * 3 + 1] - c.g) * t; col[i * 3 + 2] = c.b + (col[i * 3 + 2] - c.b) * t;
    }
  }
  // The sitting underside's colours (animator.js sinkChest): a chest or belly
  // point built at torso-local (x, y, z) that now lies over the torso's
  // undeformed direction `unit` keeps its own share of the pale front and
  // takes the coat painted under where it sits now.
  {
    const dir = [0, 0, 0], v = new THREE.Vector3();
    const at = (/** @type {readonly number[]} */ centre, /** @type {THREE.ColorRepresentation} */ hex, /** @type {ArrayLike<number>} */ front, /** @type {{ inner: number, outer: number }} */ band) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {ArrayLike<number>} */ unit, /** @type {THREE.Color} */ out) => {
      v.set(x * BS[0] - centre[0], y * BS[1] + TORSO.CENTRE_Y - centre[1], z * BS[2] - centre[2]).normalize();
      dir[0] = v.x; dir[1] = v.y; dir[2] = v.z;
      return undersideColourAt(coat, hex, dir, unit, out, front, band);
    };
    geo.userData.blendFloor = CHEST_BLEND.floor[+!!opts.simple];
    geo.userData.sitColourAt = { chest: at(chestAt, coat.chest, UNDER_FRONT.chest, UNDER_BLEND), belly: at(bellyAt, s.belly, UNDER_FRONT.belly, BELLY_BLEND) };
  }
  // The seams (cat realism A4, torso.js SEAM): the belly's and the chest's
  // normals flow into the torso's where they meet it (the ruff keeps its own).
  // Worked out once for each body shape and build, then copied.
  let seamed = underSeams.get(seamKey);
  if (!seamed) {
    seamed = seamNormals(geo.attributes.position.array, geo.attributes.normal.array.slice(0, ranges.chest[1] * 3), IDENTITY16, BS, SEAM.underReach, ranges.belly[0], ranges.chest[1]);
    underSeams.set(seamKey, seamed);
  }
  geo.attributes.normal.array.set(seamed);
  // The chest's small clumps (cat realism B7, tufts.js): short fur and kittens.
  if (opts.tufts) {
    const t = appendTufts(geo, chestTufts(s, coat, f, BS, opts.tufts.plan, opts.tufts.seed));
    if (t) ranges.tufts = [t.start, t.start + t.count];
  }
  if (loops) {
    const start = addNeck(geo, neckCol);
    ranges.neck = [start, start + NECK_RINGS * NECK.AROUND];
    geo.userData.neck = { start, around: NECK.AROUND, napeTo: Math.floor(NECK.AROUND / 6), loops };
    geo.userData.resend = false; // animator.js sinkChest / fitNeckSkin
  }
  geo.userData.ranges = ranges;
  geo.userData.chestCentre = [0, CHEST.DY / BS[1], CHEST.Z * fz / BS[2]];
  // the chest and belly balls as ellipsoids in the cat's resting frame (cape.js
  // layCapeTie keeps the cape's front bands and clasp out of them)
  geo.userData.balls = [
    { at: chestAt, r: [CHEST.R * CHEST.SCALE[0] * fx, CHEST.R * CHEST.SCALE[1], CHEST.R * CHEST.SCALE[2]] },
    { at: bellyAt, r: [0.26 * 0.74 * fx, 0.26 * 0.58 * fy, 0.26 * 0.95 * fz] },
  ];
  if (s.fluffy) {
    // the ruff's bib and jaw fluff (ruff.js RUFF), the jaw's roll covered by a
    // round-ish ball; the fringe hangs inside the bib's and chest's reach
    const { AT, BIB, JAW } = RUFF;
    geo.userData.balls.push(
      { at: [AT[0] + BIB.OFF[0], AT[1] + BIB.OFF[1], AT[2] + BIB.OFF[2]], r: BIB.SCALE.map((k) => BIB.R * k) },
      ...[-1, 1].map((side) => ({ at: [side * JAW.X, AT[1] + JAW.Y, AT[2] + JAW.Z], r: [JAW.R * 0.85, JAW.R, JAW.R * 0.85] })));
  }
  return geo;
}

// The corner map draws a remote sibling's dot in their cat's main coat colour.
// Hagrid has no STYLE entry (he is built by buildChicken), so he is named here.
export function coatColor(/** @type {string} */ breed, look = /** @type {import('../types/save.js').CatLook | null} */ (null)) {
  if (look != null) return COATS[sanitizeLook(look).coat].hex;
  if (breed === 'hagrid') return HAGRID_FEATHER;
  return (Object.hasOwn(STYLE, breed) ? STYLE[/** @type {keyof typeof STYLE} */ (breed)] : STYLE.tabby).base;
}


// A copy of a breed's STYLE row (read-only: tests build a cat from a variant).
export const catStyle = (/** @type {string} */ breed) => Object.freeze({ ...(/** @type {Record<string, StyleRow>} */ (STYLE))[breed] });

/** @typedef {Partial<Record<'collar' | 'head' | 'face' | 'neck' | 'body' | 'back' | 'feet', string | null>>} Accessories */
/** @typedef {{ style?: object | null, look?: unknown, simple?: boolean, kitten?: boolean, scars?: readonly unknown[] }} BuildOpts */
/** @typedef {ReturnType<typeof startCat>} CatBase */
// Everything buildCat needs before the head: the style row, the torso with its coat, tufts and underside.
/** @param {string} breed @param {Accessories} accessories @param {BuildOpts} opts */ function startCat(breed, accessories, opts) {
  // opts.style (Clan Life Part 1): a whole STYLE-shaped row, e.g. a clan coat
  // (clancast.js CLAN_COATS). Everything below reads `s`, so the row paints the
  // coat, points, paws, tail and markings and sets g.scale; `breed` still picks
  // the eyes. With a style, STYLE[breed] is never read. Without one, nothing
  // changes (the golden test pins it). The cat builder's lookToStyle(look)
  // will come in through this same seam.
  // opts.look (the cat builder): a Look, used when opts.style is absent. It is
  // turned into a frozen style row by lookToStyle, so buildCat only ever reads
  // `s`, never writes it. `breed` stays userData.breed; the row, not the
  // breed, supplies the eyes (eyeColor), skull patch (headPatch) and tail
  // fluff (tailFluff).
  const s = /** @type {StyleRow} */ (opts.style ?? (opts.look != null ? lookToStyle(opts.look) : /** @type {Record<string, StyleRow>} */ (STYLE)[breed]));
  const g = new THREE.Group();
  const pointColor = s.points ? s.accent : s.base;

  // body: the torso mesh (an undeformed unit sphere shaped by torsoGeometry), with the belly and chest on it
  //
  // STYLE.body reshapes the torso for one cat (Digit's narrow kitten frame).
  // BODY_SCALE is the ONE place that shape lives, and everything that has to
  // match the torso reads it rather than the bare TORSO.SCALE: the body
  // mesh, the markings (they are patches of the host sphere, so they take the
  // body's scale from the scene graph), userData.base.bodyScale (the animator
  // rewrites body.scale from it every frame — miss it and the cat is reset to
  // the standard torso on the first frame) and the belly below. Body- and
  // back-slot accessories take fx/fy/fz too. With no `body` the factors are
  // exactly 1, so a standard breed's scale is TORSO.SCALE untouched.
  const BODY_R = TORSO.R;
  const [fx, fy, fz0] = s.body ?? [1, 1, 1];
  const fz = fz0 * PROPORTION.body; // B3: 1 unless the picture harness sets it
  const BODY_SCALE = [TORSO.SCALE[0] * fx, TORSO.SCALE[1] * fy, TORSO.SCALE[2] * fz];
  // A balloon's tie, authored on the old torso, re-placed on the new one at
  // the same distance from the fur (torso.js torsoRetarget).
  const onBack = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => torsoRetarget([x, y, z], [fx, fy, fz]);
  // Neck items, the neck prize and the collar sit NECK_FORWARD ahead of where
  // they sat on the old torso. A fluffy cat's rest on its small bib, at a
  // tabby's spot (NECK_FLUFFY).
  const neckZ = NECK_FORWARD + (s.fluffy ? NECK_FLUFFY.forward : 0);
  const neckY = s.fluffy ? -NECK_FLUFFY.drop : 0;
  // The coat is painted into the torso's vertex colours (coat.js): tabby
  // bands, the calico's patches, Robbie's bib and flanks, D2's shoulder band.
  // White material, so a painted base is exactly today's material colour.
  // Coat detail (cat realism A5, coat.js COAT_DETAIL): not on the four family
  // cats, whose markings are drawn from their photos.
  const coatDetail = !(FAMILY_NOSE.has(breed) && opts.look == null);
  const coat = coatFromStyle(s, { detail: coatDetail });
  const body = new THREE.Mesh(
    paintCoat(torsoGeometry(BODY_R, .../** @type {[number, number]} */ (TORSO.SEG[opts.simple ? 'simple' : 'full'])), coat),
    litMaterial(0xffffff, { vertexColors: true }));
  body.scale.set(.../** @type {[number, number, number]} */ (BODY_SCALE));
  body.position.y = TORSO.CENTRE_Y;
  body.userData.coat = coat; // the limbs' tops blend from it (limbs.js)
  g.add(body);
  // Fur tufts (cat realism B7, tufts.js): locks of fur written into the meshes
  // the cat already has. Which regions grow them depends on what she wears.
  // opts.kitten (kitten.js): a kitten's short, even fuzz in place of her breed's fur.
  const tufts = { seed: tuftSeed(s), plan: tuftPlan(s, accessories, { simple: !!opts.simple, kitten: !!opts.kitten }) };
  // Hanging fur is kept off the ground where the body rests on it: the sit, the nap and the stalk.
  const legRise = LEGS.LEN * ((s.legLen ?? 1) - 1);
  const lowPoses = ['sit', 'tuck', 'crouch'].map((kind) => posedBody(kind, TORSO.CENTRE_Y + legRise, LEGS.HIP_Y + legRise, BODY_SCALE).elements);
  appendTufts(body.geometry, torsoTufts(s, coat, BODY_SCALE, tufts.plan, tufts.seed, lowPoses));
  // The underside: belly, chest and (fluffy cats) ruff, merged into ONE
  // vertex-coloured mesh hung on the torso, so it naps, sits and stretches with
  // it. The animator counter-yaws it (R4) so the chest stays under the chin.
  // The neck's head end wears the skull's colour: the point colour, or on a
  // pointed cat the mask's own shade at that spot (paintPointMask).
  const skullColourAt = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ out) => (s.points ? pointMaskAt(s, x, y, z, SKULL.R, out) : out.set(pointColor));
  const underside = new THREE.Mesh(
    undersideGeometry(s, coat, [fx, fy, fz], { ...opts, tufts, neck: { skullColourAt, bare: !accessories.body } }),
    litMaterial(0xffffff, { vertexColors: true }));
  underside.userData.underside = true;
  underside.userData.ranges = underside.geometry.userData.ranges;
  underside.userData.chestCentre = underside.geometry.userData.chestCentre;
  underside.userData.sitColourAt = underside.geometry.userData.sitColourAt;
  underside.userData.neck = underside.geometry.userData.neck; // full builds (neck.js)
  underside.userData.sunk = false; // the sit's chest (animator.js sinkChest); its rest copy is made the first time she sits
  underside.userData.chestRest = null;
  underside.userData.chestSink = null;
  body.add(underside);

  return { breed, accessories, opts, s, g, pointColor, BODY_R, fx, fy, fz, BODY_SCALE, onBack, neckZ, neckY, coatDetail, coat, body, tufts, underside };
}

/** @param {string} breed @param {{ style?: object | null, look?: unknown, simple?: boolean, kitten?: boolean, scars?: readonly unknown[] }} [opts] */ export function buildCat(breed, accessories = /** @type {Partial<Record<'collar' | 'head' | 'face' | 'neck' | 'body' | 'back' | 'feet', string | null>>} */ ({ collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null }), opts = {}) {
  if (breed === 'hagrid') return buildChicken(accessories);
  const c0 = startCat(breed, accessories, opts);
  const c1 = { ...c0, ...buildHead(c0) };
  const c2 = { ...c1, ...buildLegs(c1) };
  const c3 = { ...c2, ...buildTail(c2) };
  buildMarkings(c3);
  const c4 = { ...c3, ...wearHead(c3) };
  wearBody(c4);
  wearFeet(c4);
  const c5 = { ...c4, ...fitLegs(c4) };
  const { s, g, BODY_SCALE, body, underside, head, skull, muzzle, nose, eyes, cheeks, whiskers, legs, tail, tailPivots, plume, dy, hipY, bodyY } = c5;
  const headPos = [HEAD.POS[0], HEAD.POS[1] + dy, head.position.z];

  // The cape's clasp and front bands, laid once for the resting cat (the
  // animator re-lays them every frame): at rest the neck's carry is the identity.
  const tie = body.children.find((c) => c.userData.capeClasp);
  if (tie) {
    body.updateMatrix(); head.updateMatrix(); underside.updateMatrix();
    layCapeTie(tie, head.matrix, body.matrix, head.matrix, underside.matrix);
  }

  // The neck, laid for the resting cat (the animator re-lays it every frame);
  // its mesh's bounds are widened so it is never culled as the head moves.
  if (underside.userData.neck) {
    body.updateMatrix(); head.updateMatrix(); underside.updateMatrix();
    layNeck(underside.userData.neck, body.matrix, head.matrix, head.matrix, underside.matrix, underside.geometry);
    underside.geometry.computeBoundingSphere();
    /** @type {THREE.Sphere} */ (underside.geometry.boundingSphere).radius *= 1.5;
  }

  // polish-catlight: the fur catches a soft sky rim on the walk (rimlight.js).
  // Coat, limbs, paws, tail, skull, muzzle, cheeks, ears and the head's
  // markings; never the eyes, nose, inner ears, whiskers or accessories.
  addCatRim([
    body, underside, skull, muzzle, ...cheeks, head.userData.earL, head.userData.earR,
    ...legs.flatMap((leg) => [leg.children[0], leg.userData.paw]),
    ...[skull, muzzle].flatMap((h) => h.children.filter((c) => c.isMesh)),
  ].map((m) => m?.material), { dark: darkFace(s) });
  addCatRim(tailPivots.map((p) => p.children.find((c) => c.isMesh)?.material), { dark: darkFace(s), scale: RIM.tail });

  g.scale.setScalar(s.scale);
  // A kit (STYLE `kit`): her head and tail scaled; the animator reads the
  // head's scale for the neck and never writes either.
  if (s.kit) { head.scale.multiplyScalar(s.kit[0]); tail.scale.multiplyScalar(s.kit[1]); }
  // Never merged. render/mergeprops.js welds a top-level child's leaves into
  // one mesh per material, and animator.js drives THIS rig by the references
  // in userData.parts — a merged leg is a leg the animator still holds a
  // pointer to and the scene no longer contains. walk.js already runs the
  // merge before any cat exists, so this flag is belt-and-braces for a harness
  // or a future caller that does not.
  g.userData.noMerge = true;
  g.userData.breed = breed; if (opts.kitten || s.kit) g.userData.kitten = true; // kittens only: gait.js reads the flag as a truth test; a kitten's own motion reads it too (cat/kitnap.js)
  g.userData.parts = {
    body, head, tail, tailPivots, legs, underside,
    earL: head.userData.earL, earR: head.userData.earR, whiskers,
  };
  if (suitKit() && (suitPiece(accessories.head) || suitPiece(accessories.back))) g.userData.suitTick = /** @type {NonNullable<ReturnType<typeof suitKit>>} */ (suitKit()).tick;   // the suit's live parts (src/cat/suitkit.js)
  // hipY and legLift (the hip's rise over the reference rig the poses were
  // written for) and legReach (that rig's hip-to-sole drop) drive animator.js's
  // fitLongLegs; poseFit is the per-state correction applyPoseFit adds after it.
  g.userData.base = {
    bodyY, bodyScale: [...BODY_SCALE], headPos, tailRotX: TAIL.ROOT_TILT, tailCurl: TAIL.CURL,
    hipY, legLift: hipY - REF_RIG.HIP_Y, legReach: REF_RIG.REACH, poseFit: POSE_FIT,
    // polish-tails: a plumed tail lies along its own sit and nap curves, and
    // stalking droops its fuller first link (animator.js STALK_CARRIAGE).
    ...(plume > 0 && { tailPlume: plume, sitTail: lyingTail(SIT_TAIL, SIT_TAIL_PLUME, plume), napTail: lyingTail(NAP_TAIL, NAP_TAIL_PLUME, plume) }),
  };
  // opts.scars (fight moves and scars): scars.js render entries. Only a scarred
  // cat gets the scar mesh; without one, nothing here runs.
  if (opts.scars?.length) setCatScars(g, opts.scars);
  if (s.scarMark) g.userData.markReady = import('./scarmark.js').then((m) => m.setCatMark(g, s.scarMarks ?? s.scarMark)); // the builder's scar (customcats.js SCARS), drawn once its chunk is in
  return tintWorn(g, accessories); // the shop pieces' chosen colours (src/shoptints.js, ?tints=1, off)
}


// ---------------------------------------------------------------------------
// Fight measurements (2026-11-01 fight moves and scars, Task 2). Each poses the
// cat with animateCat to measure it, and leaves it posed: a fight's staging
// re-poses both cats every frame. Nothing else is touched (not the group's
// position, rotation or scale), and every number is in the cat's own frame
// with its scale applied: where it would be standing at the origin, unrotated.
// Call them once at fight start, before staging.
// ---------------------------------------------------------------------------

const _toGroup = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _pt = new THREE.Vector3();

// The extent of `obj` (with its descendants when `deep`) in the group's own
// frame, scaled by the group: every vertex, so a rotated part is measured as
// it is, not by its loose bounding box. Sprites (name tags) are skipped.
/** @param {THREE.Object3D} group @param {THREE.Object3D} obj @param {boolean} deep */ function localBox(group, obj, deep) {
  const box = new THREE.Box3();
  group.updateMatrixWorld(true);
  _toGroup.copy(group.matrixWorld).invert();
  const add = (/** @type {CatNode} */ o) => {
    const pos = o.geometry?.attributes?.position;
    if (o.isSprite || !pos) return;
    _m.multiplyMatrices(_toGroup, o.matrixWorld);
    for (let i = 0; i < pos.count; i++) box.expandByPoint(_pt.fromBufferAttribute(pos, i).applyMatrix4(_m).multiply(group.scale));
  };
  if (deep) obj.traverse(add); else add(obj);
  return box;
}

// The top of the body mesh (the torso alone) in `state`: where a cat landing
// on this one's back stands. The pin uses catBackY(loser, 'pinned'), measured
// rather than worked out from TORSO, so it lands on the flattened back.
export function catBackY(/** @type {THREE.Object3D} */ group, state = 'follow') {
  animateCat(group, state, 0, 0);
  return localBox(group, group.userData.parts.body, false).max.y;
}

// What fightactions.js placeFrame turns a cat about: `hindZ`, how far behind
// the group's origin the hind paws' heels are (the pitch turns about them, so
// the hind paws rock on their heels and never dip into the ground), and
// `pivotY`, the torso centre's height in the 'roll' pose (the roll turns
// about it).
// How far in from the heel, as a fraction of half the paw's length, the pitch
// pivot sits. Rocked 0.9 rad (the rear-up) about the heel itself (0) the hind
// paws hover 2-3 cm; about the sole's centre (1) they dip ~3 cm and the hind
// limb's hock (it tips back behind the paw) goes 4-5 cm into the ground. A
// quarter in keeps the paws within ~1.5 cm above the ground and the hock
// within ~2.5 cm below it (measured on tabby, mainecoon, digit, an intruder).
const HEEL_IN = 0.25;
export function catPivot(/** @type {THREE.Object3D} */ group) {
  const { body, legs } = group.userData.parts;
  const hagrid = group.userData.breed === 'hagrid';
  animateCat(group, hagrid ? henFightState('roll') : 'roll', 0, 0);
  group.updateMatrixWorld(true);
  _toGroup.copy(group.matrixWorld).invert();
  _pt.setFromMatrixPosition(_m.multiplyMatrices(_toGroup, body.matrixWorld));
  const pivotY = _pt.y * group.scale.y;
  animateCat(group, 'follow', 0, 0);
  // Hagrid's two real feet are legs[0..1]; the rest are empty dummy groups.
  const hind = hagrid ? legs.slice(0, 2) : legs.length >= 4 ? legs.slice(2) : legs;
  let hindZ = 0;
  for (const leg of hind) {
    const b = localBox(group, leg.userData.paw ?? leg, true);
    hindZ = Math.max(hindZ, b.max.z - HEEL_IN * (b.max.z - b.min.z) / 2);
  }
  return { hindZ, pivotY };
}

// Everything the fight needs to know about a cat's size, measured once:
// `top` (the standing cat's highest point, accessories included), `backY`
// and `pinnedBackY` (catBackY standing and pinned) and catPivot's hindZ and
// pivotY. Hagrid's also carry `poseTop` (henfight.js HEN_POSE_TOP: how far
// his raised wings put his top up, for the fight camera). Leaves the cat
// standing ('follow' at t 0).
export function catDims(/** @type {THREE.Object3D} */ group) {
  const hagrid = group.userData.breed === 'hagrid';
  const pinnedBackY = catBackY(group, hagrid ? henFightState('pinned') : 'pinned');
  const { hindZ, pivotY } = catPivot(group);
  const backY = catBackY(group);
  const top = localBox(group, group, true).max.y;
  return hagrid ? { top, backY, pinnedBackY, hindZ, pivotY, poseTop: HEN_POSE_TOP } : { top, backY, pinnedBackY, hindZ, pivotY };
}
