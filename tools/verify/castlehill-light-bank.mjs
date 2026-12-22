// Prints what lies a little way off each bank piece's two sides (ground height, path gap): why a foot ribbon is or is not laid. node tools/verify/castlehill-light-bank.mjs
import * as P from '../../src/world/castlehillplan.js';
const G = P.createCastleHillGround();
for (const s of P.bankPieces()) {
  const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), ux = (s.x1 - s.x0) / len, uz = (s.z1 - s.z0) / len;
  const out = [-1, 1].map((side) => { const x = s.x0 + (ux * len) / 2 - uz * side * (s.width / 2 + 0.6), z = s.z0 + (uz * len) / 2 + ux * side * (s.width / 2 + 0.6); return [G.y(x, z).toFixed(2), P.pathGap(x, z).toFixed(2)]; });
  console.log(s.width, s.y0.toFixed(2), s.y1.toFixed(2), len.toFixed(1), JSON.stringify(out));
}
