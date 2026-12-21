// The Old House contract: the former beauty pass files (8 to 40) in one place (docs/test-diet.md). A new beauty pass adds
// rows or a describe block here, not a new file. Numbers, shader text and the voice's pooled points only (no renderer, no
// built scene); every clock the house reads is injected (now, part, dayKey), and "clock independence" at the end proves it
// by driving every module under four system clocks. Checks that every pass repeated are tables: the pool and its ceilings
// first; reduced motion, "lite draws none / sounds / fixed size" and the source pins last.
import { dadShowBuild } from './helpers/dadshow.js';
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readSource } from './helpers/readsrc.js';
import { rowsIt } from './helpers/table.js';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const V = await import('../src/world/housevoice.js');
const { createHouseVoice, VX } = V;
const { createHouseNooks, nooksPlan, NOOKS, planeDay, friendDay, planeAt, rainDay, batDay, ballDay, marbleDay, ballAt, frogDay, bunnyDay, balloonDay, topDay, cricketSpot,
  eggDay, yarnDay, letterDay, noteDay, towerDay, bloomDay, toastDay, bootDay, jackDay, trunkDay, dreamDay, meteorDay, cakeDay, robotDay, bookDay } = await import('../src/world/housenooks.js');
const { createHouseTales, inKitchen, TALES, THUNDER_FAR, SNAP } = await import('../src/world/houseseasons.js');
const { STORY_FUNCS, SEASON_SUN, SEASON_TONE } = await import('../src/world/housestories.js');
const { createHouseNight, NIGHT, nightOf, starNight, strikeCount, inSolarium, skirtRun, STRIKES, STAR_TUNE } = await import('../src/world/housenight.js');
const { dayPart, createHouseGlow, FIRE, rhythm } = await import('../src/world/houseglow.js');
const { createHouseFest, festivalOf, eveningOf, treeSlots, menorahSlots, stringSlots, sofaCatSlots, CAROL, FESTIVE } = await import('../src/world/housefest.js');
const { createHouseSound } = await import('../src/world/housesound.js');
const { createHouseBeds, createHouseWonder, wonderPlan, WONDER, BEDS12, SPACING, dewOf, beamDay } = await import('../src/world/housewonder.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { setCuesForced } = await import('../src/cues.js');
const { OLD_HOUSE_PLAN: P, HOUSE_LEVELS } = await import('../src/world/houseplan.js');
const { HOUSE_FINDS } = await import('../src/world/housethings.js');
const { hash01 } = await import('../src/world/builder.js');
const { stackSpan, FLIGHT_CLEAR } = await import('../src/world/houseplanextras.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const keyWhere = (fn) => { for (let k = 1; k < 900; k++) if (fn(k)) return k; return -1; };
const nowhere = { x: 60, y: 0, z: 30 };

// Rows the passes add below; the tables at the end of the file run them.
const STILL = []; // reduced motion: the same slots at every hour and date
const QUIET = []; // lite draws none; sound and pool size over a minute
/** @type {[string, () => void][]} */ const STILLNESS = []; // the passes' own stillness checks, run as one table test

// Today's point counts as ceilings: the house's small life is ONE pooled Points on every rung. Raise only on purpose.
const RUNGS = [
  { rung: 0, name: 'high', o: {}, points: 633, nooks: 391, wonderPlanned: 93 },
  { rung: 1, name: 'low', o: { low: true }, points: 484, nooks: 310, wonderPlanned: 67 },
  { rung: 2, name: 'lite', o: { lite: true }, points: 161, nooks: 53, wonderPlanned: 41 },
];

describe('the pool, on every rung', () => {
  it.each(RUNGS)('$name: one Points within its ceiling, holding the voice, fixed, wonder and nooks slots; both plans fit', ({ rung, name, o, points, nooks, wonderPlanned }) => {
    const v = createHouseVoice(o);
    expect(v.points.isPoints).toBe(true);
    expect(v.points.geometry.attributes.position.count).toBe(VX.n[name] + VX.fixed[name] + VX.wonder[name] + VX.nooks[name]);
    expect(v.points.geometry.attributes.position.count).toBeLessThanOrEqual(points);
    expect(v.nooks.length).toBe(VX.nooks[name]); expect(v.wonder.length).toBe(VX.wonder[name]); expect(v.fixed.length).toBe(VX.fixed[name]);
    expect(VX.nooks[name]).toBeGreaterThan(0); expect(VX.nooks[name]).toBeLessThanOrEqual(nooks);
    expect(nooksPlan(rung).length).toBeGreaterThan(8); expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]);
    expect(wonderPlan(rung).length).toBeGreaterThan(30); expect(wonderPlan(rung).length).toBeLessThanOrEqual(wonderPlanned);
    expect(mk(o).n.state.placed).toBe(nooksPlan(rung).length);
  });

  it('lite draws fewer nooks slots than low, low fewer than high', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
  });
});

// ───────────────────────────── pass 8: the house answers her voice and moves ─────────────────────────────
describe("pass 8: the house answers her voice and moves", () => {
  const mk = (o = {}) => { const said = []; const audio = { isMuted: () => false, musicBoxNote: (f) => said.push(['note', f]), playTune: () => said.push(['tune']), creak: () => said.push(['creak']), tick: () => said.push(['tick']) };
    const v = V.createHouseVoice({ audio, ...o }); return { v, said }; };
  const run = (v, secs, cat, session = null) => { for (let i = 0; i < secs * 30; i++) v.step(1 / 30, cat, session, { x: 0, z: 1 }); };
  const quiet = () => ({ pounceTime: 0, wasZooming: false });
  const parlour = { x: 9.0, y: 0, z: 6.2 }; const hall = { x: 0, y: 0, z: 6 }; const bed = { x: -5, y: 2.4, z: -12 };
  it('meow near the music box: motes swirl, a glint, two bell notes; 1.5 s cooldown', () => {
    const { v, said } = mk(); v.meow(); run(v, 0.2, parlour, quiet()); expect(v.live()).toBeGreaterThan(4); expect(v.state.answered).toContain('box');
    v.meow(); run(v, 0.2, parlour, quiet()); expect(v.state.counts.meow).toBe(1);
    run(v, 1.5, parlour, quiet()); expect(said.filter((s) => s[0] === 'note').length).toBe(2);
    v.meow(); run(v, 0.1, parlour, quiet()); expect(v.state.counts.meow).toBe(2);
  });
  it('the nearest two answer; far from all, a floorboard creaks back', () => {
    const a = mk(); a.v.meow(); run(a.v, 2, hall, quiet()); expect(a.v.state.answered).toContain('clock'); expect(a.v.state.answered.length).toBeLessThanOrEqual(2);
    const b = mk(); b.v.meow(); run(b.v, 2, { x: -40, y: 0, z: 40 }, quiet()); expect(b.v.state.answered).toEqual([]); expect(b.said).toEqual([['creak']]);
    const w = mk(); w.v.meow(); run(w.v, 2.5, bed, quiet()); expect(w.v.state.answered).toContain('wardrobe'); expect(w.said.some((s) => s[0] === 'creak')).toBe(true);
  });
  it('landing puffs dust; on a rug, at the piano, by a lamp each add their own', () => {
    const plain = mk(); plain.v.land(); run(plain.v, 0.3, { x: 0, y: 0, z: 10 }, quiet()); const n0 = plain.v.live(); expect(n0).toBeGreaterThan(3);
    expect(V.onRug(11.2, 0, 7.0)).toBe(true); expect(V.onRug(-40, 0, 40)).toBe(false);
    const piano = mk(); piano.v.land(); run(piano.v, 0.5, { x: 8.7, y: 0.75, z: 11.0 }, quiet()); expect(piano.said.filter((s) => s[0] === 'note').length).toBe(1);
    const lamp = mk(); lamp.v.land(); run(lamp.v, 0.5, { x: -2.5, y: 0, z: 10.4 }, quiet()); expect(lamp.said.some((s) => s[0] === 'tick')).toBe(true);
    const pt = mk(); run(pt.v, 0.1, hall, quiet()); run(pt.v, 0.3, hall, { pounceTime: 0.2, wasZooming: false }); expect(pt.v.state.counts.land).toBe(1);
  });
  it('zoomies leave a wake', () => { const { v } = mk(); run(v, 1, hall, { pounceTime: 0, wasZooming: true }); expect(v.state.counts.zoom).toBe(1); expect(v.live()).toBeGreaterThan(2); });
  it('reduced motion: sounds only, no points', () => { const { v, said } = mk({ reducedMotion: true }); v.meow(); run(v, 2, parlour, quiet()); expect(v.live()).toBe(0); expect(said.length).toBeGreaterThan(1); });
  it('muted: nothing sounds; lite has fewer points than low, low than high', () => {
    const m = mk(); m.v = V.createHouseVoice({ audio: { isMuted: () => true, musicBoxNote: () => m.said.push(1), creak: () => m.said.push(1) } }); m.v.meow(); run(m.v, 2, parlour, quiet()); expect(m.said).toEqual([]);
    expect(V.VX.n.lite).toBeLessThan(V.VX.n.low); expect(V.VX.n.low).toBeLessThan(V.VX.n.high);
  });
  describe('the gold specks pick their colour once, when the voice is built', () => {
    const RealParams = URLSearchParams; // restored alone: vi.unstubAllGlobals would also drop the document stub the later blocks rely on
    afterEach(() => { setCuesForced(null); vi.stubGlobal('URLSearchParams', RealParams); });
    it('100 frames of glints never read the page address', () => {
      setCuesForced(null);
      const { v } = mk(); let reads = 0; const Real = URLSearchParams;
      vi.stubGlobal('URLSearchParams', class extends Real { constructor(q) { super(q); reads++; } });
      for (let f = 0; f < 100; f++) { if (f % 25 === 0) { v.glints(0, 1, 0, 4); v.meow(); v.land(); } v.update(1 / 30, parlour, null, quiet()); }
      expect(reads).toBe(0); v.dispose();
    });
    it.each([[false, [1, 0.84, 0.46]], [true, [0.95, 0.97, 1]]])('a speck keeps its colour with the switch %s', (on, want) => {
      setCuesForced(on); const { v } = mk(); v.glints(0, 1, 0, 1); v.update(0.3, hall, null, quiet());
      expect(Array.from(v.points.geometry.attributes.color.array.slice(0, 3))).toEqual(want.map(Math.fround)); v.dispose();
    });
  });
  it('every spot sits in the plan', () => { for (const k of ['box', 'clock', 'wardrobe', 'piano']) expect(Number.isFinite(V.SPOTS[k].x + V.SPOTS[k].y + V.SPOTS[k].z)).toBe(true); expect(V.SPOTS.seats.length).toBeGreaterThan(2); expect(V.SPOTS.lamps.length).toBeGreaterThan(5); expect(V.WINDOWS.length).toBeGreaterThan(5); });
});

// ───────────────────────────── pass 9: the season at the windows and the little stories ─────────────────────────────
describe("pass 9: the season at the windows and the little stories", () => {
  const kitchen = { x: 9, y: 0, z: -3 }; const hall = { x: 0, y: 0, z: 6 };
  const run = (t, secs, cat) => { for (let i = 0; i < secs * 10; i++) t.update(0.1, cat); };
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: () => said.push('tick'), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };
  it('the kitchen box matches housestories', () => { expect(inKitchen(kitchen)).toBe(true); expect(inKitchen(hall)).toBe(false); expect(inKitchen({ x: 9, y: 2.4, z: -3 })).toBe(false); expect(inKitchen(null)).toBe(false); });
  it('each visit to the kitchen adds a piece (the first shows the picture as it was); standing still adds none', () => {
    const { audio, said } = mkAudio(); const t = createHouseTales({ audio });
    run(t, 3, kitchen); expect(t.visits).toBe(1); expect(t.out.puzzle).toBe(0); expect(said).toEqual([]);
    run(t, 6, kitchen); expect(t.visits).toBe(1);
    run(t, 1, hall); run(t, 1, kitchen); expect(t.visits).toBe(1); // back in under the gap: the same visit
    run(t, TALES.leaveGap + 1, hall); run(t, 1, kitchen); expect(t.visits).toBe(2); expect(t.out.puzzle).toBe(1); expect(said).toEqual(['tick', ['tune', 2, 0.3]]); // pass 10: the tick and a bright two-note snap
  });
  it('the count is bounded, and it starts over with each walk', () => {
    const t = createHouseTales({}); for (let i = 0; i < 20; i++) { run(t, 1, kitchen); run(t, TALES.leaveGap + 0.5, hall); }
    expect(t.visits).toBe(TALES.maxPieces); expect(t.out.puzzle).toBe(TALES.maxPieces - 1);
    expect(createHouseTales({}).out.puzzle).toBe(0);
  });
  it('a draught swells the curtains now and then and settles; held still under reduced motion', () => {
    const t = createHouseTales({ dayKey: 7 }); let max = 1, min = 9; for (let i = 0; i < 1200; i++) { const o = t.update(0.1, hall); max = Math.max(max, o.gust); min = Math.min(min, o.gust); }
    expect(max).toBeGreaterThan(1.2); expect(max).toBeLessThanOrEqual(TALES.gustPeak + 1e-9); expect(min).toBe(1);
    const r = createHouseTales({ dayKey: 7, reducedMotion: true }); run(r, 120, hall); expect(r.out.gust).toBe(1);
  });
  it('far thunder only on a rainy day, only when she can hear it, never over a storm night', () => {
    const dry = mkAudio(); run(createHouseTales({ audio: dry.audio }), 200, hall); expect(dry.said).toEqual([]);
    const wet = mkAudio(); run(createHouseTales({ audio: wet.audio, rainy: true }), 200, hall); const tunes = wet.said.filter((s) => s[0] === 'tune'); expect(tunes.length).toBeGreaterThanOrEqual(2); expect(tunes[0][1]).toBe(THUNDER_FAR.length); expect(tunes[0][2]).toBeLessThan(0.3);
    const storm = mkAudio(); run(createHouseTales({ audio: storm.audio, rainy: true, mood: { kind: 'storm' } }), 200, hall); expect(storm.said).toEqual([]);
    const muted = { isMuted: () => true, playTune: () => { throw new Error('muted'); } }; expect(() => run(createHouseTales({ audio: muted, rainy: true }), 200, hall)).not.toThrow();
    expect(() => run(createHouseTales({ audio: {}, rainy: true }), 200, hall)).not.toThrow();
  });
  it('the shader carries the new stories and the season colours', () => {
    expect(STORY_FUNCS).toContain('uPz'); for (const k of ['p.y-3.2', 'p.y-1.08', 'p.x>44.25']) expect(STORY_FUNCS).toContain(k);
    expect(SEASON_SUN.length).toBe(4); expect(SEASON_TONE.length).toBe(4);
  });
});

// ───────────────────────────── pass 10: the house at night ─────────────────────────────
describe("pass 10: the house at night", () => {
  const at = (h, m = 0) => new Date(2026, 10, 21, h, m);
  const NIGHTLY = dayPart(22), NOONY = dayPart(12);
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: (v) => said.push(['tick', v]), creak: (v) => said.push(['creak', v]), peep: () => said.push(['peep']), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };
  const mk = (o = {}) => createHouseNight({ now: () => at(22), part: NIGHTLY, rooms: P.rooms, levels: P.levels, stairs: P.stairs, dayKey: 5, ...o });
  const run = (n, secs, cat, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) n.update(dt, cat); };
  const parlour = { x: 9, y: 0, z: 5.5 };
  const luckyKey = (() => { for (let k = 1; k < 500; k++) if (starNight(k)) return k; return -1; })();
  it('the night is the day-part, not the system clock: noon is 0, 22:00 is 1, nothing without a part', () => {
    expect(nightOf(NOONY)).toBe(0); expect(nightOf(NIGHTLY)).toBe(1); expect(nightOf(null)).toBe(0);
    const mid = nightOf(dayPart(19.5)); expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
    const n = mk({ part: NOONY }); expect(n.update(0, parlour).night).toBe(0);
    const d = mk(); expect(d.update(0, parlour).night).toBe(1); // the first look snaps
  });
  it('the hall clock strikes the hour by the injected clock (never on the first look), the count 1-12, quiet and softer from afar', () => {
    let h = 14; const { audio, said } = mkAudio(); const n = mk({ audio, now: () => at(h, 0) });
    run(n, 6, parlour); expect(said.filter((s) => s[0] === 'tune')).toEqual([]);
    h = 15; run(n, 3, parlour); const t = said.filter((s) => s[0] === 'tune'); expect(t.length).toBe(1); expect(t[0][1]).toBe(3); expect(t[0][2]).toBeLessThan(0.35);
    h = 0; run(n, 3, parlour); expect(said.filter((s) => s[0] === 'tune').pop()[1]).toBe(12);
    expect([strikeCount(0), strikeCount(12), strikeCount(13), strikeCount(23), strikeCount(7)]).toEqual([12, 12, 1, 11, 7]);
    expect(STRIKES[12].length).toBe(12); expect(STRIKES[12][11].at).toBeCloseTo(11 * 0.95, 5);
    const near = mkAudio(), far = mkAudio(); let hn = 3, hf = 3;
    const a = mk({ audio: near.audio, now: () => at(hn) }), b = mk({ audio: far.audio, now: () => at(hf) });
    run(a, 3, { x: -2.9, y: 0, z: 4 }); run(b, 3, { x: 40, y: 2.4, z: 9 }); hn = hf = 4; run(a, 3, { x: -2.9, y: 0, z: 4 }); run(b, 3, { x: 40, y: 2.4, z: 9 });
    expect(near.said.find((s) => s[0] === 'tune')[2]).toBeGreaterThan(far.said.find((s) => s[0] === 'tune')[2]);
  });
  it('audio is optional-safe: muted, a bare object, and none at all', () => {
    let h = 3; const muted = { isMuted: () => true, playTune: () => { throw new Error('muted'); }, creak: () => { throw new Error('muted'); } };
    for (const audio of [muted, {}, null]) { const n = mk({ audio, now: () => at(h) }); expect(() => { run(n, 4, parlour); h++; run(n, 4, parlour); n.force('star', 1); n.force('mouse'); run(n, 4, parlour); }).not.toThrow(); }
  });
  it('the icebox hums only at night, only in the kitchen, and clicks now and then', () => {
    const I = NIGHT.icebox; const here = { x: I.x - 2, y: 0, z: I.z };
    const day = mkAudio(); run(mk({ audio: day.audio, part: NOONY }), 30, here); expect(day.said).toEqual([]);
    const far = mkAudio(); run(mk({ audio: far.audio }), 30, { x: -20, y: 0, z: 10 }); expect(far.said.filter((s) => s[0] === 'tune')).toEqual([]);
    const up = mkAudio(); run(mk({ audio: up.audio }), 30, { x: I.x - 2, y: 2.4, z: I.z }); expect(up.said).toEqual([]); // the floor above
    const on = mkAudio(); run(mk({ audio: on.audio }), 40, here);
    const hums = on.said.filter((s) => s[0] === 'tune'); expect(hums.length).toBeGreaterThanOrEqual(15); expect(hums[0][2]).toBeLessThan(0.4);
    expect(on.said.filter((s) => s[0] === 'tick').length).toBeGreaterThanOrEqual(1);
  });
  it('the creaky step: one low double creak when she crosses it on the main stair at night, once per five seconds, never by day', () => {
    const main = P.stairs.find((s) => s.id === 'main'); const walk = (n, from, to, secs) => { const k = Math.round(secs / 0.05); for (let i = 0; i <= k; i++) n.update(0.05, { x: main.x0, y: 0, z: from + (to - from) * (i / k) }); };
    const { audio, said } = mkAudio(); const n = mk({ audio }); walk(n, main.z0 - 0.2, main.z1 + 0.2, 4); n.update(0.5, { x: 20, y: 0, z: 9 });
    expect(said.filter((s) => s[0] === 'creak').map((s) => s[1])).toEqual([1, 0.7]);
    walk(n, main.z1 + 0.2, main.z0 - 0.2, 2); expect(said.filter((s) => s[0] === 'creak').length).toBe(2); // back over it within the gap: no second creak
    walk(n, main.z0 - 0.2, main.z1 + 0.2, 4); n.update(0.5, { x: 20, y: 0, z: 9 }); expect(said.filter((s) => s[0] === 'creak').length).toBe(4); // clear of it, then the gap passes: it creaks again, both ways
    const dayA = mkAudio(); const d = mk({ audio: dayA.audio, part: NOONY }); walk(d, main.z0 - 0.2, main.z1 + 0.2, 4); expect(dayA.said.filter((s) => s[0] === 'creak')).toEqual([]);
  });
  it('a mouse scampers along a skirting board at night: four hops of three or four points, a squeak, then it is gone; none by day, under reduced motion or on the bare rung', () => {
    const count = (o) => { const v = createHouseVoice({}); const { audio, said } = mkAudio(); const n = mk({ voice: v, audio, ...o }); n.update(0, parlour); n.force('mouse'); let seen = 0, max = 0; for (let i = 0; i < 60; i++) { n.update(0.1, parlour); v.update(0.1, parlour, null, null); max = Math.max(max, v.live()); } seen = n.state.runs; return { runs: seen, max, said, hops: n.state.hops }; };
    const r = count({}); expect(r.runs).toBe(1); expect(r.hops).toBe(0); expect(r.max).toBeGreaterThanOrEqual(4); expect(r.said.some((s) => s[0] === 'peep')).toBe(true);
    expect(count({ part: NOONY }).runs).toBe(0);
    expect(count({ reducedMotion: true }).max).toBe(0); expect(count({ bare: true }).max).toBe(0);
    const v = createHouseVoice({ low: true }); const n = mk({ voice: v, low: true }); n.update(0, parlour); n.force('mouse'); n.update(0.1, parlour); n.update(0.1, parlour); expect(v.live()).toBe(3); // the tail's second point is left out on the lower rungs
  });
  it('the mouse stays on its own floor and inside its room, along a wall, and comes again only after a while', () => {
    for (const id of ['hall', 'parlour', 'kitchen', 'library', 'bedroom', 'attic']) {
      const r = P.rooms.find((x) => x.id === id);
      for (const [fx, fz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const o = skirtRun(r, (r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, fx, fz, false), p = skirtRun(r, r.minX + 1, r.minZ + 1, fx, fz, true);
        for (const q of [o, p]) {
          const len = NIGHT.mouse.hops * NIGHT.mouse.hop; const ex = q.x + q.dx * len, ez = q.z + q.dz * len;
          expect(Math.abs(q.dx) + Math.abs(q.dz)).toBe(1);
          for (const [x, z] of [[q.x, q.z], [ex, ez]]) { expect(x).toBeGreaterThanOrEqual(r.minX); expect(x).toBeLessThanOrEqual(r.maxX); expect(z).toBeGreaterThanOrEqual(r.minZ); expect(z).toBeLessThanOrEqual(r.maxZ); }
          const onWall = [q.x, ex].every((x) => Math.abs(x - r.minX - NIGHT.mouse.off) < 1e-6 || Math.abs(x - r.maxX + NIGHT.mouse.off) < 1e-6) || [q.z, ez].every((z) => Math.abs(z - r.minZ - NIGHT.mouse.off) < 1e-6 || Math.abs(z - r.maxZ + NIGHT.mouse.off) < 1e-6);
          expect(onWall).toBe(true);
        }
      }
    }
    const v = createHouseVoice({}); const n = mk({ voice: v }); n.update(0, parlour); n.force('mouse'); run(n, 20, parlour); expect(n.state.runs).toBe(1); // the next is the full `every` away
  });
  it('a shooting star crosses the solarium glass on a lucky night, once a walk, after a few seconds in the room; held still under reduced motion', () => {
    expect(luckyKey).toBeGreaterThan(0);
    const frac = Array.from({ length: 1000 }, (_, k) => starNight(k + 1)).filter(Boolean).length / 1000; expect(frac).toBeGreaterThan(0.1); expect(frac).toBeLessThan(0.3);
    const sol = { x: 26, y: 0, z: 8 };
    const go = (o) => { const { audio, said } = mkAudio(); const n = mk({ audio, dayKey: luckyKey, ...o }); n.update(0, sol); const seq = []; for (let i = 0; i < 120; i++) { seq.push(n.update(0.1, sol).star); } return { seq, said, n }; };
    const r = go({}); const first = r.seq.findIndex((s) => s >= 0); expect(first).toBeGreaterThanOrEqual(NIGHT.star.wait * 10 - 1); expect(first).toBeLessThanOrEqual(NIGHT.star.wait * 10 + 1);
    const live = r.seq.filter((s) => s >= 0); expect(live.length).toBeGreaterThanOrEqual(NIGHT.star.len * 10 - 2); expect(live.length).toBeLessThanOrEqual(NIGHT.star.len * 10 + 2);
    expect(live[0]).toBeLessThan(0.1); expect(live[live.length - 1]).toBeGreaterThan(0.9); expect(r.seq[r.seq.length - 1]).toBe(-1); expect(r.said.filter((s) => s[0] === 'tune').length).toBe(1);
    expect(r.said.find((s) => s[0] === 'tune')[1]).toBe(STAR_TUNE.length);
    const still = go({ reducedMotion: true }); expect(new Set(still.seq.filter((s) => s >= 0))).toEqual(new Set([0.5])); expect(still.seq.filter((s) => s >= 0).length).toBe(live.length); // held, for as long
    expect(go({ part: NOONY }).seq.every((s) => s === -1)).toBe(true);
    const wrong = createHouseNight({ part: NIGHTLY, dayKey: luckyKey, now: () => at(22) }); wrong.update(0, parlour); const a = []; for (let i = 0; i < 100; i++) a.push(wrong.update(0.1, parlour).star); expect(a.every((s) => s === -1)).toBe(true); // not in the solarium
    expect(inSolarium(sol)).toBe(true); expect(inSolarium({ x: 26, y: 2.4, z: 8 })).toBe(false); expect(inSolarium(parlour)).toBe(false); expect(inSolarium(null)).toBe(false);
    let dull = 1; while (starNight(dull)) dull++; const d = go({ dayKey: dull }); expect(d.seq.every((s) => s === -1)).toBe(true);
  });
  it('under reduced motion the night is exactly as the clock says, at once, and nothing in it moves', () => {
    const n = mk({ reducedMotion: true, part: dayPart(19.5) }); const a = n.update(0, parlour).night; n.update(0.5, parlour); expect(n.out.night).toBe(a);
    const same = createHouseNight({ reducedMotion: true, part: dayPart(19.5), now: () => at(12) }); expect(same.update(0, parlour).night).toBe(a); // the injected clock never changes the grade, the part does
  });
  describe('pass 10: the voice lends its pool, and a piece going into the jigsaw is seen and heard', () => {
    it('a point can hold still after a hop, so a mouse stops between its hops', () => {
      const v = createHouseVoice({}); v.emit(0.9, { x: 1, y: 0.06, z: 2, vx: 2.8, vz: 0, hold: 0.32, size: 0.4 });
      const o = { x: 0, y: 0, z: 0, a: 0, size: 0, rgb: null }; v.step(0.1, { x: 0, y: 0, z: 0 }, null); v.at(0, o); expect(o.x).toBeCloseTo(1.28, 2);
      for (let i = 0; i < 5; i++) v.step(0.1, { x: 0, y: 0, z: 0 }, null); v.at(0, o); expect(o.x).toBeCloseTo(1 + 2.8 * 0.32, 5); expect(o.a).toBeGreaterThan(0.3);
      for (let i = 0; i < 5; i++) v.step(0.1, { x: 0, y: 0, z: 0 }, null); v.at(0, o); expect(o.a).toBe(0); // and it is gone after its life
      expect(v.facing).toBeTruthy(); v.dispose(); expect(v.emit(1, {})).toBe(null);
    });
    it('a pool of any size is never outgrown: a hundred runs take a hundred sets of points and no more', () => {
      const v = createHouseVoice({ lite: true }); const size = v.ps.length; for (let i = 0; i < 400; i++) v.emit(0.5, { x: i }); expect(v.ps.length).toBe(size);
    });
    it('the jigsaw piece going in rings a snap, ticks, and sparkles over the table (not under reduced motion)', () => {
      const calls = []; const voice = { glints: (...a) => calls.push(a) }; const said = []; const audio = { isMuted: () => false, tick: () => said.push('tick'), playTune: (n) => said.push(n.length) };
      const kitchen = { x: 9, y: 0, z: -3 }, hall = { x: 0, y: 0, z: 6 };
      const t = createHouseTales({ audio, voice }); for (let i = 0; i < 20; i++) t.update(0.1, kitchen); expect(calls.length).toBe(0); // the first visit shows the picture as it was
      for (let i = 0; i < 60; i++) t.update(0.1, hall); for (let i = 0; i < 20; i++) t.update(0.1, kitchen);
      expect(said).toEqual(['tick', SNAP.length]); expect(calls.length).toBe(1); expect(calls[0][4]).toBeGreaterThan(1);
      const r = []; const q = createHouseTales({ audio, voice: { glints: () => r.push(1) }, reducedMotion: true }); for (let i = 0; i < 20; i++) q.update(0.1, kitchen); for (let i = 0; i < 60; i++) q.update(0.1, hall); for (let i = 0; i < 20; i++) q.update(0.1, kitchen); expect(r).toEqual([]);
      expect(TALES.maxPieces).toBeGreaterThan(5);
    });
  });
  describe('pass 10: the shader', () => {
    it('carries the night: the sofa cat, the night-light and its stars, the framed photographs and the bolder train', () => {
      expect(STORY_FUNCS).toContain('uNight');
      for (const k of ['p.x-18.6', 'p.x-43.3', 'vec2(8.7,11.62)', 'p.y-1.08', 'p.x>44.25', 'p.y-3.2']) expect(STORY_FUNCS).toContain(k);
    });
    it('the glow carries uNight and uStar, and a dusk walk has no night', () => {
      const g = createHouseGlow({}); expect(g.uniforms.uNight.value).toBe(0); expect(g.uniforms.uStar.value).toBe(-1);
      g.update(0, { x: 0, y: 0, z: 0 }, { night: 1, star: 0.4 }); expect(g.uniforms.uNight.value).toBe(1); expect(g.uniforms.uStar.value).toBe(0.4);
      g.update(0, { x: 0, y: 0, z: 0 }, { night: 1, star: -1, dusk: true }); expect(g.uniforms.uNight.value).toBe(0);
    });
  });
});

