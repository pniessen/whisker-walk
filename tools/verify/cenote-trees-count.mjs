// Counts the triangles of the village trees per tier, new (kit crowns) against the old tree (4 blobs of 80 + a trunk).
import { villageCrown } from '../../src/world/cenotecrowns.js';
import * as Q from '../../src/world/cenotepuebloplan.js';
const rows = Q.figTamarindRows();
for (const rung of ['high', 'low', 'lite']) {
  let tris = 0;
  for (const t of rows) {
    const g = villageCrown(t.x, 0, t.z, 0x6a8a3a, rung, Math.hypot(t.x - Q.CENOTEPUEBLO_SPAWN.x, t.z - Q.CENOTEPUEBLO_SPAWN.z));
    tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  }
  console.log(rung, rows.length, 'trees', Math.round(tris), 'triangles');
}
