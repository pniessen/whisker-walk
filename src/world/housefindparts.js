// THE OLD HOUSE'S FURNITURE THAT MOVES (moved out of houseparts.js, docs/file-splitting.md): the secret bookcase
// (and any such swinging leaf) and the finds' moving parts, which house life (housefinds.js) turns and dips.

import * as THREE from 'three';
/** @typedef {import('../types/houseparts.js').Fixture} Fixture */
import { SECRET_BOOKCASE } from './houseplan.js';
import { levelY, kitMeshFrom } from './houseparts.js';
import { Piece, alongZ } from './housepiece.js';
import { BUILDERS, KEY_INSET, TOYBOX_IN } from './housefurniture.js';

// The library's secret bookcase (step 2, ruling D9), shut: a bookcase like the
// others, books facing the library (+z), standing in the secret stair's mouth on
// the wall line. A top-level group whose pivot is the hinge (houseplan.js
// SECRET_BOOKCASE: the opening's west jamb), so house life swings it open by
// turning the group (rotation.y = SECRET_OPEN_ROT_Y). Drawn 0.06 m narrower than
// the opening, so its cornice stays inside the jambs. It fades like a tall piece
// (ruling H8), and its fade shape is a tall piece's: a cylinder round the leaf's
// middle, on the leaf (the group's one child, `leaf`), not on the pivot. A fade
// shape is placed at its object's origin (treefade.js), and one round the hinge
// would have to reach the leaf's far end, 2.4 m out: seen from the stair, the
// bookcase then faded away and she faced an invisible wall. A ground-level detail
// for the level drawing. Unlike the others it is seen from behind (from the stair),
// so it has a plain wooden back, in its one mesh (the prop merge would empty the
// leaf of a second one, and the fade find nothing on it).
export function secretBookcaseGroup(/** @type {THREE.Material} */ material) {
  return secretLeafGroup(material, SECRET_BOOKCASE, BUILDERS.bookcase, { id: 'library-secret', name: 'houseSecretBookcase', level: 'ground', zone: 'ground', flag: 'secretBookcase' });
}
// Any such leaf (the kids' wardrobe's: housewingparts.js hands its builder, SECRET_WARDROBE its shape): `build(p, f)` makes the piece, `id` names it, `name` the
// group, `level` its floor, `zone` the level drawing's name for it, `flag` the userData mark house life looks for.
export function secretLeafGroup(/** @type {THREE.Material} */ material, /** @type {{ x: number, z: number, w: number, d: number, h: number, hinge: { x: number, z: number } }} */ b, /** @type {(p: Piece, f: Fixture) => void} */ build, /** @type {{ id: string, name: string, level: string, zone: string, flag: string }} */ { id, name, level, zone, flag }) {
  const f = { id, kind: 'leaf', x: b.x, z: b.z, w: b.w - 0.06, d: b.d, h: b.h };
  const p = new Piece();
  build(p, /** @type {Fixture} */ (f));
  const hw = f.w / 2 - 0.04; // inside its side boards
  p.box(-hw, hw, 0.1, f.h - 0.08, -f.d / 2, -f.d / 2 + 0.02, 'darkWood', ['x-', 'x+', 'y-', 'y+', 'z+']);
  const leaf = new THREE.Group();
  leaf.name = `${name}:leaf`;
  leaf.position.set(b.w / 2, 0, 0);
  leaf.userData.fadeOccluder = [{ t: 'cyl', r: Math.hypot(b.w, b.d) / 2, y0: 0, y1: b.h }];
  leaf.add(kitMeshFrom(p.geometry(), material, `houseFurniture:${id}`, { cast: true }));
  const g = new THREE.Group();
  g.name = name;
  g.position.set(b.hinge.x, levelY(level), b.hinge.z);
  g.add(leaf);
  g.userData[flag] = true;
  g.userData.leaf = leaf;
  g.userData.noMerge = true; // the leaf keeps its own mesh, and house life turns the group (housefinds.js)
  g.userData.noContactShadow = true;
  g.userData.houseDetail = true;
  g.userData.houseLevel = zone;
  return g;
}

// ---- the finds' moving parts (step 2, Task 6: world/housefinds.js moves them) ----

