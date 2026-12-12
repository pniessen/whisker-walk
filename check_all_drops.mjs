import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

console.log('DROP distances for all drops (max DROP_REACH = 2.5 m):');

const dists = drops.map(d => {
  const dist = Math.hypot(d.x1 - d.x0, d.z1 - d.z0);
  return { id: d.id, dist };
}).sort((a, b) => b.dist - a.dist);

dists.forEach(d => {
  const ok = d.dist <= 2.5 ? 'OK' : 'EXCEED';
  console.log(`  ${d.id.padEnd(20)} ${d.dist.toFixed(2)} m  [${ok}]`);
});

const exceeding = dists.filter(d => d.dist > 2.5);
console.log(`\nDrops exceeding 2.5 m: ${exceeding.length}`);
exceeding.forEach(d => console.log(`  ${d.id}: ${d.dist.toFixed(2)} m`));

if (exceeding.length > 0) {
  const max = Math.max(...exceeding.map(d => d.dist));
  console.log(`\nMax distance needed: ${max.toFixed(2)} m`);
  console.log(`Suggested DROP_REACH: ${Math.ceil(max * 10) / 10} m`);
}
