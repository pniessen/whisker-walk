/** @typedef {import('./model.js').CatBase} CatBase */
/** @typedef {import('./cathead.js').HeadParts} HeadParts */
/** @typedef {import('./catlegs.js').LegParts} LegParts */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { coatColourAt } from './coat.js';
import { TORSO, TAIL, tailRadius, SIT_TAIL, NAP_TAIL, SIT_TAIL_PLUME, NAP_TAIL_PLUME, lyingTail, torsoUnitAt, SEAM, seamNormals, keepFacing, PROPORTION } from './torso.js';
import { tailTufts, appendTufts } from './tufts.js';
import { mat, ball } from './catball.js';
import { TAIL_ROOT_EASE, FAMILY_NOSE } from './catface.js';

// A tabby tail's ring on each of its first three links (cat-beauty A3): the
// link's height segments, the ring's centre along the link (0 pivot, 1 end),
// its solid half-width and soft edge (link units), and how far toward accent.
export const TAIL_RING = Object.freeze({ seg: 3, at: 0.5, half: 0.17, soft: 0.2, strength: 0.8 });
// The dark tip starts this far along the blended link (a third: u = 2/3).
export const TIP_FROM = 1 / 3;
export const tailSeams = new Map();

/** @param {CatBase & HeadParts & LegParts} c */ export function buildTail(c) {
  const { breed, opts, s, g, BODY_SCALE, coat, body, tufts } = c;
  // -------------------------------------------------------------------------
  // TAIL — 5 tapered links on nested pivots (torso.js TAIL, sketch). It grows
  // out of the rump: rooted at the rump's surface, thick at the base, with a
  // root ball rounding the join, rounded joints and a rounded tip, all MERGED
  // into the five link meshes (mesh count is the budget).
  //
  // The chain itself is the animator's: `animateCat` writes every pivot's
  // ROTATION each frame (the resting curl, R3, the lagged sway, the 'cross'
  // lash) and tail.rotation.x (the raise). It never writes a pivot POSITION, so
  // the pivots are plain: 0 at the root, then one link along +z each. The root
  // frame is tipped down by TAIL.ROOT_TILT (base.tailRotX) so that, with the
  // full curl, link 0 leaves level and each further link bends up by CURL.
  //
  // Polish 1a, Task 5: a dark-tipped tail (stripes, points) is dark over its
  // last third, not its last two links (40%, a dark spike). The tip link is
  // dark; the link before it is painted in its vertex colours, its first third
  // blending from the coat into the tip colour (TIP_FROM) and the rest dark.
  const tail = new THREE.Group();
  const tailPivots = [];
  // polish-tails: a plumed tail (long fur) takes its radii from tailRadius
  // and ignores tailFluff; with no plume the tail is today's, vertex for vertex.
  const plume = s.tailPlume ?? (s.tailFluff > 1 ? 1 : s.fluffy ? 0.5 : 0);
  const TF = plume > 0 ? 1 : (s.tailFluff ?? 1);
  const tailRad = (/** @type {number} */ u) => tailRadius(u, plume) * TF;
  const darkTip = !!(s.stripes || s.points);
  // A family cat by its breed key, even when a test or variant hands in its own
  // row as opts.style (tailplume.test.js: D2 keeps today's tail). The game's
  // style callers (clan, rival, intruder cats) never pass a family breed.
  const family = FAMILY_NOSE.has(breed) && opts.look == null;
  const ringedTail = !!s.stripes && !opts.simple && !family && !(s.tailPlume ?? (s.tailFluff > 1 || s.fluffy)); // a plume hides rings, and a long-haired tabby sits near the 9,000 cap
  // The root link's colour at a point of it (link frame, z along the tail):
  // the coat painted on the rump under that point, the tail carried
  // TAIL.SEAM_LIFT above level as for the seams below, easing to the tail's
  // own colour by the link's far end.
  const rootM = new THREE.Matrix4().compose(
    new THREE.Vector3(0, TAIL.ROOT_DY, TAIL.ROOT_Z * PROPORTION.body),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -TAIL.SEAM_LIFT), new THREE.Vector3().setScalar(TAIL.SCALE));
  const rootV = new THREE.Vector3(), rootU = [0, 0, 0], rootBase = new THREE.Color(s.points ? s.accent : s.base);
  const rootColour = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ out) => {
    rootV.set(x, y, z).applyMatrix4(rootM);
    coatColourAt(coat, torsoUnitAt([rootV.x / BODY_SCALE[0], rootV.y / BODY_SCALE[1], rootV.z / BODY_SCALE[2]], rootU), out);
    const k = Math.min(1, Math.max(0, z / (TAIL.LINK * ROOT_EASE)));
    return out.lerp(rootBase, k * k * (3 - 2 * k));
  };
  const ROOT_EASE = s.points ? TAIL_ROOT_EASE.points : 1;
  let parent = tail;
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    if (i > 0) pivot.position.set(0, 0, TAIL.LINK);
    const blend = darkTip && i === 3 && !s.points; // a pointed tail is the point colour all along
    // cat-beauty A3: a tabby's tail is RINGED. Links 1 and 2 of
    // a full build carries one soft dark ring (TAIL_RING) in its vertex colours,
    // so with the dark last third it reads as a striped tail from the walk
    // camera, where the tail is most of what shows. Not on a simple build (the
    // stray triangle cap) nor on the family cats (drawn from their photos).
    const ringed = ringedTail && i >= 1 && i < 3; // link 0 stays plain: its rings put vertices over the stalk's rump line (folds.test.js)
    // The link runs from its pivot along +z: the cylinder's +y axis turned onto
    // +z. Open-ended; the balls below close every end. The blended link has
    // rings at each third of its length, for its colours to change along.
    const parts = /** @type {any[]} */ ([new THREE.CylinderGeometry(tailRad((i + 1) / 5), tailRad(i / 5), TAIL.LINK, 12, blend ? 3 : ringed ? TAIL_RING.seg : 1, true)
      .rotateX(Math.PI / 2).translate(0, 0, TAIL.LINK / 2)]);
    // A simple build (strays, rivals, ghosts) rounds them at 8×5: Digit's
    // simple cat sits at the 5,500-triangle cap once the chest is in.
    const [rw, rh, jw, jh] = opts.simple ? [8, 5, 8, 5] : [12, 8, 10, 6];
    // A plume's balls are fat enough for the 10-sided ball (its pole across
    // the tail) to zigzag through the 12-sided link at every joint. Plumed,
    // each ball is 12 around with its pole along the tail, so its equator is
    // the link's own end ring and the ball only shows round the bend.
    const ball = plume > 0
      ? (/** @type {number} */ r) => new THREE.SphereGeometry(r, 12, opts.simple ? 4 : 8).rotateX(Math.PI / 2)
      : (/** @type {number} */ r, w = jw, h = jh) => new THREE.SphereGeometry(r, w, h);
    parts.push(i === 0
      ? ball(plume > 0 ? tailRad(0) : TAIL.ROOT_BALL, rw, rh)   // the root, into the rump
      : ball(tailRad(i / 5)));   // a rounded joint
    if (i === 4) parts.push(ball(tailRad(1)).translate(0, 0, TAIL.LINK)); // the tip
    const geo = mergeGeometries(parts);
    // Cat realism 2026-11-15 (round 1's leftover): from straight behind, the
    // tail's root showed as a soft disc on the rump, because the root link is
    // the plain coat colour while the rump under it is painted (shaded low
    // down, striped or patched). The root link now wears the rump's own
    // painted colour at its root ball and eases into the tail's colour along
    // its length (rootColour). Colour only. (Pointed and family cats kept a
    // plain root until 2026-11-17, below.)
    // 2026-11-16 (cat realism B11): a crowd cat's root link takes it as well
    // (it was left plain).
    // 2026-11-17 (leftovers): so do the pointed cats and the family cats. A
    // pointed cat's rump is pale right up to the root (the earlier note had it
    // painted the point colour there; it is not), so its plain dark root ball
    // was the clearest disc of all: it now leaves the rump in the rump's
    // colour and is the point colour from TAIL_ROOT_EASE.points of the first
    // link on. A family cat's root eases over the whole link, as any coat's;
    // its tail's own colour and its markings are untouched. The link was one
    // mesh and is one mesh: no triangle and no draw call more.
    const rooted = i === 0;
    const seg = new THREE.Mesh(geo, blend || ringed || rooted
      ? litMaterial(0xffffff, { vertexColors: true })
      : mat((i >= 3 && darkTip) || s.points ? s.accent : s.base));
    if (rooted) {
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
      for (let k = 0; k < pos.count; k++) rootColour(pos.getX(k), pos.getY(k), pos.getZ(k), c).toArray(col, k * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (blend) {
      // Coat at and behind the pivot, the tip colour from a third of the way
      // along the link (u = 2/3 of the whole tail) on.
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      const from = new THREE.Color(s.base), to = new THREE.Color(s.accent), c = new THREE.Color();
      for (let k = 0; k < pos.count; k++) {
        c.lerpColors(from, to, Math.min(1, Math.max(0, pos.getZ(k) / (TAIL.LINK * TIP_FROM))));
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (ringed) {
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      const from = new THREE.Color(s.base), to = new THREE.Color(s.accent), c = new THREE.Color();
      for (let k = 0; k < pos.count; k++) {
        const u = pos.getZ(k) / TAIL.LINK;
        const d = Math.abs(u - TAIL_RING.at) - TAIL_RING.half;
        const ring = 1 - Math.min(1, Math.max(0, d / TAIL_RING.soft));
        c.lerpColors(from, to, ring * TAIL_RING.strength);
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    // the tail's fur (tufts.js): a brushy tip, or a plume's bushier outline,
    // in the link's own colours
    {
      const from = new THREE.Color(s.base), to = new THREE.Color(s.accent);
      appendTufts(geo, tailTufts(s, tufts.plan, tufts.seed, i, plume, tailRad, (z, c) => {
        if (blend) return c.lerpColors(from, to, Math.min(1, Math.max(0, z / (TAIL.LINK * TIP_FROM))));
        if (rooted) return rootColour(0, 0, z, c);
        if (!ringed) return c.copy(from);
        const d = Math.abs(z / TAIL.LINK - TAIL_RING.at) - TAIL_RING.half;
        return c.lerpColors(from, to, (1 - Math.min(1, Math.max(0, d / TAIL_RING.soft))) * TAIL_RING.strength);
      }, plume > 0 ? [lyingTail(SIT_TAIL, SIT_TAIL_PLUME, plume), lyingTail(NAP_TAIL, NAP_TAIL_PLUME, plume)] : [SIT_TAIL, NAP_TAIL]));
    }
    pivot.add(seg);
    parent.add(pivot);
    tailPivots.push(pivot);
    parent = pivot;
  }
  tail.position.set(0, TORSO.CENTRE_Y + TAIL.ROOT_DY, TAIL.ROOT_Z * PROPORTION.body);
  tail.rotation.x = TAIL.ROOT_TILT;
  tail.scale.setScalar(TAIL.SCALE);
  g.add(tail);
  // The seams (cat realism A4/B2): the first link's normals flow into the
  // rump's where it leaves the tail base. The link turns with the tail, so
  // they are fitted for a tail carried TAIL.SEAM_LIFT above level, between
  // the standing tail (level) and the walking one (raised ~0.67 rad).
  {
    const geo0 = tailPivots[0].children[0].geometry;
    const link = new THREE.Matrix4().compose(tail.position, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -TAIL.SEAM_LIFT), tail.scale);
    const m = new THREE.Matrix4().compose(body.position, new THREE.Quaternion(), body.scale).invert().multiply(link).elements;
    const key = `${BODY_SCALE}|${plume}|${TF}|${+!!opts.simple}|${tail.position.z}`;
    let seamed = tailSeams.get(key);
    if (!seamed) {
      const own = geo0.attributes.normal.array.slice();
      seamed = keepFacing(geo0.attributes.position.array, seamNormals(geo0.attributes.position.array, own.slice(), m, BODY_SCALE, SEAM.tailReach), own, geo0.index.array);
      tailSeams.set(key, seamed);
    }
    geo0.attributes.normal.array.set(seamed);
  }
  return { tail, tailPivots, plume, family };
}

/** @typedef {ReturnType<typeof buildTail>} TailParts */
