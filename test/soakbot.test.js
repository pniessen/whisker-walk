import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { mulberry32 } from '../scripts/soak/rng.mjs';
import { WALK_ENDED_LINE } from '../src/game/recovery.js';
import { formatDiagHtml } from '../src/ui/perfhud.js';
import { objectiveDistance } from '../src/questscent.js';

// The bot is a plain script; load only its pure helpers (cfg.noStart) into a bare context.
const source = readFileSync(new URL('../scripts/soak/pagebot.js', import.meta.url), 'utf8');
const ctx = { window: { __SOAK_CFG: { noStart: true } }, globalThis: null };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(source, ctx);
const brain = ctx.__soakBrain;

describe('soak page bot helpers', () => {
  it('its generator is the same as scripts/soak/rng.mjs', () => {
    const a = brain.mulberry32(1234); const b = mulberry32(1234);
    for (let i = 0; i < 20; i++) expect(a()).toBe(b());
  });
  it('reads the HUD distance the game writes', () => {
    expect(brain.parseDistance(objectiveDistance(25))).toBe(25);
    expect(brain.parseDistance(objectiveDistance(0.5))).toBe(0);
    expect(brain.parseDistance('')).toBeNull();
    expect(brain.parseDistance(null)).toBeNull();
  });
  it('looks for the same card text the game shows', () => {
    expect(WALK_ENDED_LINE).toContain(brain.WALK_ENDED);
  });
  it('reads back the diagnostics lines the perf readout draws', () => {
    const html = formatDiagHtml([{ time: 0, kind: 'frame', message: 'TypeError: x is not a function', source: 'main-abc.js', line: 120, count: 3 }, { time: 0, kind: 'error', message: 'boom', source: '', line: 0, count: 1 }], 4, true);
    const lines = [...html.matchAll(/<div class="diag-line">(.*?)<\/div>/g)].map((m) => m[1]);
    expect(brain.parseDiagHead(html.match(/<div class="diag-head">(.*?)<\/div>/)[1])).toBe(4);
    const parsed = lines.map(brain.parseDiagLine);
    expect(parsed[0]).toMatchObject({ kind: 'error', message: 'boom', source: '', line: 0 });
    expect(parsed[1]).toMatchObject({ kind: 'frame', count: 3, message: 'TypeError: x is not a function', source: 'main-abc.js', line: 120 });
  });
  it('keeps a heading that closes in and turns 90 to 180 degrees when it does not', () => {
    const rnd = mulberry32(3);
    const near = brain.nextHeading({ heading: 1, before: 30, after: 25, rnd });
    expect(Math.abs(near - 1)).toBeLessThan(0.16);
    for (let i = 0; i < 20; i++) {
      const away = Math.abs(brain.nextHeading({ heading: 0, before: 25, after: 30, rnd }));
      expect(away).toBeGreaterThanOrEqual(Math.PI / 2 - 1e-9);
      expect(away).toBeLessThanOrEqual(Math.PI + 1e-9);
    }
  });
});

// The bot against a stand-in world map: a tap on a place opens its card, the card's Go here button travels.
function travels(cfg, places, times) {
  const el = (attrs, click) => ({ offsetWidth: 1, offsetHeight: 1, classList: { contains: () => false }, getAttribute: (n) => attrs[n] ?? null, hasAttribute: (n) => n in attrs, click });
  let card = null;
  const went = [];
  const base = el({}, () => {});
  const sheet = el({}, () => { card = null; });
  const map = places.map((p) => el({ 'data-dr-map-place': p }, () => { card = el({ 'data-dr-place': p }, () => { went.push(p); card = null; }); }));
  const find = { '#homebase': base, '#btn-start': base, '[data-dr-sheet="places"]': sheet };
  let tick = null;
  const sandbox = {
    window: { __SOAK_CFG: cfg, addEventListener() {}, requestAnimationFrame: () => 0 },
    document: { querySelector: (s) => (s.startsWith('.wm-card-go') ? card : find[s] ?? null), querySelectorAll: () => map, body: { innerText: '' } },
    navigator: {}, performance: { now: () => 0 }, Document: class {}, setInterval: (fn) => { tick = fn; },
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  for (let n = 0; n < times; n++) {
    sandbox.window.__soak.plan.travelling = 1; // what "Head home" sets
    for (let i = 0; i < 20; i++) tick();
  }
  return went;
}

describe('soak page bot travel', () => {
  const places = ['reef', 'moon', 'park', 'house'];
  it('plays the planned places in order, round and round (it starts in the first one)', () => {
    expect(travels({ seed: 1, tour: ['reef', 'moon', 'house'] }, places, 6)).toEqual(['moon', 'house', 'reef', 'moon', 'house', 'reef']);
  });
  it('without a list it keeps travelling, however many trips', () => {
    expect(travels({ seed: 1 }, places, 12)).toHaveLength(12);
  });
});
