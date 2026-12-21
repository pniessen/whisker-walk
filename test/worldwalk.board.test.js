// The world map's board-game style (?mapstyle=board; src/worldwalk/board*.js, declutter.js): it stays inside its triangle
// budget for the iPad 7, its spaces and tokens keep off the plazas and roads, the cat hops space to space (and slides under
// reduced motion), the dice roll to a face that shows, crowded names give way by importance, and the style is a choice
// remembered per device with today's look the default.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { PLAZA_R } from '../src/worldwalk/graph.js';
import { buildTerrain, createWorldScene, Soup } from '../src/worldwalk/scene.js';
import { drawLandmark } from '../src/worldwalk/places.js';
import { buildBoard, spaceDistances, drawPawnBase, freeAngle, segDist, SPACE_STEP, SPACE_TOP } from '../src/worldwalk/board.js';
import { hopHeight, createHopper, HOP_H } from '../src/worldwalk/boardhop.js';
import { createDice, dieSoup, topFace } from '../src/worldwalk/boarddice.js';
import { declutter, declutterBoxes, nudgeIn, labelRank } from '../src/worldwalk/declutter.js';
import { turnFits, turnModel, turnPoint, unturnPoint } from '../src/worldwalk/boardturn.js';
import { createBoardStyle, boardScene } from '../src/worldwalk/boardstyle.js';
import { createSettings } from '../src/settings.js';
import { memoryStorage } from '../src/safestorage.js';
import { walkMapStyle } from '../src/ui/walkmaphook.js';
import { SCALE } from '../src/worldwalk/graph.js';
import { landAt } from '../src/maplands.js';
import { readSource } from './helpers/readsrc.js';
import { globSync } from 'node:fs';

const ids = Object.keys(CATALOG.areas);
const WALKED = Object.fromEntries([...ids, 'den'].map((id) => [id, 9]));
const full = () => ({ edition: 'canon', points: 5000, walks: WALKED, area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' } });
const fresh = () => ({ edition: 'canon', points: 0, area: 'neighborhood', walks: { neighborhood: 0 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } });
const tris = (soup) => soup.p.length / 9;
const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });

// The iPad 7 budget (the owner's ask, 2026-12-07): about twice today's map. Everything the board style draws: the board, the
// cat's base and the two dice. A change that needs more triangles moves this number on purpose, with the reason.
// 2026-12-08: 11000 -> 14500. The detail pass (#365) doubled today's map to about 31,000 triangles and gave every landmark more
// parts; the board draws the same landmarks on its tokens (~3,300 more). The board is still under half of today's count.
const BOARD_TRIANGLES = 14500;

describe('the board style\'s budget', () => {
  it(`draws at most ${BOARD_TRIANGLES} triangles for the whole map, well under today's`, () => {
    for (const save of [full(), fresh()]) {
      const m = walkMapModel(save, CATALOG);
      const pawn = new Soup(); drawPawnBase(pawn);
      const total = tris(buildBoard(m).soup) + tris(pawn) + 2 * tris(dieSoup());
      const today = buildTerrain(m, null, null, drawLandmark).attributes.position.count / 3;
      expect(total).toBeLessThanOrEqual(BOARD_TRIANGLES);
      expect(total / today).toBeLessThan(2.25);
    }
  });
  it('is the same board every time (its trees and waves are seeded)', () => {
    const a = buildBoard(walkMapModel(full(), CATALOG)).soup.p, b = buildBoard(walkMapModel(full(), CATALOG)).soup.p;
    expect(a.length).toBe(b.length);
    expect(a.slice(0, 900)).toEqual(b.slice(0, 900));
  });
});

