/** @typedef {import('./model.js').CatBase} CatBase */
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { HEAD, SKULL, PROPORTION } from './torso.js';
import { cheekTufts, appendTufts } from './tufts.js';
import { FACE, FACE_SEG, EYES, SHELL_EAR, noseGeometry, addSnout, whiskerGeometry, eyeGeometry, eyeFrame, shellEarGeometry, shapeSkull, lensGlow } from './face.js';
import { mat, ball } from './catball.js';
import { INNER_EAR, EYE_COLORS, WHISKER_REACH, EYE_PUPIL_Z, EYE_SHINE_Z, DARK_FACE, darkFace, EAR_BACK_SHADE, EAR_SHAPE, earGeometry, NOSE, MOUTH, noseHex, faceHex, paintPointMask, CAT_MUZZLE } from './catface.js';


/** @param {CatBase} c */ export function buildHead(c) {
  const { breed, opts, s, g, pointColor, tufts } = c;
  // head
  const SKULL_R = SKULL.R;
  const SKULL_SCALE = SKULL.SCALE;
  const head = new THREE.Group();
  // realism 3/A3: the detailed cat's skull, pads, eyes and pupils are finer
  // (face.js FACE_SEG); a crowd cat's are as they were.
  const skull = opts.simple ? ball(SKULL_R, pointColor, ...SKULL_SCALE) : ball(SKULL_R, pointColor, ...SKULL_SCALE, ...FACE_SEG.skull);
  shapeSkull(skull.geometry, SKULL_SCALE); // B5: nothing unless FACE.profile is picked
  head.add(skull);
  // cat-beauty B2: on a full build (which has the cheek balls) the muzzle is
  // a cat's: two round WHISKER PADS meeting under the nose (the cheek balls,
  // moved in and forward) over a smaller chin (the muzzle ball, narrower and
  // set back). It was one broad cream bun with the cheeks behind it, which read
  // as a bear's or a dog's snout. A simple build keeps the bun (no cheeks).
  const PADS = !opts.simple;
  const MUZZLE_R = 0.09;
  const MUZZLE_SCALE = PADS ? CAT_MUZZLE.chinScale : [1.25, 0.75, 0.9];
  const MUZZLE_CENTRE = PADS ? CAT_MUZZLE.chinAt : [0, -0.06, -0.16];
  const muzzle = ball(MUZZLE_R, faceHex(s), ...MUZZLE_SCALE);
  muzzle.position.set(.../** @type {[number, number, number]} */ (MUZZLE_CENTRE));
  head.add(muzzle);
  const noseColour = noseHex(s, opts.style || opts.look != null ? null : breed);
  let nose;
  if (PADS) {
    // realism 3/A1+A2: the nose leather lies flat on a short snout, with the
    // mouth under it, all one mesh in the nose's material (face.js
    // noseGeometry): the same one mesh, geometry and material as the ball.
    const padHalf = CAT_MUZZLE.padScale.map((k) => 0.065 * k), chinHalf = CAT_MUZZLE.chinScale.map((k) => MUZZLE_R * k);
    const lip = new THREE.Color(faceHex(s)), muzzleShape = { padAt: CAT_MUZZLE.padAt, padHalf, chinAt: CAT_MUZZLE.chinAt, chinHalf };
    nose = new THREE.Mesh(noseGeometry({
      muzzle: muzzleShape, at: CAT_MUZZLE.noseAt, nose: new THREE.Color(noseColour), mouth: lip.clone().lerp(new THREE.Color(MOUTH.ink), MOUTH.mix),
    }), litMaterial(noseColour, { vertexColors: true }));
    // the snout the leather lies on is the skull's own fur (appended to its
    // geometry, in its vertex colours; a pointed cat's mask is painted next)
    addSnout(skull.geometry, SKULL_SCALE, { muzzle: muzzleShape, fur: new THREE.Color(s.cow ? s.belly : pointColor), lip, skull: new THREE.Color(pointColor), blaze: !!s.cow });
    skull.material.vertexColors = true;
    nose.position.set(.../** @type {[number, number, number]} */ (CAT_MUZZLE.noseAt));
    // A2: a pointed cat's leather has a little shine, so it shows on the mask
    if (s.points && s.nose == null) nose.material.roughness = NOSE.pointRough;
  } else {
    nose = ball(0.024, noseColour, 1, 0.8, 0.8, 6, 5);
    nose.position.set(0, -0.02, -0.245);
  }
  nose.userData.nose = true;   // tests find the nose by this, not by child order
  // The cheek ruff (tufts.js), on the skull as built: its radius and scale are
  // read here, after the snout and before a pointed cat's mask is painted over
  // all of it. Its colours are the skull's own (1: the vertex colours multiply
  // the skull's material). (Not skull.scale.toArray(): a first call of
  // Vector3.toArray on a plain array, before the neck's per-frame calls on
  // typed arrays, doubled animateCat's time on a full cat, 14 -> 27 µs,
  // measured 2026-11-15.)
  appendTufts(skull.geometry, cheekTufts(s, tufts.plan, tufts.seed, (x, y, z, c) => c.setRGB(1, 1, 1), /** @type {any} */ (skull.geometry).parameters.radius, [skull.scale.x, skull.scale.y, skull.scale.z]));
  if (s.points) paintPointMask(skull, s);
  head.add(nose);
  // `ears` grows the cone in its geometry (the animator writes ear rotation, so
  // the mesh transform is not ours to scale) and lifts it by half the added
  // height, so a bigger ear grows UP off the skull instead of sinking into it.
  const EARS = s.ears ?? 1;
  const earH = s.tufts ? 0.19 : 0.15;
  const earLift = (earH * (EARS - 1)) / 2;
  // A breed's own ear set (model.js STYLE earSet, the Persian's): where its shell ear sits and how far its geometry leans outward.
  const earSet = s.earSet;
  const eyes = [], pupils = [], shines = [], cheeks = /** @type {THREE.Object3D[]} */ ([]);
  for (const side of [-1, 1]) {
    if (!opts.simple) {
      const cheek = ball(0.065, faceHex(s), 1, 0.9, 0.8, ...FACE_SEG.pad);
      cheek.userData.cheek = true;
      cheek.position.set(side * 0.085, -0.07, -0.14);
      cheek.position.set(side * CAT_MUZZLE.padAt[0], CAT_MUZZLE.padAt[1], CAT_MUZZLE.padAt[2]);
      cheek.scale.set(.../** @type {[number, number, number]} */ (CAT_MUZZLE.padScale));
      head.add(cheek);
    }
    // B6 (an option, face.js FACE.ears): the shell ear carries its own pink
    // hollow, so it has no inner-ear mesh (two draw calls fewer).
    const shell = FACE.ears === 'shell';
    const ear = shell
      ? new THREE.Mesh(shellEarGeometry(0.075 * EARS, (s.tufts ? 0.165 : 0.15) * EARS, {
        simple: opts.simple, tuft: tufts.plan.ears, // not under a hat (tufts.js tuftPlan)
        backShade: EAR_BACK_SHADE,
        pink: [0, 1, 2].map((i) => new THREE.Color(INNER_EAR).toArray()[i] / Math.max(new THREE.Color(pointColor).toArray()[i], 1e-3)),
      }), litMaterial(pointColor, { vertexColors: true }))
      : new THREE.Mesh(earGeometry(0.075 * EARS, earH * EARS), litMaterial(pointColor, { vertexColors: true }));
    ear.position.set(side * 0.12, 0.18 + earLift, 0.01);
    ear.rotation.z = -side * 0.22;
    if (shell) {
      ear.position.set(side * SHELL_EAR.at[0], SHELL_EAR.at[1] + (0.15 * (EARS - 1)) / 2, SHELL_EAR.at[2]);
      if (earSet) { // the animator rewrites rotation.z every frame, so the extra outward lean is baked into the geometry
        ear.position.set(side * earSet.at[0], earSet.at[1], earSet.at[2]);
        ear.geometry.rotateZ(-side * earSet.lean);
      }
      ear.rotation.set(-SHELL_EAR.tip, -side * SHELL_EAR.yaw, -side * 0.22);
      // the inner ear's mesh, geometry and material are not made: draw their
      // uuids' random numbers all the same, so seeded worlds do not move
      if (!opts.simple) for (let i = 0; i < 12; i++) Math.random();
    }
    head.add(ear);
    if (!opts.simple && !shell) {
      // cat-beauty A6: the inner ear rides its ear. It was the head's child,
      // so every twitch, flick and fear/anger pin turned the ear and left the
      // pink cone standing on its own beside it. The same place at rest: the
      // old offset from the ear (-0.005 x outward, -0.02 y, -0.025 z, both
      // turned by the same -side*0.22) is the ear-local (side*-0.0005, -0.0199, -0.025) after rotation.
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045 * EARS, 0.09 * EARS, 4)
        .rotateY(Math.PI / 4).scale(EAR_SHAPE.width, 1, EAR_SHAPE.innerDepth), mat(INNER_EAR));
      const rz = -side * 0.22, dx = -side * 0.005, dy = -0.02;
      // B1: on the thin ear's front face, a hair proud of it
      inner.position.set(Math.cos(rz) * dx + Math.sin(rz) * dy, -Math.sin(rz) * dx + Math.cos(rz) * dy, EAR_SHAPE.innerZ);
      ear.add(inner);
    }
    if (side === -1) head.userData.earL = ear;
    else head.userData.earR = ear;

    // B4 (an option, face.js FACE.eyes): 'soft' and 'cat' are an almond lens
    // laid on the face, with pupil and catchlight on it. A crowd cat keeps
    // today's eyes. A3: today's ball is finer on the detailed cat.
    const eyeKind = opts.simple ? 'today' : FACE.eyes;
    const eyeHex = s.eyeColor ?? /** @type {Record<string, number | undefined>} */ (EYE_COLORS)[breed] ?? 0x4e9440;
    const lens = eyeKind === 'today' ? null : eyeFrame(side, eyeKind);
    const eye = lens
      ? new THREE.Mesh(eyeGeometry(side, eyeKind, new THREE.Color(eyeHex)), litMaterial(eyeHex, { vertexColors: true }))
      : opts.simple ? ball(0.036, eyeHex, 1, 1.15, 0.7, 8, 6) : ball(0.036, eyeHex, 1, 1.15, 0.7, ...FACE_SEG.eye);
    eye.position.set(side * 0.083, 0.03, -0.165);
    if (lens) { eye.position.copy(lens.at); eye.quaternion.copy(lens.turn); }
    eye.userData.eye = true;
    head.add(eye);
    // Polish 1a, Task 5: the pupil and the shine sit on the eye rather than
    // out in front of it (they were at z -0.19 and -0.195), so from the side
    // the far eye's pupil and shine no longer poke out of the head's outline.
    // The eye itself is where it was.
    const pupil = opts.simple ? ball(0.017, 0x1a1a1e, 0.7, 1.2, 0.6, 6, 5) : ball(0.017, 0x1a1a1e, 0.7, 1.2, 0.6, ...FACE_SEG.pupil);
    pupil.position.set(side * 0.083, 0.03, EYE_PUPIL_Z);
    if (lens) {
      // on the lens, upright (the pupil does not take the eye's slant)
      pupil.scale.set(.../** @type {[number, number, number]} */ (EYES[/** @type {'soft' | 'cat'} */ (eyeKind)].pupil));
      pupil.position.copy(lens.at).addScaledVector(lens.n, EYES.pupilLift);
      pupil.quaternion.copy(lens.flat);
    }
    pupil.userData.pupil = true;
    head.add(pupil);
    pupils.push(pupil);
    if (!opts.simple) {
      const shine = ball(0.007, 0xffffff, 1, 1, 1, 4, 3);
      shine.position.set(side * 0.07, 0.048, EYE_SHINE_Z);
      if (lens) shine.position.set(side * EYES.shine[0], EYES.shine[1], -EYES.shine[2]).applyQuaternion(lens.flat).add(lens.at);
      shine.userData.shine = true;
      head.add(shine);
      shines.push(shine);
    }
    eyes.push(eye);
  }
  head.traverse((c) => { if (c.userData.cheek) cheeks.push(c); });
  if (darkFace(s)) {
    // A black cat's face: see DARK_FACE.
    const sheen = new THREE.Color(s.belly).lerp(new THREE.Color(DARK_FACE.SHEEN_TINT), DARK_FACE.MUZZLE_LIFT);
    for (const m of [muzzle, ...cheeks]) {
      m.material.color.copy(sheen);
      m.material.roughness = DARK_FACE.MUZZLE_ROUGH;
    }
    skull.material.roughness = DARK_FACE.SKULL_ROUGH;
    for (const e of eyes) {
      e.material.emissive.copy(e.material.color);
      e.material.emissiveIntensity = DARK_FACE.EYE_GLOW;
      e.material.roughness = DARK_FACE.EYE_ROUGH;
      if (e.material.vertexColors) lensGlow(e.material); // B4: the rim does not glow
    }
    for (const sh of shines) {
      sh.scale.setScalar(DARK_FACE.SHINE_SCALE);
      sh.material.emissive.setHex(0xffffff);
      sh.material.emissiveIntensity = DARK_FACE.SHINE_GLOW;
    }
    head.userData.darkFace = true;
  }
  // The lids (cat-beauty): the animator closes the eyes to blink and to sleep
  // by scaling these, about the scales they were built with (animator.js lids).
  head.userData.eyes = { eyes, pupils, shines };
  // whiskers
  // Polish 1a, Task 5: from the walk camera (behind) the old whiskers, 0.28
  // out and swept BACK to z -0.14, stood 9 cm clear of the head on both sides,
  // three lines within a few pixels of each other: a white bar through the head
  // like a bone. Now they end WHISKER_REACH out (within 4 cm of the skull's
  // outline from behind, whose half-width at whisker height is 0.19-0.20) and
  // sweep forward to z -0.235, so from behind the head hides most of them, at
  // a fainter 0.45. From the front they still fan out past the cheeks.
  const whiskers = [];
  if (!opts.simple) {
    const whiskerMat = new THREE.LineBasicMaterial({ color: 0xf8f8f8, transparent: true, opacity: 0.45 });
    // realism 3/A6: four whiskers a side that fan and curve, and two short
    // ones over each eye, as ONE LineSegments (face.js whiskerGeometry): one
    // draw call where there were six. The six lines' geometries and objects
    // are no longer made, so their uuids' random numbers (4 each) are drawn
    // here instead: every seeded world builds exactly as it did.
    const w = new THREE.LineSegments(whiskerGeometry(WHISKER_REACH), whiskerMat);
    head.add(w);
    whiskers.push(w);
    for (let i = 0; i < 40; i++) Math.random();
  }
  head.position.set(HEAD.POS[0], HEAD.POS[1], HEAD.POS[2] * PROPORTION.body);
  head.scale.setScalar(HEAD.SCALE * PROPORTION.head);
  g.add(head);
  return { SKULL_R, SKULL_SCALE, head, skull, MUZZLE_R, MUZZLE_SCALE, MUZZLE_CENTRE, muzzle, nose, eyes, cheeks, whiskers };
}

/** @typedef {ReturnType<typeof buildHead>} HeadParts */
