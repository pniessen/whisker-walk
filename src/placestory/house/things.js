// THE OLD HOUSE STORY, ITS THINGS (lazy story chunk): Old Thimble (a second full cat: the owner's choice, see test/housebudget.test.js), her cushion, the
// drawing by her paws, the two little doors and the crayon marks. Built by ONE function so the budget test counts exactly what the walk adds
// (test/helpers/housebudget.js). Nothing casts a shadow, nothing is merged, and every material and geometry is the story's own (the host frees them).
// Each top-level object carries the level it is drawn with (houseDetail + houseLevel); the story shows and hides them itself (they come after the level
// drawing was made). A ground-floor one is tagged as the hall's, because all of them go when a wing doorway is near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCat } from '../../cat/model.js';
import { CAT_AT, CAT_YAW, CUSHION_H, CORNERS, DOORS, BIT } from './spots.js';

// The old house cat: the tabby shape, a greyed coat and a pale grey muzzle (the muzzle takes the belly's colour). No wearables.
export const OLD_COAT = Object.freeze({ base: 0x8d8174, belly: 0xd9d6cf, accent: 0x5f564e, scale: 1.0, stripes: true, headStripes: 'M' });
const NOTHING = Object.freeze({ collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null });

export const DOOR_W = 0.62;
export const DOOR_H = 0.78;
export const MARK_R = 0.55;

function paint(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);

function mesh(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {THREE.Material} */ material, /** @type {string} */ name) {
  const m = new THREE.Mesh(mergeGeometries(parts), material);
  for (const p of parts) p.dispose();
  m.name = name;
  m.castShadow = false;
  m.receiveShadow = true;
  m.userData = { noCast: true, noMerge: true, noContactShadow: true };
  return m;
}

function tag(/** @type {THREE.Object3D} */ o, /** @type {string} */ level) {
  Object.assign(o.userData, { noMerge: true, houseDetail: true, houseLevel: level });
  if (level === 'ground') o.userData.houseRoom = 'hall';
  return o;
}

// One mesh with two looks: the story swaps the geometry (the host frees the one on show; dispose() here frees the other).
function twoLooks(/** @type {() => THREE.BufferGeometry[]} */ off, /** @type {() => THREE.BufferGeometry[]} */ on, /** @type {THREE.Material} */ material, /** @type {string} */ name, first = false) {
  const looks = [off, on].map((parts) => {
    const list = parts();
    const g = mergeGeometries(list);
    for (const p of list) p.dispose();
    return g;
  });
  const m = mesh([looks[first ? 1 : 0].clone()], material, name);
  m.geometry.dispose();
  m.geometry = looks[first ? 1 : 0];
  return { mesh: m, set: (/** @type {boolean} */ v) => { m.geometry = looks[v ? 1 : 0]; }, dispose: () => { for (const g of looks) if (g !== m.geometry) g.dispose(); } };
}

// A little door in its wall: frame, dark opening and leaf in one mesh; the open look has the leaf swung out on its hinge. Local +z is out into the room.
function littleDoor(/** @type {typeof DOORS.kitchen} */ d, /** @type {THREE.Material} */ material, /** @type {string} */ name) {
  const w = DOOR_W - 0.14;
  const hinge = -(DOOR_W / 2 - 0.07);
  const frame = () => [
    box(DOOR_W - 0.1, DOOR_H - 0.06, 0.02, 0, (DOOR_H - 0.06) / 2, 0.01, 0x3a2416),
    box(0.08, DOOR_H, 0.07, -DOOR_W / 2 + 0.02, DOOR_H / 2, 0.035, 0xc9a06a),
    box(0.08, DOOR_H, 0.07, DOOR_W / 2 - 0.02, DOOR_H / 2, 0.035, 0xc9a06a),
    box(DOOR_W + 0.08, 0.09, 0.08, 0, DOOR_H + 0.02, 0.04, 0xc9a06a),
  ];
  const leaf = (/** @type {number} */ swing) => [
    box(w, DOOR_H - 0.07, 0.035, w / 2, (DOOR_H - 0.07) / 2, 0, 0x4f7f8c),
    box(w - 0.16, 0.2, 0.012, w / 2, 0.5, 0.022, 0x3f6773),
    box(w - 0.16, 0.2, 0.012, w / 2, 0.2, 0.022, 0x3f6773),
    box(0.055, 0.055, 0.045, w - 0.07, 0.36, 0.035, 0xf2c14e),
  ].map((g) => g.rotateY(swing).translate(hinge, 0, 0.05));
  const looks = twoLooks(() => [...frame(), ...leaf(0)], () => [...frame(), ...leaf(-1.5)], material, name);
  const group = looks.mesh;
  group.position.set(d.wall.x, d.y, d.wall.z);
  group.rotation.y = Math.atan2(d.out[0], d.out[1]);
  tag(group, d.level);
  return { group, open: looks.set, dispose: looks.dispose, door: d };
}

