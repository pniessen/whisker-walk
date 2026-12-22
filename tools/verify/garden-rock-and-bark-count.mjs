// node tools/verify/garden-rock-and-bark-count.mjs: triangles of the garden's rock and bark pass, by piece.
import { rockBarkPlan, rockBarkGeometry } from '../../src/world/gardenrockbark.js';

const tris = (g) => g.attributes.position ? g.attributes.position.count / 3 : 0;
const full = rockBarkPlan('high');
console.log('high', tris(rockBarkGeometry(full)), 'low', tris(rockBarkGeometry(rockBarkPlan('low'))), 'lite', tris(rockBarkGeometry(rockBarkPlan('lite'))));
for (const k of ['foot', 'stones', 'moss', 'streaks', 'lichen', 'joints', 'trees', 'beds']) {
  console.log(k, full[k].length, tris(rockBarkGeometry({ ...rockBarkPlan('lite'), [k]: full[k] })));
}
for (const k of ['gate', 'fountain']) console.log(k, tris(rockBarkGeometry({ ...rockBarkPlan('lite'), [k]: true })));
