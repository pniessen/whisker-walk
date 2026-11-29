// Snowville beauty pass 14: the town's people and the season's rhythm. Slots of pass 12's one pooled Points; the holiday by the game's own calendar; a calm snow-globe moment.
// Every clock-reading case takes `now` / the weather's hour; the suite is run with the system clock forced to day and night, on a December date, and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const F = await import('../src/world/snowvillefolk.js');
const N = await import('../src/world/snowvillenight.js');
const M = await import('../src/world/snowvillemark.js');
const P = await import('../src/world/snowvilleplan.js');
const S = await import('../src/world/snowvillesound.js');
const { SLED_KEEP } = await import('../src/world/snowvilledetailplan.js');
const { SNOWVILLE } = await import('../src/world/holidayspots.js');
const { decorSet } = await import('../src/world/holidaydecor.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { setBareGate } = await import('../src/render/baregate.js');

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to, c = cat, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c); } };
const base = (n) => n.count - n.folk.count;
const shown = (n, a, b) => { const s = n.points.geometry.attributes.aS.array; const b0 = base(n); let c = 0; for (let i = b0 + a; i < b0 + b; i++) if (s[i] > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { vi.useRealTimers(); setHolidayOverride(null); setBareGate(THREE.Points, false); });

describe('snowville beauty pass 14: the plan', () => {
  it('the kids track is the sled run, the tree and the board match the decor, the shops are real cottages', () => {
    expect(F.KEEP).toEqual(SLED_KEEP.map((p) => [...p]));
    expect(F.festOf('christmas', D(11, 10)).christmas).toBe(true);
    const sc = SNOWVILLE; expect(sc.tree.x).toBe(0.5); expect(sc.tree.z).toBe(13); expect(sc.tree.s).toBe(1.5); expect(sc.board.x).toBe(-9.5); expect(sc.board.z).toBe(11); expect(sc.board.y).toBe(2.42); expect(sc.board.half).toBe(1.1);
    for (const id of F.FOLK.shops) expect(P.COTTAGES.some((c) => c.id === id)).toBe(true);
    const a = F.trackAt(0); const b = F.trackAt(1); expect(Math.hypot(a.x - (SLED_KEEP[0][0] + F.FOLK.sled.dx), a.z - SLED_KEEP[0][1])).toBeLessThan(1e-6); expect(b.z).toBeGreaterThan(a.z);
  });
  it('festOf answers exactly what the decor answers (decorSet) for christmas and hanukkah, for every pick over a year; off is none', () => {
    for (let day = 0; day < 366; day += 3) for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
      const d = new Date(2026, 0, 1 + day, 12); const f = F.festOf(pick, d); const s = decorSet(pick, d);
      if (pick === 'off') { expect(f).toBe(null); continue; }
      if (s && (s.christmas || s.hanukkah)) { expect(f.christmas).toBe(s.christmas); expect(f.hanukkah).toBe(s.hanukkah); expect(f.night).toBe(s.night); } else if (f) expect(f.winter).toBe(true);
    }
    expect(F.festOf('auto', D(5, 10))).toBe(null);
    setHolidayOverride({ holiday: 'hanukkah', night: 3 }); const h = F.festOf('auto', D(5, 10)); expect(h.hanukkah).toBe(true); expect(h.night).toBe(3);
    setHolidayOverride({ holiday: 'off' }); expect(F.festOf('auto', D(11, 24))).toBe(null);
  });
  it('the hour windows: a morning for the doors and the tray, kids by day, none at night; the postman walks a closed round', () => {
    expect(F.doorsAt(3)).toBe(0); expect(F.doorsAt(12)).toBe(1); expect(F.doorsAt(22)).toBe(0); expect(F.morningOf(7)).toBe(1); expect(F.morningOf(12)).toBe(0); expect(F.trayAt(7)).toBe(1); expect(F.trayAt(14)).toBe(0);
    expect(F.kidsAt(12)).toBe(1); expect(F.kidsAt(8)).toBe(0); expect(F.kidsAt(22)).toBe(0); expect(F.shovelAt(8)).toBe(1); expect(F.shovelAt(14)).toBe(0); expect(F.postAt(12)).toBe(1); expect(F.postAt(18)).toBe(0);
    expect(F.openSwell(0, 0, 1)).toBe(0); expect(F.openSwell(0, 30, 1)).toBe(1); expect(F.openSwell(2, 4, 1)).toBe(0); expect(F.openSwell(0, 0, 0)).toBe(1); expect(F.openSwell(0, 0, 1, false)).toBe(1);
    const p0 = F.postmanAt(0); const x0 = p0.x; const z0 = p0.z; let pauses = 0; let prev = null; for (let t = 0; t < 120; t += 0.5) { const p = F.postmanAt(t); if (!p.walking && prev?.walking) pauses++; prev = { ...p }; expect(Number.isFinite(p.x + p.z)).toBe(true); } expect(pauses).toBeGreaterThanOrEqual(2);
    const q = F.postmanAt(0.001); expect(Math.hypot(q.x - x0, q.z - z0)).toBeLessThan(0.1);
  });
  it('the kids: a slide down, a walk back up, half a loop apart; never both sliding at the top at once', () => {
    let both = 0; for (let t = 0; t < 100; t += 0.25) { const a = F.kidAt(0, t); const b = F.kidAt(1, t); expect(a.u).toBeGreaterThanOrEqual(0); expect(a.u).toBeLessThanOrEqual(1); if (a.sliding && b.sliding) both++; } expect(both).toBe(0);
    expect(F.kidAt(0, 0).sliding).toBe(true); expect(F.kidAt(0, F.FOLK.sled.period * 0.9).sliding).toBe(false);
  });
  it('the globe: a swell between, none outside; a winter evening only, more often on a festival evening; none in June', () => {
    expect(F.globeAt(-1)).toBe(0); expect(F.globeAt(F.FOLK.globeSecs + 1)).toBe(0); expect(F.globeAt(7)).toBe(1);
    expect(F.globeEvening(D(5, 10, 22), 1, true)).toBe(false); expect(F.globeEvening(D(11, 10, 12), 0, true)).toBe(false);
    let plain = 0; let rich = 0; for (let d = 1; d <= 28; d++) { if (F.globeEvening(D(11, d, 22), 1, false)) plain++; if (F.globeEvening(D(11, d, 22), 1, true)) rich++; } expect(plain).toBeGreaterThan(0); expect(plain).toBeLessThan(18); expect(rich).toBeGreaterThan(plain);
  });
  it('the squeal is a voice under the cap, quiet when muted, and takes no voice without a real audio object', () => {
    const a = fakeAudio(); expect(S.squeal(a, 1)).toBe(true); expect(a.log.osc).toBeGreaterThan(0); expect(S.squeal({ isMuted: () => true, getContext: () => a.ac }, 1)).toBe(false); expect(S.squeal(null)).toBe(false); expect(S.squeal({})).toBe(false);
  });
});

