// Prints how many tufts and flowers the Red Rock Desert undergrowth places, and where (a quick look before the pictures).
import { meadowPlacements } from '../../src/world/natureplantmeadow.js';
import { undergrowthOptions, undergrowthFlowers } from '../../src/world/redrockdesertundergrowth.js';

const t = meadowPlacements(undergrowthOptions()), f = undergrowthFlowers(meadowPlacements);
console.log('tufts', t.length, 'flowers', f.length);
const zone = (/** @type {{ x: number, z: number }} */ p) => (p.x < -15 ? 'pool' : Math.abs(p.x) < 15 && p.z < 12 ? 'wash' : p.x > 0 ? 'east bank' : 'west bank');
const by = /** @type {Record<string, number>} */ ({});
for (const p of t) by[zone(p)] = (by[zone(p)] ?? 0) + 1;
console.log(by);
