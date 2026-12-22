// Counts the ground detail's items and triangles (full and low share): node tools/verify/clockbend-ground-count.mjs [debug]
import { groundItems, groundGeometry } from '../../src/world/clockbendground.js';
for (const s of [1, 0.5]) {
  const it = groundItems(s);
  console.log(s, JSON.stringify(Object.fromEntries(Object.entries(it).map(([k, v]) => [k, v.length]))), groundGeometry(it).map((x) => x.attributes.position.count / 3));
}
if (process.argv[2]) {
  const it = groundItems(1), g = groundGeometry({ ...it, leaves: [], stones: [], tufts: [], verge: [], patches: it.patches.slice(0, 1) })[0];
  console.log(it.patches[0].tone, it.patches[0].rim, Array.from(g.attributes.color.array.slice(0, 18)).map((v) => v.toFixed(2)).join(' '));
}
