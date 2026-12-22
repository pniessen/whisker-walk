// Mean colour of the painted map over the walk's bounds (brightness check against main): node tools/verify/dunes-ground-mean.mjs
import { paintBytes } from '../../src/world/natureground.js';
import { DUNES_GROUND_RECIPE as R } from '../../src/world/dunesgroundkit.js';
const b = paintBytes(R); let s = 0, n = 0;
for (let i = 0; i < b.data.length; i += 4) { s += 0.3 * b.data[i] + 0.59 * b.data[i + 1] + 0.11 * b.data[i + 2]; n++; }
console.log('mean luma', (s / n).toFixed(2), 'ms', Math.round(b.ms ?? 0));
