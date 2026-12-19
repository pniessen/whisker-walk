// The play-test harness (scripts/playtest/, docs/playtest.md): the judge's rules, what the player is told, and that the player
// is given nothing but the game's own tools.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createJudge, STUCK_AFTER } from '../scripts/playtest/judge.mjs';
import { describeLook, parseKeys, tally } from '../scripts/playtest/game.mjs';
import { TOOLS } from '../scripts/playtest/session.mjs';
import { parseArgs, playerArgs, playerEnv, readStream } from '../scripts/playtest/run.mjs';
import { report } from '../scripts/playtest/report.mjs';
import { cueCaption, install } from '../src/playtestseam.js';
import { CUE_VOICES } from '../src/jobs/cuesound.js';

const at = (index, extra = {}) => ({ job: 'j', index, steps: ['listen', 'carry'], done: false, ...extra });
const none = { job: null, index: 0, steps: null, done: false };

describe('the judge', () => {
  it('calls a barrier after 25 actions without a step, and marks the step blocked once the game has moved on', () => {
    const judge = createJudge({ target: 'j' });
    for (let i = 1; i < STUCK_AFTER; i++) expect(judge.act(none)).toEqual({});
    expect(judge.act(none)).toEqual({ barrier: 0 });
    expect(judge.skipped(at(0))).toBe(true);
    expect(judge.summary().steps).toEqual([{ step: 0, kind: 'find', result: 'blocked', actions: STUCK_AFTER }]);
  });
  it('stays on a step the game would not move past', () => {
    const judge = createJudge({ target: 'j', stuckAfter: 2 });
    judge.act(none);
    expect(judge.act(none)).toEqual({ barrier: 0 });
    expect(judge.skipped(none)).toBe(false);
    expect(judge.step).toBe(0);
  });
  it('tells unaided from confused, counts steps passed together, and sees the job finished after it is put away', () => {
    const judge = createJudge({ target: 'j', confusedAfter: 1 });
    judge.act(none);
    judge.act(at(0)); // found, on the second action
    judge.act(at(1));
    judge.act(at(1, { done: true }));
    expect(judge.done).toBe(true);
    expect(judge.summary().steps.map((s) => s.result)).toEqual(['confused', 'unaided', 'unaided']);
    const other = createJudge({ target: 'j' });
    other.act(at(1));
    other.act({ job: null, index: 0, steps: null, done: true });
    expect(other.done).toBe(true);
    expect(other.summary().steps).toHaveLength(3);
  });
  it('notes another job she wandered into', () => {
    const judge = createJudge({ target: 'j' });
    judge.act({ ...none, job: 'other' });
    expect(judge.summary().otherJobs).toEqual(['other']);
  });
});

describe('what the player gets', () => {
  it('is the words, the pop-ups that have gone and the sounds, counted', () => {
    const text = describeLook({ text: ['500', 'E — dig'], toasts: ['E — dig', 'Nothing here.'], sounds: ['a mew', 'a mew'] });
    expect(text).toContain('- Nothing here.');
    expect(text).toContain('- a mew (×2)');
    expect(text.match(/E — dig/g)).toHaveLength(1);
    expect(tally([])).toEqual([]);
  });
  it('captions a sound with only the side and loudness an ear has', () => {
    expect(cueCaption('rattle', -0.8, 0.05)).toBe('a rattling noise (faint, to your left)');
    expect(cueCaption('mew', 0.1, 0.9)).toBe('a small mew (close, ahead or behind)');
    expect(cueCaption('gull', 0.8, 0.3)).toBe('a gull crying (to your right)');
    expect(cueCaption('mew', 0, 0)).toBeNull();
    for (const v of CUE_VOICES) expect(cueCaption(v, 0, 1)).not.toContain('a sound');
  });
  it('knows only a player\'s keys', () => {
    expect(parseKeys('W+Shift')).toEqual(['w', 'shift']);
    expect(() => parseKeys('f12')).toThrow();
  });
});

