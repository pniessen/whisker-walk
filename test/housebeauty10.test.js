// The Old House, beauty pass 10: the house at night. Numbers, shader text and the pooled points only (no renderer). Every clock here is injected (`now`, `part`, dayKey), so these read the same at any hour
// and in any zone; the suite below runs twice, with the system clock forced to noon and to 22:00 (GitHub's runner is UTC and may run at any hour).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createHouseNight, NIGHT, nightOf, starNight, strikeCount, inSolarium, skirtRun, STRIKES, STAR_TUNE } from '../src/world/housenight.js';
import { createHouseVoice } from '../src/world/housevoice.js';
import { createHouseTales, SNAP, TALES } from '../src/world/houseseasons.js';
import { dayPart, createHouseGlow } from '../src/world/houseglow.js';
import { STORY_FUNCS } from '../src/world/housestories.js';
import { OLD_HOUSE_PLAN as P } from '../src/world/houseplan.js';

const at = (h, m = 0) => new Date(2026, 10, 21, h, m);
const NIGHTLY = dayPart(22), NOONY = dayPart(12);
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, tick: (v) => said.push(['tick', v]), creak: (v) => said.push(['creak', v]), peep: () => said.push(['peep']), playTune: (n, v) => said.push(['tune', n.length, v]) } }; };
const mk = (o = {}) => createHouseNight({ now: () => at(22), part: NIGHTLY, rooms: P.rooms, levels: P.levels, stairs: P.stairs, dayKey: 5, ...o });
const run = (n, secs, cat, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) n.update(dt, cat); };
const parlour = { x: 9, y: 0, z: 5.5 };
const luckyKey = (() => { for (let k = 1; k < 500; k++) if (starNight(k)) return k; return -1; })();

describe.each([12, 22])('pass 10 with the system clock at %i:00', (hour) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 10, 21, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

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
    for (const k of ['p.x-18.6', 'p.x-43.3', 'vec2(8.7,11.62)', 'p.y-1.08', 'p.y-2.42', 'p.x>44.25', 'p.y-3.2']) expect(STORY_FUNCS).toContain(k);
    expect(STORY_FUNCS).not.toMatch(/moonflow|great oak|bark|hiss/i);
  });
  it('the glow carries uNight and uStar, and a dusk walk has no night', () => {
    const g = createHouseGlow({}); expect(g.uniforms.uNight.value).toBe(0); expect(g.uniforms.uStar.value).toBe(-1);
    g.update(0, { x: 0, y: 0, z: 0 }, { night: 1, star: 0.4 }); expect(g.uniforms.uNight.value).toBe(1); expect(g.uniforms.uStar.value).toBe(0.4);
    g.update(0, { x: 0, y: 0, z: 0 }, { night: 1, star: -1, dusk: true }); expect(g.uniforms.uNight.value).toBe(0);
  });
});