// The faint crayon marks, a ring and a little star on the floor where a corner was found: one mesh a level, rebuilt from the flags.
const levelOfMark = (/** @type {number} */ y) => (y < -1 ? 'cellar' : y > 3.5 ? 'attic' : 'ground');
function markShapes(/** @type {typeof CORNERS[number]} */ c) {
  const { x, z, y } = c.spot;
  const k = y > 2 && y < 2.4 ? 0.75 : 1; // (the bookcase top is narrow)
  const flat = (/** @type {THREE.BufferGeometry} */ g) => paint(g.scale(k, k, 1).rotateX(-Math.PI / 2).translate(x, y + 0.025, z), 0xf08a3c);
  const star = new THREE.CircleGeometry(0.22, 4);
  return [flat(new THREE.RingGeometry(MARK_R - 0.07, MARK_R, 20)), flat(star.clone()), flat(star.rotateZ(Math.PI / 4).scale(0.7, 0.7, 1))];
}
function crayonMarks(/** @type {THREE.Material} */ material) {
  return ['ground', 'cellar', 'attic'].map((level) => {
    const own = CORNERS.map((c, i) => ({ c, i })).filter(({ c }) => levelOfMark(c.spot.y) === level);
    const m = mesh(own.flatMap(({ c }) => markShapes(c)), material, `housestory:marks:${level}`);
    let shown = -1;
    const set = (/** @type {number} */ flags) => {
      const solved = own.filter(({ i }) => flags & BIT.corner(i));
      const key = solved.reduce((a, { i }) => a | BIT.corner(i), 0);
      if (key === shown) return;
      shown = key;
      if (solved.length) {
        const parts = solved.flatMap(({ c }) => markShapes(c));
        m.geometry.dispose();
        m.geometry = mergeGeometries(parts);
        for (const p of parts) p.dispose();
      }
      // (with no mark on this floor there is no detail of the house here: only a drawn one is tagged for the level drawing)
      m.userData.drawn = m.userData.houseDetail = solved.length > 0;
    };
    tag(m, level);
    return { level, mesh: m, set };
  });
}

/**
 * Everything the story puts in the house. `groundY(x, z)` is the walk's ground.
 * @param {(x: number, z: number) => number} [groundY]
 * @returns {{ cat: THREE.Group, cushion: THREE.Mesh, paper: (on: boolean) => void, doors: Record<'kitchen' | 'attic', ReturnType<typeof littleDoor>>, marks: ReturnType<typeof crayonMarks>, dispose: () => void, all: THREE.Object3D[] }}
 */
export function buildHouseThings(groundY = (/* x, z */) => 0) {
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  const wax = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const y = groundY(CAT_AT.x, CAT_AT.z);

  const cat = buildCat('tabby', { ...NOTHING }, { style: OLD_COAT });
  cat.name = 'housestory:oldcat';
  cat.position.set(CAT_AT.x, y + CUSHION_H, CAT_AT.z);
  cat.rotation.y = CAT_YAW;
  cat.traverse((o) => {
    if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; }
  });
  tag(cat, 'ground');
  cat.userData.noContactShadow = true;

  // her cushion, and the drawing by her paws (a step toward the front door: cream paper with two crayon strokes): one mesh, two looks
  const round = () => [
    paint(new THREE.CylinderGeometry(0.46, 0.5, CUSHION_H, 18).translate(0, CUSHION_H / 2, 0), 0x8a4a6a),
    paint(new THREE.TorusGeometry(0.44, 0.045, 5, 18).rotateX(Math.PI / 2).translate(0, CUSHION_H, 0), 0xc98aa4),
  ];
  const sheet = () => [
    box(0.34, 0.012, 0.26, 0, 0, 0, 0xfff4d8),
    box(0.2, 0.004, 0.025, -0.02, 0.01, -0.04, 0xd8532e),
    box(0.025, 0.004, 0.14, 0.07, 0.01, 0.02, 0x3f6fb0),
  ].map((g) => g.rotateY(0.35).translate(-0.28, 0.02, 0.62));
  const bed = twoLooks(round, () => [...round(), ...sheet()], solid, 'housestory:cushion', true);
  const cushion = bed.mesh;
  cushion.position.set(CAT_AT.x, y, CAT_AT.z);
  tag(cushion, 'ground');

  const doors = {
    kitchen: littleDoor(DOORS.kitchen, solid, 'housestory:door:kitchen'),
    attic: littleDoor(DOORS.attic, solid, 'housestory:door:attic'),
  };
  const marks = crayonMarks(wax);
  for (const m of marks) m.set(-1); // (every mark in the geometry until the story sets them: the budget test counts them all)
  const dispose = () => { bed.dispose(); doors.kitchen.dispose(); doors.attic.dispose(); };
  return { cat, cushion, paper: bed.set, doors, marks, dispose, all: [cat, cushion, doors.kitchen.group, doors.attic.group, ...marks.map((m) => m.mesh)] };
}
