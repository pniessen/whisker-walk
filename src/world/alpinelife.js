// =============================================================================
// ALPINE VILLAGE (slice 2: life). THE DRAWING of the village's ambient life: three cows and two goats (the farm's own models, one look table each, a small bell at the neck), three swallows and a distant eagle,
// two marmots at their burrow by the north wall and a hare on the meadow (the shared nature kit, natureanimals.js), and two cheesemakers (one at the dairy turning a cheese, one by the fountain). Where each one IS comes from alpinelifemove.js alone, a pure function of the
// life's one clock T; under reduced motion T stays at 0 and everything holds still at its spot. Nothing is solid, nothing chases, nothing is frightened: they only look up at the cat.
// Part of the lazy stage (alpinestageb.js); nothing here runs at start-up. Draws no random number and reads no clock. The ambient sound is the existing wind and water layers (audioambient.js, 'alpine').
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCow, buildGoat, farmAnimalMaterial } from '../farmmodels.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './alpinevillagelifeplan.js';
import * as M from './alpinelifemove.js';
import { slopeY, flowers, slopeTrees, slopeRocks, pathGap, ALPINEVILLAGE_BOUNDS as BOUNDS } from './alpinevillageplan.js';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { createFountainDrips } from './alpinefountaindrips.js';
import { makeAnimals, animalTier } from './natureanimals.js';
import { makeBurrow } from './natureanimalhome.js';

const COW_SIZE = 1.1, GOAT_SIZE = 1.25; // as the farm draws them (src/farmsimcore.js, src/farmpose.js)
const COW_LOOKS = ['patches', 'brown', 'brown'], GOAT_LOOKS = ['white', 'tan']; // two brown-and-white cows and a tan one are the plan's order; the goats are one white, one tan
const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);

/** The alpine chough: the kit's crow, glossy black, a slim yellow beak that curves down, red legs. */
const CHOUGH = Object.freeze({ size: 1, beak: { len: 0.05, depth: 0.0125, curve: 0.38, wide: 0.85 }, tail: { len: 0.14, width: 0.055 }, colours: [0x1c1d23, 0x2d2e36, 0x1c1d23, 0x111217], beakColour: 0xf2c230, legColour: 0xd2392b });

/** A little brass bell on its strap: a cone and a clapper, hung at the neck. */
const bellGeo = () => merged([K.paint(K.place(new THREE.ConeGeometry(0.07, 0.11, 8, 1, true), 0, 0, 0), 0xd9a93a, 0), ball(0.025, 0, -0.07, 0, 0x7a5a1e), K.paint(K.place(new THREE.TorusGeometry(0.07, 0.015, 4, 10), 0, 0.06, 0, { pitch: Math.PI / 2 }), 0x6b4a2e, 0)]);

/** A bird facing +z: body and tail (merged) plus one wing geometry, hinged at the shoulder, used for both wings (the right one mirrored by scale). */
function birdGeos(/** @type {number} */ body, /** @type {number} */ belly, /** @type {number} */ span) {
  return {
    body: merged([
      ball(0.1, 0, 0, 0, body, { sz: 2.1, sy: 0.8 }), ball(0.065, 0, 0.03, 0.2, body), // body and head
      K.paint(K.place(new THREE.ConeGeometry(0.03, 0.13, 4), 0, 0, 0.29, { pitch: Math.PI / 2 }), 0xe8b04a, 0), // beak
      K.paint(K.place(new THREE.ConeGeometry(0.07, 0.3, 4), 0, 0, -0.32, { pitch: -Math.PI / 2 }), body, 0), // forked tail, one cone
      ball(0.08, 0, -0.04, 0.02, belly, { sz: 1.7, sy: 0.7 }),
    ]),
    wing: K.paint(K.place(new THREE.BoxGeometry(span, 0.015, 0.24), span / 2, 0, 0), body, 0),
  };
}

