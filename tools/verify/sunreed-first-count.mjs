// Counts the triangles each Sunreed first-view part draws. node tools/verify/sunreed-first-count.mjs
import * as THREE from 'three';
import * as K from '../../src/world/hollowkit.js';
import * as F from '../../src/world/sunreedfirst.js';
import * as P from '../../src/world/pyramidsplan.js';

const M = K.hollowMaterials();
const kit = K.createKit('t');
console.log('beans', F.drawBeanRows(kit, M), 'old', 12 * 14);
console.log('reeds', F.drawReedBank(kit, M), 'old', F.reedClumps().length * new THREE.ConeGeometry(0.07, 1, 4, 1).toNonIndexed().attributes.position.count / 3);
let st = 0;
for (const s of P.STALLS) st += F.drawStallCloth(kit, M, s, 1, 0xff0000);
console.log('stalls', st, 'old', 6 * 12);
