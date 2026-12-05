// The River chapter's own things (river.js; lazy with it): the heron, the last fish it is after, and the flat-tailed print it
// leaves in the mud. Plain shapes, no shadows. The host takes them out at walk end.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';

const flat = (/** @type {THREE.Object3D} */ group) => { group.traverse((o) => { o.userData.noCast = true; }); return group; };

/** @param {THREE.Object3D} into @param {THREE.BufferGeometry} geometry @param {THREE.Material} material @param {number[]} at @param {number[]} [turn] */
function part(into, geometry, material, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  into.add(mesh);
  return mesh;
}

// Heights inside the models (each model itself stands on the ground).
const SHOULDER = 0.8;
const BACK = 0.84;
const UNDER = -0.3; // a fish between leaps, out of sight

// A grey heron, about twice a cat's height, its beak toward -z. `neck` dips to fish; `wings` beat as it goes.
export function heron() {
  const group = new THREE.Group();
  group.name = 'longdry:heron';
  const grey = litMaterial(0x8fa3b8, { emissive: 0x141a22 });
  const white = litMaterial(0xeef0f2, { emissive: 0x303236 });
  const dark = litMaterial(0x2c3340);
  const yellow = litMaterial(0xe8a924, { emissive: 0x3a2804 });
  for (const x of [-0.09, 0.09]) {
    part(group, new THREE.CylinderGeometry(0.022, 0.022, 0.62, 5), yellow, [x, 0.31, 0.02]);
    part(group, new THREE.BoxGeometry(0.09, 0.025, 0.16), yellow, [x, 0.015, -0.04]);
  }
  part(group, new THREE.SphereGeometry(0.24, 10, 8).scale(0.9, 0.85, 1.6), grey, [0, 0.75, 0.06]);
  part(group, new THREE.ConeGeometry(0.12, 0.4, 6), dark, [0, 0.74, 0.52], [Math.PI / 2, 0, 0]);
  const neck = new THREE.Group();
  neck.position.set(0, SHOULDER, -0.24);
  part(neck, new THREE.CylinderGeometry(0.055, 0.08, 0.55, 7), white, [0, 0.22, -0.08], [-0.35, 0, 0]);
  part(neck, new THREE.SphereGeometry(0.1, 9, 7).scale(1, 1, 1.25), white, [0, 0.52, -0.2]);
  part(neck, new THREE.BoxGeometry(0.21, 0.04, 0.2), dark, [0, 0.57, -0.16]);
  part(neck, new THREE.ConeGeometry(0.04, 0.34, 6), yellow, [0, 0.5, -0.46], [-Math.PI / 2, 0, 0]);
  group.add(neck);
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.18, BACK, 0.04);
    part(wing, new THREE.BoxGeometry(0.42, 0.04, 0.34).translate(side * 0.2, 0, 0), grey, [0, 0, 0]);
    part(wing, new THREE.BoxGeometry(0.22, 0.035, 0.24).translate(side * 0.5, 0, 0.03), dark, [0, 0, 0]);
    wing.rotation.z = -side * 1.35; // (folded)
    group.add(wing);
    return wing;
  });
  group.scale.setScalar(1.15);
  flat(group);
  return { group, neck, wings };
}

// The last fish: three little silver ones that leap, one after another.
export function fish() {
  const group = new THREE.Group();
  group.name = 'longdry:fish';
  const silver = litMaterial(0xdbe9f2, { emissive: 0x5a6a76 });
  const body = new THREE.SphereGeometry(0.09, 8, 6).scale(0.55, 0.8, 2);
  const tail = new THREE.ConeGeometry(0.08, 0.13, 4).rotateX(-Math.PI / 2).translate(0, 0, 0.23);
  const all = [[0, 0], [0.9, -0.5], [-0.7, -0.8]].map(([x, z]) => {
    const one = new THREE.Group();
    one.add(new THREE.Mesh(body, silver), new THREE.Mesh(tail, silver));
    one.position.set(x, UNDER, z);
    group.add(one);
    return one;
  });
  flat(group);
  return {
    group,
    leap(/** @type {number} */ clock) {
      all.forEach((one, i) => {
        const k = ((clock + i * 1.1) % 3.3) / 0.8;
        one.position.y = k < 1 ? Math.sin(k * Math.PI) * 0.45 : UNDER;
        one.rotation.x = k < 1 ? (k - 0.5) * 2 : 0;
      });
    },
  };
}

// A flat, wide tail pressed into the mud, with its cross-hatching, and two webbed paw prints by it.
export function print() {
  const group = new THREE.Group();
  group.name = 'longdry:print';
  const rim = litMaterial(0xe4cf9c, { emissive: 0x5a4a2c });
  const dark = litMaterial(0x35240f);
  const disc = (/** @type {number} */ r) => new THREE.CircleGeometry(r, 14).rotateX(-Math.PI / 2);
  part(group, disc(0.26).scale(1, 1, 1.7), rim, [0, 0.058, 0]);
  part(group, disc(0.2).scale(1, 1, 1.7), dark, [0, 0.062, 0]);
  for (const z of [-0.18, -0.06, 0.06, 0.18]) {
    for (const turn of [0.7, -0.7]) part(group, new THREE.BoxGeometry(0.3, 0.004, 0.025), rim, [0, 0.066, z], [0, turn, 0]);
  }
  for (const x of [-0.36, 0.36]) {
    part(group, disc(0.07), dark, [x, 0.062, -0.34]);
    for (const toe of [-0.7, 0, 0.7]) part(group, disc(0.035).scale(0.7, 1, 1.6), dark, [x + Math.sin(toe) * 0.1, 0.064, -0.34 - Math.cos(toe) * 0.1], [0, -toe, 0]);
  }
  flat(group);
  return group;
}
