// Lists the valley's trees (cypresses, olives, plane, hive olive) for choosing picture spots: node tools/verify/lavender-big-plants-list.mjs
import * as P from '../../src/world/lavenderplan.js';
console.log('cypress', JSON.stringify(P.cypressRows().map((c) => [c.x, c.z, c.s])));
console.log('olive', JSON.stringify(P.oliveTerraces().map((c) => [c.x, c.z, c.s])));
console.log('plane', JSON.stringify(P.planeTree()), 'hive', JSON.stringify(P.hiveOlive()));
