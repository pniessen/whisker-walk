// prints the first-view shrub places and the terrain height under them
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' });
const m = await s.ssrLoadModule('/src/world/hillpathfirst.js');
const g = await s.ssrLoadModule('/src/world/hillpathground.js');
for (const o of m.firstViewPlan('high').items.filter((/** @type {any} */ o) => o.kind === 'bush')) console.log(JSON.stringify(o), g.terrainY(o.x, o.z));
await s.close();
