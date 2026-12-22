// Counts the triangles of the landmark pass per part, full and low. node tools/verify/polder-landmark-count.mjs
import { landmarkGeometry } from '../../src/world/polderlandmark.js';
for (const k of [1, 2]) {
  const parts = {};
  const g = landmarkGeometry(k, parts);
  console.log(k, g.attributes.position.count / 3, JSON.stringify(parts));
}
