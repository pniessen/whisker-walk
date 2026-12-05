// The beaver dam on the Moor's river and the new pond behind it (moor.js): a LOOK only, from the start of the story until the dam
// is opened (M7). Everything solid-looking stays inside the river's own footprint, where she could already only wade or swim, and
// it is a tangle of pointed sticks, nothing like a crossing; what spills onto the banks is shallow puddles. No water footprint, no
// collider. Lazy, with the Moor chapter.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { TERRITORIES, STEP, readSaga } from './rules.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

/** @param {string} _area @param {Parameters<typeof readSaga>[0]} rec @param {string | null | undefined} mine */
export function damStands(_area, rec, mine) {
  const saga = readSaga(rec);
  return TERRITORIES.includes(/** @type {string} */ (mine)) && !saga.done && saga.step < STEP.dam;
}

// river-west runs z -4..1; the dam crosses it here, and holds the water on its east (upstream) side
const DAM_X = -24;
const POND = Object.freeze({ minX: -23.7, maxX: -9, minZ: -3.95, maxZ: 0.95 });
const POND_Y = 0.065;
const PUDDLES = Object.freeze([[-21.5, -4.8, 1], [-17.2, -5, 0.7], [-26.4, -5.1, 0.9], [-18.5, 1.9, 1.1], [-12.5, 1.7, 0.75], [-23, 1.8, 0.8]]);

const wobble = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

function sticks(/** @type {StoryHost['ground']} */ ground) {
  const group = new THREE.Group();
  group.name = 'longdry:dam';
  const stick = new THREE.CylinderGeometry(0.03, 0.085, 1.15, 5);
  const bark = litMaterial(0x6a4a2c, { emissive: 0x140c04 });
  const pale = litMaterial(0x9a7a4e, { emissive: 0x201608 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (const [material, from] of /** @type {[THREE.Material, number][]} */ ([[bark, 0], [pale, 100]])) {
    const mesh = new THREE.InstancedMesh(stick, material, 26);
    for (let i = 0; i < mesh.count; i++) {
      const n = from + i;
      p.set(DAM_X + (wobble(n) - 0.5) * 0.9, ground.y(DAM_X, -1.5) + 0.1 + wobble(n + 1) * 0.28, -3.5 + (i / (mesh.count - 1)) * 4 + (wobble(n + 2) - 0.5) * 0.2);
      e.set((wobble(n + 3) - 0.5) * 0.5, wobble(n + 4) * 3, (wobble(n + 5) - 0.5) * 2.2);
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), one));
    }
    group.add(mesh);
  }
  const mud = litMaterial(0x4e3a26);
  const heap = new THREE.SphereGeometry(0.5, 8, 5);
  for (let i = 0; i < 6; i++) {
    const lump = new THREE.Mesh(heap, mud);
    lump.position.set(DAM_X + (wobble(i + 40) - 0.5) * 0.3, ground.y(DAM_X, -1.5) + 0.02, -3.4 + i * 0.76);
    lump.scale.set(1, 0.5, 0.95);
    group.add(lump);
  }
  return group;
}

// The pond: brighter water brimming over the river, shallow puddles on both banks, a few drowned posts and a floating log.
function pond(/** @type {StoryHost['ground']} */ ground) {
  const group = new THREE.Group();
  group.name = 'longdry:pond';
  const water = litMaterial(0x7fc4dc, { emissive: 0x16384a, transparent: true, opacity: 0.82 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(POND.maxX - POND.minX, POND.maxZ - POND.minZ).rotateX(-Math.PI / 2), water);
  const midX = (POND.minX + POND.maxX) / 2, midZ = (POND.minZ + POND.maxZ) / 2;
  sheet.position.set(midX, ground.y(midX, midZ) + POND_Y, midZ);
  group.add(sheet);
  const disc = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  for (const [x, z, r] of PUDDLES) {
    const puddle = new THREE.Mesh(disc, water);
    puddle.position.set(x, ground.y(x, z) + 0.045, z);
    puddle.scale.set(r * 1.25, 1, r);
    group.add(puddle);
  }
  const bark = litMaterial(0x5c4128);
  const post = new THREE.CylinderGeometry(0.07, 0.1, 0.7, 6);
  for (const [x, z] of [[-20.5, -2.6], [-18, -0.4], [-14.5, -1.8], [-11, -3]]) {
    const one = new THREE.Mesh(post, bark);
    one.position.set(x, ground.y(x, z) + 0.28, z);
    one.rotation.z = (x % 1) * 0.3 + 0.12;
    group.add(one);
  }
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 8).rotateZ(Math.PI / 2), bark);
  log.position.set(-16, ground.y(-16, -1) + 0.1, -1);
  log.rotation.y = 0.5;
  group.add(log);
  return group;
}

/** @param {StoryHost} host */
export function createDam(host) {
  const parts = [sticks(host.ground), pond(host.ground)];
  for (const part of parts) {
    part.traverse((o) => { o.userData.noCast = true; });
    host.add(part);
  }
  return { show(/** @type {boolean} */ on) { for (const part of parts) part.visible = on; } };
}
