// Counts the triangles of the rock-and-bark mesh per level and per part: node tools/verify/castlehill-rockcount.mjs
import { rockGeometry } from '../../src/world/castlehillrock.js';
for (const l of ['high', 'low', 'lite']) console.log(l, (rockGeometry(l).attributes.position?.count ?? 0) / 3, 'triangles');
for (const p of ['faces', 'flags', 'stones', 'bark']) console.log(' ', p, (rockGeometry('high', [p]).attributes.position?.count ?? 0) / 3);
