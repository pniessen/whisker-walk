// The Old House, beauty pass 16: a clearer bat, a larger drip and snail, and the solarium's hummingbird, the bath's frog, the kitchen's pie and the hall's dust bunny. Numbers and the voice's pooled points only; the
// hour comes in as `now` (nothing here reads it) and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, batDay, frogDay, bunnyDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const keyWhere = (fn) => { for (let k = 1; k < 900; k++) if (fn(k)) return k; return -1; };
const batYes = keyWhere(batDay), frogYes = keyWhere(frogDay), frogNo = keyWhere((k) => !frogDay(k)), bunnyYes = keyWhere(bunnyDay), bunnyNo = keyWhere((k) => !bunnyDay(k));
const inAttic = { x: -19, y: 4.2, z: -9 }, inSolarium = { x: 26, y: 0, z: 7 }, inBath = { x: 41, y: 2.4, z: -0.5 }, inKitchen = { x: 8, y: 0, z: -5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 16 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung and holds the new kinds', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]);
      expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]);
    }
    const p = nooksPlan(0); for (const kind of ['batMid', 'batTip', 'hummerBody', 'hummerWing', 'hummerThroat', 'hummerBill', 'frogBody', 'frogEye', 'frogLeg', 'pieCrust', 'pieFill', 'pieSteam', 'bunnyBody', 'bunnyEye']) expect(p.some((s) => s.kind === kind), kind).toBe(true);
    expect(batYes).toBeGreaterThan(0); expect(frogYes).toBeGreaterThan(0); expect(frogNo).toBeGreaterThan(0); expect(bunnyYes).toBeGreaterThan(0); expect(bunnyNo).toBeGreaterThan(0);
  });

  it('the drip and the snail are drawn about 1.5x larger than before (0.7 / 0.8)', () => {
    const p = nooksPlan(0); expect(p.find((s) => s.kind === 'dripDrop').size).toBeGreaterThanOrEqual(1.0); expect(p.find((s) => s.kind === 'snailShell').size).toBeGreaterThanOrEqual(1.15);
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
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inAttic, inSolarium, inBath, inKitchen, inHall]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return [out, m.n.state.frogs + m.n.state.bunnies]; };
    expect(snap(8, frogYes)).toEqual(snap(23, frogNo)); expect(snap(8, bunnyYes)[1]).toBe(0);
    const m = mk({ reducedMotion: true, now: at(2) }); run(m.n, 4, inSolarium); expect(live(m.n, 'hummer').length).toBe(5); run(m.n, 4, inKitchen); expect(live(m.n, 'pie').length).toBe(5);
  });

  it('lite and low draw fewer slots; the audio is optional-safe and never playTune; things are bounded', () => {
    expect(nooksPlan(2).length).toBeLessThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeLessThan(nooksPlan(0).length);
    for (const o of [{ lite: true }, { low: true }]) { const m = mk({ ...o, dayKey: frogYes }); for (const c of [inAttic, inSolarium, inBath, inKitchen, inHall]) run(m.n, 12, c); }
    for (const audio of [{ isMuted: () => true, peep: () => { throw new Error('muted'); } }, {}, null, { isMuted: () => false, peep: () => { throw new Error('boom'); } }]) {
      expect(() => { const m = mk({ audio, dayKey: bunnyYes }); run(m.n, 20, inHall); run(m.n, 20, inBath); m.n.force('frog', 1); run(m.n, 5, inBath); }).not.toThrow();
    }
    const m = mk({ dayKey: bunnyYes }); const len = m.voice.nooks.length; run(m.n, 200, inHall); expect(m.voice.nooks.length).toBe(len);
  });

  it('the file reads no clock or random number itself, makes no texture, uses none of the banned words', () => {
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
