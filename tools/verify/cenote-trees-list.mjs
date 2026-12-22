import * as Q from '../../src/world/cenotepuebloplan.js';
console.log(JSON.stringify(Q.figTamarindRows().map((t) => [t.x, t.z, t.s].map((n) => +n.toFixed(1)))));
console.log(JSON.stringify(Q.PLAZA_TREES ?? null));