/** A person facing +z: legs, an apron over a shirt, a round head with a cap; the arm that waves is its own piece, hinged at the shoulder. */
function personGeos() {
  return {
    body: merged([
      K.paint(K.place(new THREE.BoxGeometry(0.16, 0.8, 0.2), -0.11, 0.4, 0), 0x4a4a58, 0), K.paint(K.place(new THREE.BoxGeometry(0.16, 0.8, 0.2), 0.11, 0.4, 0), 0x4a4a58, 0),
      K.paint(K.place(new THREE.BoxGeometry(0.46, 0.62, 0.28), 0, 1.09, 0), 0xe9e2d0, 0), // the shirt
      K.paint(K.place(new THREE.BoxGeometry(0.4, 0.66, 0.05), 0, 0.98, 0.15), 0xf4f1ea, 0), // the apron
      ball(0.19, 0, 1.66, 0, 0xe0b48c), K.paint(K.place(new THREE.CylinderGeometry(0.17, 0.19, 0.08, 10), 0, 1.83, 0), 0xf4f1ea, 0), // head and cap
      ball(0.025, -0.06, 1.68, 0.15, 0x2a1c14), ball(0.025, 0.06, 1.68, 0.15, 0x2a1c14),
      K.paint(K.place(new THREE.BoxGeometry(0.1, 0.55, 0.12), -0.3, 1.1, 0), 0xe9e2d0, 0), // the still arm
    ]),
    arm: merged([K.paint(K.place(new THREE.BoxGeometry(0.1, 0.55, 0.12), 0, -0.25, 0), 0xe9e2d0, 0), ball(0.06, 0, -0.55, 0, 0xe0b48c)]),
  };
}

/** Where the wild ground animals may go: inside the rim, off the paths, clear of the pines and boulders. */
const BLOCKED = [...slopeTrees().map((t) => [t.x, t.z, 0.45 * t.s + 0.35]), ...slopeRocks().map((r) => [r.x, r.z, r.r + 0.35])];
const wildFree = (/** @type {number} */ x, /** @type {number} */ z) => x > BOUNDS.minX + 2 && x < BOUNDS.maxX - 2 && z > BOUNDS.minZ + 2.6 && z < BOUNDS.maxZ - 2 && pathGap(x, z) > 0.4 && !BLOCKED.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);

