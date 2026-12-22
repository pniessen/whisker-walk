// =============================================================================
// CASTLE HILL (slice 2: life). THE DRAWING of the hill's ambient life: Merlon (an old grey cat, white bib, one folded ear: naps by the well, wakes and turns when the cat comes), the two
// strays (ginger, black-and-white: they watch and greet), six jackdaws (hop on the walls, one carries twigs to the broken corner, all lift away gently when the cat comes near and settle again),
// four swallows (loops over the courtyard and under the arch), the gardener (sweeps leaf piles, waves) and a few butterflies and bees far off over the wallflowers.
// Where each one IS comes from castlehilllifepose.js and castlehilllifeplan.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everything holds
// still. Nothing is solid, nothing chases, nothing is caught. Needs no button: every reaction happens as she comes near (a head turns, a tail lifts, a bird lifts, the leaves puff up when she
// hops into a pile). Sounds are the game's existing meow ('mew' and 'chirp' kinds) through its own audio object, silent when muted. Part of the lazy stage (castlehillstageb.js).
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './castlehilllifeplan.js';
import * as S from './castlehilllifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

/** A sitting cat facing +z (its head is its own piece; the tail pivots at its root). `fur` the coat, `belly` the bib, `folded` one ear bent over (Merlon). */
function catGeos(/** @type {number} */ fur, /** @type {number} */ belly, /** @type {number} */ eye, folded = false, scale = 1) {
  const s = scale;
  const body = merged([ball(0.26 * s, 0, 0.26 * s, -0.04, fur, { sy: 1.05, sz: 1.2 }), ball(0.16 * s, 0, 0.2 * s, 0.17 * s, belly), ball(0.09 * s, -0.14 * s, 0.07 * s, 0.2 * s, fur), ball(0.09 * s, 0.14 * s, 0.07 * s, 0.2 * s, fur)]);
  const head = merged([
    ball(0.15 * s, 0, 0, 0, fur, { sz: 0.9 }), cone(0.06 * s, 0.14 * s, -0.09 * s, 0.14 * s, 0, fur), cone(0.06 * s, folded ? 0.07 * s : 0.14 * s, 0.09 * s, folded ? 0.12 * s : 0.14 * s, 0, fur, folded ? { roll: -1.1 } : {}),
    ball(0.03 * s, -0.06 * s, 0.03 * s, 0.12 * s, eye), ball(0.03 * s, 0.06 * s, 0.03 * s, 0.12 * s, eye), ball(0.025 * s, 0, -0.02 * s, 0.14 * s, 0xd9948a),
  ]);
  const tail = K.paint(K.place(new THREE.CylinderGeometry(0.035 * s, 0.05 * s, 0.5 * s, 6), 0, 0.25 * s, 0, { pitch: 0.5 }), fur, 0);
  return { body, head, tail };
}
/** A bird facing +z: body, head, beak, a fan tail; the wings are their own piece (they flap by squashing). `size` scales it. */
function birdGeos(/** @type {number} */ top, /** @type {number} */ belly, /** @type {number} */ size, forked = false) {
  const s = size;
  const body = merged([ball(0.1 * s, 0, 0, 0, top, { sz: 1.7 }), ball(0.06 * s, 0, 0.01 * s, 0.1 * s, belly, { sz: 1.3 }), ball(0.07 * s, 0, 0.08 * s, 0.17 * s, top),
    cone(0.03 * s, 0.09 * s, 0, 0.07 * s, 0.25 * s, 0x2a2a2a, { pitch: Math.PI / 2 }),
    K.paint(K.place(new THREE.BoxGeometry(0.1 * s, 0.015, 0.2 * s), 0, 0, -0.26 * s), top, 0),
    ...(forked ? [K.paint(K.place(new THREE.BoxGeometry(0.02 * s, 0.015, 0.16 * s), -0.06 * s, 0, -0.38 * s, { yaw: 0.2 }), top, 0), K.paint(K.place(new THREE.BoxGeometry(0.02 * s, 0.015, 0.16 * s), 0.06 * s, 0, -0.38 * s, { yaw: -0.2 }), top, 0)] : [])]);
  const wings = merged([-1, 1].map((d) => K.paint(K.place(new THREE.BoxGeometry(0.3 * s, 0.015, 0.11 * s), d * 0.14 * s, 0.05 * s, -0.04 * s, { yaw: d * 0.55 }), top, 0))); // two wings swept back, not a plank across
  return { body, wings };
}
/** The gardener: a long coat, a round head, a wide hat, a broom (its own piece, swings) and a raised arm (its own piece, waves). */
function gardenerGeos() {
  const body = merged([K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.32, 1.0, 8), 0, 0.5, 0), 0x6f8a56, 0), ball(0.17, 0, 1.2, 0, 0xb9825a), K.paint(K.place(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 10), 0, 1.33, 0), 0xe0c070, 0), K.paint(K.place(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 8), 0, 1.4, 0), 0xe0c070, 0), ball(0.025, -0.06, 1.22, 0.15, 0x2a1c14), ball(0.025, 0.06, 1.22, 0.15, 0x2a1c14)]);
  const broom = merged([K.paint(K.place(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), 0, 0.6, 0), 0x6b4a2e, 0), K.paint(K.place(new THREE.ConeGeometry(0.14, 0.3, 6), 0, 0.05, 0), 0xc9a84c, 0)]);
  const arm = K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 5), 0, 0.25, 0), 0x6f8a56, 0);
  return { body, broom, arm };
}
const leafPile = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ i) => K.paint(K.blob(p.x, S.Y.yard + 0.1, p.z, 0.7, 300 + i, { squash: 0.55 }), [0xd8782c, 0xe0a830, 0xc84c30][i % 3], 0);

