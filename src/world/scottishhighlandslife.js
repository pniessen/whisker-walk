// The Highland Loch's life, drawn (slice 2): the lamb on the west shore, the ewe on the east slope, the still heron (it goes into the
// shallows for a little while if the cat comes near), the far deer's slow heads on the ridge, the mist over the loch, the peat fire at
// the bothy's door with its chimney smoke, and the quiet sounds. Where each one IS comes from scottishhighlandslifepose.js, a pure
// function of the life's clock; under reduced motion everything holds one pose and the mist is one thin fixed sheet. Animals only (R1),
// nothing frightening or harmed (R4, R5, R8). Part of the lazy stage (scottishhighlandsstageb.js); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as P from './scottishhighlandsplan.js';
import * as Q from './scottishhighlandslifepose.js';

const WOOL = 0xf4efe2, SHEEP_DARK = 0x3a3230, HERON_GREY = 0x8a98a4, DEER = 0x6b4a36, PEARL = 0xdfe6e8;

/** Where the mist lies: cards over the loch, clear of the stepping stones. x, z, half width, half height. */
export const MIST_CARDS = Object.freeze([
  [-16, -9, 4.5, 0.9], [-9, -11, 5, 1.0], [-1, -9, 4.5, 0.8], [7, -11, 5, 1.0], [14, -9, 4, 0.9], [-13, -17, 6, 1.3],
  [-4, -19, 6.5, 1.4], [6, -18, 6, 1.3], [15, -20, 5, 1.2], [-15, -27, 6, 1.6], [0, -28, 7.5, 1.8], [13, -28, 6, 1.6],
]);

/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, audio?: Record<string, ((arg?: number | string) => void) | undefined> | null, tier?: { bare?: boolean } | null }} LifeCtx */

/** Painted pieces merged into one mesh. */
function blobMesh(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {THREE.Material} */ mat) {
  const loose = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const geo = mergeGeometries(loose);
  for (const g of new Set([...parts, ...loose])) g.dispose();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false; m.receiveShadow = false;
  m.userData = { noMerge: true, noCast: true, noContactShadow: true };
  return m;
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Parameters<typeof place>[4]} */ o = {}) => paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, 0);
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Parameters<typeof place>[4]} */ o = {}) => paint(place(new THREE.IcosahedronGeometry(r, 1), x, y, z, o), hex, 0);
const pivot = (/** @type {THREE.Object3D} */ parent, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ child) => {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.add(child); parent.add(g);
  return g;
};

/** A round woolly sheep facing +z: the head turns on its neck. */
function sheep(/** @type {THREE.Material} */ mat, /** @type {number} */ s) {
  const root = new THREE.Group();
  const parts = [ball(0.42, 0, 0.62, 0, WOOL, { sx: 0.95, sy: 0.85, sz: 1.3 }), ball(0.14, 0, 0.72, -0.56, WOOL)];
  for (const [x, z] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) parts.push(box(0.1, 0.42, 0.1, x, 0.21, z, SHEEP_DARK));
  root.add(blobMesh(parts, mat));
  const head = pivot(root, 0, 0.78, 0.45, blobMesh([
    box(0.24, 0.26, 0.34, 0, 0.04, 0.2, SHEEP_DARK), ball(0.14, 0, 0.19, 0.12, WOOL),
    box(0.16, 0.06, 0.08, -0.18, 0.12, 0.13, SHEEP_DARK, { roll: 0.3 }), box(0.16, 0.06, 0.08, 0.18, 0.12, 0.13, SHEEP_DARK, { roll: -0.3 }),
    box(0.04, 0.05, 0.02, -0.07, 0.09, 0.375, 0xfdfbf4), box(0.04, 0.05, 0.02, 0.07, 0.09, 0.375, 0xfdfbf4),
  ], mat));
  root.scale.setScalar(s);
  return { root, head };
}

/** While the heron job's own heron walks the shore, the still one here is not drawn. */
export const jobHeron = { on: false };

