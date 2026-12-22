// Prints the light pass's triangle count and whether any vertex is not a number (a quick check, no browser).
import { buildLight, fansFor } from '../../src/world/duneslight.js';
const m = buildLight(fansFor('high'));
const p = m.geometry.attributes.position.array;
let bad = 0;
for (const v of p) if (!Number.isFinite(v)) bad++;
console.log(m.geometry.index.count / 3, p.length / 3, bad, Array.from(p.slice(0, 6)));
