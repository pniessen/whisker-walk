/** @import { SeamPose, ClothFit } from '../types/catmodel.js' */
/** @typedef {import('./model.js').CatBase} CatBase */
/** @typedef {import('./cathead.js').HeadParts} HeadParts */
/** @typedef {import('./cattail.js').TailParts} TailParts */
/** @typedef {import('./catwear.js').HeadWear} HeadWear */
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WHITE_FUR, coatColourAt, legBarMix } from './coat.js';
import { limbGeometry, paintLimb, legTopDir, footGeometry, paintFold } from './limbs.js';
import { attachLeg } from './stride.js';
import { haunchPoints, drapeOver } from './drape.js';
import { TORSO, LEGS, PAW_Y, REF_RIG, POSE_FIT, torsoUnitAt, SIT, PROPORTION, HAUNCH, NAP, weldedNormals } from './torso.js';
import { ball } from './catball.js';

export const haunchUnits = new Map();
// The haunch as cloth sees it and each garment's cloth laid over it (buildCat, drape.js): by body shape, hips, build and fold.
export const haunches = new Map();
export const clothFits = new Map();
// A4, the seams: where the torso is, seen from a leg, in the pose that goes
// with each fold (animator.js pose(), fitLongLegs and applyPoseFit, at rest):
// the matrix (a Matrix4's elements) from the leg's own frame into the posed
// torso mesh's, and the posed body's scale. `stand` is the cat as built. The
// sit pitches the torso and moves it, the nap (tuck) squashes it, both and
// the stalk (crouch) lower it by the pose's drop and the leg lift; sitting
// and stalking bring a narrow cat's hips in by its width share `fx`.
export const SEAM_POSES = Object.freeze({
  stand: Object.freeze({}),
  sit: Object.freeze({ dy: -0.02 + SIT.bodyDY + POSE_FIT.requestPet.body, z: SIT.bodyZ, pitch: SIT.pitch, lift: true, hipsIn: true, hipsOut: SIT.hindOut }),
  tuck: Object.freeze({ dy: -0.1, scale: Object.freeze([1.12, 0.73, 0.89]), lift: true }),
  loaf: Object.freeze({ dy: -NAP.drop, scale: NAP.scale, pitch: NAP.pitch, lift: true, hipsOut: NAP.hindOut }),
  loafTuck: Object.freeze({ dy: -NAP.drop, scale: NAP.scale, pitch: NAP.pitch, lift: true, hipsOut: NAP.hindOut }),
  crouch: Object.freeze({ dy: -0.1, lift: true, hipsIn: true }),
  ball: Object.freeze({ scale: Object.freeze([1.05, 1.05, 0.9]) }),
});
// The torso mesh's matrix (its own frame into the cat's) in the pose that goes
// with fold `kind`, at rest.
/** @param {string} kind @param {number} bodyY @param {number} hipY @param {readonly number[]} bodyScale */ export function posedBody(kind, bodyY, hipY, bodyScale) {
  const P = /** @type {SeamPose} */ (SEAM_POSES[/** @type {keyof typeof SEAM_POSES} */ (kind)] ?? SEAM_POSES.stand);
  const k = P.scale ?? [1, 1, 1];
  const at = new THREE.Vector3(0, bodyY + (P.dy ?? 0) - (P.lift ? hipY - REF_RIG.HIP_Y : 0), P.z ?? 0);
  return new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), P.pitch ?? 0), new THREE.Vector3(bodyScale[0] * k[0], bodyScale[1] * k[1], bodyScale[2] * k[2]));
}
/** @param {string} kind @param {THREE.Vector3} hip @param {number} bodyY @param {number} hipY @param {readonly number[]} bodyScale @param {number} fx */ export function seamPose(kind, hip, bodyY, hipY, bodyScale, fx) {
  const P = /** @type {SeamPose} */ (SEAM_POSES[/** @type {keyof typeof SEAM_POSES} */ (kind)] ?? SEAM_POSES.stand);
  const k = P.scale ?? [1, 1, 1];
  const scale = [bodyScale[0] * k[0], bodyScale[1] * k[1], bodyScale[2] * k[2]];
  const body = posedBody(kind, bodyY, hipY, bodyScale);
  const leg = new THREE.Matrix4().makeTranslation(hip.x * (P.hipsIn ? fx : 1) + Math.sign(hip.x) * (P.hipsOut ?? 0), hip.y, hip.z);
  return { matrix: body.invert().multiply(leg).elements, scale };
}

