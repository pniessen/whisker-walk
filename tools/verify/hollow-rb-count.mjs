// Counts the triangles of the rock-and-bark meshes and the ring/orchard trunk numbers (a dev helper).
import * as THREE from 'three';
import * as RB from '../../src/world/hollowrockbark.js';
import * as P from '../../src/world/hollowplan.js';
const scene = new THREE.Scene();
RB.draw(scene);
for (const m of scene.children) { const g = /** @type {THREE.Mesh} */ (m).geometry; console.log(m.name, (g.index ? g.index.count : g.attributes.position.count) / 3); }
console.log('orchard', P.orchardTrees().length, 'ring', P.ringTrees().length, 'chosen', RB.chosenTrunks().length);
