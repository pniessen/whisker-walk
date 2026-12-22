// Prints the triangle counts of the Fjord rock-and-bark mesh by group (HIGH). node tools/verify/fjord-rock-count.mjs
import { rockBarkGeometry, counts, CAP } from '../../src/world/fjordrock.js';

const g = rockBarkGeometry('high');
console.log(JSON.stringify({ ...counts, total: g.attributes.position.count / 3, cap: CAP }));