/** @param {CatBase & HeadParts} c */ export function buildLegs(c) {
  const { accessories, opts, s, g, pointColor, fx, fy, fz, coatDetail, coat, body } = c;
  // legs: hip-pivoted groups, each one smooth limb (limbs.js) and a paw.
  // The limb is today's leg colour, its top blending into the torso's own
  // painted colour at that hip (R7), on the body's vertex-coloured material.
  const legs = /** @type {THREE.Group[]} */ ([]);
  const legHex = s.whiteLegs ? s.belly : pointColor;
  const limbTop = [];
  const legBars = coatDetail && s.stripes && !s.whiteLegs ? s.accent : null; // a striped coat's barred legs
  const legSpots = /** @type {[number, number, boolean][]} */ ([
    [-LEGS.FRONT_X, LEGS.FRONT_Z, false], [LEGS.FRONT_X, LEGS.FRONT_Z, false], // front L, R
    [-LEGS.HIND_X, LEGS.HIND_Z, true], [LEGS.HIND_X, LEGS.HIND_Z, true], // back L, R
  ]);
  for (const [x, z, hind] of legSpots) {
    const leg = new THREE.Group();
    const topColour = coatColourAt(coat, legTopDir(x, z, [fx, fy, fz]));
    limbTop.push(topColour);
    const limb = new THREE.Mesh(
      paintLimb(limbGeometry(LEGS.LEN, hind, opts.simple), legHex, topColour, legBars, legBarMix),
      litMaterial(0xffffff, { vertexColors: true }));
    leg.add(limb);
    // The foot (body refinement Task 4, limbs.js footGeometry): a soft oval
    // with a flat sole and a low top, four toes scalloped into its front edge
    // and claw tips just showing, in today's paw colour on the shared
    // vertex-coloured material. Its sole is PAW_HALF below its centre, so it
    // stands where the old paw stood (on y = 0), and its heel is where the old
    // paw's was. The shape lives in the geometry, not in mesh.scale, because
    // the `feet` accessories write paw.scale directly; they also swap in the
    // plain paw (plainPawGeometry), so a boot sits exactly where it always did.
    const pawColour = s.socks ? WHITE_FUR : s.points ? s.accent : s.belly;
    const paw = new THREE.Mesh(footGeometry(pawColour, opts.simple), litMaterial(0xffffff, { vertexColors: true }));
    paw.position.set(0, PAW_Y, -0.012); // the sole stays where it always was
    leg.add(paw);
    leg.userData.paw = paw;
    leg.position.set(x, LEGS.HIP_Y, z * PROPORTION.body);
    g.add(leg);
    legs.push(leg);
  }
  return { legs, legHex, limbTop, legBars };
}