describe('the board\'s spaces and tokens', () => {
  const m = walkMapModel(full(), CATALOG);
  const b = buildBoard(m);
  // M4: board draws only the current land's places and roads, so filter expectations accordingly.
  const selected = m.stops.find((s) => s.selected);
  const currentLand = selected ? landAt(selected.x / SCALE, selected.z / SCALE) : 'homeLand';
  const landStops = m.stops.filter((s) => landAt(s.x / SCALE, s.z / SCALE) === currentLand);
  const landLinks = m.links.filter((l) => {
    const aLand = m.stops.find((s) => s.id === l.a);
    const bLand = m.stops.find((s) => s.id === l.b);
    return aLand && bLand && landAt(aLand.x, aLand.z) === currentLand && landAt(bLand.x, bLand.z) === currentLand;
  });
  it('spaces a road evenly, clear of the plazas at both ends', () => {
    for (const len of [8, 14, 20, 37.5, 90]) {
      const ds = spaceDistances(len);
      for (const d of ds) { expect(d).toBeGreaterThanOrEqual(PLAZA_R + 1.2 - 1e-9); expect(d).toBeLessThanOrEqual(len - PLAZA_R - 1.2 + 1e-9); }
      for (let i = 1; i < ds.length; i++) expect(ds[i] - ds[i - 1]).toBeLessThan(SPACE_STEP * 1.5);
    }
    expect(spaceDistances(PLAZA_R * 2)).toEqual([]);
  });
  it('lands her on every road: from one place, space by space, to the other, never on a third place\'s plaza', () => {
    expect(b.hops.length).toBe(landLinks.length);
    for (const h of b.hops) {
      expect(h.ds[0]).toBe(0);
      expect(h.ds[h.ds.length - 1]).toBeCloseTo(h.cum[h.cum.length - 1], 6);
      for (let i = 1; i < h.ds.length; i++) expect(h.ds[i]).toBeGreaterThan(h.ds[i - 1]);
    }
  });
  it('stands each place\'s token beside its plaza, off its roads', () => {
    for (const s of landStops) {
      const t = b.tokens.get(s.id);
      expect(t).toBeDefined();
      expect(Math.hypot(t.x - s.x, t.z - s.z)).toBeGreaterThan(PLAZA_R + 2);
      const own = landLinks.filter((l) => l.a === s.id || l.b === s.id);
      const near = Math.min(...own.flatMap((l) => l.pts.slice(1).map((p, i) => segDist(l.pts[i], p, t.x, t.z))));
      expect(near).toBeGreaterThan(2.5);
    }
  });
  it('turns a token away from the roads, toward the back when it can', () => {
    const s = { id: 'x', x: 0, z: 0 };
    const road = (dx, dz) => ({ a: 'x', b: 'y', kind: 'road', pts: [[0, 0], [dx, dz]] });
    expect(Math.cos(freeAngle(s, []))).toBeLessThan(-0.9); // nothing in the way: behind (north)
    const a = freeAngle(s, [road(0, -10)]); // a road north: the token goes elsewhere
    expect(Math.cos(a)).toBeGreaterThan(-0.5);
  });
});

describe('the hop', () => {
  const road = { pts: [[0, 0], [12, 0]], cum: [0, 12], ds: [0, 4, 8, 12] };
  it('is nothing on a space and highest halfway between two', () => {
    for (const x of [0, 4, 8, 12]) expect(hopHeight([road], x, 0)).toBeCloseTo(0, 6);
    for (const x of [2, 6, 10]) expect(hopHeight([road], x, 0)).toBeCloseTo(HOP_H, 6);
    expect(hopHeight([road], 1, 0)).toBeCloseTo(HOP_H * 0.75, 6);
    expect(hopHeight([road], 6, 20)).toBe(0); // far from any road
  });
  it('hops while she walks, settles when she stops between two spaces, and slides under reduced motion', () => {
    for (const reduced of [false, true]) {
      const h = createHopper({ reduced });
      h.setRoads([road]);
      let top = 0;
      for (let x = 0; x <= 6; x += 0.1) { top = Math.max(top, h.lift(x, 0)); h.step(1 / 60); }
      if (reduced) expect(top).toBe(0); else expect(top).toBeGreaterThan(HOP_H * 0.9);
      for (let i = 0; i < 60; i++) h.step(1 / 60); // stopped at x = 6, halfway
      expect(h.lift(6, 0)).toBeCloseTo(0, 6);
    }
  });
  it('hops in the scene while she walks a road and the camera glides after her (review 2026-12-09)', () => {
    const style = createBoardStyle();
    /** @type {import('three').Object3D | null} */ let rig = null;
    const setup = style.setup?.bind(style);
    style.setup = (o) => { rig = o.rig; setup?.(o); };
    const sc = createWorldScene({ landmarks: drawLandmark, style, createRenderer: () => /** @type {any} */ (fake()) });
    sc.resize(1280, 720);
    const model = walkMapModel(full(), CATALOG);
    sc.setModel(model);
    const road = buildBoard(model).hops[0];
    const [ax, az] = road.pts[0], [bx, bz] = road.pts[road.pts.length - 1];
    let top = 0, glided = 0;
    for (let i = 0; i <= 240; i++) { // four seconds along the road, the camera following each step as the walk does
      const t = i / 240, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      sc.follow(x, z, 0);
      sc.putCat(x, z, 0, 0);
      if (sc.step(1 / 60)) glided++;
      top = Math.max(top, (rig?.position.y ?? 0) - SPACE_TOP);
    }
    expect(glided).toBeGreaterThan(200); // the camera moved almost every frame
    expect(top).toBeGreaterThan(HOP_H * 0.5);
    sc.dispose();
  });
  it('lifts the cat onto the spaces and her base in the scene', () => {
    const style = createBoardStyle();
    const sc = createWorldScene({ landmarks: drawLandmark, style, createRenderer: () => /** @type {any} */ (fake()) });
    sc.setModel(walkMapModel(full(), CATALOG));
    expect(style.catLift).toBeGreaterThan(0);
    const s = sc.style;
    expect(s?.catY?.(92, 47, 0)).toBeGreaterThanOrEqual(SPACE_TOP);
    sc.dispose();
  });
});

