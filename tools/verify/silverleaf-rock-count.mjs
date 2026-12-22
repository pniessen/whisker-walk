// Counts the triangles of the rock-and-bark pass per tier: node tools/verify/silverleaf-rock-count.mjs
import { buildRockAndBark } from '../../src/world/silverleafweather.js';
const tris = (gs) => gs.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);
for (const level of ['high', 'low', 'lite']) {
  const b = buildRockAndBark(level);
  console.log(level, JSON.stringify(b.sections), 'skin', tris(b.weather), 'rock', tris(b.rock), 'anchors', b.anchors.length);
}
