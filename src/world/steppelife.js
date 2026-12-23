// The Steppe's life (slice 2): the horse herd at the bend (shaped horses close by, flat cut-outs further off, dots from a long way off), a flock of sheep beside the camp, three cranes, camp smoke and the herd's dust, the cairn's cloth in the wind, and the calm sound spots.
// Where everything is comes from steppeherd.js, a pure function of one clock. Reduced motion holds that clock. No people, nothing to press, nothing that can startle: the herd looks up, and goes back to grazing.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { part, merged, box, COATS, MANES, DUN, HORSE_AT, horseShapes, midHorse, craneShape } from './steppehorses.js';
import * as P from './steppeplan.js';
import * as L from './steppelifeplan.js';
import * as H from './steppeherd.js';
import { steppeY } from './steppeground.js';
import { mulberry32 } from '../rng.js';

const NEAR = L.LIFE_COUNTS.nearHerd, ARRIVE = L.LIFE_TIMING.arrivalCircleM;
const DOTS_FROM = 170; // metres from the eye: beyond this a horse is a dot
export const SHAPED_WITHIN = 28; // metres from the eye: only this close is a horse drawn in all its moving pieces
export const EYE_ROOM = 3; // a drawn horse never stands closer than this to the eye (the camera would cut it into spikes)
const FOAL_LEGS = 1.3, STRIPE = 0x3a2a1e;
/** The sound spots' calls: existing sounds only. `every` is seconds between beats, heard within HEAR metres. */
export const SOUNDS = Object.freeze({
  'bend-herd': { call: 'landThump', volume: undefined, every: 9 }, // a hoof stamp
  'hollow-a-spring': { call: 'peep', volume: 0.25, every: 7 }, // a small bird at the water
  'hollow-b-spring': { call: 'peep', volume: 0.25, every: 8 },
  'rise-wind': { call: 'zoomWind', volume: undefined, every: 11 },
  'camp-smoke': { call: 'tick', volume: 0.25, every: 3 }, // the fire's small crackle
});
const HEAR = 18;

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };


/** The flock beside the camp: woolly bodies with dark faces, standing still, one merged mesh. */
function sheepFlock() {
  const rnd = mulberry32(23);
  const spots = H.scatter(rnd, 14, 94, 207, 0, 9, 1.3);
  const parts = spots.flatMap((s) => {
    const a = rnd() * Math.PI * 2, y = steppeY(s.x, s.z);
    const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ shade, /** @type {number} */ x, /** @type {number} */ h, /** @type {number} */ z) => part(g, shade).translate(x, h, z).rotateY(a).translate(s.x, y, s.z);
    const legs = [-0.13, 0.13].flatMap((x) => [-0.22, 0.22].map((z) => at(box(0.07, 0.36, 0.07), 0x4a3e34, x, 0.18, z)));
    return [at(new THREE.IcosahedronGeometry(1, 1).scale(0.3, 0.3, 0.45), 0xe8e2d2, 0, 0.55, 0), at(box(0.18, 0.2, 0.24), 0x4a3e34, 0, 0.66, 0.5), ...legs];
  });
  return { geo: merged(parts), count: spots.length };
}

