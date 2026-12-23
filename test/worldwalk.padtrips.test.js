// How quickly a player with only a controller gets to every open world on the world map (src/worldwalk/padpick.js), on both maps,
// from home: count the pushes and presses (Cross counts), sum the seconds, and set it against the same trips with the list.
// The rules (the owner's brief, 2026-12-23): every open world in at most 6 presses and 8 s; the middle trip at most 3 and 4 s; the map
// beats the list on the middle trip, and its slowest is no worse than the list's slowest plus 2 s. PADTRIPS=1 prints the ten slowest.
import { describe, it, expect, vi, afterAll } from 'vitest';

vi.hoisted(() => { globalThis.location = /** @type {any} */ ({ search: '' }); }); // (every world flag as on the site)

import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { MAP_SPOT } from '../src/tour/stops.js';
import { SCALE } from '../src/worldwalk/graph.js';
import { install, uninstall } from '../src/worldwalk/landscape/index.js';
import { setLandscape } from '../src/landscapeflag.js';
import { REGION_IDS, regionOf } from '../src/mapregions.js';
import { BALLOON, balloonAnchor, neighbours, pushTarget, ringOrder, ringStep } from '../src/worldwalk/padmap.js';
import { holdClock, holdPick, slideGap, AREA_AFTER, AREA_GAP, GROUP_GAP, groupsOf, groupStep, groupLanding, groupKey, SHUT } from '../src/worldwalk/padpick.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});
const fresh = () => ({ edition: 'canon', points: 0, walks: {}, area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } });

// A player's seconds: a look and a push; a press of Cross; a shoulder (its name is read); letting go of a held push.
const PUSH = 0.45, CROSS = 0.4, SHOULDER = 0.5, LET_GO = 0.2;
const WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([x, y]) => ({ x: x / Math.hypot(x, y), y: y / Math.hypot(x, y) }));

/** Cheapest trips (seconds first) over a graph of lit places, from `start`; each move is [to, pushes, seconds]. Then Cross. */
function trips(/** @type {string} */ start, /** @type {(id: string) => [string, number, number][]} */ moves, /** @type {string[]} */ goals) {
  const best = new Map([[start, { s: 0, n: 0 }]]), done = new Set();
  for (;;) {
    let here = null;
    for (const [id, c] of best) if (!done.has(id) && (!here || c.s < /** @type {{ s: number }} */ (best.get(here)).s)) here = id;
    if (!here) break;
    done.add(here);
    const c = /** @type {{ s: number, n: number }} */ (best.get(here));
    for (const [to, n, s] of moves(here)) { const o = best.get(to); if (!o || c.s + s < o.s - 1e-9) best.set(to, { s: c.s + s, n: c.n + n }); }
  }
  return goals.map((id) => { const c = best.get(id); return { id, n: c ? c.n + 1 : Infinity, s: c ? c.s + CROSS : Infinity }; });
}

/** The new pad: a push lights the place that way (held: it slides on), L1 / R1 jump a neighbourhood (held: on round), Cross goes in. */
function padMoves(/** @type {ReturnType<typeof walkMapModel>} */ m, /** @type {{ x: number, z: number }} */ spot, /** @type {boolean} */ landscape) {
  const spots = [...m.stops.map((s) => ({ id: s.id, x: s.x, y: s.z, far: s.open ? 1 : SHUT })), { id: BALLOON, x: spot.x, y: spot.z }];
  const pos = new Map(spots.map((s) => [s.id, s]));
  const groups = groupsOf(m, landscape);
  const grp = new Map(m.stops.map((s) => [s.id, groupKey(s, landscape)]));
  const groupOf = (/** @type {string} */ id) => grp.get(id) ?? id;
  const where = (/** @type {string} */ id) => { const s = pos.get(id); return s ? { x: s.x, z: s.y } : null; };
  return (/** @type {string} */ here) => {
    /** @type {[string, number, number][]} */
    const out = [];
    for (const dir of WAYS) {
      let at = here, s = PUSH;
      for (let k = 0; k < 40; k++) {
        const next = holdPick(spots, /** @type {{ x: number, y: number }} */ (pos.get(at)), dir, at, /** @type {{ x: number, y: number }} */ (pos.get(here)), k >= AREA_AFTER ? 'area' : 'hop', groupOf); // (held: kept to the line from where it began; after three hops, area to area)
        if (!next || next === here) break;
        at = next;
        out.push([at, 1, k ? s + LET_GO : s]);
        s += k + 1 >= AREA_AFTER ? AREA_GAP : slideGap(k); // (holdClock's gaps)
      }
    }
    for (const step of [1, -1]) {
      let at = here === BALLOON ? null : here, s = SHOULDER;
      for (let k = 0; k < groups.length; k++) {
        const g = groupStep(groups, at, step);
        const to = g && groupLanding(g, where);
        if (!to) break;
        at = to;
        out.push([to, 1, k ? s + LET_GO : s]);
        s += GROUP_GAP;
      }
    }
    return out;
  };
}

