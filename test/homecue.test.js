import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { pauseCardHtml } from '../src/game/walkcards.js';
import { beginHomeCue } from '../src/game/homecue.js';
import { createWalkEvents } from '../src/game/walkevents.js';

const hudOf = () => ({ toast: vi.fn(), setObjective: vi.fn() });
const sess = (over = {}) => ({ cat: { position: { x: 0, z: 0 } }, areaData: { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, colliders: [] }, scent: { trailTo: vi.fn() }, ...over });

describe('the cue home after ALL GOALS COMPLETE', () => {
  it('no camp: one short line, once', () => {
    const s = sess(), hud = hudOf();
    beginHomeCue(s, hud); beginHomeCue(s, hud);
    expect(hud.toast).toHaveBeenCalledTimes(1);
    expect(hud.toast.mock.calls[0][0]).toMatch(/head home/i);
  });
  it('a camp: the pill with metres and paw prints, no toast, quiet on arrival', () => {
    const s = sess({ campMarker: { x: 30, z: 0 } }), hud = hudOf();
    beginHomeCue(s, hud);
    expect(hud.toast).not.toHaveBeenCalled();
    s.homeCue.tick(0.1);
    expect(hud.setObjective).toHaveBeenCalledWith(expect.stringMatching(/home|camp/i), 30);
    expect(s.scent.trailTo).toHaveBeenCalled();
    s.cat.position.x = 28;
    s.homeCue.tick(0.1);
    expect(hud.setObjective).toHaveBeenLastCalledWith(null);
  });
  it('through the real wiring: the last goal result starts it, a second does not', async () => {
    const s = sess();
    const hud = { ...hudOf(), setGoals: vi.fn() };
    const ev = createWalkEvents({ sessionStore: { get: () => s }, hud, haptics: {}, audio: {}, progression: {}, log: { award: vi.fn(), awardOnce: vi.fn() }, tips: {}, overlay: {}, getIsTouch: () => false, pauseSound: () => null, handleTouchAction() {}, getCrossing: () => null, getFindCard: () => null, bus: { on() {} } });
    s.goals = { goals: [], bonus: null };
    ev.applyGoalResult(s, { jackpot: true });
    await vi.waitFor(() => expect(hud.toast).toHaveBeenCalledTimes(1));
    ev.applyGoalResult(s, { jackpot: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(hud.toast).toHaveBeenCalledTimes(1);
  });
});

describe('the pause card: Keep exploring and Head home are one choice', () => {
  const btn = (h, id) => h.match(new RegExp(`<button id="${id}" class="([^"]*)"`))[1];
  it('same class family, no pink primary against a plain secondary', () => {
    for (const touch of [true, false]) {
      const h = pauseCardHtml({ welcome: null, touch, mode: 'paused' });
      expect(btn(h, 'btn-resume').split(' ')[0]).toBe('choice');
      expect(btn(h, 'btn-end').split(' ')[0]).toBe('choice');
      expect(btn(h, 'btn-resume')).not.toBe(btn(h, 'btn-end'));
    }
  });
  it('CSS gives them one size and a colour each', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.pause-card \.choice \{[^}]*min-height: 48px[^}]*min-width: 220px/);
    expect(css).toMatch(/\.choice-stay \{ background: #[0-9a-f]{6}/);
    expect(css).toMatch(/\.choice-home \{ background: #[0-9a-f]{6}/);
  });
});