describe('the dice', () => {
  it('a roll ends with the number it rolled on top of each die', () => {
    let k = 0;
    const seq = [0, 0.2, 0.4, 0.6, 0.8, 0.95];
    const dice = createDice({ random: () => seq[k++ % seq.length] });
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      const [a, b] = dice.roll();
      while (dice.step(0.05));
      for (const [die, v] of [[dice.dice[0], a], [dice.dice[1], b]]) {
        const p = dice.pose(die);
        expect(topFace(p.rx, p.rz)).toBe(v);
        seen.add(v);
      }
    }
    expect(seen.size).toBeGreaterThan(3);
  });
  it('a roll tumbles for about a second; under reduced motion the new faces just show', () => {
    const d = createDice();
    d.place({ x1: 200, z0: -10 });
    d.roll();
    expect(d.rolling).toBe(true);
    let t = 0;
    let high = 0;
    while (d.step(1 / 30) && t < 3) { t += 1 / 30; high = Math.max(high, d.pose(d.dice[0]).y); }
    expect(t).toBeGreaterThan(0.6);
    expect(t).toBeLessThan(1.2);
    expect(high).toBeGreaterThan(d.pose(d.dice[0]).y + 3); // it was thrown up
    const r = createDice({ reduced: true });
    r.roll();
    expect(r.rolling).toBe(false);
  });
  it('a tap on a die in the scene rolls both and plays the sound; a tap elsewhere does not', () => {
    const sound = vi.fn();
    const sc = boardScene(sound)({ createRenderer: () => /** @type {any} */ (fake()) });
    sc.resize(1280, 720);
    sc.setModel(walkMapModel(full(), CATALOG));
    sc.setOverview(true);
    for (let i = 0; i < 200; i++) sc.step(1 / 30);
    const style = /** @type {ReturnType<typeof createBoardStyle>} */ (/** @type {unknown} */ (sc.style));
    const die = style.dice.pose(style.dice.dice[0]);
    const p = sc.project(die.x, die.z, die.y);
    expect(p).not.toBeNull();
    expect(sc.tap(p.x, p.y)).toBe('dice');
    expect(style.rolls).toBe(1);
    expect(sound).toHaveBeenCalledWith('dice');
    expect(sc.tap(5, 700)).toBeNull(); // the table's near edge: nothing
    sc.dispose();
  });
});

describe('the board in the scene', () => {
  it('frames the whole board in the overview, and puts each name at its token\'s foot', () => {
    const m = walkMapModel(full(), CATALOG);
    for (const [w, h] of [[1280, 720], [390, 640]]) {
      const sc = boardScene()({ createRenderer: () => /** @type {any} */ (fake()) });
      sc.resize(w, h);
      sc.setModel(m);
      sc.setOverview(true);
      for (let i = 0; i < 300; i++) sc.step(1 / 30);
      // M4: board draws only the current land's places, so check only those
      const selected = m.stops.find((s) => s.selected);
      const currentLand = selected ? landAt(selected.x / SCALE, selected.z / SCALE) : 'homeLand';
      const landStops = m.stops.filter((s) => landAt(s.x / SCALE, s.z / SCALE) === currentLand);
      for (const s of landStops) {
        const a = sc.anchor(s);
        expect(a).not.toBeNull();
        const p = sc.project(a.x, a.z, a.h);
        expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(w);
        expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(h);
      }
      sc.dispose();
    }
  });
  it('today\'s look has no style: no anchors, no taps', () => {
    const sc = createWorldScene({ landmarks: drawLandmark, createRenderer: () => /** @type {any} */ (fake()) });
    sc.setModel(walkMapModel(full(), CATALOG));
    expect(sc.style).toBeNull();
    expect(sc.anchor({ id: 'park' })).toBeNull();
    expect(sc.tap(10, 10)).toBeNull();
    sc.dispose();
  });
});