/** The grey heron facing +z, on two thin legs; its wings show only in the air. */
export function drawHeron(/** @type {THREE.Material} */ mat) {
  const root = new THREE.Group();
  root.add(blobMesh([
    ball(0.28, 0, 0.82, -0.05, HERON_GREY, { sx: 0.7, sy: 0.75, sz: 1.4 }),
    box(0.12, 0.06, 0.34, 0, 0.82, -0.52, 0x55626e, { pitch: -0.35 }),
  ], mat));
  const neck = pivot(root, 0, 0.92, 0.24, blobMesh([
    box(0.09, 0.5, 0.09, 0, 0.22, 0.05, 0xdfe2e4, { pitch: 0.22 }), ball(0.11, 0, 0.5, 0.13, 0xf2f2ee),
    box(0.1, 0.03, 0.18, 0, 0.56, 0.08, 0x2c3238), paint(place(new THREE.ConeGeometry(0.05, 0.36, 5), 0, 0.49, 0.39, { pitch: Math.PI / 2 }), 0xe0a83a, 0),
  ], mat));
  const legs = pivot(root, 0, 0.68, -0.04, blobMesh([box(0.035, 0.68, 0.035, -0.08, -0.34, 0, 0x8a7a4a), box(0.035, 0.68, 0.035, 0.08, -0.34, 0, 0x8a7a4a)], mat));
  const wings = [-1, 1].map((side) => pivot(root, side * 0.14, 0.9, -0.05, blobMesh([box(0.85, 0.035, 0.34, side * 0.42, 0, 0, HERON_GREY), box(0.28, 0.03, 0.24, side * 0.95, 0, -0.03, 0x55626e)], mat)));
  return { root, neck, wings, legs };
}

/** A far deer's neck, head and low antlers, hinged at the shoulder (the bodies are part of the stage's ridge). */
function deerHead(/** @type {THREE.Material} */ mat, /** @type {{ x: number, z: number }} */ d) {
  const g = blobMesh([
    box(0.2, 0.72, 0.2, 0.15, 0.3, 0, DEER, { roll: -0.4 }), box(0.42, 0.22, 0.2, 0.42, 0.66, 0, 0x7d5a42),
    box(0.06, 0.45, 0.06, 0.28, 0.98, -0.1, 0x4a3a2c, { pitch: -0.3, roll: 0.3 }), box(0.06, 0.45, 0.06, 0.28, 0.98, 0.1, 0x4a3a2c, { pitch: 0.3, roll: 0.3 }),
    box(0.06, 0.26, 0.06, 0.45, 1.02, -0.16, 0x4a3a2c, { roll: -0.5 }), box(0.06, 0.26, 0.06, 0.45, 1.02, 0.16, 0x4a3a2c, { roll: -0.5 }),
  ], mat);
  const at = new THREE.Group();
  at.position.set(d.x + 0.55, 1.2, d.z); at.add(g);
  return at;
}

/** One soft oval of mist, clear at its rim. */
function softOval() {
  const geo = new THREE.RingGeometry(0.001, 1, 20, 4), pos = geo.getAttribute('position');
  const rgba = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const r = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)));
    rgba.set([1, 1, 1, Q.ease(1 - r)], i * 4);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  return geo;
}

