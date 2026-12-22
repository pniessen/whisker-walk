// The play-test harness (scripts/playtest/, docs/playtest.md): the judge's rules, what the player is told, and that the player
// is given nothing but the game's own tools.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createJudge, patience, STUCK_AFTER, FAR_MOST, MORE_FOR } from '../scripts/playtest/judge.mjs';
import { describeLook, parseKeys, tally } from '../scripts/playtest/game.mjs';
import { TOOLS, GIVE_UP, GO, toolsFor } from '../scripts/playtest/session.mjs';
import { parseArgs, playerArgs, playerEnv, readStream } from '../scripts/playtest/run.mjs';
import { storyView } from '../scripts/playtest/observe.mjs';
import { PLAYERS, aheadOn, bearing, guideFor, loadJobStarts, nextMove, skim, walkTarget } from '../scripts/playtest/players.mjs';
import { nextWaypoint, WALKTHROUGHS } from '../scripts/playtest/walkthroughs.mjs';
import { unclearSteps, cell } from '../scripts/playtest/summary.mjs';
import { report } from '../scripts/playtest/report.mjs';
import { cueCaption, install } from '../src/playtestseam.js';
import { CUE_VOICES } from '../src/jobs/cuesound.js';

const at = (index, extra = {}) => ({ job: 'j', index, steps: ['listen', 'carry'], done: false, ...extra });
const none = { job: null, index: 0, steps: null, done: false };