/** The herd's drawn pieces and its per-frame placing: the nearest horses to the eye are the shaped ones (in moving pieces), the rest out to DOTS_FROM are small lit solids, and beyond that dots. @param {THREE.Group} group */
function createHerdDraw(group) {
  const herd = H.buildHerd();
  const shapes = horseShapes();
  const lit = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const inst = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ n, /** @type {string} */ name) => {
    const mesh = new THREE.InstancedMesh(g, lit, n);
    mesh.name = name;
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    group.add(mark(mesh));
    return mesh;
  };
  const bodies = inst(shapes.body, NEAR, 'steppe-horses'), necks = inst(shapes.neck, NEAR, 'steppe-horse-necks'), legs = inst(shapes.leg, NEAR * 4, 'steppe-horse-legs');
  const ears = inst(shapes.ears, NEAR, 'steppe-horse-ears'), tails = inst(shapes.tail, NEAR, 'steppe-horse-tails'), stripes = inst(shapes.stripe, NEAR, 'steppe-horse-stripes');
  const ups = inst(midHorse(false), herd.length, 'steppe-mid-up'), downs = inst(midHorse(true), herd.length, 'steppe-mid-down');
  const all = [bodies, necks, legs, ears, tails, stripes, ups, downs];
  const look = herd.map(() => 0), since = herd.map(() => -1), poses = herd.map(() => ({ x: 0, z: 0, yaw: 0, graze: 0, walk: 0 }));
  // the far level: the same horses as one pooled draw of dots, once the eye is a long way off
  const dotAt = new THREE.BufferAttribute(new Float32Array(herd.length * 3), 3), dotGeo = new THREE.BufferGeometry().setAttribute('position', dotAt);
  const dotMat = new THREE.PointsMaterial({ color: 0x6a5038, size: 1.1, sizeAttenuation: true });
  const dots = new THREE.Points(dotGeo, dotMat);
  dots.name = 'steppe-far-herd';
  group.add(mark(dots));
  const root = new THREE.Object3D(), m = new THREE.Matrix4(), neckM = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();
  /** One moving piece: turned at its hinge (yaw, then pitch, then roll) and stretched, inside its parent's matrix. @param {THREE.Matrix4} parent */
  const hinge = (/** @type {THREE.InstancedMesh} */ mesh, /** @type {number} */ i, parent, /** @type {number[]} */ at, rx = 0, ry = 0, rz = 0, sy = 1) => {
    m.compose(v.set(at[0], at[1], at[2]), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sc.set(1, sy, 1)).premultiply(parent);
    mesh.setMatrixAt(i, m);
    return m;
  };
  /** Where a horse is drawn: where it is, but never inside the eye's own few metres. The pose itself (and so the state) is untouched. */
  const placeRoot = (/** @type {{x:number,z:number}} */ p, /** @type {{x:number,z:number}} */ eye, /** @type {number} */ yaw, /** @type {number} */ size, lift = 0) => {
    const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz), push = d < EYE_ROOM ? (d > 1e-3 ? EYE_ROOM / d : 0) : 1;
    const x = push ? eye.x + dx * push : eye.x + EYE_ROOM, z = push ? eye.z + dz * push : eye.z;
    root.position.set(x, steppeY(x, z) + lift, z);
    root.rotation.y = yaw;
    root.scale.setScalar(size);
    root.updateMatrix();
  };

  /** A horse looks up when the cat arrives within the circle, then goes back to its grass. */
  function react(/** @type {number} */ i, /** @type {number} */ dt, /** @type {number} */ T, /** @type {boolean} */ arrived) {
    since[i] = !arrived ? -1 : since[i] < 0 ? T : since[i];
    const target = arrived && T - since[i] < 5 ? 1 : 0;
    look[i] += (target - look[i]) * Math.min(1, dt * 3);
  }

  /** A near horse in its pieces. Returns 1 if it wears the dun's stripe. */
  function shaped(/** @type {number} */ slot, /** @type {number} */ stripeAt, /** @type {number} */ i, /** @type {number} */ T, /** @type {{x:number,z:number}|undefined} */ cat, /** @type {{x:number,z:number}} */ eye) {
    const h = herd[i], p = poses[i], up = look[i];
    const long = h.size < 0.8 ? FOAL_LEGS : 1; // the foal: small, on long legs
    const bob = Math.abs(Math.sin(T * 3.4 + h.phase)) * 0.025 * p.walk;
    placeRoot(p, eye, p.yaw, h.size, (HORSE_AT.hipY * (long - 1) + bob) * h.size);
    bodies.setMatrixAt(slot, root.matrix);
    const toCat = cat ? Math.atan2(cat.x - p.x, cat.z - p.z) - p.yaw : 0;
    const turn = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(toCat), Math.cos(toCat)))) * up;
    const bent = p.graze * (1 - up); // head down: the shoulder dips and the neck swings until the muzzle is in the grass
    const nod = Math.sin(T * 3.4 + h.phase) * 0.06 * p.walk;
    const N = HORSE_AT.neck;
    neckM.copy(hinge(necks, slot, root.matrix, [N[0], N[1] - bent * 0.25, N[2]], bent * 1.6 + nod - up * 0.15, turn));
    const flick = Math.max(0, Math.sin(T * 0.9 + h.phase * 5)) ** 12; // now and then an ear goes back and comes up again
    hinge(ears, slot, neckM, HORSE_AT.ears, -0.15 - flick * 0.7 + up * 0.25, 0, Math.sin(T * 0.7 + h.phase) * 0.12);
    const swish = Math.max(0, Math.sin(T * 0.55 + h.phase * 3)) ** 8; // the tail swishes at the flies
    hinge(tails, slot, root.matrix, HORSE_AT.tail, 0.22 + p.walk * 0.15 + swish * 0.25, 0, Math.sin(T * 1.3 + h.phase) * 0.08 + Math.sin(T * 9 + h.phase) * swish * 0.45);
    for (let k = 0; k < 4; k++) {
      const swing = Math.sin(T * 3.4 + h.phase + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.22 * p.walk;
      hinge(legs, slot * 4 + k, root.matrix, [k % 2 ? HORSE_AT.hipX : -HORSE_AT.hipX, HORSE_AT.hipY, k < 2 ? HORSE_AT.hipZ : -HORSE_AT.hipZ], swing, 0, 0, long);
    }
    tint.set(COATS[h.coat]);
    for (const mesh of [bodies, necks, ears]) mesh.setColorAt(slot, tint);
    for (let k = 0; k < 4; k++) legs.setColorAt(slot * 4 + k, tint);
    tails.setColorAt(slot, tint.set(MANES[h.coat]));
    if (h.coat !== DUN) return 0;
    stripes.setMatrixAt(stripeAt, root.matrix);
    stripes.setColorAt(stripeAt, tint.set(STRIPE));
    return 1;
  }

  /** A horse in the middle distance: one small lit solid, head up or in the grass. */
  function solid(/** @type {number} */ i, /** @type {{x:number,z:number}} */ eye, /** @type {{up:number, down:number}} */ n) {
    const h = herd[i], p = poses[i], down = p.graze > 0.5 && look[i] < 0.5;
    placeRoot(p, eye, p.yaw, h.size);
    const mesh = down ? downs : ups, at = down ? n.down++ : n.up++;
    mesh.setMatrixAt(at, root.matrix);
    mesh.setColorAt(at, tint.set(COATS[h.coat]));
  }

  return {
    herd, poses, look,
    update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{x:number,z:number}|undefined} */ cat, /** @type {{x:number,z:number}} */ eye, /** @type {boolean} */ still) {
      herd.forEach((h, i) => {
        const p = H.horsePose(h, T);
        Object.assign(poses[i], p, H.keepFromCat(p, cat));
        if (!still) react(i, dt, T, !!cat && Math.hypot(cat.x - poses[i].x, cat.z - poses[i].z) < ARRIVE);
      });
      const far = poses.map((p) => (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2);
      const order = herd.map((_, i) => i).sort((a, b) => far[a] - far[b]);
      const n = { up: 0, down: 0 };
      let dotted = 0, slots = 0, striped = 0;
      order.forEach((i, rank) => {
        if (rank < NEAR && far[i] < SHAPED_WITHIN * SHAPED_WITHIN) striped += shaped(slots++, striped, i, T, cat, eye);
        else if (far[i] < DOTS_FROM * DOTS_FROM) solid(i, eye, n);
        else dotAt.setXYZ(dotted++, poses[i].x, steppeY(poses[i].x, poses[i].z) + 0.8, poses[i].z);
      });
      for (const mesh of [bodies, necks, ears, tails]) mesh.count = slots;
      legs.count = slots * 4;
      stripes.count = striped;
      ups.count = n.up;
      downs.count = n.down;
      dotGeo.setDrawRange(0, dotted);
      dotAt.needsUpdate = true;
      for (const mesh of all) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    },
    dispose() { for (const x of all) { x.geometry.dispose(); x.dispose(); } dotGeo.dispose(); dotMat.dispose(); lit.dispose(); },
  };
}