export function createAlpineLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'alpine:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const animalMat = farmAnimalMaterial();
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  const keep = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; };
  const bell = keep(bellGeo());

  // ---- the herd ------------------------------------------------------------------------------------------------------------------------
  const herd = L.HERD.map((def, i) => {
    const cow = i < L.LIFE_COUNTS.cows, built = cow ? buildCow(COW_LOOKS[i], animalMat) : buildGoat(GOAT_LOOKS[i - L.LIFE_COUNTS.cows], animalMat);
    const root = mark(new THREE.Group());
    root.name = `alpine:${cow ? 'cow' : 'goat'}:${i}`;
    built.group.scale.setScalar(cow ? COW_SIZE : GOAT_SIZE);
    root.add(built.group);
    const b = mark(new THREE.Mesh(bell, mat));
    b.position.set(0, cow ? 0.95 : 0.62, cow ? 0.7 : 0.4);
    root.add(b);
    group.add(root);
    return { def, root, bell: b, off: i * 5.3, pose: M.newPose() };
  });

  // ---- the birds -----------------------------------------------------------------------------------------------------------------------
  const swallowG = birdGeos(0x2f4a78, 0xf0e8d8, 0.34), eagleG = birdGeos(0x5a4632, 0x8a7458, 1.0);
  for (const g of [swallowG.body, swallowG.wing, eagleG.body, eagleG.wing]) keep(g);
  /** @param {string} name @param {ReturnType<typeof birdGeos>} g @param {number} scale */
  const makeBird = (name, g, scale) => {
    const root = mark(new THREE.Group());
    root.name = name;
    root.add(mark(new THREE.Mesh(g.body, mat)));
    const wings = [1, -1].map((s) => { const w = mark(new THREE.Mesh(g.wing, mat)); w.scale.x = s; root.add(w); return w; });
    root.scale.setScalar(scale);
    group.add(root);
    return { root, wings };
  };
  const swallows = L.SWALLOWS.map((def, i) => ({ def, off: i * 3.1, pose: /** @type {M.Pose & { y: number, bank: number }} */ ({ ...M.newPose(), y: 0, bank: 0 }), ...makeBird(`alpine:swallow:${i}`, swallowG, 1) }));
  const eagle = { pose: /** @type {M.Pose & { y: number, bank: number }} */ ({ ...M.newPose(), y: 0, bank: 0 }), ...makeBird('alpine:eagle', eagleG, 2.4) };

  // ---- the wild ground animals (the nature kit): the marmot and its mate at their burrow under the north wall, a mountain hare on the mid meadow ---------------------
  const wildQ = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && animalTier(ctx.tier?.rung ?? 0) === 'high' ? 'low' : animalTier(ctx.tier?.rung ?? 0);
  const marmots = makeAnimals({ animals: L.MARMOTS.map((m) => ({ kind: 'marmot', scale: 1.15, ...m })), seed: 11, quality: wildQ, reducedMotion: still, ground: slopeY, ok: wildFree, name: 'alpine:marmot' });
  const hare = makeAnimals({ animals: [{ kind: 'hare', scale: 1.15, ...L.HARE, look: { coat: 0x8f7d66 } }], seed: 12, quality: wildQ, reducedMotion: still, ground: slopeY, ok: wildFree, name: 'alpine:hare' });
  const burrow = makeBurrow({ homes: [L.MARMOT_BURROW], seed: 3, quality: wildQ, ground: slopeY, name: 'alpine:burrow' });
  group.add(marmots.object, hare.object, burrow.object);

  // ---- the nature kit's proof: the choughs on the east meadow and the butterflies over its flowers (never in a pine or a boulder) -----------------------------
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const blocked = [...slopeTrees().map((t) => [t.x, t.z, 0.5 * t.s + 0.6]), ...slopeRocks().map((r) => [r.x, r.z, r.r + 0.5])];
  const free = (/** @type {number} */ x, /** @type {number} */ z) => x > BOUNDS.minX + 3 && x < BOUNDS.maxX - 3 && z > BOUNDS.minZ + 6 && z < BOUNDS.maxZ - 3 && !blocked.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);
  const choughs = makeBirds({ birds: L.CHOUGHS.map((c, i) => ({ kind: 'crow', x: c.x, z: c.z, y: slopeY(c.x, c.z), yaw: i * 1.3 })), look: CHOUGH, seed: 21, quality, reducedMotion: still, ground: slopeY, ok: free, name: 'alpine:choughs' });
  const butterflies = makeInsects({ insects: L.BUTTERFLY_HOMES.map((b) => ({ kind: 'butterfly', x: b.x, z: b.z, y: slopeY(b.x, b.z) + 0.3, scale: 1.5 })), sites: flowers().map((f) => [f.x, slopeY(f.x, f.z) + 0.3, f.z]), seed: 5, quality, reducedMotion: still, name: 'alpine:butterflies' });
  scene.add(choughs.object, butterflies.object); // (in the scene, beside the life's group: the group's own draws are another pass's to count)

  // ---- the cheesemakers ----------------------------------------------------------------------------------------------------------------
  const pg = personGeos();
  keep(pg.body); keep(pg.arm);
  const makers = [L.CHEESEMAKER_DAIRY, L.CHEESEMAKER_FOUNTAIN].map((def, i) => {
    const root = mark(new THREE.Group());
    root.name = `alpine:cheesemaker:${i}`;
    root.add(mark(new THREE.Mesh(pg.body, mat)));
    const arm = mark(new THREE.Mesh(pg.arm, mat));
    arm.position.set(0.3, 1.38, 0);
    root.add(arm);
    group.add(root);
    return { def, root, arm, pose: /** @type {M.Pose & { sway: number }} */ ({ ...M.newPose(), sway: 0 }) };
  });

  const drips = createFountainDrips({ scene, tier: ctx.tier, reducedMotion: still }); // the fountain's trickle: one small pooled Points

  // ---- per frame -----------------------------------------------------------------------------------------------------------------------
  let T = 0, drawn = 0, disposed = false;
  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    const t = T;
    drawn++;
    drips.update(dt);
    for (const h of herd) {
      M.herdPose(h.def, t + (still ? 0 : h.off), cat, h.pose);
      const p = h.pose;
      h.root.position.set(p.x, slopeY(p.x, p.z), p.z);
      h.root.rotation.y = p.yaw;
      h.root.rotation.x = still ? 0 : (1 - p.look) * 0.02 * (1 - p.moving) * Math.sin(t * 1.4 + h.off); // a slow, grazing nod; head up when she is near
      h.bell.rotation.z = still ? 0 : p.moving ? Math.sin(t * 6 + h.off) * 0.25 : 0;
    }
    for (const s of swallows) {
      M.swallowPose(s.def, t + (still ? 0 : s.off), s.pose);
      const p = s.pose;
      s.root.position.set(p.x, slopeY(p.x, p.z) + p.y, p.z);
      s.root.rotation.set(0, p.yaw, p.bank, 'YXZ');
      const flap = still ? 0.2 : Math.sin(t * 14 + s.off) * 0.7;
      s.wings[0].rotation.z = flap; s.wings[1].rotation.z = -flap;
    }
    M.eaglePose(t, eagle.pose);
    eagle.root.position.set(eagle.pose.x, slopeY(eagle.pose.x, eagle.pose.z) + eagle.pose.y, eagle.pose.z);
    eagle.root.rotation.set(0, eagle.pose.yaw, eagle.pose.bank, 'YXZ');
    const glide = still ? 0.12 : Math.sin(t * 0.8) * 0.08; // wings held out, rocking a little
    eagle.wings[0].rotation.z = glide; eagle.wings[1].rotation.z = -glide;
    marmots.update(t, cat ?? null);
    hare.update(t, cat ?? null);
    choughs.update(t, cat);
    butterflies.update(t, cat);
    for (const m of makers) {
      M.cheesemakerPose(m.def, t, cat, m.pose);
      const p = m.pose;
      m.root.position.set(p.x, slopeY(p.x, p.z), p.z);
      m.root.rotation.y = p.yaw;
      m.arm.rotation.z = still ? (p.look > 0.5 ? 2.6 : 0) : p.near ? 2.6 + p.sway : p.sway; // the waving hand up when she is near; else turning the cheese
    }
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({
      frames: drawn,
      herd: herd.map((h) => ({ x: h.pose.x, z: h.pose.z, yaw: h.pose.yaw, look: h.pose.look })),
      swallows: swallows.map((s) => ({ x: s.pose.x, z: s.pose.z, y: s.pose.y })),
      eagle: { x: eagle.pose.x, z: eagle.pose.z, y: eagle.pose.y },
      marmot: marmots.animals[0] ? { x: marmots.animals[0].x, z: marmots.animals[0].z, yaw: marmots.animals[0].yaw, look: marmots.animals[0].alert } : { x: L.MARMOT.x, z: L.MARMOT.z, yaw: 0, look: 0 },
      wild: [...marmots.animals, ...hare.animals].map((a) => ({ x: a.x, z: a.z, yaw: a.yaw, mode: a.mode, alert: a.alert, sit: a.sit })),
      cheesemakers: makers.map((m) => ({ x: m.pose.x, z: m.pose.z, yaw: m.pose.yaw, look: m.pose.look })),
      choughs: choughs.birds.map((/** @type {import("./naturebirdmove.js").Bird} */ b) => ({ x: b.x, z: b.z, y: b.y, mode: b.mode, alert: b.alert })),
      butterflies: butterflies.insects.map((/** @type {import("./natureinsectmove.js").Insect} */ b) => ({ x: b.x, y: b.y, z: b.z })),
    }),
    /** The nature kit's animals and burrow (a test and the picture page read them). */
    wild: { marmots, hare, burrow },
    choughs, butterflies,
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      marmots.dispose(); hare.dispose(); burrow.dispose();
      choughs.dispose(); butterflies.dispose();
      for (const g of geos) g.dispose();
      drips.dispose();
      mat.dispose();
      animalMat.dispose();
      group.traverse((o) => { if (o instanceof THREE.Mesh && !geos.includes(o.geometry)) o.geometry.dispose(); });
    },
  };
}