// ───────────────────────────── pass 11: festive evenings and cosy details ─────────────────────────────
describe("pass 11: festive evenings and cosy details", () => {
  const NIGHTLY = dayPart(22), NOONY = dayPart(12);
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: (v) => said.push(['tick', v]), creak: () => said.push(['creak']), peep: () => said.push(['peep']), purr: (d) => said.push(['purr', d]), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const cosy = { fire: 1, tick: 1 }; const night = { night: 1 }; const f = createHouseFest({ voice, part: NIGHTLY, cosy, night, season: 0, dayKey: 3, fest: festivalOf('auto', new Date(2026, 11, 20, 20), 0), ...o }); return { voice, cosy, night, f }; };
  const run = (f, secs, cat, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) f.update(dt, cat); };
  const parlour = { x: 9, y: 0, z: 5.5 };
  const carolKey = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 9, 0x5f31) < FESTIVE.carolChance) return k; return -1; })();
  const dullKey = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 9, 0x5f31) >= FESTIVE.carolChance + 0.2) return k; return -1; })();
  const lit = (voice) => voice.fixed.filter((s) => s.on > 0 && s.g > 0);
  beforeEach(() => { setHolidayOverride(null); });
  afterEach(() => { setHolidayOverride(null); });
  it('which festival: by the game\'s calendar and the Settings choice; off dresses nothing, harvest included', () => {
    const at = (m, dd) => new Date(2026, m, dd, 20, 0);
    expect(festivalOf('auto', at(11, 20), 0).kind).toBe('christmas');
    expect(festivalOf('auto', at(11, 6), 0).kind).toBe('both'); expect(festivalOf('auto', at(11, 6), 0).night).toBe(3); // 2026: Hanukkah 4-12 Dec lies inside Christmas's window
    expect(festivalOf('christmas', at(11, 6), 0).kind).toBe('christmas'); expect(festivalOf('hanukkah', at(11, 6), 0).kind).toBe('hanukkah'); expect(festivalOf('hanukkah', at(11, 20), 0).kind).toBe('christmas'); // a chosen holiday not in its window falls back
    expect(festivalOf('auto', at(0, 3), 0).kind).toBe('winter');
    expect(festivalOf('auto', at(9, 12), 3).kind).toBe('harvest'); expect(festivalOf('auto', at(5, 12), 2)).toBeNull();
    for (const m of [[11, 20, 0], [11, 6, 0], [9, 12, 3]]) expect(festivalOf('off', at(m[0], m[1]), m[2])).toBeNull();
    setHolidayOverride({ holiday: 'hanukkah', night: 8 }); expect(festivalOf('auto', at(5, 12), 2).night).toBe(8);
    setHolidayOverride({ holiday: 'off' }); expect(festivalOf('auto', at(11, 20), 0)).toBeNull();
  });
  it('the slots: every festival fits the fixed slots of every rung; the tree is a fir with lights, the menorah lights one more each night, the string is 22 bulbs', () => {
    expect(stringSlots('christmas').length).toBe(22); expect(treeSlots().length).toBeLessThanOrEqual(36); expect(menorahSlots(1).length).toBe(19);
    const flames = (n) => menorahSlots(n).filter((s) => s.size === 0.78 && s.g > 0).length;
    expect([1, 2, 5, 8].map(flames)).toEqual([2, 3, 6, 9]); expect(flames(0)).toBe(2); expect(flames(12)).toBe(9); // the shamash is always lit
    for (const rung of ['high', 'low', 'lite']) for (const kind of ['christmas', 'hanukkah', 'both', 'winter', 'harvest']) {
      const fest = { kind, christmas: kind === 'christmas' || kind === 'both', hanukkah: kind === 'hanukkah' || kind === 'both', night: 3 };
      const { voice, f } = mk({ fest, low: rung === 'low', lite: rung === 'lite' }); expect(f.state.placed).toBeLessThanOrEqual(VX.fixed[rung]); expect(f.state.placed).toBeGreaterThan(5);
      expect(voice.fixed.length).toBe(VX.fixed[rung]);
    }
    expect(sofaCatSlots().length).toBe(10);
  });
  it('off shows no festive slot and no shader flag (only the sofa cat\'s own shape is planned, and it shows by the night)', () => {
    const { voice, f } = mk({ fest: festivalOf('off', new Date(2026, 11, 20, 20), 0) });
    f.update(0, parlour); expect(f.out.xmas).toBe(0); expect(f.out.harvest).toBe(0); expect(f.state.placed).toBe(sofaCatSlots().length);
    expect(voice.fixed.filter((s) => s.g > 0).length).toBe(sofaCatSlots().length);
    const christmas = mk({}); christmas.f.update(0, parlour); expect(christmas.f.out.xmas).toBe(1); expect(christmas.f.state.placed).toBeGreaterThan(50);
    const harvest = mk({ fest: festivalOf('auto', new Date(2026, 9, 12), 3), season: 3 }); harvest.f.update(0, parlour); expect(harvest.f.out.harvest).toBe(1); expect(harvest.f.out.xmas).toBe(0);
  });
  it('the lights glow brighter as the evening comes, and under reduced motion they stand still and are the same at every hour', () => {
    const day = mk({ part: NOONY }), eve = mk({ part: NIGHTLY });
    day.f.update(0, parlour); eve.f.update(0, parlour);
    const bulb = (v) => v.fixed.find((s) => s.g > 0 && s.fl > 0 && s.size === 0.5); expect(bulb(day.voice).on).toBeLessThan(bulb(eve.voice).on); expect(bulb(eve.voice).on).toBe(1);
    const a = mk({ part: NOONY, reducedMotion: true }), b = mk({ part: NIGHTLY, reducedMotion: true });
    a.f.update(0, parlour); run(a.f, 3, parlour); b.f.update(0, parlour); run(b.f, 3, parlour);
    expect(a.voice.fixed.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z])).toEqual(b.voice.fixed.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z]));
    expect(a.voice.fixed.every((s) => s.fl === 0)).toBe(true); expect(a.f.out.cold).toBe(b.f.out.cold);
    expect(eveningOf(NOONY)).toBe(0); expect(eveningOf(NIGHTLY)).toBe(1); expect(eveningOf(null)).toBe(0);
  });
  it('the voice\'s points draw the fixed slots (one pooled Points, same arrays), none when nothing is lit', () => {
    const { voice, f } = mk({}); f.update(0, parlour);
    expect(voice.points.geometry.attributes.position.count).toBe(VX.n.high + VX.fixed.high + VX.wonder.high + VX.nooks.high);
    voice.update(0.1, parlour, null, null); expect(voice.points.visible).toBe(true);
    const off = mk({ fest: null }); off.f.update(0, parlour); off.night.night = 0; off.f.update(0.1, parlour); off.voice.update(0.1, parlour, null, null); expect(off.voice.points.visible).toBe(false);
    voice.dispose();
  });
  it('the grate\'s embers glow on a cold evening (winter, autumn or snow), never in summer, holiday or not', () => {
    for (const [season, want] of [[0, true], [3, true], [1, false], [2, false]]) { const { f } = mk({ season, fest: null }); f.update(0, parlour); expect(f.out.cold > 0).toBe(want); }
    const snow = mk({ season: 2, fest: null, mood: { snow: 1 } }); snow.f.update(0, parlour); expect(snow.f.out.cold).toBeGreaterThan(0);
    const day = mk({ season: 0, fest: null, part: NOONY }); day.f.update(0, parlour); expect(day.f.out.cold).toBe(0);
    const still = mk({ season: 0, fest: null, part: NOONY, reducedMotion: true }); still.f.update(0, parlour); expect(still.f.out.cold).toBe(0.7); // the same at every hour
  });
  it('sitting by the fire makes it crackle louder, standing about does not; a meow by the clock ticks faster for a few seconds', () => {
    const { f, cosy } = mk({}); const grate = { x: FIRE.x - 1.5, y: 0, z: FIRE.z };
    run(f, 0.8, grate); expect(cosy.fire).toBeLessThan(1.1); run(f, 4, grate); expect(cosy.fire).toBeGreaterThan(1.9);
    run(f, 3, { x: 0, y: 0, z: 10 }); expect(cosy.fire).toBeLessThan(1.2);
    const walker = mk({}); for (let i = 0; i < 40; i++) walker.f.update(0.1, { x: FIRE.x - 1.5 + 0.1 * (i % 2 ? 1 : -1) * 3, y: 0, z: FIRE.z }); expect(walker.cosy.fire).toBeLessThan(1.3);
    const m = mk({}); run(m.f, 0.5, { x: -2.9, y: 0, z: 4 }); m.voice.meow(); m.voice.step(0.1, { x: -2.9, y: 0, z: 4 }, null, { x: 0, z: 1 }); run(m.f, 0.3, { x: -2.9, y: 0, z: 4 });
    expect(m.cosy.tick).toBe(FESTIVE.tickFaster); run(m.f, FESTIVE.tickFor + 2.5, { x: -2.9, y: 0, z: 4 }); expect(m.cosy.tick).toBe(1);
    const far = mk({}); far.voice.meow(); far.voice.step(0.1, { x: 30, y: 0, z: 9 }, null, { x: 0, z: 1 }); run(far.f, 1, { x: 30, y: 0, z: 9 }); expect(far.cosy.tick).toBe(1);
  });
  it('the housesound reads the cosy numbers: the clock ticks faster and the fire pops louder, only while they are raised', () => {
    const ticks = (cosy, secs = 6) => { const { audio, said } = mkAudio(); const s = createHouseSound(audio, { clock: HOUSE_FINDS.find((x) => x.id === 'clock'), stairs: P.stairs, attic: null, cosy }); const c = HOUSE_FINDS.find((x) => x.id === 'clock'); for (let i = 0; i < secs * 10; i++) s.update(0.1, i / 10, { x: c.x + 1.5, y: 0, z: c.z + 1.5 }); return said.filter((x) => x[0] === 'tick').length; };
    expect(ticks({ fire: 1, tick: 3 })).toBeGreaterThan(ticks({ fire: 1, tick: 1 }) * 2); expect(ticks(null)).toBe(ticks({ fire: 1, tick: 1 }));
    const pops = (cosy) => { const { audio, said } = mkAudio(); const s = createHouseSound(audio, { clock: null, stairs: P.stairs, attic: null, fire: { x: FIRE.x, z: FIRE.z }, cosy }); for (let i = 0; i < 100; i++) s.update(0.1, i / 10, { x: FIRE.x - 3, y: 0, z: FIRE.z }); return Math.max(...said.filter((x) => x[0] === 'tick').map((x) => x[1])); };
    expect(pops({ fire: 2.1, tick: 1 })).toBeGreaterThan(pops({ fire: 1, tick: 1 })); expect(pops({ fire: 4, tick: 1 })).toBeLessThanOrEqual(1);
  });
  it('the sofa cat purrs, softly, only when she is close at night, once every few seconds; never by day; never past two sounds at once', () => {
    const near = { x: FESTIVE.sofaCat.x, y: 0, z: FESTIVE.sofaCat.z + 1.4 };
    const a = mkAudio(); const n = mk({ audio: a.audio }); run(n.f, 20, near); const purrs = a.said.filter((s) => s[0] === 'purr'); expect(purrs.length).toBeGreaterThanOrEqual(2); expect(purrs.length).toBeLessThanOrEqual(3); expect(purrs[0][1]).toBeLessThan(2);
    const day = mkAudio(); const d = mk({ audio: day.audio }); d.night.night = 0.1; run(d.f, 20, near); expect(day.said.filter((s) => s[0] === 'purr')).toEqual([]);
    const far = mkAudio(); const e = mk({ audio: far.audio }); run(e.f, 20, { x: 8, y: 0, z: 8 }); expect(far.said.filter((s) => s[0] === 'purr')).toEqual([]);
    const up = mkAudio(); const u = mk({ audio: up.audio }); run(u.f, 20, { ...near, y: 2.4 }); expect(up.said.filter((s) => s[0] === 'purr')).toEqual([]);
    const cap = mkAudio(); const c = mk({ audio: cap.audio }); c.f.force('carol'); c.f.state.purrAt = -99; run(c.f, 0.3, near); c.f.state.purrAt = -99; run(c.f, 0.3, near); c.f.state.purrAt = -99; run(c.f, 0.3, near); // the carol (7.5 s) and one purr fill the two places
    expect(cap.said.length).toBeLessThanOrEqual(2);
  });
  it('a few bars of music-box notes drift from the piano on a rare evening, once a walk; not by day, not far away, not muted, not on a dull evening', () => {
    expect(carolKey).toBeGreaterThan(0); expect(dullKey).toBeGreaterThan(0);
    const piano = { x: FESTIVE.piano.x, y: 0, z: FESTIVE.piano.z - 1.5 };
    const a = mkAudio(); const n = mk({ audio: a.audio, dayKey: carolKey }); run(n.f, FESTIVE.carolWait - 1, piano); expect(a.said.filter((s) => s[0] === 'tune')).toEqual([]); run(n.f, 3, piano);
    const t = a.said.filter((s) => s[0] === 'tune'); expect(t.length).toBe(1); expect(t[0][1]).toBe(CAROL.length); expect(t[0][2]).toBeLessThan(0.35); run(n.f, 30, piano); expect(a.said.filter((s) => s[0] === 'tune').length).toBe(1);
    expect(CAROL[CAROL.length - 1].at + CAROL[CAROL.length - 1].dur).toBeLessThan(9);
    const dayA = mkAudio(); run(mk({ audio: dayA.audio, dayKey: carolKey, part: NOONY }).f, 20, piano); expect(dayA.said.filter((s) => s[0] === 'tune')).toEqual([]);
    const farA = mkAudio(); run(mk({ audio: farA.audio, dayKey: carolKey }).f, 20, { x: 40, y: 0, z: 9 }); expect(farA.said).toEqual([]);
    const dullA = mkAudio(); run(mk({ audio: dullA.audio, dayKey: dullKey }).f, 20, piano); expect(dullA.said.filter((s) => s[0] === 'tune')).toEqual([]);
    const muted = { isMuted: () => true, playTune: () => { throw new Error('muted'); }, purr: () => { throw new Error('muted'); } }; for (const audio of [muted, {}, null]) expect(() => { const m = mk({ audio, dayKey: carolKey }); run(m.f, 20, piano); m.f.force('carol'); run(m.f, 20, { x: FESTIVE.sofaCat.x, y: 0, z: FESTIVE.sofaCat.z + 1 }); }).not.toThrow();
    const still = mkAudio(); const s = mk({ audio: still.audio, dayKey: carolKey, reducedMotion: true }); run(s.f, 8, piano); expect(still.said.filter((x) => x[0] === 'tune').length).toBe(1); // a sound only
  });
  it('the shader carries the new pieces and one extra uniform', () => {
    for (const w of ['uFest.x', 'uFest.y', 'uFest.z', 'uBreeze']) expect(STORY_FUNCS).toContain(w);
    const glow = readSource('src/world/houseglow.js'); expect(glow).toContain('uniform vec3 uFest;');
  });
});

// ───────────────────────────── pass 12: sound beds and the wonder room ─────────────────────────────
describe("pass 12: sound beds and the wonder room", () => {
  const NIGHTLY = dayPart(22), NOONY = dayPart(12);
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: (v) => said.push(['tick', v]), peep: (v) => said.push(['peep', v]), playTune: (n, v) => said.push(['tune', n.length, v, n[0].freq]) } }; };
  const at = (h) => () => new Date(2026, 10, 21, Math.floor(h), (h % 1) * 60);
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const w = createHouseWonder({ voice, part: NIGHTLY, dayKey: 3, now: at(7.5), ...o }); return { voice, w }; };
  const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) u.update(dt, cat); };
  const heart = (id) => { const b = BEDS12.find((x) => x.id === id); return { x: b.x, y: b.y, z: b.z }; };
  const inRoom = { x: 46.4, y: 4.2, z: -8.0 };
  const inAttic = { x: -19.5, y: 4.2, z: -10 };
  const dayKeyYes = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 21, 0x7c21) < WONDER.beam.chance) return k; return -1; })();
  const dayKeyNo = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 21, 0x7c21) >= WONDER.beam.chance) return k; return -1; })();
  const lit = (v) => v.wonder.filter((s) => s.on > 0 && s.g > 0);
  it('the plan fits the voice\'s wonder slots on every rung, and the voice draws them in the same pooled Points', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      const plan = wonderPlan(rung); expect(plan.length).toBeGreaterThan(30);
      const v = createHouseVoice({ low: rung === 1, lite: rung === 2 }); expect(v.wonder.length).toBe(VX.wonder[name]);
      const { w } = mk({ low: rung === 1, lite: rung === 2 }); expect(w.state.placed).toBeLessThanOrEqual(VX.wonder[name]); expect(w.state.placed).toBeGreaterThanOrEqual(Math.min(plan.length, VX.wonder[name]) - 0);
    }
    expect(wonderPlan(0).length).toBeLessThanOrEqual(VX.wonder.high);
    const { voice, w } = mk(); w.update(0.1, inRoom); expect(voice.points.geometry.attributes.position.count).toBe(VX.n.high + VX.fixed.high + VX.wonder.high + VX.nooks.high);
    voice.update(0.1, inRoom, null, null); expect(voice.points.visible).toBe(true); voice.dispose();
  });
  it('the room shows only while she is in it: a mobile, toys, stars, a moon and fairy lights; nothing from the lawn, the kids\' room or another floor', () => {
    const { voice, w } = mk({ reducedMotion: true });
    for (const c of [{ x: 46.4, y: 2.4, z: 6 }, { x: 10, y: 0, z: 5 }, { x: 46.4, y: 0, z: -8 }]) { w.update(0.1, c); expect(lit(voice).length).toBe(0); }
    w.update(0.1, inRoom); const kinds = new Set(w.slots.filter((s) => s.f.on > 0 && s.f.g > 0).map((s) => s.kind));
    for (const k of ['mobile', 'charm', 'toy', 'star', 'moon', 'fairy', 'string', 'shine']) expect(kinds.has(k)).toBe(true);
    for (const k of ['hub', 'web', 'body', 'beam']) expect(kinds.has(k)).toBe(false);
    for (const s of w.slots.filter((x) => x.f.on > 0)) { expect(Number.isFinite(s.f.x + s.f.y + s.f.z)).toBe(true); expect(s.f.y).toBeGreaterThan(4.2 - 0.01); }
  });
  it('the mobile turns slowly, the stars twinkle, the toys rock when she passes (the gold one jingles); under reduced motion all stand still and are the same at every hour', () => {
    const a = mk({ part: NOONY }); const b = mk({ part: NIGHTLY });
    a.w.update(0.1, inRoom); run(a.w, 4, inRoom); const x0 = a.w.slots.find((s) => s.kind === 'charm').f.x; run(a.w, 3, inRoom); expect(a.w.slots.find((s) => s.kind === 'charm').f.x).not.toBe(x0);
    const star = a.voice.wonder[a.w.slots.findIndex((s) => s.kind === 'star')]; expect(star.fl).toBeGreaterThan(0.3);
    const stars = (m) => m.w.slots.filter((s) => s.kind === 'star').map((s) => s.f.g); b.w.update(0.1, inRoom); run(b.w, 3, inRoom); expect(Math.max(...stars(b))).toBeGreaterThan(Math.max(...stars(a))); // brighter after dark
    const jingle = mkAudio(); const t = mk({ audio: jingle.audio }); const bell = WONDER.toys[2]; const pos = { x: bell.x + 0.5, y: 4.2, z: bell.z };
    run(t.w, 0.5, { x: 46.4, y: 4.2, z: -10.5 }); const rest = t.w.toys[2].ox; for (let i = 0; i < 12; i++) t.w.update(0.1, pos);
    expect(Math.abs(t.w.toys[2].ox)).toBeGreaterThan(0.02); expect(t.w.toys[2].ox).toBeLessThan(rest); expect(jingle.said.filter((s) => s[0] === 'tune').length).toBe(1);
    run(t.w, 6, { x: 46.4, y: 4.2, z: -10.5 }); expect(Math.hypot(t.w.toys[2].ox, t.w.toys[2].oz)).toBeLessThan(0.02);
    const r1 = mk({ reducedMotion: true, part: NOONY }), r2 = mk({ reducedMotion: true, part: NIGHTLY, now: at(23) });
    r1.w.update(0.1, inRoom); run(r1.w, 3, inRoom); r2.w.update(0.1, inRoom); run(r2.w, 3, inRoom); run(r2.w, 3, { x: bell.x + 0.5, y: 4.2, z: bell.z });
    const snap = (m) => m.voice.wonder.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size]); expect(snap(r1)).toEqual(snap(r2)); expect(r1.voice.wonder.every((s) => s.fl === 0)).toBe(true);
  });
  it('the attic window: a web with dew (brightest in the morning, one level under reduced motion), and a friendly spider that comes out to wave, once in a while, never under reduced motion', () => {
    expect(dewOf(8)).toBeGreaterThan(dewOf(15)); expect(dewOf(8)).toBeGreaterThan(dewOf(23)); expect(dewOf(7)).toBeGreaterThan(0.25);
    const m = mk({ now: at(8), dayKey: dayKeyNo }); m.w.update(0.1, inAttic); const webs = m.w.slots.filter((s) => s.kind === 'web' && s.f.on > 0 && s.f.g > 0); expect(webs.length).toBeGreaterThan(10);
    const dews = m.w.slots.filter((s) => s.kind === 'dew'); expect(dews.length).toBeGreaterThan(3); expect(Math.max(...dews.map((s) => s.f.g))).toBeGreaterThan(0.5);
    const noon = mk({ now: at(15), dayKey: dayKeyNo }); noon.w.update(0.1, inAttic); expect(Math.max(...noon.w.slots.filter((s) => s.kind === 'dew').map((s) => s.f.g))).toBeLessThan(0.3);
    expect(m.w.out.spider).toBe(0); const near = { x: -22, y: 4.2, z: -11 }; run(m.w, WONDER.spider.wait + 1, near);
    expect(m.w.state.spiders).toBe(1); run(m.w, 4, near); expect(m.w.out.spider).toBeGreaterThan(0.9);
    const show = m.w.slots.filter((s) => ['body', 'eye', 'leg', 'thread'].includes(s.kind) && s.f.on > 0 && s.f.g > 0).map((s) => s.kind); expect(show.filter((k) => k === 'eye').length).toBe(2); expect(show).toContain('leg'); expect(show).toContain('body');
    const body = m.w.slots.find((s) => s.kind === 'body').f; expect(body.y).toBeGreaterThan(5.4); expect(body.y).toBeLessThan(6.5); // by the glass, never down by the floor or at her face
    run(m.w, 6, near); expect(m.w.out.spider).toBe(0); run(m.w, 30, near); expect(m.w.state.spiders).toBe(1); // it goes home, and waits a good while
    const far = mk({ dayKey: dayKeyNo }); run(far.w, 30, { x: -15, y: 4.2, z: -7 }); expect(far.w.state.spiders).toBe(0);
    const a = mk({ reducedMotion: true, now: at(8), dayKey: dayKeyNo }), b = mk({ reducedMotion: true, now: at(15), dayKey: dayKeyNo, part: NOONY });
    run(a.w, 8, near); run(b.w, 8, near); expect(a.w.state.spiders).toBe(0); const snap = (q) => q.voice.wonder.map((s) => [s.on, s.g, s.x, s.y, s.z]); expect(snap(a)).toEqual(snap(b));
  });
  it('a rare sunbeam: on about one day in four, the first time she settles in the attic, with motes and one soft chime; none the other days; a sound only under reduced motion; once a walk', () => {
    expect(dayKeyYes).toBeGreaterThan(0); expect(dayKeyNo).toBeGreaterThan(0); expect(beamDay(dayKeyYes)).toBe(true); expect(beamDay(dayKeyNo)).toBe(false);
    const a = mkAudio(); const m = mk({ audio: a.audio, dayKey: dayKeyYes }); run(m.w, WONDER.beam.wait - 1, inAttic); expect(m.w.out.beam).toBe(0); run(m.w, 3, inAttic);
    expect(m.w.state.beamAge).toBeGreaterThan(0); expect(m.w.out.beam).toBeGreaterThan(0); expect(a.said.filter((s) => s[0] === 'tune' && s[3] === 1760).length).toBe(1);
    run(m.w, 5, inAttic); expect(m.w.out.beam).toBeGreaterThan(0.9); expect(m.w.slots.filter((s) => s.kind === 'beam' && s.f.g > 0).length).toBeGreaterThan(2); expect(m.w.state.motes).toBeGreaterThan(5); expect(m.voice.live()).toBeGreaterThan(2);
    run(m.w, WONDER.beam.len, inAttic); expect(m.w.out.beam).toBe(0); expect(m.w.slots.filter((s) => s.kind === 'beam' && s.f.g > 0).length).toBe(0); run(m.w, 40, inAttic); expect(a.said.filter((s) => s[0] === 'tune' && s[3] === 1760).length).toBe(1);
    const dull = mkAudio(); run(mk({ audio: dull.audio, dayKey: dayKeyNo }).w, 30, inAttic); expect(dull.said.filter((s) => s[3] === 1760)).toEqual([]);
    const still = mkAudio(); const s = mk({ audio: still.audio, dayKey: dayKeyYes, reducedMotion: true }); run(s.w, 12, inAttic); expect(still.said.filter((x) => x[3] === 1760).length).toBe(1); expect(s.w.out.beam).toBe(0); expect(s.w.state.motes).toBe(0); expect(s.voice.live()).toBe(0);
    for (const audio of [{ isMuted: () => true, playTune: () => { throw new Error('muted'); } }, {}, null]) expect(() => run(mk({ audio, dayKey: dayKeyYes }).w, 12, inAttic)).not.toThrow();
    const night = mk({ dayKey: dayKeyYes, part: NIGHTLY }); run(night.w, 8, inAttic); expect(night.w.slots.find((s) => s.kind === 'beam').f.rgb[2]).toBeGreaterThan(night.w.slots.find((s) => s.kind === 'beam').f.rgb[0]); // a pale moonbeam
  });
  it('the sound beds: each room has its own, they fade slowly, the rooms together are never louder than one, one event at a time, and none while muted', () => {
    const solo = (id, secs = 60, extra = {}) => { const a = mkAudio(); const b = createHouseBeds({ audio: a.audio, rhythm: rhythm(NOONY), ...extra }); for (let i = 0; i < secs * 10; i++) b.update(0.1, heart(id)); return { a, b }; };
    for (const bed of BEDS12) { const { a, b } = solo(bed.id, 90); expect(a.said.length, bed.id).toBeGreaterThan(2); expect(b.out.gains[BEDS12.indexOf(bed)]).toBeGreaterThan(0.9); }
    const lull = solo('lullaby', 90).a.said.filter((s) => s[1] === 11); expect(lull.length).toBeGreaterThanOrEqual(1); expect(lull[0][2]).toBeLessThan(0.16); // very faint
    const drip = solo('drip', 30).a.said; expect(drip.every((s) => s[0] === 'tune' && s[2] <= 0.22)).toBe(true);
    const far = mkAudio(); const fb = createHouseBeds({ audio: far.audio }); for (let i = 0; i < 600; i++) fb.update(0.1, { x: 30, y: 0, z: -14 }); expect(far.said).toEqual([]); // outside every room
    const x = createHouseBeds({ audio: mkAudio().audio }); x.update(0.1, heart('hearth')); const g1 = x.out.gains[2]; expect(g1).toBeLessThan(0.2); for (let i = 0; i < 5; i++) x.update(0.1, heart('hearth')); expect(x.out.gains[2]).toBeGreaterThan(g1); expect(x.out.gains[2]).toBeLessThan(0.6); // a slow fade in
    const mid = { x: 22, y: 0, z: 7 }; const cap = createHouseBeds({ audio: mkAudio().audio }); for (let i = 0; i < 100; i++) cap.update(0.1, mid); expect(cap.out.total).toBeGreaterThan(0.2);
    const ev = mkAudio(); const e = createHouseBeds({ audio: ev.audio }); const times = []; let tNow = 0; const orig = ev.audio.playTune; ev.audio.playTune = (n, v) => { times.push(tNow); orig(n, v); }; ev.audio.tick = () => times.push(tNow);
    for (let i = 0; i < 1800; i++) { tNow += 0.1; e.update(0.1, mid); } const events = times.filter((t, i) => i === 0 || t !== times[i - 1]); for (let i = 1; i < events.length; i++) expect(events[i] - events[i - 1]).toBeGreaterThanOrEqual(SPACING - 1e-6); expect(events.length).toBeGreaterThan(3); // (a bed's clink and its clunk are one event)
    const muted = { isMuted: () => true, playTune: () => { throw new Error('muted'); }, tick: () => { throw new Error('muted'); }, peep: () => { throw new Error('muted'); } };
    for (const audio of [muted, {}, null]) expect(() => { const b = createHouseBeds({ audio }); for (let i = 0; i < 300; i++) b.update(0.1, heart('hearth')); }).not.toThrow();
  });
  it('the solarium has birds by day, crickets once it is dark, and hushes in rain; the same sounds at any hour of the system clock (it follows the house\'s rhythm only)', () => {
    const go = (part, extra = {}) => { const a = mkAudio(); const b = createHouseBeds({ audio: a.audio, rhythm: rhythm(part), ...extra }); for (let i = 0; i < 900; i++) b.update(0.1, heart('birds')); return a.said; };
    const day = go(NOONY), night = go(NIGHTLY), rain = go(NOONY, { rain: true });
    expect(day.filter((s) => s[0] === 'peep').length).toBeGreaterThan(5); expect(night.filter((s) => s[0] === 'peep').length).toBe(0); expect(night.filter((s) => s[0] === 'tick').length).toBeGreaterThan(5);
    expect(rain.filter((s) => s[0] === 'peep').length).toBe(0);
  });
  it('the polish: the menorah\'s flames and glow are much bigger, the shader\'s diary, jigsaw and night-light stars are bolder', () => {
    const flames = menorahSlots(3).filter((s) => s.size === 0.78 && s.g > 0); expect(flames.length).toBe(4); expect(menorahSlots(3)[0].size).toBeGreaterThan(1.9); expect(menorahSlots(1).length).toBe(19);
    for (const w of ['step(.72,h)', 'step(.74,h)', 'uNight*2.1', 'vec3(.98,.94,.8)']) expect(STORY_FUNCS).toContain(w);
  });
});

