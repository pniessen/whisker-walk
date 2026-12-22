// Counts the triangles of Snowville's firs: the old cones and snow lumps, and the kit crowns that replace them (node tools/verify/snowville-firs-count.mjs).
import * as THREE from 'three';
import * as P from '../../src/world/snowvilleplan.js';
import { firParts } from '../../src/world/snowvilleparts.js';
import * as D from '../../src/world/snowvilledetailplan.js';
import * as BG from '../../src/world/snowvillebigplants.js';
import * as BP from '../../src/world/snowvillebigplan.js';

const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const old = (/** @type {{ s: number, tiers: number, rim?: boolean }} */ k) => firParts(k.s, k.tiers, k.rim ? 6 : 7).reduce((n, [g]) => n + tris(g), 0);
const firs = P.scatterFirs();
const lumps = (/** @type {{ tiers: number }} */ k, i) => D.clumps(k, i).length * tris(new THREE.SphereGeometry(0.34, 6, 3));
const oldTotal = firs.reduce((n, k, i) => n + old(k) + (k.rim ? 0 : lumps(k, i)), 0)
  + old({ s: P.SQUARE_FIR.h / 4.5, tiers: 5 }) + old({ s: 2.1, tiers: 6 });
const count = (/** @type {string} */ tier) => {
  const s = new THREE.Scene(), r = BG.drawCrowns(s, tier, false);
  const n = (/** @type {any} */ p) => (p.object.children[0] ? p.object.children[0].count * p.stats.trianglesEach : 0);
  const out = { near: n(r.near), far: n(r.far), nearCount: r.near.stats.count, farCount: r.far.stats.count, nearEach: r.near.stats.trianglesEach, farEach: r.far.stats.trianglesEach, draws: r.near.stats.draws + r.far.stats.draws };
  BG.disposeCrowns(s);
  return out;
};
console.log('firs in the plan', firs.length, 'groves', BP.groveFirs().length, 'old triangles (cones, lumps, village fir, Great Fir)', oldTotal);
for (const t of ['high', 'low', 'lite']) { const c = count(t); console.log(t, JSON.stringify(c), 'total', c.near + c.far, 'net', c.near + c.far - oldTotal); }
