// "The Dad Show" signs (src/world/dadshow.js): the rows each area's contract adds. Builds a place with the switch on and then off.
import * as THREE from 'three';
import { setDadShow } from '../../src/world/dadshow.js';

/** One build with the switch forced: the regions its signs show, its collider count and the scene. */
export function dadShowBuild(world, on) {
  setDadShow(on);
  try {
    const scene = new THREE.Scene();
    const area = world.build(scene);
    const regions = [];
    const maps = new Set();
    scene.traverse((o) => {
      if (typeof o.userData.dadShow !== 'string' || !o.isMesh) return;
      regions.push(o.userData.dadShow);
      maps.add(o.material);
    });
    let meshes = 0;
    let triangles = 0;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    });
    return { regions: regions.sort(), materials: maps, colliders: area.colliders.length, meshes, triangles, scene };
  } finally {
    setDadShow(null);
  }
}
