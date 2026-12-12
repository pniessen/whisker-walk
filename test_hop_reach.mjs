import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';

const area = R.roofsArea();

const hopsByKind = {
  climbs: area.traversal.hops.filter(h => h.kind === 'climb'),
  drops: area.traversal.hops.filter(h => h.kind === 'drop'),
  leaps: area.traversal.hops.filter(h => h.kind === 'leap'),
};

for (const [kindName, hopList] of Object.entries(hopsByKind)) {
  let unreachable = 0;
  let reachable = 0;
  let maxDist = 0;

  hopList.forEach(h => {
    const dist = Math.hypot(h.x0 - h.x1, h.z0 - h.z1);
    if (dist <= SPOT_R) {
      reachable++;
    } else {
      unreachable++;
      maxDist = Math.max(maxDist, dist);
    }
  });

  console.log(`${kindName}: ${reachable} reachable within ${SPOT_R}m, ${unreachable} unreachable, max distance ${maxDist.toFixed(2)}m`);
}
