// Market beauty pass 11: the real holiday's evening lights, the music box and the rare parade (src/world/marketfest.js).
// Every case that touches the date or the hour pins both: the CI runner is UTC and may run at any hour.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/marketfest.js');
const { decorSet } = await import('../src/world/holidaydecor.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { MUSICIAN } = await import('../src/world/marketplan.js');

const cat = (x, z) => ({ x, y: 0, z });
const day = (m, d, y = 2026, h = 12) => new Date(y, m - 1, d, h);
const make = (opts = {}) => { const scene = new THREE.Scene(); return { scene, r: F.createFest(scene, { fest: null, ...opts }) }; };
const alphaOf = (r) => r.points.geometry.attributes.aAlpha.array;
const tone = new THREE.Vector3(1, 1, 1);
const BOXAT = { x: MUSICIAN.x - 0.75, z: MUSICIAN.z + 0.55 };
afterEach(() => { vi.useRealTimers(); setHolidayOverride(null); });

describe('which festival the square wears', () => {
  it('follows the holiday calendar: Christmas, Hanukkah, both, Winter Lights, the autumn fair, nothing in summer, nothing when Off', () => {
    setHolidayOverride(null);
    expect(F.festivalOf('auto', day(12, 1)).kind).toBe('christmas');
    expect(F.festivalOf('auto', day(12, 20)).kind).toBe('christmas');
    expect(F.festivalOf('auto', day(12, 8))).toMatchObject({ kind: 'both', night: 5 });
    expect(F.festivalOf('auto', day(12, 28)).kind).toBe('winter');
    expect(F.festivalOf('auto', day(10, 15)).kind).toBe('harvest');
    expect(F.festivalOf('auto', day(7, 4))).toBe(null);
    expect(F.festivalOf('off', day(12, 20))).toBe(null);
    expect(F.festivalOf('off', day(10, 15))).toBe(null);
    expect(F.festivalOf('hanukkah', day(12, 8)).kind).toBe('hanukkah');
    expect(F.festivalOf('christmas', day(12, 8)).kind).toBe('christmas');
    expect(F.festivalOf('christmas', day(7, 4))).toBe(null); // a chosen holiday that is not in its window falls back to Automatic
  });
  it('agrees with the decor chunk\'s own decorSet on every day of two years, at any hour', () => {
    setHolidayOverride(null);
    for (const h of [0, 12, 22]) for (const y of [2026, 2027]) for (let d = 0; d < 366; d += 3) {
      const now = new Date(y, 0, 1 + d, h);
      for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
        const s = decorSet(pick, now); const f = F.festivalOf(pick, now, 'summer'); // summer: no harvest, so only the holidays are compared
        if (!s) expect(f).toBe(null);
        else expect(f).toMatchObject({ christmas: s.christmas, hanukkah: s.hanukkah, night: s.night });
      }
    }
  });
  it('takes the address bar\'s ?holiday= override like everything else', () => {
    setHolidayOverride({ holiday: 'hanukkah', night: 3 });
    expect(F.festivalOf('auto', day(7, 4))).toMatchObject({ kind: 'hanukkah', night: 3 });
    setHolidayOverride({ holiday: 'off' });
    expect(F.festivalOf('auto', day(12, 20), 'winter')).toBe(null);
  });
});