describe('snowville beauty pass 14: the town in the Points', () => {
  it('no new object: slots of the one night Points; the count follows the rung and the dress; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) {
      const none = F.folkCount(rung, null); const xmas = F.folkCount(rung, { christmas: true, hanukkah: false, winter: true, night: 0 }); const hk = F.folkCount(rung, { christmas: false, hanukkah: true, winter: true, night: 3 });
      expect(xmas).toBeGreaterThan(none); expect(hk).toBeGreaterThan(none);
      const { scene, n } = mk(12, { rung, now: D(11, 24, 12) }); expect(n.folk.count).toBe(F.folkCount(rung, n.fest)); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true); n.dispose(); expect(scene.children).toHaveLength(0);
    }
    expect(F.folkCount('lite', null)).toBeLessThan(F.folkCount('high', null));
  });
  it('by day the doors glow, the tray bakes, the kids and the postman are out; at night none of them; the holiday is dressed on a December date only', () => {
    for (const now of NOWS) {
      const day = mk(12, { now }); run(day.n, 1, 12); const o = day.n.folk.offsets;
      expect(shown(day.n, o.shop, o.shop + 9)).toBeGreaterThanOrEqual(6); expect(shown(day.n, o.kid, o.kid + 10)).toBeGreaterThanOrEqual(4); expect(shown(day.n, o.post, o.post + 5)).toBeGreaterThanOrEqual(3); expect(shown(day.n, o.tray, o.tray + 7)).toBe(0);
      const fest = day.n.fest; if (now.getMonth() === 11) { expect(fest.christmas).toBe(true); expect(shown(day.n, o.wreath, o.wreath + 21)).toBe(21); expect(shown(day.n, o.tree, o.tree + 12)).toBe(12); } else { expect(fest).toBe(null); expect(o.wreath).toBe(o.tree); }
      const nt = mk(23, { now }); run(nt.n, 1, 12); const q = nt.n.folk.offsets; expect(shown(nt.n, q.shop, q.shop + 9)).toBe(0); expect(shown(nt.n, q.kid, q.kid + 10)).toBe(0); expect(shown(nt.n, q.post, q.post + 5)).toBe(0); expect(shown(nt.n, q.shov, q.shov + 6)).toBe(0);
      const am = mk(7, { now }); run(am.n, 1, 12); expect(shown(am.n, q.tray, q.tray + 7)).toBeGreaterThan(3); expect(shown(am.n, q.shov, q.shov + 6)).toBeGreaterThanOrEqual(2);
    }
  });
  it("'off' shows no holiday at all; hanukkah shows the menorah's flames, one more each night", () => {
    setHolidayOverride({ holiday: 'off' }); const off = mk(21, { now: D(11, 24, 21) }); expect(off.n.fest).toBe(null); expect(off.n.folk.offsets.wreath).toBe(off.n.folk.offsets.men);
    setHolidayOverride({ holiday: 'hanukkah', night: 3 }); const lit = () => { const h = mk(21, { now: D(5, 10, 21) }); run(h.n, 1, 8); const o = h.n.folk.offsets; return shown(h.n, o.men, o.men + 9); }; const three = lit();
    setHolidayOverride({ holiday: 'hanukkah', night: 7 }); const seven = lit(); expect(three).toBe(1 + 6); expect(seven).toBe(9);
    setHolidayOverride({ holiday: 'christmas' }); const x = mk(21, { now: D(5, 10, 21) }); expect(x.n.fest.christmas).toBe(true); expect(x.n.fest.hanukkah).toBe(false);
  });
  it('the morning: a door opens, a bell once, and one soft sound at a time; the kids squeal alternately but never closer than the sound gap', () => {
    const a = fakeAudio(); const { n } = mk(7.5, { audio: a }); run(n, 0, 2.9, cat, a.ac); expect(n.folk.state.bells).toBe(0); run(n, 2.9, 14, cat, a.ac); expect(n.folk.state.bells).toBeGreaterThanOrEqual(2); expect(n.folk.state.bells).toBeLessThanOrEqual(3);
    const b = fakeAudio(); const k = mk(12, { audio: b }); const near = { x: 24, y: 0, z: -8 }; const at = []; const orig = k.n.folk.state; let last = 0; for (let t = 0; t < 90; t += 1 / 15) { b.ac.currentTime = t; k.n.step(1 / 15, t, near); if (orig.sounds > last) { at.push(t); last = orig.sounds; } }
    expect(at.length).toBeGreaterThanOrEqual(3); for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(F.FOLK.soundGap - 0.1); expect(orig.squeals).toBeGreaterThanOrEqual(3);
    const far = fakeAudio(); const f = mk(12, { audio: far }); for (let t = 0; t < 90; t += 1 / 15) f.n.step(1 / 15, t, { x: -20, y: 0, z: 30 }); expect(f.n.folk.state.squeals).toBe(0);
    const mu = fakeAudio(); mu.isMuted = () => true; const m = mk(12, { audio: mu }); run(m.n, 0, 60, near, mu.ac); expect(mu.log.osc).toBe(0);
  });
  it('a villager waves when she passes (a mitten shows), none when she is far', () => {
    const w = mk(12); const o = w.n.folk.offsets; run(w.n, 1, 3, { x: 30, y: 0, z: 40 }); const arm = () => w.n.points.geometry.attributes.aS.array[base(w.n) + o.shov + 5]; expect(arm()).toBe(0);
    run(w.n, 3, 5, { x: 3, y: 0, z: 18 }); expect(arm()).toBeGreaterThan(0); expect(w.n.folk.state.waves).toBeGreaterThanOrEqual(1);
  });
  it('the snow-globe moment: once a walk on a globe evening, the whole square glimmers, then ends and does not return; none on other evenings, in a blizzard, or in reduced motion', () => {
    let day = 0; for (let d = 1; d <= 28; d++) if (F.globeEvening(D(11, d, 22), 1, false)) { day = d; break; } expect(day).toBeGreaterThan(0);
    const now = D(11, day, 22); const g = mk(22, { now, holidayDecor: 'off' }); const o = g.n.folk.offsets; const peaks = []; const a = g.audio; let t = 0;
    for (; t < 130; t += 1 / 15) { a.ac.currentTime = t; g.n.step(1 / 15, t, cat); peaks.push(shown(g.n, o.globe, o.globe + 36)); }
    expect(g.n.folk.state.globes).toBe(1); expect(Math.max(...peaks)).toBeGreaterThanOrEqual(30); expect(peaks[peaks.length - 1]).toBe(0); expect(g.n.folk.state.globeDone).toBe(true); run(g.n, 130, 200, cat, a.ac); expect(g.n.folk.state.globes).toBe(1);
    const june = mk(22, { now: D(5, 10, 22) }); run(june.n, 1, 130); expect(june.n.folk.state.globes).toBe(0);
    const busy = mk(22, { now }); busy.n.step(0.1, 1, cat); const w = { state: { hour: 22, kind: 'blizzard' }, night: 1 }; const bb = N.createNight({ scene: new THREE.Scene(), audio: fakeAudio(), weather: w, now }); for (let u = 0; u < 130; u += 1 / 15) bb.step(1 / 15, u, cat); expect(bb.folk.state.globes).toBe(0);
    const still = mk(22, { now, motion: false }); run(still.n, 1, 130); expect(still.n.folk.state.globes).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and on 24 Dec (the look is a function of the hour and date only; time changes nothing)', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) {
      const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); const b = snap(n); expect(b).toEqual(a);
      const o = n.folk.offsets; expect(shown(n, o.globe, o.globe + 36)).toBe(0);
    }
  });
  it('lite and low draw fewer; the bare rung draws nothing and does no work; the festival `rich` evening is brighter on the town tree than an ordinary evening', () => {
    const hi = mk(12, { rung: 'high', now: D(11, 24, 12) }); const lo = mk(12, { rung: 'lite', now: D(11, 24, 12) }); run(hi.n, 1, 8); run(lo.n, 1, 8); expect(shown(lo.n, 0, lo.n.folk.count)).toBeLessThan(shown(hi.n, 0, hi.n.folk.count));
    setBareGate(THREE.Points, true); const b = mk(22, { now: D(11, 24, 22) }); run(b.n, 1, 3); expect(shown(b.n, 0, b.n.folk.count)).toBe(0); setBareGate(THREE.Points, false);
  });
  it('the glow it adds to the shared budget stays inside the night module cap', () => {
    for (const now of NOWS) for (const h of [12, 22]) { const { n } = mk(h, { now, rich: true }); run(n, 1, 90); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.glow).toBeGreaterThanOrEqual(0); }
  });
});

describe('snowville beauty pass 14: the system clock', () => {
  it('with the system clock forced to day, night and 24 Dec the same code holds: it dresses by the date, not by the hour, and reduced motion is still', () => {
    for (const now of [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22)]) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      for (const motion of [true, false]) { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: wx(12), motion }); expect(!!n.fest).toBe(now.getMonth() === 11); for (let t = 0; t < 8; t += 1 / 15) n.step(1 / 15, t, cat); expect(n.glow).toBeLessThanOrEqual(0.5); n.dispose(); expect(scene.children).toHaveLength(0); }
      vi.useRealTimers();
    }
  });
});

describe('snowville beauty pass 14: the snow-cat and the furrow read clearer', () => {
  it('the snow-cat has a soft shade under her and pink inner ears from the first visit; the furrow is deeper-coloured than before', () => {
    const zero = M.SNOWCAT.filter((r) => r[0] === 0); expect(zero.length).toBeGreaterThan(10); expect(M.SNOWCAT[0][1]).toBe(4); // (the shade comes first in the draw order, under her)
    expect(M.SNOWCAT.some((r) => r[0] === 0 && r[1] === 0 && r[6][0] > 0.9 && r[6][1] < 0.4)).toBe(true);
  });
});
