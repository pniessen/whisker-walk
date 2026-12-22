// Prints the landmark-and-walls pass's triangle counts per part, full and LOW (node tools/verify/clockbend-landmark-count.mjs).
import { landmarkSheet } from '../../src/world/clockbendlandmark.js';

for (const l of [1, 0.5]) {
  const s = landmarkSheet(l);
  console.log(l, s.pos.length / 9, JSON.stringify(s.parts));
}