/** The sky layer: camp smoke over the three tents and the dust over the herd. Soft round puffs that the fog never takes, so the camp and the herd can be found from far off. @param {THREE.Group} group */
function createPuffs(group) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false, fog: false });
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 9), mat, P.TENTS.length * 7 + 6);
  mesh.name = 'steppe-puffs';
  group.add(mark(mesh));
  const d = new THREE.Object3D(), bend = L.HERD_ROUTE[3];
  const list = [
    ...P.TENTS.flatMap((t, j) => [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: t.x, z: t.z, y: 3.15, rise: 6, drift: 2, s0: 0.45, s1: 1.6, f: i / 7 + j * 0.09, period: 9, dust: false }))),
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: bend.x + (i % 3) * 2.5 - 2.5, z: bend.z - (i % 2) * 3, y: 1.2, rise: 9, drift: 3, s0: 1.6, s1: 4.2, f: i / 6, period: 14, dust: true })),
  ];
  list.forEach((p, i) => mesh.setColorAt(i, new THREE.Color(p.dust ? 0xcbb48a : 0xf4f2ee)));
  return {
    update(/** @type {number} */ T, /** @type {THREE.Camera|undefined} */ camera, /** @type {{x:number,z:number}} */ eye) {
      const dust = Math.min(1, Math.max(0, (Math.hypot(eye.x - bend.x, eye.z - bend.z) - 25) / 25)); // close up the dust is gone: it is a far-off sign, not a veil
      list.forEach((p, i) => {
        const u = (T / p.period + p.f) % 1;
        const s = (p.s0 + (p.s1 - p.s0) * u) * Math.min(1, u * 6, (1 - u) * 2.5) * (p.dust ? dust : 1);
        d.position.set(p.x + u * p.drift, steppeY(p.x, p.z) + p.y + u * p.rise, p.z);
        if (camera) d.quaternion.copy(camera.quaternion);
        d.scale.setScalar(Math.max(s, 0.001));
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { mesh.geometry.dispose(); mesh.dispose(); mat.dispose(); },
  };
}

/** The flock, the cranes and the cairn's cloth. @param {THREE.Group} group */
function createRest(group) {
  const lit = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const flock = sheepFlock();
  const sheep = new THREE.Mesh(flock.geo, lit);
  sheep.name = 'steppe-sheep';
  const cranes = new THREE.InstancedMesh(craneShape(), lit, L.LIFE_COUNTS.cranes);
  cranes.name = 'steppe-cranes';
  // the strip of plain undyed felt on the cairn's pole, hinged at its top
  const C = P.CAIRN, y0 = steppeY(C.x, C.z) - 0.1;
  const feltMat = litMaterial(0xece6d6, { roughness: 1 });
  const felt = new THREE.Mesh(box(0.22, 0.75, 0.02).translate(0.14, -0.375, 0), feltMat);
  felt.name = 'steppe-felt';
  felt.position.set(C.x, y0 + 3.125, C.z);
  for (const o of [sheep, cranes, felt]) group.add(mark(o));
  const d = new THREE.Object3D();
  let lift = 0;
  return {
    sheep: flock.count,
    update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{x:number,z:number}|undefined} */ cat) {
      for (let i = 0; i < L.LIFE_COUNTS.cranes; i++) {
        const p = H.cranePose(i, T);
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(0, p.yaw, 0);
        d.scale.set(p.show, p.show * Math.min(1.1, Math.max(0.2, 0.55 + p.flap * 0.8)), p.show); // the flap deepens and flattens the V, never turns it over
        d.updateMatrix();
        cranes.setMatrixAt(i, d.matrix);
      }
      cranes.instanceMatrix.needsUpdate = true;
      lift += ((cat && Math.hypot(cat.x - C.x, cat.z - C.z) < ARRIVE ? 1 : 0) - lift) * Math.min(1, dt * 2);
      felt.rotation.set(0, Math.sin(T * 0.6) * 0.5, 0.25 + Math.sin(T * 1.7) * 0.14 + lift * 0.7);
    },
    dispose() { for (const g of [sheep.geometry, cranes.geometry, felt.geometry]) g.dispose(); cranes.dispose(); lit.dispose(); feltMat.dispose(); },
  };
}

