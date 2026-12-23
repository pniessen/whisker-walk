/** @typedef {import('./model.js').CatBase} CatBase */
/** @typedef {import('./cathead.js').HeadParts} HeadParts */
/** @typedef {import('./catlegs.js').LegParts} LegParts */
/** @typedef {import('./cattail.js').TailParts} TailParts */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { plainPawGeometry } from './limbs.js';
import { GLASSES, GLASSES_FRAME, buildGlasses } from './glasses.js';
import { buildHat, HAT_BLACK } from './hats.js';
import { buildBackItem, buildHood } from './backitems.js';
import { hasEntry, bodyKind, isPack, isCharmed } from './wearkind.js';
import { suitPiece } from '../suithook.js';
import { shopEntry } from '../shophook.js';
import { addFoundFace } from './foundface.js';
import { addFoundNeck } from './foundneck.js';
import { FOUND_BODY, FOUND_FLOATS } from './foundbody.js';
import { FOUND_FEET } from './foundfeet.js';
import { CAPE, CAPE_SIT, capePoint, capeGeometry, capeTieGeometry } from './cape.js';
import { TORSO, torsoGeometry, PAW_Y, PAW_HALF, shellInflate, torsoSurface } from './torso.js';
import { mat, ball } from './catball.js';
import { NECKTIE_COLOR, BOWTIE_COLOR, SCARF_COLOR, HOODIE_COLOR, CAPE_COLOR, CAPE_ACCENT, CAPE_DOTS, SNEAKER_WHITE, SNEAKER_ACCENT, RAINBOOT_COLOR, NECK_RING_TILT, COLLAR_CHARM, NECK_RING_BACK, RAINCOAT_COLOR, sweaterStripes, BALLOON_COLOR, PRIZE_GOLD, PRIZE_CONFETTI, PRIZE_CAPE, PRIZE_BALLOONS, FAIR_BALLOON, FAIR_BALLOON_BAND, SOCK_COLORS, buildCollar, kitBow, tagFound, addSuit, addPrizeFace, addPrizeNeck } from './catwearbits.js';


