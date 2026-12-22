// Lists how a candidate spot sits against the valley's paths, rows and colliders (for choosing the nature corners): node tools/verify/lavender-nature-corners-list.mjs x,z x,z ...
import * as P from '../../src/world/lavenderplan.js';
import { onRow } from '../../src/world/lavenderfirst.js';

const ground = P.createLavenderGround(), sol = P.lavenderColliders();
for (const a of process.argv.slice(2)) {
  const [x, z] = a.split(',').map(Number);
  const near = sol.map((c) => Math.hypot(x - c.x, z - c.z) - c.r).sort((p, q) => p - q)[0];
  console.log(a, `pathGap ${P.pathGap(x, z).toFixed(2)} onRow ${onRow(x, z, ground, sol)} solidGap ${near.toFixed(2)} y ${ground.y(x, z)} terrace ${P.terraceAt(x, z)?.id}`);
}