// ───────────────────────────── pass 13: fish tank, bath bubbles, bookworm, paper plane, cellar friend ─────────────────────────────
describe("pass 13: fish tank, bath bubbles, bookworm, paper plane, cellar friend", () => {
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, ...o }); return { voice, n }; };
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push([1, v, 0]), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const lit = (v) => v.nooks.filter((s) => s.on > 0 && s.g > 0);
  const kinds = (n) => new Set(n.slots.filter((s) => s.f.on > 0 && s.f.g > 0).map((s) => s.kind));
  const keyWhere = (fn) => { for (let k = 1; k < 600; k++) if (fn(k)) return k; return -1; };
  const planeYes = keyWhere((k) => hash01(k, 31, 0x6b13) < NOOKS.plane.chance), planeNo = keyWhere((k) => hash01(k, 31, 0x6b13) >= NOOKS.plane.chance);
  const friendYes = keyWhere((k) => hash01(k, 33, 0x6b13) < NOOKS.friend.chance), friendNo = keyWhere((k) => hash01(k, 33, 0x6b13) >= NOOKS.friend.chance);
  const atTank = { x: 18, y: 0, z: 10.2 }, atBath = { x: 40.5, y: 2.4, z: -0.3 }, atLib = { x: -12.5, y: 0, z: 6 }, inHall = { x: 0, y: 0, z: 8 }, inCellar = { x: 24.4, y: -1.8, z: -4 }, nowhere = { x: 60, y: 0, z: 30 };
  it('each nook shows only near it, on its own floor, and everything is finite', () => {
    const { voice, n } = mk({ dayKey: planeNo });
    n.update(0.1, nowhere); expect(lit(voice).length).toBe(0);
    n.update(0.1, atTank); expect(kinds(n).has('fishBody')).toBe(true); expect(kinds(n).has('bathBubble')).toBe(false);
    run(n, 4, { ...atTank, y: 2.4 }); expect(kinds(n).has('fishBody')).toBe(false);
    n.update(0.1, atBath); expect(kinds(n).has('bathBubble')).toBe(true);
    n.update(0.1, atLib); run(n, 20, atLib); expect(n.out.worm).toBeGreaterThan(0.9);
    for (const s of n.slots.filter((x) => x.f.on > 0)) expect(Number.isFinite(s.f.x + s.f.y + s.f.z + s.f.g + s.f.size)).toBe(true);
  });
  it('the fish swims to the glass in front of her and its tail trails; bubbles rise in a loop and are brighter mid-way than at either end', () => {
    const { n } = mk(); run(n, 3, { ...atTank, x: 17.7 }); const body = n.slots.find((s) => s.kind === 'fishBody').f; const T = NOOKS.tank;
    run(n, 4, { ...atTank, x: 17.7 }); expect(body.x).toBeCloseTo(17.7, 1); expect(body.z).toBeLessThan(T.z); expect(body.y).toBeGreaterThan(0.6); expect(body.y).toBeLessThan(1.1);
    const tail = n.slots.find((s) => s.kind === 'fishTail').f; run(n, 4, { ...atTank, x: 18.3 }); expect(tail.x).toBeLessThan(n.slots.find((s) => s.kind === 'fishBody').f.x);
    const bub = n.slots.filter((s) => s.kind === 'tankBubble'); const ys = []; for (let i = 0; i < 30; i++) { n.update(0.1, atTank); ys.push(bub[0].f.y); }
    expect(Math.max(...ys)).toBeGreaterThan(Math.min(...ys) + 0.2); for (const b of bub) { expect(b.f.y).toBeGreaterThanOrEqual(0.69); expect(b.f.y).toBeLessThanOrEqual(1.08); }
  });
  it('soap bubbles float up from the bath, and one pops with a tiny pip when she is near; far away it is silent', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio }); run(n, 40, atBath); expect(n.state.pops).toBeGreaterThan(2); expect(a.said.every((s) => s[1] <= 0.08)).toBe(true);
    const bub = n.slots.filter((s) => s.kind === 'bathBubble'); expect(bub.length).toBe(6); for (const b of bub) { expect(b.f.y).toBeGreaterThanOrEqual(2.4 + 0.6); expect(b.f.y).toBeLessThanOrEqual(2.4 + 2.2); }
    const far = mkAudio(); const f = mk({ audio: far.audio }); run(f.n, 40, { x: 44, y: 2.4, z: 7 }); expect(far.said).toEqual([]);
  });
  it('the bookworm comes out along the top of the bookcase now and then and goes back in', () => {
    const { n } = mk(); const W = NOOKS.worm; run(n, W.out - 2, atLib); expect(n.out.wormOut).toBe(0); expect(n.slots.filter((s) => s.kind === 'worm' && s.f.g > 0).length).toBe(0);
    run(n, 8, atLib); expect(n.out.wormOut).toBeGreaterThan(0.9); const live = n.slots.filter((s) => s.kind === 'worm' && s.f.g > 0); expect(live.length).toBeGreaterThanOrEqual(3);
    for (const s of live) { expect(s.f.y).toBeGreaterThan(2.25); expect(s.f.y).toBeLessThan(2.6); } expect(n.slots.filter((s) => s.kind === 'wormEye' && s.f.g > 0).length).toBe(2);
    run(n, W.len + 2, atLib); expect(n.slots.filter((s) => s.kind === 'worm' && s.f.g > 0).length).toBe(0); run(n, W.cycle, atLib); expect(n.state.worms).toBeGreaterThanOrEqual(1);
  });
  it('a paper plane: one day in three, once, after she has been in the hall a moment; it glides, lands on the rug and lies a while, then goes; none the other days; a whoosh', () => {
    expect(planeYes).toBeGreaterThan(0); expect(planeNo).toBeGreaterThan(0); expect(planeDay(planeYes)).toBe(true); expect(planeDay(planeNo)).toBe(false);
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: planeYes }); run(n, NOOKS.plane.wait - 1, inHall); expect(n.state.planes).toBe(0); run(n, 2, inHall); expect(n.state.planes).toBe(1); expect(a.said.filter((v) => v[1] >= 0.06).length).toBe(1);
    run(n, 3, inHall); const parts = n.slots.filter((s) => s.kind.startsWith('plane') && s.f.g > 0); expect(parts.length).toBe(4); for (const s of parts) { expect(s.f.y).toBeGreaterThan(0); expect(s.f.y).toBeLessThan(2.1); }
    run(n, NOOKS.plane.len, inHall); const end = planeAt(1); const body = n.slots.find((s) => s.kind === 'planeBody').f; expect(body.x).toBeCloseTo(end.x, 1); expect(body.y).toBeLessThan(0.3); expect(body.g).toBeGreaterThan(0.9);
    run(n, NOOKS.plane.rest + NOOKS.plane.fade + 1, inHall); expect(n.slots.filter((s) => s.kind.startsWith('plane') && s.f.g > 0).length).toBe(0); run(n, 60, inHall); expect(n.state.planes).toBe(1);
    const no = mk({ dayKey: planeNo }); run(no.n, 30, inHall); expect(no.n.state.planes).toBe(0); const far = mk({ dayKey: planeYes }); run(far.n, 30, nowhere); expect(far.n.state.planes).toBe(0);
    for (const u of [0, 0.3, 0.7, 1]) { const p = planeAt(u); expect(p.x).toBeGreaterThan(-4); expect(p.x).toBeLessThan(4); expect(p.z).toBeGreaterThan(2); expect(p.z).toBeLessThan(12); expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(1, 5); }
  });
  it('a shy friend in the cellar: about two days in five, when she has been there a moment; a face, two eyes that blink twice, one soft mew; ducks away; once', () => {
    expect(friendDay(friendYes)).toBe(true); expect(friendDay(friendNo)).toBe(false);
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: friendYes }); run(n, NOOKS.friend.wait + 1, inCellar); expect(n.state.friends).toBe(1);
    run(n, 2, inCellar); expect(n.out.friendUp).toBeGreaterThan(0.9); expect(n.slots.filter((s) => s.kind.startsWith('friend') && s.f.g > 0).length).toBeGreaterThanOrEqual(3);
    const face = n.slots.find((s) => s.kind === 'friendFace').f; expect(face.y).toBeGreaterThan(NOOKS.friend.top - 0.1); expect(face.y).toBeLessThan(NOOKS.friend.top + 0.5);
    let blinks = 0, was = true; const eye = n.slots.find((s) => s.kind === 'friendEye'); for (let i = 0; i < 100; i++) { n.update(0.1, inCellar); const on = eye.f.g > 0; if (was && !on && n.out.friendUp > 0.5) blinks++; was = on; } expect(blinks).toBe(2);
    run(n, NOOKS.friend.len, inCellar); expect(n.slots.filter((s) => s.kind.startsWith('friend') && s.f.g > 0).length).toBe(0); run(n, 60, inCellar); expect(n.state.friends).toBe(1); expect(a.said.filter((v) => v[1] >= 0.06).length).toBe(1);
    const no = mk({ dayKey: friendNo }); run(no.n, 30, inCellar); expect(no.n.state.friends).toBe(0);
  });
  it('reduced motion: everything stands still and is the same at every hour and date; no plane, no friend, no sound from a plane', () => {
    const a = mk({ reducedMotion: true, dayKey: planeYes }), b = mk({ reducedMotion: true, dayKey: friendYes });
    const spots = [atTank, atBath, atLib, inHall, inCellar]; const snap = (m) => { const out = []; for (const c of spots) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return out; };
    expect(snap(a)).toEqual(snap(b)); expect(a.n.state.planes).toBe(0); expect(b.n.state.friends).toBe(0); expect(a.voice.nooks.every((s) => s.fl === 0)).toBe(true);
    const k = mk({ reducedMotion: true }); run(k.n, 2, atLib); expect(k.n.out.wormOut).toBeGreaterThan(0.5); k.n.force('plane'); expect(k.n.state.planes).toBe(0);
  });
  it('lite and low draw fewer slots; the audio is optional-safe (muted, stubbed, missing) and never louder than a whisper', () => {
    for (const o of [{ lite: true }, { low: true }]) { const m = mk(o); for (const c of [atTank, atBath, atLib, inHall, inCellar]) run(m.n, 12, c); expect(() => lit(m.voice)).not.toThrow(); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: planeYes }); run(m.n, 20, inHall); m.n.force('friend'); run(m.n, 12, inCellar); run(m.n, 40, atBath); }).not.toThrow();
    }
    const a = mkAudio(); const m = mk({ audio: a.audio, dayKey: planeYes }); run(m.n, 20, inHall); run(m.n, 30, atBath); run(m.n, 30, atTank); expect(a.said.every((s) => s[1] <= 0.1)).toBe(true);
  });
  it('the sounds are spaced (no two within the spacing) and force() sends the moments out for the picture page', () => {
    const a = mkAudio(); const times = []; const orig = a.audio.peep; let now = 0; a.audio.peep = (v) => { times.push(now); orig(v); };
    const { n } = mk({ audio: a.audio, dayKey: planeYes }); for (let i = 0; i < 1200; i++) { now += 0.1; n.update(0.1, i < 300 ? inHall : atBath); }
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(NOOKS.spacing - 1e-6);
    const f = mk({ dayKey: planeNo }); f.n.update(0.1, inHall); f.n.force('plane', 3); f.n.update(0.1, inHall); expect(f.n.slots.find((s) => s.kind === 'planeBody').f.g).toBeGreaterThan(0);
  });
  it('the polish in pass 12: the mobile\'s charms, the stars and the spider read larger', async () => {
    const W = await import('../src/world/housewonder.js'); const p = W.wonderPlan(0);
    expect(p.find((s) => s.kind === 'charm').size).toBeGreaterThanOrEqual(0.9); expect(Math.min(...p.filter((s) => s.kind === 'star').map((s) => s.size))).toBeGreaterThanOrEqual(0.6);
    expect(p.find((s) => s.kind === 'body').size).toBeGreaterThanOrEqual(0.8); expect(p.filter((s) => s.kind === 'eye')[0].size).toBeGreaterThanOrEqual(0.24);
  });
  describe('the nooks never use playTune (the clock\'s strike and a co-walk count it), on any date', () => {
    it.each([[2026, 10, 21], [2026, 10, 29], [2026, 11, 24]])('on %i-%i-%i every moment is silent on playTune', (y, mo, d) => {
      const dk = y * 400 + mo * 31 + d; let tunes = 0; const audio = { isMuted: () => false, peep: () => {}, playTune: () => { tunes++; } };
      for (const key of [dk, planeYes, friendYes]) { const m = mk({ audio, dayKey: key }); run(m.n, 12, inHall); m.n.force('plane'); m.n.force('friend'); run(m.n, 14, inCellar); run(m.n, 40, atBath); run(m.n, 40, atTank); run(m.n, 40, atLib); }
      expect(tunes).toBe(0);
    });
  });
});

// ───────────────────────────── pass 14: duck, ladybird, butterfly, jar of fireflies, hall rainbow ─────────────────────────────
describe("pass 14: duck, ladybird, butterfly, jar of fireflies, hall rainbow", () => {
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const keyWhere = (fn) => { for (let k = 1; k < 600; k++) if (fn(k)) return k; return -1; };
  const rainYes = keyWhere((k) => rainDay(k)), rainNo = keyWhere((k) => !rainDay(k)), planeNo = keyWhere((k) => !planeDay(k));
  const atBath = { x: 40.5, y: 2.4, z: -0.3 }, atTable = { x: 7, y: 0, z: -3.2 }, atSol = { x: 25, y: 0, z: 5 }, inCellar = { x: 27, y: -1.8, z: -4 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung (the pool is exactly that many points bigger) and the plane is about twice as large as before', () => {
    const p = nooksPlan(0); expect(p.find((s) => s.kind === 'planeBody').size).toBeGreaterThanOrEqual(1.2); expect(p.find((s) => s.kind === 'planeWing').size).toBeGreaterThanOrEqual(1.4); expect(p.find((s) => s.kind === 'planeNose').size).toBeGreaterThanOrEqual(0.75);
    for (const kind of ['duckBody', 'ladyBody', 'flyWing', 'jarFly', 'rain']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
  });
  it('each new thing shows only near it and on its own floor, with finite numbers', () => {
    const { n } = mk({ dayKey: planeNo });
    n.update(0.1, nowhere); expect(n.slots.filter((s) => s.f.on > 0).length).toBe(0);
    run(n, 3, atBath); expect(live(n, 'duck').length).toBe(3); run(n, 7, { ...atBath, y: 0 }); expect(live(n, 'duck').length).toBe(0);
    run(n, 3, atTable); expect(live(n, 'lady').length).toBe(2); run(n, 3, atSol); expect(live(n, 'fly').length).toBe(3);
    run(n, 3, inCellar); expect(live(n, 'jar').length).toBe(4);
    for (const s of n.slots.filter((x) => x.f.on > 0)) expect(Number.isFinite(s.f.x + s.f.y + s.f.z + s.f.g + s.f.size)).toBe(true);
  });
  it('the duck floats on the bath water and squeaks once, tiny, when she comes to the tub', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio }); run(n, 5, { x: 44, y: 2.4, z: 1 }); run(n, 3, atBath);
    const body = n.slots.find((s) => s.kind === 'duckBody').f, head = n.slots.find((s) => s.kind === 'duckHead').f;
    expect(body.y).toBeGreaterThan(2.4 + 0.55); expect(body.y).toBeLessThan(2.4 + 0.75); expect(head.y).toBeGreaterThan(body.y); expect(Math.abs(body.z - NOOKS.bath.z)).toBeLessThan(0.45);
    expect(n.state.squeaks).toBe(1); expect(a.said.every((v) => v <= 0.08)).toBe(true);
  });
  it('the ladybird walks the table top and stops while she is close', () => {
    const { n } = mk(); const b = n.slots.find((s) => s.kind === 'ladyBody').f; run(n, 3, { x: 12, y: 0, z: -3.2 }); const p1 = [b.x, b.z]; run(n, 5, { x: 12, y: 0, z: -3.2 }); expect(Math.hypot(b.x - p1[0], b.z - p1[1])).toBeGreaterThan(0.02);
    for (let i = 0; i < 80; i++) { n.update(0.1, { x: 12, y: 0, z: -3.2 }); expect(Math.abs(b.x - 9)).toBeLessThan(0.6); expect(Math.abs(b.z + 3.2)).toBeLessThan(0.35); expect(b.y).toBeGreaterThan(0.76); expect(b.y).toBeLessThan(0.9); }
    run(n, 2, atTable); const q = [b.x, b.z]; run(n, 5, atTable); expect([b.x, b.z]).toEqual(q);
  });
  it('the butterfly is in the solarium by day only, keeps in its room, and rests on the side table now and then', () => {
    const day = mk({ now: at(12) }), night = mk({ now: at(22) }); run(day.n, 3, atSol); run(night.n, 3, atSol);
    expect(live(day.n, 'fly').length).toBe(3); expect(live(night.n, 'fly').length).toBe(0);
    const w = day.n.slots.find((s) => s.kind === 'flyWing').f; let rested = false;
    for (let i = 0; i < 800; i++) { day.n.update(0.1, atSol); expect(w.x).toBeGreaterThan(22); expect(w.x).toBeLessThan(30); expect(w.z).toBeGreaterThan(2); expect(w.z).toBeLessThan(12); if (day.n.out.flyRest > 0.95) rested = true; }
    expect(rested).toBe(true);
  });
  it('the jar of fireflies glows on the crates, three small lights pulsing', () => {
    const { voice, n } = mk(); run(n, 3, inCellar); const fl = n.slots.filter((s) => s.kind === 'jarFly'); expect(fl.length).toBe(3); expect(n.slots.some((s) => s.kind === 'jarGlow' && s.f.g > 0)).toBe(true);
    for (const s of fl) { expect(s.f.fl).toBeGreaterThan(0.5); expect(Math.abs(s.f.x - NOOKS.jar.x)).toBeLessThan(0.15); expect(s.f.y).toBeGreaterThan(NOOKS.jar.y); expect(s.f.y).toBeLessThan(NOOKS.jar.y + 0.3); }
    expect(new Set(fl.map((s) => s.f.fw)).size).toBe(3); expect(voice.nooks.length).toBeGreaterThan(0);
  });
  it('a rainbow on the hall floor: one day in five, by day only, once, after a moment in the hall; none otherwise; a tiny pip', () => {
    expect(rainYes).toBeGreaterThan(0); expect(rainNo).toBeGreaterThan(0);
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: rainYes }); run(n, NOOKS.rain.wait - 1, inHall); expect(n.state.rains).toBe(0); run(n, 2, inHall); expect(n.state.rains).toBe(1);
    run(n, 4, inHall); const arcs = live(n, 'rain'); expect(arcs.length).toBe(5); expect(new Set(arcs.map((s) => s.f.rgb.join())).size).toBe(5); for (const s of arcs) { expect(s.f.y).toBeLessThan(0.1); expect(s.f.g).toBeLessThanOrEqual(0.76); expect(s.f.x).toBeGreaterThan(-1); expect(s.f.x).toBeLessThan(4); }
    run(n, NOOKS.rain.len + 1, inHall); expect(live(n, 'rain').length).toBe(0); run(n, 60, inHall); expect(n.state.rains).toBe(1); expect(a.said.every((v) => v <= 0.08)).toBe(true);
    const no = mk({ dayKey: rainNo }); run(no.n, 20, inHall); expect(no.n.state.rains).toBe(0);
    const dark = mk({ dayKey: rainYes, now: at(22) }); run(dark.n, 20, inHall); expect(dark.n.state.rains).toBe(0);
    const f = mk({ dayKey: rainNo }); f.n.update(0.1, inHall); f.n.force('rainbow', 5); f.n.update(0.1, inHall); expect(live(f.n, 'rain').length).toBe(5);
  });
  it('reduced motion: all of it stands still, the same at every hour and date, and no rainbow', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 2, atSol); expect(live(m.n, 'fly').length).toBe(3); expect(m.voice.nooks.every((s) => s.fl === 0)).toBe(true);
  });
  it('lite and low draw fewer slots, and the audio is optional-safe and never playTune', () => {
    for (const o of [{ lite: true }, { low: true }]) { const m = mk(o); for (const c of [atBath, atTable, atSol, inCellar, inHall]) run(m.n, 12, c); expect(live(m.n, 'rain').length).toBeGreaterThanOrEqual(0); }
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: rainYes }); run(m.n, 20, inHall); run(m.n, 20, atBath); run(m.n, 5, { x: 44, y: 2.4, z: 1 }); run(m.n, 5, atBath); }).not.toThrow();
    }
    const a = mkAudio(); const m = mk({ audio: a.audio, dayKey: rainYes }); run(m.n, 20, inHall); run(m.n, 8, { x: 44, y: 2.4, z: 1 }); run(m.n, 20, atBath); expect(a.said.length).toBeGreaterThan(0);
  });
  it('hash01 stays at or above 0 for the pass 14 salt', () => {
    expect(hash01(1, 35, 0x6b13)).toBeGreaterThanOrEqual(0);
  });
  STILL.push({ pass: 14, spots: [atBath, atTable, atSol, inCellar, inHall], secs: 6, a: [8, rainYes], b: [23, rainNo], counter: (s) => s.rains, quietHour: 12, quietKey: rainYes });
});

// ───────────────────────────── pass 15: bat, drip, snail, stair ball, marble ─────────────────────────────
describe("pass 15: bat, drip, snail, stair ball, marble", () => {
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const batYes = keyWhere(batDay), batNo = keyWhere((k) => !batDay(k)), ballYes = keyWhere(ballDay), ballNo = keyWhere((k) => !ballDay(k)), marbleYes = keyWhere(marbleDay), marbleNo = keyWhere((k) => !marbleDay(k));
  const inAttic = { x: -19, y: 4.2, z: -9 }, inCellar = { x: 23, y: -1.8, z: -6 }, inCounter = { x: 11, y: 0, z: -4.5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung and holds the new kinds', () => {
    const p = nooksPlan(0); for (const kind of ['batBody', 'batWing', 'batEye', 'dripDrop', 'dripRing', 'snailShell', 'snailBody', 'snailStalk', 'ballBody', 'ballStripe', 'marble', 'marbleGlint']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
    expect(batYes).toBeGreaterThan(0); expect(batNo).toBeGreaterThan(0); expect(ballYes).toBeGreaterThan(0); expect(marbleYes).toBeGreaterThan(0);
  });
  it('each thing shows only near it, on its own floor, with finite numbers', () => {
    const { n } = mk({ dayKey: batYes });
    n.update(0.1, nowhere); expect(n.slots.filter((s) => s.f.on > 0).map((s) => s.kind)).toEqual([]);
    run(n, 3, inAttic); expect(live(n, 'bat').length).toBeGreaterThanOrEqual(3); run(n, 8, { ...inAttic, y: 0 }); expect(live(n, 'bat').length).toBe(0);
    run(n, 3, inCellar); expect(live(n, 'drip').length).toBeGreaterThan(0); run(n, 3, inCounter); expect(live(n, 'snail').length).toBe(6);
    for (const s of n.slots.filter((x) => x.f.on > 0)) expect(Number.isFinite(s.f.x + s.f.y + s.f.z + s.f.g + s.f.size)).toBe(true);
  });
  it('the bat hangs under the rafter and stretches both wings wide now and then (rare days only)', () => {
    const a = mk({ dayKey: batYes }), none = mk({ dayKey: batNo }); run(a.n, 3, inAttic); run(none.n, 3, inAttic); expect(live(none.n, 'bat').length).toBe(0);
    const wings = a.n.slots.filter((s) => s.kind === 'batWing'), body = a.n.slots.find((s) => s.kind === 'batBody').f; let widest = 0, closed = 9;
    for (let i = 0; i < 600; i++) { a.n.update(0.1, inAttic); const w = Math.abs(wings[0].f.x - wings[1].f.x); widest = Math.max(widest, w); closed = Math.min(closed, w); }
    expect(widest).toBeGreaterThan(0.45); expect(closed).toBeLessThan(0.2); expect(body.y).toBeGreaterThan(4.2 + 1.3);
    const f = mk({ dayKey: batNo }); f.n.update(0.1, inAttic); f.n.force('bat', 1); run(f.n, 1, inAttic); expect(live(f.n, 'batEye').length).toBe(2);
  });
  it('the drip swells, falls to the floor and rings out, with one tiny tick', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio }); const drop = n.slots.find((s) => s.kind === 'dripDrop').f; let low = 9, high = -9, rings = 0;
    for (let i = 0; i < 160; i++) { n.update(0.1, inCellar); low = Math.min(low, drop.y); high = Math.max(high, drop.y); if (live(n, 'dripRing').length) rings++; }
    expect(high - low).toBeGreaterThan(1.2); expect(low).toBeLessThan(-1.8 + 0.2); expect(rings).toBeGreaterThan(5); expect(a.said.length).toBeGreaterThanOrEqual(2); expect(a.said.every((v) => v <= 0.08)).toBe(true);
  });
  it('the snail creeps along the counter shelf and draws its stalks in when she is close', () => {
    const { n } = mk(); const sh = n.slots.find((s) => s.kind === 'snailShell').f, st = n.slots.find((s) => s.kind === 'snailStalk').f; run(n, 3, inCounter); const x0 = sh.x; const far = st.y - sh.y;
    for (let i = 0; i < 400; i++) { n.update(0.1, inCounter); expect(Math.abs(sh.x - NOOKS.snail.x)).toBeLessThan(0.5); expect(sh.y).toBeGreaterThan(NOOKS.snail.y); }
    expect(Math.abs(sh.x - x0)).toBeGreaterThan(0.01);
    run(n, 3, { x: 10.9, y: 0, z: -6.4 }); expect(st.y - sh.y).toBeLessThan(far);
  });
  it('the ball bounces down the stair (the path falls from the top to the hall floor), rare, once, after a moment in the hall, with small ticks', () => {
    const o = ballAt(0), e = ballAt(1); expect(o.y).toBeGreaterThan(2.4); expect(e.y).toBeLessThan(0.3); expect(e.z).toBeGreaterThan(NOOKS.ball.z1); let peak = 0; for (let u = 0; u <= 1; u += 0.01) { const p = ballAt(u); expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); peak = Math.max(peak, p.y); }
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: ballYes }); run(n, NOOKS.ball.wait - 1, inHall); expect(n.state.balls).toBe(0); run(n, 2, inHall); expect(n.state.balls).toBe(1);
    run(n, 2, inHall); expect(live(n, 'ball').length).toBe(2); run(n, NOOKS.ball.len + NOOKS.ball.rest + 3, inHall); expect(live(n, 'ball').length).toBe(0); run(n, 60, inHall); expect(n.state.balls).toBe(1);
    expect(a.said.length).toBeGreaterThan(1); expect(a.said.every((v) => v <= 0.08)).toBe(true);
    const no = mk({ dayKey: ballNo }); run(no.n, 20, inHall); expect(no.n.state.balls).toBe(0);
    const f = mk({ dayKey: ballNo }); f.n.update(0.1, inHall); f.n.force('ball', 2); f.n.update(0.1, inHall); expect(live(f.n, 'ball').length).toBe(2);
  });
  it('the marble rolls out of the closet and stops: rare, once, a longer moment in the hall', () => {
    const { n } = mk({ dayKey: marbleYes }); run(n, NOOKS.marble.wait - 1, inHall); expect(n.state.marbles).toBe(0); run(n, 2, inHall); expect(n.state.marbles).toBe(1);
    const m = n.slots.find((s) => s.kind === 'marble').f; run(n, 0.5, inHall); const x1 = m.x; run(n, 4, inHall); expect(m.x).toBeGreaterThan(x1); const x2 = m.x; run(n, 2, inHall); expect(m.x).toBeCloseTo(x2, 5); expect(live(n, 'marble').length).toBe(2);
    run(n, 20, inHall); expect(live(n, 'marble').length).toBe(0); run(n, 60, inHall); expect(n.state.marbles).toBe(1);
    const no = mk({ dayKey: marbleNo }); run(no.n, 30, inHall); expect(no.n.state.marbles).toBe(0);
  });
  it('reduced motion: all of it stands still, the same at every hour and date; no bat, ball or marble', () => {
    const m = mk({ reducedMotion: true, dayKey: batYes }); run(m.n, 2, inAttic); expect(live(m.n, 'bat').length).toBe(0); run(m.n, 2, inCounter); expect(live(m.n, 'snail').length).toBe(6);
  });
  it('lite and low draw fewer slots; the audio is optional-safe and never playTune; things are bounded', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
    for (const o of [{ lite: true }, { low: true }]) { const m = mk({ ...o, dayKey: ballYes }); for (const c of [inAttic, inCellar, inCounter, inHall]) run(m.n, 12, c); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: ballYes }); run(m.n, 20, inHall); run(m.n, 20, inCellar); }).not.toThrow();
    }
    const m = mk({ dayKey: ballYes }); const len = m.voice.nooks.length; run(m.n, 200, inHall); expect(m.voice.nooks.length).toBe(len);
  });
  STILL.push({ pass: 15, spots: [inAttic, inCellar, inCounter, inHall], secs: 6, a: [8, batYes], b: [23, batNo], counter: (s) => s.balls + s.marbles, quietHour: 8, quietKey: ballYes });
});