const PUFF = { each: 10, life: 1.6 }; // leaves per pile, seconds a puff lasts

export function createCastleHillLife(/** @type {{ scene: import('three').Scene, audio?: { meow?: (v?: number, p?: number, voice?: object, kind?: string) => void } | null, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'castlehill:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Object3D} */ parent) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); parent.add(m); return m; };
  const node = (/** @type {string} */ name) => { const g = mark(new THREE.Group()); g.name = name; group.add(g); return g; };

  // ---- the cats ---------------------------------------------------------------------------------------------------------------------------
  /** @param {string} name @param {ReturnType<typeof catGeos>} g */
  const cat = (name, g) => { const root = node(name), body = mesh(g.body, root), head = mesh(g.head, root), tail = mesh(g.tail, root); head.position.set(0, 0.5, 0.12); tail.position.set(0, 0.04, -0.28); return { root, body, head, tail }; };
  const merlon = cat('castlehill:merlon', catGeos(0x8a8f96, 0xf2efe8, 0xc9b24a, true, 1.1));
  merlon.head.position.set(0, 0.5, 0.14);
  const strays = [catGeos(0xd9863a, 0xf2e6d0, 0x6a8a3a), catGeos(0x2a2a2e, 0xf2efe8, 0xc9b24a)].map((g, i) => { const c = cat(`castlehill:stray:${S.STRAYS[i].id}`, g); c.head.position.set(0, 0.46, 0.12); return c; });

  // ---- the jackdaws, the swallows ---------------------------------------------------------------------------------------------------------
  const bird = (/** @type {string} */ name, /** @type {ReturnType<typeof birdGeos>} */ g) => { const root = node(name), body = mesh(g.body, root), wings = mesh(g.wings, root); return { root, body, wings }; };
  const jackdaws = L.JACKDAWS.map((_, i) => bird(`castlehill:jackdaw:${i}`, birdGeos(0x3a3d44, 0x8a8e96, 1.15)));
  const twigGeo = K.paint(K.place(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4), 0, 0.02, 0.3, { pitch: Math.PI / 2 }), 0x6b4a2e, 0);
  const twig = mesh(twigGeo, jackdaws[S.JD_TWIG].root);
  const swallows = bare ? [] : L.SWALLOWS.map((_, i) => bird(`castlehill:swallow:${i}`, birdGeos(0x1f2f52, 0xf0e6d6, 0.8, true)));

  // ---- the gardener and the leaf piles ----------------------------------------------------------------------------------------------------
  const gg = gardenerGeos();
  const gardener = node('castlehill:gardener');
  mesh(gg.body, gardener);
  const broom = mesh(gg.broom, gardener); broom.position.set(0.35, 0, 0.35);
  const arm = mesh(gg.arm, gardener); arm.position.set(-0.28, 0.95, 0);
  const piles = L.LEAF_PILES.map((p, i) => { const m = mesh(leafPile(p, i), group); m.name = `castlehill:leafpile:${i}`; return m; });

  // ---- the leaf puffs (one Points draw) and the far critters (one Points draw) ----------------------------------------------------
  const nPuff = L.LEAF_PILES.length * PUFF.each, puffPos = new Float32Array(nPuff * 3), puffCol = new Float32Array(nPuff * 3), c = new THREE.Color();
  for (let i = 0; i < nPuff; i++) { c.setHex([0xd8782c, 0xe0a830, 0xc84c30, 0xeab640][i % 4]); puffCol.set([c.r, c.g, c.b], i * 3); }
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  puffGeo.setAttribute('color', new THREE.BufferAttribute(puffCol, 3));
  const puffMat = new THREE.PointsMaterial({ size: 0.2, sizeAttenuation: true, vertexColors: true, fog: true });
  const puffs = mark(new THREE.Points(puffGeo, puffMat));
  puffs.name = 'castlehill:leaf-puffs'; puffs.frustumCulled = false;
  group.add(puffs);
  const nCrit = bare ? 0 : 6, critPos = new Float32Array(Math.max(nCrit, 1) * 3), critCol = new Float32Array(Math.max(nCrit, 1) * 3);
  for (let i = 0; i < nCrit; i++) { c.setHex(i < 3 ? [0xf2a8c0, 0xf2d24a, 0xa8c8f2][i] : 0xe0b020); critCol.set([c.r, c.g, c.b], i * 3); }
  const critGeo = new THREE.BufferGeometry();
  critGeo.setAttribute('position', new THREE.BufferAttribute(critPos, 3));
  critGeo.setAttribute('color', new THREE.BufferAttribute(critCol, 3));
  critGeo.setDrawRange(0, nCrit);
  const critMat = new THREE.PointsMaterial({ size: 0.16, sizeAttenuation: true, vertexColors: true, fog: true });
  const crit = mark(new THREE.Points(critGeo, critMat));
  crit.name = 'castlehill:critters'; crit.frustumCulled = false;
  group.add(crit);

  // ---- per frame --------------------------------------------------------------------------------------------------------------------------
  /** @type {S.Out} */ const mo = {}, go = {};
  const so = /** @type {S.Out[]} */ ([{}, {}]), jo = L.JACKDAWS.map(() => /** @type {S.Out} */ ({})), wo = L.SWALLOWS.map(() => /** @type {S.Out} */ ({}));
  const co = { x: 0, y: 0, z: 0 };
  const puffAt = L.LEAF_PILES.map(() => -100), inPile = L.LEAF_PILES.map(() => false);
  const greeted = { merlon: false, ginger: false, bw: false }, wasUp = jackdaws.map(() => false);
  let T = S.STILL_T, drawn = 0, disposed = false, lastChirp = -100, lastCat = /** @type {{ x: number, z: number, y?: number } | undefined} */ (undefined);
  const say = (/** @type {number} */ vol, /** @type {number} */ pitch, /** @type {string} */ kind) => { try { audio?.meow?.(vol, pitch, {}, kind); } catch { /* a stubbed audio: stay silent */ } };
  const num = (/** @type {S.Out} */ o, /** @type {string} */ k) => /** @type {number} */ (o[k]);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number, y?: number } | undefined} */ catAt) {
    if (disposed) return;
    lastCat = catAt;
    if (!still) T += Math.min(dt, 0.1);
    drawn++;
    // Merlon: asleep she is a loaf; awake she sits up, turns her head to the cat and lifts her tail; a small mew once as the cat comes close
    S.merlonPose(T, catAt, mo);
    merlon.root.position.set(num(mo, 'x'), num(mo, 'y'), num(mo, 'z')); merlon.root.rotation.y = num(mo, 'yaw');
    merlon.root.scale.set(1, mo.asleep ? 0.62 : 1, mo.asleep ? 1.1 : 1);
    merlon.head.rotation.x = mo.asleep ? 0.5 : -0.1 * num(mo, 'look');
    merlon.tail.rotation.set(-0.3 - 0.7 * num(mo, 'look') * (mo.greet ? 1 : 0.5), still ? 0 : Math.sin(T * 2) * 0.2 * num(mo, 'look'), 0);
    if (mo.greet && !greeted.merlon) say(0.35, 0.8, 'mew');
    greeted.merlon = !!mo.greet || (greeted.merlon && !!mo.near);
    // the strays: sit, turn to the cat within 5 m, greet (tail up and swaying, a mew) within 2.5 m
    strays.forEach((s, i) => {
      S.strayPose(i, T, catAt, so[i]);
      s.root.position.set(num(so[i], 'x'), num(so[i], 'y'), num(so[i], 'z')); s.root.rotation.y = num(so[i], 'yaw');
      s.tail.rotation.set(-0.5 - (so[i].greet ? 0.8 : 0), still ? 0 : num(so[i], 'tail'), 0);
      s.head.rotation.x = so[i].near ? -0.12 : 0.1;
      const id = S.STRAYS[i].id === 'bw' ? 'bw' : 'ginger';
      if (so[i].greet && !greeted[id]) say(0.4, i ? 1.1 : 1.25, 'mew');
      greeted[id] = !!so[i].greet || (greeted[id] && !!so[i].near);
    });
    // the jackdaws: hop, carry, lift away as the cat comes close and settle again; never touched, never frightened off for good
    jackdaws.forEach((j, i) => {
      S.jackdawPose(i, T, catAt, jo[i]);
      j.root.position.set(num(jo[i], 'x'), num(jo[i], 'y'), num(jo[i], 'z')); j.root.rotation.y = num(jo[i], 'yaw');
      const up = num(jo[i], 'lift') > 0.05;
      j.wings.scale.y = still ? 1 : up ? 1 + Math.sin(T * 22 + i) * 2.5 : 1;
      j.wings.scale.x = up ? 1 : 0.55; // folded when perched
      if (up && !wasUp[i] && T - lastChirp > 1.2) { say(0.18, 1.9 + i * 0.05, 'chirp'); lastChirp = T; }
      wasUp[i] = up;
    });
    twig.visible = !!jo[S.JD_TWIG].twig;
    swallows.forEach((s, i) => {
      S.swallowPose(i, T, wo[i]);
      s.root.position.set(num(wo[i], 'x'), num(wo[i], 'y'), num(wo[i], 'z')); s.root.rotation.set(0, num(wo[i], 'yaw'), num(wo[i], 'bank'), 'YXZ');
      s.wings.scale.y = still ? 1 : 1 + num(wo[i], 'flap') * 1.5;
    });
    // the gardener: sweeps at each pile, turns to the cat and waves within 8 m
    S.gardenerPose(T, catAt, go);
    gardener.position.set(num(go, 'x'), num(go, 'y'), num(go, 'z')); gardener.rotation.y = num(go, 'yaw');
    broom.rotation.set(0.35 + num(go, 'sweep') * 0.35, 0, 0.3);
    arm.rotation.z = -Math.PI * 0.8 * num(go, 'waving') - (still ? 0 : Math.sin(T * 6) * 0.25 * num(go, 'waving'));
    // the leaf piles: hop in and they puff up (each leaf one seeded arc), settling in 1.6 s
    L.LEAF_PILES.forEach((p, i) => {
      const d = S.reach(catAt, p, S.Y.yard), inside = d < S.NEAR.pile;
      if (inside && !inPile[i]) puffAt[i] = T;
      inPile[i] = inside;
      const age = T - puffAt[i], on = age >= 0 && age < PUFF.life;
      piles[i].scale.set(1 + (on ? 0.2 * Math.sin((age / PUFF.life) * Math.PI) : 0), on ? 1 - 0.3 * Math.exp(-age * 5) : 1, 1);
      for (let k = 0; k < PUFF.each; k++) {
        const j = (i * PUFF.each + k) * 3, ang = k * 2.399 + i, r = (0.25 + (k % 4) * 0.18) * Math.max(age, 0) * 1.4;
        puffPos[j] = p.x + Math.cos(ang) * r; puffPos[j + 2] = p.z + Math.sin(ang) * r;
        puffPos[j + 1] = on ? S.Y.yard + 0.3 + age * 2.4 - age * age * 1.6 : S.Y.yard - 3; // out of sight under the floor when idle
      }
    });
    puffGeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < nCrit; i++) { S.critterPose(i, T, co); critPos[i * 3] = co.x; critPos[i * 3 + 1] = co.y; critPos[i * 3 + 2] = co.z; }
    critGeo.attributes.position.needsUpdate = true;
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, cat: lastCat, merlon: { x: num(mo, 'x'), z: num(mo, 'z'), asleep: !!mo.asleep, look: num(mo, 'look'), greeted: greeted.merlon }, strays: so.map((o) => ({ greet: !!o.greet, near: !!o.near })), jackdawsUp: wasUp.filter(Boolean).length, jackdaws: jo.map((o) => ({ x: num(o, 'x'), y: num(o, 'y'), z: num(o, 'z') })), gardener: { x: num(go, 'x'), z: num(go, 'z'), waving: num(go, 'waving') }, puffing: puffAt.filter((a) => T - a >= 0 && T - a < PUFF.life).length }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of [...geos, puffGeo, critGeo]) g.dispose();
      for (const m of [mat, puffMat, critMat]) m.dispose();
    },
  };
}