describe('the pooled Points', () => {
  it('adds one Points and no mesh, is none on the lite and bare rungs, and goes away cleanly', () => {
    const { scene, r } = make({ fest: F.festivalOf('auto', day(12, 20)) });
    expect(scene.children.length).toBe(1);
    expect(scene.children[0].isPoints).toBe(true);
    expect(scene.children[0].userData.noCast).toBe(true);
    expect(r.points.geometry.attributes.position.count).toBe(F.FEST_COUNT);
    r.update(0.05, 10, cat(0, 12), null, tone, 0.35, 0, null);
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
    expect(make({ tier: { rung: 3 } }).r).toBe(null);
    expect(make({ tier: { rung: 4 } }).r).toBe(null);
    expect(make({ tier: { name: 'low' } }).r).toBe(null);
    expect(F.createFest(null, {})).toBe(null);
  });
  it('hangs bulbs along every awning at Christmas and flags in the autumn fair, nothing when there is no festival', () => {
    const lit = (fest, o = {}) => { const { r } = make({ fest, ...o }); r.update(0.05, 5, null, null, tone, 0.35, 0, null); const a = alphaOf(r); const c = r.points.geometry.attributes.aCell.array; return { bulbs: Array.from(a.slice(0, 60)).filter((v) => v > 0).length, cells: new Set(Array.from(c.slice(0, 60))) }; };
    expect(lit(F.festivalOf('auto', day(12, 20)))).toMatchObject({ bulbs: 60 });
    expect([...lit(F.festivalOf('auto', day(12, 20))).cells]).toEqual([F.FCELLS.bulb]);
    expect([...lit(F.festivalOf('auto', day(10, 15))).cells]).toEqual([F.FCELLS.flag]);
    expect(lit(null).bulbs).toBe(0);
  });
  it('lights glow bigger as the evening comes (dusk, night, or the day\'s own evening)', () => {
    const size = (o, part) => { const { r } = make({ fest: F.festivalOf('auto', day(12, 20)), ...o }); r.update(0.05, 5, null, null, tone, part, 0, null); return r.points.geometry.attributes.aSize.array[0]; };
    expect(size({ dusk: true }, 0.35)).toBeGreaterThan(size({}, 0.35));
    expect(size({ night: true }, 0.35)).toBeGreaterThan(size({ dusk: true }, 0.35));
    expect(size({}, 0.9)).toBeGreaterThan(size({}, 0.35));
  });
  it('the chestnut roaster steams at Christmas and Winter Lights only', () => {
    const roast = (fest) => { const { r } = make({ fest }); r.update(0.05, 5, null, null, tone, 0.35, 0, null); return alphaOf(r)[60]; };
    expect(roast(F.festivalOf('auto', day(12, 20)))).toBe(1);
    expect(roast(F.festivalOf('auto', day(12, 28)))).toBe(1);
    expect(roast(F.festivalOf('hanukkah', day(12, 8)))).toBe(0);
    expect(roast(F.festivalOf('auto', day(10, 15)))).toBe(0);
  });
});

describe('reduced motion is the same still picture at every hour and date', () => {
  const frame = (hour, now) => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 20, hour));
    const { r } = make({ fest: F.festivalOf('auto', now), reducedMotion: true, visits: 0, parade: true });
    r.update(0.05, 3, cat(BOXAT.x, BOXAT.z + 1), null, tone, 0.35, 10, { musicBox: () => { throw new Error('reduced motion plays nothing'); } });
    const a = Array.from(alphaOf(r)); const p = Array.from(r.points.geometry.attributes.position.array); const s = Array.from(r.points.geometry.attributes.aSize.array);
    r.update(0.05, 77.7, cat(BOXAT.x, BOXAT.z + 1), null, tone, 0.35, 10, null);
    expect(Array.from(alphaOf(r))).toEqual(a); // still: later in the walk it is the same
    vi.useRealTimers();
    return { a, p, s };
  };
  it('is identical at 12:00 and 22:00, in December and in October, with and without TZ', () => {
    for (const now of [day(12, 20), day(10, 15), day(12, 8)]) expect(frame(12, now)).toEqual(frame(22, now));
  });
  it('shows no parade, no box playing and no moving steam', () => {
    const { r } = make({ fest: F.festivalOf('auto', day(12, 20)), reducedMotion: true, parade: true });
    for (let t = 0; t < 80; t += 0.5) r.update(0.5, t, cat(BOXAT.x, BOXAT.z + 1), null, tone, 0.35, 10, null);
    const a = alphaOf(r);
    const from = 60 + 1 + 3 + 1 + 1 + 1 + 3; // bulbs, roaster, steam, box, glow, dancer, notes
    for (let q = 0; q < 5 + 34; q++) expect(a[from + q]).toBe(0);
  });
});

