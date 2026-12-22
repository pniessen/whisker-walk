#!/usr/bin/env node
// Tulip Polder nature corners: the triangles of each tier, and the grass clumps' places.   node tools/verify/polder-corners-count.mjs
import * as C from '../../src/world/poldercorners.js';

for (const t of /** @type {const} */ (['high', 'low', 'lite'])) {
  const g = C.cornersGeometry(t);
  console.log(t, g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
}
console.log(JSON.stringify(C.tuftSpots()));