describe('the judge', () => {
  it('calls a barrier after its patience for the step runs out, and marks the step blocked once the game has moved on', () => {
    const judge = createJudge({ target: 'j' });
    const limit = patience('find', null);
    for (let i = 1; i < limit; i++) expect(judge.act(none)).toEqual({});
    expect(judge.act(none)).toEqual({ barrier: 0 });
    expect(judge.skipped(at(0))).toBe(true);
    expect(judge.summary().steps).toEqual([{ step: 0, kind: 'find', result: 'blocked', actions: limit }]);
  });
  it('is more patient with a walk to someone, a hidden find and a far goal than with a press at hand', () => {
    expect(patience('carry', null)).toBe(STUCK_AFTER);
    expect(patience('find', null)).toBeGreaterThan(STUCK_AFTER);
    expect(patience('search', null)).toBeGreaterThan(patience('find', null));
    expect(patience('carry', 50)).toBeGreaterThan(patience('carry', 5));
    expect(patience('carry', 5000)).toBe(STUCK_AFTER + FAR_MOST);
    expect(patience('2.swap', null)).toBe(STUCK_AFTER + MORE_FOR.story); // a story step, named by its cue key
    const judge = createJudge({ target: 'j', far: () => 60 });
    judge.act(none);
    expect(judge.limit).toBe(patience('find', 60));
  });
  it('starts a story on its first step and marks a step the story took by itself', () => {
    const keys = [];
    const item = { id: 's', place: 'p', watch: { type: 'story' } };
    const view = (story, save = {}) => storyView(item, { story, save }, keys);
    const nudged = new Set();
    const judge = createJudge({ target: 's', first: 1, byGame: (k) => nudged.has(k) });
    judge.act(view({ key: '1.a' }));
    judge.act(view({ key: '1.b' }));
    nudged.add('1.b');
    judge.act(view({ key: '2.c' }));
    judge.act(view({ key: null, told: true }));
    expect(judge.done).toBe(true);
    expect(judge.summary().steps.map((s) => [s.kind, s.result])).toEqual([['1.a', 'unaided'], ['1.b', 'game'], ['2.c', 'unaided']]);
    expect(storyView({ ...item, place: 'v' }, { story: null, save: { placeStories: { v: { done: 1 } } } }, []).done).toBe(true);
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
  it('is told nothing about steps, judges or the code (both newcomers)', () => {
    for (const kind of ['careful', 'impatient']) {
      const said = `${readFileSync(new URL(`../scripts/playtest/${PLAYERS[kind].prompt}`, import.meta.url), 'utf8')}${JSON.stringify(toolsFor(kind))}`;
      expect(said).not.toMatch(/\b(judge|barrier|test|harness|guide|waypoint|crab|sardine|gull|glasses|flag|merlon|bell|twine|jackdaws?|nest|lamp|pikas?|bear|errands?)\b/i);
      expect(said).not.toMatch(/only extras/i); // (the old line that kept the players off the errands)
    }
  });
  it('gives every player the same six tools; only the impatient child may give up; the control alone is guided', () => {
    expect(toolsFor('careful')).toEqual(TOOLS);
    expect(toolsFor('control')).toEqual([...TOOLS, GO]); // (the control's own: the guide's move)
    expect(toolsFor('impatient')).toEqual([...TOOLS, GIVE_UP]);
    expect(Object.entries(PLAYERS).filter(([, p]) => p.guide).map(([k]) => k)).toEqual(['control']);
    const args = playerArgs({ model: 'sonnet', mcpConfig: 'm.json', system: 's', maxUsd: 1, player: 'impatient' });
    expect(args[args.indexOf('--allowedTools') + 1]).toContain('mcp__game__give_up');
    expect(TOOLS.find((t) => t.name === 'click').inputSchema.properties).toHaveProperty('x'); // a spot in the picture can be clicked
  });
  it('lets a skimming child read only the first few words', () => {
    expect(skim('Merlon, the old grey cat, sits by the well.', 3)).toBe('Merlon, the old …');
    expect(skim('E — ring', 5)).toBe('E — ring');
  });
  it('reads the run\'s tools and spend from its stream', () => {
    const out = [{ type: 'system', subtype: 'init', tools: ['mcp__game__look'] }, { type: 'result', total_cost_usd: 1, modelUsage: { m: { inputTokens: 2, outputTokens: 3 } } }].map((x) => JSON.stringify(x)).join('\n');
    expect(readStream(`${out}\nnot json`)).toMatchObject({ tools: ['mcp__game__look'], usage: { model: 'm', input: 2, output: 3, cacheRead: 0, cost: 1 } });
    expect(parseArgs(['docks']).places).toEqual(['docks']);
    expect(() => parseArgs(['moon'])).toThrow();
  });
});

describe('the control player\'s guide', () => {
  it('says where a point is as the camera looks (yaw 0 looks along -z, a right turn is +)', () => {
    expect(bearing({ x: 0, z: 0 }, 0, { x: 0, z: -10 })).toMatchObject({ metres: 10, deg: 0 });
    expect(bearing({ x: 0, z: 0 }, 0, { x: 10, z: 0 }).deg).toBe(90);
    expect(bearing({ x: 0, z: 0 }, -Math.PI / 2, { x: 10, z: 0 }).deg).toBe(0); // turned right, it looks along +x
    expect(bearing({ x: 0, y: 6, z: 0 }, 0, { x: 0, z: -5, level: 10.5 }).up).toBe(4.5);
  });
  it('names the story step and its goal, and a waypoint on the way up', () => {
    const item = { id: 'castlehill-story', place: 'castlehill', world: 'castlehill', watch: { type: 'story' } };
    const raw = { cat: { x: 0, y: 6, z: 0 }, view: 0, story: { key: '1.gate', goal: { x: -20, z: 2 }, level: 10.5, words: 'The Gate nook, on the wall', take: [] } };
    const aim = walkTarget(item, raw, new Map());
    expect(aim.via).toMatchObject({ n: 1, x: -13, z: 0 });
    const text = guideFor(item, raw, null, aim.via);
    expect(text).toContain('"The Gate nook, on the wall"');
    expect(text).toContain('waypoint 1 of');
    expect(text.startsWith('NEXT MOVE (the go tool does it for you): turn left 90 degrees, then hold w for 2.89 seconds')).toBe(true); // to the stair's foot, 13 m west
    expect(guideFor(item, { ...raw, story: { ...raw.story, told: true } })).toContain('told');
  });
  it('walks a search step\'s spots in turn, and finds an unnoticed job where its trouble waits', async () => {
    const item = { id: 'granite-fish', place: 'granite', world: 'granite', watch: { type: 'job', job: 'granite-fish' } };
    const raw = { job: 'granite-fish', index: 1, cat: { x: 0, y: 0, z: 0 }, view: 0, aim: { x: 5, z: 0 }, items: [{ x: 1, z: 0 }, { x: 9, z: 0 }] };
    const memo = new Map();
    expect(walkTarget(item, raw, memo).to).toMatchObject({ x: 9, z: 0, n: 2 }); // the first spot is under her: passed
    await loadJobStarts('granite');
    expect(walkTarget(item, { ...raw, job: null, aim: null, items: null }, memo).to).toMatchObject({ x: 13, z: -29 });
  });
  it('keeps to Castle Hill\'s winding path while the cat is below the hill, and leaves it once she is up', () => {
    const item = { id: 'castlehill-story', place: 'castlehill', world: 'castlehill', watch: { type: 'story' } };
    const raw = { cat: { x: 0, y: 0, z: 36 }, view: 0, story: { key: '1.hello', goal: { x: 4, z: -11.6 }, level: null, words: 'Merlon', take: [] } };
    const aim = walkTarget(item, raw, new Map());
    expect(aim.via).toMatchObject({ n: 0 });
    expect(aim.to.x).toBeGreaterThan(4); // along the path's first leg, east, not straight up the bank
    expect(walkTarget(item, { ...raw, cat: { x: 0, y: 6, z: 3 } }, new Map()).to).toMatchObject({ x: 4, z: -11.6 });
  });
  it('takes Granite\'s climb to a race hoop on the lookout, and not once she is up', () => {
    const item = { id: 'granite-errand-race', place: 'granite', world: 'granite', watch: { type: 'errand', kind: 'race' } };
    const raw = { cat: { x: -10, y: 0, z: -29 }, view: 0, errands: { race: 'running' }, raceNext: { x: -3, z: -34.5 } };
    expect(walkTarget(item, raw, new Map()).via).toMatchObject({ n: 1, x: -32, z: -27 });
    expect(walkTarget(item, { ...raw, cat: { x: -10, y: 7, z: -35 } }, new Map()).via).toBe(null);
  });
  it('keeps 3.5 m behind a follow step\'s animal, and creeps', () => {
    const item = { id: 'venice-pigeons', place: 'venice', world: 'venice', watch: { type: 'job', job: 'venice-pigeons' } };
    const raw = { job: 'venice-pigeons', index: 1, steps: ['listen', 'follow'], cat: { x: 0, y: 0, z: 0 }, view: 0, aim: { x: 30, z: 0 }, mover: { x: 10, z: 0 } };
    const aim = walkTarget(item, raw, new Map());
    expect(aim).toMatchObject({ follow: true, to: { x: 6.5, z: 0 } });
    expect(guideFor(item, raw, null, null, aim)).toContain('A follow step');
  });
  it('gives a winding way one short leg at a time, and says when the cat is there', () => {
    const item = { id: 'castlehill-story', place: 'castlehill', world: 'castlehill', watch: { type: 'story' } };
    const raw = { cat: { x: 0, y: 0, z: 0 }, view: 0, story: { key: '1.hello', goal: { x: 20, z: -20 }, level: null, words: 'Merlon', take: [] } };
    expect(nextMove(raw, [{ x: 0, z: -20 }, { x: 20, z: -20 }], null, raw.story.goal)).toContain('no turn needed, then hold w for 1.33 seconds (6 m, one leg');
    expect(nextMove({ ...raw, cat: { x: 19, z: -19 } }, null, null, raw.story.goal)).toContain('you are at the goal');
  });
  it('passes a walkthrough\'s waypoints in order only (a stair\'s top lies over the yard)', () => {
    const via = WALKTHROUGHS.castlehill['1.gate'];
    const memo = new Map();
    expect(nextWaypoint(via, { x: via[1].x, z: via[1].z }, memo, 'k').n).toBe(1); // under the stair's top: not passed
    expect(nextWaypoint(via, { x: via[0].x, z: via[0].z }, memo, 'k').n).toBe(2);
  });
  it('aims a few metres along the route from its nearest point, not at the far goal', () => {
    const p = aheadOn([{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }], { x: 9, z: 1 }, 4);
    expect(p.x).toBeCloseTo(10);
    expect(p.z).toBeCloseTo(3);
  });
});

describe('the round\'s summary', () => {
  const run = (player, steps, extra = {}) => ({ item: 'i', world: 'w', group: 'story', player, result: 'passed', done: true, actions: 9, steps, barriers: [], ...extra });
  it('counts as unclear only a step the control did itself and a newcomer did not', () => {
    const byItem = { i: {
      control: run('control', [{ step: 1, kind: '1.a', result: 'unaided' }, { step: 2, kind: '1.b', result: 'game' }]),
      careful: run('careful', [{ step: 1, kind: '1.a', result: 'blocked' }, { step: 2, kind: '1.b', result: 'game' }], { barriers: [{ step: 1, kind: '1.a', think: 'hm', picture: 'p.jpg' }] }),
      impatient: run('impatient', [{ step: 1, kind: '1.a', result: 'unaided' }]),
    } };
    expect(unclearSteps(byItem).map((u) => [u.player, u.kind])).toEqual([['careful', '1.a']]); // 1.b: the control could not either
    expect(cell(byItem.i.careful)).toMatch(/finished with help; stuck at 1/);
    expect(cell(null)).toBe('not run');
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

describe('the seam and a place story', () => {
  it('reports the open step from the story\'s own cue, and notes a step the story took after its idle wait', () => {
    let beat = 1, idle = 0;
    const live = {
      cue: () => (beat === 1 ? { key: '1.hello', goal: { x: 4, z: -11 }, cueText: 'Merlon, by the well' } : { key: '1.gate', goal: { x: -20, z: 2, level: 10.5 }, cueText: 'The Gate nook' }),
      update(dt) { idle += dt; if (idle >= 90) { beat = 2; idle = 0; } },
      get state() { return { idle, told: false }; },
    };
    const cat = { position: { x: 0, y: 0, z: 0, set() {} } };
    const api = install({ audio: {}, player: { addOrbit() {}, setTouchEngaged() {}, viewYaw: () => 0.5 }, getSession: () => /** @type {any} */ ({ cat, story: { live: () => live }, ground: { y: () => 0 } }) }, {});
    expect(api.state().story).toMatchObject({ key: '1.hello', goal: { x: 4, z: -11 }, words: 'Merlon, by the well', nudged: [] });
    expect(api.state().view).toBe(0.5);
    for (let i = 0; i < 400 && beat === 1; i++) live.update(0.25, 0, null);
    expect(api.state().story).toMatchObject({ key: '1.gate', level: 10.5, nudged: ['1.hello'] });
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
