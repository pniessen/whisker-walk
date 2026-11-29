// The Old House, beauty pass 18: the library's owl, the attic's spinning top, the cellar's cricket and the bedroom's pinwheel. Numbers and the voice's pooled points only;
// the hour comes in as `now` (nothing here reads it) and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, topDay, cricketSpot } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(20), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const f1 = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const keyWhere = (fn) => { for (let k = 1; k < 900; k++) if (fn(k)) return k; return -1; };
const topYes = keyWhere(topDay), topNo = keyWhere((k) => !topDay(k));
const inLibrary = { x: -10, y: 0, z: 6 }, inAttic = { x: -19.5, y: 4.2, z: -10 }, inCellar = { x: 25.5, y: -1.8, z: -3 }, inBedroom = { x: 0, y: 2.4, z: -11 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 18 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung, holds the new kinds, nearly all with the crisp cell', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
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
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inLibrary, inAttic, inCellar, inBedroom]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return [out, m.n.state.tops]; };
    expect(snap(8, topYes)).toEqual(snap(23, topNo)); expect(snap(8, topYes)[1]).toBe(0);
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

  it('the file reads no clock or random number itself, makes no texture, uses none of the banned words', () => {
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
  });
});
