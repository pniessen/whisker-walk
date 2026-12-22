// Prints the Long Hill wind plan (the grass clumps and the leaves) at each tier. node tools/verify/hillpath-wind-plan.mjs
import { windPlan, tuftGeometry, leafGeometry } from '../../src/world/hillpathwind.js';

for (const level of ['high', 'low', 'lite']) {
  const p = windPlan(level);
  console.log(level, JSON.stringify({ tufts: p.tufts.length, leaves: p.leaves.length, tuftTris: tuftGeometry().attributes.position.count / 3, leafTris: leafGeometry().attributes.position.count / 3 }));
  if (level === 'high') console.log(p.tufts.slice(0, 12).map((t) => `${t.x},${t.z} s${t.s.toFixed(2)}`).join('  '));
}