// How far the toy box's lid tips back (rad about its back edge): a little short of upright,
// clear of the wall behind it.
export const LID_OPEN = -1.45;
// A moving part: in its piece's own frame, kept out of the prop merge, casting no shadow.
function movingMesh(/** @type {Piece} */ p, /** @type {THREE.Material} */ material, /** @type {string} */ name) {
  const m = kitMeshFrom(p.geometry(), material, name, { cast: false });
  m.userData.noMerge = true;
  return m;
}
// The parts that move for a find, as { objects (to stand with the piece, in its frame),
// parts (named for house life) }, or null for a piece with none:
//   clock    pendulum: hung at the top of the trunk's window, swinging about z
//   keys     keys: eight meshes, west to east in the world, each a stretch of the white
//            keys and the black ones on it, dipped while her paws are on it
//   toybox   lid: turning about its back edge (rotation.x, LID_OPEN tipped);
//            toys: a wooden mouse, a block and a spinning top, each { mesh, from, rest, yaw }
//            (lying in the box; on the floor in front of it, turned by yaw)
export function findParts(/** @type {Fixture} */ f, /** @type {THREE.Material} */ material) {
  const hw = f.w / 2, hd = f.d / 2;
  if (f.kind === 'clock') {
    const p = new Piece();
    p.box(-0.008, 0.008, -0.35, 0, -0.004, 0.004, 'gold', ['y+']);
    p.prim(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 12), 'gold', 0, -0.4, 0.003, alongZ);
    const pendulum = movingMesh(p, material, `houseFind:${f.id}:pendulum`);
    pendulum.position.set(0, 1.3, hd - 0.026);
    return { objects: [pendulum], parts: { pendulum } };
  }
  if (f.kind === 'keys') {
    const h = f.h, bed = h - 0.03;
    const k0 = -hw + KEY_INSET, k1 = hw - KEY_INSET;
    const whites = 31;
    const kw = (k1 - k0) / whites;
    const span = (k1 - k0) / 8;
    const keys = [];
    for (let j = 0; j < 8; j++) {
      const a = k0 + j * span, b = a + span;
      const p = new Piece();
      p.box(a, b, bed, h, -hd, hd - 0.04, 'white', ['y-', 'z-']);
      for (let i = 0; i < whites - 1; i++) {
        if ([2, 6].includes(i % 7)) continue; // no black key between E-F and B-C
        const x = k0 + (i + 1) * kw;
        if (x < a || x >= b) continue;
        p.box(x - kw * 0.3, x + kw * 0.3, h, h + 0.015, -hd, -hd + 0.09, 'navy', ['y-', 'z-']);
      }
      keys.push({ east: Math.cos(f.rotY) * (a + b), mesh: movingMesh(p, material, `houseFind:${f.id}:key`) });
    }
    keys.sort((u, v) => u.east - v.east);
    return { objects: keys.map((k) => k.mesh), parts: { keys: keys.map((k) => k.mesh) } };
  }
  if (f.kind === 'toybox') {
    const top = f.h - 0.07;
    const lp = new Piece();
    lp.box(-hw - 0.015, hw + 0.015, 0, 0.07, 0, f.d + 0.03, 'lightWood');
    const lid = movingMesh(lp, material, `houseFind:${f.id}:lid`);
    lid.position.set(0, top, -hd - 0.015);
    const mouse = new Piece();
    mouse.prim(new THREE.SphereGeometry(1, 9, 7), 'tan', 0, 0.035, 0, (g) => g.scale(0.045, 0.035, 0.075));
    for (const s of [-1, 1]) mouse.prim(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 8), 'rose', s * 0.025, 0.065, 0.035, alongZ);
    mouse.box(-0.004, 0.004, 0.02, 0.028, -0.15, -0.07, 'brown');
    const block = new Piece();
    block.box(-0.04, 0.04, 0, 0.08, -0.04, 0.04, 'ochre', ['y-']);
    const spin = new Piece();
    spin.prim(new THREE.CylinderGeometry(0.05, 0.004, 0.06, 10), 'red', 0, 0.03, 0);
    spin.cyl(0.008, 0.008, 0.06, 0.09, 6, 'navy', 0, 0);
    const toys = /** @type {[Piece, number, number, number, number, number][]} */ ([
      [mouse, -0.2, 0.0, -0.25, hd + 0.3, 0.7],
      [block, 0.0, 0.05, 0.05, hd + 0.45, -0.4],
      [spin, 0.2, -0.05, 0.3, hd + 0.28, 1.1],
    ]).map(([piece, fx, fz, rx, rz, yaw], i) => {
      const mesh = movingMesh(piece, material, `houseFind:${f.id}:toy:${i}`);
      const from = new THREE.Vector3(fx, f.h - TOYBOX_IN, fz);
      mesh.position.copy(from);
      return { mesh, from, rest: new THREE.Vector3(rx, 0, rz), yaw };
    });
    return { objects: [lid, ...toys.map((q) => q.mesh)], parts: { lid, toys } };
  }
  return null;
}
