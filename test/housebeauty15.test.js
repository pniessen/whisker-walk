// The Old House, beauty pass 15: the attic's bat, the cellar's drip, the counter's snail, the stair's bouncing ball and the hall closet's marble. Numbers and the voice's pooled points only; the hour comes in
// as `now` (nothing here reads it) and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, batDay, ballDay, marbleDay, ballAt } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push(v), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const keyWhere = (fn) => { for (let k = 1; k < 900; k++) if (fn(k)) return k; return -1; };
const batYes = keyWhere(batDay), batNo = keyWhere((k) => !batDay(k)), ballYes = keyWhere(ballDay), ballNo = keyWhere((k) => !ballDay(k)), marbleYes = keyWhere(marbleDay), marbleNo = keyWhere((k) => !marbleDay(k));
const inAttic = { x: -19, y: 4.2, z: -9 }, inCellar = { x: 23, y: -1.8, z: -6 }, inCounter = { x: 11, y: 0, z: -4.5 }, inHall = { x: 0, y: 0, z: 8 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 15 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung and holds the new kinds', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]);
      expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]);
    }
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
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inAttic, inCellar, inCounter, inHall]) { run(m.n, 6, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size])); } return [out, m.n.state.balls + m.n.state.marbles]; };
    expect(snap(8, batYes)).toEqual(snap(23, batNo)); expect(snap(8, ballYes)[1]).toBe(0);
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

  it('the file reads no clock or random number itself, makes no texture, uses none of the banned words', () => {
    const src = readSource('src/world/housenooks.js').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    for (const f of ['src/game/walk.js', 'src/world/house.js', 'src/main.js']) expect(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).not.toContain('housenooks');
  });
});