describe('crowded names', () => {
  it('the more important name keeps its place; names apart all show', () => {
    const at = (id, x, rank) => ({ id, x, y: 100, w: 80, h: 20, rank });
    expect(declutter([at('a', 100, 1), at('b', 300, 1)]).size).toBe(0);
    expect([...declutter([at('shut', 100, 1), at('here', 140, 4)])]).toEqual(['shut']);
    expect([...declutter([at('open', 100, 2), at('next', 150, 3), at('far', 400, 1)])]).toEqual(['open']);
  });
  it('ranks where she is, then where to go next, then open places, then shut ones', () => {
    expect(labelRank({ selected: true, open: true })).toBe(4);
    expect(labelRank({ next: true })).toBe(3);
    expect(labelRank({ open: true })).toBe(2);
    expect(labelRank({ open: false })).toBe(1);
  });
});

describe('its own lazy chunk', () => {
  it('only the map\'s door fetches it, with import(), so today\'s map does not carry it', () => {
    const board = /from\s*'\.\/(board|boardstyle|boardhop|boarddice|boardturn|declutter)\.js'/;
    const outside = globSync('src/worldwalk/*.js').map((f) => f.split('\\').join('/')).filter((f) => !/\/(board|boardstyle|boardhop|boarddice|boardturn|declutter)\.js$/.test(f));
    for (const f of outside) expect(readSource(f), f).not.toMatch(board);
    expect(readSource('src/worldwalk/index.js')).toMatch(/import\('\.\/boardstyle\.js'\)/);
  });
});

describe('choosing the style', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('is today\'s look by default, and junk in the store gives today\'s look', () => {
    expect(createSettings(memoryStorage()).get('mapStyle')).toBe('diorama');
    const s = memoryStorage({ 'whisker-walk-settings': JSON.stringify({ mapStyle: 'neon' }) });
    expect(createSettings(s).get('mapStyle')).toBe('diorama');
    const settings = createSettings(memoryStorage());
    settings.set('mapStyle', 'neon');
    expect(settings.get('mapStyle')).toBe('diorama');
  });
  it('?mapstyle=board turns it on and it is remembered on this device; ?mapstyle=diorama turns it back', () => {
    const store = memoryStorage();
    const settings = createSettings(store);
    expect(walkMapStyle('', settings)).toBe('diorama');
    expect(walkMapStyle('?map=new&mapstyle=board', settings)).toBe('board');
    expect(walkMapStyle('', createSettings(store))).toBe('board'); // a later page load
    expect(walkMapStyle('?mapstyle=diorama', settings)).toBe('diorama');
    expect(walkMapStyle('?mapstyle=sparkly', settings)).toBe('diorama');
  });
});

