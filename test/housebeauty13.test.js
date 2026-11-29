// The Old House, beauty pass 13: little nooks (fish tank, bath bubbles, bookworm, paper plane, the cellar's shy friend). Numbers and the voice's pooled points only (no renderer). Nothing here reads a clock (the
// day's key comes in), so the suite forces the system clock to noon and 22:00 on 21 Nov and 24 Dec (and the whole file runs under TZ=UTC as CI does).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const N = await import('../src/world/housenooks.js');
const { createHouseNooks, nooksPlan, NOOKS, planeDay, friendDay, planeAt } = N;
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');
const { hash01 } = await import('../src/world/builder.js');

const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const mkAudio = () => { const said = []; return { said, audio: { isMuted: () => false, peep: (v) => said.push([1, v, 0]), playTune: () => { throw new Error('playTune belongs to the clock'); } } }; };
const lit = (v) => v.nooks.filter((s) => s.on > 0 && s.g > 0);
const kinds = (n) => new Set(n.slots.filter((s) => s.f.on > 0 && s.f.g > 0).map((s) => s.kind));
const keyWhere = (fn) => { for (let k = 1; k < 600; k++) if (fn(k)) return k; return -1; };
const planeYes = keyWhere((k) => hash01(k, 31, 0x6b13) < NOOKS.plane.chance), planeNo = keyWhere((k) => hash01(k, 31, 0x6b13) >= NOOKS.plane.chance);
const friendYes = keyWhere((k) => hash01(k, 33, 0x6b13) < NOOKS.friend.chance), friendNo = keyWhere((k) => hash01(k, 33, 0x6b13) >= NOOKS.friend.chance);
const atTank = { x: 18, y: 0, z: 10.2 }, atBath = { x: 40.5, y: 2.4, z: -0.3 }, atLib = { x: -12.5, y: 0, z: 6 }, inHall = { x: 0, y: 0, z: 8 }, inCellar = { x: 24.4, y: -1.8, z: -4 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 10, 21], [12, 2026, 11, 24], [22, 2026, 11, 24]])('pass 13 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the voice\'s nooks slots on every rung and the pool grows by exactly that many points', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) {
      expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(nooksPlan(rung).length).toBeGreaterThan(8);
      const v = createHouseVoice({ low: rung === 1, lite: rung === 2 }); expect(v.nooks.length).toBe(VX.nooks[name]);
      expect(v.points.geometry.attributes.position.count).toBe(VX.n[name] + VX.fixed[name] + VX.wonder[name] + VX.nooks[name]);
      const { n } = mk({ low: rung === 1, lite: rung === 2 }); expect(n.state.placed).toBe(nooksPlan(rung).length);
    }
    expect(nooksPlan(0).length).toBeGreaterThan(nooksPlan(1).length); expect(nooksPlan(1).length).toBeGreaterThan(nooksPlan(2).length);
  });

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

  it('the file reads no clock or random number, makes no texture, uses none of the banned words, and is in no start-up file', () => {
    const src = readSource('src/world/housenooks.js').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    for (const f of ['src/game/walk.js', 'src/world/house.js', 'src/main.js']) expect(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).not.toContain('housenooks');
  });
});

describe('the nooks never use playTune (the clock\'s strike and a co-walk count it), on any date', () => {
  it.each([[2026, 10, 21], [2026, 10, 29], [2026, 11, 24]])('on %i-%i-%i every moment is silent on playTune', (y, mo, d) => {
    const dk = y * 400 + mo * 31 + d; let tunes = 0; const audio = { isMuted: () => false, peep: () => {}, playTune: () => { tunes++; } };
    for (const key of [dk, planeYes, friendYes]) { const m = mk({ audio, dayKey: key }); run(m.n, 12, inHall); m.n.force('plane'); m.n.force('friend'); run(m.n, 14, inCellar); run(m.n, 40, atBath); run(m.n, 40, atTank); run(m.n, 40, atLib); }
    expect(tunes).toBe(0);
  });
});