// ───────────────────────────── pass 16: hummingbird, frog, pie, dust bunny ─────────────────────────────
describe("pass 16: hummingbird, frog, pie, dust bunny", () => {
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const batYes = keyWhere(batDay), frogYes = keyWhere(frogDay), frogNo = keyWhere((k) => !frogDay(k)), bunnyYes = keyWhere(bunnyDay), bunnyNo = keyWhere((k) => !bunnyDay(k));
  const inAttic = { x: -19, y: 4.2, z: -9 }, inSolarium = { x: 26, y: 0, z: 7 }, inBath = { x: 41, y: 2.4, z: -0.5 }, inKitchen = { x: 8, y: 0, z: -5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung and holds the new kinds', () => {
    const p = nooksPlan(0); for (const kind of ['batMid', 'batTip', 'hummerBody', 'hummerWing', 'hummerThroat', 'hummerBill', 'frogBody', 'frogEye', 'frogLeg', 'pieCrust', 'pieFill', 'pieSteam', 'bunnyBody', 'bunnyEye']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
    expect(batYes).toBeGreaterThan(0); expect(frogYes).toBeGreaterThan(0); expect(frogNo).toBeGreaterThan(0); expect(bunnyYes).toBeGreaterThan(0); expect(bunnyNo).toBeGreaterThan(0);
  });
  it('the drip and the snail are drawn about 1.5x larger than before (0.7 / 0.8)', () => {
    const p = nooksPlan(0); expect(p.find((s) => s.kind === 'dripDrop').size).toBeGreaterThanOrEqual(1.0); expect(p.find((s) => s.kind === 'snailShell').size).toBeGreaterThanOrEqual(1.0);
  });
  it('the bat opens a scalloped wing of three blobs a side, the tips drooping below the arm, and folds up again', () => {
    const { n } = mk({ dayKey: batYes }); const by = (k) => n.slots.filter((s) => s.kind === k).map((s) => s.f);
    run(n, 3, inAttic); expect(live(n, 'batMid').length).toBe(0); // folded: the arms are tucked in
    n.update(0.1, inAttic); let span = 0, drop = 0;
    for (let i = 0; i < 300; i++) { n.update(0.1, inAttic); const [a, b] = by('batTip'); if (a.on > 0) { span = Math.max(span, Math.abs(a.x - b.x)); drop = Math.max(drop, by('batWing')[0].y - a.y); } }
    expect(span).toBeGreaterThan(1.4); expect(drop).toBeGreaterThan(0.15); run(n, 10, inAttic); const open = live(n, 'batMid').length; expect(open === 0 || open === 2).toBe(true);
  });
  it('the hummingbird hovers at the plant, darts to the bird bath and back, by day only', () => {
    const day = mk({ now: at(12) }), dark = mk({ now: at(22) }); run(day.n, 3, inSolarium); run(dark.n, 3, inSolarium);
    expect(live(day.n, 'hummer').length).toBe(5); expect(live(dark.n, 'hummer').length).toBe(0);
    const body = day.n.slots.find((s) => s.kind === 'hummerBody').f, wing = day.n.slots.find((s) => s.kind === 'hummerWing').f; let xmin = 99, xmax = -99, wmin = 9, wmax = 0;
    for (let i = 0; i < 100; i++) { day.n.update(0.1, inSolarium); xmin = Math.min(xmin, body.x); xmax = Math.max(xmax, body.x); wmin = Math.min(wmin, wing.size); wmax = Math.max(wmax, wing.size); }
    expect(xmax - xmin).toBeGreaterThan(0.8); expect(wmax - wmin).toBeGreaterThan(0.1);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'hummer').length).toBe(0);
  });
  it('the frog hops across the bath mat in four hops with a tiny pip each, rare, once, after a moment in the bath', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: frogYes }); const body = n.slots.find((s) => s.kind === 'frogBody').f; run(n, NOOKS.frog.wait - 1, inBath); expect(n.state.frogs).toBe(0); run(n, 2, inBath); expect(n.state.frogs).toBe(1);
    let high = -9, low = 99; for (let i = 0; i < 80; i++) { n.update(0.1, inBath); high = Math.max(high, body.y); low = Math.min(low, body.y); }
    expect(high - low).toBeGreaterThan(0.12); expect(body.x).toBeGreaterThan(NOOKS.frog.x1 - 0.2); expect(live(n, 'frog').length).toBe(4); expect(a.said.length).toBeGreaterThanOrEqual(3); expect(a.said.every((v) => v <= 0.08)).toBe(true);
    run(n, NOOKS.frog.rest + NOOKS.frog.fade + 2, inBath); expect(live(n, 'frog').length).toBe(0); run(n, 60, inBath); expect(n.state.frogs).toBe(1);
    const no = mk({ dayKey: frogNo }); run(no.n, 20, inBath); expect(no.n.state.frogs).toBe(0);
    const f = mk({ dayKey: frogNo }); f.n.update(0.1, inBath); f.n.force('frog', 2); f.n.update(0.1, inBath); expect(live(f.n, 'frog').length).toBe(4);
  });
  it('the pie cools in the kitchen with three wisps of steam that rise and thin', () => {
    const { n } = mk(); run(n, 3, inKitchen); expect(live(n, 'pieCrust').length).toBe(1); const wisp = n.slots.find((s) => s.kind === 'pieSteam').f; let lo = 9, hi = -9;
    for (let i = 0; i < 40; i++) { n.update(0.1, inKitchen); lo = Math.min(lo, wisp.y); hi = Math.max(hi, wisp.y); } expect(hi - lo).toBeGreaterThan(0.3);
    run(n, 12, nowhere); expect(live(n, 'pie').length).toBe(0);
  });
  it('the dust bunny skitters across the hall in small hops, stops to look, and goes: rare, once, after a longer moment', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: bunnyYes }); const b = n.slots.find((s) => s.kind === 'bunnyBody').f; run(n, NOOKS.bunny.wait - 1, inHall); expect(n.state.bunnies).toBe(0); run(n, 2, inHall); expect(n.state.bunnies).toBe(1);
    const xs = []; for (let i = 0; i < 70; i++) { n.update(0.1, inHall); xs.push(b.x); }
    expect(Math.abs(xs[0] - xs[xs.length - 1])).toBeGreaterThan(2); expect(live(n, 'bunny').length).toBeGreaterThan(0); expect(a.said.every((v) => v <= 0.08)).toBe(true);
    run(n, 10, inHall); expect(live(n, 'bunny').length).toBe(0); run(n, 60, inHall); expect(n.state.bunnies).toBe(1);
    const no = mk({ dayKey: bunnyNo }); run(no.n, 30, inHall); expect(no.n.state.bunnies).toBe(0);
  });
  it('reduced motion: all of it stands still, the same at every hour and date; no frog or bunny, the hummingbird hovers still', () => {
    const m = mk({ reducedMotion: true, now: at(2) }); run(m.n, 4, inSolarium); expect(live(m.n, 'hummer').length).toBe(5); run(m.n, 4, inKitchen); expect(live(m.n, 'pie').length).toBe(10);
  });
  it('lite and low draw fewer slots; the audio is optional-safe and never playTune; things are bounded', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
    for (const o of [{ lite: true }, { low: true }]) { const m = mk({ ...o, dayKey: frogYes }); for (const c of [inAttic, inSolarium, inBath, inKitchen, inHall]) run(m.n, 12, c); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: bunnyYes }); run(m.n, 20, inHall); run(m.n, 20, inBath); m.n.force('frog', 1); run(m.n, 5, inBath); }).not.toThrow();
    }
    const m = mk({ dayKey: bunnyYes }); const len = m.voice.nooks.length; run(m.n, 200, inHall); expect(m.voice.nooks.length).toBe(len);
  });
  STILL.push({ pass: 16, spots: [inAttic, inSolarium, inBath, inKitchen, inHall], secs: 6, a: [8, frogYes], b: [23, frogNo], counter: (s) => s.frogs + s.bunnies, quietHour: 8, quietKey: bunnyYes });
});

// ───────────────────────────── pass 17: bee, paper boat, red balloon; larger pie, snail, bunny ─────────────────────────────
describe("pass 17: bee, paper boat, red balloon; larger pie, snail, bunny", () => {
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const balYes = keyWhere(balloonDay), balNo = keyWhere((k) => !balloonDay(k)), bunnyYes = keyWhere(bunnyDay);
  const inSolarium = { x: 26, y: 0, z: 7 }, inBath = { x: 41, y: 2.4, z: -0.5 }, inKitchen = { x: 8, y: 0, z: -5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung, holds the new kinds, and the pie, snail and bunny are about 1.5x larger', () => {
    const p = nooksPlan(0); for (const kind of ['pieTin', 'pieLat', 'snailSwirl', 'snailTail', 'bunnyEar', 'bunnyEarTip', 'beeBody', 'beeStripe', 'beeWing', 'boatHull', 'boatSail', 'bloonBody', 'bloonShine', 'bloonKnot', 'bloonString']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
    const sz = (k) => p.find((s) => s.kind === k).size;
    expect(sz('pieCrust')).toBeGreaterThanOrEqual(1.2); expect(sz('snailShell')).toBeGreaterThanOrEqual(1.0); expect(sz('bunnyBody')).toBeGreaterThanOrEqual(1.3);
    for (const k of ['pieTin', 'pieCrust', 'pieFill', 'pieLat', 'snailShell', 'snailSwirl', 'bunnyEar', 'bunnyEarTip', 'beeBody', 'boatHull', 'boatSail', 'bloonBody']) expect(p.find((s) => s.kind === k).hard, k).toBe(1); // the crisp cell, for a clear shape
    expect(p.find((s) => s.kind === 'bunnyBody').hard).toBe(0); expect(createHouseVoice({}).nooks.every((f) => 'hard' in f)).toBe(true);
    expect(balYes).toBeGreaterThan(0); expect(balNo).toBeGreaterThan(0);
  });
  it('the pie has a tin rim under a crust and a lattice of four gold dots over the cherries', () => {
    const { n } = mk(); run(n, 3, inKitchen); expect(live(n, 'pieTin').length).toBe(1); expect(live(n, 'pieLat').length).toBe(4);
    const lat = n.slots.filter((s) => s.kind === 'pieLat').map((s) => s.f); expect(new Set(lat.map((f) => `${f.x.toFixed(3)},${f.y.toFixed(3)}`)).size).toBe(4);
    expect(n.slots.find((s) => s.kind === 'pieTin').f.size).toBeGreaterThan(n.slots.find((s) => s.kind === 'pieCrust').f.size);
  });
  it('the snail has a swirled shell, a body, a tail and two stalks that draw in when she comes close', () => {
    const far = mk(); run(far.n, 3, { x: 8, y: 0, z: -9.2 }); const near2 = mk(); run(near2.n, 3, { x: 10.9, y: 0, z: -8.6 });
    for (const k of ['snailShell', 'snailSwirl', 'snailBody', 'snailTail']) expect(live(far.n, k).length, k).toBe(1); expect(live(far.n, 'snailStalk').length).toBe(2);
    const st = (m) => m.n.slots.find((s) => s.kind === 'snailStalk').f.y; expect(st(near2)).toBeLessThan(st(far));
  });
  it('the dust bunny has two long ears standing above its head', () => {
    const { n } = mk({ dayKey: bunnyYes }); run(n, NOOKS.bunny.wait + 3, inHall); const g = (k) => n.slots.filter((s) => s.kind === k).map((s) => s.f);
    expect(live(n, 'bunnyEar').length).toBe(4); expect(live(n, 'bunnyEarTip').length).toBe(2);
    expect(g('bunnyEar')[0].y).toBeGreaterThan(g('bunnyBody')[0].y + 0.2); expect(g('bunnyEarTip')[0].y).toBeGreaterThan(g('bunnyEar')[0].y); expect(g('bunnyEarTip')[0].x).toBeLessThan(g('bunnyEar')[0].x);
  });
  it('the bee loops a figure-eight beside the side table by day only, wings a blur', () => {
    const day = mk({ now: at(12) }), dark = mk({ now: at(22) }); run(day.n, 3, inSolarium); run(dark.n, 3, inSolarium);
    expect(live(day.n, 'bee').length).toBe(4); expect(live(dark.n, 'bee').length).toBe(0);
    const body = day.n.slots.find((s) => s.kind === 'beeBody').f, wing = day.n.slots.find((s) => s.kind === 'beeWing').f; let xmin = 99, xmax = -99, zmin = 99, zmax = -99, wmin = 9, wmax = 0;
    for (let i = 0; i < 100; i++) { day.n.update(0.1, inSolarium); xmin = Math.min(xmin, body.x); xmax = Math.max(xmax, body.x); zmin = Math.min(zmin, body.z); zmax = Math.max(zmax, body.z); wmin = Math.min(wmin, wing.size); wmax = Math.max(wmax, wing.size); }
    expect(xmax - xmin).toBeGreaterThan(0.8); expect(zmax - zmin).toBeGreaterThan(0.4); expect(wmax - wmin).toBeGreaterThan(0.1);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'bee').length).toBe(0);
  });
  it('the paper boat drifts across the bath with a tall white sail, in the bath only', () => {
    const { n } = mk(); run(n, 3, inBath); expect(live(n, 'boat').length).toBe(5); const hull = n.slots.find((s) => s.kind === 'boatHull').f; const sails = n.slots.filter((s) => s.kind === 'boatSail').map((s) => s.f);
    expect(sails[0].y).toBeGreaterThan(hull.y + 0.05); expect(sails[2].y).toBeGreaterThan(sails[1].y); expect(sails[0].size).toBeGreaterThan(sails[2].size);
    let lo = 99, hi = -99; for (let i = 0; i < 300; i++) { n.update(0.1, inBath); lo = Math.min(lo, hull.z); hi = Math.max(hi, hull.z); } expect(hi - lo).toBeGreaterThan(0.2);
    run(n, 12, nowhere); expect(live(n, 'boat').length).toBe(0);
  });
  it('the red balloon floats up from the hall rug to the ceiling with its string, rare, once, after a longer moment, one tiny pip', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: balYes }); const body = n.slots.find((s) => s.kind === 'bloonBody').f, str = n.slots.filter((s) => s.kind === 'bloonString').map((s) => s.f);
    run(n, NOOKS.balloon.wait - 1, inHall); expect(n.state.balloons).toBe(0); run(n, 2, inHall); expect(n.state.balloons).toBe(1);
    const y0 = body.y; run(n, 12, inHall); expect(body.y).toBeGreaterThan(y0 + 1.2); expect(body.y).toBeLessThan(2.8); expect(live(n, 'bloon').length).toBe(6); expect(str[0].y).toBeLessThan(body.y); expect(str[2].y).toBeLessThan(str[0].y);
    expect(a.said.length).toBeGreaterThanOrEqual(1); expect(a.said.every((v) => v <= 0.08)).toBe(true);
    run(n, NOOKS.balloon.rest + NOOKS.balloon.fade + 3, inHall); expect(live(n, 'bloon').length).toBe(0); run(n, 60, inHall); expect(n.state.balloons).toBe(1);
    const no = mk({ dayKey: balNo }); run(no.n, 30, inHall); expect(no.n.state.balloons).toBe(0);
    const f = mk({ dayKey: balNo }); f.n.update(0.1, inHall); f.n.force('balloon', 4); f.n.update(0.1, inHall); expect(live(f.n, 'bloon').length).toBe(6);
  });
  it('reduced motion: the same at every hour and date, no balloon; the bee hovers still, the boat and the pie stand still', () => {
    const m = mk({ reducedMotion: true, now: at(2) }); run(m.n, 4, inSolarium); expect(live(m.n, 'bee').length).toBe(4); run(m.n, 4, inBath); expect(live(m.n, 'boat').length).toBe(5);
    const w = m.n.slots.find((s) => s.kind === 'beeBody').f, x = w.x; run(m.n, 3, inSolarium); expect(w.x).toBe(x);
  });
  it('lite and low draw fewer slots; the audio is optional-safe and never playTune; things are bounded', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
    for (const o of [{ lite: true }, { low: true }]) { const m = mk({ ...o, dayKey: balYes }); for (const c of [inSolarium, inBath, inKitchen, inHall]) run(m.n, 12, c); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: balYes }); run(m.n, 20, inHall); run(m.n, 20, inBath); m.n.force('balloon', 1); run(m.n, 5, inHall); }).not.toThrow();
    }
    const m = mk({ dayKey: balYes }); const len = m.voice.nooks.length; run(m.n, 200, inHall); expect(m.voice.nooks.length).toBe(len);
  });
  STILL.push({ pass: 17, spots: [inSolarium, inBath, inKitchen, inHall], secs: 6, a: [8, balYes], b: [23, balNo], counter: (s) => s.balloons, quietHour: 8, quietKey: balYes });
});

// ───────────────────────────── pass 18: owl, spinning top, cricket, pinwheel ─────────────────────────────
describe("pass 18: owl, spinning top, cricket, pinwheel", () => {
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(20), ...o }); return { voice, n }; };
  const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
  const f1 = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
  const topYes = keyWhere(topDay), topNo = keyWhere((k) => !topDay(k));
  const inLibrary = { x: -10, y: 0, z: 6 }, inAttic = { x: -19.5, y: 4.2, z: -10 }, inCellar = { x: 25.5, y: -1.8, z: -3 }, inBedroom = { x: 0, y: 2.4, z: -11 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung, holds the new kinds, nearly all with the crisp cell', () => {
    const p = nooksPlan(0); for (const kind of ['owlBody', 'owlEye', 'owlPupil', 'owlEar', 'owlBeak', 'topBody', 'topBand', 'topKnob', 'cricketBody', 'cricketLeg', 'cricketFeeler', 'pinHub', 'pinVane', 'pinStick']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
    for (const k of ['owlEye', 'owlPupil', 'owlBeak', 'topBody', 'topBand', 'cricketBody', 'cricketLeg', 'pinVane', 'pinHub']) expect(p.find((s) => s.kind === k).hard, k).toBe(1);
    expect(p.find((s) => s.kind === 'owlBody').hard).toBe(0); expect(topYes).toBeGreaterThan(0); expect(topNo).toBeGreaterThan(0);
  });
  it('the owl: ear tufts, two yellow eyes that follow her and blink; asleep at midday, awake in the evening; one hoot as she comes close', () => {
    const a = mkAudio(); const eve = mk({ now: at(20), audio: a.audio }); run(eve.n, 3, inLibrary);
    for (const [k, c] of [['owlBody', 1], ['owlBelly', 1], ['owlEye', 2], ['owlPupil', 2], ['owlEar', 2], ['owlBeak', 1]]) expect(live(eve.n, k).length, k).toBe(c);
    expect(f1(eve.n, 'owlEar').y).toBeGreaterThan(f1(eve.n, 'owlBody').y + 0.15);
    const east = mk({ now: at(20) }), west = mk({ now: at(20) }); run(east.n, 3, { x: -5, y: 0, z: 6 }); run(west.n, 3, { x: -13, y: 0, z: 6 });
    expect(f1(east.n, 'owlPupil').x - f1(east.n, 'owlEye').x).toBeGreaterThan(f1(west.n, 'owlPupil').x - f1(west.n, 'owlEye').x);
    let shut = 0; const e = eve.n.slots.find((s) => s.kind === 'owlEye').f; for (let i = 0; i < 100; i++) { eve.n.update(0.1, inLibrary); if (!(e.on > 0 && e.g > 0)) shut++; } expect(shut).toBeGreaterThan(0); expect(shut).toBeLessThan(10);
    const mid = mk({ now: at(12) }); run(mid.n, 3, inLibrary); expect(live(mid.n, 'owlEye').length).toBe(0); expect(live(mid.n, 'owlPupil').length).toBe(2); expect(f1(mid.n, 'owlPupil').size).toBeLessThan(0.15);
    const h = mkAudio(); const near2 = mk({ now: at(20), audio: h.audio }); run(near2.n, 2, { x: -10, y: 0, z: 6 }); run(near2.n, 2, { x: -11.5, y: 0, z: 4.5 }); expect(near2.n.state.hoots).toBe(1); expect(h.said.every((v) => v <= 0.08)).toBe(true);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'owl').length).toBe(0);
  });
  it('the spinning top: rare, once, spins across the attic rug wobbling wider, then tips over with one tick and rests', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio, dayKey: topYes }); run(n, NOOKS.top.wait - 1, inAttic); expect(n.state.tops).toBe(0); run(n, 2, inAttic); expect(n.state.tops).toBe(1);
    const body = f1(n, 'topBody'), knob = f1(n, 'topKnob'); run(n, 3, inAttic); expect(live(n, 'top').length).toBe(3); expect(knob.y).toBeGreaterThan(body.y + 0.05);
    let xl = 99, xh = -99; for (let i = 0; i < 40; i++) { n.update(0.1, inAttic); xl = Math.min(xl, body.x); xh = Math.max(xh, body.x); } expect(xh - xl).toBeGreaterThan(0.2);
    run(n, NOOKS.top.len - 7 + 0.5, inAttic); expect(Math.abs(knob.x - body.x)).toBeGreaterThan(0.08); expect(knob.y).toBeLessThan(body.y + 0.1); expect(a.said.length).toBe(1); expect(a.said[0]).toBeLessThanOrEqual(0.08);
    run(n, NOOKS.top.rest + NOOKS.top.fade + 3, inAttic); expect(live(n, 'top').length).toBe(0); run(n, 60, inAttic); expect(n.state.tops).toBe(1);
    const no = mk({ dayKey: topNo }); run(no.n, 30, inAttic); expect(no.n.state.tops).toBe(0);
    const f = mk({ dayKey: topNo }); f.n.update(0.1, inAttic); f.n.force('top', 3); f.n.update(0.1, inAttic); expect(live(f.n, 'top').length).toBe(3);
  });
  it('the cricket sits, then hops to a new spot with a long leg and an arc; a chirp only every third hop when she is near', () => {
    const a = mkAudio(); const { n } = mk({ audio: a.audio }); run(n, 2, inCellar); expect(live(n, 'cricket').length).toBe(5);
    const body = f1(n, 'cricketBody'), leg = f1(n, 'cricketLeg'); let ymax = -9, ymin = 9; const xs = new Set(); for (let i = 0; i < 400; i++) { n.update(0.05, inCellar); ymax = Math.max(ymax, body.y); ymin = Math.min(ymin, body.y); xs.add(body.x.toFixed(2)); }
    expect(ymax - ymin).toBeGreaterThan(0.1); expect(xs.size).toBeGreaterThan(8); expect(n.state.hopN).toBeGreaterThan(5); expect(a.said.length).toBeGreaterThan(0); expect(a.said.length).toBeLessThan(n.state.hopN); expect(leg.on).toBeGreaterThan(0);
    const spots = new Set(); for (let h = 0; h < 20; h++) { const s = cricketSpot(h); expect(s.x).toBeGreaterThanOrEqual(NOOKS.cricket.x); expect(s.x).toBeLessThanOrEqual(NOOKS.cricket.x + NOOKS.cricket.w); spots.add(s.x.toFixed(3)); } expect(spots.size).toBeGreaterThan(15);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'cricket').length).toBe(0);
  });
  it('the pinwheel turns, faster when she is close, four coloured vanes round a white hub on a stick', () => {
    const far = mk(), near2 = mk(); run(far.n, 3, { x: 0, y: 2.4, z: -8 }); run(near2.n, 3, { x: 1, y: 2.4, z: -12.5 });
    expect(live(far.n, 'pin').length).toBe(6); expect(live(far.n, 'pinVane').length).toBe(4); const rgbs = new Set(far.n.slots.filter((s) => s.kind === 'pinVane').map((s) => s.f.rgb.join())); expect(rgbs.size).toBe(4);
    expect(far.n.state.pinW).toBeLessThan(near2.n.state.pinW); const v = f1(far.n, 'pinVane'), hub = f1(far.n, 'pinHub'), stick = f1(far.n, 'pinStick'); const a0 = Math.atan2(v.y - hub.y, v.x - hub.x); run(far.n, 0.5, inBedroom); expect(Math.atan2(v.y - hub.y, v.x - hub.x)).not.toBeCloseTo(a0, 1);
    expect(stick.y).toBeLessThan(hub.y); expect(hub.z).toBeGreaterThan(v.z);
    const gone = mk(); run(gone.n, 3, nowhere); expect(live(gone.n, 'pin').length).toBe(0);
  });
  it('reduced motion: the same at every hour and date, no top; the owl sits eyes open, the cricket and the pinwheel stand still', () => {
    const m = mk({ reducedMotion: true, now: at(12) }); run(m.n, 3, inLibrary); expect(live(m.n, 'owlEye').length).toBe(2);
    run(m.n, 3, inCellar); const c = f1(m.n, 'cricketBody'), x = c.x; run(m.n, 6, inCellar); expect(c.x).toBe(x);
    run(m.n, 3, inBedroom); const v = f1(m.n, 'pinVane'), vx = v.x; run(m.n, 3, { x: 1, y: 2.4, z: -12.5 }); expect(v.x).toBe(vx);
  });
  it('lite and low draw fewer slots; the audio is optional-safe and never playTune; things are bounded', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length); expect(nooksPlan(2).some((s) => s.kind.startsWith('owl') || s.kind.startsWith('top'))).toBe(false);
    for (const o of [{ lite: true }, { low: true }]) { const m = mk({ ...o, dayKey: topYes }); for (const c of [inLibrary, inAttic, inCellar, inBedroom]) run(m.n, 12, c); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: topYes }); run(m.n, 20, inAttic); run(m.n, 20, inCellar); run(m.n, 8, inLibrary); m.n.force('top', 1); run(m.n, 12, inAttic); }).not.toThrow();
    }
    const m = mk({ dayKey: topYes }); const len = m.voice.nooks.length; run(m.n, 200, inAttic); expect(m.voice.nooks.length).toBe(len);
  });
  STILL.push({ pass: 18, spots: [inLibrary, inAttic, inCellar, inBedroom], secs: 6, a: [8, topYes], b: [23, topNo], counter: (s) => s.tops, quietHour: 8, quietKey: topYes });
});