describe('a screen taller than wide', () => {
  const upright = (w, h, save = full()) => {
    const sc = boardScene()({ createRenderer: () => /** @type {any} */ (fake()) });
    const m = walkMapModel(save, CATALOG);
    sc.setModel(m);
    sc.resize(w, h);
    sc.setOverview(true);
    for (let i = 0; i < 300; i++) sc.step(1 / 30);
    return { sc, m, style: /** @type {ReturnType<typeof createBoardStyle>} */ (/** @type {unknown} */ (sc.style)) };
  };
  const spread = (sc, stops, k) => { const v = stops.map((s) => sc.project(s.x, s.z, s.h)[k]); return Math.max(...v) - Math.min(...v); };

  it('turns the board a quarter, east end up, and only there', () => {
    const board = { x0: 0, x1: 192, z0: -8, z1: 104 };
    for (const [w, h] of [[374, 740], [320, 460], [750, 900]]) expect(turnFits(w, h, board)).toBe(true);
    for (const [w, h] of [[1920, 1080], [1164, 740], [828, 300], [700, 700]]) expect(turnFits(w, h, board)).toBe(false);
    const [x, z] = turnPoint(150, 40);
    expect(unturnPoint(x, z)).toEqual([150, 40]);
    expect(z).toBeLessThan(turnPoint(30, 40)[1]);
  });
  it('shows the places spread down the screen, filling its width, and comes back when the screen turns to its side', () => {
    const { sc, m, style } = upright(374, 740);
    expect(style.turned).toBe(true);
    // M4: board draws only the current land's places
    const selected = m.stops.find((s) => s.selected);
    const currentLand = selected ? landAt(selected.x / SCALE, selected.z / SCALE) : 'homeLand';
    const landStops = m.stops.filter((s) => landAt(s.x / SCALE, s.z / SCALE) === currentLand);
    expect(spread(sc, landStops, 'y')).toBeGreaterThan(spread(sc, landStops, 'x'));
    const b = style.bounds(); // the board's near edge reaches across the screen
    const [left, right] = [b.x0, b.x1].map((x) => { const [mx, mz] = unturnPoint(x, b.z1); return sc.project(mx, mz, -0.6).x; });
    expect(right - left).toBeGreaterThan(374 * 0.9);
    for (const s of landStops) {
      const a = sc.anchor(s), p = sc.project(a.x, a.z, a.h);
      expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(374);
      expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(740);
    }
    const die = style.dice.pose(style.dice.dice[0]);
    const [dx, dz] = unturnPoint(die.x, die.z), d = sc.project(dx, dz, die.y);
    expect(sc.tap(d.x, d.y)).toBe('dice');
    sc.resize(1164, 740);
    for (let i = 0; i < 300; i++) sc.step(1 / 30);
    expect(style.turned).toBe(false);
    expect(spread(sc, landStops, 'x')).toBeGreaterThan(spread(sc, landStops, 'y'));
    sc.dispose();
  });
  it('a tap lands on the map point it shows, and a push up the screen walks up the picture', () => {
    const { sc, m } = upright(374, 740);
    for (const id of ['neighborhood', 'park', 'docks', 'moor']) {
      const s = m.stops.find((x) => x.id === id);
      const p = sc.project(s.x, s.z, s.h), g = sc.pick(p.x, p.y);
      expect(Math.hypot(g.x - s.x, g.z - s.z)).toBeLessThan(1.5);
    }
    for (const [dx, dz] of [[0, -1], [1, 0]]) {
      const [mx, mz] = sc.steer(dx, dz);
      const a = sc.project(92, 47, 0), b = sc.project(92 + mx * 5, 47 + mz * 5, 0);
      expect(Math.sign(Math.round(b.x - a.x)) || 0).toBe(dx);
      expect(Math.sign(Math.round(b.y - a.y)) || 0).toBe(dz);
    }
    sc.dispose();
    const flat = upright(1280, 720);
    expect(flat.sc.steer(0, -1)).toEqual([0, -1]);
    flat.sc.dispose();
  });
  it('still pans and zooms there', () => {
    const { sc } = upright(374, 740);
    const far = sc.cam.dist;
    sc.cam.zoomBy(0.5, true);
    expect(sc.cam.dist).toBeCloseTo(far * 0.5, 3);
    sc.step(1 / 30);
    const before = sc.project(92, 47, 0);
    sc.cam.panPx(0, 60, 740);
    sc.step(1 / 30);
    expect(sc.project(92, 47, 0).y).toBeGreaterThan(before.y + 30);
    sc.dispose();
  });
  it('turns the roads, places and gates alike, within the same triangle budget, and leaves the walk\'s model alone', () => {
    for (const save of [full(), fresh()]) {
      const m = walkMapModel(save, CATALOG), was = m.stops.map((s) => [s.x, s.z]);
      const t = turnModel(m);
      expect(m.stops.map((s) => [s.x, s.z])).toEqual(was);
      expect(t.links[0].pts[0].slice(0, 2)).toEqual(turnPoint(m.links[0].pts[0][0], m.links[0].pts[0][1]));
      for (const [id, n] of m.graph.nodes) expect([t.graph.nodes.get(id).x, t.graph.nodes.get(id).z]).toEqual(turnPoint(n.x, n.z));
      const b = buildBoard(t, turnPoint), pawn = new Soup(); drawPawnBase(pawn);
      expect(b.board.z1 - b.board.z0).toBeGreaterThan(b.board.x1 - b.board.x0);
      expect(tris(b.soup) + tris(pawn) + 2 * tris(dieSoup())).toBeLessThanOrEqual(BOARD_TRIANGLES);
    }
  });
  it('keeps a name\'s card and marker clear of a more important one, and slides a name in from the edge', () => {
    const item = (id, rank, ...boxes) => ({ id, rank, boxes: boxes.map(([x, y, w, h]) => ({ x, y, w, h })) });
    expect([...declutterBoxes([item('here', 4, [100, 100, 80, 20]), item('under', 2, [100, 140, 80, 20], [100, 112, 22, 22])])]).toEqual(['under']);
    expect(declutterBoxes([item('a', 4, [100, 100, 80, 20]), item('b', 2, [200, 100, 80, 20])]).size).toBe(0);
    expect(nudgeIn(10, 80, 374)).toBe(32);
    expect(nudgeIn(370, 80, 374)).toBe(-38);
    expect(nudgeIn(200, 80, 374)).toBe(0);
    expect(nudgeIn(-50, 80, 374)).toBe(0); // its place is off the screen
  });
});
