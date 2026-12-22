// Prints the landmark layer's triangle count on each rung: node tools/verify/cenote-landmark-count.mjs
import { buildLandmark } from '../../src/world/cenotelandmark.js';
for (const r of ['high', 'low', 'lite']) console.log(r, buildLandmark(r).tris);
