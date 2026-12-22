// Counts the triangles of the Arches ground pass (scratch helper; node tools/verify/arches-ground-count.mjs).
import { stubCanvasDocument } from '../../test/helpers/canvas.js';
stubCanvasDocument();
const m = await import('../../src/world/archesground.js');
let total = 0;
for (const x of m.drawGroundBeauty(new (await import("three")).Scene())) { const n = x.geometry.attributes.position.count / 3; total += n; console.log(x.name, n); }
const s = m.groundSites();
console.log('total', total, 'sites', s.map((q) => q.kind[0]).join(''), s.length);
console.log(JSON.stringify(s.map((q) => [q.kind[0], q.x, q.z, Math.round(q.yaw * 100) / 100])));
