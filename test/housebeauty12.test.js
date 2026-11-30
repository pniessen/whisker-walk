// The Old House, beauty pass 12: sound beds and the wonder room. Numbers and the voice's pooled points only (no renderer). Every clock here is injected (the date, the day's look, `now`, dayKey), so these read
// the same at any hour, on any date and in any zone: the suite runs with the system clock forced to noon and to 22:00, on 21 Nov and on 24 Dec (and the whole file under TZ=UTC in CI's way).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readSource } from './helpers/readsrc.js';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const W = await import('../src/world/housewonder.js');
const { createHouseBeds, createHouseWonder, wonderPlan, WONDER, BEDS12, SPACING, dewOf, beamDay } = W;
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const { dayPart, rhythm } = await import('../src/world/houseglow.js');
const { menorahSlots } = await import('../src/world/housefest.js');
const { STORY_FUNCS } = await import('../src/world/housestories.js');
const { hash01 } = await import('../src/world/builder.js');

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

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 12 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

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

  it('the polish: the menorah\'s flames and glow are much bigger, the shader\'s diary, jigsaw and night-light stars are bolder, and the new life is in no start-up file', async () => {
    const flames = menorahSlots(3).filter((s) => s.size === 0.78 && s.g > 0); expect(flames.length).toBe(4); expect(menorahSlots(3)[0].size).toBeGreaterThan(1.9); expect(menorahSlots(1).length).toBe(19);
    for (const w of ['step(.72,h)', 'step(.74,h)', 'uNight*2.1', 'vec3(.98,.94,.8)']) expect(STORY_FUNCS).toContain(w);
    const fs = await import('node:fs');
    for (const f of ['src/game/walk.js', 'src/world/house.js', 'src/main.js']) { const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); expect(text).not.toContain('housewonder'); }
    const src = readSource('src/world/housewonder.js'); expect(src).not.toContain('DataTexture'); expect(src).not.toMatch(/Math\.random|new Date\(|Date\.now|performance\.now/);
  });
});
