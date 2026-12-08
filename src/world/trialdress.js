// The dressing the movement-skill trials' keyed spots need that a place lacked (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// section 2.1, slice 2): the Seaside's stepping rocks, the seal on its rock and the buoy that marks the way out; the nests (an egg on
// the far fence post, the squirrels' drey in the Park's oak) are trialsteps.js addNest. Always there, so it is seen before it can be reached.
// Each is one merged mesh with vertex colours (one draw each). No collider and no perch: the seal's rock is out in deep water, a
// place the cat reaches only by swimming, and the stones are shallow-water decoration she wades past.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

/** @param {import('three').BufferGeometry} g @param {number} hex @param {number} [x] @param {number} [y] @param {number} [z] @returns {import('three').BufferGeometry} */
function colored(g, hex, x = 0, y = 0, z = 0) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  g.translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
}

/**
 * The seal on its rock, with the buoy beside it, and the stepping rocks of the rock hop along the shallows.
 * @param {import('three').Object3D} scene
 * @param {{ rock: { x: number, z: number }, buoy: { x: number, z: number }, stones: readonly { x: number, z: number }[] }} at
 */
export function addSealRock(scene, { rock, buoy, stones }) {
  const parts = [
    colored(new THREE.IcosahedronGeometry(1.1, 0).scale(1.3, 0.7, 1), 0x8a8a84, rock.x, 0.2, rock.z), // the rock, awash
    colored(new THREE.SphereGeometry(0.45, 7, 5).scale(1.5, 0.7, 0.8), 0x9a8e82, rock.x, 0.95, rock.z), // the seal's body
    colored(new THREE.SphereGeometry(0.2, 5, 4), 0x9a8e82, rock.x + 0.7, 1.05, rock.z), // its head, up
    colored(new THREE.OctahedronGeometry(0.15).scale(1.4, 0.5, 1), 0x6a6258, rock.x - 0.78, 0.82, rock.z), // its tail
    colored(new THREE.OctahedronGeometry(0.1), 0xfff0a0, rock.x + 0.2, 1.42, rock.z + 0.3), // the glint on the rock: the message in a bottle
    colored(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 6), 0xe8403a, buoy.x, 0.1, buoy.z), // the buoy
    colored(new THREE.ConeGeometry(0.22, 0.4, 6, 1, true), 0xf4f4f4, buoy.x, 0.55, buoy.z),
    ...stones.map((s) => colored(new THREE.CylinderGeometry(0.5, 0.65, 0.3, 6, 1, false), 0x8a8a84, s.x, 0.02, s.z)), // the stepping rocks: flat tops just clear of the shallows
  ];
  const merged = /** @type {import('three').BufferGeometry} */ (mergeGeometries(parts));
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(merged, litMaterial(0xffffff, { vertexColors: true }));
  mesh.name = 'sealRock';
  scene.add(mesh);
  return mesh;
}
