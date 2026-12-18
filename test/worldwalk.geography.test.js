// One geography: the walk-around map (src/worldwalk/) draws the paper map's own coast, river, lake, island, pond, bridge and
// clan camps. The paper map's side is read from its drawn SVG (ui/territorymap.js), not from the data both read, so a change in
// how either one draws them shows here.
import { describe, it, expect, afterAll } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { worldMapModel } from '../src/worldmap.js';
import { renderWorldMapHtml } from '../src/ui/territorymap.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { groundH, lineDist, LAKE_Y, SEA_Y } from '../src/worldwalk/terrain.js';
import { COAST, RIVER, LAKE_LINE, ISLAND_LINE, POND, BRIDGE, CAMP_R, polyDist, riverDist, lakeDist, dryLand } from '../src/worldwalk/geography.js';
import { placeScenery } from '../src/worldwalk/scenery.js';
import { PLAZA_R } from '../src/worldwalk/graph.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';

setTele(true); setTreehouse(true); setJungle(true);
afterAll(() => { setTele(null); setTreehouse(null); setJungle(null); });
const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'clan', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, clanPick: { mine: 'river', partner: 'moor' },
});
const m = walkMapModel(full(), CATALOG);
const svg = renderWorldMapHtml(worldMapModel(full(), CATALOG));