describe('the player\'s isolation', () => {
  it('has every built-in tool off, reads no settings, and is allowed only the game\'s tools', () => {
    const args = playerArgs({ model: 'sonnet', mcpConfig: 'm.json', system: 's', maxUsd: 1 });
    expect(args[args.indexOf('--tools') + 1]).toBe('');
    expect(args[args.indexOf('--setting-sources') + 1]).toBe('');
    expect(args).toContain('--strict-mcp-config');
    expect(args[args.indexOf('--permission-mode') + 1]).toBe('dontAsk');
    expect(args[args.indexOf('--allowedTools') + 1].split(',')).toEqual(TOOLS.map((t) => `mcp__game__${t.name}`));
  });
  it('runs on the signed-in plan: no API key or other endpoint is passed on from the shell', () => {
    const env = playerEnv({ PATH: '/bin', ANTHROPIC_API_KEY: 'dummy', ANTHROPIC_AUTH_TOKEN: 'dummy', ANTHROPIC_BASE_URL: 'https://example.invalid' });
    expect(Object.keys(env).filter((k) => k.startsWith('ANTHROPIC_'))).toEqual([]);
    expect(env.PATH).toBe('/bin');
    expect(env.MCP_TIMEOUT).toBe('180000');
  });
  it('is told nothing about steps, judges or the code', () => {
    const said = `${readFileSync(new URL('../scripts/playtest/player.md', import.meta.url), 'utf8')}${JSON.stringify(TOOLS)}`;
    expect(said).not.toMatch(/judge|barrier|test|harness|crab|sardine|gull|glasses|flag/i);
  });
  it('reads the run\'s tools and spend from its stream', () => {
    const out = [{ type: 'system', subtype: 'init', tools: ['mcp__game__look'] }, { type: 'result', total_cost_usd: 1, modelUsage: { m: { inputTokens: 2, outputTokens: 3 } } }].map((x) => JSON.stringify(x)).join('\n');
    expect(readStream(`${out}\nnot json`)).toMatchObject({ tools: ['mcp__game__look'], usage: { model: 'm', input: 2, output: 3, cacheRead: 0, cost: 1 } });
    expect(parseArgs(['docks']).places).toEqual(['docks']);
    expect(() => parseArgs(['moon'])).toThrow();
  });
});

describe('the report', () => {
  it('lists each step and each barrier', () => {
    const md = report({ date: '2026-01-01', usage: null, judge: { place: 'docks', target: 'j', done: true, playerActions: 30, otherJobs: [], meant: ['Go.'], steps: [{ step: 0, kind: 'find', result: 'unaided', actions: 3 }, { step: 1, kind: 'listen', result: 'blocked', actions: 25 }], barriers: [{ step: 1, kind: '?', picture: 'p.jpg', tried: [{ tool: 'press', input: { key: 'e' }, think: 'hm' }] }] } });
    expect(md).toContain('done unaided');
    expect(md).toContain('**BLOCKED**');
    expect(md).toContain('Meant: “Go.”');
    expect(md).toContain('press e');
  });
});

describe('the seam', () => {
  it('captions the audio it wraps and moves a stuck job on, putting the cat where the step ends', () => {
    const credited = [];
    const cat = { position: { x: 1, y: 0, z: 2, set(x, y, z) { Object.assign(this, { x, y, z }); } } };
    const job = { recipe: { id: 'j', steps: [{ kind: 'listen', where: { x: 5, z: 6 } }] }, run: { index: 0 }, credit: (ev) => credited.push(ev) };
    const audio = { isMuted: () => false, meow() {}, step() {} };
    const target = {};
    const api = install({ audio, player: { addOrbit() {}, setTouchEngaged() {} }, getSession: () => /** @type {any} */ ({ cat, job, ground: { y: () => 0 } }) }, target);
    audio.meow();
    audio.step();
    expect(api.sounds()).toEqual(['a cat meows']);
    expect(api.state()).toMatchObject({ job: 'j', index: 0, aim: { x: 5, z: 6 } });
    api.skip('j', 0);
    expect(credited).toEqual([{ job: 'j', step: 0 }]);
    expect(cat.position).toMatchObject({ x: 5, z: 6 });
    api.skip('j', null);
    expect(credited[1]).toEqual({ job: 'j', step: 0, two: false });
    expect(cat.position).toMatchObject({ x: 1, z: 2 }); // back where the walk began
  });
});

describe('the clock', () => {
  it('stands still until it is advanced, then runs timers and frames in order', async () => {
    const window = { setTimeout, Date };
    const context = vm.createContext({ window, performance: {}, console, Element: class {}, MutationObserver: class { observe() {} }, document: {} });
    vm.runInContext(readFileSync(new URL('../scripts/playtest/clock.js', import.meta.url), 'utf8'), context);
    const seen = [];
    window.setTimeout(() => seen.push('timer'), 50);
    window.requestAnimationFrame((t) => seen.push(`frame ${Math.round(t)}`));
    expect(window.__ptClock.now()).toBe(0);
    expect(seen).toEqual([]);
    await window.__ptClock.advance(100);
    expect(seen).toEqual(['frame 33', 'timer']);
    expect(Math.round(window.__ptClock.now())).toBe(100);
  });
});
