// The way round over ALL place stories (src/cueroute.js; play-tests 9, 12, 13, 14): from the arrival to each story place, a simulated cat that follows only
// the shown points in straight lines (sliding along what stops her, as the real cat does) gets there; before (?cueroute=0: straight at the goal) and after.
// No world may get worse; the worlds and places it newly reaches are printed. Its cost on the frame is measured too.
import { describe, it, expect, afterAll } from 'vitest';
import * as THREE from 'three';
import { readdirSync, existsSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWadeableAt } = await import('../src/player.js');
const { groundOf } = await import('../src/ground.js');
const { createCueRoute } = await import('../src/cueroute.js');
const { shorePieces } = await import('../src/world/water.js');

const DIR = new URL('../src/placestory/', import.meta.url);
const worlds = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/cue.js`, DIR)) && typeof (/** @type {Record<string, unknown>} */ (AREA_LOADERS))[d.name] === 'function').map((d) => d.name).sort();

// Places where the field finds NO way from the arrival (so the marks keep the straight line there, as before): world -> how many. Kept honest both ways.
// None of these is walked to: the cat reaches them by neither way (kettle 2 is out on the open water, lighthouse 1 and 2 on the 6 m height with no
// step up from the arrival's side, venice 5 and 6 on the canal's water edge).
const NO_WAY = /** @type {Record<string, number>} */ ({ kettle: 1, lighthouse: 2, venice: 2 });

const DT = 0.1, SPEED = 3.5, MAX_S = 150, REACH = 3, STUCK_S = 12;
const MAX_PLACES = 14;
const FRAMES = 1800, SLICE_MS = 0.5; // half a minute at 60 frames a second; the slice the story host asks each frame (cuestory.js ROUTE_MS)

/** every exported point of the story's own modules (beats, spots, layout ...): its places */
async function placesOf(/** @type {string} */ dir) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  const seen = new Set();
  const add = (/** @type {unknown} */ v, /** @type {number} */ depth) => {
    if (!v || typeof v !== 'object' || depth > 2) return;
    if (Array.isArray(v)) { for (const e of v) add(e, depth + 1); return; }
    const p = /** @type {{ x?: unknown, z?: unknown }} */ (v);
    if (typeof p.x === 'number' && typeof p.z === 'number' && Number.isFinite(p.x) && Number.isFinite(p.z)) {
      const key = `${Math.round(p.x)},${Math.round(p.z)}`;
      if (!seen.has(key)) { seen.add(key); out.push({ x: p.x, z: p.z }); }
      return;
    }
    if (Object.getPrototypeOf(v) === Object.prototype) for (const e of Object.values(v)) add(e, depth + 1);
  };
  for (const f of readdirSync(new URL(`${dir}/`, DIR)).filter((n) => n.endsWith('.js') && !['index.js', 'cue.js', 'words.js'].includes(n)).sort()) {
    try { const m = await import(new URL(`${dir}/${f}`, DIR).href); for (const v of Object.values(m)) add(v, 0); } catch { /* (a module that wants the browser: its points are skipped) */ }
  }
  return out;
}

/** a cat walking straight at whatever `show` returns, sliding along what stops her; true when she comes within REACH of the goal */
function walk(/** @type {any} */ area, /** @type {any} */ ground, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ goal, /** @type {(cat: { x: number, z: number }, t: number) => { x: number, z: number }} */ show) {
  const cat = { x: from.x, z: from.z };
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => isWadeableAt(area, x, z) && ground.canStep(cat.x, cat.z, x, z);
  let best = Infinity, bestAt = 0;
  for (let t = 0; t < MAX_S; t += DT) {
    const dg = Math.hypot(goal.x - cat.x, goal.z - cat.z);
    if (dg <= REACH) return true;
    if (dg < best - 0.5) { best = dg; bestAt = t; } else if (t - bestAt > STUCK_S) return false;
    const a = show(cat, t), d = Math.hypot(a.x - cat.x, a.z - cat.z);
    if (d < 1e-6) return false;
    const s = Math.min(d, SPEED * DT), nx = cat.x + ((a.x - cat.x) / d) * s, nz = cat.z + ((a.z - cat.z) / d) * s;
    if (ok(nx, nz)) { cat.x = nx; cat.z = nz; } else if (ok(nx, cat.z)) cat.x = nx; else if (ok(cat.x, nz)) cat.z = nz;
  }
  return false;
}

/** @type {{ world: string, places: number, before: number, after: number, now: string[], lost: string[], noWay: number, noWayAt: string[], avgMs: number, sliceMs: number, lookMs: number, shoreMs: number, over: number }[]} */
const rows = [];

describe('the way round leads to every story place', () => {
  it('finds the place stories', () => { expect(worlds.length).toBeGreaterThan(30); });

  for (const w of worlds) {
    it(`${w}: following only the shown points gets her there, never worse than the straight line`, async () => {
      const pack = await /** @type {Record<string, () => Promise<any>>} */ (AREA_LOADERS)[w]();
      const area = pack.world.build(new THREE.Scene());
      if (!area?.bounds || !area.spawn) return;
      const ground = groundOf(area);
      const b = area.bounds;
      const places = (await placesOf(w)).filter((p) => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ && Math.hypot(p.x - area.spawn.x, p.z - area.spawn.z) > REACH).slice(0, MAX_PLACES);
      const r = createCueRoute({ area, ground });
      const row = { world: w, places: places.length, before: 0, after: 0, now: /** @type {string[]} */ ([]), lost: /** @type {string[]} */ ([]), noWay: 0, noWayAt: /** @type {string[]} */ ([]), avgMs: 0, sliceMs: 0, lookMs: 0, shoreMs: 0, over: 0 };
      // its cost, as in the game: a slice of building and a look each frame, from the arrival towards the first place (the build is counted in the average)
      if (places.length) {
        const goal = places[0];
        const s0 = performance.now(); shorePieces(area.waters); row.shoreMs = performance.now() - s0; // (built once a visit, world/water.js; the player's first wade builds it too)
        let total = 0, frames = 0, lookMs = 0, over = 0;
        for (let t = 0; frames < FRAMES; t += 1 / 60, frames++) {
          const t0 = performance.now(); r.work(SLICE_MS); const t1 = performance.now(); r.aim(0, area.spawn, goal, t); const t2 = performance.now();
          total += t2 - t0; lookMs = Math.max(lookMs, t2 - t1); if (t1 - t0 > 1 || t2 - t1 > 1) over++;
        }
        row.avgMs = total / frames; row.sliceMs = r.stats.longest; row.lookMs = lookMs; row.over = over;
      }
      for (const [i, g] of places.entries()) {
        r.reset(0);
        for (let n = 0; n < 4000 && !r.leadsTo(g); n++) { r.aim(0, area.spawn, g, 0); r.work(50); } // (made at once here, so the walk is the same every run)
        if (r.noWay(area.spawn)) { row.noWay++; row.noWayAt.push(`${i}(${g.x.toFixed(0)},${g.z.toFixed(0)})`); }
        const before = walk(area, ground, area.spawn, g, () => g);
        const after = walk(area, ground, area.spawn, g, (cat, t) => r.aim(0, cat, g, t));
        if (before) row.before++;
        if (after) row.after++;
        const name = `${i}(${g.x.toFixed(0)},${g.z.toFixed(0)})`;
        if (after && !before) row.now.push(name);
        if (before && !after) row.lost.push(name);
      }
      rows.push(row);
      expect(row.lost, `${w}: places the straight line reached and the way round does not`).toEqual([]);
      expect(row.noWay, `${w}: places with no way from the arrival (NO_WAY)`).toBe(NO_WAY[w] ?? 0);
    }, 240_000);
  }

  afterAll(() => {
    const lines = rows.map((r) => `${r.world.padEnd(20)} ${String(r.places).padStart(3)} places  before ${String(r.before).padStart(3)}  after ${String(r.after).padStart(3)}  ${r.avgMs.toFixed(3)} ms/frame  slice ${r.sliceMs.toFixed(2)} ms  look ${r.lookMs.toFixed(2)} ms (over 1 ms: ${r.over} of 1800)  shore once ${r.shoreMs.toFixed(0)} ms${r.now.length ? `  now: ${r.now.join(' ')}` : ''}${r.noWayAt.length ? `  no way: ${r.noWayAt.join(' ')}` : ''}`);
    const sum = rows.reduce((a, r) => ({ p: a.p + r.places, b: a.b + r.before, f: a.f + r.after }), { p: 0, b: 0, f: 0 });
    console.log(`the way round, all place stories:\n${lines.join('\n')}\nTOTAL ${sum.p} places: before ${sum.b}, after ${sum.f}`);
  });
});