// ───────────────────────────── pass 19: moth and owl feather ─────────────────────────────
describe("pass 19: moth and owl feather", () => {
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(20), ...o }); return { voice, n }; };
  const f1 = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
  const inLibrary = { x: -10, y: 0, z: 6 }, inCellar = { x: 28, y: -1.8, z: -3 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung and holds the moth and the feather (the body and the feather crisp); lite has neither', () => {
    const p = nooksPlan(0); for (const k of ['mothBody', 'mothWing', 'owlFeather']) expect(p.some((s) => s.kind === k), k).toBe(true);
    expect(p.find((s) => s.kind === 'mothBody').hard).toBe(1); expect(p.find((s) => s.kind === 'owlFeather').hard).toBe(1); expect(p.find((s) => s.kind === 'mothWing').hard).toBe(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('moth') || s.kind === 'owlFeather')).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'mothWing')).toBe(true);
  });
  it('the moth flutters round the jar in the cellar, wings beating; nothing when she is far', () => {
    const { n } = mk(); run(n, 3, inCellar); const b = f1(n, 'mothBody'), w = f1(n, 'mothWing'); expect(live(n, 'moth').length).toBe(2);
    let xl = 99, xh = -99, sl = 9, sh = 0; for (let i = 0; i < 80; i++) { n.update(0.1, inCellar); xl = Math.min(xl, b.x); xh = Math.max(xh, b.x); sl = Math.min(sl, w.size); sh = Math.max(sh, w.size); }
    expect(xh - xl).toBeGreaterThan(0.3); expect(Math.hypot(b.x - NOOKS.jar.x, b.z - NOOKS.jar.z)).toBeLessThan(0.6); expect(sh - sl).toBeGreaterThan(0.1); expect(b.y).toBeGreaterThan(NOOKS.jar.y);
    const far = mk(); run(far.n, 3, nowhere); expect(live(far.n, 'moth').length).toBe(0);
  });
  it('the feather falls from the owl\'s perch to the floor now and then, swaying, and is gone between', () => {
    const { n } = mk(); run(n, 1, inLibrary); const f = f1(n, 'owlFeather'); let seen = 0, ymax = -9, ymin = 9, xl = 99, xh = -99, off = 0;
    for (let i = 0; i < 400; i++) { n.update(0.1, inLibrary); if (f.on > 0 && f.g > 0) { seen++; ymax = Math.max(ymax, f.y); ymin = Math.min(ymin, f.y); xl = Math.min(xl, f.x); xh = Math.max(xh, f.x); } else off++; }
    expect(seen).toBeGreaterThan(30); expect(off).toBeGreaterThan(100); expect(ymax).toBeGreaterThan(NOOKS.owl.y - 0.6); expect(ymin).toBeLessThan(0.6); expect(xh - xl).toBeGreaterThan(0.1);
    const far = mk(); run(far.n, 30, nowhere); expect(live(far.n, 'owlFeather').length).toBe(0);
  });
  it('reduced motion: no feather, the moth still, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inLibrary); expect(live(m.n, 'owlFeather').length).toBe(0); run(m.n, 3, inCellar); const b = f1(m.n, 'mothBody'), x = b.x; run(m.n, 6, inCellar); expect(b.x).toBe(x); expect(live(m.n, 'moth').length).toBe(2);
  });
  it('the trim keeps the rare moments: once a day', () => {
    const m = mk({ dayKey: 3 }); const big = { x: 0, y: 0, z: 6 }; run(m.n, 40, big); const s1 = [m.n.state.planes, m.n.state.balls, m.n.state.balloons, m.n.state.bunnies]; run(m.n, 120, big); expect([m.n.state.planes, m.n.state.balls, m.n.state.balloons, m.n.state.bunnies].every((v, i) => v === s1[i] && v <= 1)).toBe(true);
  });
  STILL.push({ pass: 19, spots: [inLibrary, inCellar], secs: 6, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 20: egg and chick, yarn, letter ─────────────────────────────
describe("pass 20: egg and chick, yarn, letter", () => {
  const inKitchen = { x: 10, y: 0, z: -2 }, onLanding = { x: -0.5, y: 2.4, z: -8 }, inHall = { x: 0, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung, the three are crisp, and lite has none', () => {
    const p = nooksPlan(0); for (const k of ['eggBody', 'chickBody', 'chickBeak', 'yarnBall', 'yarnThread', 'letterBody', 'letterSeal']) expect(p.find((s) => s.kind === k)?.hard, k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(egg|chick|yarn|letter)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'chickHead')).toBe(true);
  });
  it('about one day in several has each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    expect(days(eggDay)).toBeGreaterThan(40); expect(days(eggDay)).toBeLessThan(140); expect(days(yarnDay)).toBeGreaterThan(50); expect(days(yarnDay)).toBeLessThan(160); expect(days(letterDay)).toBeGreaterThan(40); expect(days(letterDay)).toBeLessThan(130);
  });
  it('the egg wobbles on the cupboard top, hatches a chick that hops along it, and is gone by the end; nothing when she is far', () => {
    const { n } = mk(); n.force('egg', 0); n.update(0.1, inKitchen); run(n, 0.5, inKitchen);
    const e = one(n, 'eggBody'), c = one(n, 'chickBody'); expect(e.on * e.g).toBeGreaterThan(0); expect(c.g).toBe(0); expect(e.y).toBeGreaterThan(1.9);
    let zl = 9, zh = -9; run(n, 2.5, inKitchen); for (let i = 0; i < 8; i++) { n.update(0.05, inKitchen); zl = Math.min(zl, e.z); zh = Math.max(zh, e.z); } expect(zh - zl).toBeGreaterThan(0.02);
    run(n, 3, inKitchen); expect(c.on * c.g).toBeGreaterThan(0); expect(e.size).toBeLessThan(0.7); expect(one(n, 'chickHead').y).toBeGreaterThan(c.y);
    const z1 = c.z; run(n, 2.5, inKitchen); expect(Math.abs(c.z - z1)).toBeGreaterThan(0.05); expect(c.y).toBeGreaterThan(1.9);
    run(n, 17, inKitchen); expect(live(n, 'chick').length + live(n, 'egg').length).toBe(0);
    const far = mk(); far.n.force('egg', 4); run(far.n, 1, nowhere); expect(live(far.n, 'egg').length).toBe(0);
  });
  it('the yarn rolls down the landing and leaves a thread of dots, then fades', () => {
    const { n } = mk(); n.force('yarn', 0); run(n, 0.5, onLanding); const b = one(n, 'yarnBall'); const z0 = b.z; expect(b.on * b.g).toBeGreaterThan(0);
    run(n, 7, onLanding); expect(z0 - b.z).toBeGreaterThan(1.5); expect(live(n, 'yarnThread').length).toBe(4); expect(b.y).toBeGreaterThan(NOOKS.yarn.z1 * 0 + 2.4);
    run(n, 12, onLanding); expect(live(n, 'yarn').length).toBe(0);
  });
  it('the letter flutters down to the mat only by day, and is a rare day', () => {
    const { n } = mk(); n.force('letter', 0); run(n, 0.3, inHall); const l = one(n, 'letterBody'); expect(l.y).toBeGreaterThan(0.5);
    run(n, 4, inHall); expect(l.y).toBeLessThan(0.1); expect(Math.abs(l.z - NOOKS.letter.z)).toBeLessThan(0.1); expect(live(n, 'letter').length).toBe(3);
    run(n, 15, inHall); expect(live(n, 'letter').length).toBe(0);
    const day = [...Array(300).keys()].find(letterDay); const m = mk({ dayKey: day, now: at(3) }); run(m.n, 30, inHall); expect(m.n.state.letters).toBe(0);
    const m2 = mk({ dayKey: day, now: at(12) }); run(m2.n, 30, inHall); expect(m2.n.state.letters).toBe(1);
  });
  it('reduced motion: none of the three, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(eggDay) }); m.n.force('egg'); run(m.n, 20, inKitchen); expect(live(m.n, 'egg').length + live(m.n, 'chick').length + live(m.n, 'yarn').length + live(m.n, 'letter').length).toBe(0);
  });
  it('nothing grows, and each moment comes at most once', () => {
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKitchen, onLanding, inHall]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.eggs).toBeLessThanOrEqual(1); expect(m.n.state.yarns).toBeLessThanOrEqual(1); expect(m.n.state.letters).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 20, spots: [inKitchen, onLanding, inHall], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 21: piano notes, block tower, seedling ─────────────────────────────
describe("pass 21: piano notes, block tower, seedling", () => {
  const inParlour = { x: 9, y: 0, z: 7 }, inKids = { x: 44, y: 2.4, z: 7 }, inSun = { x: 26, y: 0, z: 6 }, inKitchen = { x: 10, y: 0, z: -2 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung, the new kinds are crisp, and lite has none', () => {
    const p = nooksPlan(0); for (const k of ['eggRim', 'noteHead', 'noteStem', 'bloomStem', 'bloomPetal', 'bloomCentre']) expect(p.find((s) => s.kind === k)?.hard, k).toBe(1);
    expect(p.find((s) => s.kind === 'block').hard).toBe(2); // pass 22: the blocks are square
    expect(p.findIndex((s) => s.kind === 'eggRim')).toBeLessThan(p.findIndex((s) => s.kind === 'eggBody')); // the rim is drawn first, the egg over it
    expect(p.find((s) => s.kind === 'yarnBall').size).toBeGreaterThan(0.55);
    expect(nooksPlan(2).some((s) => /^(note|block|bloom)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'bloomPetal')).toBe(true);
  });
  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [noteDay, towerDay, bloomDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    expect([...Array(60).keys()].filter(noteDay).join()).not.toBe([...Array(60).keys()].filter(towerDay).join());
  });
  it('the egg has a dark rim that follows it', () => {
    const { n } = mk(); n.force('egg', 0); n.update(0.1, inKitchen); run(n, 0.5, inKitchen);
    const r = one(n, 'eggRim'), e = one(n, 'eggBody'); expect(r.on * r.g).toBeGreaterThan(0); expect(r.size).toBeGreaterThan(e.size); expect(r.x).toBeCloseTo(e.x, 6);
    run(n, 5, inKitchen); expect(r.size).toBeLessThan(0.8); run(n, 17, inKitchen); expect(live(n, 'egg').length).toBe(0);
  });
  it('three notes rise from the piano, one after another, and are gone', () => {
    const { n } = mk(); n.force('note', 0); run(n, 0.2, inParlour); expect(live(n, 'noteHead').length).toBe(1);
    run(n, 1.6, inParlour); const h0 = one(n, 'noteHead', 0), y0 = h0.y; run(n, 1, inParlour); expect(h0.y).toBeGreaterThan(y0); expect(h0.z).toBeLessThan(NOOKS.note.z);
    run(n, 1, inParlour); expect(live(n, 'noteHead').length).toBe(3); expect(live(n, 'noteStem').length).toBe(6); expect(one(n, 'noteStem', 0).y).toBeGreaterThan(h0.y);
    run(n, 8, inParlour); expect(live(n, 'note').length).toBe(0);
    const far = mk(); far.n.force('note', 3); run(far.n, 1, nowhere); expect(live(far.n, 'note').length).toBe(0);
  });
  it('the tower stands four high, sways and tumbles into a litter of blocks', () => {
    const { n } = mk(); n.force('tower', 0); run(n, 0.5, inKids); const b = [0, 1, 2, 3].map((k) => one(n, 'block', k)); expect(live(n, 'block').length).toBe(4);
    expect(b[3].y).toBeGreaterThan(b[0].y + 0.4); const x0 = b[0].x;
    run(n, 3.5, inKids); let moved = false; for (let i = 0; i < 12; i++) { n.update(0.05, inKids); if (Math.abs(b[2].x - x0) > 0.05) moved = true; } expect(moved).toBe(true);
    run(n, 3, inKids); expect(Math.max(...b.map((f) => f.y)) - Math.min(...b.map((f) => f.y))).toBeLessThan(0.05); expect(Math.hypot(b[1].x - x0, b[1].z - NOOKS.tower.z)).toBeGreaterThan(0.5);
    expect(live(n, 'block').length).toBe(4); run(n, 17, inKids); expect(live(n, 'block').length).toBe(0);
  });
  it('the seedling grows and opens a flower that stays a while, then fades', () => {
    const { n } = mk(); n.force('bloom', 0); run(n, 0.3, inSun); expect(live(n, 'bloomPetal').length).toBe(0); expect(live(n, 'bloomStem').length).toBeLessThanOrEqual(1);
    run(n, 3, inSun); const s3 = one(n, 'bloomStem', 3), y1 = s3.y; run(n, 6, inSun); expect(live(n, 'bloomPetal').length).toBe(5); expect(live(n, 'bloomStem').length).toBe(4); expect(one(n, 'bloomCentre').y).toBeGreaterThan(0.5);
    expect(one(n, 'bloomCentre').y).toBeGreaterThan(y1 - 0.01); run(n, 8, inSun); expect(live(n, 'bloomPetal').length).toBe(5); run(n, 10, inSun); expect(live(n, 'bloom').length).toBe(0);
  });
  it('reduced motion: none of the three, the same at every hour and date', () => {
    for (const [k, f, c] of [['note', noteDay, inParlour], ['tower', towerDay, inKids], ['bloom', bloomDay, inSun]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k === 'tower' ? 'block' : k).length, k).toBe(0); }
  });
  it('lite draws none, and nothing grows', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(towerDay) }); l.n.force('tower'); run(l.n, 5, inKids); expect(live(l.n, 'block').length).toBe(0);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inParlour, inKids, inSun]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['notes', 'towers', 'blooms']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 21, spots: [inParlour, inKids, inSun], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 22: toast, mouse in a boot, star mobile ─────────────────────────────
describe("pass 22: toast, mouse in a boot, star mobile", () => {
  const inKitchen = { x: 8, y: 0, z: -4 }, inHall = { x: 0, y: 0, z: 6 }, inKids = { x: 44, y: 2.4, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; squares, stars and round cells are chosen; lite has none', () => {
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    for (const k of ['block', 'toastSlice', 'toasterBody', 'bootLeg', 'bootToe']) expect(h(k), k).toBe(2);
    expect(h('mobStar')).toBe(3); for (const k of ['mouseHead', 'mouseEar', 'mouseNose', 'mouseEye', 'mobHub', 'mobString']) expect(h(k), k).toBe(1); expect(h('toastWisp')).toBe(0);
    expect(p.findIndex((s) => s.kind === 'toastSlice')).toBeLessThan(p.findIndex((s) => s.kind === 'toasterBody')); // the toaster is drawn over the slices
    expect(p.findIndex((s) => s.kind === 'mouseHead')).toBeLessThan(p.findIndex((s) => s.kind === 'bootLeg')); // the boot over the mouse
    expect(nooksPlan(2).some((s) => /^(toast|mouse|boot|mob)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'mobStar')).toBe(true);
  });
  it('the voice stores a shape in the sign and tens of the size (square +10, star +20)', () => {
    const src = readSource('src/world/housevoice.js');
    expect(src).toContain('10 * (nooks[i - N - F - W].hard - 1)'); expect(src).toContain('uvH.x * 0.25 + 0.25 * vHard'); expect(src).toContain('c.width = 128');
    for (const k of Object.keys(VX.nooks)) expect(VX.nooks[k]).toBeGreaterThan(0);
    for (const p of nooksPlan(0)) expect(p.size).toBeLessThan(9.9);
  });
  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [toastDay, bootDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    expect([...Array(60).keys()].filter(toastDay).join()).not.toBe([...Array(60).keys()].filter(bootDay).join());
  });
  it('the toast pops up with a pip, steam curls, and it fades', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('toast', 0); run(n, 1.2, inKitchen); expect(live(n, 'toaster').length).toBe(2); expect(live(n, 'toastSlice').length).toBe(0);
    run(n, 1.5, inKitchen); const y0 = one(n, 'toastSlice', 0).y; expect(live(n, 'toastSlice').length).toBe(2); expect(pips.length).toBe(1);
    run(n, 1, inKitchen); expect(one(n, 'toastSlice', 0).y).toBeGreaterThan(one(n, 'toasterBody', 0).y); expect(y0).toBeGreaterThan(0.9);
    expect(live(n, 'toastWisp').length).toBeGreaterThan(0); run(n, 14, inKitchen); expect(live(n, 'toast').length).toBe(0);
    const far = mk(); far.n.force('toast', 3); run(far.n, 1, nowhere); expect(live(far.n, 'toast').length).toBe(0);
  });
  it('a mouse looks out of a boot, blinks, squeaks once and ducks back', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('boot', 0); run(n, 0.5, inHall); expect(live(n, 'bootLeg').length).toBe(4); expect(live(n, 'bootToe').length).toBe(2); expect(live(n, 'mouse').length).toBe(0);
    run(n, 2.5, inHall); const h = one(n, 'mouseHead'); expect(live(n, 'mouseHead').length).toBe(1); expect(live(n, 'mouseEar').length).toBe(2); expect(pips.length).toBe(1); expect(h.y).toBeGreaterThan(0.5);
    let blinked = false; for (let i = 0; i < 40; i++) { n.update(0.1, inHall); if (!one(n, 'mouseEye', 0).on) blinked = true; } expect(blinked).toBe(true);
    run(n, 3, inHall); expect(live(n, 'mouseHead').length).toBe(0); expect(live(n, 'boot').length).toBe(6); run(n, 12, inHall); expect(live(n, 'boot').length).toBe(0);
  });
  it('the mobile hangs over the bed only when she is in the kids room, and swings', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'mob').length).toBe(0);
    run(n, 3, inKids); expect(live(n, 'mobStar').length).toBe(3); const s = one(n, 'mobStar', 0), x0 = s.x; run(n, 2, inKids); expect(s.x).not.toBe(x0);
    expect(one(n, 'mobStar', 0).y).toBeLessThan(NOOKS.mobile.y); expect(live(n, 'mobString').length).toBe(3);
  });
  it('reduced motion: no toast or boots, a still mobile, the same at every hour and date', () => {
    for (const [k, f, c] of [['toast', toastDay, inKitchen], ['boot', bootDay, inHall]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k === 'boot' ? 'mouse' : 'toast').length, k).toBe(0); expect(live(m.n, k === 'boot' ? 'boot' : 'toast').length, k).toBe(0); }
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); expect(live(m.n, 'mobStar').length).toBe(3); const x = one(m.n, 'mobStar', 1).x; run(m.n, 5, inKids); expect(one(m.n, 'mobStar', 1).x).toBe(x);
  });
  it('lite draws none, and nothing grows', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(bootDay) }); l.n.force('boot'); run(l.n, 5, inHall); expect(live(l.n, 'boot').length).toBe(0); run(l.n, 3, inKids); expect(live(l.n, 'mob').length).toBe(0);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKitchen, inHall, inKids]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['toasts', 'boots']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 22, spots: [inKitchen, inHall, inKids], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 23: jack-in-the-box, trunk, dream, teacup ─────────────────────────────
describe("pass 23: jack-in-the-box, trunk, dream, teacup", () => {
  const inKids = { x: 41, y: 2.4, z: 9.5 }, inAttic = { x: -19.8, y: 4.2, z: -13.5 }, inBed = { x: 0.8, y: 2.4, z: -10 }, inParlour = { x: 10, y: 0, z: 5 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; squares, stars and round cells are chosen; lite has none', () => {
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    expect(h('jackBox')).toBe(2);
    for (const k of ['trunkCoin', 'dreamStar']) expect(h(k), k).toBe(3);
    for (const k of ['jackSpring', 'jackHead', 'jackHat', 'jackNose', 'trunkGlow', 'dreamTrail', 'dreamCloud', 'cupBody', 'cupSaucer', 'cupHandle']) expect(h(k), k).toBe(1);
    expect(h('cupWisp')).toBe(0);
    expect(p.findIndex((s) => s.kind === 'jackHead')).toBeLessThan(p.findIndex((s) => s.kind === 'jackBox')); // the box is drawn over the spring
    expect(p.findIndex((s) => s.kind === 'dreamCloud')).toBeLessThan(p.findIndex((s) => s.kind === 'dreamStar')); // the star over the cloud
    expect(nooksPlan(2).some((s) => /^(jack|trunk|dream|cup)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'cupBody')).toBe(true);
  });
  it('the toast steam and the cup steam are a soft grey-blue, bluer than white', () => {
    const p = nooksPlan(0); for (const k of ['toastWisp', 'cupWisp']) { const c = p.find((s) => s.kind === k).rgb; expect(c[2]).toBeGreaterThan(c[0] + 0.1); expect(c[0]).toBeLessThan(0.6); }
  });
  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [jackDay, trunkDay, dreamDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    const l = (f) => [...Array(60).keys()].filter(f).join(); expect(l(jackDay)).not.toBe(l(trunkDay)); expect(l(trunkDay)).not.toBe(l(dreamDay));
  });
  it('the jack pops up on its spring with a pip, wobbles and sinks back', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('jack', 0); run(n, 1, inKids); expect(live(n, 'jackBox').length).toBe(1); expect(live(n, 'jackHead').length).toBe(0);
    run(n, 2.5, inKids); expect(pips.length).toBe(1); expect(live(n, 'jackHead').length).toBe(1); expect(live(n, 'jackSpring').length).toBe(3);
    expect(one(n, 'jackHead').y).toBeGreaterThan(one(n, 'jackBox').y + 0.3); expect(one(n, 'jackNose').z).toBeLessThan(one(n, 'jackHead').z);
    run(n, 4, inKids); expect(live(n, 'jackHead').length).toBe(0); run(n, 8, inKids); expect(live(n, 'jack').length).toBe(0);
    const far = mk(); far.n.force('jack', 3); run(far.n, 1, nowhere); expect(live(far.n, 'jack').length).toBe(0);
  });
  it('the trunk opens with a pip, glows and three stars rise and hang', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('trunk', 0); run(n, 0.8, inAttic); expect(live(n, 'trunkFlap').length).toBe(4); expect(live(n, 'trunkCoin').length).toBe(0); const y0 = one(n, 'trunkFlap', 2).y;
    run(n, 4, inAttic); expect(pips.length).toBe(1); expect(one(n, 'trunkFlap', 2).y).toBeGreaterThan(y0 + 0.1); expect(live(n, 'trunkGlow').length).toBe(1); expect(live(n, 'trunkCoin').length).toBe(3);
    expect(one(n, 'trunkCoin', 0).y).toBeGreaterThan(one(n, 'trunkFlap', 2).y - 0.8); run(n, 14, inAttic); expect(live(n, 'trunk').length).toBe(0);
  });
  it('the dream climbs bubble by bubble to a cloud with a star, one pip', () => {
    const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); const n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    n.force('dream', 0); run(n, 1, inBed); expect(live(n, 'dreamTrail').length).toBeGreaterThan(0); expect(live(n, 'dreamCloud').length).toBe(0);
    run(n, 4, inBed); expect(live(n, 'dreamTrail').length).toBe(3); expect(live(n, 'dreamCloud').length).toBe(1); expect(live(n, 'dreamStar').length).toBe(1); expect(pips.length).toBe(1);
    expect(one(n, 'dreamCloud').y).toBeGreaterThan(one(n, 'dreamTrail', 2).y); run(n, 12, inBed); expect(live(n, 'dream').length).toBe(0);
  });
  it('the teacup steams while she is in the parlour and not elsewhere', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'cup').length).toBe(0);
    run(n, 4, inParlour); expect(live(n, 'cupBody').length).toBe(1); expect(live(n, 'cupSaucer').length).toBe(1); const s = one(n, 'cupWisp', 0); const y0 = s.y; run(n, 1.3, inParlour); expect(s.y).not.toBe(y0);
  });
  it('reduced motion: no jack, trunk or dream, a still cup, the same at every hour and date', () => {
    for (const [k, f, c] of [['jack', jackDay, inKids], ['trunk', trunkDay, inAttic], ['dream', dreamDay, inBed]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k).length, k).toBe(0); }
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); expect(live(m.n, 'cupWisp').length).toBe(2); const y = one(m.n, 'cupWisp', 1).y; run(m.n, 5, inParlour); expect(one(m.n, 'cupWisp', 1).y).toBe(y);
  });
  it('lite draws none, and nothing grows', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(jackDay) }); l.n.force('jack'); run(l.n, 5, inKids); expect(live(l.n, 'jack').length).toBe(0); run(l.n, 3, inParlour); expect(live(l.n, 'cup').length).toBe(0);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inKids, inAttic, inBed, inParlour]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['jacks', 'trunks', 'dreams']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 23, spots: [inKids, inAttic, inBed, inParlour], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 24: hinged trunk lid, shooting star, birthday cake, globe ship ─────────────────────────────
describe("pass 24: hinged trunk lid, shooting star, birthday cake, globe ship", () => {
  const inAttic = { x: -21.5, y: 4.2, z: -11, }, inKitchen = { x: 8, y: 0, z: -2 }, inLibrary = { x: -6, y: 0, z: 9 }, inTrunk = { x: -19.8, y: 4.2, z: -13.5 }, nowhere = { x: 60, y: 0, z: 30 };
  const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };
  it('the plan fits the pool on every rung; shapes are chosen; lite has none of the new', () => {
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    expect(h('meteorHead')).toBe(3); for (const k of ['cakeBase', 'cakeTop', 'globeShip', 'trunkFlap']) expect(h(k), k).toBe(2);
    for (const k of ['meteorTail', 'cakePlate', 'cakeFlame', 'globeSail']) expect(h(k), k).toBe(1);
    expect(p.filter((s) => s.kind === 'trunkFlap').length).toBe(4); expect(p.some((s) => s.kind === 'trunkLid')).toBe(false);
    expect(nooksPlan(2).some((s) => /^(meteor|cake|globe|trunk)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^(meteor|cake|globe)/.test(s.kind)).length).toBeGreaterThan(8);
  });
  it('the trunk lid is hinged: two dots on the back edge stay put while the front edge swings up and back', () => {
    const { n } = withPips(); n.force('trunk', 0); run(n, 0.8, inTrunk);
    const f = (k) => one(n, 'trunkFlap', k); const hy = f(0).y, hz = f(0).z, fz0 = f(2).z, fy0 = f(2).y;
    expect(f(1).y).toBeCloseTo(hy, 5); expect(f(1).z).toBeCloseTo(hz, 5); expect(f(0).x).not.toBe(f(1).x); expect(fz0).toBeGreaterThan(hz + 0.3);
    run(n, 4, inTrunk);
    expect(f(0).y).toBeCloseTo(hy, 5); expect(f(0).z).toBeCloseTo(hz, 5); expect(f(2).y).toBeGreaterThan(fy0 + 0.4); expect(f(2).z).toBeLessThan(fz0 - 0.1);
    expect(f(2).y).toBeCloseTo(f(3).y, 5); expect(Math.hypot(f(2).z - hz, f(2).y - hy)).toBeCloseTo(0.6, 2); // the lid keeps its length as it swings
  });
  it('the teacup is 1.4 times larger', () => {
    const p = nooksPlan(0), sz = (k) => p.find((s) => s.kind === k).size;
    expect(sz('cupSaucer')).toBeCloseTo(0.7, 5); expect(sz('cupBody')).toBeCloseTo(0.5, 5); expect(sz('cupHandle')).toBeCloseTo(0.17, 5); expect(sz('cupWisp')).toBeCloseTo(0.7, 5);
  });
  it('a rare day each, not the same days as the others', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [meteorDay, cakeDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [jackDay, trunkDay, dreamDay]) { expect(l(meteorDay)).not.toBe(l(g)); expect(l(cakeDay)).not.toBe(l(g)); } expect(l(meteorDay)).not.toBe(l(cakeDay));
  });
  it('the shooting star falls across the window with a tail and one pip', () => {
    const { n, pips } = withPips(); n.force('meteor', 0); run(n, 0.6, inAttic); expect(live(n, 'meteorHead').length).toBe(0);
    run(n, 1.2, inAttic); const h = one(n, 'meteorHead'), y1 = h.y; expect(h.on).toBeGreaterThan(0); expect(pips.length).toBe(1); expect(live(n, 'meteorTail').length).toBeGreaterThan(0);
    expect(one(n, 'meteorTail', 0).y).toBeGreaterThan(h.y); run(n, 0.5, inAttic); expect(one(n, 'meteorHead').y).toBeLessThan(y1);
    run(n, 6, inAttic); expect(live(n, 'meteor').length).toBe(0);
    const far = mk(); far.n.force('meteor', 3); run(far.n, 1, nowhere); expect(live(far.n, 'meteor').length).toBe(0);
  });
  it('the cake stands with three candles that go out one by one, a curl of smoke, one pip', () => {
    const { n, pips } = withPips(); n.force('cake', 0); run(n, 2, inKitchen);
    expect(live(n, 'cakePlate').length).toBe(1); expect(live(n, 'cakeBase').length).toBe(1); expect(live(n, 'cakeTop').length).toBe(1); expect(live(n, 'cakeFlame').length).toBe(3); expect(live(n, 'cakeSmoke').length).toBe(0);
    expect(one(n, 'cakeTop').y).toBeGreaterThan(one(n, 'cakeBase').y); expect(one(n, 'cakeFlame', 0).y).toBeGreaterThan(one(n, 'cakeTop').y);
    run(n, 2.8, inKitchen); expect(pips.length).toBe(1); expect(live(n, 'cakeFlame').length).toBeLessThan(3);
    run(n, 1.2, inKitchen); expect(live(n, 'cakeFlame').length).toBe(0); expect(live(n, 'cakeSmoke').length).toBe(1);
    run(n, 14, inKitchen); expect(live(n, 'cake').length).toBe(0);
  });
  it('the ship sails round the globe while she is in the library, and is still under reduced motion', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'globe').length).toBe(0);
    run(n, 3, inLibrary); expect(live(n, 'globeShip').length).toBe(1); expect(live(n, 'globeSail').length).toBe(1); const s = one(n, 'globeShip'); const x0 = s.x; run(n, 2, inLibrary); expect(s.x).not.toBe(x0);
    expect(Math.hypot(s.x + 5.2, s.z - 10.9)).toBeCloseTo(0.46, 2); expect(one(n, 'globeSail').y).toBeGreaterThan(s.y);
    const r = mk({ reducedMotion: true }); run(r.n, 3, inLibrary); const rs = one(r.n, 'globeShip'), rx = rs.x; run(r.n, 5, inLibrary); expect(rs.x).toBe(rx); expect(live(r.n, 'globeShip').length).toBe(1);
  });
  it('reduced motion: no star or cake, a still ship, the same at every hour and date', () => {
    for (const [k, f, c] of [['meteor', meteorDay, inAttic], ['cake', cakeDay, inKitchen]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k).length, k).toBe(0); }
  });
  it('lite draws none, nothing grows, and one pip each at most (never a tune)', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(meteorDay) }); l.n.force('meteor'); run(l.n, 5, inAttic); expect(live(l.n, 'meteor').length).toBe(0); run(l.n, 3, inLibrary); expect(live(l.n, 'globe').length).toBe(0);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inAttic, inKitchen, inLibrary, inTrunk]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['meteors', 'cakes']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 24, spots: [inAttic, inKitchen, inLibrary, inTrunk], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 25: wind-up robot and coffee-table candle ─────────────────────────────
