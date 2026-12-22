// Prints the triangles of the Clockbend rock-and-bark pass at each level, by part: node tools/verify/clockbend-rock-count.mjs [debug]
import { rockSheet } from '../../src/world/clockbendrock.js';
for (const l of [1, 0.5, 0]) { const s = rockSheet(l); console.log(l, s.pos.length / 9, JSON.stringify(s.parts)); }
if (process.argv[2] === 'debug') {
  const s = rockSheet(1), n0 = s.parts.terrace * 3 * 3;
  for (let i = 0; i < 18; i++) { const o = n0 + i * 3; console.log(s.pos.slice(o, o + 3).map((v) => v.toFixed(2)).join(','), '|', s.nor.slice(o, o + 3).map((v) => v.toFixed(2)).join(','), '|', s.col.slice(o, o + 3).map((v) => v.toFixed(2)).join(',')); }
}
