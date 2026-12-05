// What Lend a paw puts in the world: the quest marker (the same golden cone the neighbour's quest wears), the thing she carries and the small cat
// who needs a friend or waits for a parcel. A lazy file (the errands chunk). Each returns an Object3D for the scene; none casts a shadow.
import { BoxGeometry, ConeGeometry, Group, Mesh, TorusGeometry } from 'three';
import { litMaterial } from '../render/materials.js';
import { buildCat } from '../cat/model.js';

const quiet = (/** @type {import('three').Object3D} */ o) => { o.traverse((m) => { m.castShadow = false; m.userData.noCast = true; }); return o; };
const part = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ colour, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geo, litMaterial(colour));
  m.position.set(x, y, z);
  return m;
};

export function markerMesh() {
  const m = new Mesh(new ConeGeometry(0.12, 0.4, 6), litMaterial(0xf2c14e, { emissive: 0x6a5010 }));
  m.rotation.x = Math.PI;
  m.name = 'errand:marker';
  return quiet(m);
}

/** The thing to carry: 'parcel', 'letter', 'glasses' or 'kitten' (createQuest's types, and the parcel of a delivery). */
export function itemMesh(/** @type {string} */ type) {
  const g = new Group();
  if (type === 'letter') {
    g.add(part(new BoxGeometry(0.3, 0.02, 0.2), 0xfdf6ec), part(new BoxGeometry(0.07, 0.025, 0.07), 0xd8485a));
  } else if (type === 'glasses') {
    for (const x of [-0.09, 0.09]) g.add(part(new TorusGeometry(0.07, 0.014, 6, 14), 0x33261c, x, 0.07, 0));
    g.add(part(new BoxGeometry(0.05, 0.014, 0.014), 0x33261c, 0, 0.08, 0));
  } else if (type === 'kitten') {
    const kitten = buildCat('calico');
    kitten.scale.multiplyScalar(0.45);
    g.add(kitten);
  } else {
    g.add(part(new BoxGeometry(0.28, 0.18, 0.2), 0xc9945a, 0, 0.09, 0), part(new BoxGeometry(0.05, 0.19, 0.21), 0xd8485a, 0, 0.09, 0), part(new BoxGeometry(0.29, 0.19, 0.05), 0xd8485a, 0, 0.09, 0));
  }
  g.name = `errand:item:${type}`;
  return quiet(g);
}

export function catMesh(/** @type {number} */ seed) {
  const cat = buildCat(['tabby', 'calico', 'black'][seed % 3]);
  cat.scale.multiplyScalar(0.85);
  cat.name = 'errand:cat';
  return cat;
}

/** Frees an object's own geometries and materials and takes it out of the scene. */
export function drop(/** @type {import('three').Scene} */ scene, /** @type {import('three').Object3D} */ obj) {
  scene.remove(obj);
  obj.traverse((o) => {
    const m = /** @type {import('three').Mesh} */ (o);
    m.geometry?.dispose?.();
    for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) mat.dispose();
  });
}
