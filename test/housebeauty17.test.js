// The Old House, beauty pass 17: the pie, snail and dust bunny drawn larger with a clearer shape, and the solarium's bee, the bath's paper boat and the hall's red balloon. Numbers and the voice's pooled points only;
// the hour comes in as `now` (nothing here reads it) and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, balloonDay, bunnyDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const keyWhere = (fn) => { for (let k = 1; k < 900; k++) if (fn(k)) return k; return -1; };
const balYes = keyWhere(balloonDay), balNo = keyWhere((k) => !balloonDay(k)), bunnyYes = keyWhere(bunnyDay);
const inSolarium = { x: 26, y: 0, z: 7 }, inBath = { x: 41, y: 2.4, z: -0.5 }, inKitchen = { x: 8, y: 0, z: -5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 17 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung, holds the new kinds, and the pie, snail and bunny are about 1.5x larger', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]);
      expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]);
    }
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
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inSolarium, inBath, inKitchen, inHall]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return [out, m.n.state.balloons]; };
    expect(snap(8, balYes)).toEqual(snap(23, balNo)); expect(snap(8, balYes)[1]).toBe(0);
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

  it('the file reads no clock or random number itself, makes no texture, uses none of the banned words', () => {
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
