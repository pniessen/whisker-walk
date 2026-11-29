// The Old House, beauty pass 11: festive evenings and cosy details. Numbers and the voice's pooled points only (no renderer). Every clock here is injected (the date, the day's look, dayKey), so these read
// the same at any hour, on any date and in any zone: the suite runs with the system clock forced to noon and to 22:00, on 21 Nov and on 24 Dec (and the whole file under TZ=UTC in CI's way).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseFest, festivalOf, eveningOf, treeSlots, menorahSlots, stringSlots, sofaCatSlots, CAROL, FESTIVE } = await import('../src/world/housefest.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const { createHouseSound } = await import('../src/world/housesound.js');
const { dayPart, FIRE } = await import('../src/world/houseglow.js');
const { STORY_FUNCS } = await import('../src/world/housestories.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { OLD_HOUSE_PLAN: P } = await import('../src/world/houseplan.js');
const { HOUSE_FINDS } = await import('../src/world/housethings.js');
const { hash01 } = await import('../src/world/builder.js');

const NIGHTLY = dayPart(22), NOONY = dayPart(12);
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: (v) => said.push(['tick', v]), creak: () => said.push(['creak']), peep: () => said.push(['peep']), purr: (d) => said.push(['purr', d]), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const cosy = { fire: 1, tick: 1 }; const night = { night: 1 }; const f = createHouseFest({ voice, part: NIGHTLY, cosy, night, season: 0, dayKey: 3, fest: festivalOf('auto', new Date(2026, 11, 20, 20), 0), ...o }); return { voice, cosy, night, f }; };
const run = (f, secs, cat, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) f.update(dt, cat); };
const parlour = { x: 9, y: 0, z: 5.5 };
const carolKey = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 9, 0x5f31) < FESTIVE.carolChance) return k; return -1; })();
const dullKey = (() => { for (let k = 1; k < 500; k++) if (hash01(k, 9, 0x5f31) >= FESTIVE.carolChance + 0.2) return k; return -1; })();
const lit = (voice) => voice.fixed.filter((s) => s.on > 0 && s.g > 0);

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 11 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); setHolidayOverride(null); });
  afterEach(() => { vi.useRealTimers(); setHolidayOverride(null); });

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

  it('the shader carries the new pieces and one extra uniform, and the new life code is not in a start-up file', async () => {
    for (const w of ['uFest.x', 'uFest.y', 'uFest.z', 'uBreeze']) expect(STORY_FUNCS).toContain(w);
    const glow = (await import('node:fs')).readFileSync(new URL('../src/world/houseglow.js', import.meta.url), 'utf8'); expect(glow).toContain('uniform vec3 uFest;');
    const walk = (await import('node:fs')).readFileSync(new URL('../src/game/walk.js', import.meta.url), 'utf8'); expect(walk).not.toContain('housefest');
    const house = (await import('node:fs')).readFileSync(new URL('../src/world/house.js', import.meta.url), 'utf8'); expect(house).not.toContain('housefest');
  });
});