/** @param {CatBase & HeadParts & LegParts & TailParts} c */ export function wearHead(c) {
  const { breed, accessories, opts, s, g, neckZ, neckY, body, head, skull, nose, eyes, legs, tail } = c;
  // accessories — head/g-parented so they track poses; every item here is
  // added BEFORE the final g.scale.setScalar(s.scale) below, so all of its
  // dimensions and offsets are automatically scaled with the breed (same
  // idiom the body/head/legs already rely on) — a Persian (1.05x) and a
  // Maine Coon (1.3x) both get a proportionally-sized outfit for free.
  // A `tagCollar` cat wears its own collar until the player buys it another:
  // the accessory replaces the built-in one rather than stacking on it.
  const collarStyle = accessories.collar ?? (s.tagCollar ? 'tag' : null);
  if (collarStyle) {
    const collar = buildCollar(collarStyle, 0.15, 0.028, new THREE.Vector3(...COLLAR_CHARM));
    /** @type {THREE.Object3D} */ (collar.getObjectByName('collarRing')).position.z = NECK_RING_BACK.collar;
    collar.position.set(0, -0.14 + neckY, 0.1 + neckZ);
    collar.name = 'collar';
    head.add(collar);
    // The animator carries it on the neck in every pose (animator.js
    // fitNeck; on the head as built in the stretch and the swim).
    head.userData.collar = collar;
  }

  // head: every hat is one vertex-coloured mesh seated ON the skull, its
  // brim or band draped over the head with the ears poking through (hats.js;
  // accessories polish Task 1 — they used to float 4-5 cm over the head).
  const hat = buildHat(accessories.head, { simple: opts.simple });
  if (hat) head.add(hat);
  addSuit(accessories.head, 'helmet', (kit, look) => kit.helmet(head, { look, simple: !!opts.simple }));
  // The birthday kitten's bow (STYLE `bow`): a red ribbon bow beside her right
  // ear, one mesh; a hat takes its place.
  if (s.bow && !hat) head.add(kitBow());

  // face: eye level — thick frames, a faint tinted lens and a glint, the
  // rims just in front of the eyes (glasses.js; polish-catlooks 2026-11-02:
  // the old 6 mm rings barely showed)
  if (accessories.face === 'glasses' || accessories.face === 'sunglasses') {
    for (const m of /** @type {any[]} */ (buildGlasses(accessories.face, GLASSES.cat))) head.add(m);
  } else if (accessories.face === 'monocle') {
    // polish-catlooks (2026-11-02): the rim as thick as the glasses' frames
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, GLASSES.cat.tube, 6, 10), mat(GLASSES_FRAME));
    rim.position.set(0.083, 0.03, -0.17);
    head.add(rim);
    for (let i = 0; i < 3; i++) { // chain dangles toward the cheek
      const link = ball(0.007, GLASSES_FRAME, 1, 1, 1, 4, 3);
      link.position.set(0.105 + i * 0.012, -0.005 - i * 0.028, -0.16);
      head.add(link);
    }
  } else if (accessories.face === 'eyepatch') {
    const patch = ball(0.044, HAT_BLACK, 1, 1, 0.4, 8, 6);
    patch.position.set(0.083, 0.03, -0.175);
    head.add(patch);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 14), mat(HAT_BLACK));
    band.rotation.x = Math.PI / 2 - 0.25;
    band.rotation.z = 0.2;
    band.position.set(0, 0.06, -0.01);
    head.add(band);
  }

  // neck: at the neck seam, where the collar also sits, NECK_FORWARD ahead of
  // where it sat on the old torso so it lies on the deeper chest. Every neck
  // piece (and the neck prize's) is recorded in head.userData.neckwear, so the
  // animator carries them on the neck with the collar (animator.js fitNeck).
  const neckwear = [];
  let neckFrom = head.children.length;
  if (accessories.neck === 'bandana') {
    // a flat face to the front, its third corner tucked back into the neck
    // (accessories polish Task 4: with the corner forward, a head turned to
    // groom left it poking out past the nose like a little flag)
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.17, 3), mat(0x3a6ea5));
    tri.rotation.set(Math.PI, Math.PI, 0);
    tri.position.set(0, -0.18 + neckY, 0.03 + neckZ);
    head.add(tri);
  } else if (accessories.neck === 'necktie') {
    const knot = ball(0.028, NECKTIE_COLOR, 1, 0.8, 0.8, 6, 5);
    knot.position.set(0, -0.17 + neckY, 0.04 + neckZ);
    head.add(knot);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), mat(NECKTIE_COLOR));
    blade.rotation.x = Math.PI;
    blade.position.set(0, -0.32 + neckY, 0.08 + neckZ);
    head.add(blade);
  } else if (accessories.neck === 'bowtie') {
    const knot = ball(0.026, BOWTIE_COLOR, 1, 1, 1, 6, 5);
    knot.position.set(0, -0.17 + neckY, 0.04 + neckZ);
    head.add(knot);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.05, 3), mat(BOWTIE_COLOR));
      wing.rotation.z = -side * (Math.PI / 2);
      wing.position.set(side * 0.05, -0.17 + neckY, 0.045 + neckZ);
      head.add(wing);
    }
  } else if (accessories.neck === 'scarf') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 12), mat(SCARF_COLOR));
    band.rotation.x = Math.PI / 2 - NECK_RING_TILT;
    band.position.set(0, -0.15 + neckY, 0.08 + neckZ + NECK_RING_BACK.scarf);
    head.add(band);
    // the tail hangs from the band's front down the chest, leaning back with
    // it (accessories polish Task 4: it hung straight down 6 cm further back,
    // inside the chest with only its foot showing below it)
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.02), mat(SCARF_COLOR));
    tail.position.set(0.06, -0.28 + neckY, 0.04 + neckZ);
    tail.rotation.set(-0.38, 0, 0.15);
    head.add(tail);
  }

  neckwear.push(...head.children.slice(neckFrom));

  // visit prizes (collar prizes go through buildCollar above; the head
  // prizes are hats now, built above)
  addPrizeFace(head, accessories.face, { k: 1, x: 0.083, y: 0.03, z: -0.17, starZ: -0.19, skull: [0.21, 0.193, 0.1995] });
  // found outfits (foundface.js, foundneck.js), at the same anchors; the found
  // neck piece inside the same window, so it is carried as neckwear
  let foundFrom = head.children.length;
  addFoundFace(head, accessories.face, { k: 1, x: 0.083, y: 0.03, z: -0.17, starZ: -0.19, skull: [0.21, 0.193, 0.1995] });
  tagFound(head.children.slice(foundFrom), accessories.face);
  neckFrom = head.children.length;
  addPrizeNeck(head, accessories.neck, { k: 1, y: -0.15 + neckY, z: 0.08 + neckZ, ringR: 0.15, ringBack: NECK_RING_BACK.streamer });
  foundFrom = head.children.length;
  addFoundNeck(head, accessories.neck, { k: 1, y: -0.15 + neckY, z: 0.08 + neckZ, ringR: 0.15, ringBack: NECK_RING_BACK.streamer, tilt: NECK_RING_TILT });
  tagFound(head.children.slice(foundFrom), accessories.neck);
  neckwear.push(...head.children.slice(neckFrom));
  if (neckwear.length) head.userData.neckwear = neckwear;
  return { collarStyle, hat };
}