function mistCards(/** @type {THREE.Group} */ group) {
  const geo = softOval();
  return MIST_CARDS.map(([x, z, w, h], i) => {
    const mat = new THREE.MeshBasicMaterial({ color: PEARL, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.name = 'scottishhighlands:mist' + i;
    m.position.set(x, h * 0.55, z); m.scale.set(w, h, 1);
    m.castShadow = false; m.receiveShadow = false;
    m.userData = { noMerge: true, noCast: true, noContactShadow: true };
    group.add(m);
    return m;
  });
}

/** The bothy door standing open on a small peat fire, the lantern hanging (unlit) on its hook, and three puffs of chimney smoke. */
function bothyFire(/** @type {THREE.Group} */ group, /** @type {THREE.Material} */ mat) {
  const H = P.BOTHY.hut, z = P.BOTHY.porch.z, x = H.minX - 0.1;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  group.add(blobMesh([box(0.03, 1.55, 0.85, x, 0.8, z, 0xc9844a), box(0.02, 1.0, 0.65, x - 0.02, 0.55, z, 0xf0b060)], glow));
  group.add(blobMesh([
    box(0.16, 0.14, 0.6, x - 0.1, 0.07, z, 0x4a3a30), box(0.14, 0.1, 0.22, x - 0.12, 0.19, z - 0.14, 0x3a2a20, { yaw: 0.4 }),
    box(0.14, 0.1, 0.22, x - 0.12, 0.19, z + 0.14, 0x3a2a20, { yaw: -0.4 }),
    box(0.1, 1.65, 0.34, x - 0.05, 0.82, z + 0.62, 0x6b4a34, { yaw: 0.5 }),
  ], mat));
  const flames = blobMesh([[-0.13, 0.34], [0.02, 0.5], [0.15, 0.3]].map(([dz, h]) => paint(place(new THREE.ConeGeometry(0.09, h, 6), 0, h / 2, dz), h > 0.4 ? 0xffe08a : 0xf5802c, 0)), glow);
  flames.position.set(x - 0.14, 0.2, z);
  const hook = P.BOTHY.lanternHook;
  const lantern = blobMesh([box(0.16, 0.22, 0.16, 0, 0, 0, 0xb8c4c4), box(0.2, 0.05, 0.2, 0, 0.14, 0, 0x2c2a28), box(0.2, 0.05, 0.2, 0, -0.14, 0, 0x2c2a28), box(0.02, 0.16, 0.02, 0, 0.24, 0, 0x2c2a28)], mat);
  lantern.position.set(H.minX - 0.36, 1.55, hook.z);
  const puffs = [0, 1, 2].map(() => blobMesh([ball(0.24, 0, 0, 0, 0xd8d8d4)], mat));
  group.add(flames, lantern, ...puffs);
  return { flames, puffs, hook: lantern, chimney: { x: H.maxX - 0.7, y: 3.9, z: (H.minZ + H.maxZ) / 2 } };
}

/** The pink heart over whoever she greeted. */
function heartMesh(/** @type {THREE.Material} */ mat) {
  const h = blobMesh([ball(0.11, -0.08, 0.06, 0, 0xf0708a), ball(0.11, 0.08, 0.06, 0, 0xf0708a), paint(place(new THREE.ConeGeometry(0.16, 0.22, 8), 0, -0.09, 0, { roll: Math.PI }), 0xf0708a, 0)], mat);
  h.visible = false;
  return h;
}

const PROMPTS = Object.freeze({
  lamb: 'E — say hello to the lamb', ewe: 'E — say hello to the sheep', heron: 'E — watch the heron',
  deer: 'E — look at the deer', porch: 'E — warm your paws by the peat fire',
});

/** @typedef {{ x: number, z: number, yaw: number, walking: boolean }} Walker */
/** @typedef {{ lamb?: Walker | null, ewe?: Walker | null, hook?: boolean, lift?: number }} Told */

export function createScottishhighlandsLife(/** @type {LifeCtx} */ ctx) {
  const { scene, audio } = ctx, still = !!ctx.reducedMotion, bare = !!ctx.tier?.bare;
  const group = new THREE.Group();
  group.name = 'scottishhighlands:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const lamb = sheep(mat, 0.62), ewe = sheep(mat, 1.05), bird = drawHeron(mat);
  lamb.root.name = 'scottishhighlands:lamb'; ewe.root.name = 'scottishhighlands:ewe'; bird.root.name = 'scottishhighlands:heron';
  ewe.root.position.set(Q.EWE.x, 0, Q.EWE.z);
  const deer = P.DEER_RIDGE.deer.map((d, i) => { const h = deerHead(mat, d); h.name = 'scottishhighlands:deerhead' + i; return h; });
  group.add(lamb.root, ewe.root, bird.root, ...deer);
  const cards = bare ? [] : mistCards(group);
  const fire = bothyFire(group, mat);
  const heart = heartMesh(mat);
  group.add(heart);

  const base = scene.fog instanceof THREE.Fog ? { near: scene.fog.near, far: scene.fog.far } : null;
  const fogNow = { near: 0, far: 0 }, pearl = new THREE.Color(PEARL);
  let lantern = /** @type {{ x: number, z: number } | null} */ (null);
  let T = 0, routeT = Q.STILL_T, away = 0, awayFor = 0, density = 0, frames = 0;
  let greeted = /** @type {string | null} */ (null), greetT = 0, target = /** @type {string | null} */ (null), disposed = false;
  const at = { x: 0, z: 0, yaw: 0, walking: false }, hp = { x: 0, y: 0, z: 0 };
  let told = /** @type {Told} */ ({}); // (the place story's say: src/placestory/scottishhighlands)
  const beat = Q.SPOTS.map(() => -1);

  const spottable = [
    { type: 'scottishhighlands-lamb', label: 'the lamb', pos: new THREE.Vector3() },
    { type: 'scottishhighlands-ewe', label: 'a sheep', pos: new THREE.Vector3(Q.EWE.x, 0.7, Q.EWE.z) },
    { type: 'scottishhighlands-heron', label: 'a heron', pos: new THREE.Vector3() },
    { type: 'scottishhighlands-deer', label: 'the far deer', pos: new THREE.Vector3(P.DEER_RIDGE.deer[1].x, 1.6, P.DEER_RIDGE.deer[1].z) },
  ];

  const near = (/** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ x: number, z: number }} */ p) => (cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : Infinity);
  const deerDist = (/** @type {{ x: number, z: number } | null | undefined} */ cat) => Math.min(...P.DEER_RIDGE.deer.map((d) => near(cat, d)));
  /** Turn a head so it looks toward the cat, no further than a neck goes. */
  const turnTo = (/** @type {THREE.Object3D} */ root, /** @type {{ x: number, z: number }} */ cat) => {
    const a = Math.atan2(cat.x - root.position.x, cat.z - root.position.z) - root.rotation.y;
    return Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(a), Math.cos(a))));
  };

  function moveSheep(/** @type {number} */ step, /** @type {{ x: number, z: number } | undefined} */ cat) {
    const lambNear = near(cat, lamb.root.position) < Q.NOTICE.lamb;
    if (!still && !lambNear && greeted !== 'lamb') routeT += step;
    const led = told.lamb, to = led ?? Q.lambAt(routeT, at); // (led: she walks where the story says, not her route)
    const hop = greeted === 'lamb' && !still ? Math.abs(Math.sin(greetT * 7)) * 0.28 : 0;
    const bob = to.walking && !still && (led || !lambNear) ? Math.abs(Math.sin(T * 6)) * 0.04 : 0;
    lamb.root.position.set(to.x, hop + bob, to.z);
    lamb.root.rotation.y = to.yaw;
    lamb.head.rotation.set(lambNear || to.walking || greeted === 'lamb' ? -0.1 : 0.7, lambNear && !to.walking && cat ? turnTo(lamb.root, cat) : 0, 0);
    const mum = told.ewe;
    if (mum) ewe.root.position.set(mum.x, mum.walking && !still ? Math.abs(Math.sin(T * 5)) * 0.05 : 0, mum.z);
    else ewe.root.position.set(Q.EWE.x, 0, Q.EWE.z);
    ewe.root.rotation.y = mum ? mum.yaw : Q.EWE.yaw;
    spottable[1].pos.set(ewe.root.position.x, 0.7, ewe.root.position.z);
    const eweNear = near(cat, ewe.root.position) < Q.NOTICE.ewe, up = greeted === 'ewe' || eweNear ? 1 : Q.eweLiftAt(still ? Q.STILL_T : T);
    ewe.head.rotation.set((greeted === 'ewe' ? -0.45 : 0.95 * (1 - up)), eweNear && cat ? turnTo(ewe.root, cat) : 0, 0);
    spottable[0].pos.copy(lamb.root.position);
  }

  function moveHeron(/** @type {number} */ step, /** @type {{ x: number, z: number } | undefined} */ cat) {
    const shy = near(cat, P.HERON_SPOT) < Q.HERON_SHY_M;
    if (!still) {
      if (shy) awayFor = Q.HERON_AWAY_S; else awayFor = Math.max(0, awayFor - step);
      away = Math.max(0, Math.min(1, away + (awayFor > 0 ? step : -step) / Q.HERON_FLIGHT_S));
    }
    Q.heronAt(away, hp);
    bird.root.position.set(hp.x, hp.y, hp.z);
    bird.root.visible = !jobHeron.on;
    const flying = away > 0 && away < 1;
    const toAway = Math.atan2(Q.HERON_AWAY.x - P.HERON_SPOT.x, Q.HERON_AWAY.z - P.HERON_SPOT.z);
    bird.root.rotation.y = flying ? toAway + (awayFor > 0 ? 0 : Math.PI) : 0.6;
    bird.wings.forEach((w, i) => { w.visible = flying; w.rotation.z = (i ? 1 : -1) * Math.sin(T * 4.5) * 0.6; });
    const tuck = Q.heronTuckAt(away); bird.legs.rotation.x = 1.45 * tuck;
    const looking = near(cat, bird.root.position) < Q.NOTICE.heron;
    bird.neck.rotation.set(greeted === 'heron' ? -0.3 : 0, looking && cat && !flying ? turnTo(bird.root, cat) : 0, 0);
    bird.neck.scale.y = greeted === 'heron' ? 1.3 : 1 - 0.4 * tuck;
    spottable[2].pos.set(hp.x, hp.y + 0.9, hp.z);
  }

  function moveAir(/** @type {{ x: number, z: number } | undefined} */ camera) {
    density = Q.mistAt(T, { reducedMotion: still }) * (1 - 0.6 * (told.lift ?? 0));
    if (base && scene.fog instanceof THREE.Fog) { Q.fogFor(density, base, fogNow); scene.fog.near = fogNow.near; scene.fog.far = fogNow.far; }
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i], home = MIST_CARDS[i][0];
      c.position.x = home + (still ? 0 : Math.sin(T * 0.06 + i * 1.7) * 1.8);
      if (camera) c.rotation.y = Math.atan2(camera.x - c.position.x, camera.z - c.position.z);
      const close = camera ? Q.ease((Math.hypot(camera.x - c.position.x, camera.z - c.position.z) - 4) / 8) : 1; // never a white wall at her nose
      const m = /** @type {THREE.MeshBasicMaterial} */ (c.material);
      if (scene.fog) m.color.copy(pearl).lerp(scene.fog.color, 0.25);
      m.opacity = density * 0.8 * close * Q.lanternFade(c.position.x, c.position.z, lantern);
      c.visible = m.opacity > 0.02;
    }
  }

  function moveFire() {
    const t = still ? Q.STILL_T : T, flare = greeted === 'porch' ? 1.6 : 1;
    fire.flames.scale.set(1, flare * (1 + (still ? 0 : Math.sin(t * 9) * 0.12 + Math.sin(t * 5.3) * 0.08)), 1);
    fire.puffs.forEach((p, i) => {
      const k = ((t / 5) + i / 3) % 1;
      p.position.set(fire.chimney.x + k * 0.7, fire.chimney.y + k * 1.6, fire.chimney.z);
      p.scale.setScalar(0.5 + Math.sin(Math.PI * k) * 0.7);
    });
  }

  function sounds(/** @type {{ x: number, z: number } | undefined} */ cat) {
    if (!cat) return;
    Q.SPOTS.forEach((s, i) => {
      const o = Q.SOUND_OF[s.id], n = Math.floor(T / o.period), d = near(cat, s);
      if (n === beat[i]) return;
      const first = beat[i] === -1;
      beat[i] = n;
      if (!first && d < o.hear) audio?.[o.call]?.(o.arg ?? Math.max(0.15, 1 - d / o.hear));
    });
  }

  const greetSpot = () => (greeted === 'lamb' ? lamb.root.position : greeted === 'ewe' ? ewe.root.position : greeted === 'heron' ? bird.root.position : greeted === 'deer' ? spottable[3].pos : P.BOTHY.porch);
  let lastCat = /** @type {{ x: number, z: number } | undefined} */ (undefined);

  const life = {
    group,
    spottable,
    /** The nearest thing within reach says what to press, else nothing. */
    promptAt(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
      target = null;
      if (!cat || told.hook === false) return null; // (the lantern is off its hook: the story's prompt is the only one, nothing lures the cat away)
      const options = /** @type {[keyof typeof PROMPTS, number, number][]} */ ([
        ['lamb', near(cat, lamb.root.position), Q.REACH.lamb], ['ewe', near(cat, ewe.root.position), Q.REACH.ewe],
        ['porch', near(cat, P.BOTHY.porch), Q.REACH.porch], ['heron', near(cat, bird.root.position), Q.REACH.heron], ['deer', deerDist(cat), Q.REACH.deer],
      ]);
      const hit = options.find(([, d, reach]) => d <= reach);
      target = hit ? hit[0] : null;
      return hit ? PROMPTS[hit[0]] : null;
    },
    interact() {
      if (!target) return null;
      greeted = target; greetT = 0;
      if (target === 'lamb' || target === 'ewe') audio?.bleat?.(target === 'lamb' ? 0.7 : 1);
      if (target === 'porch') audio?.tick?.(1);
      return target;
    },
    /** The story's say: where Bramble and her mum walk, whether the lantern is on its hook, how far the mist has lifted. */
    tell(/** @type {Told | null} */ t) { told = t ?? {}; fire.hook.visible = told.hook !== false; },
    /** A lit lantern clears the mist round it (slice 3 carries one); null puts it out. */
    setLantern(/** @type {{ x: number, z: number } | null} */ p) { lantern = p; },
    update(/** @type {number} */ dt = 0, /** @type {number} */ _t = 0, /** @type {{ x: number, z: number } | undefined} */ cat = lastCat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera = undefined) {
      if (disposed) return;
      const step = Math.max(0, Math.min(dt, 0.1));
      lastCat = cat; T += step; frames++;
      if (greeted) { greetT += step; if (greetT > 3) greeted = null; }
      moveSheep(step, cat);
      moveHeron(step, cat);
      const watched = greeted === 'deer' || deerDist(cat) < Q.NOTICE.deer;
      deer.forEach((h, i) => { const lift = still ? (watched ? 1 : Q.deerLiftAt(i, Q.STILL_T)) : (watched ? 1 : Q.deerLiftAt(i, T)); h.rotation.z = -1.9 * (1 - lift); });
      moveAir(camera?.position);
      moveFire();
      heart.visible = greeted !== null;
      if (greeted) {
        const p = greetSpot();
        heart.position.set(p.x, (greeted === 'deer' ? 3 : greeted === 'porch' ? 2.1 : 1.5) + (still ? 0 : greetT * 0.12), p.z);
        if (camera) heart.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
      }
      sounds(cat);
    },
    /** For tests and pictures. */
    state: () => ({ frames, T, density, fog: { ...fogNow }, greeted, lamb: { x: lamb.root.position.x, y: lamb.root.position.y, z: lamb.root.position.z }, heron: { x: hp.x, y: hp.y, z: hp.z, away }, deer: deer.map((h) => h.rotation.z), cards: cards.map((c) => /** @type {THREE.MeshBasicMaterial} */ (c.material).opacity) }),
    /** For pictures: step the clock on without moving the cat. */
    skip(/** @type {number} */ seconds) { T += Math.max(0, seconds); },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (base && scene.fog instanceof THREE.Fog) { scene.fog.near = base.near; scene.fog.far = base.far; }
      scene.remove(group);
      const geos = new Set(), mats = new Set();
      group.traverse((o) => { if (o instanceof THREE.Mesh) { geos.add(o.geometry); mats.add(o.material); } });
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
  life.update(0, 0, undefined, undefined);
  return life;
}