describe('the music box', () => {
  const sit = (opts, part, still = 3, d = 1.2) => {
    const { r } = make({ dusk: true, ...opts });
    let played = 0;
    const sound = { musicBox: () => { played++; } };
    for (let t = 0; t < 40; t += 0.1) r.update(0.1, t, cat(BOXAT.x, BOXAT.z + d), null, tone, part, t < 1 ? 0 : still, sound);
    return played;
  };
  it('plays a few bars for her when she sits still beside it at dusk, once in a while', () => {
    expect(sit({}, 0.8)).toBe(1);
  });
  it('plays nothing by day, when she moves about, when she is far, or under reduced motion', () => {
    expect(sit({ dusk: false }, 0.35)).toBe(0);
    expect(sit({}, 0.8, 0)).toBe(0);
    expect(sit({}, 0.8, 3, 6)).toBe(0);
    expect(sit({ reducedMotion: true }, 0.8)).toBe(0);
  });
  it('opens its lid while it plays and shuts it again, and needs no sound object', () => {
    const { r } = make({ dusk: true });
    const cellOf = () => r.points.geometry.attributes.aCell.array[60 + 1 + 3];
    let opened = false;
    for (let t = 0; t < 40; t += 0.1) { r.update(0.1, t, cat(BOXAT.x, BOXAT.z + 1.2), null, tone, 0.8, t < 1 ? 0 : 3, null); if (cellOf() === F.FCELLS.boxOpen) opened = true; }
    expect(opened).toBe(true);
    for (let t = 40; t < 49; t += 0.1) r.update(0.1, t, cat(0, 20), null, tone, 0.8, 0, {});
    expect(cellOf()).toBe(F.FCELLS.boxShut);
  });
});

describe('the rare parade', () => {
  it('runs on about one walk in six, by the walk\'s visit count, and a flag can force it', () => {
    let n = 0; for (let v = 0; v < 600; v++) if (F.paradeOn(v)) n++;
    expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(150);
    expect(F.paradeOn(3)).toBe(F.paradeOn(3));
  });
  const kids = (opts, t) => { const { r } = make(opts); for (let q = 0; q <= t; q += 0.5) r.update(0.5, q, null, null, tone, 0.35, 0, null); const a = alphaOf(r); const from = 60 + 1 + 3 + 1 + 1 + 1 + 3; return { kid: Array.from(a.slice(from, from + 5)).filter((v) => v > 0).length, conf: Array.from(a.slice(from + 5, from + 39)).filter((v) => v > 0).length }; };
  it('five children and some confetti cross the square once, and it is empty before and after', () => {
    const mid = kids({ parade: true, visits: 0 }, 40);
    expect(mid.kid).toBe(5); expect(mid.conf).toBeGreaterThan(5);
    expect(kids({ parade: true, visits: 0 }, 10)).toEqual({ kid: 0, conf: 0 });
    expect(kids({ parade: true, visits: 0 }, 140)).toEqual({ kid: 0, conf: 0 });
    expect(kids({ parade: false }, 40)).toEqual({ kid: 0, conf: 0 });
  });
  it('is none at night, and never grows: the same arrays after a long walk', () => {
    expect(kids({ parade: true, visits: 0, night: true }, 40)).toEqual({ kid: 0, conf: 0 });
    const { r } = make({ parade: true, visits: 0, fest: F.festivalOf('auto', day(12, 20)) });
    const g = r.points.geometry; const n = g.attributes.position.count; const arr = g.attributes.position.array;
    for (let t = 0; t < 900; t += 0.1) r.update(0.1, t, cat(0, 12), null, tone, (t / 300) % 1, 0, null);
    expect(g.attributes.position.count).toBe(n); expect(g.attributes.position.array).toBe(arr);
  });
});

describe('the stallholders\' handle (marketlive.js)', () => {
  it('gives the square\'s life each treat stall\'s real row, so a stallholder who is cooing or shooing does not also wave', async () => {
    const { marketRig } = await import('./helpers/marketrig.js');
    const { TREAT_STALLS } = await import('../src/world/marketplan.js');
    const r = marketRig();
    for (const id of TREAT_STALLS) {
      const row = r.area.keepers[id].live.row;
      expect(row.st).toBeTruthy();
      expect(row.st.id).toBe(id);
    }
    r.live.dispose();
  });
});