/** @param {CatBase & HeadParts & LegParts & TailParts & HeadWear} c */ export function wearBody(c) {
  const { accessories, opts, s, g, BODY_R, BODY_SCALE, onBack, neckZ, neckY, coat, body, underside, head, tail, collarStyle, hat } = c;
  // body: over the torso — hoodie is a shell plus a hood, a cape a cloak over
  // the back. The three shells are the torso's own geometry, inflated (more on
  // the back than under the belly), hung on the torso with no scale of their
  // own: they take its BODY_SCALE, so a narrow cat's coat is narrow too, and
  // follow every pose. The capes are cloth cut from the same surface and hung
  // on the torso the same way (CAPE, polish-pose Task 2). The hood lies on
  // the coat at the withers (hoodOn, below).
  // The back slot hangs only the balloons on g: they float (polish-pose
  // Task 3, ruling P3). (The backpack, wings and jetpack once hung here too,
  // tagged userData.ridesBody and carried on the posed torso in the sit; since
  // accessories polish Task 2 they hang on the body, backitems.js.) Each
  // balloon piece remembers its tie (userData.float.tie, cat frame, where its
  // string is tied on the back) and each string its knot end and
  // built length (userData.span); animator.js floatBalloons carries the tie on
  // the posed torso in every state, keeps the balloons and the knot upright at
  // their built height unless the tie rises, and stretches each string from
  // the tie to its knot end.
  /** @template {THREE.Object3D} P @param {P} piece @param {THREE.Vector3} tie @returns {P} */ const floatOn = (piece, tie) => {
    piece.userData.float = { tie: tie.toArray() };
    g.add(piece);
    return piece;
  };
  const floatString = (/** @type {THREE.Vector3} */ tie, /** @type {THREE.Vector3} */ top, /** @type {number} */ r) => {
    const len = tie.distanceTo(top);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 4), mat(0xf5f5f5));
    string.position.addVectors(tie, top).multiplyScalar(0.5);
    // the cylinder's axis (+y) laid exactly along tie → top, as floatBalloons lays it
    string.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(tie).normalize());
    string.userData.span = { top: top.toArray(), len };
    return floatOn(string, tie);
  };
  /** @param {number | null} color @param {true | ((ux: number, uy: number, uz: number) => number)} [paint] @param {readonly number[]} [segs] */ const coatShell = (color, paint, segs) => {
    // A full shell is 32×32 (the torso itself is 40×40; the simple shell uses
    // the torso's simple grid), fine enough that the shell does not sag
    // between its facets and thin the clearance to the fur.
    const geo = torsoGeometry(BODY_R, .../** @type {[number, number]} */ (segs ?? (opts.simple ? TORSO.SEG.simple : [32, 32])));
    const unit0 = geo.userData.unit, pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = shellInflate(unit0[i * 3 + 1]);
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const shell = new THREE.Mesh(geo, paint ? litMaterial(0xffffff, { vertexColors: true }) : mat(/** @type {number} */ (color)));
    if (paint) {
      // paint: true is the sweater's knit; a function (a found coat,
      // foundbody.js) gives each vertex's colour from its unit direction
      const painter = paint === true ? sweaterStripes : paint;
      const unit = geo.userData.unit, n = geo.attributes.position.count;
      const col = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        c.setHex(painter(unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2]));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    shell.userData.cloth = { key: 'shell' }; // laid over the haunch, sitting and napping (userData.drape, below)
    body.add(shell);
    return shell;
  };
  // The hood is always DOWN, hat or no hat (accessories polish Task 3): a
  // soft scoop lying on the coat at the withers behind the head, with the
  // hoodie's drawstrings down the chest, ONE mesh on the body (backitems.js
  // buildHood), so it follows every pose with the coat.
  // With a backpack, jetpack or wings on, the hood presses flat as it slides
  // back (tuck), under the pack rather than into it.
  const tuck = isPack(accessories.back);
  /** @param {number} color @param {boolean} drawstrings @param {number} [trim] */ const hoodOn = (color, drawstrings, trim) => body.add(buildHood(color, { bodyScale: BODY_SCALE, simple: !!opts.simple, drawstrings, tuck, trim }));
  // A cape is a cloak on the body (CAPE): the cloth shell, its two front
  // edges running from the shoulders to ONE gold clasp at the throat (cape.js
  // CAPE_TIE: the clasp and both bands are one vertex-coloured mesh on the
  // body, re-laid every frame by animator.js tieCape). Small
  // round parts lie ON the cloth (onCape): each is built round in the scaled
  // torso frame, turned to face out of the cloth there, lifted off it, and
  // brought back into the body's frame by 1 / BODY_SCALE, so the torso's
  // scale does not squash it (as the raincoat's buttons are counter-scaled).
  const scaled = new THREE.Vector3(...BODY_SCALE);
  /** @param {THREE.BufferGeometry} geo @param {number} a @param {number} s @param {number} lift @param {THREE.ColorRepresentation} [colour] @param {Parameters<typeof capePoint>[3]} [C] */ const onCape = (geo, a, s, lift, colour, C = CAPE) => {
    const P = capePoint(a, s, undefined, C).multiply(scaled);
    const A = capePoint(a + 0.01, s, undefined, C).multiply(scaled).sub(P), S = capePoint(a, s + 0.01, undefined, C).multiply(scaled).sub(P);
    const n = new THREE.Vector3().crossVectors(S, A).normalize();
    if (n.dot(P) < 0) n.negate();
    geo.deleteAttribute('uv');
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
    geo.translate(P.x + n.x * lift, P.y + n.y * lift, P.z + n.z * lift);
    geo.scale(1 / BODY_SCALE[0], 1 / BODY_SCALE[1], 1 / BODY_SCALE[2]);
    geo.userData.at = P.addScaledVector(n, lift).divide(scaled).toArray();
    if (colour !== undefined) {
      const c = new THREE.Color(colour), cnt = geo.attributes.position.count, col = new Float32Array(cnt * 3);
      for (let k = 0; k < cnt; k++) c.toArray(col, k * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    return geo;
  };
  // A cloth that changes for the sit (CAPE_SIT) keeps both geometries in
  // userData.capeGeo; the animator wears one or the other. Whichever is worn
  // is disposed with the cat, and takes the other with it.
  const sitPair = (/** @type {THREE.BufferGeometry} */ stand, /** @type {THREE.BufferGeometry} */ sit) => {
    let gone = false;
    const both = () => { if (gone) return; gone = true; stand.dispose(); sit.dispose(); };
    stand.addEventListener('dispose', both);
    sit.addEventListener('dispose', both);
    return { stand, sit };
  };
  // paint(a, s) -> hex (a found cape, foundbody.js) colours both cloths over
  // their (a, s) grid; without it the cloth is plain `color`.
  const paintCape = (/** @type {THREE.BufferGeometry} */ geo, /** @type {(a: number, s: number) => number} */ paint) => {
    const [na, ns] = geo.userData.grid, col = new Float32Array(geo.attributes.position.count * 3), c = new THREE.Color();
    for (let j = 0; j <= ns; j++) {
      for (let i = 0; i <= na; i++) c.setHex(paint(-1 + (2 * i) / na, j / ns)).toArray(col, (j * (na + 1) + i) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };
  /** @param {number} color @param {number} accent @param {((a: number, s: number) => number) | null} [paint] */ const capeOn = (color, accent, paint = null) => {
    const material = paint ? litMaterial(0xffffff, { vertexColors: true }) : mat(color);
    material.side = THREE.DoubleSide;
    const geo = sitPair(capeGeometry(opts.simple), capeGeometry(opts.simple, /** @type {any} */ (CAPE_SIT)));
    if (paint) { paintCape(geo.stand, paint); paintCape(geo.sit, paint); }
    const cape = new THREE.Mesh(geo.stand, material);
    cape.userData.cape = true;
    cape.userData.capeGeo = geo;
    cape.userData.cloth = { key: 'cape' };
    body.add(cape);
    // the throat: the collar's seat + its charm's hang, head frame
    const throat = [COLLAR_CHARM[0], -0.14 + neckY + COLLAR_CHARM[1], 0.1 + neckZ + COLLAR_CHARM[2]];
    const taken = isCharmed(collarStyle) || !!accessories.neck;
    const tieMaterial = litMaterial(0xffffff, { vertexColors: true });
    tieMaterial.side = THREE.DoubleSide;
    const shape = { bs: BODY_SCALE, cy: TORSO.CENTRE_Y, chestCentre: underside.userData.chestCentre, balls: underside.geometry.userData.balls };
    const clasp = new THREE.Mesh(capeTieGeometry({ simple: !!opts.simple, clasp: !taken, throat, band: color, gold: accent, shape }), tieMaterial);
    clasp.userData.capeClasp = true;
    clasp.userData.tie = clasp.geometry.userData.tie;
    clasp.name = 'capeClasp';
    body.add(clasp);
  };
  // The confetti cape's dots: CAPE_DOTS spots (a, s) on the back and flanks,
  // each a flattened ball lying on the cloth, merged into ONE vertex-coloured
  // mesh.
  const confettiOnCape = () => {
    const dotsOn = (/** @type {Parameters<typeof capePoint>[3]} */ C) => {
      const g = mergeGeometries(CAPE_DOTS.map(([a, s], i) =>
        onCape(new THREE.SphereGeometry(0.022, 5, 4).scale(1, 1, 0.4), a, s, 0.004, PRIZE_CONFETTI[i % PRIZE_CONFETTI.length], C)));
      g.computeVertexNormals();
      return g;
    };
    const geo = sitPair(dotsOn(CAPE), dotsOn(CAPE_SIT));   // the dots stay on the sit's cloth too
    const dots = new THREE.Mesh(geo.stand, litMaterial(0xffffff, { vertexColors: true }));
    dots.userData.capeDots = true;
    dots.userData.capeGeo = geo;
    dots.userData.cloth = { key: 'dots', pieces: geo.stand.attributes.position.count / CAPE_DOTS.length, lift: 0.004 };
    body.add(dots);
  };
  if (accessories.body === 'hoodie') {
    coatShell(HOODIE_COLOR);
    hoodOn(HOODIE_COLOR, true);
  } else if (accessories.body === 'cape' || accessories.body === 'confetticape') {
    const prize = accessories.body === 'confetticape';
    capeOn(prize ? PRIZE_CAPE : CAPE_COLOR, prize ? PRIZE_GOLD : CAPE_ACCENT);
    if (prize) confettiOnCape();
  } else if (accessories.body === 'raincoat') {
    coatShell(RAINCOAT_COLOR);
    hoodOn(RAINCOAT_COLOR, false);
    for (let i = 0; i < 2; i++) { // toggle buttons down the chest (front is -z)
      // on the shell, in body-local space, so it rides the coat; counter-scaled
      // so the torso's own scale does not squash it
      const dir = [0, 0.35 - i * 0.3, -1];
      const L = Math.hypot(...dir), uy = dir[1] / L;
      const button = ball(0.02, 0x8a6a20, 1, 1, 0.6, 6, 5);
      button.position.copy(torsoSurface(dir).multiplyScalar(shellInflate(uy)));
      button.position.addScaledVector(new THREE.Vector3(...dir).divideScalar(L), 0.008);
      button.scale.set(1 / BODY_SCALE[0], 1 / BODY_SCALE[1], 0.6 / BODY_SCALE[2]);
      body.add(button);
    }
  } else if (accessories.body === 'sweater') {
    coatShell(null, true); // knit stripes are painted: one mesh
  } else if (hasEntry(FOUND_BODY, accessories.body) || shopEntry('BODY', accessories.body)) {
    // a found cape or coat (foundbody.js) or a shop one (shopwear.js), built as the shop's are
    const found = /** @type {import('../types/catmodel.js').FoundBody} */ (/** @type {Record<string, import('../types/catmodel.js').FoundBody>} */ (FOUND_BODY)[/** @type {string} */ (accessories.body)] ?? shopEntry('BODY', accessories.body)), from = body.children.length;
    if (found.kind === 'cape') capeOn(found.colour, found.accent, found.paint ?? null);
    else { coatShell(found.colour, found.paint); if (found.hood) hoodOn(found.colour, true, found.trim); } // a found coat may wear a hood with a fur trim (the Snow Parka)
    tagFound(body.children.slice(from), accessories.body);
  } else {
    addSuit(accessories.body, 'body', (kit, look) => kit.body({ coatShell, look, simple: !!opts.simple, bodyScale: BODY_SCALE }));
  }

  // back: the backpack, jetpack and wings are shaped things built ON the
  // torso and hung on the body (backitems.js, accessories polish Task 2), so
  // they follow every pose; each rests on whatever is outermost on the back —
  // the cape's cloth, a coat shell or the fur. The balloons (below) float.
  if (isPack(accessories.back)) {
    const isCape = bodyKind(accessories.body) === 'cape';
    const isShell = bodyKind(accessories.body) === 'shell';
    const cover = isCape ? 'cape' : isShell ? 'shell' : 'fur';
    const suit = suitPiece(accessories.back);
    if (suit) addSuit(accessories.back, 'pack', (kit, look) => { for (const item of kit.pack({ bodyScale: BODY_SCALE, cover, simple: !!opts.simple, look })) body.add(item); });
    else { const from = body.children.length; for (const item of buildBackItem(accessories.back, { bodyScale: BODY_SCALE, cover, simple: !!opts.simple })) body.add(item); if (shopEntry('PACKS', accessories.back)) tagFound(body.children.slice(from), accessories.back); }
  }
  if (accessories.back === 'balloonbunch') {
    // three balloons on three strings tied at one point over the tail; kept
    // under ~y 1.05 so the whole-cat shop thumbnail still frames them. Only
    // the tie moves onto the new back; the balloons keep their heights.
    const tie = new THREE.Vector3(...onBack(0.05, 0.58, 0.2));
    const tops = [[-0.07, 0.79, 0.19], [0.1, 0.86, 0.22], [0.03, 0.74, 0.14]];
    tops.forEach(([bx, by, bz], i) => {
      floatString(tie, new THREE.Vector3(bx, by, bz), 0.003);
      const balloon = ball(0.075, PRIZE_BALLOONS[i], 1, 1.15, 1, 10, 8);
      balloon.position.set(bx, by + 0.09, bz);
      floatOn(balloon, tie);
    });
  } else if (accessories.back === 'tailballoon') {
    // The Fairground's balloon (src/fairprizes.js). There is no slot for the
    // tail, so it is a back item like the other balloons, and its string is
    // tied on at the very back of the rump, where the tail begins: it floats
    // up behind her, over the tail. A fat yellow balloon with a red band,
    // nothing like the pink Party Balloon over the shoulders.
    const foot = new THREE.Vector3(...onBack(0, 0.5, 0.31)), top = new THREE.Vector3(0, 0.84, 0.4);
    floatString(foot, top, 0.004);
    const knot = ball(0.015, FAIR_BALLOON_BAND, 1, 1, 1, 5, 4);
    knot.position.set(0, 0.86, 0.4);
    floatOn(knot, foot);
    const balloon = ball(0.095, FAIR_BALLOON, 1, 1.12, 1, 10, 8);
    balloon.position.set(0, 0.95, 0.4);
    floatOn(balloon, foot);
    const band = ball(0.0975, FAIR_BALLOON_BAND, 1, 0.34, 1, 10, 4);
    band.position.set(0, 0.95, 0.4);
    floatOn(band, foot);
  } else if (accessories.back === 'balloon') {
    // hovers just over the tail — low enough to stay inside the shop
    // thumbnail's whole-cat framing (~y 1.1 at this plane). The string's foot
    // moves onto the new back; its top, the knot and the balloon keep their heights.
    const foot = new THREE.Vector3(...onBack(0.06, 0.6, 0.2)), top = new THREE.Vector3(0.06, 0.9, 0.2);
    floatString(foot, top, 0.004);
    const knot = ball(0.014, BALLOON_COLOR, 1, 1, 1, 5, 4);
    knot.position.set(0.06, 0.92, 0.2);
    floatOn(knot, foot);
    const balloon = ball(0.09, BALLOON_COLOR, 1, 1.15, 1, 10, 8);
    balloon.position.set(0.06, 1.0, 0.2);
    floatOn(balloon, foot);
  } else if (hasEntry(FOUND_FLOATS, accessories.back) || shopEntry('FLOATS', accessories.back)) {
    // a found (foundbody.js) or shop (shopwear.js) thing floating on strings, with the balloons' kit
    const from = g.children.length;
    (hasEntry(FOUND_FLOATS, accessories.back) ? FOUND_FLOATS[/** @type {keyof typeof FOUND_FLOATS} */ (accessories.back)] : shopEntry('FLOATS', accessories.back))?.({ onBack, floatOn, floatString, ball, mat });
    tagFound(g.children.slice(from), accessories.back);
  }
}

/** @param {CatBase & HeadParts & LegParts & TailParts & HeadWear} c */ export function wearFeet(c) {
  const { accessories, opts, s, legs } = c;

  // feet: small shells on the paw positions. Cuff and stripe hang from the paw.
  // Every item first swaps the toed foot for today's plain paw (R8), so it
  // wraps the shape it was made for and sits exactly where it always sat.
  const plainPaw = (/** @type {THREE.Object3D} */ leg) => {
    const paw = leg.userData.paw;
    paw.geometry.dispose();
    paw.geometry = plainPawGeometry();
    return paw;
  };
  if (accessories.feet === 'booties') {
    for (const leg of legs) {
      plainPaw(leg);
      leg.userData.paw.material = mat(0xf2c14e);
      leg.userData.paw.scale.multiplyScalar(1.15);
    }
  } else if (accessories.feet === 'goldbooties') {
    // shiny gold paws with a darker gold cuff at the ankle
    for (const leg of legs) {
      plainPaw(leg);
      leg.userData.paw.material = mat(PRIZE_GOLD);
      leg.userData.paw.scale.multiplyScalar(1.18);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 8), mat(0xd9a000));
      cuff.position.set(0, PAW_Y + 0.0385, 0);
      leg.add(cuff);
    }
  } else if (accessories.feet === 'sneakers') {
    for (const leg of legs) {
      plainPaw(leg);
      leg.userData.paw.material = mat(SNEAKER_WHITE);
      leg.userData.paw.scale.set(1.2, 0.95, 1.25);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.09), mat(SNEAKER_ACCENT));
      stripe.position.set(0, PAW_Y - 0.0115, 0);
      leg.add(stripe);
    }
  } else if (accessories.feet === 'rainboots') {
    for (const leg of legs) {
      plainPaw(leg);
      leg.userData.paw.material = mat(RAINBOOT_COLOR);
      leg.userData.paw.scale.set(1.15, 1.4, 1.15);
    }
  } else if (accessories.feet === 'socks') {
    legs.forEach((leg, i) => {
      plainPaw(leg);
      leg.userData.paw.material = mat(SOCK_COLORS[i % SOCK_COLORS.length]);
      leg.userData.paw.scale.set(1.1, 1.3, 1.1);
    });
  } else if (hasEntry(FOUND_FEET, accessories.feet) || shopEntry('FEET', accessories.feet)) {
    // found (foundfeet.js) or shop (shopwear.js) boots: each paw, and what is hung on each leg, is tagged
    const from = legs.map((leg) => leg.children.length);
    (hasEntry(FOUND_FEET, accessories.feet) ? FOUND_FEET[/** @type {keyof typeof FOUND_FEET} */ (accessories.feet)] : shopEntry('FEET', accessories.feet))?.(legs, { plainPaw, mat, PAW_Y });
    legs.forEach((leg, i) => tagFound([leg.userData.paw, ...leg.children.slice(from[i])], accessories.feet));
  } else {
    addSuit(accessories.feet, 'boots', (kit, look) => kit.boots(legs, { plainPaw, mat, PAW_Y, look, simple: !!opts.simple }));
  }

  // A feet item that makes the paw taller (scale.y > 1) would push its sole
  // into the ground (R2). Lift the paw, and whatever hangs with it, by the
  // extra half-height, so the sole stays where a bare paw's is. A flatter
  // shell (the sneaker, 0.95) is left alone: it clears the ground already.
  for (const leg of legs) {
    const lift = PAW_HALF * Math.max(0, leg.userData.paw.scale.y - 1);
    if (lift) for (const part of leg.children.slice(1)) part.position.y += lift;
  }
}

/** @typedef {ReturnType<typeof wearHead>} HeadWear */
