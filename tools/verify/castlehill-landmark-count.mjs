// Prints the landmark mesh's triangle count per level: node tools/verify/castlehill-landmark-count.mjs
import { landmarkGeometry } from '../../src/world/castlehilllandmark.js';
for (const l of /** @type {const} */ (['high', 'low', 'lite'])) { const g = landmarkGeometry(l); console.log(l, (g.attributes.position?.count ?? 0) / 3); }