/** @typedef {{ [call: string]: ((volume?: number) => void) | undefined }} Voices the game's audio, by the name of the call */

/** The calm sound spots: each beats on its own slow clock and is heard only near by. */
function createSounds(/** @type {Voices|null} */ audio) {
  const beat = L.SOUND_SPOTS.map(() => 0);
  return (/** @type {number} */ S, /** @type {{x:number,z:number}|undefined} */ cat) => {
    L.SOUND_SPOTS.forEach((spot, i) => {
      const s = SOUNDS[/** @type {keyof typeof SOUNDS} */ (spot.id)];
      const k = Math.floor(S / s.every + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      if (cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < HEAR) audio?.[s.call]?.(s.volume);
    });
  };
}

/** @param {{ scene?: THREE.Scene, reducedMotion?: boolean, audio?: Voices }} ctx */
export function createSteppeLife(ctx) {
  if (!ctx?.scene) return { update() {}, dispose() {} };
  const still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'steppe-life';
  mark(group);
  ctx.scene.add(group);
  const herd = createHerdDraw(group), puffs = createPuffs(group), rest = createRest(group);
  const sounds = createSounds(ctx.audio ?? null);
  let T = 0, S = 0;
  const update = (/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{x:number,z:number}|undefined} */ cat, /** @type {THREE.Camera|undefined} */ camera) => {
    const step = Math.min(dt, 0.1);
    if (!still) T += step;
    S += step;
    const eye = camera?.position ?? cat ?? P.STEPPE_SPAWN;
    herd.update(step, T, cat, eye, still);
    puffs.update(T, camera, eye);
    rest.update(still ? 0 : step, T, cat);
    sounds(S, cat);
  };
  update(0, 0, undefined, undefined);
  return {
    group, update,
    state: () => ({ T, horses: herd.poses.map((p) => ({ ...p })), look: [...herd.look], sheep: rest.sheep }),
    dispose() { herd.dispose(); puffs.dispose(); rest.dispose(); group.removeFromParent(); },
  };
}