/** The path of the paper map with this class, as points in scene units. */
function drawn(cls) {
  const d = new RegExp(`<path class="${cls}" d="([^"]+)"`).exec(svg)?.[1];
  expect(d, cls).toBeTruthy();
  const out = [];
  let at = [0, 0];
  for (const [, op, args] of String(d).matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = args.trim() ? args.trim().split(/\s+/).map(Number) : [];
    if (op === 'Z') { out.push(out[0]); continue; }
    const pts = Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i] / 10, n[2 * i + 1] / 10]);
    if (op === 'M' || op === 'L') { for (const p of pts) { out.push(p); at = p; } continue; }
    for (let k = 1; k <= 16; k++) {
      let c = [at, ...pts];
      while (c.length > 1) c = c.slice(1).map((p, i) => [c[i][0] + (p[0] - c[i][0]) * (k / 16), c[i][1] + (p[1] - c[i][1]) * (k / 16)]);
      out.push(c[0]);
    }
    at = pts[pts.length - 1];
  }
  return out;
}
/** Every point of each line is within `tol` of the other line. */
function agree(a, b, tol, what) {
  for (const [x, z] of a) expect(lineDist(b, x, z), `${what} at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(tol);
  for (const [x, z] of b) expect(lineDist(a, x, z), `${what} (paper) at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(tol);
}

describe('one geography with the paper map', () => {
  it('her lake, the Still Island, the pond and the bridge are where the paper map draws them', () => {
    agree([...LAKE_LINE, LAKE_LINE[0]], drawn('tm-lake'), 0.4, 'lake');
    agree([...ISLAND_LINE, ISLAND_LINE[0]], drawn('tm-island'), 0.4, 'island');
    const [, cx, cy, r] = /class="tm-pond" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(svg) ?? [];
    [cx, cy, r].forEach((v, i) => expect([POND.x, POND.z, POND.r][i]).toBeCloseTo(Number(v) / 10, 9));
    const [, x1, y1, x2, y2] = /class="tm-bridge" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/.exec(svg) ?? [];
    [x1, y1, x2, y2].forEach((v, i) => expect(BRIDGE.flat()[i]).toBeCloseTo(Number(v) / 10, 9));
  });
  it('her river is the paper map\'s, bent only where it would run under a plaza (by 2 units at most)', () => {
    const paper = drawn('tm-river');
    agree(RIVER, paper, 2.3, 'river');
    const places = m.stops.filter((s) => !s.afar);
    for (const [x, z] of RIVER) for (const s of places) expect(Math.hypot(x - s.x, z - s.z), s.id).toBeGreaterThan(PLAZA_R + 1);
    for (const [x, z] of paper) if (places.every((s) => Math.hypot(x - s.x, z - s.z) > 9)) expect(lineDist(RIVER, x, z)).toBeLessThan(0.5);
  });
  it('the east coast and the south shore are the paper map\'s, and the drawn waterline stays with them', () => {
    const sea = drawn('tm-sea').filter(([x, z]) => x > 12 && x < 186 && z > 3 && z < 93); // (the sea path also runs far off the paper)
    expect(sea.length).toBeGreaterThan(40);
    for (const [x, z] of sea) expect(Math.abs(polyDist(COAST, x, z)), `${x},${z}`).toBeLessThan(0.5);
    // land 5 units inside the line, water 5 units out (the coves wobble by about 3), away from the roads that hold land up
    let dry = 0, wet = 0;
    for (let i = 4; i < sea.length - 4; i += 3) {
      const [ax, az] = sea[i - 1], [bx, bz] = sea[i + 1], n = Math.hypot(bx - ax, bz - az) || 1;
      let nx = (-(bz - az)) / n, nz = (bx - ax) / n;
      if (polyDist(COAST, sea[i][0] + nx, sea[i][1] + nz) < 0) { nx = -nx; nz = -nz; }
      const p = (k) => [sea[i][0] + nx * k, sea[i][1] + nz * k];
      if (polyDist(COAST, ...p(5)) < 4) continue; // (a corner)
      expect(groundH(...p(5)), `land by ${sea[i]}`).toBeGreaterThan(SEA_Y);
      dry++;
      if (polyDist(COAST, ...p(-5)) > -4 || m.links.some((l) => lineDist(l.pts, ...p(-5)) < 8)) continue;
      expect(groundH(...p(-5)), `sea by ${sea[i]}`).toBeLessThan(SEA_Y);
      wet++;
    }
    expect(dry).toBeGreaterThan(10);
    expect(wet).toBeGreaterThan(8);
  });
  it('the lake lies on a flat floor: no land pokes through it, and no road crosses it', () => {
    let n = 0;
    for (let x = 39; x < 54; x += 0.7) for (let z = 20; z < 44; z += 0.7) {
      if (lakeDist(x, z) < 0) continue;
      expect(groundH(x, z), `${x},${z}`).toBeLessThan(LAKE_Y + 0.05);
      expect(groundH(x, z), `${x},${z}`).toBeGreaterThan(LAKE_Y - 0.3); // (the Rooftops' terrace at the east shore sits a hair under)
      n++;
    }
    expect(n).toBeGreaterThan(200);
    for (const l of m.links) for (const [x, z] of l.pts) expect(lakeDist(x, z), `${l.a}-${l.b}`).toBeLessThan(0);
  });
  it('nothing grows in the lake, the pond or the river, or on a camp', () => {
    for (const t of placeScenery(m)) {
      if (t.kind !== 'fence' && t.kind !== 'field') expect(dryLand(t.x, t.z, t.r), `${t.kind} at ${t.x},${t.z}`).toBe(true);
      else expect(lakeDist(t.x, t.z), t.kind).toBeLessThan(0);
      for (const c of m.camps) expect(Math.hypot(t.x - c.x, t.z - c.z), `${t.kind} on ${c.id}'s camp`).toBeGreaterThan(CAMP_R);
    }
  });
});

describe('the clans\' camps', () => {
  it('stand one for each camp on the paper map, in its clan\'s colour, with the same one mine and the same ally', () => {
    const paper = worldMapModel(full(), CATALOG).regions.filter((r) => r.camp);
    expect(paper.length).toBe(5);
    expect(m.camps.map((c) => [c.id, c.color, c.mine, c.ally]).sort()).toEqual(paper.map((r) => [r.id, r.camp.color, r.camp.mine, r.camp.ally]).sort());
  });
  it('stand by their own place and never where they could hide the cat or a gate: off the plazas, the roads and the water', () => {
    for (const c of m.camps) {
      const home = m.stops.find((s) => s.regionId === c.id);
      expect(Math.hypot(c.x - home.x, c.z - home.z), c.id).toBeLessThan(20);
      for (const s of m.stops.filter((k) => !k.afar)) expect(Math.hypot(c.x - s.x, c.z - s.z), `${c.id} by ${s.id}`).toBeGreaterThan(PLAZA_R + 2 + CAMP_R);
      for (const l of m.links) expect(lineDist(l.pts, c.x, c.z), `${c.id} by ${l.a}-${l.b}`).toBeGreaterThan(3.4 + CAMP_R);
      expect(riverDist(c.x, c.z), c.id).toBeGreaterThan(1.6 + CAMP_R);
      expect(dryLand(c.x, c.z, CAMP_R), c.id).toBe(true);
      expect(groundH(c.x, c.z), c.id).toBeGreaterThan(SEA_Y + 0.5);
    }
  });
  it('a Legacy-style map with no camps draws none', () => {
    expect(walkMapModel({ ...full(), edition: 'canon' }, CATALOG).camps.length).toBe(worldMapModel({ ...full(), edition: 'canon' }, CATALOG).regions.filter((r) => r.camp).length);
  });
});