/** @param {CatBase & HeadParts & LegParts & TailParts & HeadWear} c */ export function fitLegs(c) {
  const { accessories, opts, s, g, fx, fy, fz, BODY_SCALE, coat, body, underside, head, legs, legHex, limbTop, legBars, tail } = c;
  // -------------------------------------------------------------------------
  // LEG LENGTH. Done last, once every part and accessory is in place, so one
  // pass can lift the whole cat. Δ is the extra limb length: each hip pivot
  // rises by Δ and its limb is rebuilt Δ longer, hanging from the pivot as
  // before; the paw (and any feet accessory hung on the leg) drops back by Δ,
  // so it lands where it always did and the cat still stands at y = 0. Every
  // other direct child of g — body (and the underside on it), head, tail,
  // body- and back-slot accessories — rises by Δ with the hips.
  //
  // The animator writes body and head positions from userData.base every
  // frame, so base carries the lift too; it never writes a leg position, so
  // the raised pivots survive every pose.
  //
  // Standing is not the only pose, though. The animator folds legs by scaling
  // them about the hip and swings them by rotating about it, and both of those
  // move a longer leg's paw further than the reference rig's (hip 0.3) that
  // the poses were written for — and EVERY cat's hip is now above that rig's,
  // by base.legLift (0.09 standard, more for Digit). So every lifted child
  // remembers its lifted height in userData.liftY, and animator.js's
  // fitLongLegs uses legLift and legReach to bring the cat down by legLift in
  // a crouch and re-fit each posed leg so its sole lands where the reference
  // rig's would (and never below the ground).
  const LEG_LEN = s.legLen ?? 1;
  const dy = LEGS.LEN * (LEG_LEN - 1);
  const hipY = LEGS.HIP_Y + dy;
  for (const child of g.children) {
    child.position.y += dy;
    child.userData.liftY = child.position.y;
    // a balloon piece's tie and a string's knot end rise with it (one array each)
    if (child.userData.float) child.userData.float.tie[1] += dy;
    if (child.userData.span) child.userData.span.top[1] += dy;
    if (!legs.includes(/** @type {THREE.Group} */ (child)) || LEG_LEN === 1) continue;
    const [limb, ...hung] = child.children;
    limb.geometry.dispose();
    const k = legs.indexOf(/** @type {THREE.Group} */ (child));
    limb.geometry = paintLimb(limbGeometry(LEGS.LEN * LEG_LEN, k >= 2, opts.simple), legHex, limbTop[k], legBars, legBarMix);
    for (const part of hung) part.position.y -= dy; // the paw, a cuff, a sneaker stripe
  }
  // The folds (Task 5, R1): each leg gets its baked fold shapes now, with its
  // final limb, paw and feet item in place, so a fold moves exactly these.
  const bodyY = TORSO.CENTRE_Y + dy;
  // The seams (cat realism A4, torso.js SEAM): each limb's normals flow into the torso's where the two meet, standing
  // and in every fold, each fold against the torso as its own pose carries it (seamPose); and the walk's bend (stride.js).
  legs.forEach((leg, i) => attachLeg(leg, {
    hind: i >= 2, simple: !!opts.simple, hipY, len: LEGS.LEN * LEG_LEN,
    seam: {
      key: `${fx},${fy},${fz}|${leg.position.x},${leg.position.z}`,
      pose: (kind) => seamPose(kind, leg.position, bodyY, hipY, BODY_SCALE, fx),
    },
  }));
  // The sitting and the loafing haunch wear the coat (limbs.js paintFold,
  // torso.js HAUNCH): each hind thigh takes the colour painted on the posed
  // torso under it. Where on the torso each point of each fold lies is worked
  // out once for each body shape, hip and build (haunchUnits), then reused.
  {
    const hm = new THREE.Matrix4(), hv = new THREE.Vector3(), hu = [0, 0, 0];
    for (const leg of legs.slice(2)) for (const kind of ['sit', 'loaf']) {
      const fpos = leg.userData.folds[kind].pos;
      const key = `${kind}|${fx},${fy},${fz}|${leg.position.x},${leg.position.z}|${hipY}|${+!!opts.simple}`;
      let units = haunchUnits.get(key);
      if (!units) {
        units = new Float32Array(fpos.length);
        hm.fromArray(seamPose(kind, leg.position, bodyY, hipY, BODY_SCALE, fx).matrix);
        for (let i = 0; i < fpos.length; i += 3) {
          hv.fromArray(fpos, i).applyMatrix4(hm);
          hu[0] = hv.x; hu[1] = hv.y; hu[2] = hv.z;
          torsoUnitAt(hu, hu);
          units[i] = hu[0]; units[i + 1] = hu[1]; units[i + 2] = hu[2];
        }
        haunchUnits.set(key, units);
      }
      paintFold(leg, kind, (/** @type {number} */ i, /** @type {THREE.Color} */ out) => { hu[0] = units[i * 3]; hu[1] = units[i * 3 + 1]; hu[2] = units[i * 3 + 2]; return coatColourAt(coat, hu, out); }, HAUNCH.coatFrom, HAUNCH.coatTo);
    }
  }
  // The clothes over the haunch (drape.js, 2026-11-16): a coat's shell, a
  // cape's cloth and its dots are laid over the sitting and the loafing
  // haunch. Each piece gets userData.drape: fit(kind) gives the arrays that
  // fold wears and the ones it had (or null, when nothing of it moves); the
  // animator writes one or the other when the cat sits down, lies down or
  // gets up (animator.js wearClothes). Worked out the first time a cat of
  // this body shape, build and garment takes the fold, then shared.
  {
    const hind = legs.slice(2);
    const hips = hind.map((leg) => leg.position.clone()); // as built: the animator moves them, and this is worked out later
    const shapeKey = `${fx},${fy},${fz}|${hind.map((leg) => `${leg.position.x},${leg.position.z}`).join('|')}|${hipY}|${+!!opts.simple}`;
    const haunch = (/** @type {string} */ kind) => {
      const key = `${kind}|${shapeKey}`;
      let h = haunches.get(key);
      if (!h) {
        const pts = []; // one array for each hind leg
        let scale = BODY_SCALE;
        for (const [k, leg] of hind.entries()) {
          const m = seamPose(kind, hips[k], bodyY, hipY, BODY_SCALE, fx);
          scale = m.scale;
          pts.push(haunchPoints(leg.userData.folds[kind].pos, leg.children[0].geometry.index.array, leg.children[0].geometry.userData.t, m.matrix, scale));
        }
        h = { pts, scale, toCat: posedBody(kind, bodyY, hipY, BODY_SCALE).elements };
        haunches.set(key, h);
      }
      return h;
    };
    for (const piece of body.children) {
      const { cloth, capeGeo } = piece.userData;
      if (!cloth) continue;
      const own = /** @type {Record<string, ClothFit | null>} */ ({});
      piece.userData.drape = {
        worn: null,
        fit(/** @type {string} */ kind) {
          if (kind in own) return own[kind];
          const geo = capeGeo ? (kind === 'sit' ? capeGeo.sit : capeGeo.stand) : piece.geometry;
          const key = `${cloth.key}|${kind}|${shapeKey}`;
          let fit = clothFits.get(key);
          if (fit === undefined) {
            const { pts, scale, toCat } = haunch(kind);
            const rest = geo.attributes.position.array;
            const pos = drapeOver(rest, scale, pts, toCat, cloth);
            if (!pos) fit = null;
            else {
              let nor = geo.attributes.normal.array.slice(), reach = 0;
              if (!cloth.pieces) nor = weldedNormals(pos, nor, geo.index.array, 0, pos.length / 3);
              for (let i = 0; i < pos.length; i += 3) reach = Math.max(reach, Math.hypot(pos[i] - rest[i], pos[i + 1] - rest[i + 1], pos[i + 2] - rest[i + 2]));
              fit = Object.freeze({ pos, nor, rest: Object.freeze({ pos: rest.slice(), nor: geo.attributes.normal.array.slice() }), reach });
            }
            clothFits.set(key, fit);
          }
          if (fit && !geo.userData.draped) {
            // never culled for the cloth that now lies further out
            geo.userData.draped = true;
            if (!geo.boundingSphere) geo.computeBoundingSphere();
            geo.boundingSphere.radius += fit.reach;
          }
          return (own[kind] = fit && { geo, pos: fit.pos, nor: fit.nor, rest: fit.rest });
        },
      };
    }
  }
  return { dy, hipY, bodyY };
}

/** @typedef {ReturnType<typeof buildLegs>} LegParts */
/** @typedef {ReturnType<typeof fitLegs>} LegFit */