describe("pass 25: wind-up robot and coffee-table candle", () => {
  const inParlour = { x: 7.5, y: 0, z: 5.5 }, inLiving = { x: 17, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };
  it('the plan fits the pool on every rung; shapes are chosen; lite has no robot and only the candle glass and flame', () => {
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    for (const k of ['robotBody', 'robotHead', 'robotFoot', 'candleJar']) expect(h(k), k).toBe(2);
    for (const k of ['robotEye', 'robotKey', 'robotAnt', 'candleWax', 'candleFlame']) expect(h(k), k).toBe(1);
    for (const k of ['candleGlow', 'candleSmoke']) expect(h(k), k).toBe(0);
    expect(p.filter((s) => s.kind === 'robotKey').length).toBe(2); expect(p.filter((s) => s.kind === 'robotFoot').length).toBe(2);
    expect(nooksPlan(2).some((s) => /^robot/.test(s.kind))).toBe(false); expect(nooksPlan(2).filter((s) => /^candle/.test(s.kind)).map((s) => s.kind)).toEqual(['candleJar', 'candleFlame']);
    expect(nooksPlan(1).filter((s) => /^robot/.test(s.kind)).length).toBe(7);
  });
  it('the robot day is rare (about one in five) and not the same days as the others', () => {
    let c = 0; for (let k = 0; k < 400; k++) if (robotDay(k)) c++; expect(c).toBeGreaterThan(40); expect(c).toBeLessThan(160);
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [meteorDay, cakeDay, jackDay, trunkDay, dreamDay]) expect(l(robotDay)).not.toBe(l(g));
  });
  it('the robot walks across the parlour floor, slows as it winds down, stops with one pip, and goes', () => {
    const { n, pips } = withPips(); n.force('robot', 0); run(n, 1.2, inParlour);
    for (const k of ['robotBody', 'robotHead', 'robotKey', 'robotFoot']) expect(live(n, k).length, k).toBeGreaterThan(0);
    const b = one(n, 'robotBody'); const xs = [b.x]; for (let i = 0; i < 6; i++) { run(n, 0.8, inParlour); xs.push(b.x); }
    expect(xs[1]).toBeGreaterThan(xs[0]); expect(xs[2] - xs[1]).toBeGreaterThan(xs[6] - xs[5]); // slower and slower
    expect(one(n, 'robotHead').y).toBeGreaterThan(b.y); expect(one(n, 'robotEye').y).toBeGreaterThan(b.y);
    run(n, 2, inParlour); expect(pips.length).toBe(1); const rest = b.x; expect(rest).toBeCloseTo(9.2, 1); run(n, 1, inParlour); expect(b.x).toBe(rest);
    run(n, 10, inParlour); expect(live(n, 'robot').length).toBe(0);
  });
  it('the key turns while it walks, and the feet take turns', () => {
    const { n } = mk(); n.force('robot', 0); run(n, 1.5, inParlour); const k0 = one(n, 'robotKey', 0), a = [k0.y - one(n, 'robotBody').y]; run(n, 0.3, inParlour); a.push(k0.y - one(n, 'robotBody').y);
    expect(a[1]).not.toBeCloseTo(a[0], 3); expect(Math.hypot(k0.x - one(n, 'robotBody').x + 0.3, k0.y - 0.36 - one(n, 'robotBody').y + 0.32)).toBeLessThan(0.3);
    const f0 = one(n, 'robotFoot', 0), f1 = one(n, 'robotFoot', 1), xs = []; for (let i = 0; i < 6; i++) { run(n, 0.1, inParlour); xs.push((f0.x - f1.x).toFixed(3)); } expect(new Set(xs).size).toBeGreaterThan(2);
  });
  it('it starts only on its day, in the parlour, after a moment there, once', () => {
    const day = [...Array(300).keys()].find(robotDay), off = [...Array(300).keys()].find((k) => !robotDay(k));
    const a = mk({ dayKey: day }); run(a.n, 1, inParlour); expect(live(a.n, 'robot').length).toBe(0); run(a.n, 3, inParlour); expect(live(a.n, 'robot').length).toBeGreaterThan(0); expect(a.n.state.robots).toBe(1);
    run(a.n, 30, inParlour); expect(a.n.state.robots).toBe(1);
    const b = mk({ dayKey: off }); run(b.n, 10, inParlour); expect(b.n.state.robots).toBe(0);
    const c = mk({ dayKey: day }); run(c.n, 10, nowhere); expect(c.n.state.robots).toBe(0);
  });
  it('the candle burns on the coffee table: a flame that flickers, a glow, a thread of smoke; near only', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'candle').length).toBe(0);
    run(n, 3, inLiving); for (const k of ['candleJar', 'candleWax', 'candleFlame', 'candleGlow']) expect(live(n, k).length, k).toBe(1);
    const f = one(n, 'candleFlame'); expect(f.y).toBeGreaterThan(one(n, 'candleWax').y); expect(one(n, 'candleWax').y).toBeGreaterThan(one(n, 'candleJar').y);
    const sz = new Set(); for (let i = 0; i < 8; i++) { run(n, 0.13, inLiving); sz.add(f.size.toFixed(3)); } expect(sz.size).toBeGreaterThan(3);
    run(n, 4, inLiving); expect(Math.hypot(f.x - 18.25, f.z - 6.1)).toBeLessThan(0.1);
  });
  it('reduced motion: no robot, a still flame with no smoke, the same at every hour and date', () => {
    const day = [...Array(300).keys()].find(robotDay), m = mk({ reducedMotion: true, dayKey: day }); m.n.force('robot'); run(m.n, 20, inParlour); expect(live(m.n, 'robot').length).toBe(0);
    const c = mk({ reducedMotion: true }); run(c.n, 3, inLiving); expect(live(c.n, 'candleFlame').length).toBe(1); expect(live(c.n, 'candleSmoke').length).toBe(0); const f = one(c.n, 'candleFlame'), s0 = f.size; run(c.n, 3, inLiving); expect(f.size).toBe(s0);
  });
  it('lite draws no robot and a bare candle; nothing grows', () => {
    const day = [...Array(300).keys()].find(robotDay), l = mk({ lite: true, dayKey: day }); l.n.force('robot'); run(l.n, 5, inParlour); expect(live(l.n, 'robot').length).toBe(0); run(l.n, 3, inLiving); expect(live(l.n, 'candle').length).toBe(2);
    const m = mk({ dayKey: day }); const n0 = m.voice.nooks.length; for (const c of [inParlour, inLiving]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.robots).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 25, spots: [inParlour, inLiving], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 26: flying book and snow globe ─────────────────────────────
describe("pass 26: flying book and snow globe", () => {
  const inLibrary = { x: -9, y: 0, z: 5, }, inBedroom = { x: -0.5, y: 2.4, z: -12 }, nowhere = { x: 60, y: 0, z: 30 };
  const withPips = (o = {}) => { const pips = []; const audio = { isMuted: () => false, peep: (v) => pips.push(v) }; const voice = createHouseVoice({}); return { pips, n: createHouseNooks({ voice, audio, dayKey: 3, now: at(12), ...o }), voice }; };
  it('the plan fits the pool on every rung; shapes are chosen; lite has no book and a bare globe', () => {
    const p = nooksPlan(0), h = (k) => p.find((s) => s.kind === k).hard;
    expect(h('bookCover')).toBe(2); expect(h('snowBase')).toBe(2); expect(h('bookSpark')).toBe(3);
    for (const k of ['bookPage', 'snowHouse', 'snowFlake']) expect(h(k), k).toBe(k === 'snowHouse' ? 2 : 1);
    expect(h('snowDome')).toBe(0);
    expect(p.filter((s) => s.kind === 'bookPage').length).toBe(2); expect(p.filter((s) => s.kind === 'snowFlake').length).toBe(3);
    expect(nooksPlan(2).some((s) => /^book/.test(s.kind))).toBe(false); expect(nooksPlan(2).filter((s) => /^snow/.test(s.kind)).map((s) => s.kind)).toEqual(['snowBase', 'snowDome', 'snowHouse']);
  });
  it('the book day is rare (about one in five) and not the same days as the other rare days', () => {
    let c = 0; for (let k = 0; k < 400; k++) if (bookDay(k)) c++; expect(c).toBeGreaterThan(40); expect(c).toBeLessThan(160);
    const l = (f) => [...Array(60).keys()].filter(f).join(); for (const g of [robotDay, meteorDay, cakeDay, jackDay, trunkDay, dreamDay]) expect(l(bookDay)).not.toBe(l(g));
  });
  it('the book lifts off the desk, flies round the room with wings and sparks, comes back to the desk with one pip, and goes', () => {
    const { n, pips } = withPips(); n.force('book', 0); run(n, 0.2, inLibrary);
    const c = one(n, 'bookCover'), y0 = c.y; expect(Math.hypot(c.x + 9, c.z - 11.5)).toBeLessThan(0.05);
    run(n, 3, inLibrary); expect(c.y).toBeGreaterThan(y0 + 0.5); expect(Math.hypot(c.x + 9, c.z - 7.9)).toBeGreaterThan(1);
    for (const k of ['bookCover', 'bookPage', 'bookSpark']) expect(live(n, k).length, k).toBeGreaterThan(0);
    const w = [one(n, 'bookPage', 0), one(n, 'bookPage', 1)]; expect(Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z)).toBeGreaterThan(0.2);
    let lo = 9, hi = -9; for (let i = 0; i < 12; i++) { run(n, 0.05, inLibrary); lo = Math.min(lo, w[0].y - c.y); hi = Math.max(hi, w[0].y - c.y); } expect(hi - lo).toBeGreaterThan(0.03); // the wings flap
    run(n, 6, inLibrary); expect(c.y).toBeCloseTo(y0, 1); expect(Math.hypot(c.x + 9, c.z - 11.5)).toBeLessThan(0.1); expect(pips.length).toBe(1);
    run(n, 8, inLibrary); expect(live(n, 'book').length).toBe(0);
  });
  it('it starts only on its day, in the library, after a moment there, once', () => {
    const day = [...Array(300).keys()].find(bookDay), off = [...Array(300).keys()].find((k) => !bookDay(k));
    const a = mk({ dayKey: day }); run(a.n, 1, inLibrary); expect(live(a.n, 'book').length).toBe(0); run(a.n, 3, inLibrary); expect(live(a.n, 'book').length).toBeGreaterThan(0); expect(a.n.state.books).toBe(1);
    run(a.n, 40, inLibrary); expect(a.n.state.books).toBe(1);
    const b = mk({ dayKey: off }); run(b.n, 10, inLibrary); expect(b.n.state.books).toBe(0);
    const c = mk({ dayKey: day }); run(c.n, 10, nowhere); expect(c.n.state.books).toBe(0);
  });
  it('the snow globe: a dome over a house on the drawers, flakes drifting down; near only', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'snow').length).toBe(0);
    run(n, 3, inBedroom); for (const k of ['snowBase', 'snowDome', 'snowHouse']) expect(live(n, k).length, k).toBe(1); expect(live(n, 'snowFlake').length).toBeGreaterThan(0);
    expect(one(n, 'snowHouse').y).toBeGreaterThan(one(n, 'snowBase').y);
    const f = one(n, 'snowFlake', 0), ys = new Set(); for (let i = 0; i < 8; i++) { run(n, 0.3, inBedroom); ys.add(f.y.toFixed(3)); } expect(ys.size).toBeGreaterThan(4);
    for (let i = 0; i < 20; i++) { run(n, 0.2, inBedroom); expect(f.y).toBeLessThan(one(n, 'snowDome').y + 0.3); expect(f.y).toBeGreaterThan(one(n, 'snowBase').y - 0.01); }
  });
  it('reduced motion: no book, a still snow globe, the same at every hour and date', () => {
    const day = [...Array(300).keys()].find(bookDay), m = mk({ reducedMotion: true, dayKey: day }); m.n.force('book'); run(m.n, 20, inLibrary); expect(live(m.n, 'book').length).toBe(0);
    const c = mk({ reducedMotion: true }); run(c.n, 3, inBedroom); const f = one(c.n, 'snowFlake', 0), y0 = f.y; run(c.n, 3, inBedroom); expect(f.y).toBe(y0); expect(live(c.n, 'snowDome').length).toBe(1);
  });
  it('lite draws no book and a bare globe; nothing grows', () => {
    const day = [...Array(300).keys()].find(bookDay), l = mk({ lite: true, dayKey: day }); l.n.force('book'); run(l.n, 5, inLibrary); expect(live(l.n, 'book').length).toBe(0); run(l.n, 3, inBedroom); expect(live(l.n, 'snow').length).toBe(3);
    const m = mk({ dayKey: day }); const n0 = m.voice.nooks.length; for (const c of [inLibrary, inBedroom]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); expect(m.n.state.books).toBeLessThanOrEqual(1);
  });
  STILL.push({ pass: 26, spots: [inLibrary, inBedroom], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 27: the resting book and the teddy bear ─────────────────────────────
describe("pass 27: the resting book and the teddy bear", () => {
  const all = (n, kind) => n.slots.filter((s) => s.kind === kind).map((s) => s.f);
  const inLibrary = { x: -9, y: 0, z: 5 }, inKids = { x: 43.2, y: 2.4, z: 8 }, kidsWest = { x: 38.5, y: 2.4, z: 8 }, kidsEast = { x: 47, y: 2.4, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; the new kinds have their shapes; lite has neither book nor teddy', () => {
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length, h = (k) => p.find((s) => s.kind === k).hard;
    expect([cnt('bookSpine'), cnt('bookMark'), cnt('bookLine'), cnt('bookPage'), cnt('teddyEar'), cnt('teddyEye')]).toEqual([3, 5, 6, 2, 2, 2]);
    expect(h('bookSpine')).toBe(2); for (const k of ['bookMark', 'bookLine', 'teddyBody', 'teddyHead', 'teddyEar', 'teddySnout', 'teddyEye', 'teddyNose', 'teddyBow']) expect(h(k), k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(book|teddy)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).some((s) => s.kind === 'bookLine')).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'teddyEye')).toBe(true);
  });
  it('the resting book has a spine on one side, a page strip with edge lines on the other and a gold cross on the cover', () => {
    const day = [...Array(300).keys()].find(bookDay), { n } = mk({ dayKey: day }); n.force('book', 0); run(n, 0.2, inLibrary);
    const c = one(n, 'bookCover');
    for (const [kind, num] of [['bookSpine', 3], ['bookMark', 5], ['bookLine', 6], ['bookPage', 2]]) expect(live(n, kind).length, kind).toBe(num);
    for (const f of all(n, 'bookSpine')) expect(f.x - c.x).toBeGreaterThan(0.04);
    for (const f of [...all(n, 'bookPage'), ...all(n, 'bookLine')]) expect(f.x - c.x).toBeLessThan(-0.08);
    for (const f of all(n, 'bookMark')) { expect(Math.abs(f.x - c.x)).toBeLessThan(0.04); expect(Math.abs(f.y - c.y)).toBeLessThan(0.04); }
    const ys = all(n, 'bookLine').map((f) => f.y.toFixed(3)); expect(new Set(ys).size).toBe(3);
    run(n, 3, inLibrary); // in flight the lines are gone, the wings are out, the cross and the spine fly with the cover
    const c2 = one(n, 'bookCover'); expect(live(n, 'bookLine').length).toBe(0); expect(live(n, 'bookMark').length).toBe(5); expect(live(n, 'bookSpine').length).toBe(3);
    const w = all(n, 'bookPage'); expect(Math.hypot(w[0].x - w[1].x, w[0].z - w[1].z)).toBeGreaterThan(0.2);
    expect(Math.hypot(one(n, 'bookMark', 0).x - c2.x, one(n, 'bookMark', 0).z - c2.z)).toBeLessThan(0.02);
    run(n, 12, inLibrary); expect(live(n, 'book').length).toBe(0);
  });
  it('the teddy sits on the pillow, near only; it turns its head toward her and blinks', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'teddy').length).toBe(0);
    run(n, 3, inKids); for (const k of ['teddyBody', 'teddyHead', 'teddySnout', 'teddyNose', 'teddyBow']) expect(live(n, k).length, k).toBe(1); expect(live(n, 'teddyEar').length).toBe(2);
    const head = one(n, 'teddyHead'), body = one(n, 'teddyBody'); expect(head.y).toBeGreaterThan(body.y); expect(Math.abs(head.x - 43.2)).toBeLessThan(0.06);
    let w0 = 0, e0 = 0; for (let i = 0; i < 40; i++) { run(n, 0.2, kidsWest); w0 = head.x; } for (let i = 0; i < 5; i++) run(n, 0.2, kidsEast);
    expect(head.x).toBeGreaterThan(w0 + 0.01); // the head follows her east (+x)
    let blinks = 0, was = true; const eye = one(n, 'teddyEye', 0); for (let i = 0; i < 400; i++) { run(n, 0.05, inKids, 0.05); const open = eye.on > 0 && eye.g > 0; if (was && !open) blinks++; was = open; } expect(blinks).toBeGreaterThanOrEqual(2);
  });
  it('reduced motion: the teddy sits still, eyes open, the same at every hour and date; the book is not drawn', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); const e = one(m.n, 'teddyEye', 0), h = one(m.n, 'teddyHead'), x0 = h.x; for (let i = 0; i < 100; i++) { run(m.n, 0.2, inKids); expect(e.g).toBe(1); } expect(h.x).toBe(x0);
    const day = [...Array(300).keys()].find(bookDay), b = mk({ reducedMotion: true, dayKey: day }); b.n.force('book'); run(b.n, 20, inLibrary); expect(live(b.n, 'book').length).toBe(0);
  });
  QUIET.push({ pass: 27, spots: [[inKids, /^teddy/]], silent: 'all' });
  STILL.push({ pass: 27, spots: [inLibrary, inKids], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 28: toy train and knitting basket ─────────────────────────────
describe("pass 28: toy train and knitting basket", () => {
  const inKids = { x: 43.2, y: 2.4, z: 8 }, inLiving = { x: 17, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; lite has neither; the shapes are crisp', () => {
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length, h = (k) => p.find((s) => s.kind === k).hard;
    expect([cnt('trainBoiler'), cnt('trainCab'), cnt('trainCar'), cnt('trainChimney'), cnt('trainPuff'), cnt('knitBall'), cnt('knitBand'), cnt('knitStrand')]).toEqual([1, 1, 2, 2, 2, 2, 1, 6]);
    for (const k of ['trainBoiler', 'trainCab', 'trainCar']) expect(h(k), k).toBe(2);
    for (const k of ['trainChimney', 'trainPuff', 'knitBall', 'knitBand', 'knitStrand']) expect(h(k), k).toBe(1);
    expect(nooksPlan(2).some((s) => /^(train|knit)/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).some((s) => s.kind === 'trainCar')).toBe(true);
  });
  it('the train is drawn near the kids\' rug only, runs the oval with wagons behind the engine and steams', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'train').length).toBe(0); expect(live(n, 'knit').length).toBe(0);
    run(n, 3, inKids); expect(live(n, 'trainBoiler').length).toBe(1); expect(live(n, 'trainCar').length).toBe(2);
    const D = NOOKS.train, b = one(n, 'trainBoiler'), c = one(n, 'trainCar', 1);
    const inOval = (f) => Math.abs((f.x - D.x) / D.rx) ** 2 + Math.abs((f.z - D.z) / D.rz) ** 2;
    for (let i = 0; i < 240; i++) { run(n, 0.1, inKids); expect(inOval(b)).toBeCloseTo(1, 5); expect(inOval(c)).toBeCloseTo(1, 5); }
    const x0 = b.x, z0 = b.z; run(n, 4, inKids); expect(Math.hypot(b.x - x0, b.z - z0)).toBeGreaterThan(0.5); // it moves
    expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeGreaterThan(0.2); expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeLessThan(1.2);
    const puffs = n.slots.filter((s) => s.kind === 'trainPuff'); let seen = 0; for (let i = 0; i < 100; i++) { run(n, 0.1, inKids); seen = Math.max(seen, puffs.filter((s) => s.f.g > 0.2).length); } expect(seen).toBe(2);
    const ch = one(n, 'trainChimney', 0); expect(ch.y).toBeGreaterThan(b.y);
  });
  it('the wool by the basket: two balls, a rocking big one with a band and a strand curving up to the rim, near only', () => {
    const { n } = mk(); run(n, 3, inLiving);
    for (const [k, num] of [['knitBall', 2], ['knitBand', 1], ['knitStrand', 6]]) expect(live(n, k).length, k).toBe(num);
    const ball = one(n, 'knitBall', 0), end = one(n, 'knitStrand', 5), start = one(n, 'knitStrand', 0); let lo = 9, hi = -9;
    for (let i = 0; i < 80; i++) { run(n, 0.1, inLiving); lo = Math.min(lo, ball.x); hi = Math.max(hi, ball.x); }
    expect(hi - lo).toBeGreaterThan(0.03); expect(end.y).toBeGreaterThan(start.y); expect(Math.abs(end.x - NOOKS.knit.rim)).toBeLessThan(0.12); expect(Math.abs(start.x - ball.x)).toBeLessThan(0.2);
    run(n, 4, nowhere); expect(live(n, 'knit').length).toBe(0);
  });
  it('reduced motion: both stand still, no steam, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKids); const b = one(m.n, 'trainBoiler'), x0 = b.x; run(m.n, 20, inKids); expect(b.x).toBe(x0); expect(live(m.n, 'trainPuff').length).toBe(0); expect(live(m.n, 'trainCar').length).toBe(2);
  });
  QUIET.push({ pass: 28, spots: [[inKids, /^train/], [inLiving, /^knit/]], silent: 'all' });
  STILL.push({ pass: 28, spots: [inKids, inLiving], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 29: caterpillar ─────────────────────────────
describe("pass 29: caterpillar", () => {
  const live = (n) => n.slots.filter((s) => s.kind.startsWith('larva') && s.f.on > 0 && s.f.g > 0);
  const body = (n, k) => n.slots.find((s) => s.kind === 'larvaBody' && s.k === k).f;
  const head = (n) => n.slots.find((s) => s.kind === 'larvaHead').f;
  const inSolarium = { x: 24.5, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; lite has none; the shapes are crisp', () => {
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length;
    expect([cnt('larvaHead'), cnt('larvaBody'), cnt('larvaFeel')]).toEqual([1, 4, 2]);
    for (const s of p.filter((q) => q.kind.startsWith('larva'))) expect(s.hard, s.kind).toBe(1);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('larva'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('larva')).length).toBe(5);
  });
  it('it is drawn near the table only, stays round the table\'s top, inches along it and humps its back', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inSolarium); expect(live(n).length).toBe(7);
    const D = NOOKS.larva, h = head(n); let lo = 9, hi = -9, up = 0;
    for (let i = 0; i < 520; i++) { run(n, 0.1, inSolarium); lo = Math.min(lo, h.x); hi = Math.max(hi, h.x); for (let k = 0; k < 4; k++) { const b = body(n, k); up = Math.max(up, b.y - (D.y + 0.06)); expect(Math.hypot(b.x - D.x, b.z - D.z)).toBeCloseTo(D.r, 6); } expect(Math.hypot(h.x - D.x, h.z - D.z)).toBeCloseTo(D.r, 6); }
    expect(hi - lo).toBeGreaterThan(0.3); expect(up).toBeGreaterThan(0.02);
    for (let k = 0; k < 3; k++) expect(Math.hypot(body(n, k).x - body(n, k + 1).x, body(n, k).z - body(n, k + 1).z)).toBeLessThan(0.1);
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  it('reduced motion: one straight still caterpillar, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inSolarium); const h = head(m.n), x0 = h.x, y0 = body(m.n, 1).y; run(m.n, 30, inSolarium);
    expect(h.x).toBe(x0); expect(body(m.n, 1).y).toBe(y0); expect(live(m.n).length).toBe(7);
  });
  QUIET.push({ pass: 29, spots: [[inSolarium, /^larva/]], silent: 'all' });
  STILL.push({ pass: 29, spots: [inSolarium], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 30: kettle; smaller train blocks ─────────────────────────────
describe("pass 30: kettle; smaller train blocks", () => {
  const UP = HOUSE_LEVELS.find((l) => l.id === 'upstairs').y;
  const live = (n, p) => n.slots.filter((s) => s.kind.startsWith(p) && s.f.on > 0 && s.f.g > 0);
  const one = (n, kd, k = 0) => n.slots.find((s) => s.kind === kd && s.k === k).f;
  const inKitchen = { x: 9.3, y: 0, z: -5 }, inKids = { x: 43, y: UP, z: 9 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the old painted train on the rug is gone from the shader; the moving one stays', () => {
    for (const k of ['e=d/vec2(1.25,.85)', 'th=tm*.45', 'vec3(.95,.1,.08)']) expect(STORY_FUNCS.includes(k), k).toBe(false);
    expect(nooksPlan(0).filter((s) => s.kind === 'trainBoiler').length).toBe(1);
  });
  it('the moving train\'s blocks are about a quarter smaller and seated on the rug', () => {
    const p = nooksPlan(0), size = (k) => p.find((s) => s.kind === k).size;
    expect(size('trainBoiler')).toBeCloseTo(0.2, 6); expect(size('trainCar')).toBeCloseTo(0.2, 6); expect(size('trainCab')).toBeCloseTo(0.225, 6);
    const { n } = mk(); run(n, 3, inKids);
    for (const kd of ['trainBoiler', 'trainCab', 'trainCar']) { const s = n.slots.find((q) => q.kind === kd); expect(s.f.y - s.size / 2, kd).toBeGreaterThan(UP + 0.005); expect(s.f.y - s.size / 2, kd).toBeLessThan(UP + 0.04); }
    for (let i = 0; i < 100; i++) { run(n, 0.3, inKids); for (const kd of ['trainBoiler', 'trainCab', 'trainCar']) { const s = n.slots.find((q) => q.kind === kd); expect(s.f.y - s.size / 2).toBeLessThan(UP + 0.04); } }
  });
  it('the plan fits the pool on every rung; lite has no kettle life; the shapes are crisp', () => {
    const p = nooksPlan(0), cnt = (k) => p.filter((s) => s.kind === k).length;
    expect([cnt('kettleLid'), cnt('kettleWisp')]).toEqual([1, 3]);
    for (const s of p.filter((q) => q.kind.startsWith('kettle'))) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('kettle'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('kettle')).length).toBe(3);
  });
  it('the kettle is alive near the range only; its lid cap hops and rattles now and then, then sits on the knob', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n, 'kettle').length).toBe(0);
    run(n, 3, inKitchen); expect(live(n, 'kettle').length).toBe(4);
    const D = NOOKS.kettle, lid = one(n, 'kettleLid'); let hop = 0, seated = 9;
    for (let i = 0; i < 700; i++) { run(n, 0.03, inKitchen, 0.03); hop = Math.max(hop, lid.y - D.y); seated = Math.min(seated, lid.y - D.y); expect(Math.hypot(lid.x - D.x, lid.z - D.z)).toBeLessThan(0.01); }
    expect(hop).toBeGreaterThan(0.01); expect(seated).toBeLessThan(0.002);
    run(n, 4, nowhere); expect(live(n, 'kettle').length).toBe(0);
  });
  it('reduced motion: a still kettle, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inKitchen); const lid = one(m.n, 'kettleLid'), y0 = lid.y; run(m.n, 30, inKitchen); expect(lid.y).toBe(y0); expect(live(m.n, 'kettle').length).toBe(4);
  });
  QUIET.push({ pass: 30, spots: [[inKitchen, /^kettle/]], silent: null });
  STILL.push({ pass: 30, spots: [inKitchen], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 31: track ring and tin drummer ─────────────────────────────
describe("pass 31: track ring and tin drummer", () => {
  const ATTIC = HOUSE_LEVELS.find((l) => l.id === 'attic').y;
  const live = (n) => n.slots.filter((s) => s.kind.startsWith('sold') && s.f.on > 0 && s.f.g > 0);
  const inAttic = { x: -17, y: ATTIC, z: -12.6 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the rug has a track ring matching the moving train\'s oval, and no painted wagons', () => {
    expect(STORY_FUNCS.includes('length(d/vec2(1.22,.92))')).toBe(true);
    expect(NOOKS.train.rx).toBe(1.22); expect(NOOKS.train.rz).toBe(0.92);
    for (const k of ['th=tm*.45', 'vec3(.95,.1,.08)']) expect(STORY_FUNCS.includes(k), k).toBe(false);
  });
  it('the plan fits the pool on every rung; the drummer is crisp and has no lite look', () => {
    const p = nooksPlan(0).filter((s) => s.kind.startsWith('sold'));
    expect(p.length).toBe(6); for (const s of p) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('sold'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('sold')).length).toBe(5);
  });
  it('he is alive in the attic only, stands by the toybox and beats his drum in turn', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inAttic); expect(live(n).length).toBe(6);
    const st = n.slots.filter((s) => s.kind === 'soldStick'); let lo = 9, hi = -9, both = 0;
    for (let i = 0; i < 400; i++) { run(n, 0.03, inAttic, 0.03); for (const s of st) { lo = Math.min(lo, s.f.y); hi = Math.max(hi, s.f.y); } if (Math.abs(st[0].f.y - st[1].f.y) > 0.04) both++; }
    expect(hi - lo).toBeGreaterThan(0.05); expect(both).toBeGreaterThan(20);
    for (const s of n.slots.filter((q) => q.kind.startsWith('sold'))) { expect(Math.abs(s.f.x - NOOKS.sold.x)).toBeLessThan(0.3); expect(s.f.y).toBeGreaterThan(ATTIC); expect(s.f.y).toBeLessThan(ATTIC + 0.9); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  STILLNESS.push(['pass 31', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inAttic); const ys = live(m.n).map((s) => s.f.y); run(m.n, 30, inAttic); expect(live(m.n).map((s) => s.f.y)).toEqual(ys); expect(ys.length).toBe(6);
  }]);
  QUIET.push({ pass: 31, spots: [[inAttic, /^sold/]], silent: 'tune' });
  STILL.push({ pass: 31, spots: [inAttic], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 32: garden spider on a thread ─────────────────────────────
describe("pass 32: garden spider on a thread", () => {
  const CELLAR = HOUSE_LEVELS.find((l) => l.id === 'cellar').y;
  const live = (n) => n.slots.filter((s) => s.kind.startsWith('spid') && s.f.on > 0 && s.f.g > 0);
  const inCellar = { x: 23.5, y: CELLAR, z: -6.5 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung (read from the constants); the spider is crisp and has no lite look', () => {
    const p = nooksPlan(0).filter((s) => s.kind.startsWith('spid'));
    expect(p.length).toBe(6); for (const s of p) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('spid'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('spid')).length).toBe(5);
  });
  it('she is alive in the cellar only, hangs from the shelf top and goes down and up', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inCellar); expect(live(n).length).toBe(6);
    const b = n.slots.find((s) => s.kind === 'spidBody'); let lo = 9, hi = -9;
    for (let i = 0; i < 480; i++) { run(n, 0.03, inCellar, 0.03); lo = Math.min(lo, b.f.y); hi = Math.max(hi, b.f.y); }
    expect(hi - lo).toBeGreaterThan(0.5); expect(hi).toBeLessThanOrEqual(NOOKS.spid.y + 0.01); expect(lo).toBeGreaterThan(CELLAR + 0.9);
    for (const s of n.slots.filter((q) => q.kind.startsWith('spid'))) { expect(Math.abs(s.f.x - NOOKS.spid.x)).toBeLessThan(0.3); expect(s.f.y).toBeLessThan(NOOKS.spid.y + 0.1); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  STILLNESS.push(['pass 32', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inCellar); const ys = live(m.n).map((s) => s.f.y); run(m.n, 30, inCellar); expect(live(m.n).map((s) => s.f.y)).toEqual(ys); expect(ys.length).toBe(6);
  }]);
  QUIET.push({ pass: 32, spots: [[inCellar, /^spid/]], silent: 'tune' });
  STILL.push({ pass: 32, spots: [inCellar], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 33: wren on the parlour mantel ─────────────────────────────
describe("pass 33: wren on the parlour mantel", () => {
  const live = (n) => n.slots.filter((s) => s.kind.startsWith('wren') && s.f.on > 0 && s.f.g > 0);
  const inParlour = { x: 12.0, y: 0, z: 7.3 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung (read from the constants); the wrener is crisp and has no lite look', () => {
    const p = nooksPlan(0).filter((s) => s.kind.startsWith('wren'));
    expect(p.length).toBe(6); for (const s of p) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('wren'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('wren')).length).toBe(5);
  });
  it('she is alive in the parlour only, sits on the mantel and hops to the other side', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inParlour); expect(live(n).length).toBe(6);
    const b = n.slots.find((s) => s.kind === 'wrenBody'); let lo = 9, hi = -9, ylo = 9, yhi = -9;
    for (let i = 0; i < 800; i++) { run(n, 0.03, inParlour, 0.03); lo = Math.min(lo, b.f.z); hi = Math.max(hi, b.f.z); ylo = Math.min(ylo, b.f.y); yhi = Math.max(yhi, b.f.y); }
    expect(hi - lo).toBeGreaterThan(NOOKS.wren.gap * 0.9); expect(hi - lo).toBeLessThan(NOOKS.wren.gap * 1.1); expect(ylo).toBeGreaterThan(NOOKS.wren.y); expect(yhi - ylo).toBeGreaterThan(0.05);
    for (const s of n.slots.filter((q) => q.kind.startsWith('wren'))) { expect(Math.abs(s.f.x - NOOKS.wren.x)).toBeLessThan(0.01); expect(Math.abs(s.f.z - NOOKS.wren.z)).toBeLessThan(0.4); expect(s.f.y).toBeGreaterThan(NOOKS.wren.y); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  STILLNESS.push(['pass 33', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); const ys = live(m.n).map((s) => s.f.y); run(m.n, 30, inParlour); expect(live(m.n).map((s) => s.f.y)).toEqual(ys); expect(ys.length).toBe(6);
  }]);
  QUIET.push({ pass: 33, spots: [[inParlour, /^wren/]], silent: 'tune' });
  STILL.push({ pass: 33, spots: [inParlour], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 34: red alarm clock ─────────────────────────────
describe("pass 34: red alarm clock", () => {
  const live = (n) => n.slots.filter((s) => s.kind.startsWith('clk') && s.f.on > 0 && s.f.g > 0);
  const inParlour = { x: -3.6, y: 2.4, z: -12.5 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung (read from the constants); the clock is crisp and has no lite look', () => {
    const p = nooksPlan(0).filter((s) => s.kind.startsWith('clk'));
    expect(p.length).toBe(8); for (const s of p) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => s.kind.startsWith('clk'))).toBe(false);
    expect(nooksPlan(1).filter((s) => s.kind.startsWith('clk')).length).toBe(7);
  });
  it('it is alive in the bedroom only, stands on the chest and shakes while it rings', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inParlour); expect(live(n).length).toBe(8);
    const b = n.slots.find((s) => s.kind === 'clkBody'), bell = n.slots.find((s) => s.kind === 'clkBell'); let lo = 9, hi = -9, blo = 9, bhi = -9;
    for (let i = 0; i < 900; i++) { run(n, 0.03, inParlour, 0.03); lo = Math.min(lo, b.f.x); hi = Math.max(hi, b.f.x); blo = Math.min(blo, bell.f.y); bhi = Math.max(bhi, bell.f.y); }
    expect(hi - lo).toBeGreaterThan(0.008); expect(hi - lo).toBeLessThan(0.02); expect(bhi - blo).toBeGreaterThan(0.005);
    for (const s of n.slots.filter((q) => q.kind.startsWith('clk'))) { expect(Math.abs(s.f.x - NOOKS.clk.x)).toBeLessThan(0.2); expect(Math.abs(s.f.z - NOOKS.clk.z)).toBeLessThan(0.15); expect(s.f.y).toBeGreaterThan(NOOKS.clk.y); expect(s.f.y).toBeLessThan(NOOKS.clk.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  STILLNESS.push(['pass 34', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); const ys = live(m.n).map((s) => [s.f.x, s.f.y]); run(m.n, 30, inParlour); expect(live(m.n).map((s) => [s.f.x, s.f.y])).toEqual(ys); expect(ys.length).toBe(8);
  }]);
  QUIET.push({ pass: 34, spots: [[inParlour, /^clk/]], silent: 'tune' });
  STILL.push({ pass: 34, spots: [inParlour], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 35: metronome ─────────────────────────────
describe("pass 35: metronome", () => {
  const live = (n, p = 'met') => n.slots.filter((s) => new RegExp('^' + p + '[A-Z]').test(s.kind) && s.f.on > 0 && s.f.g > 0);
  const inParlour = { x: 8.7, y: 0, z: 8.5 }, nowhere = { x: 60, y: 0, z: 30 };
  it('the plan fits the pool on every rung; the metronome is crisp, none on lite; the clock bells have rims drawn before them', () => {
    const p = nooksPlan(0), m = p.filter((s) => /^met[A-Z]/.test(s.kind));
    expect(m.length).toBe(7); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^met[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^met[A-Z]/.test(s.kind)).length).toBe(5);
    for (const rung of [0, 1]) { const q = nooksPlan(rung); const rim = q.findIndex((s) => s.kind === 'clkRim'), bell = q.findIndex((s) => s.kind === 'clkBell'); expect(rim).toBeGreaterThan(-1); expect(rim).toBeLessThan(bell); expect(q.filter((s) => s.kind === 'clkBell').length).toBe(2); }
    const bell = p.find((s) => s.kind === 'clkBell'), rimS = p.find((s) => s.kind === 'clkRim'); expect(rimS.size).toBeGreaterThan(bell.size); expect(rimS.rgb[0] + rimS.rgb[1] + rimS.rgb[2]).toBeLessThan(0.1); expect(bell.rgb[1]).toBeGreaterThan(0.7);
  });
  it('it is alive in the parlour only, sits on the piano and its rod swings to both sides', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 3, inParlour); expect(live(n).length).toBe(7);
    const w = n.slots.find((s) => s.kind === 'metWeight'); let lo = 9, hi = -9;
    for (let i = 0; i < 400; i++) { run(n, 0.03, inParlour, 0.03); lo = Math.min(lo, w.f.x); hi = Math.max(hi, w.f.x); }
    expect(lo).toBeLessThan(NOOKS.met.x - 0.08); expect(hi).toBeGreaterThan(NOOKS.met.x + 0.08);
    for (const s of n.slots.filter((q) => /^met[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - NOOKS.met.x)).toBeLessThan(0.3); expect(s.f.y).toBeGreaterThan(NOOKS.met.y); expect(s.f.y).toBeLessThan(NOOKS.met.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  it('reduced motion: upright and still, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inParlour); const w = m.n.slots.find((s) => s.kind === 'metWeight'); expect(w.f.x).toBeCloseTo(NOOKS.met.x, 6); run(m.n, 30, inParlour); expect(w.f.x).toBeCloseTo(NOOKS.met.x, 6);
  });
  QUIET.push({ pass: 35, spots: [[inParlour, /^met[A-Z]/]], silent: 'tune' });
  STILL.push({ pass: 35, spots: [inParlour], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 36: hourglass ─────────────────────────────
describe("pass 36: hourglass", () => {
  const live = (n, p = 'hg') => n.slots.filter((s) => new RegExp('^' + p + '[A-Z]').test(s.kind) && s.f.on > 0 && s.f.g > 0);
  const inHall = { x: -1, y: 0, z: 7 }, nowhere = { x: 60, y: 0, z: 30 };
  const D = NOOKS.hg;
  it('the plan fits the pool on every rung; the hourglass is crisp, none on lite', () => {
    const m = nooksPlan(0).filter((s) => /^hg[A-Z]/.test(s.kind));
    expect(m.length).toBe(7); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^hg[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^hg[A-Z]/.test(s.kind)).length).toBe(6);
  });
  it('it is alive in the hall only; its sand runs down, then it turns over and runs again', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inHall); expect(live(n).length).toBe(7);
    const sand = n.slots.filter((s) => s.kind === 'hgSand'), cap = n.slots.filter((s) => s.kind === 'hgCap');
    const ys = []; for (let i = 0; i < 160; i++) { run(n, 0.1, inHall, 0.1); ys.push([sand[0].f.g, sand[1].f.g, cap[0].f.y - cap[1].f.y, cap[0].f.x]); }
    const first = ys[0], mid = ys[Math.round(60)]; // about 7 s in
    expect(first[0]).toBeGreaterThan(mid[0]); expect(first[1]).toBeLessThan(mid[1]);
    expect(Math.min(...ys.map((v) => v[2]))).toBeLessThan(0.05); // it turned over: the caps pass level
    expect(Math.max(...ys.map((v) => Math.abs(v[3] - D.x)))).toBeGreaterThan(0.05);
    for (const s of n.slots.filter((q) => /^hg[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(0.3); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.4); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  it('reduced motion: upright and still, the same at every hour and date', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inHall); const c = m.n.slots.filter((s) => s.kind === 'hgCap'); const y0 = c[0].f.y; run(m.n, 30, inHall); expect(c[0].f.y).toBeCloseTo(y0, 6); expect(c[0].f.y).toBeGreaterThan(c[1].f.y);
  });
  QUIET.push({ pass: 36, spots: [[inHall, /^hg[A-Z]/]], silent: 'tune' });
  STILL.push({ pass: 36, spots: [inHall], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 37: Newton's cradle ─────────────────────────────
describe("pass 37: Newton's cradle", () => {
  const live = (n) => n.slots.filter((s) => /^crad[A-Z]/.test(s.kind) && s.f.on > 0 && s.f.g > 0);
  const inLib = { x: -9, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };
  const D = NOOKS.crad;
  it('the plan fits the pool on every rung; crisp, none on lite', () => {
    const m = nooksPlan(0).filter((s) => /^crad[A-Z]/.test(s.kind));
    expect(m.length).toBe(11); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some((s) => /^crad[A-Z]/.test(s.kind))).toBe(false);
    expect(nooksPlan(1).filter((s) => /^crad[A-Z]/.test(s.kind)).length).toBe(8);
  });
  it('alive in the library only; the end balls swing out in turn, the middle three never move', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inLib); expect(live(n).length).toBe(11);
    const b = n.slots.filter((s) => s.kind === 'cradBall'); expect(b.length).toBe(5);
    const rec = b.map(() => []);
    for (let i = 0; i < 170; i++) { run(n, 0.1, inLib); b.forEach((s, j) => rec[j].push(s.f.x)); }
    const span = (a) => Math.max(...a) - Math.min(...a);
    expect(span(rec[0])).toBeGreaterThan(0.03); expect(span(rec[4])).toBeGreaterThan(0.03);
    for (const j of [1, 2, 3]) expect(span(rec[j])).toBeLessThan(1e-9);
    // not both ends at once
    let both = 0; for (let i = 0; i < rec[0].length; i++) if (rec[0][i] < rec[1][0] - 0.075 * 1.0 - 0.02 && rec[4][i] > rec[3][0] + 0.075 + 0.02) both++; expect(both).toBe(0);
    for (const s of n.slots.filter((q) => /^crad[A-Z]/.test(q.kind))) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(0.35); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.3); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  STILLNESS.push(['pass 37', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inLib); const b = m.n.slots.filter((s) => s.kind === 'cradBall'); const x0 = b.map((s) => s.f.x); run(m.n, 30, inLib); b.forEach((s, i) => expect(s.f.x).toBeCloseTo(x0[i], 9));
  }]);
  QUIET.push({ pass: 37, spots: [[inLib, /^crad[A-Z]/]], silent: 'tune' });
  STILL.push({ pass: 37, spots: [inLib], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 38: hamster in a wheel ─────────────────────────────
describe("pass 38: hamster in a wheel", () => {
  const isH = (q) => /^ham[A-Z]/.test(q.kind);
  const live = (n) => n.slots.filter((s) => isH(s) && s.f.on > 0 && s.f.g > 0);
  const inHall = { x: -1, y: 0, z: 4 }, nowhere = { x: 60, y: 0, z: 30 };
  const D = NOOKS.ham;
  it('the plan fits the pool on every rung; crisp, none on lite', () => {
    const m = nooksPlan(0).filter(isH); expect(m.length).toBe(16); for (const s of m) expect(s.hard, s.kind).toBeGreaterThan(0);
    expect(nooksPlan(2).some(isH)).toBe(false); expect(nooksPlan(1).filter(isH).length).toBe(12);
  });
  it('alive in the hall only; the wheel turns while she runs and stops when she rests', () => {
    const { n } = mk(); run(n, 3, nowhere); expect(live(n).length).toBe(0);
    run(n, 1, inHall); expect(live(n).length).toBe(16);
    const ring = n.slots.filter((s) => s.kind === 'hamRing'), leg = n.slots.filter((s) => s.kind === 'hamLeg');
    const z0 = ring.map((s) => s.f.z); let moved = 0, legSpan = [1e9, -1e9];
    n.slots.forEach(() => 0); const t0 = n.state.t; expect(t0).toBeGreaterThan(0);
    // sample a whole cycle
    let maxStep = 0, prev = ring[0].f.z, still = 0;
    for (let i = 0; i < Math.round(D.cycle / 0.05); i++) { run(n, 0.05, inHall, 0.05); const z = ring[0].f.z; maxStep = Math.max(maxStep, Math.abs(z - prev)); if (Math.abs(z - prev) < 1e-9) still++; prev = z; legSpan = [Math.min(legSpan[0], leg[0].f.z), Math.max(legSpan[1], leg[0].f.z)]; if (Math.abs(z - z0[0]) > 0.05) moved++; }
    expect(moved).toBeGreaterThan(20); expect(still).toBeGreaterThan(40); expect(legSpan[1] - legSpan[0]).toBeGreaterThan(0.03);
    for (const s of n.slots.filter(isH)) { expect(Math.abs(s.f.x - D.x)).toBeLessThan(0.03); expect(Math.abs(s.f.z - D.z)).toBeLessThan(0.25); expect(s.f.y).toBeGreaterThan(D.y); expect(s.f.y).toBeLessThan(D.y + 0.5); }
    run(n, 4, nowhere); expect(live(n).length).toBe(0);
  });
  it('the wheel is seamless from one cycle to the next', () => {
    const { n } = mk(); const ring = n.slots.filter((s) => s.kind === 'hamRing'); run(n, 1, inHall);
    const rec = []; const t0 = n.state.t;
    run(n, D.cycle - (t0 % D.cycle), inHall); rec.push(ring.map((s) => s.f.z + s.f.y * 7));
    run(n, D.cycle, inHall); rec.push(ring.map((s) => s.f.z + s.f.y * 7));
    rec[0].forEach((v, i) => expect(v).toBeCloseTo(rec[1][i], 6));
  });
  STILLNESS.push(['pass 38', () => {
    const m = mk({ reducedMotion: true }); run(m.n, 3, inHall); const b = m.n.slots.filter(isH); const z0 = b.map((s) => s.f.z); run(m.n, 30, inHall); b.forEach((s, i) => expect(s.f.z).toBeCloseTo(z0[i], 9));
  }]);
  QUIET.push({ pass: 38, spots: [[inHall, /^ham[A-Z]/]], silent: 'tune' });
  STILL.push({ pass: 38, spots: [inHall], secs: 8, a: [8, 3], b: [23, 99] });
});

// ───────────────────────────── pass 39: the larger hamster ─────────────────────────────
describe("pass 39: the larger hamster", () => {
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); return { voice, n: createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }) }; };
  const inHall = { x: -1, y: 0, z: 4 };
  const by = (m, k) => m.n.slots.find((s) => s.kind === k);
  it('about 1.5 times larger, with a belly and a nose; pool grew by two', () => {
    const plan = nooksPlan(0), sz = (k) => plan.find((s) => s.kind === k).size;
    expect(sz('hamBody')).toBeGreaterThanOrEqual(0.17 * 1.7); expect(sz('hamHead')).toBeGreaterThanOrEqual(0.11 * 1.45);
    for (const k of ['hamBelly', 'hamNose']) expect(plan.find((s) => s.kind === k).hard, k).toBeGreaterThan(0);
    expect(plan.filter((s) => /^ham/.test(s.kind)).length).toBe(16); expect(VX.nooks.high).toBeGreaterThanOrEqual(384); expect(VX.nooks.low).toBeGreaterThanOrEqual(304);
  });
  it('the belly sits below the body and the nose in front of the head; the wheel clears the shelf lip', () => {
    const m = mk(); run(m.n, 4, inHall);
    expect(by(m, 'hamBelly').f.y).toBeLessThan(by(m, 'hamBody').f.y);
    expect(by(m, 'hamNose').f.z).toBeLessThan(by(m, 'hamHead').f.z);
    const ring = m.n.slots.filter((s) => s.kind === 'hamRing'), low = Math.min(...ring.map((s) => s.f.y)); expect(low).toBeGreaterThan(NOOKS.ham.y + 0.06);
  });
  it('still under reduced motion and none on lite; identical at any hour', () => {
    const l = mk({ lite: true }); run(l.n, 3, inHall); expect(l.n.slots.filter((s) => /^ham/.test(s.kind) && s.f.on > 0).length).toBe(0);
  });
  STILL.push({ pass: 39, spots: [inHall], secs: 5, a: [7, 1], b: [23, 50] });
});

// ───────────────────────────── pass 40: lava lamp ─────────────────────────────
describe("pass 40: lava lamp", () => {
  const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); return { voice, n: createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }) }; };
  const inKids = { x: 42, y: NOOKS.lamp.y - 0.8, z: 9 };
  const lamp = (m) => m.n.slots.filter((s) => /^lamp/.test(s.kind));
  it('seven slots on high, six on low, none on lite; pool fits', () => {
    const c = (r) => nooksPlan(r).filter((s) => /^lamp/.test(s.kind)).length;
    expect([c(0), c(1), c(2)]).toEqual([7, 6, 0]);
  });
  it('the blobs rise and sink inside the column while she is in the kids room; off when away', () => {
    const m = mk(); const ys = []; for (let i = 0; i < 40; i++) { run(m.n, 1, inKids); ys.push(lamp(m).filter((s) => s.kind === 'lampBlob').map((s) => s.f.y)); }
    const base = lamp(m).find((s) => s.kind === 'lampBase').f.y, cap = lamp(m).find((s) => s.kind === 'lampCap').f.y;
    const all = ys.flat(); expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.1); expect(Math.min(...all)).toBeGreaterThan(base); expect(Math.max(...all)).toBeLessThan(cap);
    const far = mk(); run(far.n, 3, { x: 0, y: 0, z: 0 }); expect(lamp(far).filter((s) => s.f.on > 0).length).toBe(0);
  });
  it('still under reduced motion at any hour; none on lite', () => {
    const l = mk({ lite: true }); run(l.n, 3, inKids); expect(lamp(l).filter((s) => s.f.on > 0).length).toBe(0);
  });
  STILL.push({ pass: 40, spots: [inKids], secs: 5, a: [7, 1], b: [23, 50] });
});

// ───────────────────────────── the Old House's small plan, wing and glow tests (folded in, test diet step 19) ─────────────────────────────
// A stacked plan's wall rows hold her from the floors under their tops. A flight that rises over a lower room's wall must not stop
// her on its last metre: a row under a flight holds her only FLIGHT_CLEAR under the flight's surface at that spot.
describe("a stacked plan's wall rows under a flight", () => {
  const levels = { low: 0, mid: 0.85, high: 2.8 };
  const levelY = (id) => levels[id];
  const plan = { rooms: [], stairs: [{ id: 'up', from: 'mid', to: 'high', x0: 0, z0: 0, x1: 3, z1: 0, width: 2 }] };
  const span = stackSpan(plan, levelY);
  it("cap a lower wall under the flight's top step well under its surface, so she climbs over it", () => {
    const top = span(3, 0, 0, 2.78);
    expect(top.y1).toBeCloseTo(2.8 - FLIGHT_CLEAR, 9);
    const her = 2.8 - 0.54 * (1.95 / 3);
    expect(her).toBeGreaterThanOrEqual(top.y1);
    expect(span(3, 0.9, 0, 2.78).y1).toBeCloseTo(2.8 - FLIGHT_CLEAR, 9);
  });
  it('leaves every other row as it was', () => {
    expect(span(3, 2.5, 0, 2.78).y1).toBeCloseTo(2.48, 9);
    expect(span(5, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9);
    expect(span(3, 0, 2.8, 5.4).y1).toBeCloseTo(5.1, 9);
    expect(span(0, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9);
    expect(stackSpan({ rooms: [] }, levelY)(3, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9);
    expect(FLIGHT_CLEAR).toBeGreaterThan(0.54 * 0.7);
  });
});

// The east wing's words: three lines take a word from the set (the children, the bathroom); every other line reads the same in both.
const { LINES: WING_LINES, TAKES: WING_TAKES } = await import('../src/world/housewingwords.js');
const { phrase: wingPhrase, hasPhrase: wingHasPhrase } = await import('../src/clanphrases.js');
const { words: wingSetWords } = await import('../src/wordset.js');
const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
const wingClan = await import('../src/clanwords.js');
const wingOff = await import('../src/offclanwords.js');
const { HOUSE_WING_FINDS, HOUSE_WING_HINTS } = await import('../src/world/housewingthings.js');
describe("the east wing's words", () => {
  const IDS = Object.keys(WING_LINES);
  const read = (id) => (WING_TAKES[id] ? wingPhrase(id, wingSetWords().OUTSIDE_WORDS[WING_TAKES[id]]) : wingPhrase(id));
  it('every find, hint and the yarn spot has a line, in both sets, and none is empty', () => {
    for (const f of HOUSE_WING_FINDS) expect(wingHasPhrase(`house.find.${f.id}`), f.id).toBe(true);
    for (const h of HOUSE_WING_HINTS) expect(wingHasPhrase(h.words), h.words).toBe(true);
    expect(wingHasPhrase('house.yarn.living')).toBe(true);
    for (const id of IDS) expect(read(id), id).toMatch(/\S/);
    withOffWords(() => { for (const id of IDS) expect(read(id), id).toMatch(/\S/); });
  });
  it('the lines read the same in both sets, except the three that take a word, which differ only in that word', () => {
    const family = Object.fromEntries(IDS.map((id) => [id, read(id)]));
    let everyday;
    withOffWords(() => { everyday = Object.fromEntries(IDS.map((id) => [id, read(id)])); });
    for (const id of IDS) {
      if (!WING_TAKES[id]) { expect(everyday[id], id).toBe(family[id]); continue; }
      expect(everyday[id], id).not.toBe(family[id]);
    }
    expect(Object.keys(WING_TAKES).length).toBe(3);
    expect(family['house.find.bunk']).toBe('Top bunk! The best view in the Twoleg kits’ room.');
    expect(everyday['house.find.bunk']).toBe('Top bunk! The best view in the kids’ room.');
    expect(family['house.hint.bath']).toBe('Something drips in the washing-place. Plink, plink.');
    expect(everyday['house.hint.bath']).toBe('Something drips in the bathroom. Plink, plink.');
  });
  it('the word keys `kids` and `wash` are in both sets and differ', () => {
    for (const k of ['kids', 'wash']) {
      expect(typeof wingClan.OUTSIDE_WORDS[k]).toBe('string');
      expect(typeof wingOff.OUTSIDE_WORDS[k]).toBe('string');
      expect(wingClan.OUTSIDE_WORDS[k]).not.toBe(wingOff.OUTSIDE_WORDS[k]);
    }
  });
  it('the everyday lines carry no series word', () => {
    withOffWords(() => { for (const id of IDS) expect(bannedIn(read(id)), id).toBeNull(); });
  });
  it("no series word is a string literal in the wing's own files", () => {
    const series = /\b(Twoleg|Twolegs|kittypet|loner|rogue|Clan|ThunderClan|warrior|apprentice|kits?)\b/;
    for (const f of readdirSync(new URL('../src/world/', import.meta.url)).filter((n) => /^housewing(finds|things|parts|plan|moves|far)\.js$/.test(n))) {
      const src = readSource(`src/world/${f}`).split('\n').filter((l) => !l.trim().startsWith('//')).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
      const literals = src.match(/'[^'\n]*'|"[^"\n]*"|`[^`\n]*`/g) ?? [];
      expect(literals.filter((s) => series.test(s)), f).toEqual([]);
    }
  });
});

// The east wing's shell (milestone 1): its wall sections sink and rise like the old ones, the parlour's east wall is the only old wall
// that changed, the wing stair is walled like the others, and the wing builds and goes away with the house. Builds need the canvas stub.
describe("the east wing's shell", () => {
  const WING_OWNERS = new Set(['livingroom', 'solarium', 'kids', 'bath', 'wing', 'wonder', 'wonderstair']);
  const mine = (s) => WING_OWNERS.has(s.owner);
  let H, SH, build, CAT_LOOK_Y, sections, THREE;
  const realDocument = globalThis.document;
  beforeAll(async () => {
    const { canvasStub } = await import('./helpers/growriver.js');
    vi.stubGlobal('document', canvasStub);
    THREE = await import('three');
    H = await import('../src/world/houseplan.js');
    SH = await import('../src/housewalls.js');
    await (await import('../src/world/housestages.js')).loadHouseStages();
    ({ build } = await import('../src/world/house.js'));
    ({ CAT_LOOK_Y } = await import('../src/cat/model.js'));
    sections = H.houseSections();
  });
  afterAll(() => { vi.stubGlobal('document', realDocument); });
  it('sinks and rises its wall sections like the old ones: a wall between the camera and her goes down, the rest stand', () => {
    const { createWallSink, makeView, SINK } = SH;
    const sink = createWallSink(sections, { reducedMotion: true });
    sink.settle(makeView({ x: 18, y: 0, z: 7 }, { x: 18, y: 2.2, z: 13.5 }, CAT_LOOK_Y, {}));
    const south = sections.filter((s) => s.owner === 'livingroom' && s.side === 's' && s.kind === 'wall');
    expect(south.length).toBeGreaterThan(0);
    for (const s of south) expect(sink.fraction(s.id), s.id).toBeLessThan(1);
    for (const s of sections.filter((q) => q.owner === 'livingroom' && q.side === 'n' && q.kind === 'wall')) expect(sink.fraction(s.id), s.id).toBe(1);
    const glass = sections.filter((s) => s.owner === 'solarium' && s.window);
    expect(glass.length).toBe(6);
    sink.settle(makeView({ x: 26, y: 0, z: 7 }, { x: 26, y: 2.0, z: 13.5 }, CAT_LOOK_Y, {}));
    for (const s of glass.filter((q) => q.side === 's')) expect(sink.fraction(s.id)).toBeLessThan(SINK.paneHide);
  });
  it("cuts a doorway in the parlour's east wall and leaves every other old wall as it was", () => {
    const e = sections.filter((s) => s.owner === 'parlour' && s.side === 'e');
    const lintel = e.filter((s) => s.kind === 'lintel');
    expect(lintel).toHaveLength(1);
    expect([lintel[0].z0, lintel[0].z1]).toEqual([9.2, 11.2]);
    for (const s of e.filter((q) => q.kind === 'wall')) expect(s.z1 <= 9.2 + 1e-9 || s.z0 >= 11.2 - 1e-9, s.id).toBe(true);
    const old = sections.filter((s) => !mine(s) && !(s.owner === 'parlour' && s.side === 'e'));
    const key = old.map((s) => [s.id, s.kind, s.x0, s.z0, s.x1, s.z1, s.base, s.height, s.outer]);
    expect(old).toHaveLength(88);
    expect(createHash('sha1').update(JSON.stringify(key)).digest('hex')).toBe('a7846958beaad90fdc0b89402a492bfe8fe1a664');
  });
  it('walls the wing stair like the others, 0.286 up, and the ground keeps to its own side of the walls', () => {
    const walls = sections.filter((s) => s.owner === 'wing');
    expect(walls.map((s) => s.side).sort()).toEqual(['n', 'n', 'n', 's', 's', 's']);
    for (const s of walls) { expect(s.kind).toBe('stair'); expect(s.outer).toBe(true); expect(s.base).toBe(0); }
    const area = H.houseArea();
    for (const x of [31, 33, 35, 37]) for (const z of [5.4, 8.6]) expect(area.ground.y(x, z), `${x},${z}`).toBe(0);
    expect(area.ground.y(34.2, 7)).toBeCloseTo(1.2, 6);
    expect(area.ground.y(37.5, 7)).toBeCloseTo(2.14, 2);
  });
  it('builds with the headless document stub, gives every section its mesh, and puts the wing away with the house', () => {
    const scene = new THREE.Scene();
    const area = build(scene);
    for (const s of sections.filter(mine)) expect(area.house.sectionMeshes.get(s.id), s.id).toBeTruthy();
    const g = scene.children.find((c) => c.userData?.houseWalls === 'living');
    expect(g.visible).toBe(false);
    expect(g.children.length).toBeGreaterThan(0);
    const life = area.life({ scene, reducedMotion: true });
    life.settle(new THREE.Vector3(18, 0, 7), new THREE.PerspectiveCamera());
    expect(g.visible).toBe(true);
    life.dispose();
    expect(g.visible).toBe(true);
  });
});

// The glow: the light patch, firelight and sway uniforms (pass 2), and the clock tint, her walk and the rain (pass 3). No geometry, no light.
const { windowPatches, WIN_SLOTS, LAMP_SLOTS, LIVE_WIN } = await import('../src/world/houseglow.js');
const { HOUSE_WINDOWS, HOUSE_ROOMS, HOUSE_LAMPS } = await import('../src/world/houseplan.js');
describe('the old house glow', () => {
  const mkGlow = () => createHouseGlow({ windows: HOUSE_WINDOWS, rooms: HOUSE_ROOMS, levels: HOUSE_LEVELS, lamps: HOUSE_LAMPS });
  const liveWins = (g) => g.uniforms.uWin.value.filter((v) => v.w > 0);
  it("throws a sun patch inside the room under every window but the cellar's", () => {
    const patches = windowPatches(HOUSE_WINDOWS, HOUSE_ROOMS, HOUSE_LEVELS);
    expect(patches.length).toBe(HOUSE_WINDOWS.filter((w) => HOUSE_ROOMS.find((r) => r.id === w.room).level !== 'cellar').length);
    for (const p of patches) {
      const w = HOUSE_WINDOWS.find((q) => Math.abs((q.side === 'n' || q.side === 's' ? p.x : p.z) - q.at) < 1e-9);
      expect(w).toBeTruthy();
    }
    const hall = HOUSE_ROOMS.find((r) => r.id === 'hall');
    for (const p of patches.filter((q) => q.level === 'ground' && q.z > hall.minZ && q.z < hall.maxZ && q.x > hall.minX && q.x < hall.maxX)) expect(p.iz).toBe(-1);
  });
  it('lights the windows nearest her on her floor by day, none at dusk, fewer on LOW', () => {
    const g = mkGlow();
    g.update(1, { x: 0, y: 0, z: 7 }, {});
    expect(liveWins(g).length).toBeGreaterThan(0);
    expect(liveWins(g).length).toBeLessThanOrEqual(WIN_SLOTS);
    const low = mkGlow();
    low.update(1, { x: 0, y: 0, z: 7 }, { low: true });
    expect(liveWins(low).length).toBeLessThanOrEqual(LIVE_WIN.low);
    g.update(1, { x: 0, y: 0, z: 7 }, { dusk: true });
    expect(liveWins(g)).toHaveLength(0);
    expect(g.uniforms.uDusk.value).toBe(1);
  });
  it('lights no window on another floor', () => {
    const g = mkGlow();
    g.update(1, { x: 0, y: 40, z: 7 }, {});
    expect(liveWins(g)).toHaveLength(0);
  });
  it('holds every time-driven thing still under reduced motion and on LOW', () => {
    for (const o of [{ still: true }, { low: true }]) {
      const g = mkGlow();
      g.update(12.3, { x: 0, y: 0, z: 7 }, o);
      expect(g.uniforms.uTime.value).toBe(0);
      expect(g.uniforms.uFlick.value).toBe(0);
    }
    const g = mkGlow();
    g.update(12.3, { x: 0, y: 0, z: 7 }, {});
    expect(g.uniforms.uTime.value).toBe(12.3);
    expect(g.uniforms.uFlick.value).toBe(1);
  });
  it('keeps the nearest lamps live (never more than the slots) and the fire in the parlour', () => {
    const g = mkGlow();
    g.update(1, { x: 12, y: 0, z: 9 }, {});
    const lamps = g.uniforms.uLamp.value.filter((v) => v.w > 0);
    expect(lamps.length).toBeGreaterThan(0);
    expect(lamps.length).toBeLessThanOrEqual(LAMP_SLOTS);
    const parlour = HOUSE_ROOMS.find((r) => r.id === 'parlour');
    expect(FIRE.x).toBeGreaterThan(parlour.minX);
    expect(FIRE.x).toBeLessThan(parlour.maxX);
    expect(FIRE.z).toBeGreaterThan(parlour.minZ);
    expect(FIRE.z).toBeLessThan(parlour.maxZ);
  });
  it('tints the house by the clock: cool morning, gold noon, amber evening, blue night', () => {
    const m = dayPart(7.5), n = dayPart(12), e = dayPart(17.5), k = dayPart(23);
    expect(m.tone[2]).toBeGreaterThan(m.tone[0]);
    expect(n.tone[0]).toBeGreaterThan(n.tone[2]);
    expect(e.tone[0] / e.tone[2]).toBeGreaterThan(n.tone[0] / n.tone[2]);
    expect(k.tone[2]).toBeGreaterThan(k.tone[0]);
    expect(k.night).toBe(1);
    expect(n.night).toBe(0);
    expect(dayPart(15).tone).toEqual([1.1, 1.0, 0.82]);
    const out = { tone: [0, 0, 0], sun: [0, 0, 0], lit: [0, 0, 0], env: 0, sunK: 0, lampK: 0, night: 0 };
    expect(dayPart(30, out)).toBe(out);
  });
  it("carries her walk and the fire's burst into the uniforms, and the rain dims the sun patches", () => {
    const g = mkGlow();
    g.update(1, { x: 12, y: 0, z: 9 }, { energy: 0.8, burst: 0.5 });
    expect(g.uniforms.uCat.value.w).toBeCloseTo(0.8);
    expect(g.uniforms.uBurst.value).toBeCloseTo(0.5);
    const dry = g.uniforms.uWin.value.find((v) => v.w > 0)?.w ?? 0;
    g.update(1, { x: 12, y: 0, z: 9 }, { rain: 1 });
    expect(g.uniforms.uRain.value).toBe(1);
    const wet = g.uniforms.uWin.value.find((v) => v.w > 0)?.w ?? 0;
    expect(wet).toBeLessThan(dry);
  });
  it('holds her dust, the crackle and the time still under reduced motion and on LOW', () => {
    for (const o of [{ still: true }, { low: true }]) {
      const g = mkGlow();
      g.update(5, { x: 12, y: 0, z: 9 }, { ...o, energy: 1, burst: 1 });
      expect(g.uniforms.uCat.value.w).toBe(0);
      expect(g.uniforms.uBurst.value).toBe(0);
      expect(g.uniforms.uTime.value).toBe(0);
    }
  });
});

// ───────────────────────────── HSE-2: the cat's things in the rooms (beauty pass) ─────────────────────────────
// A feather wand and a felt mouse on the hall runner, a scratching post in the living room, pulled threads on a wing chair arm,
// a cat bed in the bedroom, a bowl, a water dish and some kibble in the kitchen (housetoyplan.js rows,
// housetoys.js builders). Still, low, walked over; no collider, perch, path or spot moves. Drawn into the room's walked-over mesh
// (the post into its prop merge, no caster), so no level gains a mesh. Triangles, before -> after, by the budget test's measure
// (test/housebudget.test.js, dusk, her cat alone): the ground floor 70,255 -> 70,567 against its 70,600 (the pieces: 312 of them);
// upstairs gains the bed's 186 (it is no level's worst); meshes and casters 0 -> 0.
await (await import('../src/world/housestages.js')).loadHouseStages(); // the cat's things are drawn from the wing stage (housestagewing.js), as the game loads it before build()
const TOYS = await import('../src/world/housetoyplan.js');
const HP = await import('../src/world/housefurniture.js');
const THREE = await import('three');
const HT = await import('../src/world/housethings.js');
const { HOUSE_FURNITURE, HOUSE_DOORWAYS, HOUSE_STAIRS, HOUSE_SPAWN, TALL_H, houseColliders } = await import('../src/world/houseplan.js');
describe('HSE-2: the cat\'s things', () => {
  const rows = TOYS.TOY_ROWS;
  const plan = P.furniture.filter((f) => rows.some((t) => t.id === f.id));
  const wear = (f) => f.kind.endsWith('wear'); // drawn on a piece, so on its footprint
  const rect = (f) => { const c = Math.abs(Math.cos(f.rotY)), s = Math.abs(Math.sin(f.rotY)); const hx = (f.w * c + f.d * s) / 2, hz = (f.w * s + f.d * c) / 2; return { x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz }; };
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
  const toSegment = (r, [ax, az], [bx, bz]) => { // the least distance from a rectangle to a segment (sampled every 5 cm)
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05)); let best = Infinity;
    for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; best = Math.min(best, Math.hypot(Math.max(0, r.x0 - x, x - r.x1), Math.max(0, r.z0 - z, z - r.z1))); }
    return best;
  };
  const tris = (f) => { const g = HP.furnitureGeometry(f); return g.index ? g.index.count / 3 : g.attributes.position.count / 3; };

  it('is eight rows in the plan, apart from the rooms\' own rows, on their rooms\' levels', () => {
    expect(rows.length).toBe(8);
    expect(plan.length).toBe(8);
    expect(new Set(P.furniture.map((f) => f.id)).size).toBe(P.furniture.length);
    expect(HOUSE_FURNITURE.some((f) => rows.some((t) => t.id === f.id))).toBe(false); // the rooms' own rows are what they were (housewingplan.test.js pins their hash)
    for (const f of plan) expect(f.level, f.id).toBe(P.rooms.find((r) => r.id === f.room).level);
    expect(new Set(rows.map((f) => f.kind))).toEqual(new Set(['toy', 'smallpost', 'armwear', 'catbed', 'bowl']));
  });

  it('every one lies inside its room\'s floor, clear of every other piece (0.15 m), doorway, stair, route and story spot', () => {
    const others = P.furniture.filter((f) => !['rug', 'runner'].includes(f.kind)); // a toy may lie on a rug or the runner
    for (const f of plan) {
      const room = P.rooms.find((r) => r.id === f.room);
      const r = rect(f);
      expect(r.x0, f.id).toBeGreaterThanOrEqual(room.minX + 0.1); expect(r.x1, f.id).toBeLessThanOrEqual(room.maxX - 0.1);
      expect(r.z0, f.id).toBeGreaterThanOrEqual(room.minZ + 0.1); expect(r.z1, f.id).toBeLessThanOrEqual(room.maxZ - 0.1);
      if (wear(f)) { // drawn on its host: the same footprint as a solid piece in the room, and no taller than it
        const host = others.find((o) => !rows.some((t) => t.id === o.id) && o.room === f.room && o.x === f.x && o.z === f.z && o.rotY === f.rotY && o.w === f.w && o.d === f.d);
        expect(host, f.id).toBeTruthy();
        expect(f.h, f.id).toBeLessThanOrEqual(host.h);
        continue;
      }
      for (const o of others) if (o.id !== f.id && o.room === f.room && !(wear(o))) expect(gap(r, rect(o)), `${f.id} / ${o.id}`).toBeGreaterThanOrEqual(0.15 - 1e-9);
      for (const d of HOUSE_DOORWAYS.filter((q) => q.rooms.includes(f.room))) { // the opening: width along its wall
        const seg = d.axis === 'x' ? [[d.x, d.z - d.width / 2], [d.x, d.z + d.width / 2]] : [[d.x - d.width / 2, d.z], [d.x + d.width / 2, d.z]];
        expect(toSegment(r, ...seg), `${f.id} / ${d.id}`).toBeGreaterThanOrEqual(0.15);
      }
      const opens = [...HOUSE_DOORWAYS.filter((q) => q.rooms.includes(f.room)).map((d) => [d.x, d.z])];
      for (const s of HOUSE_STAIRS) {
        const alongZ = s.x0 === s.x1;
        const sr = alongZ ? { x0: s.x0 - s.width / 2, x1: s.x0 + s.width / 2, z0: Math.min(s.z0, s.z1), z1: Math.max(s.z0, s.z1) } : { x0: Math.min(s.x0, s.x1), x1: Math.max(s.x0, s.x1), z0: s.z0 - s.width / 2, z1: s.z0 + s.width / 2 };
        expect(gap(r, sr), `${f.id} / stair ${s.id}`).toBeGreaterThanOrEqual(0.15);
        for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z1]]) if (x >= room.minX - 0.01 && x <= room.maxX + 0.01 && z >= room.minZ - 0.01 && z <= room.maxZ + 0.01) opens.push([x, z]);
      }
      if (HOUSE_SPAWN.x >= room.minX && HOUSE_SPAWN.x <= room.maxX && HOUSE_SPAWN.z >= room.minZ && HOUSE_SPAWN.z <= room.maxZ) opens.push([HOUSE_SPAWN.x, HOUSE_SPAWN.z]);
      for (let i = 0; i < opens.length; i++) for (let j = i + 1; j < opens.length; j++) expect(toSegment(r, opens[i], opens[j]), `${f.id} on a route`).toBeGreaterThanOrEqual(0.08);
      const spots = [...HT.HOUSE_YARN_SPOTS, ...HT.HOUSE_SCENICS, ...HT.HOUSE_FINDS, ...HT.HOUSE_MICE, ...HT.HOUSE_GOLD_MICE, ...HT.HOUSE_HIDES, ...HT.HOUSE_KNOCKABLES.flatMap((k) => [k, { x: k.fallTo.x, z: k.fallTo.z }])];
      for (const s of spots) expect(toSegment(r, [s.x, s.z], [s.x2 ?? s.x, s.z2 ?? s.z]), `${f.id} on a spot at ${s.x},${s.z}`).toBeGreaterThanOrEqual(0.3);
    }
  });

  it('is low, still and walked over: no collider, no ledge, no fade, nothing tall; the post is the one solid piece and throws no shadow', () => {
    for (const f of plan) {
      expect(f.h, f.id).toBeLessThan(TALL_H);
      expect(f.ledge, f.id).toBeUndefined(); expect(f.fade, f.id).toBeUndefined();
      if (f.kind === 'smallpost') { expect(f.r, f.id).toBeGreaterThan(0); expect(f.nocast, f.id).toBe(true); expect(f.h, f.id).toBeLessThanOrEqual(0.6); expect(Math.min(f.w, f.d), f.id).toBeLessThanOrEqual(0.4); } else expect(f.r, f.id).toBe(0);
    }
    const colliders = houseColliders(P);
    expect(colliders.filter((c) => plan.some((f) => f.r === 0 && !wear(f) && Math.hypot(c.x - f.x, c.z - f.z) < f.w / 2)).length).toBe(0); // the flat ones have none under them
    expect(colliders.filter((c) => Math.hypot(c.x - 16.4, c.z - 3.4) < 0.3).length).toBeGreaterThan(0); // the post has
    for (const f of plan.filter((q) => q.r === 0)) expect(f.h, f.id).toBeLessThanOrEqual(0.7); // houseplan.test.js's rule for what is walked over
  });

  it('draws into the rooms\' existing meshes: the flat ones into one walked-over, shadowless mesh a room; each level\'s count stays at or under its ceiling', () => {
    const mat = new THREE.MeshBasicMaterial();
    const flat = plan.filter((f) => f.r === 0);
    for (const room of ['hall', 'kitchen', 'bedroom', 'parlour']) {
      const list = P.furniture.filter((f) => f.room === room && f.r === 0);
      const m = HP.flatsMesh(list, 0, mat, `houseFlats:${room}`);
      expect(m.isMesh, room).toBe(true); expect(m.castShadow, room).toBe(false); expect(m.userData.noMerge && m.userData.houseFlat, room).toBeTruthy(); // the one mesh of the room's walked-over things, as before
      expect(list.some((f) => flat.includes(f)), room).toBe(true);
    }
    const post = plan.find((f) => f.kind === 'smallpost');
    expect(HP.furnitureMesh(post, mat).castShadow).toBe(false);
    // triangles by level, then in all: ceilings with the ground floor's 400 of room in the house budget (housebudget.test.js)
    const by = {}; for (const f of plan) { const t = tris(f); expect(t, f.id).toBeLessThanOrEqual(200); by[f.level] = (by[f.level] ?? 0) + t; }
    expect(by.ground).toBeLessThanOrEqual(330);
    expect(by.upstairs).toBeLessThanOrEqual(200);
    expect(Object.values(by).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(520);
  });

  it('gives every toy builder its own name: none overrides a wing builder, and the wonder room\'s post is still the wing\'s', async () => {
    const { TOY_BUILDERS } = await import('../src/world/housetoys.js');
    const { WING_BUILDERS } = await import('../src/world/housewingparts.js');
    const { ST } = await import('../src/world/housestages.js');
    for (const k of Object.keys(TOY_BUILDERS)) expect(Object.keys(WING_BUILDERS), k).not.toContain(k);
    const wonderPost = P.furniture.find((f) => f.id === 'wonder-post');
    expect(wonderPost.kind).toBe('scratchpost');
    expect(ST.wing.builders[wonderPost.kind]).toBe(WING_BUILDERS.scratchpost);
  });

  it('is drawn inside its footprint and height, the same every time (no clock, no chance, no light, no texture, no mesh of its own)', () => {
    for (const f of plan) {
      const g = HP.furnitureGeometry(f); g.computeBoundingBox();
      const b = g.boundingBox;
      expect(b.min.y, f.id).toBeGreaterThanOrEqual(-1e-6);
      expect(b.max.y, f.id).toBeLessThanOrEqual(f.h + 0.02);
      if (!wear(f)) { expect(Math.max(Math.abs(b.min.x), Math.abs(b.max.x)), f.id).toBeLessThanOrEqual(f.w / 2 + 0.03); expect(Math.max(Math.abs(b.min.z), Math.abs(b.max.z)), f.id).toBeLessThanOrEqual(f.d / 2 + 0.03); }
      expect(Array.from(HP.furnitureGeometry(f).attributes.position.array), f.id).toEqual(Array.from(g.attributes.position.array));
    }
    for (const file of ['src/world/housetoys.js', 'src/world/housetoyplan.js']) {
      const src = readSource(file).split('\n').filter((l) => !l.trim().startsWith('//')).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
      expect(src, file).not.toMatch(/Math\.random|Date\.|performance\.|requestAnimationFrame|setTimeout|new THREE\.Mesh|Light\(|Texture|\.update\b|sound|audio/i);
    }
  });
});

// ───────────────────────────── the tables the passes filled ─────────────────────────────

describe('reduced motion: everything stands still and is the same at every hour and date', () => {
  rowsIt('every pass: the same at every hour and date, and no rare moment', STILL, ({ spots, secs, a, b, counter, quietHour, quietKey }) => {
    const snap = (h, key) => {
      const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = [];
      for (const c of spots) { run(m.n, secs, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); }
      return [out, counter ? counter(m.n.state) : 0];
    };
    expect(snap(...a)).toEqual(snap(...b));
    if (counter) expect(snap(quietHour, quietKey)[1]).toBe(0); // no rare moment under reduced motion
  });
});

describe('lite draws none; the sounds; nothing grows over a minute', () => {
  rowsIt('every pass: lite draws none, the sounds, nothing grows over a minute', QUIET, ({ spots, silent }) => {
    const l = mk({ lite: true }); for (const [c] of spots) run(l.n, 5, c);
    for (const [, kinds] of spots) expect(l.n.slots.filter((s) => kinds.test(s.kind) && s.f.on > 0 && s.f.g > 0).length, String(kinds)).toBe(0);
    const calls = []; const audio = { isMuted: () => false, peep: (v) => calls.push(['peep', v]), playTune: () => calls.push(['tune']) };
    const voice = createHouseVoice({}), n = createHouseNooks({ voice, audio, dayKey: 3, now: at(12) });
    const n0 = voice.nooks.length; for (const [c] of spots) run(n, 60, c); expect(voice.nooks.length).toBe(n0);
    if (silent === 'all') expect(calls.length).toBe(0);
    if (silent === 'tune') expect(calls.some((c) => c[0] === 'tune')).toBe(false);
  });
});

describe('the stillness checks of the passes', () => {
  rowsIt('every pass: reduced motion: still, the same at every hour and date', STILLNESS, (_, check) => check());
});

// The source pins every pass repeated. Comments are stripped, then: no clock or random number, no texture or mesh of its
// own, no tune (playTune belongs to the clock), no banned word, and no start-up file names the lazy life.
describe('source pins', () => {
  const bare = (f) => readSource(f).replace(/\/\/.*$/gm, '');
  it('housenooks reads no clock or random number, makes no texture, plays no tune', () => {
    expect(bare('src/world/housenooks.js')).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
  });
  it('housewonder reads no clock or random number and makes no DataTexture', () => {
    expect(readSource('src/world/housewonder.js')).not.toContain('DataTexture');
    expect(readSource('src/world/housewonder.js')).not.toMatch(/Math\.random|new Date\(|Date\.now|performance\.now/);
  });
  it.each(['moonflow', 'great oak', 'bark', 'hiss'])('housenooks and the story shader never say "%s"', (w) => {
    expect(bare('src/world/housenooks.js').toLowerCase().includes(w)).toBe(false);
    expect(STORY_FUNCS.toLowerCase().includes(w)).toBe(false);
  });
  it.each([
    ['src/game/walk.js', ['housefest', 'housewonder', 'housenooks']],
    ['src/world/house.js', ['housefest', 'housewonder', 'housenooks']],
    ['src/main.js', ['housewonder', 'housenooks']],
  ])('%s (start-up) does not name the lazy life', (file, names) => {
    for (const name of names) expect(readSource(file), name).not.toContain(name);
  });
});

// Passes 10 to 38 ran their whole file under two or four forced system clocks. One check instead: the same drive through
// every module, under each of those clocks, must give identical output.
describe('clock independence: no module reads the system clock', () => {
  const CLOCKS = [[2026, 10, 21, 12], [2026, 10, 21, 22], [2026, 11, 24, 12], [2026, 11, 24, 22]];
  afterEach(() => { vi.useRealTimers(); setHolidayOverride(null); });
  const rec = () => { const said = []; const f = (k) => (...a) => said.push([k, ...a.map((x) => (Array.isArray(x) ? x.length : x))]); return { said, audio: { isMuted: () => false, tick: f('tick'), creak: f('creak'), peep: f('peep'), purr: f('purr'), playTune: f('tune'), musicBoxNote: f('note') } }; };
  const slots = (list) => list.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, String(s.rgb)].join());
  const drive = (u, secs, cat, after) => { for (let i = 0; i < secs * 10; i++) { u.update(0.1, cat); if (after && i % 10 === 9) after(); } };
  const sameUnderEveryClock = (trace) => {
    setHolidayOverride(null);
    const [first, ...rest] = CLOCKS.map(([y, mo, d, h]) => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, h, 0)); const out = JSON.stringify(trace()); vi.useRealTimers(); return out; });
    expect(first.length).toBeGreaterThan(100);
    for (const other of rest) expect(other === first).toBe(true);
  };

  it('housenooks: every room, on each rare day, and every forced moment', () => {
    const spots = [...STILL.flatMap((r) => r.spots), ...QUIET.flatMap((r) => r.spots.map((s) => s[0]))];
    const rooms = [...new Map(spots.map((c) => [[c.x, c.y, c.z].join(), c])).values()];
    const moments = ['plane', 'friend', 'rainbow', 'bat', 'ball', 'frog', 'balloon', 'top', 'egg', 'yarn', 'letter', 'note', 'tower', 'bloom', 'toast', 'boot', 'jack', 'trunk', 'dream', 'meteor', 'cake', 'robot', 'book'];
    sameUnderEveryClock(() => {
      const out = [];
      for (const key of [3, keyWhere(planeDay), keyWhere(bookDay)]) {
        const a = rec(); const m = mk({ audio: a.audio, dayKey: key });
        for (const c of rooms) drive(m.n, 3, c, () => out.push(slots(m.voice.nooks)));
        out.push(a.said, m.n.state);
      }
      const a = rec(); const m = mk({ audio: a.audio }); // every rare moment, forced, then watched from its room
      for (const k of moments) { m.n.force(k, 0); for (const c of rooms) drive(m.n, 0.3, c); out.push(slots(m.voice.nooks)); }
      out.push(a.said);
      return out;
    });
  });

  it('the voice, the tales and the night', () => {
    sameUnderEveryClock(() => {
      const out = [];
      const a = rec(); const v = createHouseVoice({ audio: a.audio }); v.meow(); v.land();
      for (let i = 0; i < 60; i++) v.step(1 / 30, { x: 9, y: 0, z: 6.2 }, { pounceTime: 0, wasZooming: false }, { x: 0, z: 1 });
      out.push(a.said, v.state.answered, v.state.counts, v.live());
      const t = rec(); const tales = createHouseTales({ audio: t.audio, rainy: true, dayKey: 7 });
      for (let k = 0; k < 3; k++) { drive(tales, 40, { x: 9, y: 0, z: -3 }); drive(tales, 40, { x: 0, y: 0, z: 6 }, () => out.push({ ...tales.out })); }
      out.push(t.said);
      let hour = 3; const s = rec(); const night = createHouseNight({ audio: s.audio, now: () => new Date(2026, 10, 21, hour, 0), part: dayPart(22), rooms: P.rooms, levels: P.levels, stairs: P.stairs, dayKey: keyWhere(starNight) });
      const grab = () => out.push({ night: night.out.night, star: night.out.star });
      drive(night, 12, { x: 26, y: 0, z: 8 }, grab); hour = 4; drive(night, 40, { x: 9, y: 0, z: -3 }, grab); night.force('mouse'); drive(night, 12, { x: 9, y: 0, z: 5.5 }, grab);
      out.push(s.said);
      return out;
    });
  });

  it('the festival, the house sound, the wonder room and the sound beds', () => {
    sameUnderEveryClock(() => {
      const out = [];
      for (const fest of [festivalOf('auto', new Date(2026, 11, 20, 20), 0), festivalOf('auto', new Date(2026, 11, 6, 20), 0), festivalOf('auto', new Date(2026, 9, 12), 3), null]) {
        const a = rec(); const voice = createHouseVoice({}); const cosy = { fire: 1, tick: 1 };
        const f = createHouseFest({ voice, audio: a.audio, part: dayPart(22), cosy, night: { night: 1 }, season: 0, dayKey: 3, fest });
        for (const c of [{ x: FIRE.x - 1.5, y: 0, z: FIRE.z }, { x: FESTIVE.sofaCat.x, y: 0, z: FESTIVE.sofaCat.z + 1.4 }, { x: FESTIVE.piano.x, y: 0, z: FESTIVE.piano.z - 1.5 }]) drive(f, 12, c, () => out.push(slots(voice.fixed), { ...f.out }, { ...cosy }));
        out.push(a.said, f.state.placed);
      }
      const s = rec(); const clock = HOUSE_FINDS.find((x) => x.id === 'clock'); const sound = createHouseSound(s.audio, { clock, stairs: P.stairs, attic: null, cosy: { fire: 1, tick: 1 } });
      for (let i = 0; i < 100; i++) sound.update(0.1, i / 10, { x: clock.x + 1.5, y: 0, z: clock.z + 1.5 });
      out.push(s.said.filter((x) => x[0] === 'tick').length);
      const w = rec(); const voice = createHouseVoice({}); const room = createHouseWonder({ voice, audio: w.audio, part: dayPart(22), dayKey: keyWhere(beamDay), now: () => new Date(2026, 10, 21, 8, 0) });
      for (const c of [{ x: 46.4, y: 4.2, z: -8 }, { x: -19.5, y: 4.2, z: -10 }, { x: -22, y: 4.2, z: -11 }]) drive(room, 20, c, () => out.push(slots(voice.wonder), { ...room.out }));
      out.push(w.said);
      const b = rec(); const beds = createHouseBeds({ audio: b.audio, rhythm: rhythm(dayPart(12)) });
      for (const bed of BEDS12) drive(beds, 30, { x: bed.x, y: bed.y, z: bed.z }, () => out.push([...beds.out.gains]));
      out.push(b.said);
      return out;
    });
  });
});