/** The pad before (map-controller-opus): a push walks to the next place along a road, L1 / R1 to the next open place round; Cross opens the card, Cross again goes. */
function oldMoves(/** @type {ReturnType<typeof walkMapModel>} */ m, /** @type {{ x: number, z: number }} */ spot) {
  const anchor = balloonAnchor(m, spot);
  const at = (/** @type {string} */ id) => { if (id === BALLOON) return { x: spot.x, y: spot.z }; const s = m.stops.find((t) => t.id === id); return s ? { x: s.x, y: s.z } : null; };
  const ring = ringOrder(m);
  return (/** @type {string} */ here) => {
    /** @type {[string, number, number][]} */
    const out = [];
    const list = neighbours(m, here, anchor);
    for (const dir of WAYS) { const to = pushTarget(list, /** @type {{ x: number, y: number }} */ (at(here)), dir, at); if (to) out.push([to, 1, PUSH]); }
    for (const step of [1, -1]) { const to = ringStep(ring, here === BALLOON ? anchor : here, step); if (to) out.push([to, 1, SHOULDER]); }
    return out;
  };
}

/** The list (Square): its rows top to bottom, the focus on the first; a tap a row, or held (index.js's repeat: 0.32 s, the first 1.6 times that). */
function listTrips(/** @type {string[]} */ rows, /** @type {string[]} */ goals) {
  return goals.map((id) => {
    const r = rows.indexOf(id);
    if (r < 0) return { id, n: Infinity, s: Infinity };
    const walk = r === 0 ? { n: 0, s: 0 } : r <= 2 ? { n: r, s: r * PUSH } : { n: 1, s: PUSH + 0.32 * 1.6 + (r - 2) * 0.32 + LET_GO };
    return { id, n: 1 + walk.n + 1, s: SHOULDER + walk.s + CROSS };
  });
}

