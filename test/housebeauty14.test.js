// The Old House, beauty pass 14: the paper plane drawn larger, and a rubber duck, a ladybird, a butterfly, a jar of fireflies and a rare hall rainbow. Numbers and the voice's pooled points only; the hour comes in
// as `now`, so the suite chooses it (and the whole file runs under TZ=UTC as CI does).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, rainDay, planeDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const { hash01 } = await import('../src/world/builder.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const keyWhere = (fn) => { for (let k = 1; k < 600; k++) if (fn(k)) return k; return -1; };
const rainYes = keyWhere((k) => rainDay(k)), rainNo = keyWhere((k) => !rainDay(k)), planeNo = keyWhere((k) => !planeDay(k));
const atBath = { x: 40.5, y: 2.4, z: -0.3 }, atTable = { x: 7, y: 0, z: -3.2 }, atSol = { x: 25, y: 0, z: 5 }, inCellar = { x: 27, y: -1.8, z: -4 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 14 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung (the pool is exactly that many points bigger) and the plane is about twice as large as before', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]);
      expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]);
    }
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
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [atBath, atTable, atSol, inCellar, inHall]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return [out, m.n.state.rains]; };
    expect(snap(8, rainYes)).toEqual(snap(23, rainNo)); expect(snap(12, rainYes)[1]).toBe(0);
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

  it('the file reads no clock or random number itself, makes no texture, uses none of the banned words and is in no start-up file', () => {
    const src = readSource('src/world/housenooks.js').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    for (const f of ['src/game/walk.js', 'src/world/house.js', 'src/main.js']) expect(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).not.toContain('housenooks');
    expect(hash01(1, 35, 0x6b13)).toBeGreaterThanOrEqual(0);
  });
});