describe('"The Dad Show" television', () => {
  it('stands on the cellar\'s barrels with the switch on, adds no collider, and is gone with it off', async () => {
    const { loadHouseStages } = await import('../src/world/housestages.js');
    await loadHouseStages();
    const world = await import('../src/world/house.js');
    const on = dadShowBuild(world, true);
    const off = dadShowBuild(world, false);
    expect(on.regions).toEqual(['card']);
    expect(on.scene.getObjectByName('dadShow:tv').userData).toMatchObject({ houseDetail: true, houseLevel: 'cellar' }); // drawn with the cellar only, so the other floors' ceilings hold
    expect(off.regions).toEqual([]);
    expect(off.colliders).toBe(on.colliders);
    expect([on.meshes - off.meshes, on.triangles - off.triangles]).toEqual([2, 62]); // what the sign costs to draw, exactly
  });
});

// ---- cut scenes, slice 4a: the Old House (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as HOUSE_SCENES } from '../src/placestory/house/scenes.js';
import { validateScene as HOUSE_validate, sceneTimeline as HOUSE_timeline, shotAt as shotAt_HOUSE } from '../src/scenes/validate.js';
import { hasPhrase as HOUSE_hasPhrase } from '../src/clanphrases.js';
import { readSource as HOUSE_readSource } from './helpers/readsrc.js';
describe('cut scenes: Old House', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(HOUSE_SCENES.map((s) => s.id)).toEqual(['house-open', 'house-end']);
    for (const s of HOUSE_SCENES) expect(HOUSE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...HOUSE_readSource('src/placestory/house/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(HOUSE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.house\.(open|end)\.[a-z]$/);
      expect(HOUSE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of HOUSE_SCENES) {
      const tl = HOUSE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of HOUSE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = HOUSE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => shotAt_HOUSE(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});