const median = (/** @type {number[]} */ v) => { const a = [...v].sort((x, y) => x - y); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
const fmt = (/** @type {{ id: string, n: number, s: number }[]} */ t) => [...t].sort((a, b) => b.s - a.s).slice(0, 10).map((x) => `${x.id} ${x.n}/${x.s.toFixed(1)}s`).join(', ');

const MAPS = /** @type {const} */ ([
  ['today', false, () => {}, () => ({ x: MAP_SPOT.x * SCALE, z: MAP_SPOT.y * SCALE })],
  ['landscape', true, () => { setLandscape(true); install(); }, () => ({ x: 430, z: 95 })],
]);
afterAll(() => { uninstall(); setLandscape(null); });

for (const [name, landscape, setup, spotOf] of MAPS) {
  describe(`the ${name} map: every open world in a few pushes with a controller`, () => {
    for (const [saveName, save] of /** @type {const} */ ([['a fresh save', fresh], ['an all-open save', full]])) {
      it(`${saveName}: from home, every open world in at most 6 presses and 8 s, the middle one in 3 and 4 s, quicker than the list`, () => {
        setup();
        const m = walkMapModel(save(), CATALOG);
        const spot = spotOf();
        const open = m.stops.filter((s) => s.open && s.id !== 'neighborhood').map((s) => s.id);
        const pad = trips('neighborhood', padMoves(m, spot, landscape), open);
        const before = trips('neighborhood', oldMoves(m, spot), open).map((t) => ({ ...t, n: t.n + 1, s: t.s + CROSS })); // (the card's Go: one Cross more)
        const rows = landscape ? [...REGION_IDS, 'other'].flatMap((r) => m.stops.filter((s) => (regionOf(s.id) ?? 'other') === r).map((s) => s.id)) : m.stops.map((s) => s.id);
        const list = listTrips(rows, open);
        const sum = (/** @type {typeof pad} */ t) => `median ${median(t.map((x) => x.n))} presses ${median(t.map((x) => x.s)).toFixed(1)} s, worst ${Math.max(...t.map((x) => x.n))} presses ${Math.max(...t.map((x) => x.s)).toFixed(1)} s`;
        if (process.env.PADTRIPS) console.log(`${name}, ${saveName}, ${open.length} worlds\n  pad now: ${sum(pad)}\n    slowest: ${fmt(pad)}\n  pad before: ${sum(before)}\n    slowest: ${fmt(before)}\n  list: ${sum(list)}\n    slowest: ${fmt(list)}`);
        if (!open.length) return;
        for (const t of pad) { expect(t.n, `${t.id}: presses`).toBeLessThanOrEqual(6); expect(t.s, `${t.id}: seconds`).toBeLessThanOrEqual(8); }
        expect(median(pad.map((t) => t.n)), 'the middle trip: presses').toBeLessThanOrEqual(3);
        expect(median(pad.map((t) => t.s)), 'the middle trip: seconds').toBeLessThanOrEqual(4);
        expect(median(pad.map((t) => t.s)), 'the map beats the list on the middle trip').toBeLessThan(median(list.map((t) => t.s)));
        expect(Math.max(...pad.map((t) => t.s)), 'the slowest is no worse than the list\'s plus 2 s').toBeLessThanOrEqual(Math.max(...list.map((t) => t.s)) + 2);
      });
    }
  });
}

// The naive player (the owner's brief, 2026-12-23): only the stick, held straight at the place she wants, seen 0.3 s late (a child's
// reaction), let go when she sees it lit. From home to every place on an all-open save: middle 2.5 s, worst 4 s, never stuck.
const REACT = 0.3, DT = 1 / 60;
function naive(/** @type {ReturnType<typeof walkMapModel>} */ m, /** @type {boolean} */ landscape, /** @type {string} */ target) {
  const spots = m.stops.map((s) => ({ id: s.id, x: s.x, y: s.z, far: s.open ? 1 : SHUT }));
  const pos = new Map(spots.map((s) => [s.id, s]));
  const grp = new Map(m.stops.map((s) => [s.id, groupKey(s, landscape)]));
  const groupOf = (/** @type {string} */ id) => grp.get(id) ?? id;
  const clock = holdClock(), seen = /** @type {string[]} */ ([]), late = Math.round(REACT / DT);
  let lit = 'neighborhood', rail = lit;
  for (let t = 0; t < 12; t += DT) {
    seen.push(lit);
    const eye = seen[Math.max(0, seen.length - 1 - late)];
    if (eye === target) { if (lit === target) return t; clock.tick(null, DT); continue; }
    const a = /** @type {{ x: number, y: number }} */ (pos.get(lit)), b = /** @type {{ x: number, y: number }} */ (pos.get(target)), e = /** @type {{ x: number, y: number }} */ (pos.get(eye));
    const n = Math.hypot(b.x - e.x, b.y - e.y), dir = { x: (b.x - e.x) / n, y: (b.y - e.y) / n };
    const kind = clock.tick(dir, DT);
    if (clock.fresh) rail = lit;
    const next = kind ? holdPick(spots, a, dir, lit, /** @type {{ x: number, y: number }} */ (pos.get(rail)), kind, groupOf) : null;
    if (next) lit = next;
  }
  return Infinity;
}
for (const [name, landscape, setup] of MAPS) {
  it(`the ${name} map, the stick alone held at the place: every place from home, middle 2.5 s, worst 4 s`, () => {
    setup();
    const m = walkMapModel(full(), CATALOG);
    const times = m.stops.filter((s) => s.id !== 'neighborhood').map((s) => ({ id: s.id, t: naive(m, landscape, s.id) }));
    if (process.env.PADTRIPS) console.log(`${name}, naive: median ${median(times.map((x) => x.t)).toFixed(2)} s, slowest ${[...times].sort((a, b) => b.t - a.t).slice(0, 6).map((x) => `${x.id} ${x.t.toFixed(1)}s`).join(', ')}`);
    for (const x of times) expect(x.t, `${x.id}: seconds`).toBeLessThanOrEqual(4);
    expect(median(times.map((x) => x.t)), 'the middle place: seconds').toBeLessThanOrEqual(2.5);
  });
}
